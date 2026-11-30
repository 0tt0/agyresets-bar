// 图标：UI 图标用 lucide（运行时从 esm.sh 引入）；品牌 mark 是产品官方 SVG，作为托盘模板图。

import { icons } from "https://esm.sh/lucide";

/** lucide 图标的键是 PascalCase（TriangleAlert），这里接受 kebab-case 写法 */
const pascal = name => String(name).split(/[-_\s]+/).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join("");

/** Lucide 图标 → 内联 SVG（currentColor 着色，配合宿主深浅色自适应） */
export const lucide = name => {
  const node = icons[name] || icons[pascal(name)];
  if (!node) return "";
  const body = node.map(([tag, attrs]) => `<${tag} ${Object.entries(attrs).map(([k, v]) => `${k}="${v}"`).join(" ")} />`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
};

// Antigravity 官方单色 mark（托盘模板图，currentColor 随系统深浅色反转）
export { ANTIGRAVITY_ICON } from "./brand.js";
