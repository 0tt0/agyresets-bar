// 取数与归一：/status 与 /resets 两个端点。公告比 Codex 版多 models / plans / trigger 三个范围字段。

import { ofetch } from "https://esm.sh/ofetch";
import { destr } from "https://esm.sh/destr";
import { API } from "./constants.js";
import { t } from "./i18n.js";

const num = value => (Number.isFinite(value) ? value : null);
const list = value => (Array.isArray(value) ? value.map(String) : []);

const reset = raw => {
  if (!raw || typeof raw !== "object") return null;
  const item = {
    id: String(raw.id || ""),
    at: String(raw.announced_at || ""),
    text: String(raw.text || ""),
    url: String((raw.source && raw.source.url) || ""),
    models: list(raw.models),
    plans: list(raw.plans),
    trigger: String(raw.trigger || ""),
  };
  return item.id || item.at || item.text ? item : null;
};

const status = body => {
  const data = (body && body.data) || {};
  const stats = data.stats || {};
  return {
    latest: reset(data.latest_reset),
    scheduled: reset(data.scheduled_reset),
    watch: reset(data.active_watch),
    total: num(Number(stats.total)),
    lastResetAt: String(stats.last_reset_at || ""),
    daysSinceLast: num(Number(stats.days_since_last)),
    avgIntervalDays: num(Number(stats.avg_interval_days)),
    longestGapDays: num(Number(stats.longest_gap_days)),
  };
};

/** 取 JSON；非 2xx 与解析失败都抛同一条用户可读错误 */
async function get(path) {
  let text;
  try {
    text = await ofetch(`${API}${path}`, { responseType: "text", retry: 0, timeout: 10000 });
  } catch (e) {
    throw new Error(t("网络错误", (e && e.status) || ""));
  }
  const body = destr(text);
  if (!body || typeof body !== "object") throw new Error(t("格式错误"));
  return body;
}

export async function fetchAll() {
  const [st, rows] = await Promise.all([get("/status"), get("/resets?limit=100")]);
  const resets = Array.isArray(rows && rows.data) ? rows.data.map(reset).filter(Boolean) : [];
  return { status: status(st), resets };
}
