// 배당 시안 빌드 — 셸은 홈 원본, 토큰은 src/styles/tokens.css, hover 시간 · 위치는 src/cl/tip.js 사본, 조립 · 공용은 tools/kit(kit.mjs · core · s2).
// 본문 dividend/div.tpl.html + /dividends · /dividends/matrix 픽스처(묶음 4 × 세전/세후, 내역 12개월/올해) → docs/redesign/assets/dividend.html
// 실행(어느 폴더에서든): node docs/redesign/tools/build-dividend.mjs
import { build, fx, outScopes } from "./kit/kit.mjs";

const SC = ["all", "ISA", "BROKERAGE", "PENSION_SAVINGS"]; // 퇴직연금은 eligible=false 라 헤더에서 빠진다(02 §2.5)
const TAX = ["pre", "post"];
const health = fx("/data-health");
const pick = (d) => ({
  cards: d.cards, ttmFrom: d.ttm_from,
  monthly: d.monthly.map((m) => ({ m: m.month, k: m.kind, t: m.total_krw || 0, by: m.by_scope || {}, pby: m.pending_by_scope || null, pend: m.pending_krw || 0 })),
  upcoming: d.upcoming.map((u) => ({ d: u.pay_date, c: u.product_code, n: u.product_name, a: u.amount_krw, s: u.status, sc: u.scopes || [] })),
  upTotal: d.upcoming_total_count,
  products: d.products.map((p) => ({ c: p.product_code, n: p.product_name, cur: p.currency_code, ppy: p.pays_per_year, dps: p.ttm_dps, q: p.quantity, exp: p.expected_annual_krw, ev: p.ev_krw, cost: p.cost_krw, last: p.last_pay_date, hist: p.has_history, ref: p.expected_is_reference, ym: p.yield_on_market_pct, yc: p.yield_on_cost_pct })),
  funds: (d.funds_excluded || []).map((f) => f.product_name),
});
const pickM = (m) => ({ months: m.months, rows: m.rows.map((r) => ({ c: r.product_code, n: r.product_name, trp: r.total_rate_pct ?? null, cells: r.cells.map((c) => [c.amt, c.rate, c.up ? 1 : 0, c.held === false ? 0 : 1, c.dps]) })), totals: m.month_totals.map((t) => t.amount_krw), grand: m.grand_total_krw });
const D = {}, MX = {};
for (const s of SC) for (const t of TAX) {
  D[`${s}.${t}`] = pick(fx(`/dividends?scope_code=${s}&tax=${t}`));
  for (const p of ["ttm", "ytd"]) MX[`${s}.${t}.${p}`] = pickM(fx(`/dividends/matrix?base=cost&period=${p}&scope_code=${s}&tax=${t}`));
}
// 자기 검사: ① 받은 배당 · 12개월 월 합(지난달까지 + 이번 달) · 내역 합계 일치 ② 내역 월 합과 행 칸 합 일치 ③ 월 응답 24개(12 + 12, 시안은 받음 12 + 예상 3만 그린다) ④ 전체 막대 = 묶음 쌓기 합(받음 · 예상 모두)
const eq = (a, b, t = 1) => Math.abs(a - b) <= t;
for (const s of SC) for (const t of TAX) {
  const d = D[`${s}.${t}`], m = MX[`${s}.${t}.ttm`];
  const recv = d.monthly.filter((x) => x.k !== "projected").reduce((a, x) => a + x.t, 0);
  if (!eq(recv, d.cards.received_ttm_krw)) throw new Error(`받은 배당 ≠ 월 합 ${s}.${t}: ${recv} vs ${d.cards.received_ttm_krw}`);
  if (!eq(m.grand, d.cards.received_ttm_krw)) throw new Error(`내역 합계 ≠ 받은 배당 ${s}.${t}`);
  m.months.forEach((mo, k) => { const v = m.rows.reduce((a, r) => a + (r.cells[k][0] || 0), 0); if (!eq(v, m.totals[k])) throw new Error(`내역 월 합 불일치 ${s}.${t} ${mo}`); });
  if (d.monthly.length !== 24) throw new Error(`월 막대 ${d.monthly.length} ≠ 24`);
  if (s === "all") d.monthly.forEach((x) => { const by = Object.values(x.by).reduce((a, v) => a + v, 0); if (!eq(by, x.t, 2)) throw new Error(`묶음 쌓기 합 ≠ 월 합 ${x.m}`); });
}
const DATA = { asOf: health.as_of, loadedAt: health.loaded_at, outScopes: outScopes(), D, MX, divSrc: health.sources?.dividend || null };
const r = build({ out: "dividend.html", layer: "s2", hsub: true, stateOk: "SHELL_OK", tpl: "dividend/div.tpl.html", crumb: "포트폴리오", title: "배당", nav: "div",
  hr: '<div class="pills" role="group" aria-label="묶음" id="scopeP"></div><div class="pills" role="group" aria-label="세금 기준" id="taxP"></div>',
  data: DATA,
});
const a = D["all.pre"];
console.log("dividend.html ok", { recv: a.cards.received_ttm_krw, exp: a.cards.expected_annual_krw, products: a.products.length, mxRows: MX["all.pre.ttm"].rows.length, kb: r.kb });
