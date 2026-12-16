// 매매 표식 색 실측 — src/styles/tokens.css 를 읽어 매수 · 매도 표식 후보의 대비(WCAG) · 색각이상 ΔE00 · 회색조 명도 차를 잰다.
// 실행: node docs/redesign/proposals/trade-marks/measure.mjs   (소스는 읽기만 한다. 색 수학은 tools/color-audit.mjs 와 같은 식)
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../../../..");
const css = readFileSync(join(ROOT, "src/styles/tokens.css"), "utf8");
const block = (re) => Object.fromEntries([...(css.match(re)?.[1] ?? "").matchAll(/--([a-z0-9-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
const L = block(/^:root\{([\s\S]*?)\n\}/m);
const D = { ...L, ...block(/:root\[data-theme="dark"\]\{([\s\S]*?)\n\}/) };
L["surface-2"] = L.surface; // 라이트 surface-2 = surface(03 §1-3)
D["accent-fill"] = D["accent-fill"] || "#1FB5A3"; L["accent-fill"] = L.accent;

const hex = (h) => { h = h.replace("#", ""); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255); };
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const unlin = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const lum = (rgb) => { const [r, g, b] = rgb.map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const CVD = { // Machado et al. 2009, severity 1.0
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
const res = (T, k) => { let v = T[k], n = 0; while (v && /^var\(--/.test(v) && n++ < 5) v = T[v.match(/^var\(--([a-z0-9-]+)\)/)[1]]; return v; };
const c = (T, k) => hex(res(T, k));
const f2 = (n) => n.toFixed(2);
const themes = [["L", L], ["D", D]];
const out = [];
const P = (s) => out.push(s);

P("### 1. 드로어 면(surface-2) 위 대비 — 비텍스트 3.0 · 글자 4.5");
P("| 전경 | 쓰임 | L | D |"); P("|---|---|---|---|");
for (const [k, use] of [["accent", "매수 표식 · 띠(--trade-buy)"], ["accent-fill", "매수 칩 면(큰 면)"], ["faint", "매도 표식 현행 토큰(--trade-sell)"], ["muted", "매도 후보 A"], ["body", "매도 후보 B · 매도 칩 글자"], ["ink", "매도 후보 C(현행 코드 · 시안)"], ["hair-strong", "칩 링 후보"]])
  P(`| \`--${k}\` | ${use} | ${f2(cr(c(L, k), c(L, "surface-2")))} | ${f2(cr(c(D, k), c(D, "surface-2")))} |`);
P(`| \`--on-accent\` on \`--accent-fill\` | 매수 칩 글자 | ${f2(cr(c(L, "on-accent"), c(L, "accent-fill")))} | ${f2(cr(c(D, "on-accent"), c(D, "accent-fill")))} |`);

P("\n### 2. 매수 vs 매도 색 구분 — ΔE00 (정상 · 제1 · 제2 · 제3 색각) · 회색조 명도 차 ΔL*");
P("| 쌍 | 테마 | 정상 | protan | deutan | tritan | ΔL* | 판정(≥10 권장 · <5 구분 불가) |"); P("|---|---|---|---|---|---|---|---|");
for (const [a, b] of [["accent", "faint"], ["accent", "muted"], ["accent", "body"], ["accent", "ink"]]) for (const [tn, T] of themes) {
  const r = ["normal", "protan", "deutan", "tritan"].map((t) => de00(sim(c(T, a), t), sim(c(T, b), t)));
  const dl = Math.abs(lab(c(T, a))[0] - lab(c(T, b))[0]);
  const mn = Math.min(...r);
  P(`| ${a} · ${b} | ${tn} | ${r.map(f2).join(" | ")} | ${f2(dl)} | ${mn >= 10 ? "통과" : mn >= 5 ? "약함" : "구분 불가"} |`);
}

P("\n### 3. 표식 vs 가격선(손익색) — 선 위에 얹힐 때 ΔE00 최저(정상 · 3색각 중 최소)");
P("| 표식 | 선 | kr L | kr D | global L | global D |"); P("|---|---|---|---|---|---|");
for (const m of ["accent", "faint", "ink"]) for (const line of ["rise", "fall"]) {
  const v = [];
  for (const sign of ["kr", "global"]) for (const [, T] of themes) {
    const lc = sign === "kr" ? (line === "rise" ? "red" : "blue") : line === "rise" ? "green" : "red";
    v.push(Math.min(...["normal", "protan", "deutan", "tritan"].map((t) => de00(sim(c(T, m), t), sim(c(T, lc), t)))));
  }
  P(`| ${m} | ${line} | ${v.map(f2).join(" | ")} |`);
}
console.log(out.join("\n"));
