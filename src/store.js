// 状态与状态机。宿主是拉取式渲染：改完状态后统一 $metrix.invalidate()。
//
// 四个显式状态机：
//   1. fetch  —— status: idle | loading | ready | error，inflight 单一来源去重
//   2. tz     —— 时区显示 local | utc，localStorage 持久化
//   3. notify —— seenId：首次只记录（武装），之后 id 变化才提醒
//   4. share  —— 截图态：先渲染完整内容，截完恢复

import { fetchAll } from "./api.js";
import { SHOT_HEIGHT, SITE } from "./constants.js";
import { setLang, t } from "./i18n.js";

const SNAP_KEY = "snapshot.v1";
const TZ_KEY = "tz";

export const state = {
  status: null,      // /status 归一结果
  resets: [],        // 公告列表（时间倒序）
  fetch: "idle",     // idle | loading | ready | error
  error: "",         // 最近一次失败原因（失败时保留旧数据）
  lastLoadedAt: 0,
  seenId: "",        // 通知武装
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

// ---------------------------------------------------------------------------
// 派生
// ---------------------------------------------------------------------------
export const loading = () => state.fetch === "loading";
export const isSharing = () => state.sharing;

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

// ---------------------------------------------------------------------------
// 状态机 1：fetch
// ---------------------------------------------------------------------------
let inflight = null;

async function load(env) {
  try { setLang(await $metrix.system("app.locale")); } catch { /* 沿用 navigator.language */ }
  const { status, resets } = await fetchAll();
  state.status = status;
  state.resets = resets;
  state.error = "";
  state.lastLoadedAt = Date.now();
  state.fetch = "ready";
  write(SNAP_KEY, { status, resets, at: state.lastLoadedAt });
  notify(env, status.latest);
}

/** 状态机 3：只在 id 变化时提醒；首次只记录 */
function notify(env, latest) {
  if (!latest || !latest.id) return;
  const changed = state.seenId && state.seenId !== latest.id;
  const enabled = !(env && env.inputs && env.inputs.notifyEnabled === false);
  if (changed && enabled) {
    const body = latest.text.length > 120 ? `${latest.text.slice(0, 117)}…` : latest.text;
    const note = new Notification(t("通知标题"), { body: body || t("通知兜底"), tag: "reset" });
    if (latest.url) note.onclick = () => $metrix.openURL(latest.url);
    $metrix.toast(t("通知标题"));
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
// 状态机 4：截图 —— 先切分享态渲染完整内容，等 commit 再截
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
