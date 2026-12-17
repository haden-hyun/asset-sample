// 수기 입력 시안 빌드 — 셸은 홈 원본, 토큰은 src/styles/tokens.css, hover 시간 · 위치는 src/cl/tip.js 사본, 조립 · 공용은 tools/kit(kit.mjs · core · s2).
// 본문 data/data.tpl.html + /manual-entry 픽스처 → docs/redesign/assets/data.html
// 실행(어느 폴더에서든): node docs/redesign/tools/build-data.mjs
import { build, fx, outScopes } from "./kit/kit.mjs";

const me = fx("/manual-entry");
const health = fx("/data-health");
const accts = me.accounts.map((a) => ({ id: a.account_id, n: a.account_name, inst: a.financial_institution, kind: a.kind, last: a.last_date, qty: a.last_quantity == null ? null : +a.last_quantity, total: +a.last_total, ledger: a.ledger }));
// 자기 검사: ① 계좌 4 ② 원장 날짜 오름차순 · 마지막 = last_date · 마지막 값 = last_total ③ recent 는 배열(샘플은 0건)
if (accts.length !== 4) throw new Error("수기 계좌 수 ≠ 4");
for (const a of accts) {
  const L = a.ledger;
  if (L.some((x, i) => i && x[0] <= L[i - 1][0])) throw new Error(`원장 날짜 순서 ${a.id}`);
  if (L.at(-1)[0] !== a.last) throw new Error(`마지막 기록일 ≠ last_date ${a.id}`);
  if (Math.abs(L.at(-1)[1] - a.total) > 1) throw new Error(`마지막 값 ≠ last_total ${a.id}`);
}
if (!Array.isArray(me.recent)) throw new Error("recent 없음");
const DATA = { asOf: health.as_of, loadedAt: health.loaded_at, outScopes: outScopes(), enabled: me.enabled, accts, recent: me.recent };
const r = build({ out: "data.html", layer: "s2", hsub: true, stateOk: "SHELL_OK", tpl: "data/data.tpl.html", crumb: "포트폴리오", title: "수기 입력", nav: "manual", data: DATA });
console.log("data.html ok", { accounts: accts.length, recent: me.recent.length, kb: r.kb });
