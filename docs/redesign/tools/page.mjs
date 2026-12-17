// 아무 화면(시안 파일·dev·preview URL)에 QA·DOM 덤프·캡처·영역 좌표를 뽑는다. headless Edge/Chrome + CDP, 의존성 없음.
// 사용: node docs/redesign/tools/page.mjs <url|html 경로> [--size 1440x900] [--wait 1500] [--qa] [--cards "<선택자>"]
//        [--dom <out.html>] [--shot <out.png>] [--full] [--rect "<선택자>"]
//        [--theme light|dark] [--pre <js 파일|식>] [--console]
// --theme: 새 문서 전에 앱 표시 설정(localStorage "hja.display")의 theme 을 넣고 prefers-color-scheme 도 같은 값으로 흉내 낸다
//          (앱 = 저장값, 시안 = 기본 '기기' 설정이 흉내 낸 값을 따른다).
// --pre:   새 문서마다 페이지 스크립트보다 먼저 실행할 JS(파일 경로면 그 내용, 아니면 식 그대로). 예: 저장값 · 플래그 심기.
// --console: 콘솔 error · 잡히지 않은 예외를 끝에 `console errors n` 줄로 낸다(경고는 세지 않는다).
// 브라우저 경로: 환경 변수 BROWSER(없으면 Windows Edge 기본 위치). 리눅스 headless 는 BROWSER_ARGS="--no-sandbox" 처럼 인자를 더한다.
// 임시 프로필(<tmp>/cdp-*)은 정상 · 오류 · Ctrl+C 종료 모두에서 브라우저가 끝난 뒤 지운다. 브라우저 자체 임시 파일도 그 안에 둔다(TMPDIR).
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync, mkdtempSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf(k); return i < 0 ? d : a[i + 1]; }, has = (k) => a.includes(k);
let url = a[0];
if (!url || url.startsWith("--")) { console.error("사용: node page.mjs <url|html 경로> [--size WxH] [--wait ms] [--qa] [--cards sel] [--dom f] [--shot f] [--full] [--rect sel] [--theme light|dark] [--pre js] [--console]"); process.exit(2); }
if (!/^[a-z]+:/.test(url)) { const [p, q] = url.split("?"); url = pathToFileURL(resolve(p)).href + (q ? "?" + q : ""); }
const [W, H] = opt("--size", "1440x900").split("x").map(Number);
const THEME = opt("--theme");
if (THEME && !["light", "dark"].includes(THEME)) { console.error("--theme 은 light | dark"); process.exit(2); }
const PRE = opt("--pre");
const BROWSER = process.env.BROWSER || "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const EXTRA = (process.env.BROWSER_ARGS || "").split(/\s+/).filter(Boolean);
const PORT = 9300 + Math.floor(Math.random() * 600), prof = mkdtempSync(join(tmpdir(), "cdp-"));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 자식 프로세스 묶음(detached = 새 프로세스 그룹)으로 띄워 끝낼 때 렌더러 · GPU 등 하위 프로세스까지 한 번에 끝낸다(윈도는 그룹 신호가 없어 본 프로세스만)
const WIN = process.platform === "win32";
const br = spawn(BROWSER, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--no-first-run", "--no-default-browser-check", `--remote-debugging-port=${PORT}`, `--user-data-dir=${prof}`, ...EXTRA, "about:blank"],
  { stdio: "ignore", detached: !WIN, env: { ...process.env, TMPDIR: prof, TMP: prof, TEMP: prof } });
const killBr = (sig = "SIGTERM") => { try { if (!WIN && br.pid) process.kill(-br.pid, sig); else br.kill(sig); } catch {} };
// CDP 응답을 기다리는 동안에도 이벤트 루프가 비지 않게(WebSocket 만으로는 프로세스가 살아 있지 않아 await 중에 끝나 정리를 건너뛸 수 있다)
const keepAlive = setInterval(() => {}, 1 << 30);
const exited = new Promise((r) => { br.once("exit", r); br.once("error", r); });

/** 브라우저를 끝내고(안 끝나면 SIGKILL) 프로필을 지운다. 여러 번 불러도 한 번만 한다 */
let cleaning;
function cleanup() {
  cleaning ??= (async () => {
    try { ws?.close(); } catch {}
    if (br.exitCode === null && br.signalCode === null) {
      killBr();
      if (await Promise.race([exited.then(() => true), sleep(3000).then(() => false)]) === false) { killBr("SIGKILL"); await Promise.race([exited, sleep(2000)]); }
    }
    killBr("SIGKILL"); // 본 프로세스가 끝난 뒤 남은 하위 프로세스(그룹)
    for (let i = 0; i < 10 && existsSync(prof); i++) { try { rmSync(prof, { recursive: true, force: true }); } catch {} if (existsSync(prof)) await sleep(200); }
    if (existsSync(prof)) console.error("임시 프로필을 지우지 못함: " + prof);
    clearInterval(keepAlive);
  })();
  return cleaning;
}
/** 동기 종료 경로(process.exit 등) — 마지막 시도 */
process.on("exit", () => { killBr("SIGKILL"); try { rmSync(prof, { recursive: true, force: true }); } catch {} });
for (const sig of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(sig, () => { cleanup().finally(() => process.exit(130)); });

let ws;
const errs = [];
try {
  let target;
  for (let i = 0; i < 50 && !target; i++) { await sleep(200); try { target = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find((t) => t.type === "page"); } catch {} }
  if (!target) throw new Error("브라우저 연결 실패: " + BROWSER);
  ws = new WebSocket(target.webSocketDebuggerUrl);
  const wait = new Map(); let id = 0;
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id && wait.has(d.id)) { wait.get(d.id)(d); wait.delete(d.id); return; }
    if (d.method === "Runtime.consoleAPICalled" && d.params.type === "error") errs.push("console.error " + d.params.args.map((x) => x.value ?? x.description ?? "").join(" ").slice(0, 300));
    else if (d.method === "Runtime.exceptionThrown") errs.push("exception " + (d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text).split("\n")[0].slice(0, 300));
    else if (d.method === "Log.entryAdded" && d.params.entry.level === "error") errs.push(`log.${d.params.entry.source} ${d.params.entry.text.slice(0, 300)}${d.params.entry.url ? " " + d.params.entry.url : ""}`);
  };
  // 응답이 30초 안에 오지 않으면 실패로 끝낸다(멈춘 채 브라우저를 남기지 않게)
  const send = (method, params = {}) => new Promise((r, j) => { const n = ++id; const to = setTimeout(() => { wait.delete(n); j(new Error(method + ": 응답 없음(30초)")); }, 30000); wait.set(n, (d) => { clearTimeout(to); d.error ? j(new Error(method + ": " + d.error.message)) : r(d.result); }); ws.send(JSON.stringify({ id: n, method, params })); });
  const ev = async (expr) => { const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || "evaluate"); return r.result.value; };

  await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await send("Page.enable");
  if (has("--console")) { await send("Runtime.enable"); await send("Log.enable"); }
  if (THEME) {
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: THEME }] });
    await send("Page.addScriptToEvaluateOnNewDocument", { source: `try { const k = "hja.display", o = JSON.parse(localStorage.getItem(k) || "{}"); localStorage.setItem(k, JSON.stringify({ ...o, theme: ${JSON.stringify(THEME)} })); } catch {}` });
  }
  if (PRE) await send("Page.addScriptToEvaluateOnNewDocument", { source: existsSync(PRE) ? readFileSync(PRE, "utf8") : PRE });
  await send("Page.navigate", { url });
  for (let i = 0; i < 100; i++) { let st = ""; try { st = await ev("document.readyState"); } catch {} if (st === "complete") break; await sleep(100); } // 이동 중 문맥이 바뀌면 다시 묻는다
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
  if (has("--console")) { console.log(`console errors ${errs.length}`); for (const e of errs) console.log("  " + e); }
} catch (e) {
  console.error(e?.message || e);
  process.exitCode = 1;
} finally {
  await cleanup();
}
