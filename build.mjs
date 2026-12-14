// 构建：esbuild 打包 src/main.js（format=esm，第三方库运行时从 esm.sh 引入），注入 .bar 模板写出 agy-resets.bar。
//   node build.mjs         构建
//   node build.mjs --check 校验仓库内 agy-resets.bar：XML 良构、CDATA 语法、无外部依赖、构建新鲜度、apis 与调用点审计
import { build } from "esbuild";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdtempSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ANTIGRAVITY_ICON } from "./src/brand.js";

const OUT = "agy-resets.bar";
const VERSION = "0.4.1";

// 宿主能力声明：必须与 src/ 里的实际调用点对得上（--check 的 apis 审计会校验）
const APIS = ["screenshot", "clipboard", "shell", "notification", "app", "localStorage"];

async function bundle() {
  const result = await build({
    entryPoints: ["src/main.js"],
    bundle: true,
    format: "esm",
    target: "es2022",
    write: false,
    logLevel: "silent",
    // 第三方库运行时从 esm.sh 引入，构建期保持为 import 语句
    external: ["https://*"],
  });
  const js = result.outputFiles[0].text.trimEnd();
  if (js.includes("]]>")) throw new Error("esbuild 产物包含 CDATA 结束符 ]]>，无法嵌入 .bar");
  if (/\brequire\s*\(/.test(js)) throw new Error("esbuild 产物包含 require()，应为纯 ESM");
  return js;
}

// .bar 模板：根元素全部属性 + permissions + inputs + docs + script CDATA。
// 与 v0.1.0 保持一致：无 XML 声明，直接以 <bar> 开头。script 为构建产物，源码在 src/，请勿手改此文件。
// description/docs/inputs 默认英文，<locale lang="zh-Hans"> 提供简体中文（0.2.0–0.3.3 旧宿主忽略 locale，显示默认）。
const template = js => `<bar protocol-version="0"
     id="agy-resets"
     title="AGY Resets"
     version="${VERSION}"
     license="Apache-2.0"
     category="ai"
     refresh="2m"
     keep-alive="true"
     placements="menubar"
     open-mode="flyout"
     pause-on-battery="true"
     notch="true"
     description="Track Antigravity quota reset announcements from agyresets.com and get notified when a new one drops."
     homepage="https://github.com/0tt0/agyresets-bar"
     icon="${ANTIGRAVITY_ICON}">

  <locale lang="zh-Hans" description="追踪 Antigravity 额度重置公告，新公告时提醒" />

  <permissions>
    <network origin="https://esm.sh" />
    <network origin="https://agyresets.com" />
  </permissions>

  <inputs>
    <input name="notifyEnabled"
           type="bool"
           default="true"
           label="New reset alerts"
           help="Notify when a new reset announcement appears. Turned off, no notification is posted; new announcements still show up in the panel and menu.">
      <locale lang="zh-Hans" label="新重置提醒" help="检测到新的额度重置公告时提醒；关闭后不再弹通知，公告仍会出现在面板与菜单里。" />
    </input>
  </inputs>

  <docs><![CDATA[Data comes from the public agyresets.com API, which watches @_mohansolo's posts and compiles Google Antigravity (Gemini/Argon) quota reset announcements. On first load only the latest announcement is recorded; after that it checks every 2 minutes, and a system notification fires when a new announcement appears (toggle "New reset alerts" in settings). The panel shows the latest 3 announcements; open agyresets.com for the full archive. The interface language follows your Metrix.Bar display language (set when the dashboard is installed or reloaded).]]><locale lang="zh-Hans"><![CDATA[数据来自 agyresets.com 的公开 API（监听 @_mohansolo 的推文整理 Google Antigravity 的 Gemini/Argon 额度重置公告）。首次加载只记录最新公告，之后每 2 分钟检查一次，出现新公告时可通过「新重置提醒」开关控制系统通知。面板固定展示最近 3 条公告，完整归档请点击「在官网查看全部」跳转 agyresets.com。界面语言跟随 Metrix.Bar 显示语言（安装或重载看板时确定）。]]></locale></docs>

  <script apis="${APIS.join(" ")}"><![CDATA[
${js}
  ]]></script>
</bar>
`;

// 从 .bar 提取 CDATA 脚本（校验用）
function extractScript(src) {
  const m = src.match(/<script[^>]*><!\[CDATA\[([\s\S]*?)\]\]><\/script>/);
  if (!m) throw new Error("script CDATA not found");
  return m[1];
}

// ---------------------------------------------------------------------------
// apis 审计：src/ 的能力调用点 ↔ <script apis="…"> 声明
// $metrix.xxx 没在 METRIX_APIS 登记也会失败，新增宿主能力时必须先补映射。
// ---------------------------------------------------------------------------
const METRIX_APIS = {
  // 面板 API 目前只用到 screenshot；单独的 $metrix.panel 是能力守卫
  panel: "screenshot",
  "panel.screenshot": "screenshot",
  notify: "notification",
  toast: "notification",
  openURL: "shell",
  invalidate: "app",
  caniuse: "app",
};

// $metrix.system("前缀.*") 按前缀判能力：整行只按方法名映射会把 power./metrics. 错记成 app。
// 未登记的前缀直接失败，新增宿主能力时必须先补这里。
const SYSTEM_API_BY_PREFIX = {
  app: "app",
  shell: "shell",
  power: "battery",
  metrics: "metrics",
  calendar: "calendar",
  network: "metrics",
  input: "keyboard-lock",
};

// 浏览器全局调用点；没有 api 字段的表示宿主不需要 apis 声明
// （刻意不用 caches：要多一个权限，见 AGENTS.md）
const HOST_GLOBALS = [
  { name: "new Notification", re: /\bnew\s+Notification\b/, api: "notification" },
  { name: "navigator.clipboard", re: /\bnavigator\.clipboard\b/, api: "clipboard" },
  { name: "globalThis.caches", re: /\bglobalThis\.caches\b/, api: "caches" },
  { name: "globalThis.localStorage", re: /\blocalStorage\b/, api: "localStorage" },
  { name: "matchMedia", re: /\bmatchMedia\b/ },
];

function sourceFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return entry.name.endsWith(".js") ? [path] : [];
  });
}

/** 扫 src/ 的调用点，与 apis 声明取差集：缺声明抛错（带位置），声明未用只提示 */
function auditApis() {
  const used = new Map();   // api → ["src/store.js:88", …]
  const builtin = new Set();
  const unknown = [];
  const add = (api, where) => {
    if (!used.has(api)) used.set(api, []);
    if (!used.get(api).includes(where)) used.get(api).push(where);
  };

  const lineAt = (text, index) => text.slice(0, index).split("\n").length;

  for (const path of sourceFiles("src")) {
    const text = readFileSync(path, "utf8");
    // 跨行链式调用（`$metrix\n  .openPath(p)`）先拼平，否则整行正则拿不到 `.名字`
    const flat = text.replace(/\n\s*\./g, ".");

    // 1) $metrix.system("前缀.*")：必须能静态看出前缀
    for (const m of flat.matchAll(/\$metrix\s*\.\s*system\s*\(/g)) {
      const where = `${path}:${lineAt(flat, m.index)}`;
      const window = flat.slice(m.index, m.index + 80);
      const lit = window.match(/^\$metrix\s*\.\s*system\s*\(\s*["'`]([a-zA-Z]+)\./);
      if (!lit) throw new Error(`apis 审计未通过：$metrix.system() 的参数不是可静态判断的字面量（${where}），请写成 system("prefix.cmd")`);
      const api = SYSTEM_API_BY_PREFIX[lit[1]];
      if (!api) throw new Error(`apis 审计未通过：$metrix.system("${lit[1]}.*") 的前缀未登记（${where}），请在 SYSTEM_API_BY_PREFIX 里补映射`);
      add(api, where);
    }

    // 2) 其余 $metrix.<链>：整条链一起查，未知名字直接失败
    for (const m of flat.matchAll(/\$metrix\s*((?:\.[\w$]+)+)/g)) {
      const chain = m[1].replace(/\s+/g, "");
      if (chain === ".system") continue; // 已在第 1 步处理
      const api = METRIX_APIS[chain.slice(1)];
      if (api) add(api, `${path}:${lineAt(flat, m.index)}`);
      else unknown.push(`$metrix${chain} @ ${path}:${lineAt(flat, m.index)}`);
    }

    // 3) 计算属性 / 解构别名：静态判断不了，直接失败（假阴性比误报危险）
    if (/\$metrix\s*\[/.test(flat)) throw new Error(`apis 审计未通过：${path} 使用了 $metrix[…] 计算属性，无法静态判断所需 apis`);
    if (/[}\]]\s*=\s*\$metrix\b/.test(flat)) throw new Error(`apis 审计未通过：${path} 把 $metrix 解构/别名了，无法静态判断所需 apis`);

    // 4) 浏览器全局调用点（按行扫即可）
    text.split("\n").forEach((line, index) => {
      const where = `${path}:${index + 1}`;
      for (const site of HOST_GLOBALS) {
        if (!site.re.test(line)) continue;
        if (site.api) add(site.api, where);
        else builtin.add(site.name);
      }
    });
  }

  if (unknown.length) {
    throw new Error(`apis 审计未通过：能力调用尚未登记（在 build.mjs 的 METRIX_APIS 里补映射）\n  ${unknown.join("\n  ")}`);
  }
  const missing = [...used.keys()].filter(api => !APIS.includes(api));
  if (missing.length) {
    const detail = missing.map(api => `${api} ← ${used.get(api).join(", ")}`).join("\n  ");
    throw new Error(`apis 审计未通过：已调用但 <script apis> 未声明\n  ${detail}`);
  }
  return { used, builtin, unused: APIS.filter(api => !used.has(api)) };
}

function validate(path) {
  const src = readFileSync(path, "utf8");
  // XML 良构的最低限度结构断言（无 XML 解析器依赖；与 v0.1.0 一致，无 XML 声明）
  if (!/^\s*<bar\b/.test(src)) throw new Error("bar 根元素开头异常");
  if (!src.trimEnd().endsWith("</bar>")) throw new Error("bar 根元素未闭合");
  const opens = (src.match(/<bar\b/g) || []).length, closes = (src.match(/<\/bar>/g) || []).length;
  if (opens !== 1 || closes !== 1) throw new Error("bar 根元素数量异常");
  const cdataOpens = (src.match(/<!\[CDATA\[/g) || []).length;
  const cdataCloses = (src.match(/\]\]>/g) || []).length;
  if (cdataOpens !== cdataCloses) throw new Error("CDATA 定界符数量不配对");
  // node --check（提取 CDATA 为 .mjs）
  const js = extractScript(src);
  const dir = mkdtempSync(join(tmpdir(), "bar-check-"));
  const file = join(dir, "script.mjs");
  writeFileSync(file, js);
  execFileSync(process.execPath, ["--check", file], { stdio: "pipe" });
  return js;
}

if (process.argv.includes("--check")) {
  const current = readFileSync(OUT, "utf8");
  const audit = auditApis();                       // 能力调用点 ↔ apis 声明
  console.log(`apis 审计：声明 [${APIS.join(" ")}] ｜ 调用 [${[...audit.used.keys()].join(" ")}]`
    + (audit.builtin.size ? ` ｜ 免声明 [${[...audit.builtin].join(" ")}]` : ""));
  if (audit.unused.length) console.log(`提示：apis 声明未使用 —— ${audit.unused.join(" ")}`);
  validate(OUT);                                   // 良构 + 语法
  const fresh = await bundle();
  const expected = template(fresh);
  if (current !== expected) {
    throw new Error("agy-resets.bar 与 src/ 构建结果不一致，请重跑 node build.mjs");
  }
  console.log(`check 通过：XML 良构、CDATA 语法有效、第三方库保持 esm.sh 运行时 import、与 src/ 构建一致、apis 审计无缺声明（${VERSION}）`);
} else {
  const js = await bundle();
  writeFileSync(OUT, template(js));
  validate(OUT);
  console.log(`构建完成：${OUT}（脚本 ${js.split("\n").length} 行，第三方库运行时从 esm.sh 引入）`);
}
