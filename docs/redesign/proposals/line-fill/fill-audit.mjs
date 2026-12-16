// 꺾은선 면 채움 감사 — 면 채움 안(A~E)의 대비 · 유채색 판정 · 밴딩 · 색각 구분을 계산한다.
// 실행: node docs/redesign/proposals/line-fill/fill-audit.mjs  (어느 폴더에서든). src/styles/tokens.css 를 읽기만 한다.
// 색 수학(WCAG 대비 · Machado 2009 CVD · CIEDE2000)은 docs/redesign/tools/color-audit.mjs 와 같은 식이다.
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../../../..");
const css = readFileSync(join(ROOT, "src/styles/tokens.css"), "utf8");
const block = (re) => Object.fromEntries([...(css.match(re)?.[1] ?? "").matchAll(/--([a-z0-9-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
const L = block(/^:root\{([\s\S]*?)\n\}/m);
const D = { ...L, ...block(/:root\[data-theme="dark"\]\{([\s\S]*?)\n\}/) };
const T = { light: L, dark: D };

// ---- 색 수학 (color-audit.mjs 와 같은 식) ----
const hex = (h) => { h = h.replace("#", ""); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255); };
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const unlin = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const lum = (rgb) => { const [r, g, b] = rgb.map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const CVD = {
  protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  tritan: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
};
const sim = (rgb, t) => { if (t === "normal") return rgb; const l = rgb.map(lin); return CVD[t].map((row) => unlin(Math.min(1, Math.max(0, row[0] * l[0] + row[1] * l[1] + row[2] * l[2])))); };
const lab = (rgb) => {
  const [r, g, b] = rgb.map(lin);
  const xyz = [(0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, 0.2126 * r + 0.7152 * g + 0.0722 * b, (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883];
  const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
  const [fx, fy, fz] = xyz.map(f); return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
};
const de00 = (c1, c2) => {
  const [L1, a1, b1] = lab(c1), [L2, a2, b2] = lab(c2), rad = Math.PI / 180;
  const C1 = Math.hypot(a1, b1), C2 = Math.hypot(a2, b2), Cb = (C1 + C2) / 2, G = 0.5 * (1 - Math.sqrt(Cb ** 7 / (Cb ** 7 + 25 ** 7)));
  const ap1 = a1 * (1 + G), ap2 = a2 * (1 + G), Cp1 = Math.hypot(ap1, b1), Cp2 = Math.hypot(ap2, b2);
  const h = (b, a) => { const v = Math.atan2(b, a) / rad; return v < 0 ? v + 360 : v; };
  const hp1 = h(b1, ap1), hp2 = h(b2, ap2), dL = L2 - L1, dC = Cp2 - Cp1;
  let dh = hp2 - hp1; if (Cp1 * Cp2 === 0) dh = 0; else if (dh > 180) dh -= 360; else if (dh < -180) dh += 360;
  const dH = 2 * Math.sqrt(Cp1 * Cp2) * Math.sin((dh / 2) * rad), Lb = (L1 + L2) / 2, Cpb = (Cp1 + Cp2) / 2;
  let hb = hp1 + hp2; if (Cp1 * Cp2 !== 0) hb = Math.abs(hp1 - hp2) > 180 ? (hb + (hb < 360 ? 360 : -360)) / 2 : hb / 2;
  const Tt = 1 - 0.17 * Math.cos((hb - 30) * rad) + 0.24 * Math.cos(2 * hb * rad) + 0.32 * Math.cos((3 * hb + 6) * rad) - 0.2 * Math.cos((4 * hb - 63) * rad);
  const SL = 1 + (0.015 * (Lb - 50) ** 2) / Math.sqrt(20 + (Lb - 50) ** 2), SC = 1 + 0.045 * Cpb, SH = 1 + 0.015 * Cpb * Tt;
  const RT = -2 * Math.sqrt(Cpb ** 7 / (Cpb ** 7 + 25 ** 7)) * Math.sin(60 * Math.exp(-(((hb - 275) / 25) ** 2)) * rad);
  return Math.sqrt((dL / SL) ** 2 + (dC / SC) ** 2 + (dH / SH) ** 2 + RT * (dC / SC) * (dH / SH));
};
// sRGB 공간 알파 합성(브라우저 SVG stop-opacity · color-mix(in srgb) 기본과 같다) → 8비트 양자화
const over = (fg, bg, a) => fg.map((c, i) => c * a + bg[i] * (1 - a));
const q8 = (rgb) => rgb.map((c) => Math.round(c * 255) / 255);
const hsv = (rgb) => { const mx = Math.max(...rgb), mn = Math.min(...rgb); return { s: mx ? (mx - mn) / mx : 0, v: mx }; };
const tok = (th, k) => { let v = T[th][k]; for (let i = 0; i < 5 && /^var\(/.test(v); i++) v = T[th][v.match(/--([a-z0-9-]+)/)[1]]; return hex(v); };
const sign = { kr: { rise: "red", fall: "blue" }, global: { rise: "green", fall: "red" } };
const f2 = (n) => n.toFixed(2), f1 = (n) => n.toFixed(1);

// 세로 그라데이션 a0(위) → a1(아래)를 hpx 높이에 깔 때 8비트 단계 수 · 띠 폭 · 이웃 단계 ΔE00 최대
function banding(th, color, a0, a1, hpx) {
  const bg = tok(th, "surface"), fg = tok(th, color);
  const steps = []; let prev = null, maxDE = 0;
  for (let y = 0; y < hpx; y++) {
    const c = q8(over(fg, bg, a0 + (a1 - a0) * (y / (hpx - 1))));
    const key = c.join();
    if (key !== prev) { if (steps.length) maxDE = Math.max(maxDE, de00(c, steps.at(-1))); steps.push(c); prev = key; }
  }
  return { n: steps.length, band: hpx / steps.length, maxDE };
}

// ---- 감사 대상: 안(案) × 차트 ----
// line = 선 토큰, fill = 면 토큰, top = 선 쪽(가장 진한) 불투명도, bottom = 기준선 쪽, h = 면 최대 높이(px, 1440 시안 실측 근사)
const CASES = [
  { chart: "H-06 자산 추이", v: "A 현행 단색", line: "ink", fill: "accent", top: { light: 0.14, dark: 0.2 }, bottom: null, h: 230 },
  { chart: "H-06 자산 추이", v: "B 세로 그라데이션(제안)", line: "ink", fill: "accent", top: { light: 0.18, dark: 0.24 }, bottom: 0, h: 230 },
  { chart: "H-06 자산 추이", v: "C 기존 sample(.30→.02)", line: "ink", fill: "accent", top: { light: 0.3, dark: 0.3 }, bottom: 0.02, h: 230 },
  { chart: "P-02f 수익률", v: "A 현행 단색 12%", line: "rise", fill: "rise", top: { light: 0.12, dark: 0.12 }, bottom: null, h: 300 },
  { chart: "P-02f 수익률", v: "D 0 기준 분리(제안)", line: "rise", fill: "rise", top: { light: 0.18, dark: 0.22 }, bottom: 0, h: 300 },
  { chart: "P-02f 수익률", v: "C 기존 sample(.30→.02)", line: "rise", fill: "rise", top: { light: 0.3, dark: 0.3 }, bottom: 0.02, h: 300 },
  { chart: "P-04f 하락 폭", v: "A 현행 ink 8%", line: "ink", fill: "ink", top: { light: 0.08, dark: 0.08 }, bottom: null, h: 140 },
  { chart: "P-04f 하락 폭", v: "D 0선 0% → 저점 쪽(제안)", line: "ink", fill: "ink", top: { light: 0.12, dark: 0.14 }, bottom: 0, h: 140 },
  { chart: "O2a 가격 드로어", v: "D 평단 기준(제안)", line: "rise", fill: "rise", top: { light: 0.16, dark: 0.2 }, bottom: 0, h: 170 },
  { chart: "O2a 가격 드로어", v: "C 기존 sample(.30→.03)", line: "rise", fill: "rise", top: { light: 0.3, dark: 0.3 }, bottom: 0.03, h: 170 },
];

const rows = [];
for (const c of CASES) for (const th of ["light", "dark"]) for (const sg of c.fill === "rise" ? ["kr", "global"] : ["-"]) {
  const fillK = c.fill === "rise" ? sign[sg].rise : c.fill, lineK = c.line === "rise" ? sign[sg].rise : c.line;
  const bg = tok(th, "surface"), top = q8(over(tok(th, fillK), bg, c.top[th]));
  const bd = c.bottom == null ? null : banding(th, fillK, c.top[th], c.bottom, c.h);
  const { s, v } = hsv(top);
  rows.push({
    chart: c.chart, v: c.v, th, sg,
    stops: c.bottom == null ? `${Math.round(c.top[th] * 100)}% 단색` : `${Math.round(c.top[th] * 100)}% → ${Math.round(c.bottom * 100)}%`,
    lineOnFill: f2(cr(tok(th, lineK), top)),          // 1.4.11: 선 vs 선 바로 아래 면 ≥ 3
    fillVsSurface: f2(cr(top, bg)),                   // 면은 장식 — 3 미만이어야 '값처럼' 안 읽힌다(참고)
    chroma: s > 0.45 && v > 0.3 ? "계산됨" : "아님",    // 03 §1-8 유채색 픽셀 판정
    band: bd ? `${bd.n}단 · ${f1(bd.band)}px · ΔE ${f2(bd.maxDE)}` : "—",
  });
}

console.log("\n## 1. 선 · 면 대비, 유채색 판정, 밴딩 (면 최대 높이 기준, sRGB 합성 8비트)\n");
console.log("| 차트 | 안 | 테마 | 상승색 | 정지점 | 선 vs 면 위끝 | 면 위끝 vs surface | 유채색 3% 픽셀 | 밴딩(단 · 띠 폭 · 이웃 ΔE00 최대) |");
console.log("|---|---|---|---|---|---|---|---|---|");
for (const r of rows) console.log(`| ${r.chart} | ${r.v} | ${r.th} | ${r.sg} | ${r.stops} | ${r.lineOnFill} | ${r.fillVsSurface} | ${r.chroma} | ${r.band} |`);

// D(기준 위 · 아래 분리) — 위 면과 아래 면 위끝끼리 색각별 ΔE00
console.log("\n## 2. D안 위 · 아래 면 구분 (위끝 불투명도 L 18% · D 22%, ΔE00)\n");
console.log("| 테마 | 상승색 | 정상 | protan | deutan | tritan |");
console.log("|---|---|---|---|---|---|");
for (const th of ["light", "dark"]) for (const sg of ["kr", "global"]) {
  const a = { light: 0.18, dark: 0.22 }[th], bg = tok(th, "surface");
  const u = q8(over(tok(th, sign[sg].rise), bg, a)), d = q8(over(tok(th, sign[sg].fall), bg, a));
  console.log(`| ${th} | ${sg} | ${["normal", "protan", "deutan", "tritan"].map((t) => f1(de00(sim(u, t), sim(d, t)))).join(" | ")} |`);
}

// 같은 면을 단색 n% 로 깔 때 시각 면적 평균 불투명도(그라데이션은 위끝의 절반)
console.log("\n## 3. 평균 불투명도 (면 전체 잉크 양 비교, 선형 그라데이션 = (위 + 아래) ÷ 2)\n");
console.log("| 차트 | 안 | L | D |");
console.log("|---|---|---|---|");
for (const c of CASES) {
  const m = (th) => `${f1(((c.top[th] + (c.bottom ?? c.top[th])) / 2) * 100)}%`;
  console.log(`| ${c.chart} | ${c.v} | ${m("light")} | ${m("dark")} |`);
}
