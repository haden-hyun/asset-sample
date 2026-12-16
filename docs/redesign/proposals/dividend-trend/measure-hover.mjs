// hover E 실측(03 §4-5) — 실제 마우스 이벤트(CDP Input.dispatchMouseEvent)와 키 이벤트로 판정한다(합성 궤적, proposals/hover/measure-home.mjs 방식).
// 막대 · 칸(안 A · D) = mark: 빠르게 지나가면 상자 0, 멈추면 200ms 뒤 상자. 선(안 B · C) = scrub: 80ms 뒤 요약 줄이 그 달 값, 클릭 = 고정 칩 · 이동 무시, 다시 클릭 · Esc = 해제.
// 사용: BROWSER=<chrome> node docs/redesign/proposals/dividend-trend/measure-hover.mjs
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url));
const BROWSER = process.env.BROWSER, PORT = 9900 + Math.floor(Math.random() * 90), prof = mkdtempSync(join(tmpdir(), "cdp-"));
const br = spawn(BROWSER, ["--headless=new", "--disable-gpu", `--remote-debugging-port=${PORT}`, `--user-data-dir=${prof}`, "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let t; for (let i = 0; i < 50 && !t; i++) { await sleep(200); try { t = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find((x) => x.type === "page"); } catch {} }
const ws = new WebSocket(t.webSocketDebuggerUrl), W = new Map(); let id = 0;
await new Promise((r) => (ws.onopen = r));
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && W.has(d.id)) { W.get(d.id)(d.result); W.delete(d.id); } };
const send = (method, params = {}) => new Promise((r) => { const n = ++id; W.set(n, r); ws.send(JSON.stringify({ id: n, method, params })); });
const ev = async (e) => (await send("Runtime.evaluate", { expression: e, returnByValue: true })).result.value;
const mouse = (type, x, y, extra = {}) => send("Input.dispatchMouseEvent", { type, x, y, button: extra.button || "none", clickCount: extra.clickCount || 0, pointerType: "mouse" });
async function path(x0, y0, x1, y1, ms, step = 16) { const n = Math.max(1, Math.round(ms / step)); for (let i = 1; i <= n; i++) { const k = i / n, e = k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2; await mouse("mouseMoved", x0 + (x1 - x0) * e, y0 + (y1 - y0) * e); await sleep(step); } }
async function click(x, y) { await mouse("mousePressed", x, y, { button: "left", clickCount: 1 }); await mouse("mouseReleased", x, y, { button: "left", clickCount: 1 }); }
const key = async (k, code) => { await send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: code === "Tab" ? 9 : code === "Escape" ? 27 : code === "ArrowLeft" ? 37 : 39 }); await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code }); };
const tipOpen = () => ev(`!document.getElementById("dtTip").hidden`);
const res = [];
const ok = (name, cond, note = "") => res.push(`${cond ? "PASS" : "FAIL"} ${name}${note ? " · " + note : ""}`);
await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
async function load(q) { await send("Page.navigate", { url: pathToFileURL(join(HERE, "dividend-trend.html")).href + q }); await sleep(1200); }
const rect = (sel) => ev(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; })()`);

for (const o of ["a", "d"]) { // mark
  await load(`?opt=${o}`);
  const [l, tp, r, b] = await rect(`#tr${o}P`), ym = (tp + b) / 2;
  await mouse("mouseMoved", l - 40, ym); await sleep(200);
  // 빠르게 가로지르기(약 1.6px/ms) — 상자 0
  let seen = false; const n = 30; for (let i = 0; i <= n; i++) { await mouse("mouseMoved", l + (r - l) * i / n, ym + 20); await sleep(16); if (await tipOpen()) seen = true; }
  ok(`${o} 빠른 가로지르기 상자 0`, !seen);
  await mouse("mouseMoved", l - 40, ym); await sleep(400);
  // 느긋하게 와서 멈춤 → 200ms 뒤 상자
  const tx = l + (r - l) * 0.42; await path(l - 40, ym, tx, ym + 10, 500);
  const t0 = Date.now(); let tOpen = null; for (let i = 0; i < 40; i++) { if (await tipOpen()) { tOpen = Date.now() - t0; break; } await sleep(10); }
  ok(`${o} 멈춤 뒤 상자`, tOpen != null && tOpen >= 120, `${tOpen}ms`);
  // 이웃으로 천천히 → 즉시 바뀜
  const h1 = await ev(`document.getElementById("dtTip").textContent.slice(0, 12)`);
  await path(tx, ym + 10, tx + (o === "d" ? 48 : 30), ym + 10, 220); await sleep(40);
  const h2 = await ev(`document.getElementById("dtTip").textContent.slice(0, 12)`);
  ok(`${o} 이웃 즉시`, (await tipOpen()) && h1 !== h2, `${h1} → ${h2}`);
  // 클릭 동작 없는 마크: 마우스 클릭 고정 없음 → 떠나면 닫힘
  await click(tx + 30, ym + 10); await path(tx + 30, ym + 10, l - 60, ym + 10, 200); await sleep(250);
  ok(`${o} 클릭 고정 없음(떠나면 닫힘)`, !(await tipOpen()));
}
for (const o of ["b", "c"]) { // scrub
  await load(`?opt=${o}`);
  const [l, tp, r, b] = await rect(`#tr${o}P`), ym = (tp + b) / 2, sumSel = `#tr${o}Sum`;
  const sumTxt = () => ev(`document.querySelector("${sumSel}").textContent`);
  const def = await sumTxt();
  await mouse("mouseMoved", l - 40, ym); await sleep(200);
  await path(l - 40, ym, l + (r - l) * 0.35, ym, 600); await sleep(120);
  const s1 = await sumTxt();
  ok(`${o} 스크럽 시작(요약 줄 → 그 달)`, s1 !== def, s1.slice(0, 18));
  await click(l + (r - l) * 0.35, ym);
  const pinned = await ev(`!!document.querySelector("${sumSel} .cl-pin")`), sP = await sumTxt();
  await path(l + (r - l) * 0.35, ym, l + (r - l) * 0.75, ym, 300); await sleep(100);
  const s2 = await sumTxt();
  ok(`${o} 클릭 고정 · 고정 칩 · 이동 무시`, pinned && s2 === sP && s2.includes("고정"), s2.slice(0, 18));
  await key("Escape", "Escape"); await sleep(60);
  ok(`${o} Esc 해제`, (await sumTxt()) === def);
  await path(l + (r - l) * 0.75, ym, r + 60, ym, 200); await sleep(100);
  ok(`${o} 떠나면 최근 값`, (await sumTxt()) === def);
}
// 키보드: Tab → 첫 호스트 포커스 = 마지막 달, ← 이동
await load(`?opt=a`);
for (let i = 0; i < 40; i++) { await key("Tab", "Tab"); if (await ev(`document.activeElement?.id === "traP"`)) break; }
await sleep(60);
const k1 = await ev(`document.getElementById("dtTip").textContent.slice(0, 10)`); await key("ArrowLeft", "ArrowLeft"); await sleep(40);
const k2 = await ev(`document.getElementById("dtTip").textContent.slice(0, 10)`);
const live = await ev(`document.getElementById("traLive").textContent`);
ok("a 키보드 포커스 즉시 · ← 이동 · live", (await tipOpen()) && k1 !== k2 && live.length > 5, `${k1} → ${k2} · "${live}"`);
await load(`?opt=b`);
for (let i = 0; i < 40; i++) { await key("Tab", "Tab"); if (await ev(`document.activeElement?.id === "trbP"`)) break; }
await sleep(60); await key("ArrowLeft", "ArrowLeft"); await sleep(40);
ok("b 키보드 ← 스크럽 · live", (await ev(`document.getElementById("trbLive").textContent`)).includes("누적"));
console.log(res.join("\n")); console.log(`RESULT fail=${res.filter((x) => x.startsWith("FAIL")).length}`);
ws.close(); br.kill(); await sleep(300); try { rmSync(prof, { recursive: true, force: true }); } catch {}
