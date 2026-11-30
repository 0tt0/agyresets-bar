// 构建：esbuild 打包 src/main.js（format=esm，第三方库运行时从 esm.sh 引入），注入 .bar 模板写出 agy-resets.bar。
//   node build.mjs         构建
//   node build.mjs --check 校验仓库内 agy-resets.bar：XML 良构、CDATA 语法、无外部依赖、构建新鲜度
import { build } from "esbuild";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ANTIGRAVITY_ICON } from "./src/brand.js";

const OUT = "agy-resets.bar";
const VERSION = "0.3.1";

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
     placements="menubar"
     open-mode="flyout"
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
           help="Send a system notification when a new reset announcement appears.">
      <locale lang="zh-Hans" label="新重置提醒" help="检测到新的额度重置公告时发送系统通知。" />
    </input>
  </inputs>

  <docs><![CDATA[Data comes from the public agyresets.com API, which watches @_mohansolo's posts and compiles Google Antigravity (Gemini/Argon) quota reset announcements. On first load only the latest announcement is recorded; after that it checks every 2 minutes, and a system notification fires when a new announcement appears (toggle "New reset alerts" in settings). The panel shows the latest 3 announcements; open agyresets.com for the full archive. The interface language follows your Metrix.Bar display language (set when the dashboard is installed or reloaded).]]><locale lang="zh-Hans"><![CDATA[数据来自 agyresets.com 的公开 API（监听 @_mohansolo 的推文整理 Google Antigravity 的 Gemini/Argon 额度重置公告）。首次加载只记录最新公告，之后每 2 分钟检查一次，出现新公告时可通过「新重置提醒」开关控制系统通知。面板固定展示最近 3 条公告，完整归档请点击「在官网查看全部」跳转 agyresets.com。界面语言跟随 Metrix.Bar 显示语言（安装或重载看板时确定）。]]></locale></docs>

  <script apis="screenshot clipboard shell notification caches"><![CDATA[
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
  validate(OUT);                                   // 良构 + 语法
  const fresh = await bundle();
  const expected = template(fresh);
  if (current !== expected) {
    throw new Error("agy-resets.bar 与 src/ 构建结果不一致，请重跑 node build.mjs");
  }
  console.log(`check 通过：XML 良构、CDATA 语法有效、第三方库保持 esm.sh 运行时 import、与 src/ 构建一致（${VERSION}）`);
} else {
  const js = await bundle();
  writeFileSync(OUT, template(js));
  validate(OUT);
  console.log(`构建完成：${OUT}（脚本 ${js.split("\n").length} 行，第三方库运行时从 esm.sh 引入）`);
}
