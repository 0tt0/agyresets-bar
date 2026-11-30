// UI 基座：htm 模板、色板、原子组件。展示层只依赖这里与 store 的派生值。

import htm from "https://esm.sh/htm";
import { lucide } from "../icons.js";
import { t } from "../i18n.js";

/** htm → 宿主组件树 { type, props, children } */
export const html = htm.bind((type, props, ...children) => {
  const kids = children.flat(8).filter(c => c !== null && c !== undefined && c !== false)
    .map(c => (typeof c === "string" || typeof c === "number" ? String(c) : c));
  const node = { type, props: props || {} };
  if (kids.length) node.children = kids;
  return node;
});

export const TX = (text, props) => ({ type: "Text", props: { text: String(text ?? ""), ...props } });

/** 奶油纸质色板（单一主题） */
export const C = {
  PAPER: "#fff4dd",
  CARD: "#fffdf7",
  INK: "#26201a",
  ACCENT: "#6a5cff",
  SUN: "#ffd84d",
  ROSE: "#ffb9cc",
  SKY: "#a5dcff",
  MUTED: "#8a7a63",
  TILE: "#f1e6c8",
  LINE: "#e8d9b0",
  HOVER: "#f3e9cf",
  TODAY: "#b9a883",
  HAIR: "#f0e4c6",
};

export const Icon = (name, size, color, extra) =>
  html`<Icon svg=${lucide(name)} width=${size} height=${size} fontSize=${size} textColor=${color} shrink=${0} ...${extra || {}} />`;

/** 卡片 */
export const card = (children, extra) =>
  html`<Box background=${C.CARD} border=${[1, C.HAIR]} radius=${13} padding=${14} fillWidth shrink=${0} ...${extra || {}}>${children}</Box>`;

/** 图标按钮：悬停变色，busy 时自转 */
export const IconButton = (name, label, onClick, busy) =>
  html`<Column width=${26} height=${26} center radius=${7} shrink=${0} label=${label} tooltip=${label} cursor="pointer"
    hover=${{ background: C.HOVER }} pressed=${{ background: C.TILE }} onClick=${onClick}>
    ${Icon(name, 14, C.INK, busy ? {
      keyframes: { duration: 900, repeat: -1, ease: "linear", frames: [{ at: 0, rotate: 0 }, { at: 1, rotate: 360 }] },
    } : null)}
  </Column>`;

/** 范围徽章：models + plans 合成一句话，无有效信息时不渲染 */
export const ScopeBadge = item => {
  const label = scopeLabel(item);
  if (!label) return null;
  return html`<Badge text=${label} background=${C.ACCENT} textColor=${C.CARD}
    fontSize=${10} fontWeight=${600} padding=${[2, 6]} radius=${6} shrink=${0} />`;
};

/** models=["all"] → 全部模型；["gemini"] → Gemini；plans=["all"] → 全员；["paid"] → 付费 */
function scopeLabel(item) {
  const pretty = list => list
    .filter(x => x && x !== "unspecified")
    .map(x => x.charAt(0).toUpperCase() + x.slice(1))
    .join(" + ");
  const models = (item && item.models) || [];
  const plans = (item && item.plans) || [];
  const modelText = models.includes("all") ? t("徽章全部模型") : pretty(models);
  const planText = plans.includes("all") ? t("徽章全员") : plans.includes("paid") ? t("徽章付费") : pretty(plans);
  return [modelText, planText].filter(Boolean).join(" · ");
}

/** 触发来源（只在明确时显示）：事故 / 发版 / 每周额度 */
const TRIGGERS = { incident: "触发事故", product_release: "触发发版", weekly: "触发每周" };
export const triggerLabel = item => t(TRIGGERS[String((item && item.trigger) || "")] || "");

/** 色块图例 */
export const swatch = (color, label) =>
  html`<Row gap=${4} alignItems="center">
    <Box width=${8} height=${8} radius=${2} background=${color} shrink=${0} />
    ${TX(label, { fontSize: 10, textColor: C.MUTED })}
  </Row>`;
