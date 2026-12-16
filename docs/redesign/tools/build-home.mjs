// 홈 시안 데이터 인라인 — public-sample/fixtures(1개월, 기준일 2026-10-23)에서 홈이 쓰는 값만 뽑아 home.tpl.html 의 /*__DATA__*/null 자리에 넣는다.
// 실행(어느 폴더에서든): node docs/redesign/tools/build-home.mjs  → docs/redesign/assets/home.html
// 원본: tools/home/home.tpl.html(마크업·CSS·그리기) + tools/home/hover.v2.html(hover 조각) + src/styles/tokens.css(토큰, 빌드 때 그대로 인라인)
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "../../..");
const fx = join(root, "public-sample/fixtures");
const outFile = join(here, "../assets/home.html");
const ix = JSON.parse(readFileSync(join(fx, "index.json"), "utf8"));
const get = (k) => {
  if (!ix[k]) throw new Error(`fixture 없음: ${k}`);
  return JSON.parse(readFileSync(join(fx, ix[k].f), "utf8"));
};
const R = "date_from=2026-09-23&date_to=2026-10-23";

const s1 = get(`/performance/summary?${R}`);
const sAll = get("/performance/summary?preset=all");
const mv = get(`/positions/movers?${R}`);
const mk = get(`/market/overview?${R}`);
const val = get("/performance/series?metric=value&preset=all").points;
const ret = get("/performance/series?metric=returns&preset=all").points;
const trd = get(`/positions/trades?${R}`);
const dv = get("/dividends?scope_code=all&tax=pre");
const goals = get("/goals");
const health = get("/data-health");

const [p0, p1] = val.slice(-2);
// 전일 대비(D5) = 평가금 변화 − 순입금(넣은 원금 변화). % 분모는 전일 평가금

// H-04: 배당은 락일 기준 dividend_krw(09 C3). 기타 = 시장 − 가격 − 환 − 배당(락일)로 다시 맞춘다
const market = s1.total_gain_krw;
const other = market - s1.price_gain_krw - s1.fx_gain_krw - s1.dividend_krw;

// 자산 추이: 주 단위(금요일 또는 마지막 날)
const weekly = val.filter((p, i) => new Date(p.date).getDay() === 5 || i === val.length - 1 || i === 0)
  .map((p) => [p.date, Math.round(p.market_value_krw), Math.round(p.invested_krw)]);

// 비교선 '내 투자': R2 미집계 → 총자산 누적 수익률(cum_total_pct)을 기간 시작 0%로 재기준한 뒤 R2 예시 끝값에 맞춰 늘림(예시)
const R2_EX = 0.23;
const win = ret.filter((p) => p.date >= "2026-09-23");
const base = 1 + win[0].cum_total_pct / 100;
const reb = win.map((p) => [p.date, ((1 + p.cum_total_pct / 100) / base - 1) * 100]);
const k = R2_EX / reb.at(-1)[1];
const mine = reb.map(([d, v]) => [d, +(v * k).toFixed(3)]);

// 점검 띠 항목: 범위 밖 범주(◆) + 남은 납입 목표 첫 1개(◐) — Home.jsx useCheckItems 와 같은 규칙
const checks = [];
const outScopes = new Set();
for (const sc of ["BROKERAGE", "CRYPTO", "ISA", "PENSION_SAVINGS", "RETIREMENT"]) {
  const d = get(`/allocation/${sc}`);
  for (const c of d.categories || []) if (c.in_band === false) {
    outScopes.add(sc);
    checks.push({ g: "warn", t: `${d.scope_name} ${c.category_name}`, m: `${c.current_ratio_pct.toFixed(1)}% / 목표 ${c.target_ratio_pct}±${c.band_pp}`, go: "리밸런싱 계산" });
  }
}
const gl = goals.goals.find((g) => g.remaining_krw > 0);
if (gl) checks.push({ g: "part", t: gl.label, m: `남은 ${Math.round(gl.remaining_krw / 1e4).toLocaleString("ko-KR")}만 · 월 ${Math.round(gl.remaining_krw / 2 / 1e4).toLocaleString("ko-KR")}만 × 2개월`, go: "납입 계획" });

const pick = (x) => ({ key: x.key, name: x.name, close: x.close, change: x.change, pct: x.change_pct, s: x.series.map((p) => [p.date, p.close]) });

const DATA = {
  asOf: s1.as_of, loadedAt: health.loaded_at,
  total: p1.market_value_krw, prev: p0.market_value_krw, flowDay: p1.invested_krw - p0.invested_krw,
  cum: { invested: p1.invested_krw, pnl: p1.market_value_krw - p1.invested_krw },
  r1: s1.twr_total_pct, r3: s1.mwr_period_pct, r2: R2_EX,
  dec: { start: s1.start_value_krw, end: s1.end_value_krw, flow: s1.net_flow_krw, market, price: s1.price_gain_krw, fx: s1.fx_gain_krw, div: s1.dividend_krw, other },
  movers: mv.rows.map((r) => ({ n: r.product_name, c: r.product_code, k: r.change_krw, p: r.change_pct, e: r.eval_krw, wp: r.weight_pct, s: r.start_date })),
  idx: mk.indices.map(pick), fx: mk.fx.map(pick),
  mine, weekly,
  trades: { buy: trd.buy_krw, sell: trd.sell_krw, rows: trd.rows.map((r) => ({ n: r.product_name, side: r.side, a: r.amount_krw, q: r.qty, cnt: r.count, d: r.last_date })) },
  div: dv.this_month,
  goals: goals.goals.map((g) => ({ l: g.label, t: g.target_krw, a: g.actual_krw, pct: g.progress_pct, pace: g.pace_pct, ok: g.on_track })),
  checks, outScopes: outScopes.size,
  allR1: sAll.twr_total_pct,
};

// self-check: 식 줄 합이 맞는지, 분해 합이 시장 몫과 같은지
const eq = (a, b) => Math.abs(a - b) < 1;
if (!eq(DATA.dec.start + DATA.dec.flow + DATA.dec.market, DATA.dec.end)) throw new Error("증감 = 입금 + 시장 불일치");
if (!eq(DATA.dec.price + DATA.dec.fx + DATA.dec.div + DATA.dec.other, DATA.dec.market)) throw new Error("분해 합 불일치");

const tpl = readFileSync(join(here, "home/home.tpl.html"), "utf8");
if (!tpl.includes("/*__DATA__*/null")) throw new Error("템플릿 자리표시 없음");
const hover = readFileSync(join(here, "home/hover.v2.html"), "utf8"); // v2: 11-hover 제안안 본체 통합
if (!tpl.includes("<!--__HOVER__-->")) throw new Error("템플릿 hover 자리표시 없음");
// 토큰: src/styles/tokens.css 를 그대로 넣는다(시안 사본을 두지 않아 운영 값과 어긋나지 않는다 — 다크 canvas · --card-shadow · 면 --*-area-op)
const tokens = readFileSync(join(root, "src/styles/tokens.css"), "utf8");
if (!tpl.includes("/*__TOKENS__*/") || !tokens.includes("--elev-ground")) throw new Error("토큰 자리표시 또는 tokens.css 없음");
const out = tpl.replace("/*__TOKENS__*/", () => tokens).replace("/*__DATA__*/null", () => JSON.stringify(DATA)).replace("<!--__HOVER__-->", () => hover);
// 주석 누출 검사(v2 리뷰 H1): 주석을 다 지운 본문에 "-->" 가 남으면 주석이 조기 종료된 것
const body = out.split("<body>")[1];
if (/-->/.test(body.replace(/<!--[\s\S]*?-->/g, ""))) throw new Error("주석 누출");
writeFileSync(outFile, out);
console.log("home.html ok", { checks: checks.length, outScopes: outScopes.size, other: Math.round(other), weekly: weekly.length, mine: mine.length });
