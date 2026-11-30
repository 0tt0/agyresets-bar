// Worker 入口：定时刷新 + 拉取式渲染 + 事件。

import { isSharing, reload, loading, phase, refresh, state } from "./store.js";
import { panel, tray } from "./ui/panel.js";

export default {
  async scheduled(env) {
    await refresh(env);
  },

  render() {
    return { tray: tray(), panel: panel() };
  },

  event(name, payload) {
    // 面板展开超过 2 分钟且未在加载时补拉一次，避免展示陈旧数据
    if (name === "lifecycle" && payload && payload.type === "expand" && !loading() && phase() === "ready") {
      if (Date.now() - state.lastLoadedAt > 120e3) reload();
    }
  },
};
