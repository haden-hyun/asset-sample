// 매매 표 '구분' 열 시안 빌드 — side-column.src.html 에 src/styles/tokens.css 원문과 샘플 픽스처(시세 응답 events · 매매 내역)를 넣어 side-column.html 한 파일을 만든다.
// 실행: node docs/redesign/proposals/trade-marks/build-side.mjs   (src · 픽스처는 읽기만 한다. 결과 HTML 은 손으로 고치지 않는다)
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "../../../..");
const FX = join(ROOT, "public-sample/fixtures");
const idx = JSON.parse(readFileSync(join(FX, "index.json"), "utf8"));
const load = (key) => JSON.parse(readFileSync(join(FX, idx[key].f), "utf8"));

// 드로어 매매 표 = 최근 5건 내림차순(06 §5.1). 행 = { d, side, qty, px, k(px_kind) }
const recent = (events, n = 5) => [...events].sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : 0)).slice(0, n)
  .map((e) => ({ d: e.d, side: e.side, qty: Math.abs(e.qty), px: Math.round(e.px * 100) / 100, k: e.px_kind }));
const kodex = load("/positions/069500/price?period=hold");
const nv = load("/positions/NVDA/price?period=hold");

// 합성 섞임: KODEX 200 시세에 매매를 덧붙인 trade-marks 합성 밀집(build.mjs)과 같은 매매 중 최근 5건 — 매수 · 매도가 번갈아 나오는 경우
const closeOn = (iso) => kodex.series.find((p) => p.d >= iso);
const synth = [["2026-09-15", "buy", 2], ["2026-09-22", "sell", 6], ["2026-10-05", "sell", 8], ["2026-10-19", "buy", 20]]
  .map(([d, side, qty]) => { const p = closeOn(d); return { d: p.d, side, qty, px: p.close, px_kind: "close" }; });

// 매매 화면(10 §3.3) 날짜별 표 모형 — 1년 내역에서 매도 5건이 모두 들어가는 구간(26.03.16–26.07.15) 12행
const tr = load("/positions/trades?preset=1y");
const tRows = tr.events.filter((e) => e.date >= "2026-03-16" && e.date <= "2026-07-15")
  .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.product_name.localeCompare(b.product_name, "ko")));
const pick = [...tRows.filter((e) => e.side === "sell"), ...tRows.filter((e) => e.side === "buy").slice(0, 7)]
  .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.product_name.localeCompare(b.product_name, "ko")))
  .map((e) => ({ d: e.date, name: e.product_name, acct: e.account_name, side: e.side, qty: Math.abs(e.qty), type: e.asset_type, amt: e.amount_krw, pl: e.realized_krw }));

const DATA = {
  sets: {
    kodex: { label: "KODEX 200 · 실제 샘플(매수 4 · 매도 1)", cur: "KRW", rows: recent(kodex.events) },
    mix: { label: "합성 섞임(매수 3 · 매도 2)", cur: "KRW", synth: true, rows: recent([...kodex.events, ...synth]) },
    nvda: { label: "엔비디아 · 달러(매도 1)", cur: "USD", rows: recent(nv.events) },
  },
  trades: pick,
};
for (const [k, s] of Object.entries(DATA.sets)) if (!s.rows.length) throw new Error(`빈 데이터 ${k}`);
if (DATA.trades.filter((e) => e.side === "sell").length < 3) throw new Error("매매 화면 모형에 매도가 3건 미만");
const tokens = readFileSync(join(ROOT, "src/styles/tokens.css"), "utf8");
let html = readFileSync(join(HERE, "side-column.src.html"), "utf8");
html = html.replace("/*@TOKENS@*/", () => tokens).replace("/*@DATA@*/", () => `const DATA = ${JSON.stringify(DATA)};`);
if (html.includes("@TOKENS@") || html.includes("@DATA@")) throw new Error("자리표시 남음");
writeFileSync(join(HERE, "side-column.html"), html);
console.log(`side-column.html ${(html.length / 1024).toFixed(0)} KB · ${Object.entries(DATA.sets).map(([k, s]) => `${k} ${s.rows.map((r) => r.side[0]).join("")}`).join(" · ")} · 매매 화면 ${DATA.trades.length}행(매도 ${DATA.trades.filter((e) => e.side === "sell").length})`);
