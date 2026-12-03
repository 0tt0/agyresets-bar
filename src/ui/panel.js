// 面板与托盘：Header / Hero / Watch / Stats / Calendar / Feed / Footer。
// 只做渲染；取数、状态与交互在 store.js。

import { FEED_COUNT, H, MENU_COUNT, SHOT_HEIGHT, SITE, TRAY_CHART_DAYS, W } from "../constants.js";
import { isSharing, loading, openSite, phase, reload, setTz, share, state, unreadCount } from "../store.js";
import { ANTIGRAVITY_ICON } from "../icons.js";
import { absTime, daysSince, fmtDays, hhmm, monthLabel, monthLabelWidth, pad2, relTime } from "../time.js";
import { t } from "../i18n.js";
import { C, Icon, IconButton, ScopeBadge, TX, card, html, swatch, triggerLabel } from "./theme.js";

const updateLine = () => (state.lastLoadedAt ? `${t("更新时间", hhmm(state.lastLoadedAt))}${state.error ? t("请求失败后缀") : ""}` : t("未加载"));

// 1. 头部
const Header = () => html`
  <Column gap=${2} fillWidth shrink=${0}>
    <Row gap=${8} alignItems="center" fillWidth>
      ${TX("AGY Resets", { fontSize: 15, fontWeight: 700, singleLine: true })}
      <Spacer />
      ${TX(updateLine(), { fontSize: 10, textColor: C.MUTED, singleLine: true })}
      ${IconButton("refresh-cw", t("刷新按钮"), reload, loading())}
      ${IconButton("share", t("分享按钮"), share, isSharing())}
    </Row>
    ${TX(t("副标题"), { fontSize: 11, textColor: C.MUTED, singleLine: true })}
  </Column>`;

// 2. Hero
const TZSwitch = () => {
  const seg = (value, label) => {
    const active = state.tz === value;
    return html`<Box padding=${[3, 9]} radius=${6} shrink=${0} cursor="pointer"
      background=${active ? C.INK : C.TILE} onClick=${() => setTz(value)}>
      ${TX(label, { fontSize: 10, fontWeight: 600, singleLine: true, textColor: active ? C.CARD : C.MUTED })}
    </Box>`;
  };
  return html`<Row gap=${0} padding=${2} radius=${8} shrink=${0} background=${C.TILE}
    border=${[1, C.LINE]} alignItems="center">
    ${seg("local", t("本地时区"))}${seg("utc", t("UTC时区"))}
  </Row>`;
};

/** 徽章 + 触发来源，Hero 与公告卡共用 */
const Badges = item => html`<Row gap=${6} alignItems="center" wrap>
  ${ScopeBadge(item)}
  ${triggerLabel(item) ? TX(triggerLabel(item), { fontSize: 9, textColor: C.MUTED, singleLine: true }) : null}
</Row>`;

function Hero() {
  const latest = state.status && state.status.latest;
  return card(html`
    <Row gap=${6} alignItems="center" fillWidth>
      ${TX(t("最新重置标题"), { fontSize: 11, textColor: C.MUTED, singleLine: true })}
      <Spacer />
      ${TZSwitch()}
    </Row>
    ${latest && latest.at ? html`
      <Column gap=${5} fillWidth padding=${[2, 0, 0, 0]}>
        ${TX(relTime(latest.at), { fontSize: 34, fontWeight: 700, singleLine: true })}
        <Row gap=${8} alignItems="center" wrap>
          ${TX(absTime(latest.at, state.tz === "utc"), { fontSize: 11, textColor: C.MUTED })}
          ${Badges(latest)}
        </Row>
      </Column>` : html`
      <Column gap=${6} padding=${[10, 0]}>
        ${TX(t("暂无数据"), { fontSize: 26, fontWeight: 700 })}
        ${TX(t("等待数据"), { fontSize: 11, textColor: C.MUTED })}
      </Column>`}`);
}

// 3. 值守
function Watch() {
  const s = state.status;
  const slot = (title, item) => {
    if (!item || (!item.at && !item.text)) return null;
    return html`<Column gap=${4} fillWidth>
      <Row gap=${6} alignItems="center" wrap>
        ${TX(title, { fontSize: 11, fontWeight: 600, textColor: C.ACCENT, singleLine: true })}
        ${item.at ? TX(relTime(item.at), { fontSize: 11, singleLine: true }) : null}
        ${item.at ? TX(absTime(item.at, state.tz === "utc"), { fontSize: 10, textColor: C.MUTED, singleLine: true }) : null}
      </Row>
      ${item.text ? TX(item.text, { fontSize: 12, lineHeight: 1.4 }) : null}
    </Column>`;
  };
  const scheduled = slot(t("待定重置"), s.scheduled);
  const watch = slot(t("值守中"), s.watch);
  if (!scheduled && !watch) return null;
  return card(html`
    ${TX(t("值守标题"), { fontSize: 12, fontWeight: 600 })}
    <Column gap=${10} fillWidth padding=${[6, 0, 0, 0]}>
      ${scheduled}${watch}
      ${TX(t("值守说明"), { fontSize: 10, textColor: C.MUTED })}
    </Column>`);
}

// 4. 统计：重置次数 / 平均间隔 / 最长间隔
function Stats() {
  const s = state.status;
  const tile = (bg, label, value) => html`<Box background=${bg} border=${[1, C.HAIR]} radius=${10}
    padding=${[10, 10]} grow=${1} basis=${0}>
    <Column gap=${2}>
      ${TX(label, { fontSize: 10, singleLine: true })}
      ${TX(value, { fontSize: 16, fontWeight: 700, singleLine: true })}
    </Column>
  </Box>`;
  return html`<Grid columns=${3} gap=${8} fillWidth shrink=${0}>
    ${tile(C.SUN, t("统计次数"), s && s.total != null ? t("统计次数值", s.total) : "—")}
    ${tile(C.ROSE, t("统计间隔"), s && s.avgIntervalDays != null ? t("统计天数值", s.avgIntervalDays) : "—")}
    ${tile(C.SKY, t("统计最长"), s && s.longestGapDays != null ? t("统计天数值", s.longestGapDays) : "—")}
  </Grid>`;
}

// 5. 日历热力图：近 4 个月
/** 重置日期 → 当日重置条数（YYYY-MM-DD），日历热力图与托盘迷你图共用 */
const resetCounts = () => {
  const counts = new Map();
  for (const r of state.resets) {
    if (!r.at) continue;
    const key = r.at.slice(0, 10);
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return counts;
};

function Calendar() {
  const marks = resetCounts();
  const today = new Date();
  const todayKey = `${today.getFullYear()}-${pad2(today.getMonth() + 1)}-${pad2(today.getDate())}`;

  const rows = [];
  for (let back = 3; back >= 0; back -= 1) {
    const first = new Date(today.getFullYear(), today.getMonth() - back, 1);
    const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    const prefix = `${first.getFullYear()}-${pad2(first.getMonth() + 1)}-`;
    const cells = [];
    for (let day = 1; day <= days; day += 1) {
      const key = prefix + pad2(day);
      cells.push(html`<Box aspectRatio=${1} radius=${2} grow=${1} basis=${0} shrink=${1}
        background=${marks.has(key) ? C.ACCENT : C.TILE}
        opacity=${key > todayKey ? 0.35 : 1}
        tooltip=${t("日历格提示", key, marks.has(key) ? t("日历重置") : "")}
        ...${key === todayKey ? { border: [1, C.TODAY] } : {}} />`);
    }
    rows.push(html`<Row gap=${8} alignItems="center" fillWidth>
      ${TX(monthLabel(first.getMonth()), { fontSize: 10, textColor: C.MUTED, width: monthLabelWidth(), shrink: 0 })}
      <Row gap=${2} fillWidth grow=${1} basis=${0}>${cells}</Row>
    </Row>`);
  }

  return card(html`
    ${TX(t("日历标题"), { fontSize: 12, fontWeight: 600 })}
    <Column gap=${4} fillWidth padding=${[8, 0, 0, 0]}>${rows}</Column>
    <Row gap=${12} padding=${[8, 0, 0, 0]}>${swatch(C.ACCENT, t("图例重置"))}</Row>`);
}

// 6. 公告流
const FeedItem = item => html`
  <Box background=${C.CARD} border=${[1, C.HAIR]} radius=${10} padding=${[10, 12]}
       fillWidth shrink=${0} tooltip=${absTime(item.at, state.tz === "utc") + (item.url ? t("公告点击提示") : "")}
       hover=${{ background: item.url ? C.HOVER : C.CARD }}
       cursor=${item.url ? "pointer" : "default"}
       ...${item.url ? { onClick: () => $metrix.openURL(item.url) } : {}}>
    <Column gap=${4} fillWidth>
      <Row gap=${6} alignItems="center" wrap>
        ${ScopeBadge(item)}
        ${TX(relTime(item.at), { fontSize: 11, fontWeight: 600 })}
      </Row>
      ${item.text ? TX(item.text, { fontSize: 12, lineHeight: 1.4 }) : null}
    </Column>
  </Box>`;

function Feed() {
  const all = state.resets;
  const shown = all.slice(0, FEED_COUNT);
  return html`<Column gap=${8} fillWidth shrink=${0}>
    <Row gap=${6} alignItems="center" fillWidth>
      ${TX(t("公告标题"), { fontSize: 12, fontWeight: 600 })}
      ${TX(all.length ? t("公告计数", shown.length, all.length) : "", { fontSize: 10, textColor: C.MUTED })}
    </Row>
    ${shown.map(FeedItem)}
    ${all.length > FEED_COUNT ? html`<Row center fillWidth>
      <Link text=${t("查看全部")} url=${SITE} href=${SITE} fontSize=${10} textColor=${C.MUTED} />
    </Row>` : null}
  </Column>`;
}

const Footer = () => TX(t("页脚"), { fontSize: 10, textColor: C.MUTED, textAlign: "center", lineHeight: 1.4, padding: [2, 0, 6, 0] });

// 7. 空态
const Banner = () => html`
  <Row gap=${8} padding=${[8, 10]} radius=${8} background=${C.ROSE} border=${[1, C.INK]}
       alignItems="center" fillWidth shrink=${0}>
    ${Icon("triangle-alert", 13, C.INK)}
    ${TX(state.error, { fontSize: 11, grow: 1, shrink: 1, lineHeight: 1.3 })}
    <Button onClick=${reload}>${t("重试")}</Button>
  </Row>`;

const Problem = () => html`
  <Column gap=${10} center padding=${[36, 20]} fillWidth grow=${1}>
    ${Icon("triangle-alert", 22, C.ACCENT)}
    ${TX(t("加载失败"), { fontSize: 14, fontWeight: 600, textAlign: "center" })}
    ${TX(state.error, { fontSize: 11, textColor: C.MUTED, textAlign: "center", lineHeight: 1.35 })}
    <Button onClick=${reload}>${t("重试")}</Button>
  </Column>`;

const Loading = () => html`
  <Column gap=${12} center padding=${[40, 20]} fillWidth>
    <Spinner />
    ${TX(t("加载中"), { fontSize: 12, textColor: C.MUTED })}
  </Column>`;

function Body() {
  const p = phase();
  if (p === "problem") return Problem();
  if (p === "loading") return Loading();
  return html`
    <Column gap=${12} padding=${[14, 16, 10, 16]} fillWidth>
      ${state.error ? Banner() : null}
      ${Header()}${Hero()}${Watch()}${Stats()}${Calendar()}${Feed()}${Footer()}
    </Column>`;
}

// ---------------------------------------------------------------------------
// 托盘
// ---------------------------------------------------------------------------
const truncate = (text, max) => (String(text).length > max ? `${String(text).slice(0, max - 1)}…` : String(text));

/** 距上次重置的天数文案：托盘标题与刘海 compact.trailing 共用（宿主限制 ≤4 字符） */
function daysLabel() {
  const s = state.status;
  const latest = s && s.latest;
  const days = (s && s.daysSinceLast != null ? s.daysSinceLast : null)
    ?? daysSince((s && s.lastResetAt) || (latest && latest.at) || "");
  if (days != null) {
    // 3d / 12d / 365d 都在 4 字符内；异常值（未来时间、四位数）统一拔到 999d
    const text = `${fmtDays(Math.max(0, days))}d`;
    return text.length > 4 ? "999d" : text;
  }
  return state.error ? "!" : "—";
}

/** 托盘菜单：最新公告（未读 badge + 相对时间 subtitle）、最近 3 条子菜单、打开官网 */
function trayMenu(unread) {
  const latest = state.status && state.status.latest;
  const recent = state.resets.slice(0, MENU_COUNT);
  return [
    {
      id: "agy-latest",
      label: latest ? t("菜单最新公告") : t("菜单无公告"),
      ...(latest && latest.at ? { subtitle: relTime(latest.at) } : {}),
      ...(unread ? { badge: String(unread) } : {}),
      ...(latest && latest.text ? { tooltip: unread ? t("菜单未读公告", unread) : truncate(latest.text, 80) } : {}),
      items: recent.length
        ? recent.map((r, index) => ({
            id: `agy-reset-${r.id || index}`,
            label: truncate(r.text || relTime(r.at), 60),
            subtitle: relTime(r.at),
            tooltip: absTime(r.at, state.tz === "utc"),
            onClick: openSite,
          }))
        : [{ id: "agy-reset-empty", label: t("菜单无公告"), onClick: openSite }],
    },
    { id: "agy-open", label: t("菜单打开官网"), onClick: openSite },
  ];
}

const TRAY_CHART_WIDTH = 119;   // ≤120；宿主上限 240

/**
 * 托盘迷你图：近 30 天重置密度。
 * tray.content 只支持 Row/Column/Text/Spacer/Icon/Chart，没有 Box、背景色和 radius，
 * 所以日历那种一天一格的色块点阵画不出来；改用 Chart 面积图表达同一份数据
 * （x = 天序 0..29，y = 当日重置条数），颜色跟随宿主模板图。
 * 根节点必须是带 type 的节点对象，尺寸放 props，height 固定 22（TrayContentRoot 约束）。
 */
function trayContent() {
  const counts = resetCounts();
  const today = new Date();
  const points = [];
  for (let back = TRAY_CHART_DAYS - 1; back >= 0; back -= 1) {
    const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() - back);
    const key = `${day.getFullYear()}-${pad2(day.getMonth() + 1)}-${pad2(day.getDate())}`;
    points.push({ x: TRAY_CHART_DAYS - 1 - back, y: counts.get(key) || 0 });
  }
  // 1 个 Row + 1 个 Chart = 2 节点，远低于 64 上限
  return {
    type: "Row",
    props: { width: TRAY_CHART_WIDTH, height: 22, alignItems: "center" },
    children: [{
      type: "Chart",
      props: { width: TRAY_CHART_WIDTH, height: 22, type: "area", strokeWidth: 1, series: [{ points }] },
    }],
  };
}

export function tray() {
  const latest = state.status && state.status.latest;
  const item = {
    id: "agy-resets",
    icon: ANTIGRAVITY_ICON,
    iconTemplate: true,
    title: daysLabel(),
    tooltip: latest && latest.text ? `AGY Resets · ${t("托盘最近重置")}${relTime(latest.at)} · ${latest.text.slice(0, 60)}` : "AGY Resets",
    menu: trayMenu(unreadCount()),
  };
  // macOS 才有托盘迷你图；能力由 load() 异步探测后写进 state.trayContent，不支持时只留 title/icon
  if (state.trayContent) item.content = trayContent();
  if (!state.status && state.error) item.error = state.error;
  return item;
}

// ---------------------------------------------------------------------------
// 刘海（Plus）：trailing 天数 + 展开面板摘要，新公告后 30 分钟 activity
// ---------------------------------------------------------------------------
export function notch() {
  const latest = state.status && state.status.latest;
  const out = {
    compact: { trailing: daysLabel() },
    expanded: html`<Column gap=${6} padding=${[8, 12]} fillWidth background=${C.PAPER}>
      <Row gap=${6} alignItems="center" wrap>
        ${TX(t("最新重置标题"), { fontSize: 10, textColor: C.MUTED, singleLine: true })}
        ${latest && latest.at
          ? TX(relTime(latest.at), { fontSize: 13, fontWeight: 700, singleLine: true })
          : TX(t("暂无数据"), { fontSize: 12, fontWeight: 600, singleLine: true })}
        ${latest ? Badges(latest) : null}
      </Row>
      ${latest && latest.text ? TX(truncate(latest.text, 120), { fontSize: 11, lineHeight: 1.35 }) : null}
      <Row center fillWidth padding=${[2, 0, 0, 0]}>
        <Button onClick=${openSite}>${t("菜单打开官网")}</Button>
      </Row>
    </Column>`,
  };
  if (state.activity && state.activity.expiresAt > Date.now()) out.activity = state.activity;
  return out;
}

export function panel() {
  const inner = isSharing()
    ? html`<Column fillWidth height=${SHOT_HEIGHT} background=${C.PAPER}>${Body()}</Column>`
    : html`<Scroll grow=${1} basis=${0} fillWidth>${Body()}</Scroll>`;
  return html`<Column width=${W} height=${H} fontSize=${13} textColor=${C.INK} background=${C.PAPER}
    shortcuts=${{ "CmdOrCtrl+R": reload }}>${inner}</Column>`;
}
