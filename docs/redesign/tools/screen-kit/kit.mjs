// 화면 시안 공용 빌드 도구(보유 · 입출금 · 매매). build-<screen>.mjs 가 부른다.
// - 셸(패널 · 헤더 · footer · 표시 설정 · 툴팁 CSS)은 홈 원본(home/home.tpl.html · home/hover.v2.html)의 표식 구간을 잘라 쓴다(셸 정본 한 곳, build-performance.mjs 와 같은 방식).
// - 토큰: screen-kit/tokens.css = src/styles/tokens.css 사본(입체감 R + DK5 · 다크 --canvas #060B0D · --card-shadow 포함). 홈 셸 토큰 뒤에 얹어 현재 값으로 덮는다.
//   사본이 src 와 다르면 빌드를 멈춘다 → `cp src/styles/tokens.css docs/redesign/tools/screen-kit/tokens.css`
// - hover: screen-kit/hover.js = src/cl/tip.js 사본(HOVER 표 · intent · place, hover D안). import · export 만 뺐다. 다르면 빌드를 멈춘다.
// - 공용 CSS · 스크립트: screen-kit/kit.html(<style> · <script> 두 덩어리) — KPI 칸 · 한 줄 막대 · 표 · 툴팁 4단 · O2a 종목 드로어 · 상태 · ?qa 공통.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const TOOLS = join(here, "..");
const ROOT = join(here, "../../../..");
const fxDir = join(ROOT, "public-sample/fixtures");
const ix = JSON.parse(readFileSync(join(fxDir, "index.json"), "utf8"));
export const has = (k) => !!ix[k];
export const get = (k) => { if (!ix[k]) throw new Error(`fixture 없음: ${k}`); return JSON.parse(readFileSync(join(fxDir, ix[k].f), "utf8")); };
export const outPath = (name) => join(TOOLS, "../assets", name);
export const read = (p) => readFileSync(join(TOOLS, p), "utf8");

const cut = (src, a, b, name) => { const i = src.indexOf(a), j = src.indexOf(b, i + a.length); if (i < 0 || j < 0) throw new Error(`표식 없음: ${name}`); return src.slice(i, j); };
const rep = (src, a, b) => { if (!src.includes(a)) throw new Error(`치환 대상 없음: ${a.slice(0, 48)}`); return src.replace(a, b); };
const norm = (s) => s.replace(/\r\n/g, "\n").trim();

/** 토큰 사본 · hover 사본이 src 와 같은지 확인하고 돌려준다 */
function copies() {
  const tok = readFileSync(join(here, "tokens.css"), "utf8");
  if (norm(tok) !== norm(readFileSync(join(ROOT, "src/styles/tokens.css"), "utf8"))) throw new Error("screen-kit/tokens.css 가 src/styles/tokens.css 와 다르다 → cp src/styles/tokens.css docs/redesign/tools/screen-kit/tokens.css");
  const hv = readFileSync(join(here, "hover.js"), "utf8");
  const tipSrc = readFileSync(join(ROOT, "src/cl/tip.js"), "utf8").replace(/^import "\.\/tip\.css";/m, "// (tip.css 는 시안 툴팁 CSS — 홈 hover.v2 조각 — 가 대신한다)").replace(/^export /gm, "");
  if (norm(hv) !== norm(tipSrc)) throw new Error("screen-kit/hover.js 가 src/cl/tip.js 와 다르다(import · export 제외) → README 의 sed 한 줄로 다시 만든다");
  if (!/const HOVER = \{[\s\S]*?mark: \{ dwell: 200/.test(hv)) throw new Error("hover.js HOVER 표 형식이 바뀌었다");
  // 이름 충돌(홈 셸의 ST · $ 등)을 피하려고 즉시 실행 함수로 감싼다. 밖에는 HVK.{HOVER, intent, place} 만 낸다(홈 셸의 HV 와 이름을 나눈다)
  return { tok, hv: `const HVK = (() => {\n${hv}\nreturn { HOVER, intent, place };\n})();` };
}

/**
 * 시안 한 장을 만든다.
 * o = { tpl: 템플릿 경로(tools 기준), out: 산출 파일 이름, data, crumb, title, navKey(홈 NAV 의 키: hold · flows · trades), hr(헤더 오른쪽 슬롯 마크업), stateOk(셸 footer 기본 '이상 없음') }
 */
export function build(o) {
  const { tok, hv } = copies();
  const home = read("home/home.tpl.html"), hov = read("home/hover.v2.html"), kit = readFileSync(join(here, "kit.html"), "utf8");
  const cssShell = cut(home, "/* ── 1. semantic", "/* H-02 점검 띠 */", "CSS 토큰·셸·카드") + cut(home, "/* 상태 변형 */", "</style>", "CSS 상태");
  const cssTip = cut(hov, "<style>", "</style>", "툴팁 CSS").slice(7);
  const cssKit = cut(kit, "<style>", "</style>", "kit CSS").slice(7);
  const jsKit = cut(kit, "<script>", "</script>", "kit JS").slice(8);
  let top = cut(home, '<div class="app" id="app">', "<main", "셸 마크업 위");
  top = rep(top, '<span class="crumb">개요</span>', `<span class="crumb">${o.crumb}</span>`);
  top = rep(top, "<h1>홈</h1>", `<h1>${o.title}</h1>`);
  top = rep(top, '<div class="hr"><div class="pills" role="group" aria-label="기간" id="period"></div></div>', `<div class="hr">${o.hr}</div>`);
  const bot = cut(home, "</main>", "<script>", "셸 마크업 아래");
  let js = cut(home, "const Q = new URLSearchParams", "/* ── H-02 점검 띠 ── */", "셸 스크립트");
  js = rep(js, '["home", "홈", 1]', '["home", "홈"]');
  const navRe = new RegExp(`\\["${o.navKey}", "([^"]+)"\\]`);
  if (!navRe.test(js)) throw new Error("NAV 키 없음: " + o.navKey);
  js = js.replace(navRe, `["${o.navKey}", "$1", 1]`);
  js = rep(js, 'const STATE_OK = ST === "ok";', "let STATE_OK = true; // 화면 시안 기본 = 샘플 실제 상태(이상 없음). 주의 예시는 각 화면 ?state= 가 덮는다");
  const tpl = read(o.tpl);
  const marks = ["/*__CSS_SHELL__*/", "/*__CSS_TOK__*/", "/*__CSS_TIP__*/", "/*__CSS_KIT__*/", "<!--__BODY_TOP__-->", "<!--__BODY_BOT__-->", "/*__JS_SHELL__*/", "/*__JS_HOVER__*/", "/*__JS_KIT__*/", "/*__DATA__*/null"];
  for (const m of marks) if (!tpl.includes(m)) throw new Error(`템플릿 자리표시 없음: ${m} (${o.tpl})`);
  const out = tpl.replace("/*__CSS_SHELL__*/", () => cssShell).replace("/*__CSS_TOK__*/", () => "/* ── 토큰 사본: src/styles/tokens.css (screen-kit/tokens.css) ── */\n" + tok.replace(/<\/style/gi, ""))
    .replace("/*__CSS_TIP__*/", () => cssTip).replace("/*__CSS_KIT__*/", () => cssKit)
    .replace("<!--__BODY_TOP__-->", () => top).replace("<!--__BODY_BOT__-->", () => bot)
    .replace("/*__JS_SHELL__*/", () => js).replace("/*__JS_HOVER__*/", () => hv).replace("/*__JS_KIT__*/", () => jsKit)
    .replace("/*__DATA__*/null", () => JSON.stringify(o.data));
  const body = out.split("<body>")[1];
  { const rest = body.replace(/<!--[\s\S]*?-->/g, ""), k = rest.indexOf("-->"); if (k >= 0) throw new Error("주석 누출: " + rest.slice(Math.max(0, k - 120), k + 10)); }
  if (/\n\s*const DATA = /.test(out) && !/^const DATA = \{.*\};$/m.test(out)) throw new Error("DATA 줄이 한 줄이 아니다(textcheck 가 데이터로 건너뛰지 못한다)");
  writeFileSync(outPath(o.out), out);
  return Math.round(out.length / 1024);
}

/* ── 데이터 공용 ── */
const TYPE_LABEL = { PENSION_CREDIT: "연금저축(세공)", PENSION_NON_CREDIT: "연금저축(안세공)", IRP: "IRP", DC: "DC", ISA: "ISA", REGULAR: "위탁", CRYPTO: "가상자산", GOLD: "금현물", HOUSING_SUBSCRIPTION: "주택청약", INSTALLMENT_SAVINGS: "적금", CMA: "CMA" };
export const SCOPES6 = [["all", "전체"], ["ISA", "ISA"], ["BROKERAGE", "위탁"], ["PENSION_SAVINGS", "연금저축"], ["RETIREMENT", "퇴직연금"], ["CRYPTO", "가상자산"]];

/** 패널 '목표 대비' 배지 = 홈과 같은 원천(범위 밖이 있는 관리 묶음 수) */
export function outScopes() {
  let n = 0;
  for (const sc of ["BROKERAGE", "CRYPTO", "ISA", "PENSION_SAVINGS", "RETIREMENT"]) if ((get(`/allocation/${sc}`).categories || []).some((c) => c.in_band === false)) n++;
  return n;
}

/**
 * O2a 종목 드로어 데이터(06 §5.1): codes 의 시세(보유기간 + 1년을 날짜로 합침) · 매매 표식 · 배당 · 보유 요약.
 * 시세 픽스처가 없는 종목은 s=[] 로 두고 드로어가 '시세 없음'으로 연다.
 */
export function drawerData(codes) {
  const pv = get("/positions?view=product").positions;
  const pos = {};
  for (const p of pv) pos[p.product_code] = {
    n: p.product_name, at: p.asset_type, cur: p.currency_code, q: p.quantity, avg: p.unit_purchase_price, px: p.unit_market_price,
    ev: p.eval_krw, pl: p.pl_krw, w: p.weight_pct, acc: [...new Set((p.account_detail || []).map((a) => TYPE_LABEL[a.account_type] || a.label))],
  };
  const items = {};
  for (const c of codes) {
    const kH = `/positions/${c}/price?period=hold`, kY = `/positions/${c}/price?period=1y`;
    if (!has(kH) && !has(kY)) continue;
    const h = has(kH) ? get(kH) : null, y = has(kY) ? get(kY) : null, b = h || y;
    const by = new Map();
    for (const s of [...(y?.series || []), ...(h?.series || [])]) by.set(s.d, [s.d, s.close, s.avg_cost == null ? null : +(+s.avg_cost).toFixed(2), s.qty ?? 0]);
    items[c] = {
      n: b.product_name, at: b.asset_type, cur: b.currency_code, unit: b.unit_note, src: b.source_label, hf: b.held_from,
      s: [...by.values()].sort((a, z) => (a[0] < z[0] ? -1 : 1)),
      ev: (h || y).events || [], dv: b.dividend_ttm || null,
    };
  }
  return { items, pos };
}
