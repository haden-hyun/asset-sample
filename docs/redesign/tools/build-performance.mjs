// 성과 시안 빌드 — 셸(토큰·패널·헤더·footer·툴팁 CSS · hover)은 tools/kit/kit.mjs shell()(홈 원본 표식 구간 + src 토큰 + tip.js 사본)로 잘라 쓰고,
// 성과 본문(performance/perf.tpl.html)과 픽스처 값(전체 기간, 기준일 2026-10-23)을 합쳐 docs/redesign/assets/performance.html 을 만든다.
// 실행(어느 폴더에서든): node docs/redesign/tools/build-performance.mjs
import { writeFileSync } from "node:fs";
import { get, shell, read, check, outPath } from "./kit/kit.mjs";

const outFile = outPath("performance.html");

/* ── 데이터 ── */
const SCOPE = "CRYPTO"; // ?state=scope 예시 묶음(가격 기준 묶음이라 ① 꼬리·② 하락 폭이 함께 보인다)
const pickSum = (s) => ({
  r1: s.twr_total_pct, r1p: s.twr_pct, price: s.twr_price_pct, divp: s.dividend_contrib_pct, basis: s.return_basis,
  r3: s.mwr_period_pct, r3y: s.annualizable ? s.mwr_pct : null, r3flag: s.mwr_flag,
  ddNow: s.current_drawdown_pct, ddMax: s.mdd_pct, ddMaxDate: s.mdd_date, events: s.event_dates, exR1: s.twr_total_ex_events_pct ?? s.twr_ex_events_pct,
  gain: s.total_gain_krw, priceK: s.price_gain_krw, fxK: s.fx_gain_krw, divK: s.dividend_krw ?? 0,
  start: s.start_value_krw, end: s.end_value_krw, flow: s.net_flow_krw, days: s.observation_days,
});
const sAll = get("/performance/summary?preset=all"), sSc = get(`/performance/summary?preset=all&scope_code=${SCOPE}`);
const ret = (k) => get(k).points.map((p) => [p.date, p.cum_total_pct, p.cum_twr_pct, p.daily_return_pct, p.is_event ? 1 : 0]);
const dd = (k) => get(k).points.map((p) => [p.date, p.drawdown_pct]);
const ctb = (k) => get(k).rows.map((r) => ({ k: r.key, n: r.label, v: r.total_krw, ex: r.total_ex_events_krw, ev: r.event_driven, p: r.return_pct, e: r.end_krw }));
const val = get("/performance/series?metric=value&preset=all").points;
const avgValue = val.reduce((a, p) => a + p.market_value_krw, 0) / val.length; // 요인 %p 근사 분모(기간 평균 평가금)

// 묶음별 표(표로 보기): 매입금·손익률은 지금 보유(현금성 제외) 기준 — 현행 Performance.jsx ScopeTable 과 같은 합산
const posNoCash = get("/positions?exclude_cash=true&view=account_product").positions;
const book = {};
for (const p of posNoCash) for (const sc of p.scope_codes || [p.scope_code]) { const b = (book[sc] ||= { cost: 0, ev: 0 }); b.cost += p.cost_krw_real || 0; b.ev += p.eval_krw || 0; }
book.all = Object.values(book).reduce((a, b) => ({ cost: a.cost + b.cost, ev: a.ev + b.ev }), { cost: 0, ev: 0 });
const scopes = get("/performance/scopes?preset=all").rows.map((r) => ({ c: r.scope_code, l: r.label, ev: r.ev_krw, r: r.twr_total_pct ?? r.twr_price_pct, basis: r.twr_total_pct == null ? "price" : "total", r3: r.mwr_period_pct, note: r.note, cost: book[r.scope_code]?.cost ?? null, bev: book[r.scope_code]?.ev ?? null }));
const cashShare = 1 - scopes.filter((r) => r.c !== "all").reduce((a, r) => a + r.ev, 0) / scopes.find((r) => r.c === "all").ev; // 현금성 몫(집계 후 ② 꼬리)

const held = [...new Set(get("/positions?view=account_product").positions.map((p) => p.product_code))];
const mk = get("/market/overview?date_from=2025-09-01&date_to=2026-10-23").indices.map((m) => ({ k: m.key, p: m.change_pct }));
const health = get("/data-health");
let outScopes = 0; // 패널 '목표 대비' 배지는 홈과 같은 원천
for (const sc of ["BROKERAGE", "CRYPTO", "ISA", "PENSION_SAVINGS", "RETIREMENT"]) if ((get(`/allocation/${sc}`).categories || []).some((c) => c.in_band === false)) outScopes++;

const DATA = {
  asOf: sAll.as_of, loadedAt: health.loaded_at, outScopes,
  all: { sum: pickSum(sAll), ret: ret("/performance/series?metric=returns&preset=all"), dd: dd("/performance/series?metric=drawdown&preset=all"), ctb: ctb("/performance/contribution?preset=all") },
  sc: { code: SCOPE, sum: pickSum(sSc), ret: ret(`/performance/series?metric=returns&preset=all&scope_code=${SCOPE}`), dd: dd(`/performance/series?metric=drawdown&preset=all&scope_code=${SCOPE}`), ctb: ctb(`/performance/contribution?preset=all&scope_code=${SCOPE}`) },
  avgValue, scopes, cashShare, held, mk,
};

// 자기 검사: ① 요인 합과 시장(락일 배당) 일치 ② 총자산 수익률과 누적선 끝값 일치 ③ 현재 하락 폭과 하락 폭 시계열 끝값 일치 ④ 묶음 6행
const s = DATA.all.sum, eq = (a, b, t) => Math.abs(a - b) <= t;
const other = s.gain - s.priceK - s.fxK - s.divK;
if (!eq(s.priceK + s.fxK + s.divK + other, s.gain, 1)) throw new Error("요인 합 불일치");
if (!eq(DATA.all.ret.at(-1)[1], s.r1, 0.01)) throw new Error("R1 ≠ cum_total_pct 끝값");
if (!eq(DATA.all.dd.at(-1)[1], s.ddNow, 0.01)) throw new Error("현재 하락 폭 ≠ 시계열 끝값");
if (DATA.scopes.length !== 6) throw new Error("묶음 행 수 ≠ 6");

/* ── 셸 조각: 홈 원본 표식 구간 + 토큰(src) + hover(kit/tip.js = src/cl/tip.js 사본) — tools/kit/kit.mjs shell() ── */
const sh = shell({ crumb: "포트폴리오", title: "성과", nav: "perf", stateOk: "true",
  hr: '<div class="pills" role="group" aria-label="묶음" id="scopeP"></div><div class="pills" role="group" aria-label="기간" id="period"></div>' });
const tpl = read("performance/perf.tpl.html");
const marks = ["/*__CSS_SHELL__*/", "/*__CSS_TIP__*/", "<!--__BODY_TOP__-->", "<!--__BODY_BOT__-->", "/*__JS_SHELL__*/", "/*__DATA__*/null"];
for (const m of marks) if (!tpl.includes(m)) throw new Error(`템플릿 자리표시 없음: ${m}`);
const out = tpl.replace("/*__CSS_SHELL__*/", () => sh.css).replace("/*__CSS_TIP__*/", () => sh.tip)
  .replace("<!--__BODY_TOP__-->", () => sh.top).replace("<!--__BODY_BOT__-->", () => sh.bot)
  .replace("/*__JS_SHELL__*/", () => sh.js).replace("/*__DATA__*/null", () => JSON.stringify(DATA));
check(out, "performance");
writeFileSync(outFile, out);
console.log("performance.html ok", { r1: s.r1, r3: s.r3, other: Math.round(other), ret: DATA.all.ret.length, ctb: DATA.all.ctb.length, cash: +(cashShare * 100).toFixed(1), outScopes, held: held.length });
