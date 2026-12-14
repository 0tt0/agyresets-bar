# AGENTS.md

给接手这个仓库的 agent / 开发者看的实现说明。使用者文档见 [README](README.md)。

## 架构

```
src/
├─ main.js        Worker 入口：scheduled / render / event
├─ store.js       状态与五个状态机
├─ api.js         取数：ofetch + destr，形状归一（含 models / plans / trigger）
├─ time.js        dayjs 格式化（相对时间 / 绝对时间 / 月份标签）
├─ icons.js       lucide 内联图标 + Antigravity 官方 mark
├─ brand.js       Antigravity 单色 mark（构建脚本也从这里取，故与 icons.js 分开）
├─ constants.js   尺寸、接口地址、展示条数
├─ i18n.js        中英文案（键名即中文原文）
└─ ui/
   ├─ theme.js    色板 + 原子组件（htm 模板），含范围徽章
   └─ panel.js    Header / Hero / Watch / Stats / Calendar / Feed / Footer
```

依赖方向单向：`ui/* → ui/theme → store → api / time → constants`。`api.js` 不引用任何 UI。

`brand.js` 单独存在是因为 `build.mjs` 需要它注入根元素图标，而 `icons.js` 会 import esm.sh 的 lucide —— Node 无法加载 https 模块。

## 状态机

全部在 `store.js`，都是显式字段。

| 机器 | 字段 | 状态 | 说明 |
| --- | --- | --- | --- |
| fetch | `fetch` | `idle` / `loading` / `ready` / `error` | `inflight` Promise 去重；失败保留旧数据 |
| phase | 派生 | `ready` / `loading` / `problem` | 有数据就是 ready（错误降级为横幅） |
| tz | `tz` | `local` / `utc` | 时间显示时区，localStorage 持久化 |
| notify | `seenId` | 已武装 / 未武装 | 重启从快照恢复，首次无快照时只记录最新公告 id（不通知），之后 id 变化才提醒 |
| read | `readId` | 未读 / 已读 | 比 `readId` 新的公告算未读（托盘 badge）；面板展开即已读，localStorage 持久化 |
| share | `sharing` | `true` / `false` | 截图前先切「分享态」渲染完整内容，截完恢复 |

## 徽章

公告比 Codex 版多 `models` / `plans` / `trigger` 三个字段，合成一句话展示：

- `models=["all"]` → 全部模型；`["gemini"]` → Gemini；多个用 ` + ` 连接；`unspecified` 丢弃
- `plans=["all"]` → 全员；`["paid"]` → 付费
- `trigger` 只在 `incident` / `product_release` / `weekly` 时显示，其余不占位

## 依赖策略

第三方库**运行时**从 esm.sh 引入，不落库（构建时 `external: ["https://*"]`）。当前用到：`htm`、`lucide`、`dayjs`（含 relativeTime 插件）。

`es-toolkit`（主包超出 15s 预算、子路径 404）与 `date-fns`（冷启动 6.2s）实测不可用，别再加回来。

## 构建与校验

```sh
pnpm install
pnpm build      # src/ → agy-resets.bar
pnpm check      # XML、脚本语法、与 src/ 构建一致、apis 与调用点审计
```

- `pnpm-workspace.yaml` 的 `allowBuilds: esbuild` 是 pnpm 12 的构建脚本授权；`package.json` 里的 `pnpm.onlyBuiltDependencies` 在 pnpm 12 已被忽略（实测打 WARN），不要再往 package.json 里加。

`--check` 的 apis 审计：`build.mjs` 里的 `METRIX_APIS` / `HOST_GLOBALS` 把 `$metrix.*`、`new Notification`、`navigator.clipboard`、`localStorage`、`matchMedia`、`globalThis.caches` 映射到 apis 名，与 `<script apis="…">` 取差集。缺声明或未登记的调用点会让 check 失败并打印 `文件:行号`，“声明未用”只提示。

## 宿主能力边界（实测）

- **离线兜底用 localStorage，不用 `caches`**：少一个 `apis` 权限，逻辑也少一层。
- **`Progress` / `Badge` 等组件用 `textColor` 着色**；面板 `Progress` 的 `color` 不存在。
- **htm 里 `undefined` 会被当成属性值**：条件属性用 `...${{ k: v }}` 展开。
- **自定义请求头会炸**：只传 `Accept`，别传 `User-Agent`。
- **截图必须先等面板 commit**：同步直调 `$metrix.panel.screenshot` 会报 context canceled。
- **分享态高度固定**（`SHOT_HEIGHT`）：常规面板 600 高 + `Scroll` 会裁掉内容。
- **托盘迷你图只有 macOS**：`$metrix.caniuse("render.tray.content")` 返回 **Promise**，在 `load()` 里 `await` 后写进 `state.trayContent`，render 只同步读布尔值；false 就不返回 `content`，`title` / `icon` 必须保留降级。
- **`tray.content` 不是面板组件树**：根节点是 `{ type, props: { width, height: 22 }, children }`，只能用 `Row` / `Column` / `Text` / `Spacer` / `Icon` / `Chart`，没有 `Box`、`background`、`radius`（现用 1 Row + 1 Chart 面积图，119×22）。
- **刘海**：根属性 `notch="true"`，`render().notch` 的 `compact.trailing` ≤ 4 字符，`activity` 存活 ≤ 8h（现用 30 分钟）。
- **`pause-on-battery="true"` 只停周期刷新**：休眠唤醒走 `event("system", {type:"power.resume"})` 或 `scheduled` 的 `env.reason === "resume"`，两条路径都要补拉。

## 截图

`README` 里的图由本地 API 真实渲染：

```sh
POST /v0/check  {"source": "...", "scheduled": true, "screenshot": {"theme": "light", "width": 380, "height": 600, "scale": 2}}
```
