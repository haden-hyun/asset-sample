// 구분 열 v2 실측 — compare.html 을 headless 브라우저(CDP)로 열어 안마다 거래내역 표 매수 · 매도 행의 종류 표식(.mk)을 캡처 픽셀로 잰다.
// ① 상자 평균 ΔE00(지난 side-column 과 같은 지표 = 주변 시야 두드러짐) ② 전경 ΔE00(표식 상자 안 배경과 다른 픽셀만 평균 = 글자 · 점 · 링 자체 색) ③ 두드러짐(표식 상자 vs 같은 행 배경) ④ 글자 대비(렌더 computed color).
// 실행: BROWSER=<msedge|chrome> node docs/redesign/proposals/side-column-v2/measure.mjs   (trade-marks/measure-side.mjs 를 복사해 고쳤다. 색 수학 같음)
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { readPng } from "../../tools/chroma-area.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const FILE = pathToFileURL(join(HERE, "compare.html")).href;

const BROWSER = process.env.BROWSER || "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const unlin = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const CVD = {
  protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  tritan: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
};
const simLin = (l, t) => (t === "normal" ? l : CVD[t].map((r) => Math.min(1, Math.max(0, r[0] * l[0] + r[1] * l[1] + r[2] * l[2]))));
const labLin = ([r, g, b]) => { const xyz = [(0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, 0.2126 * r + 0.7152 * g + 0.0722 * b, (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883]; const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116); const [fx, fy, fz] = xyz.map(f); return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)]; };
const de00 = (p, q) => {
  const [L1, a1, b1] = p, [L2, a2, b2] = q, rad = Math.PI / 180;
  const C1 = Math.hypot(a1, b1), C2 = Math.hypot(a2, b2), Cb = (C1 + C2) / 2, G = 0.5 * (1 - Math.sqrt(Cb ** 7 / (Cb ** 7 + 25 ** 7)));
  const ap1 = a1 * (1 + G), ap2 = a2 * (1 + G), Cp1 = Math.hypot(ap1, b1), Cp2 = Math.hypot(ap2, b2);
  const h = (b, a) => { const v = Math.atan2(b, a) / rad; return v < 0 ? v + 360 : v; };
  const hp1 = h(b1, ap1), hp2 = h(b2, ap2), dL = L2 - L1, dC = Cp2 - Cp1;
  let dh = hp2 - hp1; if (Cp1 * Cp2 === 0) dh = 0; else if (dh > 180) dh -= 360; else if (dh < -180) dh += 360;
  const dH = 2 * Math.sqrt(Cp1 * Cp2) * Math.sin((dh / 2) * rad), Lb = (L1 + L2) / 2, Cpb = (Cp1 + Cp2) / 2;
  let hb = hp1 + hp2; if (Cp1 * Cp2 !== 0) hb = Math.abs(hp1 - hp2) > 180 ? (hb + (hb < 360 ? 360 : -360)) / 2 : hb / 2;
  const T = 1 - 0.17 * Math.cos((hb - 30) * rad) + 0.24 * Math.cos(2 * hb * rad) + 0.32 * Math.cos((3 * hb + 6) * rad) - 0.2 * Math.cos((4 * hb - 63) * rad);
  const SL = 1 + (0.015 * (Lb - 50) ** 2) / Math.sqrt(20 + (Lb - 50) ** 2), SC = 1 + 0.045 * Cpb, SH = 1 + 0.015 * Cpb * T;
  const RT = -2 * Math.sqrt(Cpb ** 7 / (Cpb ** 7 + 25 ** 7)) * Math.sin(60 * Math.exp(-(((hb - 275) / 25) ** 2)) * rad);
  return Math.sqrt((dL / SL) ** 2 + (dC / SC) ** 2 + (dH / SH) ** 2 + RT * (dC / SC) * (dH / SH));
};
// 사각형들의 평균 선형 RGB
const meanLin = (img, rects) => {
  const { w, bpp, px } = img; let n = 0; const s = [0, 0, 0];
  for (const [x, y, ww, hh] of rects) for (let yy = Math.round(y); yy < Math.round(y + hh); yy++) for (let xx = Math.round(x); xx < Math.round(x + ww); xx++) {
    const i = (yy * w + xx) * bpp; for (let k = 0; k < 3; k++) s[k] += lin(px[i + k] / 255); n++;
  }
  return s.map((v) => v / n);
};
const VIEWS = ["normal", "protan", "deutan", "tritan"];
const cmp = (a, b) => {
  const r = VIEWS.map((t) => de00(labLin(simLin(a, t)), labLin(simLin(b, t))));
  const gy = (l) => 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2];
  const dL = Math.abs(labLin([gy(a), gy(a), gy(a)])[0] - labLin([gy(b), gy(b), gy(b)])[0]);
  return { de: r, min: Math.min(...r), dL };
};

async function run(theme) {
  const PORT = 9300 + Math.floor(Math.random() * 600), prof = mkdtempSync(join(tmpdir(), "cdp-"));
  const br = spawn(BROWSER, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--disable-lcd-text", `--remote-debugging-port=${PORT}`, `--user-data-dir=${prof}`, "about:blank"], { stdio: "ignore" });
  let target; for (let i = 0; i < 50 && !target; i++) { await sleep(200); try { target = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find((t) => t.type === "page"); } catch {} }
  if (!target) { br.kill(); throw new Error("브라우저 연결 실패: " + BROWSER); }
  const ws = new WebSocket(target.webSocketDebuggerUrl), wait = new Map(); let id = 0;
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && wait.has(d.id)) { wait.get(d.id)(d); wait.delete(d.id); } };
  const send = (method, params = {}) => new Promise((r, j) => { const n = ++id; wait.set(n, (d) => (d.error ? j(new Error(d.error.message)) : r(d.result))); ws.send(JSON.stringify({ id: n, method, params })); });
  const ev = async (e) => (await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result.value;
  try {
    await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await send("Page.enable");
    await send("Page.navigate", { url: `${FILE}?theme=${theme}` });
    await sleep(2500);
    const H = await ev("document.documentElement.scrollHeight");
    await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: H, deviceScaleFactor: 1, mobile: false });
    await sleep(400);
    const info = await ev(`JSON.stringify([...document.querySelectorAll("[data-o]")].map((c) => ({
      k: c.dataset.o, meta: c.querySelector("[data-meta]").textContent,
      rows: [...c.querySelectorAll(".tx tbody tr[data-side=buy], .tx tbody tr[data-side=sell]")].map((tr) => { const q = tr.querySelector(".mk").getBoundingClientRect(), t = tr.querySelector("td:nth-child(4)").getBoundingClientRect();
        return { side: tr.dataset.side, cell: [q.left, q.top, q.width, q.height], bg: [t.left + 2, t.top + 4, 6, t.height - 9] }; }),
    })))`);
    const shot = await send("Page.captureScreenshot", { format: "png" });
    const f = join(prof, "s.png"); writeFileSync(f, Buffer.from(shot.data, "base64"));
    return { data: JSON.parse(info), img: readPng(f) };
  } finally { ws.close(); br.kill(); }
}
// 전경 평균: 상자 안에서 행 배경과 선형 RGB 거리 > 0.06 인 픽셀만
const fgLin = (img, rows) => {
  const { w, bpp, px } = img; const s = [0, 0, 0]; let n = 0, all = 0;
  for (const r of rows) {
    const bg = meanLin(img, [r.bg]); const [x, y, ww, hh] = r.cell;
    for (let yy = Math.round(y); yy < Math.round(y + hh); yy++) for (let xx = Math.round(x); xx < Math.round(x + ww); xx++) {
      const i = (yy * w + xx) * bpp, p = [0, 1, 2].map((k) => lin(px[i + k] / 255)); all++;
      if (Math.hypot(p[0] - bg[0], p[1] - bg[1], p[2] - bg[2]) > 0.06) { for (let k = 0; k < 3; k++) s[k] += p[k]; n++; }
    }
  }
  return { c: s.map((v) => v / n), share: n / all };
};
const f1 = (n) => n.toFixed(1);
const out = ["| 안 | 테마 | 상자 ΔE00 정상 · P · D · T | 상자 최소 | 상자 ΔL* | 전경 ΔE00 정상 · P · D · T | 전경 최소 | 전경 ΔL* | 매수 두드러짐 | 매도 두드러짐 | 전경 비율 매수 · 매도 | 글자 대비 |", "|---|---|---|---|---|---|---|---|---|---|---|---|"];
for (const theme of ["light", "dark"]) {
  const { data, img } = await run(theme);
  for (const o of data) {
    const B = o.rows.filter((r) => r.side === "buy"), S = o.rows.filter((r) => r.side === "sell");
    const box = cmp(meanLin(img, B.map((r) => r.cell)), meanLin(img, S.map((r) => r.cell)));
    const fb = fgLin(img, B), fs = fgLin(img, S), fg = cmp(fb.c, fs.c);
    const pop = (rs) => cmp(meanLin(img, rs.map((r) => r.cell)), meanLin(img, rs.map((r) => r.bg))).min;
    out.push(`| ${o.k} | ${theme === "light" ? "L" : "D"} | ${box.de.map(f1).join(" · ")} | ${f1(box.min)} | ${f1(box.dL)} | ${fg.de.map(f1).join(" · ")} | ${f1(fg.min)} | ${f1(fg.dL)} | ${f1(pop(B))} | ${f1(pop(S))} | ${(fb.share * 100).toFixed(0)}% · ${(fs.share * 100).toFixed(0)}% | ${o.meta.replace("글자 대비 ", "")} |`);
  }
}
console.log(out.join("\n"));
