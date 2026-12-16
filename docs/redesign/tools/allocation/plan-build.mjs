// 계획 4화면 시안 공용 빌드 — 목표 대비 · 목표 설정 · 납입 · 리밸런싱(13 · 14 · 15 · 16).
// 셸 마크업 · 셸 CSS · 셸 스크립트 = 홈 원본(home/home.tpl.html)의 표식 구간(성과 시안과 같은 방식, 셸 정본 한 곳).
// 토큰 = allocation/tokens.css(src/styles/tokens.css 사본. depth R + DK5 반영) — 홈 원본의 토큰 사본(§1 · §2)은 쓰지 않는다.
// 툴팁 CSS = home/hover.v2.html, hover 시간 · 위치 = src/cl/tip.js(HOVER 표 · intent · place)를 읽어 그대로 넣는다(hover D).
// 공용 본문 CSS · JS = allocation/plan.common.html. 화면 본문 = tools/<screen>/<screen>.tpl.html.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url)); // tools/allocation
const tools = join(here, "..");
const root = join(tools, "../../..");
const fx = join(root, "public-sample/fixtures");
const ix = JSON.parse(readFileSync(join(fx, "index.json"), "utf8"));
const get = (k) => { if (!ix[k]) throw new Error(`fixture 없음: ${k}`); return JSON.parse(readFileSync(join(fx, ix[k].f), "utf8")); };

/* ── 데이터(기준일 2026-10-23) ── */
export const ORDER = ["ISA", "BROKERAGE", "PENSION_SAVINGS", "RETIREMENT", "CRYPTO"]; // 관리 묶음 5 = SCOPES 6 순서에서 전체를 뺀 것(02 §2.5)
const NAME = { ISA: "ISA", BROKERAGE: "위탁", PENSION_SAVINGS: "연금저축", RETIREMENT: "퇴직연금", CRYPTO: "가상자산", LIQUIDITY: "유동성", PURPOSE_SAVINGS: "목적자금" };
const r2 = (v) => Math.round(v * 100) / 100;

function loadData() {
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
function check(D) {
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

/* ── 조립 ── */
const cut = (src, a, b, name) => { const i = src.indexOf(a), j = src.indexOf(b, i + a.length); if (i < 0 || j < 0) throw new Error(`표식 없음: ${name}`); return src.slice(i, j); };
const rep = (src, a, b) => { if (!src.includes(a)) throw new Error(`치환 대상 없음: ${a.slice(0, 50)}`); return src.replace(a, () => b); };

/**
 * o = { tpl(tools 기준 경로), out(assets 파일 이름), title(h1 = 패널 이름), nav(패널 항목 키 → 현재 화면), scopePills(헤더 묶음 칸 유무) }
 */
export function buildPlan(o) {
  const D = loadData();
  check(D);
  const home = readFileSync(join(tools, "home/home.tpl.html"), "utf8");
  const hov = readFileSync(join(tools, "home/hover.v2.html"), "utf8");
  const tokens = readFileSync(join(here, "tokens.css"), "utf8");
  const common = readFileSync(join(here, "plan.common.html"), "utf8");
  let tipjs = readFileSync(join(root, "src/cl/tip.js"), "utf8");
  if (!/export const HOVER = \{/.test(tipjs) || !/export function intent\(/.test(tipjs) || !/export function place\(/.test(tipjs)) throw new Error("tip.js 표식(HOVER · intent · place) 없음");
  tipjs = tipjs.replace(/^import .*$/m, "").replace(/^export /gm, "").replace(/^\/\*[\s\S]*?\*\/\n/, "");

  const cssShell = tokens + "\n" + cut(home, "/* ── 3. 셸 ── */", "/* H-02 점검 띠 */", "셸 CSS") + cut(home, "/* 상태 변형 */", "</style>", "상태 CSS");
  const cssTip = cut(hov, "<style>", "</style>", "툴팁 CSS").slice(7);
  const cssPlan = cut(common, "<style>", "</style>", "공용 CSS").slice(7);
  const jsPlan = rep(cut(common, "<script>", "</script>", "공용 JS").slice(8), "/*__TIPJS__*/", `const PHV = (() => {\n${tipjs}\nreturn { HOVER, intent, place };\n})(); // 홈 셸에 hover 엔진(HV)이 있어도 이름이 겹치지 않게 PHV`);

  let bodyTop = cut(home, '<div class="app" id="app">', "<main", "셸 마크업 위");
  bodyTop = rep(bodyTop, '<span class="crumb">개요</span>', '<span class="crumb">계획</span>');
  bodyTop = rep(bodyTop, "<h1>홈</h1>", `<h1>${o.title}</h1>`);
  bodyTop = rep(bodyTop, '<div class="hr"><div class="pills" role="group" aria-label="기간" id="period"></div></div>',
    o.scopePills ? '<div class="hr"><div class="pills" role="group" aria-label="묶음" id="scopeP"></div></div>' : '<div class="hr"></div>');
  const bodyBot = cut(home, "</main>", "<script>", "셸 마크업 아래");
  let jsShell = cut(home, "const Q = new URLSearchParams", "/* ── H-02 점검 띠 ── */", "셸 스크립트");
  jsShell = rep(jsShell, '["home", "홈", 1]', '["home", "홈"]');
  const NAVK = { alloc: '["alloc", "목표 대비", 0, "warn"]', target: '["target", "목표 설정"]', contrib: '["contrib", "납입"]', rebal: '["rebal", "리밸런싱"]' };
  jsShell = rep(jsShell, NAVK[o.nav], o.nav === "alloc" ? '["alloc", "목표 대비", 1, "warn"]' : NAVK[o.nav].replace("]", ", 1]"));
  jsShell = rep(jsShell, 'const STATE_OK = ST === "ok";', "const STATE_OK = true; // 계획 시안 기본 = 샘플 실제 상태(footer 이상 없음)");

  const tpl = readFileSync(join(tools, o.tpl), "utf8");
  const marks = ["/*__CSS_SHELL__*/", "/*__CSS_TIP__*/", "/*__CSS_PLAN__*/", "<!--__BODY_TOP__-->", "<!--__BODY_BOT__-->", "/*__JS_SHELL__*/", "/*__JS_PLAN__*/", "/*__DATA__*/null"];
  for (const m of marks) if (!tpl.includes(m)) throw new Error(`템플릿 자리표시 없음: ${m}`);
  const out = tpl.replace("/*__CSS_SHELL__*/", () => cssShell).replace("/*__CSS_TIP__*/", () => cssTip).replace("/*__CSS_PLAN__*/", () => cssPlan)
    .replace("<!--__BODY_TOP__-->", () => bodyTop).replace("<!--__BODY_BOT__-->", () => bodyBot)
    .replace("/*__JS_SHELL__*/", () => jsShell).replace("/*__JS_PLAN__*/", () => jsPlan).replace("/*__DATA__*/null", () => JSON.stringify(D));
  const body = out.split("<body>")[1];
  if (/-->/.test(body.replace(/<!--[\s\S]*?-->/g, ""))) throw new Error("주석 누출");
  { const m = out.match(/\/\*__[A-Z_]+__\*\/|<!--__[A-Z_]+__-->/); if (m) throw new Error("자리표시 잔여: " + m[0]); }
  const file = join(tools, "../assets", o.out);
  writeFileSync(file, out);
  console.log(`${o.out} ok`, { scopes: ORDER.length, outScopes: D.outScopes, plans: Object.values(D.plans).reduce((a, p) => a + Object.keys(p).length, 0), hist: Object.values(D.hist).reduce((a, h) => a + h.length, 0), bytes: out.length });
}
