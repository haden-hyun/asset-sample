// 보유 시안 빌드 — 셸은 홈 원본 표식 구간, 토큰 · hover · 공용은 tools/kit(kit.mjs · core · hold), 본문은 portfolio/portfolio.tpl.html, 픽스처 값(기준일 2026-10-23)을 합쳐
// docs/redesign/assets/portfolio.html 을 만든다. 규격 ../08-portfolio.md
// 실행(어느 폴더에서든): node docs/redesign/tools/build-portfolio.mjs
import { build, get, outScopes, drawerData, SCOPES6 } from "./kit/kit.mjs";

const health = get("/data-health");
const ap = get("/positions?view=account_product");
const accts = get("/overview/accounts");
const typeByName = Object.fromEntries(accts.map((a) => [a.account_name, a.account_type]));
const typeOf = (p) => p.account_type || p.account_types?.[0] || typeByName[p.accounts?.[0]];

// 계좌 × 상품 행: [코드, 이름, 자산유형, 통화, 계좌유형, 평가금, 매입금]
const AP = ap.positions.map((p) => [p.product_code, p.product_name, p.asset_type, p.currency_code, typeOf(p), p.eval_krw, p.cost_krw_real ?? p.cost_krw_nominal ?? p.eval_krw]);
// 묶음별 상품 행(표): [코드, 이름, 자산유형, 통화, 수량, 평단, 현재가, 평가금, 매입금, 배수, 계좌별[[유형, 수량, 평단, 평가금, 매입금]], 추정]
const prodRows = (k) => get(k).positions.map((p) => [p.product_code, p.product_name, p.asset_type, p.currency_code, p.quantity, p.unit_purchase_price, p.unit_market_price, p.eval_krw, p.cost_krw_real, p.multiplier || 1,
  (p.account_detail || []).map((a) => [a.account_type, a.quantity, a.unit_purchase_price, a.eval_krw, a.cost_krw_real]), p.estimated ? 1 : 0]);
const prod = { all: prodRows("/positions?view=product") };
for (const [sc] of SCOPES6.slice(1)) prod[sc] = prodRows(`/positions?scope_code=${sc}&view=product`);
const sp = get("/positions/sparklines?days=92");
const spark = Object.fromEntries(Object.entries(sp.series).map(([c, s]) => [c, s.map((x) => x[1])]));
const codes = prod.all.filter((r) => r[2] !== "CASH").map((r) => r[0]);

const DATA = {
  lqT: Object.fromEntries(accts.map((a) => [a.account_type, a.liquidity]).reverse()), // 유동성 3단은 계좌 liquidity(03 §5-5), 같은 유형이면 첫 계좌 값(앱과 같다)
  asOf: ap.as_of, loadedAt: health.loaded_at, outScopes: outScopes(), total: ap.total_krw,
  ap: AP, prod, spark, sparkFrom: sp.from, avgCost: sp.avg_cost,
  dr: drawerData(codes),
};

// 자기 검사: ① 계좌×상품 합 = total_krw ② 묶음별 상품 합 = 그 묶음 계좌 합(현금성 묶음 제외 5개) ③ 전체 상품 합 = total ④ 스파크 = 비현금 상품 전부 ⑤ 드로어 = 비현금 상품 전부
const eq = (a, b, t = 2) => Math.abs(a - b) <= t;
const sum = (a, i) => a.reduce((s, r) => s + r[i], 0);
if (!eq(sum(AP, 5), DATA.total)) throw new Error("계좌×상품 합 ≠ total_krw");
if (!eq(sum(prod.all, 7), DATA.total)) throw new Error("상품 합 ≠ total_krw");
const SC_TYPES = { BROKERAGE: ["REGULAR"], CRYPTO: ["CRYPTO"], ISA: ["ISA"], PENSION_SAVINGS: ["PENSION_CREDIT", "PENSION_NON_CREDIT"], RETIREMENT: ["IRP", "DC"] };
for (const [sc, ts] of Object.entries(SC_TYPES)) if (!eq(sum(prod[sc], 7), sum(AP.filter((r) => ts.includes(r[4])), 5))) throw new Error(`묶음 합 불일치 ${sc}`);
const miss = codes.filter((c) => !spark[c]);
if (miss.length) throw new Error("스파크 없음: " + miss.join(","));
const noDr = codes.filter((c) => !DATA.dr.items[c] && !DATA.dr.pos[c]);
if (noDr.length) throw new Error("드로어 정보 없음: " + noDr.join(","));

const { kb } = build({
  layer: "hold",
  tpl: "portfolio/portfolio.tpl.html", out: "portfolio.html", data: DATA, crumb: "포트폴리오", title: "보유", nav: "hold",
  hr: '<div class="pills" role="group" aria-label="묶음" id="scopeP"></div>',
});
console.log("portfolio.html ok", { kb, rows: AP.length, products: prod.all.length, held: codes.length, drawer: Object.keys(DATA.dr.items).length, outScopes: DATA.outScopes });
