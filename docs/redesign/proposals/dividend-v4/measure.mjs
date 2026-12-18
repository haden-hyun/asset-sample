// 제안 · 배당 v4 — 색 실측(막대 팔레트 · 입체감 · 지급 내역 램프 · 빈 칸 빗금). 렌더 유채색은 README §7-4 명령(chroma-area.mjs)으로 따로 잰다.
// 사용: node docs/redesign/proposals/dividend-v4/measure.mjs   (src/styles/tokens.css 를 읽기만 한다)
import { tok, cr, dE, mix, mixOk, sim, gray, Lstar, chromaLab, toHex, f2, PALETTES, palColor, ACC } from "./color.mjs";

const out = [], row = (...c) => out.push(`| ${c.join(" | ")} |`);
const TH = ["light", "dark"], tl = (th) => (th === "light" ? "L" : "D");
const cvdMin = (a, b) => Math.min(...["protan", "deutan", "tritan"].map((k) => dE(sim(a, k), sim(b, k))));

// ── 1. 막대 팔레트 ──
out.push("## 1. 막대 계좌 팔레트 (ISA · 위탁 · 연금저축 · 퇴직연금, 쌓기 순서)\n");
out.push("| 안 | 테마 | 색(대 surface) | L* | C*(채도) | C* 폭 | 명도 순서 | 이웃 ΔE 최소 | 이웃 색각 최소 | 이웃 회색조 ΔL* 최소 | 3색(퇴직 제외) 이웃 회색조 최소 |", "|---|---|---|---|---|---|---|---|---|---|---|");
for (const pk of Object.keys(PALETTES)) for (const th of TH) {
  const S = tok(th, "surface"), cs = [0, 1, 2, 3].map((i) => palColor(pk, th, i)), Ls = cs.map(Lstar), Cs = cs.map(chromaLab);
  const adj = [0, 1, 2].map((i) => [cs[i], cs[i + 1]]);
  const mono = Ls.slice(0, 3).every((v, i, a) => !i || (th === "light" ? v > a[i - 1] : v < a[i - 1]));
  row(PALETTES[pk].name, tl(th), cs.map((c) => `${toHex(c)} ${f2(cr(c, S))}`).join(" · "), Ls.map((v) => v.toFixed(0)).join(" · "), Cs.map((v) => v.toFixed(0)).join(" · "),
    (Math.max(...Cs.slice(0, 3)) - Math.min(...Cs.slice(0, 3))).toFixed(0), mono ? "단조" : "섞임",
    f2(Math.min(...adj.map(([a, b]) => dE(a, b)))), f2(Math.min(...adj.map(([a, b]) => cvdMin(a, b)))),
    f2(Math.min(...adj.map(([a, b]) => Math.abs(Lstar(a) - Lstar(b))))), f2(Math.min(...adj.slice(0, 2).map(([a, b]) => Math.abs(Lstar(a) - Lstar(b))))));
}
// 단일 계좌 막대(--accent-fill)와 ISA 혼동
out.push("\n- 단일 계좌 막대 `--accent-fill` 대 ISA ΔE76: " + Object.keys(PALETTES).map((pk) => `${pk} ${TH.map((th) => f2(dE(tok(th, "accent-fill"), palColor(pk, th, 0)))).join(" / ")}`).join(" · "));
// 예상 옅은 면(28% on surface) ↔ 받음, 예상 면 이웃 구분
out.push("\n| 안 | 테마 | 예상 면 28% 대 surface | 예상 면 ↔ 같은 계좌 받음 ΔE 최소 | 예상 면 이웃 ΔE 최소 |", "|---|---|---|---|---|");
for (const pk of Object.keys(PALETTES)) for (const th of TH) {
  const S = tok(th, "surface"), cs = [0, 1, 2].map((i) => palColor(pk, th, i)), es = cs.map((c) => mix(c, S, 0.28));
  row(pk, tl(th), es.map((e) => f2(cr(e, S))).join(" · "), f2(Math.min(...cs.map((c, i) => dE(c, es[i])))), f2(Math.min(dE(es[0], es[1]), dE(es[1], es[2]))));
}

// ── 2. 입체감 ──
out.push("\n## 2. 입체감 — 값 가장자리(윗변) 대비 · 막대 안 명도 폭\n");
out.push("| 안 | 테마 | 윗변 색 대 surface(평면 → 적용) | 막대 안 최대 ΔE(위 ↔ 아래) | 위 ÷ 이웃 조각 ΔE 최소 |", "|---|---|---|---|---|");
for (const th of TH) {
  const S = tok(th, "surface"), ink = tok(th, "ink"), cs = [0, 1, 2].map((i) => palColor("p1", th, i));
  const adjMin = Math.min(dE(cs[0], cs[1]), dE(cs[1], cs[2]));
  // 바탕 쪽 음영: 라이트 = 아래 ink 14%, 다크 = 위 ink 12%. 한 막대 전체에 걸침 → 조각 하나 안 폭은 이 값 이하
  const shade = (c) => (th === "light" ? [c, mix(ink, c, 0.14)] : [mix(ink, c, 0.12), c]);
  for (const [nm, f] of [["바탕 쪽 음영", shade], ["광택(왼쪽 절반 surface .26 · 윗줄 .22)", (c) => [mix(S, c, 0.26 + 0.22 - 0.26 * 0.22), c]]]) {
    const tops = cs.map((c) => f(c)[0]), spread = cs.map((c) => dE(...f(c)));
    row(nm, tl(th), cs.map((c, i) => `${f2(cr(c, S))} → ${f2(cr(tops[i], S))}`).join(" · "), f2(Math.max(...spread)), f2(Math.max(...spread) / adjMin));
  }
}
const bw = 28, r = 3;
out.push(`\n- 둥근 윗변(반경 ${r}, 막대 폭 ${bw}): 윗변 평평한 길이 ${bw - 2 * r}px(${(((bw - 2 * r) / bw) * 100).toFixed(0)}%)가 값 높이 그대로다. 깎인 넓이 ${(2 * (r * r - (Math.PI * r * r) / 4)).toFixed(2)}px² — 13.3만 막대(약 ${Math.round(150 * 13.3 / 15)}px 높이) 넓이의 ${((2 * (r * r - (Math.PI * r * r) / 4)) / (bw * 133) * 100).toFixed(2)}%`);

// ── 3. 지급 내역 램프 ──
out.push("\n## 3. 지급 내역 칸 램프\n");
const SOFT = [10, 22, 36, 52], DIV = { light: [20, 40, 70, 100], dark: [20, 38, 72, 100] }, INK = [6, 12, 22, 36];
const zero = (th) => (th === "light" ? tok(th, "sunk") : [0x2e, 0x42, 0x45].map((x) => x / 255));
const ramp = (kind, th, sign, base) => [0, 1, 2, 3].map((i) => kind === "n" ? mix(tok(th, "ink"), tok(th, "surface"), INK[i] / 100)
  : kind === "s" ? mixOk(base, tok(th, "surface"), SOFT[i] / 100) : mixOk(base, zero(th), DIV[th][i] / 100));
out.push("| 램프 | 테마 · 상승색 | 면(s1 → s4) | 대 surface ΔE s1 | 이웃 단계 ΔE 최소 | s4 ↔ `--q-bad` ΔE | s4 ↔ `--st-warn` ΔE | 카드 유채색 픽셀(s4 HSV) |", "|---|---|---|---|---|---|---|---|");
const hsvChroma = (c) => { const mx = Math.max(...c), mn = Math.min(...c); return mx && (mx - mn) / mx > 0.45 && mx > 0.3; };
for (const th of TH) for (const sign of ["kr", "global"]) for (const kind of ["n", "s", "div"]) {
  if (kind === "n" && sign === "global") continue;
  const S = tok(th, "surface"), rs = ramp(kind, th, sign, tok(th, "rise", sign));
  row(kind === "n" ? "현행 무채" : kind === "s" ? "상승 차분(surface 10–52%)" : "상승 트리맵(--div-rise)", `${tl(th)} · ${sign}`, rs.map(toHex).join(" "), f2(dE(rs[0], S)),
    f2(Math.min(...[0, 1, 2].map((i) => dE(rs[i], rs[i + 1])))), f2(dE(rs[3], tok(th, "q-bad"))), f2(dE(rs[3], tok(th, "st-warn"))), rs.map((c) => (hsvChroma(c) ? "●" : "○")).join(""));
}
out.push("\n- 카드 유채색 픽셀 열: s1 → s4 각 면이 03 §1-8 측정식(HSV 채도 > 0.45 · 명도 > 0.3)에 걸리면 ●.");
// (b) 증감 색: 같은 단계 안 인상 · 인하 · 같음 구분(색상만 다르고 명도는 같아야 '진하기 = 금액'이 지켜진다)
out.push("\n### 3-1. (b) 증감 색 — 같은 단계 안 세 색\n", "| 테마 · 상승색 | 단계 | 인상 ↔ 인하 ΔE | 인상 ↔ 같음 ΔE | 색각 최소(세 쌍) | 회색조 ΔL* 최대(세 색) |", "|---|---|---|---|---|---|");
for (const th of TH) for (const sign of ["kr", "global"]) {
  const up = ramp("s", th, sign, tok(th, "rise", sign)), dn = ramp("s", th, sign, tok(th, "fall", sign)), nu = ramp("s", th, sign, tok(th, "muted"));
  [0, 3].forEach((i) => row(`${tl(th)} · ${sign}`, `s${i + 1}`, f2(dE(up[i], dn[i])), f2(dE(up[i], nu[i])), f2(Math.min(cvdMin(up[i], dn[i]), cvdMin(up[i], nu[i]), cvdMin(dn[i], nu[i]))),
    f2(Math.max(...[up[i], dn[i], nu[i]].map(Lstar)) - Math.min(...[up[i], dn[i], nu[i]].map(Lstar)))));
}
// (c) 증감 칩
out.push("\n### 3-2. (c) 증감 칩 — surface 바탕 위 글리프 대비, 칩 없이 칸 면에 직접 올렸을 때\n", "| 테마 · 상승색 | ↑ rise / 칩 | ↓ fall / 칩 | ↑ rise 를 s4 면에 직접 | ↓ fall 을 s4 면에 직접 |", "|---|---|---|---|---|");
for (const th of TH) for (const sign of ["kr", "global"]) {
  const S = tok(th, "surface"), s4 = ramp("s", th, sign, tok(th, "rise", sign))[3];
  row(`${tl(th)} · ${sign}`, f2(cr(tok(th, "rise", sign), S)), f2(cr(tok(th, "fall", sign), S)), f2(cr(tok(th, "rise", sign), s4)), f2(cr(tok(th, "fall", sign), s4)));
}

// ── 3-3. 메인 색(청록) 4단계 — 라이트 --accent · 다크 --accent-fill, surface 에 oklab 섞음. v3 청록 램프(srgb 10 · 22 · 38 · 72%)와 비교 ──
const ACCP = { light: [12, 26, 42, 60], dark: [12, 26, 40, 56] };
const accBase = (th) => (th === "light" ? tok(th, "accent") : mixOk(tok(th, "accent-fill"), tok(th, "muted"), 0.5));
const accRamp = (th) => ACCP[th].map((t) => mixOk(accBase(th), tok(th, "surface"), t / 100));
const accVivid = (th) => (th === "light" ? accRamp(th) : [12, 24, 36, 52].map((t) => mixOk(tok(th, "accent-fill"), tok(th, "surface"), t / 100)));
const v3Ramp = (th) => [10, 22, 38, 72].map((t) => mix(tok(th, "accent"), tok(th, "surface"), t / 100));
out.push("\n### 3-3. 메인 색 4단계 — 글자 · 단계 구분 · 색각 · 회색조\n", "| 램프 | 테마 | 면 s1 → s4 | 글자 ink 최저 | 반전 필요 | s1 대 surface ΔE | 이웃 단계 ΔE 최소 | 이웃 색각 최소 | 이웃 회색조 ΔL* 최소 | HSV 유채색 칸(s1–s4) |", "|---|---|---|---|---|---|---|---|---|---|");
for (const [nm, f] of [["메인 색(제안)", accRamp], ["메인 색 다크 순 accent-fill(참고)", accVivid], ["v3 청록(기각)", v3Ramp]]) for (const th of TH) {
  if (nm.includes("참고") && th === "light") continue;
  const rs = f(th), S = tok(th, "surface"), ink = tok(th, "ink"), adj = [0, 1, 2].map((i) => [rs[i], rs[i + 1]]);
  const inkMin = Math.min(...rs.map((c) => cr(ink, c)));
  row(nm, tl(th), rs.map(toHex).join(" "), f2(inkMin), inkMin < 4.5 ? "**예**" : "아니오", f2(dE(rs[0], S)), f2(Math.min(...adj.map(([a, b]) => dE(a, b)))),
    f2(Math.min(...adj.map(([a, b]) => cvdMin(a, b)))), f2(Math.min(...adj.map(([a, b]) => Math.abs(Lstar(a) - Lstar(b))))), rs.map((c) => (hsvChroma(c) ? "●" : "○")).join(""));
}
// 다크 연속 사각지대: accent-fill 0–100% 에서 ink · on-accent 둘 다 4.5 미만인 구간(단계는 그 아래에서 끝난다)
for (const th of TH) {
  const dead = []; for (let p = 0; p <= 100; p += 1) { const bg = mixOk(accBase(th), tok(th, "surface"), p / 100); if (Math.max(cr(tok(th, "ink"), bg), cr(tok(th, "on-accent"), bg)) < 4.5) dead.push(p); }
  out.push(`- ${tl(th)} 사각지대(ink · on-accent 둘 다 4.5 미만, oklab %): ${dead.length ? `${dead[0]}–${dead.at(-1)}%` : "없음"} — 제안 램프 끝 ${ACCP[th][3]}%`);
}
out.push("\n### 3-4. 메인 색 4단계 — 다른 청록 표시와 혼동 · 막대 ISA\n", "| 비교 대상(쓰임) | 테마 | 가장 가까운 단계 | ΔE76 | 판정 |", "|---|---|---|---|---|");
const near = (rs, c) => rs.map((r, i) => [i + 1, dE(r, c)]).sort((a, b) => a[1] - b[1])[0];
for (const th of TH) {
  const rs = accRamp(th), S = tok(th, "surface");
  const cmp = [["`--accent-wash`(선택 행 · 활성 메뉴 · 연동 열)", tok(th, "accent-wash")], ["`--databar`(12개월 합계 막대, accent 45%)", mix(tok(th, "accent"), S, 0.45)],
    ["`--series-expected`(추이 예상 면, accent 12%)", mix(tok(th, "accent"), S, 0.12)], ["`--accent-soft`(포커스 후광)", tok(th, "accent-soft")],
    ["`--sunk`(빈 바탕)", tok(th, "sunk")], ["막대 ISA(P1)", palColor("p1", th, 0)], ["막대 ISA(현행 `--a-isa`)", tok(th, "a-isa")], ["단일 계좌 막대 `--accent-fill`", tok(th, "accent-fill")]];
  for (const [nm, c] of cmp) { const [i, d] = near(rs, c); row(nm, tl(th), `s${i}`, f2(d), d < 5 ? "**붙음**" : d < 10 ? "가까움" : "구분"); }
}
out.push("\n### 3-5. 메인 색 위 증감 칩 · 글리프\n", "| 테마 · 상승색 | 칩(surface) ↑ / ↓ | 칩 없이 s4 위 ↑ / ↓ | 칩 바탕 ↔ s1 ΔE |", "|---|---|---|---|");
for (const th of TH) for (const sign of ["kr", "global"]) {
  const rs = accRamp(th), S = tok(th, "surface"), ru = tok(th, "rise", sign), fa = tok(th, "fall", sign);
  row(`${tl(th)} · ${sign}`, `${f2(cr(ru, S))} / ${f2(cr(fa, S))}`, `${f2(cr(ru, rs[3]))} / ${f2(cr(fa, rs[3]))}`, f2(dE(S, rs[0])));
}

// ── 4. 빈 칸 빗금 ──
// repeating-linear-gradient(135deg, faint 0 1px, transparent 1px 5px) → 덮는 비율 1/5. 평균색 = faint × (0.2 × 불투명도) on surface
out.push("\n## 4. 빈 칸 빗금 — '눈에 띄는 정도'\n", "| 테마 | 불투명도 | 빗금 선 대 surface(선 하나) | 칸 평균색 ↔ surface ΔE | 칸 평균 ÷ 가장 옅은 지급 칸 ΔE(상승 차분 s1 · 메인 색 s1) | 현행 `·` 대비 |", "|---|---|---|---|---|---|");
for (const th of TH) {
  const S = tok(th, "surface"), F = tok(th, "faint"), s1 = ramp("s", th, "kr", tok(th, "rise", "kr"))[0];
  for (const op of [20, 25, 35, 50]) {
    const line = mix(F, S, op / 100), avg = mix(F, S, (0.2 * op) / 100);
    row(tl(th), `${op}%`, f2(cr(line, S)), f2(dE(avg, S)), `${f2(dE(avg, S) / dE(s1, S))} · 메인 색 ${f2(dE(avg, S) / dE(accRamp(th)[0], S))}`, f2(cr(F, S)));
  }
}
out.push("\n- '튀지 않게' 기준: 칸 평균 ΔE가 가장 옅은 지급 칸(s1)보다 작아야(비 < 1) 빈 칸이 '작은 지급'보다 먼저 보이지 않는다. 빗금 선은 장식(1.4.11 대상 아님 — 빈 칸의 뜻은 범례 `지급 없음` · 툴팁 · 스크린리더 표가 전달).");
console.log(out.join("\n"));
