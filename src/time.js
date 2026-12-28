// 时间格式化：dayjs（esm.sh 运行时），中文 locale 跟随界面语言。

import dayjs from "https://esm.sh/dayjs";
import relativeTime from "https://esm.sh/dayjs/plugin/relativeTime";
import utcPlugin from "https://esm.sh/dayjs/plugin/utc";
import "https://esm.sh/dayjs/locale/zh-cn";
import { LANG } from "./i18n.js";

dayjs.extend(relativeTime);
dayjs.extend(utcPlugin);

const at = value => dayjs(value).locale(LANG() === "zh" ? "zh-cn" : "en");

/** 4 天前 / 2 hours ago */
export const relTime = iso => (at(iso).isValid() ? at(iso).fromNow() : "—");

/** 2026-11-26 15:19（utc 时加后缀） */
export const absTime = (iso, utc = false) => {
  const d = at(iso);
  if (!d.isValid()) return "—";
  return `${(utc ? d.utc() : d).format("YYYY-MM-DD HH:mm")}${utc ? " UTC" : ""}`;
};

export const pad2 = n => String(n).padStart(2, "0");
export const hhmm = ts => dayjs(ts).format("HH:mm");

/** 距今多少天（含小数） */
export const daysSince = iso => (at(iso).isValid() ? dayjs().diff(at(iso), "day", true) : null);

/** 一位小数，整数不带小数点 */
export const fmtDays = v => String(v >= 10 ? Math.round(v) : Math.round(v * 10) / 10);

/** 月份标签：中文「11月」，英文「Nov」 */
export const monthLabel = month => dayjs().month(month).locale(LANG() === "zh" ? "zh-cn" : "en").format("MMM");

export const monthLabelWidth = () => (LANG() === "zh" ? 26 : 30);
