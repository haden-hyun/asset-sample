// 옛 주소 리다이렉트 표 고정(docs/redesign/02 §3.3, 01 §3.5, IA v2 안 B proposals/ia-v2 §4) — 실행: node scripts/check-redirects.mjs
// 기대값의 쿼리 순서 · 쉼표 인코딩(%2C)은 URLSearchParams 실제 출력으로 고정했다
import assert from "node:assert/strict";
import { ALIASES, legacyRedirect, migrateUrl, ROUTES, routeOf } from "../src/cl/routes.js";

const r = (u) => migrateUrl(u);
const FLOWS = "/trades?kind=in%2Cout%2Cq%2Cev&p=ytd";
const CASES = [
  ["/portfolio?tab=ISA", "/portfolio?scope=ISA"],                                  // 1
  ["/portfolio#concentration", "/concentration"],                                  // 2
  ["/allocation#concentration", "/concentration"],                                 // 3
  ["/allocation?tab=status", "/allocation"],                                       // 4
  ["/allocation?tab=settings", "/allocation/settings"],                            // 5
  ["/allocation?tab=settings&scope=ISA", "/allocation/settings?scope=ISA"],        // 5 · scope 유지
  ["/allocation?tab=contrib&scope=ISA", "/allocation/contrib?scope=ISA"],          // 5
  ["/allocation?tab=rebal&scope=BROKERAGE", "/allocation/rebal?scope=BROKERAGE"],  // 5
  ["/allocation?tab=contrib#ledger", FLOWS],                                       // 6
  ["/ledger", FLOWS],                                                              // 7
  ["/performance?tab=log", FLOWS],                                                 // 8
  ["/performance?tab=log&scope=ISA&p=1y", "/trades?scope=ISA&p=1y&kind=in%2Cout%2Cq%2Cev"], // 8 · scope·p 유지
  ["/performance?tab=div&scope=ISA&p=1y", "/dividend?scope=ISA"],                  // 9
  ["/performance?tab=dep", "/allocation/contrib"],                                 // 10
  ["/performance?tab=why&p=1y", "/performance?p=1y#causes"],                       // 11
  ["/data?tab=lineage", "/data/lineage"],                                          // 12
  ["/timeseries", "/performance"],                                                 // 13
  ["/timeseries?scope=ISA&p=1y", "/performance?scope=ISA&p=1y"],                   // 13 · scope·p 유지
  ["/flows", FLOWS],                                                               // 14 · p 없으면 ytd
  ["/flows?kind=dep&scope=ISA&p=1y", "/trades?kind=in%2Cout&scope=ISA&p=1y"],      // 14 · kind 변환 · scope · p 유지
  ["/flows?kind=q,ev&open=2026-10", "/trades?kind=q%2Cev&open=2026-10&p=ytd"],     // 14 · open 유지
  ["/flows?kind=dep,ev&scope=ISA", "/trades?kind=in%2Cout%2Cev&scope=ISA&p=ytd"],  // 14
  ["/trades?side=buy", "/trades?kind=buy"],                                        // 15
  ["/trades?side=sell&scope=ISA&p=1y", "/trades?scope=ISA&p=1y&kind=sell"],        // 15
  ["/trades?side=all&view=item", "/trades?view=item"],                             // 15 · side=all 은 버림
  ["/data", "/manual"],                                                            // 16
  ["/data?account=7", "/manual?account=7"],                                        // 16
  ["/data?tab=manual&account=7", "/manual?account=7"],                             // 16
];
for (const [from, to] of CASES) assert.equal(r(from), to, from);

// 새 주소 12개 + 별칭 라우트는 그대로(리다이렉트 없음) — 한 번에 최종 주소라는 뜻
const paths = ROUTES.flatMap(([, , items]) => items.map(([p]) => p));
assert.equal(paths.length, 12);
assert.equal(new Set(paths).size, paths.length);
const aliases = Object.keys(ALIASES);
assert.deepEqual(aliases, ["/allocation/settings"]);
for (const p of [...paths, ...aliases]) assert.equal(legacyRedirect(p, "?scope=ISA&p=1y", ""), null, p);
// 별칭은 메뉴 항목 하나를 활성으로 둔다(목표 = 보기 /allocation · 편집 /allocation/settings)
for (const [a, to] of Object.entries(ALIASES)) {
  assert.ok(paths.includes(to), `별칭 대상 ${to}`);
  assert.equal(routeOf(a).to, to);
  assert.equal(routeOf(a).name, routeOf(to).name);
}
// 거래내역 새 키(kind · open)는 그대로
assert.equal(legacyRedirect("/trades", "?kind=in%2Cout&open=2026-10&p=ytd", ""), null);
// 2중 이동 없음: 리다이렉트 결과를 다시 넣어도 바뀌지 않는다
for (const [from] of CASES) { const once = r(from); assert.equal(r(once), once, `2중 이동 ${from}`); }
assert.equal(legacyRedirect("/performance", "", "#causes"), null);
console.log(`redirects ok · ${CASES.length} cases · ${paths.length} routes + ${aliases.length} alias`);
