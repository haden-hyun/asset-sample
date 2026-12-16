// 제안 · 배당 지급 내역 — hover E 실측(CDP Input.dispatchMouseEvent 실제 마우스 궤적). proposals/hover/measure-home.mjs 와 같은 방식.
// 사용: BROWSER=<chrome> node docs/redesign/proposals/dividend-history/measure.mjs [opt=b]
// 판정: ① 빠르게 지나가기 = 툴팁 0 · 연동 0 ② 멈춤 = 툴팁이 약 200ms 뒤 ③ 추이 막대 멈춤 = 툴팁 뒤 250ms 에 내역 열 강조 ④ 키보드 →  = 즉시 툴팁
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const opt = process.argv[2] || "opt=b";
const url = pathToFileURL(join(HERE, "dividend-history.html")).href + "?" + opt;
const BROWSER = process.env.BROWSER || "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const PORT = 9900 + Math.floor(Math.random() * 90), prof = mkdtempSync(join(tmpdir(), "cdp-"));
const br = spawn(BROWSER, ["--headless=new", "--disable-gpu", `--remote-debugging-port=${PORT}`, `--user-data-dir=${prof}`, "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let target;
for (let i = 0; i < 50 && !target; i++) { await sleep(200); try { target = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find((t) => t.type === "page"); } catch {} }
const ws = new WebSocket(target.webSocketDebuggerUrl), wait = new Map(); let id = 0;
await new Promise((r) => (ws.onopen = r));
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && wait.has(d.id)) { wait.get(d.id)(d); wait.delete(d.id); } };
const send = (method, params = {}) => new Promise((r) => { const n = ++id; wait.set(n, (d) => r(d.result)); ws.send(JSON.stringify({ id: n, method, params })); });
const ev = async (e) => (await send("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true })).result.value;
const move = (x, y) => send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y, pointerType: "mouse" });
// 최소 저크 궤적(proposals/hover/measure-home.mjs 와 같은 꼴): 16ms 간격, 끝에서 감속해 멈춘다. 멈춘 시각(페이지 시계)을 돌려준다
const glide = async (x0, y0, x1, y1, ms) => { const n = Math.max(2, Math.round(ms / 16)); for (let i = 1; i <= n; i++) { const t = i / n, s = 10 * t ** 3 - 15 * t ** 4 + 6 * t ** 5; await move(x0 + (x1 - x0) * s, y0 + (y1 - y0) * s); await sleep(16); } return ev("performance.now()"); };
const park = async () => { await glide(1300, 700, 1300, 860, 120); await sleep(800); };
// 상태 기록기: 툴팁 · 연동 칩이 처음 보인 시각(페이지 시계)
const probe = `(() => { window.__t = { tip: null, link: null }; const t0 = performance.now(); window.__t0 = t0;
  new MutationObserver(() => { const tip = document.getElementById("dhTip"); if (tip && !tip.hidden && window.__t.tip == null) window.__t.tip = performance.now();
    if (document.querySelector(".lchip") && window.__t.link == null) window.__t.link = performance.now(); }).observe(document.body, { subtree: true, childList: true, attributes: true }); return 1; })()`;
const reset = () => ev(`(window.__t = { tip: null, link: null }, 1)`);
const out = [];
try {
  await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send("Page.enable"); await send("Page.navigate", { url });
  await sleep(1500); await ev(probe);
  const host = opt.includes("opt=c") ? null : await ev(`(() => { const e = document.querySelector("#stBody .st-r .sv svg, #hm td[data-k]"); const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })()`);
  const tr = await ev(`(() => { const r = document.querySelector("#trPlot").getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })()`);
  // ① 빠르게 가로지르기(1.2px/ms, 16ms 간격) — 내역 호스트
  if (host) {
    await park(); await move(host[0] - 40, host[1] + 6); await reset();
    for (let x = host[0] - 40; x < host[0] + 520; x += 19) { await move(x, host[1] + 6 + Math.sin(x / 40) * 3); await sleep(16); }
    await move(1300, 860); await sleep(400);
    const r = await ev("window.__t"); out.push(`① 내역 빠르게 지나가기: 툴팁 ${r.tip == null ? "0" : "열림"} · 연동 ${r.link == null ? "0" : "있음"}`);
    // ② 멈춤: 칸 위로 느리게 들어와 멈춤
    await park(); await reset();
    const tStop = await glide(host[0] - 60, host[1] + 40, host[0] + 60, host[1] + 8, 400); await sleep(600);
    const r2 = await ev("window.__t"); out.push(`② 내역 칸 멈춤: 툴팁 ${r2.tip == null ? "없음" : `멈춘 뒤 ${Math.round(r2.tip - tStop)}ms`}`);
    await move(1300, 860); await sleep(300);
  }
  // ③ 추이 막대 멈춤 → 툴팁 → 연동
  await park(); await reset();
  const bx = tr[0] + 40 + ((tr[2] - 40) / 15) * 4.5, by = tr[1] + 100;
  const s3 = await glide(bx - 80, by + 60, bx, by, 400); await sleep(900);
  const r3 = await ev("window.__t"); const col = await ev(`document.querySelectorAll(".mo-link").length`);
  out.push(`③ 추이 막대 멈춤: 툴팁 ${r3.tip == null ? "없음" : `${Math.round(r3.tip - s3)}ms`} · 연동 ${r3.link == null ? "없음" : `${Math.round(r3.link - s3)}ms(툴팁 뒤 ${Math.round(r3.link - r3.tip)}ms)`} · 강조 요소 ${col}`);
  await move(1300, 860); await sleep(300);
  const after = await ev(`[document.querySelectorAll(".mo-link").length, document.querySelectorAll(".lchip").length, document.getElementById("dhTip").hidden]`);
  out.push(`   떠난 뒤: 강조 ${after[0]} · 칩 ${after[1]} · 툴팁 숨김 ${after[2]}`);
  // ④ 추이 빠르게 가로지르기
  await park(); await reset();
  for (let x = tr[0] + 30; x < tr[0] + tr[2]; x += 20) { await move(x, by); await sleep(16); }
  await move(1300, 860); await sleep(400);
  const r4 = await ev("window.__t"); out.push(`④ 추이 빠르게 지나가기: 툴팁 ${r4.tip == null ? "0" : "열림"} · 연동 ${r4.link == null ? "0" : "있음"}`);
  // ⑤ 키보드: 호스트 Tab 도달 뒤 → (지연 0)
  if (host) {
    await reset();
    await ev(`(document.querySelector("#stBody, #hm").focus(), 1)`);
    const k0 = await ev("performance.now()");
    await send("Input.dispatchKeyEvent", { type: "keyDown", key: "ArrowRight", code: "ArrowRight", windowsVirtualKeyCode: 39 });
    await send("Input.dispatchKeyEvent", { type: "keyUp", key: "ArrowRight", code: "ArrowRight", windowsVirtualKeyCode: 39 });
    await sleep(100);
    const r5 = await ev("window.__t"), say = await ev(`document.getElementById("live").textContent`);
    out.push(`⑤ 키보드 →: 툴팁 ${r5.tip == null ? "없음" : `${Math.round(r5.tip - k0)}ms`} · live '${say}'`);
  }
  console.log(`${opt}\n` + out.join("\n"));
} finally { ws.close(); br.kill(); await sleep(200); try { rmSync(prof, { recursive: true, force: true }); } catch {} }
