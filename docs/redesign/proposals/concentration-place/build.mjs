// 쏠림 점검 위치 · 내용 보강 비교 시안 빌드 — place.src.html + 토큰(src/styles/tokens.css 원문) + 픽스처 파생값 → concentration-place.html
// 사용: node docs/redesign/proposals/concentration-place/build.mjs   (어느 폴더에서든). src · 픽스처는 읽기만 한다. 결과 HTML 손수정 금지.
//   데이터  public-sample/fixtures: /risk/xray · /positions?view=product · /overview/accounts · /allocation/{묶음} · 위탁 리밸런싱 계획(매도 포함, 0원)
//   자기 검사  파생값이 /risk/xray 규칙 값과 맞는지(상위 5 · 최대 종목 · 실질 종목 수 · HHI · 최대 계좌 · 외화) — 어긋나면 멈춘다
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "../../../..");
const tokens = readFileSync(join(ROOT, "src/styles/tokens.css"), "utf8");
const fxDir = join(ROOT, "public-sample/fixtures");
const ix = JSON.parse(readFileSync(join(fxDir, "index.json"), "utf8"));
const fx = (k) => { if (!ix[k]) throw new Error(`fixture 없음: ${k}`); return JSON.parse(readFileSync(join(fxDir, ix[k].f), "utf8")); };
const near = (a, b, tol, what) => { if (Math.abs(a - b) > tol) throw new Error(`자기 검사 실패 ${what}: ${a} ≠ ${b}`); };
const short = (s) => String(s || "").replace(/\(샘플\)$/, "");

const xray = fx("/risk/xray");
const pos = fx("/positions?view=product").positions;
const acc = fx("/overview/accounts");
const T = pos.reduce((s, p) => s + p.eval_krw, 0);
const rule = (id) => xray.rules.find((r) => r.id === id);

// 종목 비중(전체 자산) — 내림차순, 누적
const items = pos.map((p) => ({ c: p.product_code, n: short(p.product_name), w: (p.eval_krw / T) * 100, cur: p.currency_code, t: p.asset_type }))
  .sort((a, b) => b.w - a.w);
let cum = 0;
items.forEach((x) => { cum += x.w; x.cum = cum; });
const hhi = items.reduce((s, x) => s + x.w * x.w, 0); // % 제곱 합 = 0–10000
near(items.slice(0, 5).reduce((s, x) => s + x.w, 0), rule("TOP5_CONCENTRATION").value, 0.05, "상위 5종목");
near(items[0].w, rule("SINGLE_POSITION").value, 0.05, "최대 종목");
near(hhi, xray.hhi_product, 0.5, "HHI 종목");
near(1e4 / hhi, rule("EFFECTIVE_N").value, 0.05, "실질 종목 수");

// 분포 — 종목 기준(자산 유형 · 표시 통화) / 계좌 기준(계좌 · 금융사 · 묶음 · 유동성)
const group = (rows, key, val, lab = (k) => k) => {
  const m = new Map();
  rows.forEach((r) => m.set(key(r), (m.get(key(r)) || 0) + val(r)));
  const tot = [...m.values()].reduce((a, b) => a + b, 0);
  return [...m].map(([k, v]) => ({ k: lab(k), w: (v / tot) * 100 })).sort((a, b) => b.w - a.w);
};
const AT = { STOCK: "주식 · ETF", FUND: "펀드", CASH: "현금성", CRYPTO: "가상자산", GOLD: "금" };
const LQ = { HIGH: "수시", RESTRICTED: "제한", LOCKED: "잠김" };
const SCN = Object.fromEntries(fx("/allocation/scopes").map((s) => [s.scope_code, s.scope_name]));
const av = (a) => +a.total_evaluation_krw;
const dist = [
  { id: "type", k: "자산 유형", src: "종목 asset_type", rows: group(pos, (p) => p.asset_type, (p) => p.eval_krw, (k) => AT[k] || k) },
  { id: "cur", k: "표시 통화", src: "종목 currency_code", rows: group(pos, (p) => p.currency_code, (p) => p.eval_krw) },
  { id: "acct", k: "계좌", src: "/overview/accounts", rows: group(acc, (a) => a.account_name, av) },
  { id: "inst", k: "금융사", src: "계좌 financial_institution", rows: group(acc, (a) => a.financial_institution, av) },
  { id: "scope", k: "묶음", src: "계좌 scope_code", rows: group(acc, (a) => a.scope_code, av, (k) => SCN[k] || k) },
  { id: "liq", k: "꺼내 쓰기", src: "계좌 liquidity", rows: group(acc, (a) => a.liquidity, av, (k) => LQ[k] || k) },
];
const acctHhi = dist[2].rows.reduce((s, r) => s + r.w * r.w, 0);
near(acctHhi, xray.hhi_account, 1, "HHI 계좌");
near(dist[2].rows[0].w, rule("SINGLE_ACCOUNT").value, 0.05, "최대 계좌");
near(dist[1].rows.find((r) => r.k === "USD").w, rule("FX_EXPOSURE").value, 0.05, "외화 비중");
for (const d of dist) near(d.rows.reduce((s, r) => s + r.w, 0), 100, 0.01, `분포 합 ${d.k}`);

// 같은 지수 묶음 [시안 가정] — 지금 API에 기초지수 필드가 없어 이름으로 묶었다(README §3 API 요청)
const IDX = [["S&P500", /S&P\s?500/i], ["나스닥100", /나스닥100/], ["TDF", /TDF/]];
const idx = IDX.map(([k, re]) => {
  const m = items.filter((x) => re.test(x.n));
  return { k, w: m.reduce((s, x) => s + x.w, 0), m: m.map((x) => [x.n, x.w]) };
}).filter((g) => g.m.length > 1);

// 목표 화면 카드 5장(안 B 모형) — 묶음 이름 · 평가(묶음 + 대기 현금) · 범위 밖 수
const MANAGED = ["ISA", "BROKERAGE", "PENSION_SAVINGS", "RETIREMENT", "CRYPTO"];
const goal = MANAGED.map((s) => {
  const a = fx(`/allocation/${s}`);
  return { s, n: a.scope_name, v: a.total_krw + (a.cash_krw || 0), out: a.categories.filter((c) => c.in_band === false).length,
    cats: a.categories.map((c) => ({ n: c.category_name, cur: c.current_ratio_pct, tg: c.target_ratio_pct, bd: c.band_pp, ok: c.in_band })) };
});

// 리밸런싱 위탁(매도 포함, 추가 0) — 실행 뒤 쏠림 변화(안 A · C): 계획 종목 금액을 보유에 더해 다시 계산
const plan = fx("/allocation/BROKERAGE/plan?allow_sell=true&amount_krw=0&mode=REBALANCE");
const after = new Map(pos.map((p) => [p.product_code, p.eval_krw]));
plan.categories.forEach((c) => (c.products || []).forEach((p) => after.set(p.product_code, (after.get(p.product_code) || 0) + p.amount_krw)));
const curOf = Object.fromEntries(pos.map((p) => [p.product_code, p.currency_code]));
const T2 = [...after.values()].reduce((a, b) => a + b, 0);
near(T2, T, 1, "리밸런싱 뒤 총액(묶음 안 매매)");
const w2 = [...after].map(([c, v]) => ({ c, w: (v / T2) * 100 })).sort((a, b) => b.w - a.w);
const afterRules = {
  FX_EXPOSURE: w2.filter((x) => curOf[x.c] === "USD").reduce((s, x) => s + x.w, 0),
  TOP5_CONCENTRATION: w2.slice(0, 5).reduce((s, x) => s + x.w, 0),
  SINGLE_POSITION: w2[0].w,
  EFFECTIVE_N: 1e4 / w2.reduce((s, x) => s + x.w * x.w, 0),
};
const rebal = { scope: "위탁", cats: plan.categories.map((c) => ({ n: c.category_name, cur: c.current_ratio_pct, tg: c.target_ratio_pct, t: c.trade_krw })), after: afterRules };

const D = {
  asOf: xray.as_of, total: xray.total_krw, count: xray.position_count, hhi: xray.hhi_product, hhiAcct: xray.hhi_account,
  rules: xray.rules.map((r) => ({ id: r.id, v: r.value, unit: r.unit || "", warn: r.threshold.warn, caution: r.threshold.caution, vd: r.verdict, detail: short(r.detail) })),
  top: items.slice(0, 10).map((x) => ({ n: x.n, w: +x.w.toFixed(2), cum: +x.cum.toFixed(2), cur: x.cur })),
  dist, idx, goal, rebal, nAcct: acc.length,
};

const src = readFileSync(join(HERE, "place.src.html"), "utf8");
for (const k of ["/*@@TOKENS@@*/", "/*@@DATA@@*/null"]) if (!src.includes(k)) throw new Error("자리표시 없음 " + k);
const out = src.replace("/*@@TOKENS@@*/", () => tokens).replace("/*@@DATA@@*/null", () => JSON.stringify(D));
if (/@@[A-Z]+@@/.test(out)) throw new Error("자리표시 남음");
const ext = out.match(/(src|href)=["']https?:|@import|url\(["']?https?:/g);
if (ext) throw new Error("외부 의존: " + ext.join(", "));
const own = src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
const hex = own.match(/#[0-9a-fA-F]{3,8}\b(?![\w-])|rgba?\(/g);
if (hex) throw new Error("시안 CSS · JS 색 하드코딩: " + hex.join(" "));
writeFileSync(join(HERE, "concentration-place.html"), out);
const f = (v) => v.toFixed(1);
console.log(`concentration-place.html ${(out.length / 1024).toFixed(1)} KB · 기준일 ${D.asOf} · 자기 검사 9 통과`
  + ` · 금융사 최대 ${dist[3].rows[0].k} ${f(dist[3].rows[0].w)}% · 리밸런싱 뒤 외화 ${f(rule("FX_EXPOSURE").value)}→${f(afterRules.FX_EXPOSURE)}%`
  + ` · 같은 지수 ${idx.map((g) => `${g.k} ${f(g.w)}%`).join(" · ")}`);
