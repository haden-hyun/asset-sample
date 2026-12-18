// 구분 열 v2(채움 없는 매수 표식) 시안 빌드 — compare.src.html 에 src/styles/tokens.css 원문과 매매 픽스처를 넣어 compare.html 한 파일을 만든다.
// 실행: node docs/redesign/proposals/side-column-v2/build.mjs   (src · 픽스처는 읽기만. 결과 HTML 은 손으로 고치지 않는다)
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "../../../..");
const FX = join(ROOT, "public-sample/fixtures");
const idx = JSON.parse(readFileSync(join(FX, "index.json"), "utf8"));
const load = (key) => JSON.parse(readFileSync(join(FX, idx[key].f), "utf8"));

// 거래내역(10 §3.3) 날짜별 표 모형: 1년 매매 중 26.03.16–26.07.15(매도 5건이 모두 있는 구간)에서 매도 3 · 매수 4 + 입금 · 출금 · 누락 · 재산정 각 1(합성, 날짜 · 금액만 지어냄)
const tr = load("/positions/trades?preset=1y").events.filter((e) => e.date >= "2026-03-16" && e.date <= "2026-07-15");
const sells = tr.filter((e) => e.side === "sell").slice(0, 3), buys = tr.filter((e) => e.side === "buy").slice(0, 4);
const T = [...sells, ...buys].map((e) => ({ k: e.side, d: e.date, name: e.product_name, acct: e.account_name, qty: Math.abs(e.qty), type: e.asset_type, amt: e.amount_krw, pl: e.realized_krw }));
const SYN = [{ k: "in", d: "2026-07-01", amt: 1000000 }, { k: "out", d: "2026-06-20", amt: -300000 }, { k: "q", d: "2026-06-10", n: 2 }, { k: "ev", d: "2026-05-04", mg: -0.42 }];
const rows = [...T, ...SYN].sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : 0));
if (rows.filter((r) => r.k === "sell").length < 3 || rows.filter((r) => r.k === "buy").length < 3) throw new Error("매수 · 매도 각 3건 미만");
// 드로어(06 §5.1) 최근 5건: KODEX 200 시세 events
const kodex = load("/positions/069500/price?period=hold");
const drawer = [...kodex.events].sort((a, b) => (a.d < b.d ? 1 : -1)).slice(0, 5).map((e) => ({ d: e.d, side: e.side, qty: Math.abs(e.qty), px: Math.round(e.px), k: e.px_kind }));

const DATA = { rows, drawer };
const tokens = readFileSync(join(ROOT, "src/styles/tokens.css"), "utf8");
let html = readFileSync(join(HERE, "compare.src.html"), "utf8");
html = html.replace("/*@TOKENS@*/", () => tokens).replace("/*@DATA@*/", () => `const DATA = ${JSON.stringify(DATA)};`);
if (html.includes("@TOKENS@") || html.includes("@DATA@")) throw new Error("자리표시 남음");
writeFileSync(join(HERE, "compare.html"), html);
console.log(`compare.html ${(html.length / 1024).toFixed(0)} KB · 표 ${rows.length}행(${rows.map((r) => r.k).join(" ")}) · 드로어 ${drawer.map((r) => r.side[0]).join("")}`);
