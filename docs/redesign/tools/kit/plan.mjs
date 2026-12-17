// 계획 4화면 시안 데이터 · 자기 검사 · 조립 — 목표 보기 · 목표 편집 · 납입 · 리밸런싱(13 · 13 §E · 15 · 16). build-allocation*.mjs 가 부른다.
// 조립은 kit.mjs build(layer "plan"): 셸 = 홈 원본 표식 구간, 토큰 = src/styles/tokens.css, hover = kit/tip.js(src/cl/tip.js 사본), 공용 = kit/core.* + kit/plan.*
import { get, fxKeys, build } from "./kit.mjs";
const ix = Object.fromEntries(fxKeys().map((k) => [k, 1]));

/* ── 데이터(기준일 2026-10-23) ── */
export const ORDER = ["ISA", "BROKERAGE", "PENSION_SAVINGS", "RETIREMENT", "CRYPTO"]; // 관리 묶음 5 = SCOPES 6 순서에서 전체를 뺀 것(02 §2.5)
const NAME = { ISA: "ISA", BROKERAGE: "위탁", PENSION_SAVINGS: "연금저축", RETIREMENT: "퇴직연금", CRYPTO: "가상자산", LIQUIDITY: "유동성", PURPOSE_SAVINGS: "목적자금" };
const r2 = (v) => Math.round(v * 100) / 100;

export function loadData() {
  const list = get("/allocation/scopes").map((s) => s.scope_code);
  const sc = {}, free = [];
  for (const c of list) {
    const a = get(`/allocation/${c}`);
    if (a.mode === "categories" && a.categories?.length) {
      sc[c] = {
        n: NAME[c], total: a.total_krw, cash: a.cash_krw || 0, unm: a.unmapped_krw || 0, rule: a.band_rule,
        cats: a.categories.map((x) => ({ id: x.category_id, n: x.category_name, tgt: x.target_ratio_pct, cur: x.current_ratio_pct, amt: x.current_amount_krw, band: x.band_pp, in: x.in_band !== false })),
      };
    } else free.push({ c, n: NAME[c], total: a.total_krw });
  }
  for (const c of ORDER) if (!sc[c]) throw new Error(`관리 묶음 없음: ${c}`);
  // 계산 응답(픽스처에 있는 조합만): 납입 50만 · 100만 · 200만 · 300만 · 500만, 리밸런싱 매도 포함/매수만 × 추가 납입 0 · 100만
  const plans = {};
  const pick = (p) => ({
    buy: p.buy_total_krw || 0, sell: p.sell_total_krw || 0, ext: p.external_cash_needed_krw || 0, trig: !!p.triggered, breach: p.breach_count || 0, total: p.total_krw,
    cats: p.categories.map((x) => ({ id: x.category_id, a: r2(x.amount_krw || 0), cur: x.current_ratio_pct,
      prods: (x.products || []).map((q) => [q.product_name, q.side, r2(q.amount_krw), q.quantity, q.unit_price, q.fractional_allowed ? 1 : 0, q.held_quantity, q.capped_by_holding ? 1 : 0, r2(q.leftover_krw || 0)]) })),
  });
  for (const c of ORDER) {
    plans[c] = {};
    for (const k of Object.keys(ix).filter((k) => k.startsWith(`/allocation/${c}/plan?`))) {
      const q = new URLSearchParams(k.split("?")[1]), m = q.get("mode"), amt = +q.get("amount_krw"), sell = q.get("allow_sell") === "true";
      if (m === "CONTRIBUTE" && sell) continue;
      plans[c][m === "CONTRIBUTE" ? `C${amt}` : `R${sell ? 1 : 0}_${amt}`] = pick(get(k));
    }
  }
  const hist = {};
  for (const c of ORDER) hist[c] = get(`/allocation/${c}/history`).rows.map((r) => ({ d: r.insert_datetime || r.run_date, mode: r.mode, inp: +r.input_amount || 0, buy: r.buy_total_krw || 0, sell: r.sell_total_krw || 0, breach: r.breach_count || 0 }));
  const g = get("/goals"), mo = get("/goals/monthly");
  const pen = g.goals.find((x) => x.key === "PENSION_IRP_TOTAL"); // 납입 차트 = 연금저축+IRP 합산(현행 contribGoal 과 같다)
  const goals = {
    year: g.year, asOf: g.as_of, pace: g.pace_pct,
    list: g.goals.map((x) => ({ k: x.key, l: x.label, t: x.target_krw, a: x.actual_krw, pct: x.progress_pct, rem: x.remaining_krw, on: x.on_track, note: x.note })),
    tax: { rate: g.tax.rate_pct, save: g.tax.estimated_saving_krw, paid: g.tax.pension_paid_krw },
    chart: { key: pen.key, l: pen.label, t: pen.target_krw, a: pen.actual_krw, rows: mo.rows.map((r) => [r.month, r.pension_krw]) },
  };
  const health = get("/data-health");
  const outScopes = ORDER.filter((c) => sc[c].cats.some((x) => !x.in)).length;
  return { asOf: health.as_of, loadedAt: health.loaded_at, outScopes, order: ORDER, sc, free, plans, hist, goals };
}

/* ── 자기 검사 ── */
export function check(D) {
  const eq = (a, b, t) => Math.abs(a - b) <= t;
  // ① 납입 계산 = (총액 + 넣을 금액) × 목표 − 현재 금액의 모자란 몫(현행 서버 규칙). 모든 카테고리가 목표 아래일 때만 정확히 맞는다
  for (const c of ORDER) for (const [k, p] of Object.entries(D.plans[c])) {
    const sum = p.cats.reduce((a, x) => a + x.a, 0);
    if (!eq(sum, p.buy + p.sell, 2)) throw new Error(`계산 합 불일치 ${c} ${k}`);
    if (k.startsWith("C") && !eq(p.buy, +k.slice(1), 2)) throw new Error(`납입 매수 합 ≠ 넣을 금액 ${c} ${k}`);
  }
  const isa = D.plans.ISA.C1000000, s = D.sc.ISA, T2 = s.total + 1e6;
  s.cats.forEach((x, i) => { if (!eq(isa.cats[i].a, (x.tgt / 100) * T2 - x.amt, 1)) throw new Error(`납입 규칙 불일치 ISA ${x.n}`); });
  // ② 범위 밖 묶음 수 = 패널 배지(홈과 같은 원천)
  if (D.outScopes !== 2) throw new Error(`범위 밖 묶음 ${D.outScopes} ≠ 2`);
  // ③ 납입 차트 누적 = 목표 실적
  const cum = D.goals.chart.rows.filter((r) => r[0] <= D.asOf.slice(0, 7)).reduce((a, r) => a + r[1], 0);
  if (!eq(cum, D.goals.chart.a, 1)) throw new Error("납입 누적 ≠ 목표 실적");
  // ④ 목표 비중 합 100
  for (const c of ORDER) if (!eq(D.sc[c].cats.reduce((a, x) => a + x.tgt, 0), 100, 0.01)) throw new Error(`목표 합 ≠ 100 ${c}`);
}

/**
 * o = { tpl(tools 기준 경로), out(assets 파일 이름), title(h1 = 패널 이름), nav(패널 항목 키 → 현재 화면), scopePills(헤더 묶음 칸 유무) }
 */
export function buildPlan(o) {
  const D = loadData();
  check(D);
  const r = build({ tpl: o.tpl, out: o.out, layer: "plan", data: D, crumb: "계획", title: o.title, nav: o.nav,
    hr: o.scopePills ? '<div class="pills" role="group" aria-label="묶음" id="scopeP"></div>' : "" }); // 목표 보기 · 편집은 빈 슬롯 = 전환 버튼(goalHead)
  console.log(`${o.out} ok`, { scopes: ORDER.length, outScopes: D.outScopes, plans: Object.values(D.plans).reduce((a, p) => a + Object.keys(p).length, 0), hist: Object.values(D.hist).reduce((a, h) => a + h.length, 0), kb: r.kb });
}
