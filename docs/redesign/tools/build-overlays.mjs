// 오버레이 시안 빌드 — 홈 시안(../assets/home.html) 위에 오버레이 조각(overlays/overlays.frag.html)과 픽스처 값을 얹어 ../assets/overlays.html 을 만든다.
// 실행(어느 폴더에서든): node docs/redesign/tools/build-home.mjs && node docs/redesign/tools/build-overlays.mjs
// 원본: tools/overlays/overlays.frag.html(CSS·마크업·스크립트). 홈 시안 원본은 고치지 않는다(홈 구조를 그대로 재사용).
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "../../..");
const fx = join(root, "public-sample/fixtures");
const homeFile = join(here, "../assets/home.html");
const outFile = join(here, "../assets/overlays.html");
const frag = readFileSync(join(here, "overlays/overlays.frag.html"), "utf8");
const ix = JSON.parse(readFileSync(join(fx, "index.json"), "utf8"));
const has = (k) => !!ix[k];
const get = (k) => {
  if (!ix[k]) throw new Error(`fixture 없음: ${k}`);
  return JSON.parse(readFileSync(join(fx, ix[k].f), "utf8"));
};
const R = "date_from=2026-09-23&date_to=2026-10-23";
if (!existsSync(homeFile)) throw new Error("홈 시안이 없다. build-home.mjs 를 먼저 돌린다");

const mv = get(`/positions/movers?${R}`);
const trd = get(`/positions/trades?${R}`);
const dv = get("/dividends?scope_code=all&tax=pre");
const pv = get("/positions?view=product").positions;
const closed = get("/positions?status=closed").positions;
const graph = get("/lineage/graph");

// X-01 종목: 홈에서 열 수 있는 종목(트리맵·매매·배당) + 찾기 대상(보유 비현금)
const codes = new Set([...mv.rows.map((r) => r.product_code), ...trd.rows.map((r) => r.product_code), dv.this_month.next?.product_code].filter(Boolean));
pv.filter((p) => p.asset_type !== "CASH").forEach((p) => codes.add(p.product_code));
const items = {};
const noPrice = [];
for (const c of codes) {
  const kH = `/positions/${c}/price?period=hold`, kY = `/positions/${c}/price?period=1y`;
  if (!has(kH) && !has(kY)) { noPrice.push(c); continue; }
  const h = has(kH) ? get(kH) : null, y = has(kY) ? get(kY) : null, b = h || y;
  // 보유기간 + 1년 시세를 날짜로 합친다(기간 1·3·6개월·1년은 이 배열을 잘라 쓴다)
  const by = new Map();
  for (const s of [...(y?.series || []), ...(h?.series || [])]) by.set(s.d, [s.d, s.close, s.avg_cost == null ? null : +(+s.avg_cost).toFixed(2), s.qty ?? 0]);
  items[c] = {
    n: b.product_name, at: b.asset_type, cur: b.currency_code, unit: b.unit_note, src: b.source_label, hf: b.held_from,
    s: [...by.values()].sort((a, z) => (a[0] < z[0] ? -1 : 1)),
    ev: (h || y).events || [], q: (h || y).quality_events || [], dv: b.dividend_ttm || null, now: b.now || null,
  };
}
const pos = Object.fromEntries(pv.map((p) => [p.product_code, {
  n: p.product_name, at: p.asset_type, cur: p.currency_code, q: p.quantity, mul: p.multiplier, avg: p.unit_purchase_price, px: p.unit_market_price,
  ev: p.eval_krw, pl: p.pl_krw, plp: p.pl_pct, w: p.weight_pct, acc: [...new Set((p.account_detail || []).map((a) => a.account_type))],
}]));

// L-05 노드 상세 예시: 잔고 수집 노드 + 이웃 이름표
const NODE = "dag:account_ingest_asset_daily";
const nd = get(`/lineage/nodes/${NODE}`);
const gl = Object.fromEntries(graph.nodes.map((n) => [n.id, [n.name, n.role || "", n.state, n.stage, n.group]]));

const OVD = {
  items, pos, closed: closed.map((p) => [p.product_code, p.product_name, p.first_held, p.last_held, p.days_held]),
  tradeCode: Object.fromEntries(trd.rows.map((r) => [r.product_name, r.product_code])),
  next: dv.this_month.next || null,
  node: { id: NODE, d: nd, g: gl, stages: graph.stages, groups: Object.fromEntries(graph.groups.map((g) => [g.id, g.label])), days: graph.days },
};

// self-check: 홈 트리맵 종목은 모두 드로어를 열 수 있어야 한다(시세 없는 종목은 '시세 없음' 상태로 연다)
const moverMiss = mv.rows.filter((r) => !items[r.product_code] && !pos[r.product_code]).map((r) => r.product_code);
if (moverMiss.length) throw new Error("트리맵 종목 정보 없음: " + moverMiss.join(","));
if (!frag.includes("/*__OV__*/") || !frag.includes("</script>")) throw new Error("조각 자리표시 없음");

let html = readFileSync(homeFile, "utf8");
// 픽스처 값은 홈 DATA 와 같은 줄에 둔다(textcheck.mjs 가 그 줄을 데이터로 보고 건너뛴다)
html = html.replace(/^(const DATA = .*?;?)\s*$/m, (m, l) => `${l.endsWith(";") ? l : l + ";"} const OVD = ${JSON.stringify(OVD)};`);
if (!html.includes("const OVD = ")) throw new Error("DATA 줄을 찾지 못했다");
html = html.replace("<title>", "<title>오버레이 시안 · ").replace(/<\/body>(?![\s\S]*<\/body>)/, `${frag.replace("/*__OV__*/", "")}\n</body>`);
if (/-->\s*[^\s<]/.test(html.replace(/<!--[\s\S]*?-->/g, ""))) throw new Error("주석 누출");
writeFileSync(outFile, html);
console.log("overlays.html ok", { items: Object.keys(items).length, noPrice: noPrice.join(",") || "-", kb: Math.round(html.length / 1024) });
