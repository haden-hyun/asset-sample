// 배당 추이 재기획 시안 빌드 — trend.src.html + trend.js + 토큰 · hover 시간 · 툴팁 CSS(src 원본을 빌드 때 읽음) + 배당 픽스처 → dividend-trend.html
// 사용: node docs/redesign/proposals/dividend-trend/build.mjs   (어느 폴더에서든). src · 픽스처는 읽기만 한다.
//   토큰      src/styles/tokens.css 를 값 그대로(html[data-theme] · [data-sign] 로 라이트 · 다크 · kr · global 전환)
//   hover     src/cl/tip.js 를 IIFE(HVS)로 감싸 intent() · place() 를 그대로 쓴다(03 §4-5 hover E: mark 머무름 · scrub 80ms + 클릭 고정)
//   툴팁 CSS  src/cl/cl.css 의 .cl-tip 규칙(4단) + src/cl/tip.css(.cl-pin 고정 칩)
//   데이터    public-sample/fixtures /dividends?scope_code=…&tax=… (묶음 4 × 세전/세후) + /dividends/matrix?period=ttm (달별 종목 상위)
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "../../../..");
const rd = (p) => readFileSync(join(ROOT, p), "utf8");
const tokens = rd("src/styles/tokens.css");
const tipJs = rd("src/cl/tip.js");
const clCss = rd("src/cl/cl.css");
const tipCss = rd("src/cl/tip.css");

// 툴팁 4단 CSS: cl.css 의 `.cl-tip` 로 시작하는 줄(용어 토글팁 .cl-infotip 제외)
const tipRules = clCss.split("\n").filter((l) => /^\.cl-tip[ .:{,]/.test(l) && !l.includes("cl-infotip")).join("\n");
if (!tipRules.includes(".cl-tip.cl-tip-f")) throw new Error("cl.css 에서 .cl-tip.cl-tip-f 를 찾지 못함");
const pinCss = tipCss.split("\n").filter((l) => l.startsWith(".cl-pin") || l.startsWith(".cl-tip .t-m")).join("\n");

// tip.js → IIFE(HVS). import(tip.css) · export 만 걷어 낸다(kit-s2/build.mjs 와 같은 방식)
const hv = "const HVS = (() => {\n" + tipJs.replace(/^import .*$/m, "").replace(/^export /gm, "") + "\nreturn { HOVER, intent, place };\n})();";

// 픽스처
const fxDir = join(ROOT, "public-sample/fixtures");
const ix = JSON.parse(readFileSync(join(fxDir, "index.json"), "utf8"));
const fx = (k) => { if (!ix[k]) throw new Error(`fixture 없음: ${k}`); return JSON.parse(readFileSync(join(fxDir, ix[k].f), "utf8")); };
const SC = ["all", "ISA", "BROKERAGE", "PENSION_SAVINGS"], TAX = ["pre", "post"];
const D = {};
for (const s of SC) for (const t of TAX) {
  const d = fx(`/dividends?scope_code=${s}&tax=${t}`);
  const m = fx(`/dividends/matrix?base=cost&period=ttm&scope_code=${s}&tax=${t}`);
  // 달별 종목 상위 3(받은 달만, 매트릭스 = 받음 12개월)
  const top = {};
  m.months.forEach((mo, k) => {
    const rows = m.rows.map((r) => [r.product_name.replace(/\(샘플\)$/, ""), r.cells[k].amt || 0]).filter((r) => r[1] > 0).sort((a, b) => b[1] - a[1]);
    top[mo] = { n: rows.length, top: rows.slice(0, 2) };
  });
  D[`${s}.${t}`] = {
    asOf: d.as_of, cards: { recv: d.cards.received_ttm_krw, exp: d.cards.expected_annual_krw },
    monthly: d.monthly.map((x) => ({ m: x.month, k: x.kind, t: x.total_krw || 0, by: x.by_scope || {}, pend: x.pending_krw || 0 })),
    top,
  };
  // 자기 검사: 24개월(받음 11 + 이번 달 1 + 예상 12), 받은 배당 = 받음 12개월 합, 전체 = 묶음 합
  const ms = D[`${s}.${t}`].monthly;
  if (ms.length !== 24 || ms.filter((x) => x.k === "projected").length !== 12) throw new Error(`월 24개 아님 ${s}.${t}`);
  const recv = ms.filter((x) => x.k !== "projected").reduce((a, x) => a + x.t, 0);
  if (Math.abs(recv - d.cards.received_ttm_krw) > 1) throw new Error(`받은 배당 ≠ 월 합 ${s}.${t}`);
  ms.forEach((x) => { const by = Object.values(x.by).reduce((a, v) => a + v, 0); if (Math.abs(by - x.t) > 1) throw new Error(`묶음 합 ≠ 월 합 ${s}.${t} ${x.m}`); });
}

const src = readFileSync(join(HERE, "trend.src.html"), "utf8");
const js = readFileSync(join(HERE, "trend.js"), "utf8");
const marks = ["/*@@TOKENS@@*/", "/*@@TIPCSS@@*/", "/*@@HV@@*/", "/*@@DATA@@*/null", "/*@@SCRIPT@@*/"];
for (const k of marks) if (!src.includes(k)) throw new Error("자리표시 없음 " + k);
const out = src
  .replace("/*@@TOKENS@@*/", () => "/* ── 토큰: src/styles/tokens.css 값 그대로(빌드가 넣는다. 손으로 고치지 않는다) ── */\n" + tokens)
  .replace("/*@@TIPCSS@@*/", () => "/* ── 툴팁 4단: src/cl/cl.css .cl-tip · src/cl/tip.css .cl-pin ── */\n" + tipRules + "\n" + pinCss)
  .replace("/*@@HV@@*/", () => hv)
  .replace("/*@@DATA@@*/null", () => JSON.stringify(D))
  .replace("/*@@SCRIPT@@*/", () => js);
// 자기 검사: 외부 의존 0 · 자리표시 0 · 화면 CSS · 스크립트에 색 하드코딩 없음(토큰 · 툴팁 원본 블록 밖)
const ext = out.match(/(src|href)=["']https?:|@import|url\(["']?https?:/g);
if (ext) throw new Error("외부 의존: " + ext.join(", "));
if (/@@[A-Z]+@@/.test(out)) throw new Error("자리표시 남음");
const own = src.replace(/\/\*[\s\S]*?\*\//g, "") + js.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
const hex = own.match(/#[0-9a-fA-F]{3,8}\b(?![\w-])|rgba?\(/g);
if (hex) throw new Error("시안 CSS · JS 에 색 하드코딩: " + hex.join(" "));
writeFileSync(join(HERE, "dividend-trend.html"), out);
const a = D["all.pre"];
console.log(`dividend-trend.html ${(out.length / 1024).toFixed(1)} KB · 외부 의존 0 · 묶음 4 × 세금 2 · 기준일 ${a.asOf}`);
