// 时间格式化：dayjs（运行时从 esm.sh 引入），中文 locale 跟随界面语言。

import dayjs from "https://esm.sh/dayjs";
import relativeTime from "https://esm.sh/dayjs/plugin/relativeTime";
import "https://esm.sh/dayjs/locale/zh-cn";
import { LANG } from "./i18n.js";

dayjs.extend(relativeTime);
const loc = () => (LANG === "zh" ? "zh-cn" : "en");

// 相对时间：中英两套实现，兼容未来时间（值守预测）→ 中文「x 天后」/ 英文「in 2d」
export function relTime(iso) {
  const d = dayjs(iso);
  return d.isValid() ? d.locale(loc()).fromNow() : "—";
}

// 绝对时间：本地默认时区 / UTC（utc 由调用方传 state.tzMode === "utc"）
export function absTime(iso, utc) {
  const d = dayjs(iso);
  if (!d.isValid()) return "—";
  const fmt = utc ? "YYYY-MM-DD HH:mm" : "YYYY-MM-DD HH:mm";
  return (utc ? d.utc() : d).format(fmt) + (utc ? " UTC" : "");
}

// 日历月份标签：中文「N月」，英文缩写（Jan…）；对应标签宽度随语言微调。
const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
export const monthLabel = m => dayjs().month(m).locale(loc()).format("MMM");
export const monthLabelWidth = () => (LANG === "zh" ? 26 : 30);

export const pad2 = n => String(n).padStart(2, "0");
export const hhmm = t => dayjs(t).format("HH:mm");
export const daysSince = iso => { const d = dayjs(iso); return d.isValid() ? dayjs().diff(d, "day", true) : null; };
// 保留一位小数，整数不带小数点
export const fmtDays = v => String(v >= 10 ? Math.round(v) : Math.round(v * 10) / 10);
