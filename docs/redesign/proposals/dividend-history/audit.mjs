// 제안 · 배당 지급 내역 — 대비 · 단계 판별 · (선택) 유채색 측정. 색 수학은 tools/color-audit.mjs · line-fill/fill-audit.mjs 와 같은 식이다.
// 사용: node docs/redesign/proposals/dividend-history/audit.mjs
//       SHOTS="<png>:<x0,y0,x1,y1>;…" node …/audit.mjs   (유채색: tools/chroma-area.mjs 의 chroma() 로 카드 영역을 잰다)
// src/styles/tokens.css 와 픽스처를 읽기만 한다.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../../../..");
const css = readFileSync(join(ROOT, "src/styles/tokens.css"), "utf8");
const vars = (body) => Object.fromEntries([...body.matchAll(/--([a-z0-9-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
const L = Object.assign({}, ...[...css.matchAll(/^:root\s*\{([\s\S]*?)\n\}/gm)].map((m) => vars(m[1])));
const D = { ...L, ...vars(css.match(/:root\[data-theme="dark"\]\{([\s\S]*?)\n\}/)[1]) };
const T = { light: L, dark: D };

const hex = (h) => { h = h.replace("#", ""); if (h.length === 3) h = [...h].map((c) => c + c).join(""); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255); };
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const lum = (rgb) => { const [r, g, b] = rgb.map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const lab = (rgb) => {
  const [r, g, b] = rgb.map(lin);
  const xyz = [(0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, 0.2126 * r + 0.7152 * g + 0.0722 * b, (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883];
  const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
  const [fx, fy, fz] = xyz.map(f); return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
};
const dE76 = (a, b) => { const p = lab(a), q = lab(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
const mix = (fg, bg, a) => fg.map((c, i) => c * a + bg[i] * (1 - a)); // color-mix(in srgb, fg a, bg) = transparent 섞기를 bg 위에 합성한 값
const tok = (th, k) => { let v = T[th][k]; for (let i = 0; i < 6 && /^var\(/.test(v); i++) v = T[th][v.match(/--([a-z0-9-]+)/)[1]]; if (!/^#/.test(v)) throw new Error(`${th} --${k} 해석 불가: ${v}`); return hex(v); };
const hsv = (rgb) => { const mx = Math.max(...rgb), mn = Math.min(...rgb); return { s: mx ? (mx - mn) / mx : 0, v: mx }; };
const f2 = (n) => n.toFixed(2);

// ── 1. 대비(WCAG): 글자 4.5, 비텍스트 3(1.4.11) ──
const rows = [];
const P = (name, need, fn) => { const v = ["light", "dark"].map((th) => fn(th)); rows.push([name, need, ...v]); };
const S = (th) => tok(th, "surface");
const step = (th, p) => mix(tok(th, "ink"), S(th), p / 100);
for (const [n, p] of [["s1 5%", 5], ["s2 9%", 9], ["s3 14%", 14], ["s4 20%", 20]]) P(`안 A 칸 글자 ink / 단계 ${n}`, 4.5, (th) => cr(tok(th, "ink"), step(th, p)));
P("안 0 칸 글자 ink / 선형 최대 16%", 4.5, (th) => cr(tok(th, "ink"), step(th, 16)));
P("(참고) 예상 칸 글자 body / 빗금 줄 바로 위", 0, (th) => cr(tok(th, "body"), mix(tok(th, "accent"), S(th), 0.4)));
P("예상 칸 글자 body / 글자 판 card-bg(빗금 위)", 4.5, (th) => cr(tok(th, "body"), S(th)));
P("단계 s1 5% / surface(빈 칸과 구분, ΔE76)", 0, (th) => dE76(step(th, 5), S(th)));
P("예상 외곽선 --series-expected-line / surface", 3, (th) => cr(tok(th, "accent"), S(th)));
P("빗금 줄 --series-expected / surface", 0, (th) => cr(mix(tok(th, "accent"), S(th), 0.4), S(th)));
P("데이터 막대 --databar / surface", 0, (th) => cr(mix(tok(th, "accent"), S(th), 0.45), S(th)));
P("↑ 인상 ink / surface", 4.5, (th) => cr(tok(th, "ink"), S(th)));
P("↑ 인상 ink / 단계 s4", 4.5, (th) => cr(tok(th, "ink"), step(th, 20)));
P("머리 · 범례 · 주기 muted / surface", 4.5, (th) => cr(tok(th, "muted"), S(th)));
P("지급 없음 · faint / surface", 3, (th) => cr(tok(th, "faint"), S(th)));
P("안 B 스트립 막대 --series-primary(accent) / surface", 3, (th) => cr(tok(th, "accent"), S(th)));
P("안 B 보유 기간 선 hair-strong / surface", 3, (th) => cr(tok(th, "hair-strong"), S(th)));
P("받음 · 예상 경계 hair-strong / surface", 3, (th) => cr(tok(th, "hair-strong"), S(th)));
P("연동 열 글자 ink / accent-wash", 4.5, (th) => cr(tok(th, "ink"), tok(th, "accent-wash")));
P("연동 머리 accent / surface", 4.5, (th) => cr(tok(th, "accent"), S(th)));
P("추이 받음 막대 accent-fill / surface", 3, (th) => cr(tok(th, "accent-fill"), S(th)));
P("통화 태그 chip-neutral-fg / chip-neutral-bg", 4.5, (th) => cr(tok(th, "body"), tok(th, "sunk")));
P("월별 표 행 글자 ink / ink-wash 행 hover", 4.5, (th) => cr(tok(th, "ink"), mix(tok(th, "ink"), S(th), th === "light" ? 0.06 : 0.07)));
console.log("## 1. 대비 (라이트 / 다크)\n\n| 쌍 | 기준 | 라이트 | 다크 | 판정 |\n|---|---|---|---|---|");
for (const [n, need, l, d] of rows) console.log(`| ${n} | ${need || "참고"} | ${f2(l)} | ${f2(d)} | ${need ? (Math.min(l, d) >= need ? "통과" : "**미달**") : "장식 · 값은 글자"} |`);

// ── 2. 단계 판별: 현행 선형(최대 대비 4–16%) vs 안 A 4분위 4단계 ──
const ix = JSON.parse(readFileSync(join(ROOT, "public-sample/fixtures/index.json"), "utf8"));
const fx = (k) => JSON.parse(readFileSync(join(ROOT, "public-sample/fixtures", ix[k].f), "utf8"));
console.log("\n## 2. 금액 농도 판별 (세전 · 12개월)\n\n| 묶음 | 받은 칸 | 최댓값 | 중앙값 | 현행 선형: 중앙값 칸 농도 · 최소 칸과 ΔE(L / D) | 현행: 최대의 1/6 미만 칸 비율 | 안 A 경계(4분위) | 안 A 이웃 단계 ΔE 최소(L / D) |\n|---|---|---|---|---|---|---|---|");
for (const s of ["all", "ISA", "BROKERAGE", "PENSION_SAVINGS"]) {
  const m = fx(`/dividends/matrix?base=cost&period=ttm&scope_code=${s}&tax=pre`);
  const v = m.rows.flatMap((r) => r.cells.map((c) => c.amt).filter(Boolean)).sort((a, b) => a - b);
  const mx = v.at(-1), med = v[Math.floor(v.length / 2)], q = (p) => v[Math.min(v.length - 1, Math.floor(p * v.length))];
  const pct = (x) => 4 + 12 * (x / mx);
  const de = (th) => dE76(step(th, pct(med)), step(th, pct(v[0])));
  const low = v.filter((x) => x < mx / 6).length / v.length * 100;
  const adj = (th) => Math.min(...[[5, 9], [9, 14], [14, 20]].map(([a, b]) => dE76(step(th, a), step(th, b))));
  console.log(`| ${s} | ${v.length} | ${mx.toLocaleString()} | ${med.toLocaleString()} | ${pct(med).toFixed(1)}% · ${f2(de("light"))} / ${f2(de("dark"))} | ${low.toFixed(0)}% | ${[q(0.25), q(0.5), q(0.75)].map((x) => x.toLocaleString()).join(" · ")} | ${f2(adj("light"))} / ${f2(adj("dark"))} |`);
}
console.log("\nΔE76 2.3 ≈ 겨우 구분(JND). 현행은 중앙값 칸이 최소 칸과 거의 같은 농도다.");

// ── 3. 유채색 판정(색 단위): HSV s > .45 · v > .3 에 걸리는 마크 ──
console.log("\n## 3. 유채색 판정 (03 §1-8 측정 식, 마크 색 단위)\n\n| 마크 | 라이트 s · v | 다크 s · v | 유채색 |\n|---|---|---|---|");
const marks = [["데이터 막대 --databar", (th) => mix(tok(th, "accent"), S(th), 0.45)], ["빗금 줄 accent 40%", (th) => mix(tok(th, "accent"), S(th), 0.4)], ["예상 외곽선 · 스트립 막대 accent", (th) => tok(th, "accent")], ["추이 막대 accent-fill", (th) => tok(th, "accent-fill")], ["연동 면 accent-wash", (th) => tok(th, "accent-wash")], ["단계 s4 ink 20%", (th) => step(th, 20)]];
for (const [n, fn] of marks) { const a = hsv(fn("light")), b = hsv(fn("dark")); const c = (h) => h.s > 0.45 && h.v > 0.3; console.log(`| ${n} | ${f2(a.s)} · ${f2(a.v)} | ${f2(b.s)} · ${f2(b.v)} | ${c(a) || c(b) ? `예(${[c(a) && "L", c(b) && "D"].filter(Boolean).join("·")})` : "아니오"} |`); }

// ── 4. (선택) 유채색 면적 ──
if (process.env.SHOTS) {
  const { readPng, chroma } = await import("../../tools/chroma-area.mjs");
  console.log("\n## 4. 유채색 면적 (캡처)\n\n| 캡처 | 카드 영역 | 영역 안 % | 전체 % |\n|---|---|---|---|");
  for (const it of process.env.SHOTS.split(";").filter(Boolean)) {
    const [f, r] = it.split(":"); const img = readPng(f), rc = r.split(",").map(Number), o = chroma(img, rc);
    console.log(`| ${f.split("/").pop()} | ${r} | ${f2(o.region)} | ${f2(o.total)} |`);
  }
}
