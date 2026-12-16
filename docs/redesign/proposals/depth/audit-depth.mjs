// 입체감 시안 측정 — color-audit.mjs 와 같은 색 수학(WCAG 대비, CIEDE2000)을 쓴다. src 는 읽기만 한다.
// 사용: BROWSER=<chrome|edge 경로> node docs/redesign/proposals/depth/audit-depth.mjs [--no-shot]
// 1부(계산): tokens.css 값으로 깊이 효과가 마크 대비·트리맵 단계 구분에 주는 영향.
// 2부(렌더): depth.html 을 안마다 캡처해 카드 그림자 실측 대비, 패널 유채색 비율(03 §1-8 측정식)을 잰다.
// §5~§7: 다크 카드 깊이 후보(DK1a~DK5) — 면 · 경계 계산, 카드 위 글자 · 데이터 대비, 다크 패널 렌더 실측.
import { readFileSync, mkdtempSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "../../../..");
const css = readFileSync(join(ROOT, "src/styles/tokens.css"), "utf8");
const block = (re) => Object.fromEntries([...(css.match(re)?.[1] ?? "").matchAll(/--([a-z0-9-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
const L = block(/^:root\{([\s\S]*?)\n\}/m), D = { ...L, ...block(/:root\[data-theme="dark"\]\{([\s\S]*?)\n\}/) };

// ---- 색 수학 (color-audit.mjs 와 같은 식) ----
const hex = (h) => { h = h.replace("#", ""); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255); };
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4), unlin = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const lum = (rgb) => { const [r, g, b] = rgb.map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const over = (fg, a, bg) => fg.map((c, i) => c * a + bg[i] * (1 - a)); // sRGB 알파 합성(브라우저와 같다)
const lab = (rgb) => { const [r, g, b] = rgb.map(lin); const xyz = [(0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, 0.2126 * r + 0.7152 * g + 0.0722 * b, (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883]; const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116); const [fx, fy, fz] = xyz.map(f); return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)]; };
const de00 = (c1, c2) => { const [L1, a1, b1] = lab(c1), [L2, a2, b2] = lab(c2), rad = Math.PI / 180; const C1 = Math.hypot(a1, b1), C2 = Math.hypot(a2, b2), Cb = (C1 + C2) / 2, G = 0.5 * (1 - Math.sqrt(Cb ** 7 / (Cb ** 7 + 25 ** 7))); const ap1 = a1 * (1 + G), ap2 = a2 * (1 + G), Cp1 = Math.hypot(ap1, b1), Cp2 = Math.hypot(ap2, b2); const h = (b, a) => { const v = Math.atan2(b, a) / rad; return v < 0 ? v + 360 : v; }; const hp1 = h(b1, ap1), hp2 = h(b2, ap2), dL = L2 - L1, dC = Cp2 - Cp1; let dh = hp2 - hp1; if (Cp1 * Cp2 === 0) dh = 0; else if (dh > 180) dh -= 360; else if (dh < -180) dh += 360; const dH = 2 * Math.sqrt(Cp1 * Cp2) * Math.sin((dh / 2) * rad), Lb = (L1 + L2) / 2, Cpb = (Cp1 + Cp2) / 2; let hb = hp1 + hp2; if (Cp1 * Cp2 !== 0) hb = Math.abs(hp1 - hp2) > 180 ? (hb + (hb < 360 ? 360 : -360)) / 2 : hb / 2; const T = 1 - 0.17 * Math.cos((hb - 30) * rad) + 0.24 * Math.cos(2 * hb * rad) + 0.32 * Math.cos((3 * hb + 6) * rad) - 0.2 * Math.cos((4 * hb - 63) * rad); const SL = 1 + (0.015 * (Lb - 50) ** 2) / Math.sqrt(20 + (Lb - 50) ** 2), SC = 1 + 0.045 * Cpb, SH = 1 + 0.015 * Cpb * T, dTh = 30 * Math.exp(-(((hb - 275) / 25) ** 2)), RC = 2 * Math.sqrt(Cpb ** 7 / (Cpb ** 7 + 25 ** 7)), RT = -Math.sin(2 * dTh * rad) * RC; return Math.sqrt((dL / SL) ** 2 + (dC / SC) ** 2 + (dH / SH) ** 2 + RT * (dC / SC) * (dH / SH)); };
// oklab 혼합(color-mix(in oklab, A t%, B))
const toOk = (rgb) => { const [r, g, b] = rgb.map(lin); const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b); return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]; };
const fromOk = ([Lk, a, b]) => { const l = (Lk + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (Lk - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (Lk - 0.0894841775 * a - 1.291485548 * b) ** 3; return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map((c) => unlin(Math.min(1, Math.max(0, c)))); };
const mixOk = (a, b, t) => { const A = toOk(a), B = toOk(b); return fromOk(A.map((v, i) => v * t + B[i] * (1 - t))); };
const mixRgb = (a, b, t) => a.map((v, i) => v * t + b[i] * (1 - t));

const resolve = (T, k, d = 0) => { const v = T[k]; const r = v && v.match(/^var\(--([a-z0-9-]+)\)$/); return r && d < 6 ? resolve(T, r[1], d + 1) : v; };
const C = (T, k) => hex(resolve(T, k));
const f2 = (n) => n.toFixed(2), f1 = (n) => n.toFixed(1);
const out = []; const P = (...a) => out.push(a.join(""));

const THEMES = { L: { T: L, gloss: 0.26, edge: 0.22, steps: [0.2, 0.4, 0.7, 1], zero: C(L, "sunk"), onDiv: ["ink", "ink", "ink", "#FFFFFF"] },
                 D: { T: D, gloss: 0.14, edge: 0.12, steps: [0.2, 0.38, 0.72, 1], zero: hex("#2E4245"), onDiv: ["ink", "ink", "#0A1214", "#0A1214"] } };
const SIGNS = { kr: { rise: "red", fall: "blue" }, global: { rise: "green", fall: "red" } };
const W = [1, 1, 1], K = [0, 0, 0];
const col = (T, k) => (k.startsWith("#") ? hex(k) : C(T, k));

P("# 입체감 시안 측정 결과 (audit-depth.mjs)\n");
P("## 1. 막대 · 마크 대 surface 대비 (WCAG 1.4.11, 기준 3.00)\n");
P("광택 = 마크 위에 흰색 `--gloss` 알파(L .26 · D .14)를 합성한 맨 윗줄. 윗변 1px = 흰색 L .22 · D .12. 광택은 아래로 갈수록 0이라 맨 윗줄이 최저값이다.\n");
P("| 테마 | 마크 | 평면 | 광택 윗줄 | 윗변 1px 줄 |");
P("|---|---|---|---|---|");
for (const [tn, th] of Object.entries(THEMES)) {
  const T = th.T, s = C(T, "surface");
  const marks = [["accent (입금 막대 · 매수)", "accent"], ["faint (출금 막대 · 매도)", "faint"], ["red (kr 상승 막대)", "red"], ["blue (kr 하락 막대)", "blue"], ["green (global 상승)", "green"], ["c1 도넛", "c1"], ["c4 도넛", "c4"], ["c6 도넛", "c6"], ["c5 도넛", "c5"], ["series-deposit", "series-deposit"]];
  for (const [nm, k] of marks) { const m = C(T, k); const g = over(W, th.gloss, m), e = over(W, th.edge, m); const fl = (v) => (v < 3 ? `**${f2(v)}** 미달` : f2(v)); P(`| ${tn} | ${nm} | ${fl(cr(m, s))} | ${fl(cr(g, s))} | ${fl(cr(e, s))} |`); }
}

P("\n## 2. 트리맵 칸 (H-05): 라벨 글자 대비와 단계 구분\n");
P("칸 색 = 등락률 단계(명도 사다리)다. 광택은 칸 안에서 명도를 바꾼다. '칸 안 광택 폭' = 같은 칸 윗줄(광택) vs 아랫부분(평면) ΔE00. 이 값이 '이웃 단계 ΔE00'에 가까우면 칸 위쪽이 한 단계 옅은 칸처럼 읽힌다.\n");
P("| 테마 · 상승색 | 방향 | 단계 | 라벨 대비 평면 | 라벨 대비 광택 윗줄 | 이웃 단계 ΔE00(n−1 → n) | 칸 안 광택 폭 ΔE00 | 비율 |");
P("|---|---|---|---|---|---|---|---|");
const tmRows = [];
for (const [tn, th] of Object.entries(THEMES)) for (const [sn, sg] of Object.entries(SIGNS)) for (const dir of ["rise", "fall"]) {
  const T = th.T, base = C(T, sg[dir]);
  const steps = th.steps.map((t) => (t === 1 ? base : mixOk(base, th.zero, t)));
  steps.forEach((c, i) => {
    const txt = col(T, th.onDiv[i]), g = over(W, th.gloss, c);
    const nb = i ? de00(steps[i - 1], c) : NaN, inCell = de00(g, c);
    tmRows.push({ tn, sn, dir, i: i + 1, flat: cr(txt, c), glossT: cr(txt, g), nb, inCell });
    const fl = (v) => (v < 4.5 ? `**${f2(v)}** 미달` : f2(v));
    P(`| ${tn} · ${sn} | ${dir === "rise" ? "상승" : "하락"} | ${i + 1} | ${fl(cr(txt, c))} | ${fl(cr(txt, g))} | ${i ? f1(nb) : "—"} | ${f1(inCell)} | ${i ? f2(inCell / nb) : "—"} |`);
  });
}

P("\n## 3. 구간 띠 (A-02) · trough\n");
P("| 테마 | 띠 | 평면 대 surface | 광택 윗줄 대 surface |");
P("|---|---|---|---|");
for (const [tn, th] of Object.entries(THEMES)) { const T = th.T, s = C(T, "surface"); for (const [nm, c] of [["band-ok(sunk)", C(T, "sunk")], ["band-part(q-part 18%)", mixRgb(C(T, "q-part"), s, 0.18)], ["band-warn(st-warn 40%)", mixRgb(C(T, "st-warn"), s, 0.4)]]) P(`| ${tn} | ${nm} | ${f2(cr(c, s))} | ${f2(cr(over(W, th.gloss, c), s))} |`); }
P("\n띠 면은 03 §1-11 E5(면 구분, 비대상)이고 값은 ink 막대·숫자·글리프가 전달한다. trough(inset 1px 그림자)는 띠 윗변에만 1~3px 어두운 줄을 더한다.\n");


// ---- 다크 카드 깊이 후보(DK): 계산 ----
const DK = { R: { face: "#111B1E", canvas: "#0A1214" }, DK1a: { face: "#142024", canvas: "#0A1214" }, DK1b: { face: "#111B1E", canvas: "#060B0D" }, DK2: { face: "#111B1E", canvas: "#0A1214", hl: 0.05 }, DK3: { face: "#111B1E", canvas: "#0A1214", line: "#2A3C40" }, DK4: { face: "#111B1E", canvas: "#0A1214" }, DK5: { face: "#111B1E", canvas: "#060B0D", hl: 0.05 } };
P("\n## 5. 다크 카드 깊이 후보(DK): 면 · 경계 계산값\n");
P("카드 면 대 바탕, 테두리 대 바탕 · 대 면, 윗변 하이라이트 줄 대 면, 떠 있는 면(surface-2 #18262A) 대 카드 면. 대비는 WCAG 비, 괄호는 ΔE00. 라이트 R 짝: 카드 면 #FFFFFF 대 canvas #F2F6F6 = " + f2(cr(W, C(L, "canvas"))) + " (" + f1(de00(W, C(L, "canvas"))) + ").\n");
P("| 안 | 카드 면 대 바탕 | 테두리 대 바탕 | 테두리 대 면 | 윗변 줄 대 면 | surface-2 대 면 |");
P("|---|---|---|---|---|---|");
const pr = (a, b) => `${f2(cr(a, b))} (${f1(de00(a, b))})`;
for (const [k, o] of Object.entries(DK)) { const F = hex(o.face), Cv = hex(o.canvas), Ln = hex(o.line || resolve(D, "hair")); P(`| ${k} | ${pr(F, Cv)} | ${pr(Ln, Cv)} | ${pr(Ln, F)} | ${o.hl ? pr(over(W, o.hl, F), F) : "—"} | ${pr(C(D, "surface-2"), F)} |`); }
P("\n## 6. 다크 카드 깊이 후보: 카드 위 글자 · 데이터 대비 (기준 글자 4.5 · 마크 3.00)\n");
P("카드 면 색만 바뀌는 안(DK1a)이 데이터에 영향을 준다. DK1b · DK2 · DK3 · DK4 · DK5는 카드 면이 현행(#111B1E)과 같아 R 열과 같다.\n");
const DKT = [["ink", 4.5], ["body", 4.5], ["muted", 4.5], ["faint", 3], ["hair-strong", 3], ["series-deposit", 3], ["accent", 3], ["red", 3], ["blue", 3], ["c1", 3], ["c4", 3], ["c5", 3], ["c6", 3]];
P("| 토큰 | 기준 | R · DK1b~5 (면 #111B1E) | DK1a (면 #142024) | 변화 |");
P("|---|---|---|---|---|");
for (const [k, th] of DKT) { const a = cr(C(D, k), hex("#111B1E")), b = cr(C(D, k), hex("#142024")); const fl = (v) => (v < th ? `**${f2(v)}** 미달` : f2(v)); P(`| ${k} | ${th} | ${fl(a)} | ${fl(b)} | ${((b / a - 1) * 100).toFixed(1)}% |`); }
// ---- 2부: 렌더 실측 ----
if (!process.argv.includes("--no-shot")) {
  const { readPng } = await import(join(ROOT, "docs/redesign/tools/chroma-area.mjs"));
  const PAGE = join(ROOT, "docs/redesign/tools/page.mjs"), HTML = join(HERE, "depth.html"), dir = mkdtempSync(join(tmpdir(), "depth-"));
  const run = (args) => execFileSync("node", [PAGE, ...args], { encoding: "utf8", env: process.env, timeout: 90000 });
  const rect = (o, sel) => { for (let i = 0; i < 4; i++) { try { const m = run([`${HTML}?only=${o}`, "--size", "1460x760", "--rect", sel]).match(/rect ([\d,.-]+)/); if (m) return m[1].split(",").map(Number); } catch {} } throw new Error("rect 실패 " + sel); };
    const px = (img, x, y) => { const i = (y * img.w + x) * img.bpp; return [img.px[i], img.px[i + 1], img.px[i + 2]].map((v) => v / 255); };
  const chromaIn = (img, [x0, y0, x1, y1]) => { let all = 0, ch = 0; for (let y = y0; y < y1; y += 2) for (let x = x0; x < x1; x += 2) { const [r, g, b] = px(img, x, y), mx = Math.max(r, g, b), mn = Math.min(r, g, b), s = mx ? (mx - mn) / mx : 0; all++; if (s > 0.45 && mx > 0.3) ch++; } return (ch / all) * 100; };
  P("\n## 4. 렌더 실측 (depth.html, 1460×760, headless Chromium)\n");
  P("카드 그림자 = KPI 카드 아래 가장자리 바깥 1~10px(다음 카드까지 간격 12px) 세로 줄에서 가장 어두운 픽셀 vs 패널 여백 canvas. 카드 윗변 = 테두리 바로 안쪽 1px 줄 vs 카드 면. 유채색 = 패널 전체(03 §1-8 식: HSV 채도 > 0.45 · 명도 > 0.3, 2px 간격). 트리맵 카드 포함 값이다(3% 판정용 아님, 안끼리 비교용).\n");
  P("| 안 | 테마 | 카드 아래 그림자 대비(대 canvas) | 카드 윗변 대비(대 카드 면) | 패널 유채색 % | 수익률 카드 유채색 % |");
  P("|---|---|---|---|---|---|");
  for (const o of ["A", "B", "C", "D", "R"]) {
    const f = join(dir, `o-${o}.png`); run([`${HTML}?only=${o}`, "--size", "1460x760", "--shot", f]); const img = readPng(f);
    const R = {}; for (const th of ["light", "dark"]) R[th] = { panel: rect(o, `.panel[data-theme=${th}]`), kpi: rect(o, `.panel[data-theme=${th}] .card.kpi`), ln: rect(o, `.panel[data-theme=${th}] .card.ln`) };
    for (const th of ["light", "dark"]) {
      const [x0, y0, x1, y1] = R[th].kpi.map(Math.round), cx = Math.round((x0 + x1) / 2), canvas = px(img, R[th].panel[0] + 4, y1 + 5);
      let worst = 1; for (let y = y1 + 1; y <= y1 + 10; y++) worst = Math.max(worst, cr(px(img, cx, y), canvas));
      const face = px(img, cx, y0 + 20); let top = 1; for (let y = y0 + 1; y <= y0 + 1; y++) top = Math.max(top, cr(px(img, cx, y), face));
      P(`| ${o} | ${th === "light" ? "L" : "D"} | ${f2(worst)} | ${f2(top)} | ${f2(chromaIn(img, R[th].panel.map(Math.round)))} | ${f2(chromaIn(img, R[th].ln.map(Math.round)))} |`);
    }
  }

  P("\n## 7. 렌더 실측 · 다크 카드 깊이 후보(DK, 다크 패널만)\n");
  P("면 = KPI 카드 면(위에서 20px) vs 바탕(패널 왼쪽 위 여백 4px 지점, 어느 카드 그림자도 닿지 않는 곳). 테두리 = 카드 윗변 테두리 줄 vs 바탕. 윗변 = 테두리 바로 안쪽 1px vs 면. 그림자 = 카드 아래 바깥 1~10px 최암 vs 바탕. 유채색은 §4와 같은 식.\n");
  P("| 안 | 면 대 바탕 | 테두리 대 바탕 | 윗변 대 면 | 그림자 대 바탕 | 패널 유채색 % | 수익률 카드 유채색 % |");
  P("|---|---|---|---|---|---|---|");
  for (const o of ["R", "DK1a", "DK1b", "DK2", "DK3", "DK4", "DK5"]) {
    const f = join(dir, `dk-${o}.png`); run([`${HTML}?only=${o}`, "--size", "1460x760", "--shot", f]); const img = readPng(f);
    const pn = rect(o, `.panel[data-theme=dark]`), kp = rect(o, `.panel[data-theme=dark] .card.kpi`), ln = rect(o, `.panel[data-theme=dark] .card.ln`);
    const [x0, y0, x1, y1] = kp.map(Math.round), cx = Math.round((x0 + x1) / 2), canvas = px(img, Math.round(pn[0]) + 4, Math.round(pn[1]) + 4), face = px(img, cx, y0 + 20); // 바탕은 패널 왼쪽 위 여백(카드 그림자 밖)
    let worst = 1; for (let y = y1 + 1; y <= y1 + 10; y++) worst = Math.max(worst, cr(px(img, cx, y), canvas));
    P(`| ${o} | ${pr(face, canvas)} | ${f2(cr(px(img, cx, y0), canvas))} | ${f2(cr(px(img, cx, y0 + 1), face))} | ${f2(worst)} | ${f2(chromaIn(img, pn.map(Math.round)))} | ${f2(chromaIn(img, ln.map(Math.round)))} |`);
  }
}
console.log(out.join("\n"));
