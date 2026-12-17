// 시안 공용 키트 — 화면 시안 빌드(build-<screen>.mjs)가 모두 이 파일 하나를 쓴다.
//
// 값의 출처(사본을 두지 않거나, 둔 사본은 빌드 때 대조한다):
//   토큰      src/styles/tokens.css 를 빌드 때 그대로 넣는다(home.tpl 의 /*__TOKENS__*/ 자리). 시안 사본 없음
//   hover     kit/tip.js = src/cl/tip.js 사본(import 한 줄 · export 만 뺌). 다르면 빌드 실패 → `node docs/redesign/tools/kit/kit.mjs --sync-tip`
//             셸 스크립트의 /*__HVK__*/ 자리에 IIFE `HVK`({ HOVER, intent, place, placeIn, floatTip })로 들어가고,
//             홈 원본의 `HV` 는 그 위의 얇은 어댑터다(시간 · 위치 판정은 tip.js 하나 — 03 §4-5 · §4-4, hover E)
//   셸        home/home.tpl.html 의 표식 구간(패널 · 헤더 · footer · O3 · O4 · 툴팁 한 벌 · HV · 용어 토글팁 · 고정 칩)
//   툴팁 CSS  home/hover.v2.html 의 <style>(툴팁 4단 · 연동 · 스크럽 · P-tip · 고정 칩)
//   공용 본문 kit/core.css · kit/core.js(툴팁 4단 함수 · tipShow · 연동 · uiTip · 용어 버튼 · 카드 상태 · A/B 토글 · ?qa 공통)
//   화면 묶음 kit/<layer>.css · kit/<layer>.js — hold(보유 · 입출금 · 매매: 마크 호스트 · 스크럽 · O2a 드로어),
//             s2(배당 · 쏠림 · 수기 입력 · 흐름: 마크 호스트 · KPI · 띠 · 모달), plan(계획 4화면: 묶음 칸 · 행 마크 · 결과 부품 · O7)
//
// 템플릿 자리표시(모든 화면 같음): /*__CSS_SHELL__*/ /*__CSS_TIP__*/ /*__CSS_KIT__*/ <!--__BODY_TOP__--> <!--__BODY_BOT__-->
//                                  /*__JS_SHELL__*/ /*__JS_KIT__*/ /*__DATA__*/null
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
export const TOOLS = join(here, "..");
export const ROOT = join(here, "../../../..");
export const ASSETS = join(TOOLS, "../assets");
export const outPath = (name) => join(ASSETS, name);
export const read = (p) => readFileSync(join(TOOLS, p), "utf8");

/* ── 픽스처(public-sample/fixtures, 기준일 2026-10-23) ── */
const fxDir = join(ROOT, "public-sample/fixtures");
const ix = JSON.parse(readFileSync(join(fxDir, "index.json"), "utf8"));
export const fxKeys = () => Object.keys(ix);
export const hasFx = (k) => !!ix[k];
export const fx = (k) => { if (!ix[k]) throw new Error(`fixture 없음: ${k}`); return JSON.parse(readFileSync(join(fxDir, ix[k].f), "utf8")); };
export { fx as get, hasFx as has };

/* ── 문자열 조각 ── */
export const cut = (src, a, b, name) => { const i = src.indexOf(a), j = src.indexOf(b, i + a.length); if (i < 0 || j < 0) throw new Error(`표식 없음: ${name}`); return src.slice(i, j); };
export const rep = (src, a, b) => { if (!src.includes(a)) throw new Error(`치환 대상 없음: ${a.slice(0, 50)}`); return src.replace(a, () => b); };
const norm = (s) => s.replace(/\r\n/g, "\n").trim();

/* ── 토큰 · hover 사본 ── */
export const tokens = () => readFileSync(join(ROOT, "src/styles/tokens.css"), "utf8");
const tipFromSrc = () => readFileSync(join(ROOT, "src/cl/tip.js"), "utf8")
  .replace(/^import "\.\/tip\.css";/m, "// (tip.css 는 시안 툴팁 CSS — home/hover.v2.html 조각 — 가 대신한다)").replace(/^export /gm, "");
/** kit/tip.js 가 src/cl/tip.js 와 같은지 확인하고 IIFE 로 감싼 HVK 정의를 돌려준다. 다르면 빌드를 멈춘다 */
export function hvk() {
  const copy = readFileSync(join(here, "tip.js"), "utf8");
  if (norm(copy) !== norm(tipFromSrc())) throw new Error("kit/tip.js 가 src/cl/tip.js 와 다르다(import · export 제외) → node docs/redesign/tools/kit/kit.mjs --sync-tip 뒤 시안 전부 다시 빌드");
  for (const m of ["const HOVER = {", "function intent(", "function place(", "clickPin"]) if (!copy.includes(m)) throw new Error(`kit/tip.js 표식 없음: ${m}`);
  if (/\bterm:\s*\{/.test(copy)) throw new Error("kit/tip.js 에 term(용어 hover)이 남아 있다 — hover E 는 용어 ? 를 클릭 토글팁으로 연다");
  // 홈 셸의 ST · $ 등과 이름이 겹치지 않게 감싼다. 밖에는 HVK 하나만 낸다
  return `const HVK = (() => {\n${copy}\nreturn { HOVER, intent, place, placeIn, floatTip };\n})();`;
}

/* ── 홈 원본 ── */
export const homeTpl = () => read("home/home.tpl.html");
export const hoverFrag = () => read("home/hover.v2.html");
/** 홈 원본 자리표시 채우기(build-home 이 쓴다): 토큰 · HVK */
export const fillHome = (src) => rep(rep(src, "/*__TOKENS__*/", tokens()), "/*__HVK__*/", hvk());

/**
 * 셸 조각(홈 원본 표식 구간). o = {
 *   crumb, title   헤더 그룹 경로 · 제목(패널 항목과 같은 글자)
 *   nav            현재 화면으로 표시할 패널 ICON 키(hold · perf · flows · trades · div · conc · alloc · target · contrib · rebal · manual · lineage)
 *   hr             헤더 오른쪽 슬롯 HTML. null/undefined = 슬롯 없음, "" = 빈 슬롯
 *   hsub           true 면 기준일 옆 보조 글자 칸(#hsub)
 *   stateOk        footer · 패널 배지 상태 JS 식(기본 "true" = 샘플 실제 상태 '이상 없음'). let 이라 화면 템플릿이 바꿀 수 있다
 * }
 */
export function shell(o) {
  const home = homeTpl(), hov = hoverFrag();
  const css = rep(cut(home, "/* ── 1. semantic", "/* H-02 점검 띠 */", "CSS 토큰·셸·카드"), "/*__TOKENS__*/", tokens()) + cut(home, "/* 상태 변형 */", "</style>", "CSS 상태");
  const tip = cut(hov, "<style>", "</style>", "툴팁 CSS").slice(7);
  let top = cut(home, '<div class="app" id="app">', "<main", "셸 마크업 위");
  top = rep(top, '<span class="crumb">개요</span>', `<span class="crumb">${o.crumb}</span>`);
  top = rep(top, "<h1>홈</h1>", `<h1>${o.title}</h1>`);
  if (o.hsub) top = rep(top, '<span class="asof" id="asof"></span>', '<span class="asof" id="asof"></span><span class="hsub" id="hsub"></span>');
  top = rep(top, '<div class="hr"><div class="pills" role="group" aria-label="기간" id="period"></div></div>', o.hr == null ? "" : `<div class="hr">${o.hr}</div>`);
  const bot = cut(home, "</main>", "<script>", "셸 마크업 아래");
  let js = cut(home, "const Q = new URLSearchParams", "/* ── H-02 점검 띠 ── */", "셸 스크립트");
  js = rep(js, "/*__HVK__*/", hvk());
  js = rep(js, '["home", "홈", 1]', '["home", "홈"]');
  if (o.nav) {
    const re = new RegExp(`\\["${o.nav}", "([^"]+)"(, 0)?`);
    if (!re.test(js)) throw new Error("패널 NAV 키 없음: " + o.nav);
    js = js.replace(re, `["${o.nav}", "$1", 1`);
  }
  js = rep(js, 'const STATE_OK = ST === "ok";', `let STATE_OK = ${o.stateOk ?? "true"}; // 화면 시안 기본 = 샘플 실제 상태(이상 없음). 주의 예시는 각 화면 ?state= 가 덮는다`);
  return { css, tip, top, bot, js };
}

/** 키트 본문(core + 화면 묶음). layer = "hold" | "s2" | "plan" | null */
function kitParts(layer) {
  const f = (n) => readFileSync(join(here, n), "utf8");
  return { css: f("core.css") + (layer ? "\n" + f(`${layer}.css`) : ""), js: f("core.js") + (layer ? "\n" + f(`${layer}.js`) : "") };
}

const MARKS = ["/*__CSS_SHELL__*/", "/*__CSS_TIP__*/", "/*__CSS_KIT__*/", "<!--__BODY_TOP__-->", "<!--__BODY_BOT__-->", "/*__JS_SHELL__*/", "/*__JS_KIT__*/", "/*__DATA__*/null"];

/**
 * 시안 한 장을 만든다. o = shell(o) 옵션 + {
 *   tpl     템플릿 경로(tools 기준)
 *   out     산출 파일 이름(assets/<out>)
 *   layer   "hold" | "s2" | "plan"
 *   data    DATA 객체(한 줄 JSON 으로 들어간다 — textcheck 가 데이터 줄로 건너뛴다)
 * }
 * 자기 검사(하나라도 어긋나면 실패): 자리표시 8개 존재 · 잔여 없음 · 주석 누출 없음 · DATA 한 줄 · 화면 CSS(템플릿 + 키트) 색 하드코딩 없음 · tip.js 사본 = src
 */
export function build(o) {
  const sh = shell(o), kit = kitParts(o.layer);
  const tpl = read(o.tpl);
  for (const m of MARKS) if (!tpl.includes(m)) throw new Error(`템플릿 자리표시 없음: ${m} (${o.tpl})`);
  const out = tpl.replace("/*__CSS_SHELL__*/", () => sh.css).replace("/*__CSS_TIP__*/", () => sh.tip).replace("/*__CSS_KIT__*/", () => kit.css)
    .replace("<!--__BODY_TOP__-->", () => sh.top).replace("<!--__BODY_BOT__-->", () => sh.bot)
    .replace("/*__JS_SHELL__*/", () => sh.js).replace("/*__JS_KIT__*/", () => kit.js)
    .replace("/*__DATA__*/null", () => JSON.stringify(o.data));
  check(out, o.tpl);
  const screenCss = tpl.slice(tpl.indexOf("/*__CSS_KIT__*/"), tpl.indexOf("</style>")) + kit.css;
  const hex = screenCss.replace(/\/\*[\s\S]*?\*\//g, "").match(/#[0-9a-fA-F]{3,8}\b(?![-\w])|rgba?\(/g);
  if (hex) throw new Error(`화면 CSS 에 색 하드코딩(토큰 이름만 쓴다): ${hex.join(" ")} (${o.tpl})`);
  writeFileSync(outPath(o.out), out);
  return { file: o.out, kb: Math.round(out.length / 1024) };
}

/** 산출 HTML 공통 검사(build-home · build-performance 도 쓴다) */
export function check(out, name = "") {
  { const m = out.match(/\/\*__[A-Z_]+__\*\/|<!--__[A-Z_]+__-->/); if (m) throw new Error(`자리표시 잔여: ${m[0]} ${name}`); }
  const body = out.split("<body>")[1] ?? out;
  { const rest = body.replace(/<!--[\s\S]*?-->/g, ""), k = rest.indexOf("-->"); if (k >= 0) throw new Error("주석 누출: " + rest.slice(Math.max(0, k - 120), k + 10)); }
  if (/\n\s*const DATA = /.test(out) && !/^const DATA = \{.*\};$/m.test(out)) throw new Error(`DATA 줄이 한 줄이 아니다(textcheck 가 데이터로 건너뛰지 못한다) ${name}`);
  if (/\bHV\.reg\([^)]*"term"/.test(out) || /intent\([^)]*"term"/.test(out)) throw new Error(`용어 hover(term)가 남아 있다 — 용어 ? 는 클릭 토글팁(06 P-tip) ${name}`);
}

/* ── 데이터 공용 ── */
const TYPE_LABEL = { PENSION_CREDIT: "연금저축(세공)", PENSION_NON_CREDIT: "연금저축(안세공)", IRP: "IRP", DC: "DC", ISA: "ISA", REGULAR: "위탁", CRYPTO: "가상자산", GOLD: "금현물", HOUSING_SUBSCRIPTION: "주택청약", INSTALLMENT_SAVINGS: "적금", CMA: "CMA" };
export const SCOPES6 = [["all", "전체"], ["ISA", "ISA"], ["BROKERAGE", "위탁"], ["PENSION_SAVINGS", "연금저축"], ["RETIREMENT", "퇴직연금"], ["CRYPTO", "가상자산"]];

/** 패널 '목표 대비' 배지 = 범위 밖이 있는 관리 묶음 수(홈과 같은 원천) */
export function outScopes() {
  let n = 0;
  for (const sc of ["BROKERAGE", "CRYPTO", "ISA", "PENSION_SAVINGS", "RETIREMENT"]) if ((fx(`/allocation/${sc}`).categories || []).some((c) => c.in_band === false)) n++;
  return n;
}

/**
 * O2a 종목 드로어 데이터(06 §5.1): codes 의 시세(보유기간 + 1년을 날짜로 합침) · 매매 표식 · 배당 · 보유 요약.
 * 시세 픽스처가 없는 종목은 넣지 않고 드로어가 '시세 없음'으로 연다.
 */
export function drawerData(codes) {
  const pv = fx("/positions?view=product").positions;
  const pos = {};
  for (const p of pv) pos[p.product_code] = {
    n: p.product_name, at: p.asset_type, cur: p.currency_code, q: p.quantity, avg: p.unit_purchase_price, px: p.unit_market_price,
    ev: p.eval_krw, pl: p.pl_krw, w: p.weight_pct, acc: [...new Set((p.account_detail || []).map((a) => TYPE_LABEL[a.account_type] || a.label))],
  };
  const items = {};
  for (const c of codes) {
    const kH = `/positions/${c}/price?period=hold`, kY = `/positions/${c}/price?period=1y`;
    if (!hasFx(kH) && !hasFx(kY)) continue;
    const h = hasFx(kH) ? fx(kH) : null, y = hasFx(kY) ? fx(kY) : null, b = h || y;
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

// node docs/redesign/tools/kit/kit.mjs --sync-tip : src/cl/tip.js 가 바뀌었을 때 사본을 다시 만든다(그다음 시안 전부 다시 빌드)
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  if (process.argv.includes("--sync-tip")) { writeFileSync(join(here, "tip.js"), tipFromSrc()); console.log("kit/tip.js ← src/cl/tip.js"); }
  else { hvk(); console.log("kit/tip.js = src/cl/tip.js ok"); }
}
