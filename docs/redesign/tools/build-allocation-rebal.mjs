// 리밸런싱 시안 빌드 → docs/redesign/assets/allocation-rebal.html (규격 16-allocation-rebal.md). 공용 데이터 · 자기 검사는 kit/plan.mjs
// 실행(어느 폴더에서든): node docs/redesign/tools/build-allocation-rebal.mjs
// 더하는 데이터: 결과 끝 '실행 뒤 쏠림' 줄(16 §3.3) — 계획 종목 금액을 전체 보유(/positions?view=product)에 더해 외화 · 상위 5 · 최대 종목을 다시 계산(앱 AllocPlan.jsx AfterConc 와 같은 식)
import { build, fxKeys, get } from "./kit/kit.mjs";
import { ORDER, check, loadData } from "./kit/plan.mjs";

const D = loadData();
check(D);
const pos = get("/positions?view=product").positions, xray = get("/risk/xray");
const cur = Object.fromEntries(pos.map((p) => [p.product_code, p.currency_code]));
const IDS = ["FX_EXPOSURE", "TOP5_CONCENTRATION", "SINGLE_POSITION"];
const concOf = (m) => {
  const T = [...m.values()].reduce((a, b) => a + b, 0);
  const w = [...m].map(([c, v]) => ({ c, w: (v / T) * 100 })).sort((a, b) => b.w - a.w);
  return [w.filter((x) => cur[x.c] && cur[x.c] !== "KRW").reduce((a, x) => a + x.w, 0), w.slice(0, 5).reduce((a, x) => a + x.w, 0), w[0].w].map((v) => +v.toFixed(3));
};
const now = new Map(pos.map((p) => [p.product_code, p.eval_krw]));
const b = concOf(now);
// 자기 검사: 지금 값 = /risk/xray 규칙 값
IDS.forEach((id, i) => { const v = xray.rules.find((r) => r.id === id).value; if (Math.abs(v - b[i]) > 0.05) throw new Error(`실행 뒤 쏠림 기준값 불일치 ${id}: ${b[i]} ≠ ${v}`); });
const after = {};
for (const c of ORDER) {
  after[c] = {};
  for (const k of fxKeys().filter((k) => k.startsWith(`/allocation/${c}/plan?`) && k.includes("mode=REBALANCE"))) {
    const q = new URLSearchParams(k.split("?")[1]), m = new Map(now);
    get(k).categories.forEach((x) => (x.products || []).forEach((p) => { m.set(p.product_code, Math.max(0, (m.get(p.product_code) || 0) + p.amount_krw)); cur[p.product_code] ??= p.currency_code; })); // 새로 사는 종목 통화는 계획 응답 값(앱과 같다)
    after[c][`R${q.get("allow_sell") === "true" ? 1 : 0}_${+q.get("amount_krw")}`] = concOf(m);
  }
}
D.conc = { ids: IDS, b, th: IDS.map((id) => xray.rules.find((r) => r.id === id).threshold), after };
const r = build({ tpl: "allocation-rebal/rebal.tpl.html", out: "allocation-rebal.html", layer: "plan", data: D, crumb: "계획", title: "리밸런싱", nav: "rebal",
  hr: '<div class="pills" role="group" aria-label="묶음" id="scopeP"></div>' });
console.log("allocation-rebal.html ok", { scopes: ORDER.length, outScopes: D.outScopes, fxAfter: `${b[0].toFixed(1)}→${after.BROKERAGE.R1_0[0].toFixed(1)}`, kb: r.kb });
