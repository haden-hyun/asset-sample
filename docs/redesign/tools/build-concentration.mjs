// 쏠림 시안 빌드 — 셸은 홈 원본, 토큰은 src/styles/tokens.css, hover 시간 · 위치는 src/cl/tip.js 사본, 조립 · 공용은 tools/kit(kit.mjs · core · s2).
// 본문 concentration/conc.tpl.html + /risk/xray · /positions?view=product · /overview/accounts 픽스처 → docs/redesign/assets/concentration.html
// 실행(어느 폴더에서든): node docs/redesign/tools/build-concentration.mjs
import { build, fx, outScopes } from "./kit/kit.mjs";

const x = fx("/risk/xray");
const health = fx("/data-health");
const rules = x.rules.map((r) => ({ id: r.id, label: r.label, v: r.value, unit: r.unit || "", warn: r.threshold?.warn ?? null, caution: r.threshold?.caution ?? null, verdict: r.verdict, detail: r.detail }));
// 자기 검사: ① 규칙 6행 ② 판정 개수 = counts ③ 판정이 기준과 맞다(≥ 규칙은 값 ≥ 주의면 주의 이상, ≤ 규칙(EFFECTIVE_N)은 값 ≤ 주의면 주의 이상)
if (rules.length !== 6) throw new Error("규칙 수 ≠ 6");
for (const k of ["warn", "caution", "pass"]) if (rules.filter((r) => r.verdict === k).length !== (x.counts[k] || 0)) throw new Error(`판정 개수 불일치 ${k}`);
for (const r of rules) {
  const le = r.id === "EFFECTIVE_N";
  const lvl = le ? (r.v <= r.warn ? "warn" : r.v <= r.caution ? "caution" : "pass") : r.v >= r.warn ? "warn" : r.v >= r.caution ? "caution" : "pass";
  if (lvl !== r.verdict) throw new Error(`판정 불일치 ${r.id}: ${lvl} ≠ ${r.verdict}`);
}
// 보강(12 §3.2–§3.4): 지수 칸 · 상위 10종목 · 분포 6줄 — 앱과 같은 식(Concentration.jsx), 값은 화면이 계산하는 파생
const short = (s) => String(s || "").replace(/\(샘플\)$/, "");
const pos = fx("/positions?view=product").positions, acc = fx("/overview/accounts");
const T = pos.reduce((a, p) => a + p.eval_krw, 0);
let cum = 0;
const items = pos.map((p) => ({ c: p.product_code, n: short(p.product_name), w: (p.eval_krw / T) * 100, cur: p.currency_code })).sort((a, b) => b.w - a.w).map((q) => ({ ...q, cum: (cum += q.w) }));
const share = (rows, key, val) => { const m = new Map(); rows.forEach((r) => m.set(key(r), (m.get(key(r)) || 0) + val(r))); const t = [...m.values()].reduce((a, b) => a + b, 0); return [...m].map(([k, v]) => ({ k, w: +((v / t) * 100).toFixed(3) })).sort((a, b) => b.w - a.w); };
const AT = { STOCK: "주식 · ETF", FUND: "펀드", CASH: "현금성", CRYPTO: "가상자산", GOLD: "금" }, LQ = { HIGH: "유동", RESTRICTED: "준유동", LOCKED: "장기" };
const SCN = { ISA: "ISA", BROKERAGE: "위탁", PENSION_SAVINGS: "연금저축", RETIREMENT: "퇴직연금", CRYPTO: "가상자산", LIQUIDITY: "유동성", PURPOSE_SAVINGS: "목적자금" };
const av = (a) => +a.total_evaluation_krw || 0;
const dist = [
  ["자산 유형", share(pos, (p) => AT[p.asset_type] || p.asset_type, (p) => p.eval_krw)],
  ["표시 통화", share(pos, (p) => p.currency_code, (p) => p.eval_krw)],
  ["계좌", share(acc, (a) => short(a.account_name), av)],
  ["금융사", share(acc, (a) => a.financial_institution || "확인 불가", av)],
  ["묶음", share(acc, (a) => SCN[a.scope_code] || "미지정", av)],
  ["유동성", share(acc, (a) => LQ[a.liquidity] || "확인 불가", av)],
];
// 자기 검사 ④ 파생값 = 규칙 값(상위 5 · 최대 종목 · HHI 종목 · HHI 계좌 · 최대 계좌 · 외화) ⑤ 분포 합 100
const near = (a, b, t, w) => { if (Math.abs(a - b) > t) throw new Error(`파생값 불일치 ${w}: ${a} ≠ ${b}`); };
const rv = (id) => rules.find((r) => r.id === id).v;
near(items[4].cum, rv("TOP5_CONCENTRATION"), 0.05, "상위 5종목");
near(items[0].w, rv("SINGLE_POSITION"), 0.05, "최대 종목");
near(items.reduce((a, q) => a + q.w * q.w, 0), x.hhi_product, 0.5, "HHI 종목");
near(dist[2][1].reduce((a, r) => a + r.w * r.w, 0), x.hhi_account, 1, "HHI 계좌");
near(dist[2][1][0].w, rv("SINGLE_ACCOUNT"), 0.05, "최대 계좌");
near(dist[1][1].filter((r) => r.k !== "KRW").reduce((a, r) => a + r.w, 0), rv("FX_EXPOSURE"), 0.05, "외화 비중");
dist.forEach(([k, r]) => near(r.reduce((a, q) => a + q.w, 0), 100, 0.01, `분포 합 ${k}`));
const DATA = { asOf: x.as_of, loadedAt: health.loaded_at, outScopes: outScopes(), total: x.total_krw, count: x.position_count, rules,
  hhi: x.hhi_product, hhiAcct: x.hhi_account, nAcct: acc.length, top: items.slice(0, 10).map((q) => ({ c: q.c, n: q.n, w: +q.w.toFixed(3), cum: +q.cum.toFixed(3), cur: q.cur })), dist };
const r = build({ out: "concentration.html", layer: "s2", hsub: true, stateOk: "SHELL_OK", tpl: "concentration/conc.tpl.html", crumb: "포트폴리오", title: "쏠림", nav: "conc", data: DATA });
console.log("concentration.html ok", { rules: rules.length, counts: x.counts, top: DATA.top.length, dist: dist.length, kb: r.kb });
