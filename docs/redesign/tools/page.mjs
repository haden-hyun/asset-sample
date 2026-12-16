// 아무 화면(시안 파일·dev·preview URL)에 QA·DOM 덤프·캡처·영역 좌표를 뽑는다. headless Edge/Chrome + CDP, 의존성 없음.
// 사용: node docs/redesign/tools/page.mjs <url|html 경로> [--size 1440x900] [--wait 1500] [--qa] [--cards "<선택자>"]
//        [--dom <out.html>] [--shot <out.png>] [--full] [--rect "<선택자>"]
// 브라우저 경로: 환경 변수 BROWSER(없으면 Windows Edge 기본 위치).
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf(k); return i < 0 ? d : a[i + 1]; }, has = (k) => a.includes(k);
let url = a[0];
if (!url || url.startsWith("--")) { console.error("사용: node page.mjs <url|html 경로> [--size WxH] [--qa] [--cards sel] [--dom f] [--shot f] [--full] [--rect sel]"); process.exit(2); }
if (!/^[a-z]+:/.test(url)) { const [p, q] = url.split("?"); url = pathToFileURL(resolve(p)).href + (q ? "?" + q : ""); }
const [W, H] = opt("--size", "1440x900").split("x").map(Number);
const BROWSER = process.env.BROWSER || "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const PORT = 9300 + Math.floor(Math.random() * 600), prof = mkdtempSync(join(tmpdir(), "cdp-"));
const br = spawn(BROWSER, ["--headless=new", "--disable-gpu", "--hide-scrollbars", `--remote-debugging-port=${PORT}`, `--user-data-dir=${prof}`, "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let target;
for (let i = 0; i < 50 && !target; i++) { await sleep(200); try { target = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find((t) => t.type === "page"); } catch {} }
if (!target) { br.kill(); throw new Error("브라우저 연결 실패: " + BROWSER); }
const ws = new WebSocket(target.webSocketDebuggerUrl), wait = new Map(); let id = 0;
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && wait.has(d.id)) { wait.get(d.id)(d); wait.delete(d.id); } };
const send = (method, params = {}) => new Promise((r, j) => { const n = ++id; wait.set(n, (d) => (d.error ? j(new Error(method + ": " + d.error.message)) : r(d.result))); ws.send(JSON.stringify({ id: n, method, params })); });
const ev = async (expr) => { const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || "evaluate"); return r.result.value; };
try {
  await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await send("Page.enable");
  await send("Page.navigate", { url });
  for (let i = 0; i < 100 && (await ev("document.readyState")) !== "complete"; i++) await sleep(100);
  await ev("document.fonts ? document.fonts.ready.then(() => 1) : 1");
  await sleep(+opt("--wait", "1500")); // 데이터 요청·차트 그리기 대기
  if (has("--qa")) {
    const probe = readFileSync(new URL("./qa-probe.js", import.meta.url), "utf8");
    console.log(await ev(`(${probe.slice(probe.indexOf("(CARDS)"))})(${JSON.stringify(opt("--cards", ".card, .cl-panel"))})`));
  }
  const rs = opt("--rect");
  if (rs) console.log(await ev(`(() => { const e = document.querySelector(${JSON.stringify(rs)}); if (!e) return "rect 없음 ${rs}"; const r = e.getBoundingClientRect(); return "rect " + [r.left, r.top + scrollY, r.right, r.bottom + scrollY].map(Math.round).join(","); })()`));
  const dom = opt("--dom");
  if (dom) { writeFileSync(dom, await ev("document.documentElement.outerHTML")); console.log("dom → " + dom); }
  const shot = opt("--shot");
  if (shot) {
    if (has("--full")) { const fh = await ev("document.documentElement.scrollHeight"); await send("Emulation.setDeviceMetricsOverride", { width: W, height: fh, deviceScaleFactor: 1, mobile: false }); await sleep(300); }
    const { data } = await send("Page.captureScreenshot", { format: "png" });
    writeFileSync(shot, Buffer.from(data, "base64")); console.log("shot → " + shot);
  }
} finally {
  ws.close(); br.kill(); await sleep(300); try { rmSync(prof, { recursive: true, force: true }); } catch {}
}
