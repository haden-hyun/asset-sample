// 제안 · 배당 v3 — 색 실측(대비 · ΔE · 회색조 · 색각 시뮬). 색 수학은 proposals/dividend-history/audit.mjs 와 같은 식.
// 사용: node docs/redesign/proposals/dividend-v3/measure.mjs   (src/styles/tokens.css 를 읽기만 한다)
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../../../..");
const css = readFileSync(join(ROOT, "src/styles/tokens.css"), "utf8");
const vars = (b) => Object.fromEntries([...b.matchAll(/--([a-z0-9-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
const L = Object.assign({}, ...[...css.matchAll(/^:root\s*\{([\s\S]*?)\n\}/gm)].map((m) => vars(m[1])));
const D = { ...L, ...vars(css.match(/:root\[data-theme="dark"\]\{([\s\S]*?)\n\}/)[1]) };
const T = { light: L, dark: D };
const hex = (h) => { h = h.replace("#", ""); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255); };
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gam = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const lum = (rgb) => { const [r, g, b] = rgb.map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const lab = (rgb) => {
  const [r, g, b] = rgb.map(lin);
  const xyz = [(0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, 0.2126 * r + 0.7152 * g + 0.0722 * b, (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883];
  const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
  const [fx, fy, fz] = xyz.map(f); return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
};
const dE = (a, b) => { const p = lab(a), q = lab(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
const mix = (fg, bg, a) => fg.map((c, i) => c * a + bg[i] * (1 - a));
const tok = (th, k) => { let v = T[th][k]; for (let i = 0; i < 6 && /^var\(/.test(v); i++) v = T[th][v.match(/--([a-z0-9-]+)/)[1]]; if (!/^#/.test(v)) throw new Error(`${th} --${k}: ${v}`); return hex(v); };
// 색각 시뮬(Machado 2009, 심도 1.0, 선형 RGB)
const CVD = {
  protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.011820, 0.042940, 0.968881]],
  tritan: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.303900]],
};
const sim = (rgb, k) => { const l = rgb.map(lin); return CVD[k].map((r) => gam(Math.min(1, Math.max(0, r[0] * l[0] + r[1] * l[1] + r[2] * l[2])))); };
const f2 = (n) => n.toFixed(2);
const out = [];
const row = (...c) => out.push(`| ${c.join(" | ")} |`);

// ── 1. 계좌 색(막대 쌓기) ──
const ACC = [["ISA", "a-isa"], ["위탁", "a-invest"], ["연금저축", "a-pension"], ["퇴직연금", "a-retire"]];
out.push("## 1. 계좌 색 — 받음 조각 대 surface(1.4.11 3:1) · 회색조 L*\n", "| 계좌 | 토큰 | L 대비 | D 대비 | L* (L) | L* (D) |", "|---|---|---|---|---|---|");
for (const [n, k] of ACC) row(n, `--${k}`, f2(cr(tok("light", k), tok("light", "surface"))), f2(cr(tok("dark", k), tok("dark", "surface"))), lab(tok("light", k))[0].toFixed(1), lab(tok("dark", k))[0].toFixed(1));
out.push("\n## 2. 이웃 조각 ΔE76 — 정상 · 색각 시뮬(Machado 1.0) · 회색조(ΔL*)\n", "| 쌍 | 테마 | 정상 | 적색맹 | 녹색맹 | 청색맹 | ΔL* |", "|---|---|---|---|---|---|---|");
const pairs = [[0, 1], [1, 2], [0, 2], [2, 3], [0, 3], [1, 3]];
for (const th of ["light", "dark"]) for (const [i, j] of pairs) {
  const a = tok(th, ACC[i][1]), b = tok(th, ACC[j][1]);
  row(`${ACC[i][0]}–${ACC[j][0]}`, th === "light" ? "L" : "D", f2(dE(a, b)), ...["protan", "deutan", "tritan"].map((k) => f2(dE(sim(a, k), sim(b, k)))), f2(Math.abs(lab(a)[0] - lab(b)[0])));
}
out.push("\n- 참고: `--accent`(단일 계좌 받음) 대 `--a-isa` ΔE76 = " + ["light", "dark"].map((th) => f2(dE(tok(th, "accent"), tok(th, "a-isa")))).join(" / ") + " (L / D)");

// 예상 조각: 계좌 색 28% on surface(장식) + 막대 전체 외곽선
out.push("\n## 3. 막대 예상 — 계좌 옅은 면 · 외곽선\n", "| 항목 | 기준 | L | D |", "|---|---|---|---|");
for (const [n, k] of ACC.slice(0, 3)) row(`예상 면 ${n} 28% / surface (장식)`, "참고", f2(cr(mix(tok("light", k), tok("light", "surface"), 0.28), tok("light", "surface"))), f2(cr(mix(tok("dark", k), tok("dark", "surface"), 0.28), tok("dark", "surface"))));
for (const [n, k] of ACC.slice(0, 3)) row(`예상 면 ${n} 28% ↔ 받음 ${n} ΔE76`, "참고", f2(dE(mix(tok("light", k), tok("light", "surface"), 0.28), tok("light", k))), f2(dE(mix(tok("dark", k), tok("dark", "surface"), 0.28), tok("dark", k))));
row("예상 외곽선 --body / surface", "3", f2(cr(tok("light", "body"), tok("light", "surface"))), f2(cr(tok("dark", "body"), tok("dark", "surface"))));
row("(단일) 예상 외곽선 --series-expected-line / surface", "3", f2(cr(tok("light", "accent"), tok("light", "surface"))), f2(cr(tok("dark", "accent"), tok("dark", "surface"))));

// ── 4. 히트맵 단계 ──
// 램프 두 벌: 무채(ink a% on surface) · 청록(accent a% on surface). 글자는 ink 와 on-accent(반전) 중 대비 큰 쪽.
const RAMPS = { ink: [6, 12, 22, 36], accent: [12, 26, 48, 78] };
const CELL_EXP = (th) => mix(tok(th, "accent"), tok(th, "surface"), 0.12);
out.push("\n## 4. 히트맵 칸 — 단계 면 · 글자색(반전 규칙) · 대비(금액 12px 500 · 배당률 10.5px 4.5 기준)\n", "| 램프 | 단계 | 테마 | 면 hex | ink 대비 | 반전 글자 대비 | 고른 글자 | 금액 대비 | 배당률(muted 계열) 대비 | 이웃 단계 ΔE76 |", "|---|---|---|---|---|---|---|---|---|---|");
const toHex = (c) => "#" + c.map((x) => Math.round(x * 255).toString(16).padStart(2, "0")).join("").toUpperCase();
const summary = {};
for (const [rn, steps] of Object.entries(RAMPS)) for (const th of ["light", "dark"]) {
  const base = rn === "ink" ? tok(th, "ink") : tok(th, "accent"), S = tok(th, "surface");
  let prev = S;
  steps.forEach((p, i) => {
    const bg = mix(base, S, p / 100);
    const ink = tok(th, "ink"), inv = th === "light" ? tok(th, "on-accent") : tok(th, "on-accent");
    const ci = cr(ink, bg), cv = cr(inv, bg), flip = cv > ci;
    const fg = flip ? inv : ink;
    // 배당률 줄: 반전이 아니면 --muted, 반전이면 같은 반전 글자(투명도 없음)
    const rate = flip ? cv : cr(tok(th, "muted"), bg);
    const rateFg = flip ? "반전" : "muted";
    row(rn, `s${i + 1} ${p}%`, th === "light" ? "L" : "D", toHex(bg), f2(ci), f2(cv), flip ? "**반전**" : "ink", f2(Math.max(ci, cv)), `${f2(rate)} (${rateFg})${rate < 4.5 ? " **미달**" : ""}`, f2(dE(prev, bg)));
    prev = bg;
  });
}
out.push("\n- 반전 글자 = `--on-accent`(L #FFFFFF · D #04201D). 무채 램프에서 반전 쪽이 크면 같은 규칙.");
row("예상 칸 면 / 글자 --body", "4.5", f2(cr(tok("light", "body"), CELL_EXP("light"))), f2(cr(tok("dark", "body"), CELL_EXP("dark"))));
row("빈 칸 `·` --faint / surface", "3", f2(cr(tok("light", "faint"), tok("light", "surface"))), f2(cr(tok("dark", "faint"), tok("dark", "surface"))));
row("칸 막대(안 c1) --accent / surface", "3", f2(cr(tok("light", "accent"), tok("light", "surface"))), f2(cr(tok("dark", "accent"), tok("dark", "surface"))));
row("합계 데이터 막대 --databar / surface", "참고", f2(cr(mix(tok("light", "accent"), tok("light", "surface"), 0.45), tok("light", "surface"))), f2(cr(mix(tok("dark", "accent"), tok("dark", "surface"), 0.45), tok("dark", "surface"))));
console.log(out.join("\n"));
