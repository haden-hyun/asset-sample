// 제안 · 배당 v4 시안 빌드 — v4.src.html + v4.js + src/styles/tokens.css + 픽스처 → dividend-v4.html (단일 파일, 외부 의존 없음).
// 실행: node docs/redesign/proposals/dividend-v4/build.mjs   (src · 픽스처 · 정본은 읽기만 한다)
// 막대 후보 팔레트(color.mjs PALETTES)와 히트맵 단계 글자색을 토큰 값으로 계산해 CSS 로 넣는다.
// 실패 조건: 막대 조각 대 surface 3:1 미만(P2 퇴직연금 라이트는 기록만), 히트맵 칸 글자 4.5 미만, 증감 칩 글리프 4.5 미만.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ROOT, tokensCss, tok, cr, mix, mixOk, toHex, PALETTES, palColor, f2 } from "./color.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const FX = join(ROOT, "public-sample/fixtures");
const ix = JSON.parse(readFileSync(join(FX, "index.json"), "utf8"));
const fx = (k) => { if (!ix[k]) throw new Error(`fixture 없음: ${k}`); return JSON.parse(readFileSync(join(FX, ix[k].f), "utf8")); };
let css = "", checks = 0;
const report = [], known = [];
const TH = ["light", "dark"], SIGN = ["kr", "global"];
const sel = (th, sign, s) => `:root${th === "dark" ? '[data-theme="dark"]' : ':not([data-theme="dark"])'}${sign ? `[data-sign="${sign}"]` : ""} ${s}`;

// ── 1. 막대 팔레트 → --b0..--b3 ──
for (const [pk, P] of Object.entries(PALETTES)) for (const th of TH) {
  const S = tok(th, "surface");
  const cs = [0, 1, 2, 3].map((i) => palColor(pk, th, i));
  cs.forEach((c, i) => {
    const k = cr(c, S);
    if (k < 3) { if (pk === "p2" && i === 3 && th === "light") known.push(`P2 라이트 퇴직연금 ${f2(k)} < 3 (기록)`); else throw new Error(`${pk} ${th} 조각 ${i} 대비 ${f2(k)}`); }
    checks++;
  });
  css += sel(th, null, `.pal-${pk}`) + `{${cs.map((c, i) => (pk === "cur" ? `--b${i}:var(--${["a-isa", "a-invest", "a-pension", "a-retire"][i]})` : `--b${i}:${toHex(c)}`)).join(";")}}\n`;
  report.push(`막대 ${pk} ${th}: ${cs.map((c) => `${toHex(c)} ${f2(cr(c, S))}`).join(" · ")}`);
}

// ── 2. 히트맵 단계: 면 = 토큰 식, 글자 = ink 와 --on-cat(반전, L #FFFFFF · D #0A1214 — 트리맵 --on-div 와 같은 값) 중 대비 큰 쪽 ──
// n = 무채(현행), rise · fall = 트리맵 --div-* 그대로, neu = 증감 없음(muted 를 같은 비율로 div-zero 에 섞음)
const PCT = { light: [20, 40, 70, 100], dark: [20, 38, 72, 100] }, INK = [6, 12, 22, 36], SOFT = [10, 22, 36, 52];
// 메인 색(acc) = 라이트 --accent · 다크 --accent-fill 을 surface 에 oklab 으로 섞음. 글자는 늘 ink(반전 없음 — v3 청록 램프의 다크 반전 사각지대를 피한다)
// 다크 바탕색 = accent-fill 과 muted 를 반씩(oklab) — 어두운 청록은 HSV 채도가 높아 03 §1-8 측정에 크게 걸린다(순 accent-fill 이면 카드 17.9%)
const ACC = { light: [12, 26, 42, 60], dark: [12, 26, 40, 56] }, ACCB = { light: "var(--accent)", dark: "color-mix(in oklab,var(--accent-fill) 50%,var(--muted))" };
const accBase = (th) => (th === "light" ? tok(th, "accent") : mixOk(tok(th, "accent-fill"), tok(th, "muted"), 0.5));
// 접미 -s = 차분한 램프: 같은 색을 surface 에 oklab 10 · 22 · 36 · 52% 섞음(글자는 늘 ink — 반전 없음)
const fillOf = (ramp, th, sign, i) => {
  const S = tok(th, "surface");
  if (ramp === "n") return mix(tok(th, "ink"), S, INK[i] / 100);
  if (ramp === "acc") return mixOk(accBase(th), S, ACC[th][i] / 100);
  if (ramp.endsWith("-s")) { const r = ramp.slice(0, -2); return mixOk(r === "neu" ? tok(th, "muted") : tok(th, r, sign), S, SOFT[i] / 100); }
  const zero = th === "light" ? tok(th, "sunk") : [0x2e, 0x42, 0x45].map((x) => x / 255); // --div-zero(다크 #2E4245 고정값)
  const base = ramp === "neu" ? tok(th, "muted") : tok(th, ramp, sign);
  return mixOk(base, zero, PCT[th][i] / 100);
};
const cssFill = (ramp, i, th) => (ramp === "acc" ? `color-mix(in oklab,${ACCB[th]} ${ACC[th][i]}%,var(--surface))` : ramp.endsWith("-s") ? `color-mix(in oklab,var(--${ramp === "neu-s" ? "muted" : ramp.slice(0, -2)}) ${SOFT[i]}%,var(--surface))` : ramp === "n" ? `color-mix(in srgb,var(--ink) ${INK[i]}%,var(--surface))` : ramp === "neu" ? `color-mix(in oklab,var(--muted) var(--neu-${i + 1}),var(--div-zero))` : `var(--div-${ramp}-${i + 1})`);
const STEP = {};
for (const ramp of ["n", "acc", "rise", "fall", "neu", "rise-s", "fall-s", "neu-s"]) for (const th of TH) for (const sign of SIGN) {
  if ((ramp === "n" || ramp === "acc") && sign === "global") continue;
  [0, 1, 2, 3].forEach((i) => {
    const bg = fillOf(ramp, th, sign, i), ci = cr(tok(th, "ink"), bg), cs = cr(tok(th, "on-cat"), bg), flip = cs > ci, c = Math.max(ci, cs);
    if (c < 4.5) throw new Error(`히트맵 ${ramp} s${i + 1} ${th} ${sign} 글자 ${f2(c)}`); checks++;
    css += sel(th, ramp === "n" || ramp === "acc" ? null : sign, `.hm-${ramp}.s${i + 1}`) + `{background:${cssFill(ramp, i, th)};color:var(--${flip ? "on-cat" : "ink"})}\n`;
    STEP[`${ramp}.${th}.${sign}.${i}`] = { bg: toHex(bg), fg: flip ? "on-cat" : "ink", c };
    report.push(`히트맵 ${ramp} s${i + 1} ${th} ${sign}: 면 ${toHex(bg)} 글자 ${flip ? "반전(on-cat)" : "ink"} ${f2(c)}`);
  });
}
css += `:root{--neu-1:20%;--neu-2:40%;--neu-3:70%;--neu-4:100%}:root[data-theme="dark"]{--neu-2:38%;--neu-3:72%}\n`;
// 증감 칩(안 c): surface 바탕 위 rise/fall 글리프
for (const th of TH) for (const sign of SIGN) for (const k of ["rise", "fall"]) { const c = cr(tok(th, k, sign), tok(th, "surface")); if (c < 4.5) throw new Error(`칩 ${k} ${th} ${sign} ${f2(c)}`); checks++; }

// ── 3. 데이터(v3 build 와 같은 묶음) + 증감 방향 ──
const SC = ["all", "ISA", "BROKERAGE", "PENSION_SAVINGS"], TAX = ["pre", "post"], AHEAD = 3;
const addM = (ym, n) => { const [y, m] = ym.split("-").map(Number), t = y * 12 + m - 1 + n; return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, "0")}`; };
const asOf = fx("/data-health").as_of;
const PMETA = new Map(fx("/dividends?scope_code=all&tax=pre").products.map((p) => [p.product_code, p]));
const V = {}, dirStat = {};
for (const s of SC) for (const t of TAX) {
  const d = fx(`/dividends?scope_code=${s}&tax=${t}`), m = fx(`/dividends/matrix?base=cost&period=ttm&scope_code=${s}&tax=${t}`);
  const months = m.months, fut = Array.from({ length: AHEAD }, (_, i) => addM(months.at(-1), i + 1));
  months.forEach((mo, k) => { const v = m.rows.reduce((a, r) => a + (r.cells[k].amt || 0), 0); if (Math.abs(v - m.month_totals[k].amount_krw) > 1) throw new Error(`월 합 ${s}.${t} ${mo}`); checks++; });
  if (Math.abs(m.grand_total_krw - d.cards.received_ttm_krw) > 1) throw new Error(`내역 합계 ${s}.${t}`); checks++;
  const recv = d.monthly.filter((x) => x.kind !== "projected"), proj = d.monthly.filter((x) => x.kind === "projected").slice(0, AHEAD);
  const trend = [...recv, ...proj].map((x) => {
    const by = x.by_scope || {}, sum = Object.values(by).reduce((a, v) => a + (v || 0), 0);
    if (Math.abs(sum - (x.total_krw || 0)) > 2) throw new Error(`계좌 합 ≠ 월 합 ${s}.${t} ${x.month}`); checks++;
    return { m: x.month, kind: x.kind, by, pby: x.pending_by_scope || null, tot: x.total_krw || 0, pend: x.pending_krw || 0 };
  });
  if (trend.length !== 12 + AHEAD || proj.map((x) => x.month).join() !== fut.join()) throw new Error(`추이 막대 수 ${s}.${t}`); checks++;
  const st = { up: 0, down: 0, same: 0, first: 0, apiUp: 0, apiUpMatch: 0 };
  const rows = m.rows.map((r) => {
    const meta = PMETA.get(r.product_code) || {};
    const cur = meta.currency_code || (/^[A-Z]+$/.test(r.product_code) ? "USD" : "KRW");
    const held = r.cells.at(-1).held !== false;
    let prevDps = null, prevAmt = null;
    // 증감 방향 = 직전 지급 대비 주당 배당(dps). 배당률(매입가 대비 연환산)은 dps 에 비례하므로 같은 방향이다.
    // 직전 지급이 기간(12개월) 안에 없으면 null(첫 지급 — 비교 없음). 전년 같은 회차 비교는 24개월 matrix 가 필요(API 요청).
    const cells = r.cells.map((c) => {
      let dir = null, adir = null;
      if (c.amt) {
        if (prevDps != null && c.dps != null) dir = c.dps > prevDps * 1.0005 ? 1 : c.dps < prevDps * 0.9995 ? -1 : 0;
        if (prevAmt != null) adir = c.amt > prevAmt ? 1 : c.amt < prevAmt ? -1 : 0;
        st[dir === 1 ? "up" : dir === -1 ? "down" : dir === 0 ? "same" : "first"]++;
        if (c.up) { st.apiUp++; if (dir === 1) st.apiUpMatch++; }
        if (c.dps != null) prevDps = c.dps; prevAmt = c.amt;
      }
      return [c.amt || 0, c.rate ?? null, dir, c.held === false ? 0 : 1, c.dps ?? null, adir];
    });
    return { c: r.product_code, n: r.product_name, cur, ppy: r.pays_per_year, trp: r.total_rate_pct, held, tot: r.total_krw, cells };
  });
  dirStat[`${s}.${t}`] = st;
  const vals = rows.flatMap((r) => r.cells.map((c) => c[0])).filter(Boolean).sort((a, b) => a - b);
  const qt = (p) => vals[Math.min(vals.length - 1, Math.floor(p * (vals.length - 1)))];
  const q = [qt(0.25), qt(0.5), qt(0.75)];
  if (!(q[0] <= q[1] && q[1] <= q[2])) throw new Error("분위 경계"); checks++;
  V[`${s}.${t}`] = { months, trend, rows, q, max: vals.at(-1) || 1, n: vals.length };
}

const src = readFileSync(join(HERE, "v4.src.html"), "utf8"), js = readFileSync(join(HERE, "v4.js"), "utf8");
if (/#[0-9a-fA-F]{3,6}\b|rgba?\(\s*\d/.test(src.replace(/\/\*__TOKENS__\*\//, "").replace(/box-shadow:0 4px 16px rgba\(0,0,0,\.18\)/, ""))) throw new Error("시안 CSS hex · rgba 하드코딩"); checks++;
const html = src.replace("/*__TOKENS__*/", () => tokensCss).replace("/*__STEPS__*/", () => css)
  .replace("/*__DATA__*/null", () => JSON.stringify({ asOf, V, PAL: Object.fromEntries(Object.entries(PALETTES).map(([k, p]) => [k, p.name])) })).replace("/*__JS__*/", () => js);
writeFileSync(join(HERE, "dividend-v4.html"), html);
console.log(report.join("\n"));
console.log("증감(직전 지급 대비 주당 배당) 칸 수:", JSON.stringify(dirStat["all.pre"]));
if (known.length) console.log("기록:", known.join(" / "));
console.log(`checks ${checks} ok → dividend-v4.html ${(html.length / 1024).toFixed(0)}KB`);
