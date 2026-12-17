// 입출금 시안 빌드 — 셸은 홈 원본 표식 구간, 토큰 · hover · 공용은 tools/kit(kit.mjs · core · hold), 본문은 flows/flows.tpl.html, 픽스처 값(기준일 2026-10-23)을 합쳐
// docs/redesign/assets/flows.html 을 만든다. 규격 ../09-flows.md
// 실행(어느 폴더에서든): node docs/redesign/tools/build-flows.mjs
import { build, get, outScopes, SCOPES6 } from "./kit/kit.mjs";

const health = get("/data-health");
const asOf = health.as_of;
const MONTHS = { "1m": 1, "3m": 3, "6m": 6, "1y": 12 };
// 기간 시작일(서버 resolve_preset 과 같은 규칙, 현행 Ledger.jsx startOf). 'all' = null
function startOf(p) {
  if (p === "all") return null;
  const [y, m, d] = asOf.split("-").map(Number);
  if (p === "ytd") return `${y}-01-01`;
  const n = MONTHS[p], last = new Date(Date.UTC(y, m - 1 - n + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 - n, Math.min(d, last))).toISOString().slice(0, 10);
}
const sq = (sc) => (sc === "all" ? "" : `&scope_code=${sc}`);
// 묶음별 입출금(전체 기간 한 벌 → 화면이 기간으로 자른다): [날짜, 원 단위 금액]
const flows = {};
for (const [sc] of SCOPES6) flows[sc] = get(`/performance/series?metric=flow&preset=all${sq(sc)}`).points.map((p) => [p.date, Math.round(p.flow_krw)]);
const starts = Object.fromEntries(["1m", "3m", "ytd", "6m", "1y", "all"].map((p) => [p, startOf(p)]));

// [시안] 누락 · 재산정 예시(?state=gaps): 샘플 /data-health 의 recent_gaps · price_events 는 비어 있다.
// 재산정 날 = 성과 시안 recalc 와 같은 규칙(2026년 일간 변동 상위 2일), 누락 = 기준일 4일 전(7일 안 → footer 칩) + 8월 하루
const ret = get("/performance/series?metric=returns&preset=all").points.filter((p) => p.date >= "2026-01-01" && p.daily_return_pct != null);
const evDemo = ret.sort((a, b) => Math.abs(b.daily_return_pct) - Math.abs(a.daily_return_pct)).slice(0, 2).map((p) => [p.date, +p.daily_return_pct.toFixed(2)]).sort();
const gapDemo = [["2026-10-19", 3], ["2026-08-11", 2]];

const DATA = {
  asOf, loadedAt: health.loaded_at, outScopes: outScopes(), flows, starts,
  gaps: (health.recent_gaps || []).map((g) => [g.date.slice(0, 10), g.stale_pairs]), events: (health.price_events || []).map((e) => [e.date.slice(0, 10), e.magnitude_pct ?? null]),
  gapDemo, evDemo,
};

// 자기 검사: 묶음 × 기간 36조합 — 기간 픽스처 = 전체 픽스처를 시작일(포함)로 자른 것(날짜 · 원 단위 금액)
const key = (a) => a.map(([d, v]) => `${d}:${v}`).join();
for (const [sc] of SCOPES6) for (const [p, s] of Object.entries(starts)) {
  const f = get(`/performance/series?metric=flow&preset=${p}${sq(sc)}`).points.map((x) => [x.date, Math.round(x.flow_krw)]);
  if (key(f) !== key(flows[sc].filter(([d]) => !s || d >= s))) throw new Error(`기간 자르기 불일치 ${sc} ${p}`);
}
// 묶음 5 합 ≤ 전체(계좌 사이 이체는 전체에서 상쇄된다) — 날짜 수만 확인
if (!flows.all.length) throw new Error("입출금 없음");

const { kb } = build({
  layer: "hold",
  tpl: "flows/flows.tpl.html", out: "flows.html", data: DATA, crumb: "포트폴리오", title: "입출금", nav: "flows",
  hr: '<div class="pills" role="group" aria-label="묶음" id="scopeP"></div><div class="pills" role="group" aria-label="기간" id="period"></div>',
});
console.log("flows.html ok", { kb, points: flows.all.length, evDemo: evDemo.map((e) => e.join(" ")).join(", "), outScopes: DATA.outScopes });
