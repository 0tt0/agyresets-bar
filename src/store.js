// 状态与状态机。宿主是拉取式渲染：改完状态后统一 $metrix.invalidate()。
//
// 五个显式状态机：
//   1. fetch  —— status: idle | loading | ready | error，inflight 单一来源去重
//   2. tz     —— 时区显示 local | utc，localStorage 持久化
//   3. notify —— seenId：首次只记录（武装），之后 id 变化才提醒
//   4. read   —— readId：面板展开即已读，比它更新的公告算未读（托盘 badge）
//   5. share  —— 截图态：先渲染完整内容，截完恢复

import { fetchAll } from "./api.js";
import { ACTIVITY_MS, SHOT_HEIGHT, SITE } from "./constants.js";
import { setLang, t } from "./i18n.js";
import { relTime } from "./time.js";

const SNAP_KEY = "snapshot.v1";
const TZ_KEY = "tz";
const READ_KEY = "readId";

export const state = {
  status: null,      // /status 归一结果
  resets: [],        // 公告列表（时间倒序）
  fetch: "idle",     // idle | loading | ready | error
  error: "",         // 最近一次失败原因（失败时保留旧数据）
  lastLoadedAt: 0,
  seenId: "",        // 通知武装
  readId: "",        // 已读基线（未读 = 比它新的条数）
  trayContent: false, // 托盘点阵/迷你图能力（render 只同步读布尔值）
  notifyEnabled: true, // 「新重置提醒」开关的缓存（reload() 不带 env，不能现场读 inputs）
  activity: null,    // 刘海 activity：{ id, expiresAt }
  tz: "local",
  sharing: false,
};

// 持久化：失败即忽略（宿主禁用 localStorage 时退化为会话内）
const read = (key, fallback) => {
  try { return JSON.parse(globalThis.localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
};
const write = (key, value) => {
  try { globalThis.localStorage.setItem(key, JSON.stringify(value)); } catch { /* 忽略 */ }
};

const cached = read(SNAP_KEY, null);
if (cached && cached.status) {
  state.status = cached.status;
  state.resets = cached.resets || [];
  state.lastLoadedAt = cached.at || 0;
  state.fetch = "ready";
}
state.tz = read(TZ_KEY, "local") === "utc" ? "utc" : "local";
state.readId = read(READ_KEY, "") || "";

// ---------------------------------------------------------------------------
// 派生
// ---------------------------------------------------------------------------
export const loading = () => state.fetch === "loading";
export const isSharing = () => state.sharing;

/** 未读公告数：比 readId 更新的条数（readId 在列表里找不到时视为 0） */
export const unreadCount = () => {
  if (!state.readId) return 0;
  const index = state.resets.findIndex(item => item.id === state.readId);
  return index < 0 ? 0 : index;
};

/** 宿主能力探测：$metrix.caniuse 返回 Promise，必须在 load 里 await；不存在或抛错都按不支持处理 */
export const supports = async feature => {
  try { return typeof $metrix.caniuse === "function" && Boolean(await $metrix.caniuse(feature)); } catch { return false; }
};

/** 有数据就照常显示（失败降级为横幅）；没数据则加载或报错 */
export const phase = () => (state.status ? "ready" : state.fetch === "error" ? "problem" : "loading");

// ---------------------------------------------------------------------------
// 交互
// ---------------------------------------------------------------------------
export const openSite = () => $metrix.openURL(SITE);

export function setTz(value) {
  state.tz = value;
  write(TZ_KEY, value);
  $metrix.invalidate();
}

/** 面板展开 = 已读：把 readId 推到最新公告 */
export function markRead() {
  const latest = state.status && state.status.latest;
  if (!latest || !latest.id || latest.id === state.readId) return;
  state.readId = latest.id;
  write(READ_KEY, latest.id);
  $metrix.invalidate();
}

// ---------------------------------------------------------------------------
// 状态机 1：fetch
// ---------------------------------------------------------------------------
let inflight = null;

async function load(env) {
  // 能力探测是异步的：只在 load 里 await 一次存进 state，render 里同步读（失败/未知一律 false）
  state.trayContent = await supports("render.tray.content");
  // 通知开关也要缓存：面板展开 / power.resume / 手动刷新走的是不带 env 的 reload()，
  // 若在 notify 里直接读 env.inputs，那三条路径会退化成「开关为开」。
  if (env && env.inputs) state.notifyEnabled = env.inputs.notifyEnabled !== false;
  try { setLang(await $metrix.system("app.locale")); } catch { /* 沿用 navigator.language */ }
  const { status, resets } = await fetchAll();
  state.status = status;
  state.resets = resets;
  state.error = "";
  state.lastLoadedAt = Date.now();
  state.fetch = "ready";
  write(SNAP_KEY, { status, resets, at: state.lastLoadedAt });
  // 首次加载只记录已读基线（与通知的「武装」一致，装完不会显示未读）
  if (!state.readId && status.latest && status.latest.id) {
    state.readId = status.latest.id;
    write(READ_KEY, state.readId);
  }
  notify(env, status.latest);
}

/** 状态机 3：只在 id 变化时提醒；首次只记录 */
function notify(env, latest) {
  if (!latest || !latest.id) return;
  const changed = state.seenId && state.seenId !== latest.id;
  const enabled = state.notifyEnabled !== false;
  if (changed) {
    // 刘海 activity：新公告后 30 分钟内高亮（视觉提示，与通知开关无关）
    state.activity = { id: `agy-${latest.id}`, expiresAt: Date.now() + ACTIVITY_MS };
    if (enabled) {
      const body = latest.text.length > 120 ? `${latest.text.slice(0, 117)}…` : latest.text;
      // tag 用公告 id 去重：同一公告重复到达只保留一条
      const note = new Notification(t("通知标题"), {
        body: body || t("通知兜底"),
        subtitle: relTime(latest.at),
        tag: `agy-resets-${latest.id}`,
        group: "agy-resets",
      });
      if (latest.url) note.onclick = () => $metrix.openURL(latest.url);
      // toast 不是必须能力：缺了不能把已经成功加载的状态打成 error
      try { if (typeof $metrix.toast === "function") $metrix.toast(t("通知标题")); } catch { /* 忽略 */ }
    }
  }
  state.seenId = latest.id;
}

export function refresh(env) {
  if (inflight) return inflight;
  state.fetch = "loading";
  $metrix.invalidate();
  inflight = load(env)
    .catch(e => {
      state.fetch = "error";
      state.error = String((e && e.message) || e);
    })
    .finally(() => {
      inflight = null;
      $metrix.invalidate();
    });
  return inflight;
}
export const reload = () => { void refresh(); };

// ---------------------------------------------------------------------------
// 状态机 5：截图 —— 先切分享态渲染完整内容，等 commit 再截
// ---------------------------------------------------------------------------
export function share() {
  if (state.sharing) return;
  if (typeof ($metrix.panel && $metrix.panel.screenshot) !== "function") {
    $metrix.notify("AGY Resets", t("截图不支持"));
    return;
  }
  state.sharing = true;
  $metrix.invalidate();
  setTimeout(async () => {
    try {
      const blob = await $metrix.panel.screenshot({ scale: 2, height: SHOT_HEIGHT });
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      $metrix.notify("AGY Resets", t("截图成功"));
    } catch (e) {
      $metrix.notify("AGY Resets", t("截图失败", String((e && e.message) || e)));
    } finally {
      state.sharing = false;
      $metrix.invalidate();
    }
  }, 1500);
}
