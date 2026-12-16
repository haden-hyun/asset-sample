// 옛 주소 리다이렉트 표 고정(docs/redesign/02 §3.3, 01 §3.5) — 실행: node scripts/check-redirects.mjs
import assert from "node:assert/strict";
import { legacyRedirect, migrateUrl, ROUTES } from "../src/cl/routes.js";

const r = (u) => migrateUrl(u);
const CASES = [
  ["/portfolio?tab=ISA", "/portfolio?scope=ISA"],                                  // 1
  ["/portfolio#concentration", "/concentration"],                                  // 2
  ["/allocation#concentration", "/concentration"],                                 // 3
  ["/allocation?tab=status", "/allocation"],                                       // 4
  ["/allocation?tab=settings", "/allocation/settings"],                            // 5
  ["/allocation?tab=contrib&scope=ISA", "/allocation/contrib?scope=ISA"],          // 5
  ["/allocation?tab=rebal&scope=BROKERAGE", "/allocation/rebal?scope=BROKERAGE"],  // 5
  ["/allocation?tab=contrib#ledger", "/flows"],                                    // 6
  ["/ledger", "/flows"],                                                           // 7
  ["/performance?tab=log", "/flows"],                                              // 8
  ["/performance?tab=div&scope=ISA&p=1y", "/dividend?scope=ISA"],                  // 9
  ["/performance?tab=dep", "/allocation/contrib"],                                 // 10
  ["/performance?tab=why&p=1y", "/performance?p=1y#causes"],                       // 11
  ["/data?tab=lineage", "/data/lineage"],                                          // 12
  ["/timeseries", "/performance"],                                                 // 13
  ["/timeseries?scope=ISA&p=1y", "/performance?scope=ISA&p=1y"],                   // 13 · scope·p 유지
  ["/performance?tab=log&scope=ISA&p=1y", "/flows?scope=ISA&p=1y"],                // 8 · scope·p 유지
];
for (const [from, to] of CASES) assert.equal(r(from), to, from);

// 새 주소 13개는 그대로(리다이렉트 없음) — 한 번에 최종 주소라는 뜻
const paths = ROUTES.flatMap(([, , items]) => items.map(([p]) => p));
assert.equal(paths.length, 13);
for (const p of paths) assert.equal(legacyRedirect(p, "?scope=ISA&p=1y", ""), null, p);
// 2중 이동 없음: 리다이렉트 결과를 다시 넣어도 바뀌지 않는다
for (const [from] of CASES) { const once = r(from); assert.equal(r(once), once, `2중 이동 ${from}`); }
assert.equal(legacyRedirect("/performance", "", "#causes"), null);
console.log(`redirects ok · ${CASES.length} cases · ${paths.length} routes`);
