// 홈 시안(assets/home.html)에서 '지나가기만 한' 포인터 궤적에 hover가 몇 번 반응하는지 잰다. 의존성 없음(page.mjs와 같은 CDP 방식).
// 사용: BROWSER=<chrome 경로> node docs/redesign/proposals/hover/measure-home.mjs [html 경로] [--size 1440x900]
// 리눅스 headless에서 샌드박스 오류가 나면 BROWSER에 `--no-sandbox`를 붙이는 래퍼 스크립트를 준다.
// 궤적: 최소 저크(위치 = 시작 + 거리 × (10τ³ − 15τ⁴ + 6τ⁵)), 60Hz 표본. 빠름 T = 250ms + 거리/2(px/ms), 느긋 T = 거리/0.6.
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf(k); return i < 0 ? d : a[i + 1]; };
const file = a[0] && !a[0].startsWith("--") ? a[0] : "docs/redesign/assets/home.html";
const url = /^[a-z]+:/.test(file) ? file : pathToFileURL(resolve(file)).href; // 파일 경로 또는 URL(dev 서버)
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
const ev = async (expr) => (await send("Runtime.evaluate", { expression: expr, returnByValue: true })).result.value;
const move = (x, y) => send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y, button: "none", pointerType: "mouse" });

// 화면 상태 한 장: 떠 있는 툴팁(내용 앞 40자), 연동 테두리 수, 흐림 유무, 스크럽(범례가 '최근'이 아님 · 비교선 리드아웃)
const STATE = `(() => { const t = document.getElementById("tip"); const ro = document.querySelector(".ro-d");
  return { tip: t && !t.hidden ? t.textContent.slice(0, 40) : "", link: document.querySelectorAll(".hv-link").length,
    dim: document.querySelectorAll(".hv-dim").length > 0, scrub: (!!ro && !/^최근/.test(ro.textContent)) || !!document.querySelector("#mkNote.ro") }; })()`;

async function path(x0, y0, x1, y1, T, pauses = []) {
  const c = { tip: 0, kinds: new Set(), link: 0, dim: 0, scrub: 0 }; let prev = { tip: "", link: 0, dim: false, scrub: false };
  const look = async () => { const s = await ev(STATE);
    if (s.tip && s.tip !== prev.tip) { c.tip++; c.kinds.add(s.tip); }
    if (s.link > prev.link) c.link++; if (s.dim && !prev.dim) c.dim++; if (s.scrub && !prev.scrub) c.scrub++; prev = s; };
  const t0 = Date.now();
  for (;;) { const tau = Math.min(1, (Date.now() - t0) / T), k = 10 * tau ** 3 - 15 * tau ** 4 + 6 * tau ** 5;
    await move(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k); await look(); if (tau >= 1) break; await sleep(12); }
  for (let i = 0; i < 20; i++) { await sleep(20); await look(); }
  return c;
}

try {
  await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await send("Page.enable"); await send("Page.navigate", { url });
  for (let i = 0; i < 100 && (await ev("document.readyState")) !== "complete"; i++) await sleep(100);
  await sleep(1500);
  // 1440×900 홈 첫 화면 기준 좌표(home-1440-first.png). 시작 · 끝점은 카드 밖 여백
  const P = [["가로(추이→등락)", 256, 480, 1428, 480], ["세로(등락 열)", 1180, 124, 1180, 856], ["대각(시장→증감)", 256, 856, 1428, 128]];
  let tot = { tip: 0, link: 0, dim: 0, scrub: 0 };
  console.log("구간\t속도\tT\t툴팁 표시\t연동 테두리\t흐림\t스크럽");
  for (const [n, x0, y0, x1, y1] of P) for (const [sp, T] of [["빠름", 250 + Math.hypot(x1 - x0, y1 - y0) / 2], ["느긋", Math.hypot(x1 - x0, y1 - y0) / 0.6]]) {
    await move(x0, y0); await sleep(500);
    const c = await path(x0, y0, x1, y1, T);
    console.log(`${n}\t${sp}\t${Math.round(T)}ms\t${c.tip}\t${c.link}\t${c.dim}\t${c.scrub}`);
    for (const k in tot) tot[k] += c[k];
  }
  console.log(`합계\t\t\t${tot.tip}\t${tot.link}\t${tot.dim}\t${tot.scrub}`);
} finally {
  ws.close(); br.kill(); await sleep(300); try { rmSync(prof, { recursive: true, force: true }); } catch {}
}
