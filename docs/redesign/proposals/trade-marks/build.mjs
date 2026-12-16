// 매매 표식 제안 시안 빌드 — trade-marks.src.html 에 src/styles/tokens.css 원문과 샘플 픽스처(시세 응답)를 넣어 trade-marks.html 한 파일을 만든다.
// 실행: node docs/redesign/proposals/trade-marks/build.mjs   (src · 픽스처는 읽기만 한다. 결과 HTML 은 손으로 고치지 않는다)
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "../../../..");
const FX = join(ROOT, "public-sample/fixtures");
const idx = JSON.parse(readFileSync(join(FX, "index.json"), "utf8"));
const load = (key) => JSON.parse(readFileSync(join(FX, idx[key].f), "utf8"));

// 시세 응답 → 시안 데이터. series = [날짜, 종가, 그날 평단, 보유 수량]
const pack = (d, extra = {}) => ({
  code: d.product_code, name: d.product_name, cur: d.currency_code, unit: d.unit_note, src: d.source_label,
  accounts: d.now.accounts, now: { price: d.now.price, avg: Math.round(d.now.avg_cost * 100) / 100, qty: d.now.qty },
  series: d.series.map((p) => [p.d, p.close, Math.round(p.avg_cost * 100) / 100, p.qty]),
  events: d.events.map((e) => ({ d: e.d, side: e.side, qty: Math.abs(e.qty), px: Math.round(e.px * 100) / 100, k: e.px_kind })),
  ...extra,
});
const kodex = load("/positions/069500/price?period=hold");
const sk = load("/positions/000660/price?period=hold");
const nv = load("/positions/NVDA/price?period=hold");

// 합성 밀집: KODEX 200 시세에 매매만 덧붙인다(같은 날 매수 · 매도, 주 단위 연속 매수, 매도 여러 건). 보유 수량 · 평단 계열은 원 데이터 그대로다
const closeOn = (iso) => kodex.series.find((p) => p.d >= iso);
const synth = [
  ["2025-11-24", "sell", 5], ["2026-01-19", "buy", 12], ["2026-01-20", "buy", 4], ["2026-04-20", "sell", 12],
  ["2026-08-20", "buy", 3], ["2026-08-20", "sell", 10], ["2026-09-01", "buy", 2], ["2026-09-08", "buy", 2],
  ["2026-09-15", "buy", 2], ["2026-09-22", "sell", 6], ["2026-10-05", "sell", 8], ["2026-10-19", "buy", 20],
].map(([d, side, qty]) => { const p = closeOn(d); return { d: p.d, side, qty, px: p.close, px_kind: "close" }; });
const dense = { ...kodex, events: [...kodex.events, ...synth].sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : a.side === "buy" ? -1 : 1)) };

const DATA = {
  sets: {
    kodex: pack(kodex, { label: "KODEX 200 · 실제 샘플 15건" }),
    sk: pack(sk, { label: "SK하이닉스 · 매도 1건만" }),
    nvda: pack(nv, { label: "엔비디아 · 매도 1건 · 달러" }),
    dense: pack(dense, { label: "합성 밀집 27건", synth: true }),
  },
};
const tokens = readFileSync(join(ROOT, "src/styles/tokens.css"), "utf8");
let html = readFileSync(join(HERE, "trade-marks.src.html"), "utf8");
html = html.replace("/*@TOKENS@*/", () => tokens).replace("/*@DATA@*/", () => `const DATA = ${JSON.stringify(DATA)};`);
writeFileSync(join(HERE, "trade-marks.html"), html);
console.log(`trade-marks.html ${(html.length / 1024).toFixed(0)} KB · 데이터 ${Object.values(DATA.sets).map((s) => `${s.code} ${s.events.length}건`).join(" · ")}`);
