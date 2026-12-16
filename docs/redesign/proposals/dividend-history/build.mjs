// 제안 · 배당 지급 내역 시안 빌드 — dh.src.html + dh.js + src/styles/tokens.css · src/cl/tip.js · tip.css · cl.css(.cl-tip 줄) + 픽스처
// → dividend-history.html (단일 파일, 외부 의존 없음). src · 픽스처 · 정본 · assets 는 읽기만 한다.
// 실행(어느 폴더에서든): node docs/redesign/proposals/dividend-history/build.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "../../../..");
const FX = join(ROOT, "public-sample/fixtures");
const ix = JSON.parse(readFileSync(join(FX, "index.json"), "utf8"));
const fx = (k) => { if (!ix[k]) throw new Error(`fixture 없음: ${k}`); return JSON.parse(readFileSync(join(FX, ix[k].f), "utf8")); };

const SC = ["all", "ISA", "BROKERAGE", "PENSION_SAVINGS"]; // 퇴직연금은 eligible=false(02 §2.5) — 11 시안과 같다
const TAX = ["pre", "post"];
const AHEAD = 3; // 앞으로 3개월(예상 열)
const addM = (ym, n) => { const [y, m] = ym.split("-").map(Number), t = y * 12 + m - 1 + n; return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, "0")}`; };

// ── 날짜 합성(날짜 있음 변형 A 전용, [시안]). 운영 matrix 칸에는 ex_date · pay_date 가 없다(11 §8 #5) ──
const iso = (d) => d.toISOString().slice(0, 10);
const D0 = (y, m, d) => new Date(Date.UTC(y, m - 1, d));
const isBd = (d) => d.getUTCDay() !== 0 && d.getUTCDay() !== 6; // 주말만 거른다(공휴일 없음, [시안])
const nextBd = (d) => { const x = new Date(d); while (!isBd(x)) x.setUTCDate(x.getUTCDate() + 1); return x; };
const prevBd = (d) => { const x = new Date(d); while (!isBd(x)) x.setUTCDate(x.getUTCDate() - 1); return x; };
const nthBd = (y, m, n) => { const x = D0(y, m, 1); let k = 0; for (;;) { if (isBd(x) && ++k === n) return x; x.setUTCDate(x.getUTCDate() + 1); } };
const lastBd = (y, m) => prevBd(new Date(Date.UTC(y, m, 0)));
const shiftBd = (d, n) => { const x = new Date(d); while (n) { x.setUTCDate(x.getUTCDate() - 1); if (isBd(x)) n--; } return x; };
const US_DAY = { VOO: 28, MSFT: 12, AAPL: 14, NVDA: 26 };
function synthDates(code, name, ym) {
  const [y, m] = ym.split("-").map(Number);
  if (US_DAY[code]) { const pay = nextBd(D0(y, m, US_DAY[code])); const ex = prevBd(new Date(pay.getTime() - 20 * 864e5)); return [iso(ex), iso(pay)]; }
  if (/KODEX|TIGER|KIWOOM/.test(name)) { const pm = m === 1 ? [y - 1, 12] : [y, m - 1]; const rec = lastBd(...pm); return [iso(shiftBd(rec, 1)), iso(nthBd(y, m, 2))]; }
  const pm2 = m <= 2 ? [y - 1, m + 10] : [y, m - 2]; const rec = lastBd(...pm2); return [iso(shiftBd(rec, 1)), iso(nextBd(D0(y, m, 20)))];
}

const health = fx("/data-health");
const asOf = health.as_of; // 2026-10-23
const allPre = fx("/dividends?scope_code=all&tax=pre");
const PMETA = new Map(allPre.products.map((p) => [p.product_code, p]));

const V = {}, TR = {};
let checks = 0;
for (const s of SC) for (const t of TAX) {
  const d = fx(`/dividends?scope_code=${s}&tax=${t}`);
  const m = fx(`/dividends/matrix?base=cost&period=ttm&scope_code=${s}&tax=${t}`);
  const y = fx(`/dividends/matrix?base=cost&period=ytd&scope_code=${s}&tax=${t}`);
  const months = m.months, fut = Array.from({ length: AHEAD }, (_, i) => addM(months.at(-1), i + 1));
  // 자기 검사 ① 월 합 = 칸 합 ② 받은 배당 = 내역 합계 ③ 올해 matrix = 12개월 matrix 의 같은 달(올해는 잘라 쓴다)
  months.forEach((mo, k) => { const v = m.rows.reduce((a, r) => a + (r.cells[k].amt || 0), 0); if (Math.abs(v - m.month_totals[k].amount_krw) > 1) throw new Error(`월 합 불일치 ${s}.${t} ${mo}`); checks++; });
  if (Math.abs(m.grand_total_krw - d.cards.received_ttm_krw) > 1) throw new Error(`내역 합계 ≠ 받은 배당 ${s}.${t}`); checks++;
  y.rows.forEach((r) => { const tr = m.rows.find((x) => x.product_code === r.product_code); r.cells.forEach((c) => { const k = months.indexOf(c.month); if (k < 0 || (tr?.cells[k].amt || 0) !== (c.amt || 0)) throw new Error(`올해 ≠ 12개월 ${s}.${t} ${r.product_code} ${c.month}`); }); }); checks++;
  // 지급 예정: API upcoming 은 가까운 8건뿐(upcoming_total_count 78). 종목 × 앞 3개월 = 공시(실제 upcoming) 우선, 없으면 [시안] 추정
  const up = new Map();
  for (const u of d.upcoming) { const k = `${u.product_code}|${u.pay_date.slice(0, 7)}`; const o = up.get(k) || { a: 0, d: u.pay_date, st: u.status }; o.a += u.amount_krw || 0; up.set(k, o); }
  const rows = m.rows.map((r) => {
    const meta = PMETA.get(r.product_code) || {};
    const lastPaid = [...r.cells].reverse().find((c) => c.amt)?.amt || 0;
    const stillHeld = r.cells.at(-1).held !== false;
    const cells = r.cells.map((c, k) => {
      const dt = c.amt ? synthDates(r.product_code, r.product_name, months[k]) : null;
      return [c.amt || 0, c.up ? 1 : 0, c.held === false ? 0 : 1, c.dps ?? null, c.rate ?? null, dt ? dt[0] : null, dt ? dt[1] : null];
    });
    // 추정 기준액: 앞선 예상 달에 공시가 있으면 그 금액(가장 최근 주당 × 지금 보유), 없으면 최근 받은 금액
    const base = (i) => { for (let j = i - 1; j >= 0; j--) { const a = up.get(`${r.product_code}|${fut[j]}`); if (a) return a.a; } return lastPaid; };
    const fcells = fut.map((fm, i) => {
      const a = up.get(`${r.product_code}|${fm}`);
      if (a) return [a.a, "a", synthDates(r.product_code, r.product_name, fm)[0], a.d];
      // 작년 같은 달에 받았고 지금도 보유 · 주기 판정됨 → 최근 지급액으로 추정([시안]: 운영은 지금 보유 × 작년 같은 달 주당 배당)
      if (stillHeld && r.pays_per_year && r.cells[i].amt) { const dt = synthDates(r.product_code, r.product_name, fm); return [base(i), "e", dt[0], dt[1]]; }
      return null;
    });
    return { c: r.product_code, n: r.product_name, cur: meta.currency_code || (/^[A-Z]+$/.test(r.product_code) ? "USD" : "KRW"), ppy: r.pays_per_year, sc: meta.scopes || [], yc: r.total_rate_pct, held: stillHeld, tot: r.total_krw, cells, fut: fcells };
  });
  V[`${s}.${t}`] = { months, ytd: y.months, fut, rows, totals: m.month_totals.map((x) => x.amount_krw), grand: m.grand_total_krw, upTotal: d.upcoming_total_count, rateFrom: m.rate_unavailable_before };
  // 추이(연동 확인용 축약): 받음 12 + 예상 앞 3
  const mon = d.monthly;
  TR[`${s}.${t}`] = mon.filter((x) => x.kind !== "projected").map((x) => [x.month, x.total_krw || 0, x.kind === "current" ? 1 : 0]).concat(mon.filter((x) => x.kind === "projected").slice(0, AHEAD).map((x) => [x.month, x.total_krw || 0, 2]));
  if (TR[`${s}.${t}`].length !== 12 + AHEAD) throw new Error("추이 막대 수"); checks++;
}

// ── 공용 부품: 토큰 · hover 시간 함수(tip.js) · 툴팁 CSS — 값은 src 하나 ──
const tokens = readFileSync(join(ROOT, "src/styles/tokens.css"), "utf8");
const tipJs = readFileSync(join(ROOT, "src/cl/tip.js"), "utf8");
const hv = "const HVS = (() => {\n" + tipJs.replace(/^import .*$/m, "").replace(/^export /gm, "") + "\nreturn { HOVER, intent, place };\n})();";
const tipCss = readFileSync(join(ROOT, "src/cl/tip.css"), "utf8");
const clTipCss = readFileSync(join(ROOT, "src/cl/cl.css"), "utf8").split("\n").filter((l) => /^\.cl-tip/.test(l)).join("\n");
const src = readFileSync(join(HERE, "dh.src.html"), "utf8");
const js = readFileSync(join(HERE, "dh.js"), "utf8");
const DATA = { asOf, V, TR, scopes: SC, ahead: AHEAD };
const out = src
  .replace("/*@@TOKENS@@*/", () => "/* 원본: src/styles/tokens.css — 손으로 고치지 않는다. build.mjs 가 다시 넣는다 */\n" + tokens)
  .replace("/*@@TIPCSS@@*/", () => "/* 원본: src/cl/cl.css .cl-tip 줄 + src/cl/tip.css */\n" + clTipCss + "\n" + tipCss)
  .replace("/*@@HV@@*/", () => "/* 원본: src/cl/tip.js (IIFE) */\n" + hv)
  .replace("/*@@DATA@@*/null", () => JSON.stringify(DATA))
  .replace("/*@@SCRIPT@@*/", () => js);
const ext = out.match(/(src|href)=["']https?:|@import|url\(["']?https?:/g);
if (ext) throw new Error("외부 의존: " + ext.join(", "));
if (/@@[A-Z]+@@/.test(out)) throw new Error("자리표시자 남음");
// 시안 CSS 에 hex · rgba 하드코딩이 없어야 한다(토큰 이름만, 01 §5.1) — 토큰 사본 · 툴팁 사본 밖 본문 CSS 만 본다
const own = src.slice(src.indexOf("/* @@OWN-CSS@@ */"), src.indexOf("</style>")).replace(/\/\*[\s\S]*?\*\//g, "");
const hex = own.match(/#[0-9a-fA-F]{3,8}\b|rgba?\(/g);
if (hex) throw new Error("시안 CSS 색 하드코딩: " + hex.join(" "));
writeFileSync(join(HERE, "dividend-history.html"), out);
const a = V["all.pre"];
console.log(`dividend-history.html ${(out.length / 1024).toFixed(1)} KB · 외부 의존 0 · 자기 검사 ${checks} · 행 ${a.rows.length} · 예상 칸 ${a.rows.reduce((n, r) => n + r.fut.filter(Boolean).length, 0)}(공시 ${a.rows.reduce((n, r) => n + r.fut.filter((f) => f && f[1] === "a").length, 0)})`);
