// 语言与文案字典。
// 语言跟随宿主（Metrix.Bar）显示语言：Worker 创建时捕获的 navigator.language 快照（BCP 47）。
// zh* → 中文，其余 → 英文；无 languagechange 事件，切换系统/宿主语言后需重载看板才生效。
// 注：agyresets.com 是英文站，框架文案按语言翻译，公告 text 原样展示。

// 语言跟随宿主：初始取 navigator.language，读到 app.locale 后覆盖
let lang = String(navigator.language || "en").toLowerCase().startsWith("zh") ? "zh" : "en";

export const LANG = () => lang;

export function setLang(locale) {
  const tag = String(locale || "").toLowerCase();
  if (tag.startsWith("zh")) lang = "zh";
  else if (/^[a-z]{2}(-|$)/.test(tag)) lang = "en";
}

// agyresets.com 无本地化路径，两种语言都取主站
export const SITE = "https://agyresets.com";

// 键名用简体中文语义命名；带参数的条目是函数。t(key, ...args) 取词。
const I18N = {
  zh: {
    "副标题": "帮你盯着 Antigravity 重置",
    "刷新按钮": "刷新",
    "分享按钮": "截图",
    "未加载": "尚未获取",
    "更新时间": ts => ts + " 更新",
    "请求失败后缀": " · 上次失败",
    "本地时区": "本地",
    "UTC时区": "UTC",
    "最新重置标题": "上次重置",
    "暂无数据": "暂无数据",
    "等待数据": "等待数据",
    "徽章全部模型": "全部模型",
    "徽章全员": "全员",
    "徽章付费": "付费",
    "待定重置": "待定",
    "值守中": "值守",
    "值守标题": "值守",
    "值守说明": "预测，非官方",
    "统计次数": "重置次数",
    "统计次数值": n => String(n),
    "统计间隔": "平均间隔",
    "统计最长": "最长间隔",
    // 统计瓦片保留一位小数（与 agyresets.com 首页「13.2d / 44d」一致），不走 fmtDays 的取整
    "统计天数值": v => String(Math.round(v * 10) / 10) + " 天",
    "日历标题": "重置日历",
    "图例重置": "蓝紫 = 重置",
    "日历重置": "重置",
    "日历格提示": (key, label) => key + (label ? " · " + label : " 无重置"),
    "触发事故": "事故",
    "触发发版": "发版",
    "触发每周": "每周额度",
    "公告标题": "公告",
    "公告计数": (shown, total) => shown + " / " + total,
    "查看全部": "查看全部 →",
    "公告点击提示": " · 点击在 X 上查看",
    "重试": "重试",
    "页脚": "数据来自 agyresets.com · 与 Google 无关联",
    "加载失败": "加载失败",
    "加载中": "正在获取数据…",
    "网络错误": status => "请求失败：HTTP " + status,
    "格式错误": "响应无效。",
    "通知标题": "Antigravity 额度已重置",
    "通知兜底": "点击查看公告",
    "截图不支持": "请升级 Metrix.Bar",
    "截图成功": "已复制截图",
    "截图失败": msg => "截图失败：" + msg,
    "托盘最近重置": "最近重置 ",
    "菜单最新公告": "最新公告",
    "菜单无公告": "暂无公告",
    "菜单未读公告": n => n + " 条未读",
    "菜单打开官网": "打开 agyresets.com",
  },
  en: {
    "副标题": "Watching Antigravity resets",
    "刷新按钮": "Refresh",
    "分享按钮": "Screenshot",
    "未加载": "Not loaded",
    "更新时间": ts => "Updated " + ts,
    "请求失败后缀": " · last failed",
    "本地时区": "Local",
    "UTC时区": "UTC",
    "最新重置标题": "Last reset",
    "暂无数据": "No data yet",
    "等待数据": "Waiting for data",
    "徽章全部模型": "All models",
    "徽章全员": "Everyone",
    "徽章付费": "Paid",
    "待定重置": "Scheduled",
    "值守中": "Watching",
    "值守标题": "Watchlist",
    "值守说明": "Prediction, not official",
    "统计次数": "Resets",
    "统计次数值": n => String(n),
    "统计间隔": "Avg. interval",
    "统计最长": "Longest gap",
    "统计天数值": v => String(Math.round(v * 10) / 10) + " d",
    "日历标题": "Reset calendar",
    "图例重置": "Violet = reset",
    "日历重置": "reset",
    "日历格提示": (key, label) => key + (label ? " · " + label : " · no reset"),
    "触发事故": "Incident",
    "触发发版": "Release",
    "触发每周": "Weekly quota",
    "公告标题": "Announcements",
    "公告计数": (shown, total) => shown + " / " + total,
    "查看全部": "View all →",
    "公告点击提示": " · click to open on X",
    "重试": "Retry",
    "页脚": "Data from agyresets.com · not affiliated with Google",
    "加载失败": "Failed to load",
    "加载中": "Fetching data…",
    "网络错误": status => "Request failed: HTTP " + status,
    "格式错误": "Invalid response.",
    "通知标题": "Antigravity quota reset",
    "通知兜底": "Click to open the announcement",
    "截图不支持": "Update Metrix.Bar to screenshot",
    "截图成功": "Screenshot copied",
    "截图失败": msg => "Screenshot failed: " + msg,
    "托盘最近重置": "last reset ",
    "菜单最新公告": "Latest announcement",
    "菜单无公告": "No announcements",
    "菜单未读公告": n => n + " unread",
    "菜单打开官网": "Open agyresets.com",
  },
};

export const t = (key, ...args) => {
  const v = (I18N[lang] || {})[key];
  return v === undefined ? key : (typeof v === "function" ? v(...args) : v);
};
