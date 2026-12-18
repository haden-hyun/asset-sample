// [샘플 전용] /dividends 픽스처 upcoming 에 앞 3개월 '추정' 지급을 채운다 — 운영 API 는 가까운 지급(지금 8건)만 준다(11 §9 API 요청 ①).
// 규칙(proposals/dividend-v3 시안과 같음): 그 달에 공시가 없고, 작년 같은 달 받았고, 지금 보유 중이면 최근 지급액을 status 'projected' 로 넣는다.
// 지급일 = 그 종목 마지막 지급일의 '일'(없으면 15일). 넣은 건에는 sample_synth: true. 다시 돌려도 같은 결과(넣은 건을 먼저 지운다).
// 실행: node scripts/sample/div-upcoming.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const FX = join(dirname(fileURLToPath(import.meta.url)), "../../public-sample/fixtures");
const ix = JSON.parse(readFileSync(join(FX, "index.json"), "utf8"));
const addM = (ym, n) => { const [y, m] = ym.split("-").map(Number), t = y * 12 + m - 1 + n; return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, "0")}`; };
let added = 0;
for (const key of Object.keys(ix).filter((k) => k.startsWith("/dividends?"))) {
  const q = Object.fromEntries(new URLSearchParams(key.split("?")[1]));
  const mk = `/dividends/matrix?base=cost&period=ttm&scope_code=${q.scope_code}&tax=${q.tax}`;
  if (!ix[mk] || ix[key].s) continue;
  const file = join(FX, ix[key].f), d = JSON.parse(readFileSync(file, "utf8")), m = JSON.parse(readFileSync(join(FX, ix[mk].f), "utf8"));
  if (!d.upcoming || !m.months?.length) continue;
  d.upcoming = d.upcoming.filter((u) => !u.sample_synth);
  const have = new Set(d.upcoming.map((u) => `${u.product_code}|${u.pay_date.slice(0, 7)}`));
  const prod = new Map((d.products || []).map((p) => [p.product_code, p]));
  const fut = [1, 2, 3].map((i) => addM(m.months.at(-1), i));
  for (const r of m.rows) {
    if (r.cells.at(-1)?.held === false) continue;
    const last = [...r.cells].reverse().find((c) => c.amt)?.amt;
    const p = prod.get(r.product_code), day = p?.last_pay_date?.slice(8, 10) || "15";
    fut.forEach((fm, i) => {
      if (!last || !r.cells[i]?.amt || have.has(`${r.product_code}|${fm}`)) return;
      d.upcoming.push({ pay_date: `${fm}-${day}`, product_code: r.product_code, product_name: r.product_name, currency_code: p?.currency_code || "KRW", amount_krw: last, status: "projected", scopes: p?.scopes || [], sample_synth: true });
      added++;
    });
  }
  d.upcoming.sort((a, b) => a.pay_date.localeCompare(b.pay_date));
  writeFileSync(file, JSON.stringify(d));
}
console.log(`sample upcoming 추정 ${added}건`);
