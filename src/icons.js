// 图标：UI 图标用 lucide（esm.sh 运行时）；Antigravity 官方 mark 作为托盘模板图。

import { icons } from "https://esm.sh/lucide";
import { ANTIGRAVITY_ICON, ANTIGRAVITY_MARK } from "./brand.js";

/** lucide 导出 PascalCase 键，这里接受 kebab-case */
const pascal = name => String(name).split(/[-_\s]+/).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join("");

/** Lucide 图标 → 内联 SVG（currentColor 着色） */
export const lucide = name => {
  const node = icons[name] || icons[pascal(name)];
  if (!node) return "";
  const body = node.map(([tag, attrs]) => `<${tag} ${Object.entries(attrs).map(([k, v]) => `${k}="${v}"`).join(" ")} />`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
};

export { ANTIGRAVITY_ICON, ANTIGRAVITY_MARK };
