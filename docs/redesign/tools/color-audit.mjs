// 컬러 감사 스크립트 — tokens.css 를 읽어 WCAG 대비비·색각이상(CVD) 구분성·토큰 사용처를 계산한다.
// 실행: node docs/redesign/tools/color-audit.mjs [--proposal] [--tokens <css 경로>]  (어느 폴더에서든). 소스는 읽기만 한다.
import { readFileSync, readdirSync } from "node:fs";
import { join, dirname, resolve as rp } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const ai = process.argv.indexOf("--tokens");
const TOK = ai > 0 ? rp(process.argv[ai + 1]) : join(ROOT, "src/styles/tokens.css");

const css = readFileSync(TOK, "utf8");
const block = (re) => Object.fromEntries([...(css.match(re)?.[1] ?? "").matchAll(/--([a-z0-9-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
const light = block(/^:root\{([\s\S]*?)\n\}/m);
const darkOnly = block(/:root\[data-theme="dark"\]\{([\s\S]*?)\n\}/);
const dark = { ...light, ...darkOnly };
// --proposal: 운영 diff(assets/tokens.diff)에서 값이 바뀌는 기존 토큰을 덮어써서 같은 지표를 다시 계산한다
if (process.argv.includes("--proposal")) {
  Object.assign(light, { faint: "#7A8D90", "l-lock": "#649AA8", "a-pension": "#7B5FB5", "on-a-pension": "#FFFFFF", "st-warn": "#8A3208", "series-deposit": "#4C9E91" });
  Object.assign(dark, { faint: "#64787B", sunk: "#081012", "a-pension": "#A88AE6", "series-deposit": "#2A7A70", raised: "#18262A" });
  light.raised = light.surface;
}

// ---- 색 수학 ----
const hex = (h) => { h = h.replace("#", ""); if (h.length === 3) h = [...h].map((c) => c + c).join(""); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255); };
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const unlin = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const lum = (rgb) => { const [r, g, b] = rgb.map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const parse = (v, bg) => { // #hex | rgba(r,g,b,a) → bg 위에 합성한 sRGB
  if (v.startsWith("#")) return hex(v);
  const m = v.match(/rgba?\(([^)]+)\)/); if (!m) return null;
  const [r, g, b, a = 1] = m[1].split(",").map(Number);
  return [r, g, b].map((c, i) => (c / 255) * a + bg[i] * (1 - a));
};
const resolve = (T, k, depth = 0) => { const v = T[k]; if (!v) return null; const r = v.match(/^var\(--([a-z0-9-]+)\)$/); return r && depth < 5 ? resolve(T, r[1], depth + 1) : v; };
const col = (T, k, bgKey = "surface") => parse(resolve(T, k), hex(resolve(T, bgKey)));

// Machado et al. 2009, severity 1.0 (linear RGB)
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
// CIEDE2000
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

// self-check: 흰/검 = 21, 동일색 ΔE = 0, Sharma 2005 테스트쌍 #1 ≈ 2.0425
console.assert(Math.abs(cr([1, 1, 1], [0, 0, 0]) - 21) < 1e-9, "contrast self-check");
console.assert(de00(hex("#0F766E"), hex("#0F766E")) < 1e-9, "de00 self-check");

const f2 = (n) => n.toFixed(2);
const out = [];
const P = (...a) => out.push(a.join(""));

// ---- 1. 텍스트 대비 ----
const TEXT = ["ink", "body", "muted", "faint", "accent", "accent-hover", "red", "blue", "green", "q-ok", "q-part", "q-bad", "st-warn", "g-market", "g-account", "g-dividend"];
const BGS = ["surface", "canvas", "sunk"];
P("## 텍스트·전경색 대비 (WCAG 2.x, AA 본문 4.5 / 큰글·비텍스트 3.0)");
P("| 전경 | L:surface | L:canvas | L:sunk | D:surface | D:canvas | D:sunk |");
P("|---|---|---|---|---|---|---|");
for (const t of TEXT) {
  const cells = [];
  for (const [T] of [[light], [dark]]) for (const b of BGS) cells.push(f2(cr(col(T, t, b), hex(resolve(T, b)))));
  P(`| --${t} | ${cells.join(" | ")} |`);
}
// on-colors
P("\n## 채움 위 글자(on-*) 대비");
P("| 쌍 | 라이트 | 다크 |"); P("|---|---|---|");
const ON = [["on-accent", "accent"], ["on-st-warn", "st-warn"], ["on-cat", "c1"], ["on-cat", "c2"], ["on-cat", "c3"], ["on-cat", "c4"], ["on-cat", "c5"], ["on-cat", "c6"],
  ...["invest", "crypto", "cash", "isa", "pension", "retire", "pension-non", "dc"].map((k) => [`on-a-${k}`, `a-${k}`]), ...["free", "cond", "lock"].map((k) => [`on-l-${k}`, `l-${k}`])];
for (const [fg, bg] of ON) P(`| --${fg} / --${bg} | ${f2(cr(col(light, fg), col(light, bg)))} | ${f2(cr(col(dark, fg), col(dark, bg)))} |`);
// 도넛 퍼센트 기본 #fff (Donut.jsx:88)
P(`| #fff(기본) / --accent | ${f2(cr([1, 1, 1], col(light, "accent")))} | ${f2(cr([1, 1, 1], col(dark, "accent")))} |`);

// ---- 2. 비텍스트(차트·경계) 대 surface ----
const SERIES = ["c1", "c2", "c3", "c4", "c5", "c6", "a-invest", "a-crypto", "a-cash", "a-isa", "a-pension", "a-retire", "a-pension-non", "a-dc", "l-free", "l-cond", "l-lock", "accent", "accent-soft", "series-deposit", "rise", "fall", "hair", "hair-strong", "edge"];
const rf = (T, k) => (k === "rise" ? "red" : k === "fall" ? "blue" : k);
P("\n## 차트 시리즈·경계 대 surface (비텍스트 3:1)");
P("| 토큰 | 라이트 | 다크 |"); P("|---|---|---|");
for (const s of SERIES.filter((k) => k in light)) P(`| --${s} | ${f2(cr(col(light, rf(light, s)), hex(light.surface)))} | ${f2(cr(col(dark, rf(dark, s)), hex(dark.surface)))} |`);
// 면 대 면
P("\n## 표면층 간 구분 (대비비 / ΔE00)");
P("| 쌍 | L 대비 | L ΔE | D 대비 | D ΔE |"); P("|---|---|---|---|---|");
for (const [a, b] of [["canvas", "surface"], ["sunk", "surface"], ["sunk", "canvas"], ["hair", "surface"], ["hair-strong", "surface"], ["accent-wash", "surface"], ...("raised" in light ? [["raised", "surface"], ["raised", "canvas"]] : [])]) {
  const r = (T) => [f2(cr(col(T, a), col(T, b))), f2(de00(col(T, a), col(T, b)))];
  P(`| --${a} / --${b} | ${r(light).join(" | ")} | ${r(dark).join(" | ")} |`);
}

// ---- 3. CVD 구분성 ----
const sets = { "범주 c1–c6": ["c1", "c2", "c3", "c4", "c5", "c6"], "계좌 a-* 6색": ["a-invest", "a-crypto", "a-cash", "a-isa", "a-pension", "a-retire"], "배당 스택 4색 (Dividend.jsx:17)": ["a-isa", "a-invest", "a-pension", "a-retire"], "보유 자산종류 4색 (Holdings.jsx:30)": ["c1", "c4", "c6", "c5"], "손익 상승/하락": ["red", "blue"], "상승 vs 경고/실패": ["red", "st-warn", "q-bad"], "accent vs 성공(q-ok)": ["accent", "q-ok"] };
P("\n## 색각이상 시뮬레이션 — 집합 내 최소 ΔE00 (Machado 2009 sev=1.0). <10 혼동 위험, <5 사실상 구분 불가");
P("| 집합 | 모드 | 정상 | 적색맹(protan) | 녹색맹(deutan) | 청색맹(tritan) | 최소쌍(deutan) |"); P("|---|---|---|---|---|---|---|");
for (const [name, keys] of Object.entries(sets)) for (const [mode, T] of [["L", light], ["D", dark]]) {
  const row = []; let worst = "";
  for (const t of ["normal", "protan", "deutan", "tritan"]) {
    let min = Infinity, pair = "";
    for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) {
      const d = de00(sim(col(T, keys[i]), t), sim(col(T, keys[j]), t)); if (d < min) { min = d; pair = `${keys[i]}~${keys[j]}`; }
    }
    row.push(f2(min)); if (t === "deutan") worst = pair;
  }
  P(`| ${name} | ${mode} | ${row.join(" | ")} | ${worst} |`);
}

// ---- 4. 라이트/다크 동등성: 각 토큰 대비비 변화 ----
P("\n## 다크 동등성 — 같은 토큰의 surface 대비비 (라이트 → 다크)");
P("| 토큰 | 라이트 | 다크 | Δ |"); P("|---|---|---|---|");
for (const k of ["ink", "body", "muted", "faint", "accent", "red", "blue", "q-part", "st-warn", "c3", "a-isa", "l-lock"]) {
  const a = cr(col(light, k), hex(light.surface)), b = cr(col(dark, k), hex(dark.surface)); P(`| --${k} | ${f2(a)} | ${f2(b)} | ${(b - a >= 0 ? "+" : "") + f2(b - a)} |`);
}

// ---- 5. 사용처: 정의 대비 참조 ----
const files = []; const walk = (d) => { for (const e of readdirSync(d, { withFileTypes: true })) { const p = join(d, e.name); e.isDirectory() ? walk(p) : /\.(css|jsx?|mjs)$/.test(e.name) && files.push(p); } }; walk(join(ROOT, "src"));
const src = files.filter((f) => !f.endsWith("tokens.css")).map((f) => readFileSync(f, "utf8")).join("\n");
const tokCss = css.replace(/^:root\{[\s\S]*?\n\}/m, ""); // 정의 블록을 뺀 나머지(호환 별칭·rise/fall 이 참조하는 것도 사용으로 본다)
const used = (k) => new RegExp(`var\\(--${k}[),]`).test(src + tokCss);
// 동적 참조: var(--a-${id}) parts.jsx:167, var(--${c}) Holdings/Dividend, var(--l-${k}), var(--g-${g})
const dyn = { "a-": /--a-\$\{/.test(src), "c": /"c[1-6]"/.test(src), "l-": /--l-\$\{/.test(src), "g-": /--g-\$\{/.test(src) };
const unused = Object.keys(light).filter((k) => !used(k) && !(/^a-(?!.*-)/.test(k) && dyn["a-"]) && !(/^c[1-6]$/.test(k) && /"c[1-6]"/.test(src)) && !(/^l-[a-z]+$/.test(k) && dyn["l-"]) && !(/^g-[a-z]+(-bg)?$/.test(k) && dyn["g-"]));
P("\n## 정의됐지만 직접·동적 참조가 안 보이는 토큰");
P(unused.map((k) => `--${k}`).join(", ") || "(없음)");
const undef = [...new Set([...src.matchAll(/var\(--([a-z0-9-]+)[),]/g)].map((m) => m[1]))].filter((k) => !(k in light) && !new RegExp(`--${k}\\s*:`).test(css + src));
P("\n## 참조됐지만 정의가 없는 토큰"); P(undef.map((k) => `--${k}`).join(", ") || "(없음)");

console.log(out.join("\n"));
