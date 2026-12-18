// 제안 · 배당 v4 — 색 수학 공용(build · measure). WCAG 대비 · CIELAB ΔE76 · oklab/oklch · 색각 시뮬(Machado 2009, 심도 1.0).
// 식은 proposals/dividend-v3/measure.mjs 와 같고 oklab · oklch 변환만 더했다.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../../../..");
export const tokensCss = readFileSync(join(ROOT, "src/styles/tokens.css"), "utf8");
const vars = (b) => Object.fromEntries([...b.matchAll(/--([a-z0-9-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
const TL = Object.assign({}, ...[...tokensCss.matchAll(/^:root\s*\{([\s\S]*?)\n\}/gm)].map((m) => vars(m[1])));
const TD = { ...TL, ...vars(tokensCss.match(/:root\[data-theme="dark"\]\{([\s\S]*?)\n\}/)[1]) };
const TT = { light: TL, dark: TD };
export const hex = (h) => { h = h.replace("#", ""); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255); };
export const toHex = (c) => "#" + c.map((x) => Math.round(Math.min(1, Math.max(0, x)) * 255).toString(16).padStart(2, "0")).join("").toUpperCase();
export const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
export const gam = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
export const lum = (rgb) => { const [r, g, b] = rgb.map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
export const lab = (rgb) => {
  const [r, g, b] = rgb.map(lin);
  const xyz = [(0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, 0.2126 * r + 0.7152 * g + 0.0722 * b, (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883];
  const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
  const [fx, fy, fz] = xyz.map(f); return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
};
export const dE = (a, b) => { const p = lab(a), q = lab(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
export const Lstar = (c) => lab(c)[0];
export const chromaLab = (c) => { const [, a, b] = lab(c); return Math.hypot(a, b); };
/** sRGB 혼합(color-mix in srgb) */
export const mix = (fg, bg, a) => fg.map((c, i) => c * a + bg[i] * (1 - a));
// oklab
const toOk = (rgb) => {
  const [r, g, b] = rgb.map(lin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
};
const fromOk = ([L, A, B]) => {
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3, m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3, s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map((c) => gam(Math.min(1, Math.max(0, c))));
};
/** color-mix(in oklab, fg a, bg) */
export const mixOk = (fg, bg, a) => { const p = toOk(fg), q = toOk(bg); return fromOk(p.map((v, i) => v * a + q[i] * (1 - a))); };
export const oklch = (L, C, h) => fromOk([L, C * Math.cos((h * Math.PI) / 180), C * Math.sin((h * Math.PI) / 180)]);
export const okL = (rgb) => toOk(rgb)[0];
const CVD = {
  protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  tritan: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
};
export const sim = (rgb, k) => { const l = rgb.map(lin); return CVD[k].map((r) => gam(Math.min(1, Math.max(0, r[0] * l[0] + r[1] * l[1] + r[2] * l[2])))); };
export const gray = (rgb) => { const y = gam(lum(rgb)); return [y, y, y]; };
/** 토큰 값(var() 따라감). data-sign: rise/fall 은 kr|global 로 푼다 */
export const tok = (th, k, sign = "kr") => {
  if (k === "rise") k = sign === "kr" ? "red" : "green";
  if (k === "fall") k = sign === "kr" ? "blue" : "red";
  let v = TT[th][k]; for (let i = 0; i < 6 && /^var\(/.test(v); i++) v = TT[th][v.match(/--([a-z0-9-]+)/)[1]];
  if (!/^#/.test(v)) throw new Error(`${th} --${k}: ${v}`); return hex(v);
};
export const f2 = (n) => n.toFixed(2);

// ── 후보 계좌 팔레트(막대) — oklch 명세. 순서 = 쌓기 순서(아래 → 위) ISA · 위탁 · 연금저축 · 퇴직연금 ──
// 공통 원칙: 같은 채도(C), 명도(L)를 단조 사다리로(라이트 = 아래가 가장 진함, 다크 = 아래가 가장 밝음 — Carbon 단색 규칙과 같은 방향),
// 라이트 맨 위 조각도 대 surface 3:1 이상.
export const PALETTES = {
  cur: { name: "현행", note: "계좌 토큰 그대로" },
  p1: { name: "안 P1 계좌색 톤 맞춤", note: "색상(H)은 계좌 토큰 그대로 · 채도 같게 · 명도 사다리",
    light: [[0.43, 0.085, 160], [0.53, 0.085, 238], [0.62, 0.085, 296], [0.50, 0.075, 350]],
    dark: [[0.80, 0.085, 160], [0.71, 0.085, 238], [0.62, 0.085, 296], [0.72, 0.075, 350]] },
  p2: { name: "안 P2 청록 한 계열", note: "accent 색상(≈185) 한 계열의 명도 사다리 + 색상 미세 이동",
    light: [[0.40, 0.075, 182], [0.52, 0.07, 200], [0.63, 0.06, 215], [0.645, 0.05, 228]],
    dark: [[0.84, 0.07, 178], [0.73, 0.07, 195], [0.62, 0.065, 212], [0.54, 0.055, 226]] },
  p3: { name: "안 P3 차분한 범주색", note: "청록 · 모래 · 남색 — 청 / 주황 계열 쌍(색각 안전)을 뮤트로",
    light: [[0.44, 0.08, 175], [0.58, 0.09, 70], [0.635, 0.07, 268], [0.50, 0.07, 330]],
    dark: [[0.82, 0.08, 175], [0.72, 0.09, 75], [0.62, 0.085, 268], [0.70, 0.07, 330]] },
};
export const ACC = [["ISA", "ISA", "a-isa"], ["BROKERAGE", "위탁", "a-invest"], ["PENSION_SAVINGS", "연금저축", "a-pension"], ["RETIREMENT", "퇴직연금", "a-retire"]];
export const palColor = (pk, th, i) => (pk === "cur" ? tok(th, ACC[i][2]) : oklch(...PALETTES[pk][th][i]));
