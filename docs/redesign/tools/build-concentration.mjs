// 쏠림 점검 시안 빌드 — 셸은 홈 원본, 토큰은 src/styles/tokens.css, hover 시간 · 위치는 src/cl/tip.js 사본, 조립 · 공용은 tools/kit(kit.mjs · core · s2).
// 본문 concentration/conc.tpl.html + /risk/xray 픽스처 → docs/redesign/assets/concentration.html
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
const DATA = { asOf: x.as_of, loadedAt: health.loaded_at, outScopes: outScopes(), total: x.total_krw, count: x.position_count, rules };
const r = build({ out: "concentration.html", layer: "s2", hsub: true, stateOk: "SHELL_OK", tpl: "concentration/conc.tpl.html", crumb: "포트폴리오", title: "쏠림 점검", nav: "conc", data: DATA });
console.log("concentration.html ok", { rules: rules.length, counts: x.counts, kb: r.kb });
