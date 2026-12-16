// 시안 2 묶음(배당 · 쏠림 점검 · 수기 입력 · 흐름) 공용 빌드 — build-<screen>.mjs 가 부른다.
// 셸(패널 · 헤더 · footer · 툴팁 CSS)은 홈 원본(home/home.tpl.html · home/hover.v2.html)의 표식 구간을 잘라 쓰고(build-performance.mjs 와 같은 방식),
// 그 뒤에 ① 현재 src/styles/tokens.css 를 값 그대로 덧붙여 토큰을 최신 값으로 덮고(입체감 R + DK5 · 다크 canvas #060B0D · 꺾은선 면 불투명도),
// ② src/cl/tip.js 를 IIFE(HVS)로 감싸 넣는다. hover 판정은 셸에 HV(홈 원본, tip.js 와 같은 HOVER 표)가 있으면 그것 하나를 쓰고(runtime.js hvReg),
//    없을 때만 HVS.intent 를 쓴다. 위치는 HVS.place(tip.js place) 하나,
// ③ kit-s2/runtime.js(툴팁 4단 조각 · 마크/UI 등록 · 상태 · ?qa 공통)를 넣은 뒤 화면 템플릿의 자리표시를 채운다.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
export const TOOLS = join(here, "..");
export const ROOT = join(here, "../../../..");
const fxDir = join(ROOT, "public-sample/fixtures");
const ix = JSON.parse(readFileSync(join(fxDir, "index.json"), "utf8"));
/** 픽스처 한 건(경로 키 그대로) */
export const fx = (k) => { if (!ix[k]) throw new Error(`fixture 없음: ${k}`); return JSON.parse(readFileSync(join(fxDir, ix[k].f), "utf8")); };
export const hasFx = (k) => !!ix[k];

/** 패널 '목표 대비' 배지 = 범위 밖이 있는 관리 묶음 수(홈 · 성과 빌드와 같은 원천) */
export function outScopes() {
  let n = 0;
  for (const sc of ["BROKERAGE", "CRYPTO", "ISA", "PENSION_SAVINGS", "RETIREMENT"]) if ((fx(`/allocation/${sc}`).categories || []).some((c) => c.in_band === false)) n++;
  return n;
}

const cut = (src, a, b, name) => { const i = src.indexOf(a), j = src.indexOf(b, i + a.length); if (i < 0 || j < 0) throw new Error(`홈 원본 표식 없음: ${name}`); return src.slice(i, j); };
const rep = (src, a, b) => { if (!src.includes(a)) throw new Error(`치환 대상 없음: ${a.slice(0, 48)}`); return src.replace(a, b); };

/**
 * @param o.screen   출력 이름(assets/<screen>.html)
 * @param o.tpl      템플릿 경로(tools 기준)
 * @param o.crumb    헤더 그룹 경로 · o.title 헤더 제목(패널 항목과 같은 글자)
 * @param o.nav      패널에서 현재 화면으로 표시할 ICON 키(div · conc · manual · lineage)
 * @param o.hr       헤더 오른쪽 슬롯 HTML(없으면 빈 칸 = 슬롯을 그리지 않음)
 * @param o.data     DATA 객체(JSON 직렬화)
 */
export function build(o) {
  const home = readFileSync(join(TOOLS, "home/home.tpl.html"), "utf8");
  const hov = readFileSync(join(TOOLS, "home/hover.v2.html"), "utf8");
  const tokens = readFileSync(join(ROOT, "src/styles/tokens.css"), "utf8");
  const tipJs = readFileSync(join(ROOT, "src/cl/tip.js"), "utf8");
  const runtime = readFileSync(join(here, "runtime.js"), "utf8");
  const kitCss = readFileSync(join(here, "kit.css"), "utf8");

  // 홈 원본이 토큰을 자리표시(/*__TOKENS__*/)로 두면 그 자리에, 사본으로 두면 뒤에 덧붙여 덮는다. 어느 쪽이든 값은 src/styles/tokens.css 하나다
  let cssShell = cut(home, "/* ── 1. semantic", "/* H-02 점검 띠 */", "CSS 토큰·셸·카드") + cut(home, "/* 상태 변형 */", "</style>", "CSS 상태");
  cssShell = cssShell.includes("/*__TOKENS__*/") ? cssShell.replace("/*__TOKENS__*/", () => tokens)
    : cssShell + "\n/* ── 토큰: src/styles/tokens.css (빌드 때 값 그대로 덧붙여 위 홈 사본 값을 덮는다) ── */\n" + tokens;
  cssShell += "\n/* 입체감 R + DK5: 카드만 --card-shadow(라이트 접지 · 다크 윗변 빛), 데이터 표시는 평면 */\n.card{box-shadow:var(--card-shadow)}\n";
  const cssTip = cut(hov, "<style>", "</style>", "툴팁 CSS").slice(7);

  let bodyTop = cut(home, '<div class="app" id="app">', "<main", "셸 마크업 위");
  bodyTop = rep(bodyTop, '<span class="crumb">개요</span>', `<span class="crumb">${o.crumb}</span>`);
  bodyTop = rep(bodyTop, "<h1>홈</h1>", `<h1>${o.title}</h1>`);
  bodyTop = rep(bodyTop, '<span class="asof" id="asof"></span>', '<span class="asof" id="asof"></span><span class="hsub" id="hsub"></span>');
  bodyTop = rep(bodyTop, '<div class="hr"><div class="pills" role="group" aria-label="기간" id="period"></div></div>', o.hr ? `<div class="hr">${o.hr}</div>` : "");
  const bodyBot = cut(home, "</main>", "<script>", "셸 마크업 아래");

  let jsShell = cut(home, "const Q = new URLSearchParams", "/* ── H-02 점검 띠 ── */", "셸 스크립트");
  jsShell = rep(jsShell, '["home", "홈", 1]', '["home", "홈"]');
  const navLabel = { div: "배당", conc: "쏠림 점검", manual: "수기 입력", lineage: "흐름" }[o.nav];
  jsShell = jsShell.includes(`["${o.nav}", "${navLabel}"]`) ? rep(jsShell, `["${o.nav}", "${navLabel}"]`, `["${o.nav}", "${navLabel}", 1]`) : rep(jsShell, `["${o.nav}", "${navLabel}", 0`, `["${o.nav}", "${navLabel}", 1`);
  // footer · 패널 배지 = 화면 상태(SHELL_OK). 기본은 샘플 실제 상태(이상 없음). 화면 템플릿이 SHELL_OK 를 먼저 정한다
  jsShell = rep(jsShell, 'const STATE_OK = ST === "ok";', "const STATE_OK = SHELL_OK;");
  // tip.js 의 ST 와 이름이 겹치지 않게 IIFE 로 감싼다(export · import 만 걷어 낸다)
  const hv = "const HVS = (() => {\n" + tipJs.replace(/^import .*$/m, "").replace(/^export /gm, "") + "\nreturn { HOVER, intent, place };\n})();";

  const tpl = readFileSync(join(TOOLS, o.tpl), "utf8");
  const marks = ["/*__CSS_SHELL__*/", "/*__CSS_TIP__*/", "/*__CSS_KIT__*/", "<!--__BODY_TOP__-->", "<!--__BODY_BOT__-->", "/*__JS_SHELL__*/", "/*__JS_HV__*/", "/*__JS_KIT__*/", "/*__DATA__*/null"];
  for (const m of marks) if (!tpl.includes(m)) throw new Error(`템플릿 자리표시 없음: ${m}`);
  const out = tpl.replace("/*__CSS_SHELL__*/", () => cssShell).replace("/*__CSS_TIP__*/", () => cssTip).replace("/*__CSS_KIT__*/", () => kitCss)
    .replace("<!--__BODY_TOP__-->", () => bodyTop).replace("<!--__BODY_BOT__-->", () => bodyBot)
    .replace("/*__JS_SHELL__*/", () => jsShell).replace("/*__JS_HV__*/", () => hv).replace("/*__JS_KIT__*/", () => runtime)
    .replace("/*__DATA__*/null", () => JSON.stringify(o.data));
  // 자기 검사: 자리표시 잔여 없음 · 주석 누출 없음 · hex 하드코딩은 토큰 블록 밖 본문 CSS 에 없음
  if (/\/\*__[A-Z_]+__\*\/|<!--__[A-Z_]+__-->/.test(out)) throw new Error("자리표시 잔여");
  const body = out.split("<body>")[1];
  if (/-->/.test(body.replace(/<!--[\s\S]*?-->/g, ""))) throw new Error("주석 누출");
  const screenCss = tpl.slice(tpl.indexOf("/*__CSS_KIT__*/"), tpl.indexOf("</style>")) + kitCss;
  const hex = screenCss.replace(/\/\*[\s\S]*?\*\//g, "").match(/#[0-9a-fA-F]{3,8}\b|rgba?\(/g);
  if (hex) throw new Error(`화면 CSS 에 색 하드코딩: ${hex.join(" ")}`);
  const file = join(ROOT, "docs/redesign/assets", `${o.screen}.html`);
  writeFileSync(file, out);
  return { file, bytes: out.length };
}
