// 제안 · 배당 v3 시안 빌드 — v3.src.html + v3.js + src/styles/tokens.css + 픽스처 → dividend-v3.html (단일 파일, 외부 의존 없음).
// 실행: node docs/redesign/proposals/dividend-v3/build.mjs   (src · 픽스처 · 정본은 읽기만 한다)
// 히트맵 단계 면과 글자색(반전 규칙)은 여기서 토큰 값으로 계산해 CSS 로 넣는다 — 대비 4.5 미만이면 빌드 실패.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "../../../..");
const FX = join(ROOT, "public-sample/fixtures");
const ix = JSON.parse(readFileSync(join(FX, "index.json"), "utf8"));
const fx = (k) => { if (!ix[k]) throw new Error(`fixture 없음: ${k}`); return JSON.parse(readFileSync(join(FX, ix[k].f), "utf8")); };
const tokens = readFileSync(join(ROOT, "src/styles/tokens.css"), "utf8");

// ── 색 수학(measure.mjs 와 같은 식) ──
const vars = (b) => Object.fromEntries([...b.matchAll(/--([a-z0-9-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
const TL = Object.assign({}, ...[...tokens.matchAll(/^:root\s*\{([\s\S]*?)\n\}/gm)].map((m) => vars(m[1])));
const TD = { ...TL, ...vars(tokens.match(/:root\[data-theme="dark"\]\{([\s\S]*?)\n\}/)[1]) };
const TT = { light: TL, dark: TD };
const hex = (h) => { h = h.replace("#", ""); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255); };
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const lum = (rgb) => { const [r, g, b] = rgb.map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const mix = (fg, bg, a) => fg.map((c, i) => c * a + bg[i] * (1 - a));
const tok = (th, k) => { let v = TT[th][k]; for (let i = 0; i < 6 && /^var\(/.test(v); i++) v = TT[th][v.match(/--([a-z0-9-]+)/)[1]]; return hex(v); };

// 단계 % (on surface). 무채 = --ink, 청록 = --accent. 연속 척도는 lo → hi 선형
const RAMP = { ink: { steps: [6, 12, 22, 36], lo: 4, hi: 36, base: "ink" }, accent: { steps: [10, 22, 38, 72], lo: 6, hi: 72, base: "accent" } };
let css = "", checks = 0;
const report = [];
const steps = {};
for (const [rn, R] of Object.entries(RAMP)) {
  steps[rn] = { lo: R.lo, hi: R.hi, flipAt: {} };
  for (const th of ["light", "dark"]) {
    const S = tok(th, "surface"), base = tok(th, R.base), ink = tok(th, "ink"), inv = tok(th, "on-accent");
    // 연속 척도 반전 지점: on-accent 대비가 ink 대비보다 커지는 첫 %
    let flipAt = 101; for (let p = 0; p <= 100; p += 0.5) { const bg = mix(base, S, p / 100); if (cr(inv, bg) > cr(ink, bg)) { flipAt = p; break; } }
    steps[rn].flipAt[th] = flipAt;
    // 연속 척도 사각지대: ink · on-accent 어느 쪽도 4.5 에 못 미치는 % 구간(보고만 한다 — 단계 척도는 아래에서 실패 처리)
    const dead = []; for (let p = R.lo; p <= R.hi; p += 0.5) { const bg = mix(base, S, p / 100); if (Math.max(cr(ink, bg), cr(inv, bg)) < 4.5) dead.push(p); }
    steps[rn].dead = steps[rn].dead || {}; steps[rn].dead[th] = dead.length ? [dead[0], dead.at(-1)] : null;
    R.steps.forEach((p, i) => {
      const bg = mix(base, S, p / 100), ci = cr(ink, bg), cv = cr(inv, bg), flip = cv > ci, c = Math.max(ci, cv);
      if (c < 4.5) throw new Error(`단계 ${rn} s${i + 1} ${th} 대비 ${c.toFixed(2)}`); checks++;
      const sel = `${th === "dark" ? ':root[data-theme="dark"] ' : ""}.hm-${rn}.s${i + 1}`;
      css += `${sel}{background:color-mix(in srgb,var(--${R.base}) ${p}%,var(--surface));color:var(--${flip ? "on-accent" : "ink"})}\n`;
      report.push(`${rn} s${i + 1} ${p}% ${th}: 글자 ${flip ? "반전(on-accent)" : "ink"} ${c.toFixed(2)}`);
    });
  }
}

// ── 데이터 ──
const SC = ["all", "ISA", "BROKERAGE", "PENSION_SAVINGS"], TAX = ["pre", "post"], AHEAD = 3;
const addM = (ym, n) => { const [y, m] = ym.split("-").map(Number), t = y * 12 + m - 1 + n; return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, "0")}`; };
const health = fx("/data-health"), asOf = health.as_of;
const PMETA = new Map(fx("/dividends?scope_code=all&tax=pre").products.map((p) => [p.product_code, p]));
const V = {};
for (const s of SC) for (const t of TAX) {
  const d = fx(`/dividends?scope_code=${s}&tax=${t}`), m = fx(`/dividends/matrix?base=cost&period=ttm&scope_code=${s}&tax=${t}`);
  const months = m.months, fut = Array.from({ length: AHEAD }, (_, i) => addM(months.at(-1), i + 1));
  // 자기 검사 ① 월 합 = 칸 합 ② 내역 합계 = 받은 배당 ③ 추이 계좌 합 = 월 합 ④ 추이 예상 달 = 히트맵 예상 달
  months.forEach((mo, k) => { const v = m.rows.reduce((a, r) => a + (r.cells[k].amt || 0), 0); if (Math.abs(v - m.month_totals[k].amount_krw) > 1) throw new Error(`월 합 ${s}.${t} ${mo}`); checks++; });
  if (Math.abs(m.grand_total_krw - d.cards.received_ttm_krw) > 1) throw new Error(`내역 합계 ${s}.${t}`); checks++;
  const recv = d.monthly.filter((x) => x.kind !== "projected"), proj = d.monthly.filter((x) => x.kind === "projected").slice(0, AHEAD);
  const trend = [...recv, ...proj].map((x) => {
    const by = x.by_scope || {}, sum = Object.values(by).reduce((a, v) => a + (v || 0), 0);
    if (Math.abs(sum - (x.total_krw || 0)) > 2) throw new Error(`계좌 합 ≠ 월 합 ${s}.${t} ${x.month}`); checks++;
    // 받은 달의 상위 종목(툴팁 '가장 큰 지급')
    const k = months.indexOf(x.month);
    const top = k < 0 ? [] : m.rows.map((r) => [r.product_name, r.cells[k].amt || 0]).filter((z) => z[1]).sort((a, b) => b[1] - a[1]);
    return { m: x.month, kind: x.kind, by, pby: x.pending_by_scope || null, tot: x.total_krw || 0, pend: x.pending_krw || 0, top };
  });
  if (trend.length !== 12 + AHEAD || proj.map((x) => x.month).join() !== fut.join()) throw new Error(`추이 막대 수 · 예상 달 ${s}.${t}`); checks++;
  // 지급 예정: API upcoming 은 가까운 8건뿐 → 종목 × 앞 3개월 = 공시(실제) 우선, 없으면 [시안] 추정(작년 같은 달 받았고 지금 보유면 최근 지급액)
  const up = new Map();
  for (const u of d.upcoming) { const key = `${u.product_code}|${u.pay_date.slice(0, 7)}`; const o = up.get(key) || { a: 0, d: u.pay_date }; o.a += u.amount_krw || 0; up.set(key, o); }
  const rows = m.rows.map((r) => {
    const meta = PMETA.get(r.product_code) || {};
    const cur = meta.currency_code || (/^[A-Z]+$/.test(r.product_code) ? "USD" : "KRW");
    const lastPaid = [...r.cells].reverse().find((c) => c.amt)?.amt || 0, held = r.cells.at(-1).held !== false;
    let prevDps = null;
    const cells = r.cells.map((c) => {
      let isUp = !!c.up;
      if (cur !== "KRW" && c.amt) isUp = prevDps != null && c.dps != null && c.dps > prevDps + 1e-9; // 외화 = 주당(외화) 기준(dividend-history X3)
      if (c.amt && c.dps != null) prevDps = c.dps;
      return [c.amt || 0, c.rate ?? null, isUp ? 1 : 0, c.held === false ? 0 : 1, c.dps ?? null];
    });
    const fc = fut.map((fm, i) => {
      const a = up.get(`${r.product_code}|${fm}`);
      if (a) return [a.a, "a", a.d];
      if (held && r.pays_per_year && r.cells[i].amt) return [lastPaid, "e", null];
      return null;
    });
    return { c: r.product_code, n: r.product_name, cur, ppy: r.pays_per_year, sc: meta.scopes || [], trp: r.total_rate_pct, held, tot: r.total_krw, cells, fut: fc };
  });
  // 4분위 경계(받은 칸, 0 제외) — 전체 정규화 단계
  const vals = rows.flatMap((r) => r.cells.map((c) => c[0])).filter(Boolean).sort((a, b) => a - b);
  const qt = (p) => vals[Math.min(vals.length - 1, Math.floor(p * (vals.length - 1)))];
  const q = [qt(0.25), qt(0.5), qt(0.75)];
  if (!(q[0] <= q[1] && q[1] <= q[2])) throw new Error("분위 경계"); checks++;
  V[`${s}.${t}`] = { months, fut, trend, rows, totals: m.month_totals.map((x) => x.amount_krw), grand: m.grand_total_krw, q, max: vals.at(-1) || 1, n: vals.length };
}

const src = readFileSync(join(HERE, "v3.src.html"), "utf8"), js = readFileSync(join(HERE, "v3.js"), "utf8");
if (/#[0-9a-fA-F]{3,6}\b|rgba?\(\s*\d/.test(src.replace(/\/\*__TOKENS__\*\//, "").replace(/box-shadow:0 4px 16px rgba\(0,0,0,\.18\)/, ""))) throw new Error("시안 CSS hex · rgba 하드코딩"); checks++;
const html = src.replace("/*__TOKENS__*/", () => tokens).replace("/*__STEPS__*/", () => css)
  .replace("/*__DATA__*/null", () => JSON.stringify({ asOf, steps, V })).replace("/*__JS__*/", () => js);
writeFileSync(join(HERE, "dividend-v3.html"), html);
console.log(report.join("\n"));
for (const k of Object.keys(V)) console.log(`${k}: 받은 칸 ${V[k].n} · 4분위 ${V[k].q.join(" / ")} · 최대 ${V[k].max} · 종목 ${V[k].rows.length}`);
console.log(`연속 척도 사각지대(%): ${JSON.stringify(Object.fromEntries(Object.entries(steps).map(([k, v]) => [k, v.dead])))}`);
console.log(`연속 척도 반전 지점(%): ${JSON.stringify(Object.fromEntries(Object.entries(steps).map(([k, v]) => [k, v.flipAt])))}`);
console.log(`checks ${checks} ok → dividend-v3.html ${(html.length / 1024).toFixed(0)}KB`);
