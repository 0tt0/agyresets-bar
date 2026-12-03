// Worker 入口：定时刷新 + 拉取式渲染 + 事件。

import { loading, markRead, phase, refresh, reload, state } from "./store.js";
import { notch, panel, tray } from "./ui/panel.js";

export default {
  // 周期刷新；系统休眠唤醒时宿主也会带 env.reason === "resume" 走这里，同样需要刷新
  async scheduled(env) {
    await refresh(env);
  },

  render() {
    return { tray: tray(), notch: notch(), panel: panel() };
  },

  event(name, payload) {
    // 休眠唤醒：pause-on-battery 只停周期刷新，唤醒后立刻补拉一次
    if (name === "system") {
      if (payload && payload.type === "power.resume") reload();
      return;
    }
    // 面板展开 = 公告已读；超过 2 分钟未在加载时补拉过则刷新，避免展示陈旧数据
    if (name === "lifecycle" && payload && payload.type === "expand") {
      markRead();
      if (!loading() && phase() === "ready" && Date.now() - state.lastLoadedAt > 120e3) reload();
    }
  },
};
