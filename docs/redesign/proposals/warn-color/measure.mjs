// 범위 밖 · 경고 색(◆ --st-warn) 토큰 실측 — src/styles/tokens.css 를 읽어 후보 색마다 대비(WCAG) · 색각(정상 · 제1 · 제2 · 제3, Machado 2009 severity 1.0) ΔE00 · 회색조 ΔL* 를 낸다.
// 실행: node docs/redesign/proposals/warn-color/measure.mjs   (src 는 읽기만. 색 수학은 tools/color-audit.mjs 와 같은 식)
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../../../..");
const css = readFileSync(join(ROOT, "src/styles/tokens.css"), "utf8");
const block = (re) => Object.fromEntries([...(css.match(re)?.[1] ?? "").matchAll(/--([a-z0-9-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
const L = block(/^:root\{([\s\S]*?)\n\}/m), D = { ...L, ...block(/:root\[data-theme="dark"\]\{([\s\S]*?)\n\}/) };
const res = (T, k, n = 0) => { const v = T[k]; const r = v && v.match(/^var\(--([a-z0-9-]+)\)$/); return r && n < 5 ? res(T, r[1], n + 1) : v; };

const hex = (h) => { h = h.replace("#", ""); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255); };
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const unlin = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const lum = (rgb) => { const [r, g, b] = rgb.map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const CVD = {
  protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  tritan: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
};
const sim = (rgb, t) => { if (t === "normal") return rgb; const l = rgb.map(lin); return CVD[t].map((r) => unlin(Math.min(1, Math.max(0, r[0] * l[0] + r[1] * l[1] + r[2] * l[2])))); };
const lab = (rgb) => { const [r, g, b] = rgb.map(lin); const xyz = [(0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, 0.2126 * r + 0.7152 * g + 0.0722 * b, (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883]; const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116); const [fx, fy, fz] = xyz.map(f); return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)]; };
const de00 = (c1, c2) => {
  const [L1, a1, b1] = lab(c1), [L2, a2, b2] = lab(c2), rad = Math.PI / 180;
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
const V = ["normal", "protan", "deutan", "tritan"];
const dev = (a, b) => V.map((t) => de00(sim(a, t), sim(b, t)));
const gL = (c) => lab(sim(c, "normal"))[0];

// 후보: 라이트 · 다크 값. 표식 색(◆ 글리프 · 배지 면). W0 = 현행
const CAND = {
  W0: ["현행 st-warn", res(L, "st-warn"), res(D, "st-warn")],
  W1: ["다크만 구리색(밝기로 빨강에서 떼기)", res(L, "st-warn"), "#BF7946"],
  X1: ["주황 쪽 이동(기각)", "#8F3F00", "#F09A4A"],
  W3: ["ink(모양만, 의미 분리)", res(L, "ink"), res(D, "ink")],
  X2: ["accent(기각)", res(L, "accent"), res(D, "accent")],
  X3: ["자홍(기각)", "#9A2F7A", "#E58AD0"],
};
// 같은 화면에 함께 나오는 색(이웃): 손익 kr · global, 상태, 강조, 범주 통화(c2)
const NB = [["상승 kr(red)", "red"], ["하락 kr(blue)", "blue"], ["상승 global(green)", "green"], ["실패 q-bad", "q-bad"], ["주의 q-part", "q-part"], ["정상 q-ok", "q-ok"], ["강조 accent", "accent"], ["범주 c2", "c2"], ["범주 c4", "c4"], ["매도 칩 ink", "ink"]];
const f1 = (n) => n.toFixed(1), f2 = (n) => n.toFixed(2);
const out = [];
for (const [th, T, i] of [["라이트", L, 1], ["다크", D, 2]]) {
  const S = hex(res(T, "surface")), K = hex(res(T, "sunk")), C = hex(res(T, "canvas"));
  out.push(`\n### ${th}\n`, "| 후보 | 값 | 대 surface | 대 sunk | 대 canvas | 배지 글자(on) | 회색조 L* | " + NB.map((n) => n[0]).join(" | ") + " |", "|" + "---|".repeat(7 + NB.length));
  for (const [k, c] of Object.entries(CAND)) {
    const x = hex(c[i]);
    const on = [hex("#FFFFFF"), hex(res(T, "ink") === c[i] ? res(T, "surface") : "#0A1214")].sort((p, q) => cr(x, q) - cr(x, p))[0];
    const cells = NB.map(([, t]) => { const d = dev(x, hex(res(T, t))); const m = Math.min(...d); return `${f1(m)}${m < 5 ? " ✗" : m < 10 ? " △" : ""} (${f1(d[0])}, ΔL* ${f1(Math.abs(gL(x) - gL(hex(res(T, t)))))})`; });
    out.push(`| ${k} ${c[0]} | \`${c[i]}\` | ${f2(cr(x, S))} | ${f2(cr(x, K))} | ${f2(cr(x, C))} | ${f2(cr(x, on))} | ${f1(gL(x))} | ${cells.join(" | ")} |`);
  }
}
console.log("셀 = 4 시각 최소 ΔE00 (정상 ΔE00, 회색조 ΔL*). ✗ < 5 구분 불가 · △ < 10 (03 §1-11)\n" + out.join("\n"));
