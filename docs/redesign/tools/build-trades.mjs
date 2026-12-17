// 매매 시안 빌드 — 셸은 홈 원본 표식 구간, 토큰 · hover · 공용은 tools/kit(kit.mjs · core · hold), 본문은 trades/trades.tpl.html, 픽스처 값(기준일 2026-10-23)을 합쳐
// docs/redesign/assets/trades.html 을 만든다. 규격 ../10-trades.md
// 실행(어느 폴더에서든): node docs/redesign/tools/build-trades.mjs
import { build, get, outScopes, drawerData, SCOPES6 } from "./kit/kit.mjs";

const health = get("/data-health");
const sq = (sc) => (sc === "all" ? "" : `&scope_code=${sc}`);
const PRESETS = ["1m", "3m", "ytd", "6m", "1y", "all"];
// 묶음별 전체 기간 매매 한 벌: [날짜, 계좌, 코드, 이름, 자산유형, 방향(b|s), 수량, 금액, 실현손익|null]
const ev = {};
for (const [sc] of SCOPES6) ev[sc] = get(`/positions/trades?preset=all${sq(sc)}`).events.map((e) => [e.date, e.account_name, e.product_code, e.product_name, e.asset_type, e.side === "sell" ? "s" : "b", e.qty, e.amount_krw, e.realized_krw]);
// 묶음 × 기간 머리 값(서버 합계 · 제외 건): {from, to, buy, sell, real, ign, unp, n}
const head = {};
for (const [sc] of SCOPES6) for (const p of PRESETS) {
  const t = get(`/positions/trades?preset=${p}${sq(sc)}`);
  head[`${sc}|${p}`] = { from: t.date_from, to: t.date_to, buy: t.buy_krw, sell: t.sell_krw, real: t.realized_krw, ign: t.ignored || 0, unp: t.unpriced || 0, n: t.events.length };
}
const codes = [...new Set(ev.all.map((e) => e[2]))];
const DATA = { asOf: health.as_of, loadedAt: health.loaded_at, outScopes: outScopes(), ev, head, dr: drawerData(codes) };

// 자기 검사: 36조합 — 전체 기간 내역을 (date_from, date_to] 로 자른 건수 = 기간 픽스처 건수, 매수 · 매도 · 실현 합 = 서버 합계(반올림 차 5원 이내)
for (const [k, h] of Object.entries(head)) {
  const [sc] = k.split("|"), e = ev[sc].filter((x) => x[0] > h.from && x[0] <= h.to);
  const s = (side) => e.filter((x) => x[5] === side).reduce((a, x) => a + x[7], 0), r = e.reduce((a, x) => a + (x[8] || 0), 0);
  if (e.length !== h.n) throw new Error(`건수 불일치 ${k} ${e.length}≠${h.n}`);
  if (Math.abs(s("b") - h.buy) > 5 || Math.abs(s("s") - h.sell) > 5 || Math.abs(r - h.real) > 5) throw new Error(`합계 불일치 ${k}`);
}
const noDr = codes.filter((c) => !DATA.dr.items[c] && !DATA.dr.pos[c]);

const { kb } = build({
  layer: "hold",
  tpl: "trades/trades.tpl.html", out: "trades.html", data: DATA, crumb: "포트폴리오", title: "매매", nav: "trades",
  hr: '<div class="pills" role="group" aria-label="묶음" id="scopeP"></div><div class="pills" role="group" aria-label="기간" id="period"></div>',
});
console.log("trades.html ok", { kb, events: ev.all.length, products: codes.length, drawer: Object.keys(DATA.dr.items).length, noDrawer: noDr.join(",") || "-", outScopes: DATA.outScopes });
