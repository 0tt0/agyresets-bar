# AGY Resets Bar

[English](README.md) · **简体中文**

别再错过 Antigravity 的额度重置。

<img src="docs/screenshot.webp" width="520" alt="AGY Resets 面板：最近一次重置、统计、四个月日历与公告流">

[Metrix.Bar](https://metrix.bar) 的菜单栏看板：盯着 [agyresets.com](https://agyresets.com) 上 Google Antigravity（Gemini / Argon）的重置公告，一有新的就告诉你。

## 安装

打开下面的链接，再打开下载到的文件即可——Metrix.Bar 能直接导入 `.bar` 看板。

- [`agy-resets.bar`](https://cdn.jsdelivr.net/gh/0tt0/agyresets-bar@v0.4.0/agy-resets.bar)

或者把下面这串粘到浏览器地址栏，直接从 CDN 导入：

```text
metrixbar://install?url=https%3A%2F%2Fcdn.jsdelivr.net%2Fgh%2F0tt0%2Fagyresets-bar%40v0.4.0%2Fagy-resets.bar&sha256=0692e740624c569cc5b2a47f8b399166ce3c5b77ea93c69b208305287796faa4
```

GitHub 会过滤掉 Markdown 里的自定义 scheme，所以这行是待复制的文本而不是可点的链接。

## 能做什么

- **距上次重置过了多久**，本地时间或 UTC 任选。
- **范围徽章**——每次重置覆盖哪些模型（Gemini、Argon、全部）和哪些套餐（所有人、付费）。
- **四个月日历**——看的是节奏，不只是最新一条。
- **统计**——重置总次数、平均间隔、最长空档，与 agyresets.com 首页一致。
- **有新公告时发通知**——安装时不会拿旧公告打扰你；点通知直接跳到那条公告。
- **托盘菜单回答「有什么变化」**——最新公告及距今时间、未读数、最近三条一键打开，菜单栏还有一条 30 天重置点带（macOS）。
- **刘海读数**（Plus）——一眼看到距上次重置的天数，展开后有最新公告和直达网站的入口。
- **重启或断网后有缓存**——显示上一次的好数据，并标明这是上次刷新失败。
- **一键截图分享。**

## 注意事项

- 每 **2 分钟**刷新一次。请求失败时保留上次的好数据，并提供重试。
- 请求直连 `agyresets.com`，因此该域名必须可达。
- 提醒默认开启；在设置里关掉后，新公告只会安静记录，不再弹通知。
- 电池供电时暂停定时刷新，恢复供电或唤醒后立刻刷一次。
- 界面语言跟随 Metrix.Bar 的显示语言（`zh*` 为中文，其余为英文）。

## 来源与许可

数据来自公开的 [agyresets.com](https://agyresets.com) API（跟踪 @_mohansolo）。与 agyresets.com、Google、Antigravity 均无关联。

从源码构建、架构说明与所规避的宿主怪癖都写在 [AGENTS.md](AGENTS.md) 里。

[Apache-2.0](LICENSE)。「Google」「Antigravity」「Gemini」「Argon」是 Google 的商标，此处仅用于指明所监控的服务。
