// 제안 · 데이터 흐름 v3 시안 빌드 — v3.src.html + v3.js + layout.mjs + src/styles/tokens.css + 픽스처 → lineage-v3.html (단일 파일, 외부 의존 없음).
// 실행: node docs/redesign/proposals/lineage-v3/build.mjs   (src · 픽스처 · 정본은 읽기만 한다)
// 지표(높이 · 상자 · 선 · 교차 · 꺾임 · 잉크)는 시안이 그리는 같은 배치 코드로 계산해 표준 출력과 시안 안 표에 넣는다.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { layout, metrics, pathOf } from "./layout.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "../../../..");
const FX = join(ROOT, "public-sample/fixtures");
const ix = JSON.parse(readFileSync(join(FX, "index.json"), "utf8"));
const fx = (k) => { if (!ix[k]) throw new Error(`fixture 없음: ${k}`); return JSON.parse(readFileSync(join(FX, ix[k].f), "utf8")); };
const tokens = readFileSync(join(ROOT, "src/styles/tokens.css"), "utf8");
const g = fx("/lineage/graph");

const SCREEN_NAME = { "/allocation": "목표" }; // 현행 시안과 같은 이름 바꿈(18 §7)
const base = {
  stages: g.stages, groups: g.groups, days: g.days, gen: g.generated_at, asOf: g.as_of,
  nodes: g.nodes.map((n) => ({ id: n.id, kind: n.kind, st: n.stage, gr: n.group, role: n.role || "", nm: n.kind === "screen" ? SCREEN_NAME[n.fields?.path] || n.name : n.name, pre: n.prefix || "", info: n.info || "", state: n.state, reason: n.reason || null, path: n.fields?.path || null, h: n.history || [] })),
  edges: g.edges.map((e) => [e.from, e.to, e.ref ? 1 : 0]),
};
let checks = 0;
const ok = (c, m) => { if (!c) throw new Error(m); checks++; };
ok(base.stages.length === 5, "단계 ≠ 5");
ok(base.edges.every(([a, b]) => base.nodes.some((n) => n.id === a) && base.nodes.some((n) => n.id === b)), "연결 끝 노드 없음");

// [시안] 합성 상태 — 현행 lineage.tpl.html 과 같은 규칙(fail = 배당 수집 실패 + 뒤 단계 '이전 단계 영향', unknown = 수집 노드 확인 불가)
const variant = (st) => {
  const G = { ...base, nodes: base.nodes.map((n) => ({ ...n, h: [...n.h] })) };
  if (st === "fail") {
    const d = G.nodes.find((n) => n.id === "dag:account_ingest_dividend"); d.state = "bad"; d.reason = "증권사 API 응답 시간 초과"; d.h[d.h.length - 1] = "bad";
    const { ns } = pathOf(G, d.id), fwdOnly = new Set(); // 뒤 단계만
    const st2 = [d.id]; while (st2.length) { const x = st2.pop(); for (const [a, b] of G.edges) if (a === x && !fwdOnly.has(b)) { fwdOnly.add(b); st2.push(b); } }
    G.nodes.forEach((n) => { if (fwdOnly.has(n.id) && n.state === "ok") n.state = "up"; });
    ok(ns.size > fwdOnly.size, "경로 집합");
  }
  if (st === "unknown") G.nodes.filter((n) => n.kind === "dag").forEach((n) => { n.state = "unknown"; n.h[n.h.length - 1] = null; });
  return G;
};
const STATES = ["base", "fail", "unknown"], OPTS = ["0", "A", "B", "C"];
const M = {}, VAR = {};
for (const s of STATES) {
  const G = variant(s);
  VAR[s] = Object.fromEntries(G.nodes.filter((n, i) => n.state !== base.nodes[i].state).map((n) => [n.id, [n.state, n.reason]]));
  for (const o of OPTS) {
    const L = layout(G, o), m = metrics(G, L);
    // 자기 검사: 노드 겹침 0(같은 열), 모든 노드가 상자 하나에 든다(C 제외)
    if (o !== "C") {
      const nb = L.boxes.filter((b) => b.k !== "gopen" && !b.in);
      for (let i = 0; i < nb.length; i++) for (let j = i + 1; j < nb.length; j++) { const a = nb[i], b = nb[j]; ok(!(a.c === b.c && a.y < b.y + b.h && b.y < a.y + a.h), `겹침 ${o} ${s} ${a.id} ${b.id}`); }
      const covered = new Set(L.boxes.flatMap((b) => (b.k === "gopen" ? [] : b.ids)));
      ok(G.nodes.every((n) => covered.has(n.id)), `노드 누락 ${o} ${s}`);
      ok(new Set([...L.paths.flatMap((p) => p.e), ...(L.internal || [])]).size === G.edges.length, `연결 누락 ${o} ${s}`);
    } else ok(L.rows.length === G.nodes.filter((n) => n.kind === "dag" || n.kind === "mv").length, "C 행 수");
    // 실패 표식 위치(그래프 위에서 px) · 영향 화면 수
    const bad = G.nodes.find((n) => n.state === "bad");
    if (bad) m.badY = o === "C" ? 30 + 22 + L.rows.indexOf(bad.id) * 36 : Math.round(L.boxes.find((b) => b.ids.includes(bad.id) && b.k !== "gopen").y);
    M[`${o}.${s}`] = m;
  }
}
// B 전부 펼침(최악 높이) — 보고만
{ const G = variant("base"), cellsAll = Object.keys(layout(G, "B").cells); const L = layout(G, "B", { open: cellsAll }); M["B전부펼침.base"] = metrics(G, L); }
const src = readFileSync(join(HERE, "v3.src.html"), "utf8"), js = readFileSync(join(HERE, "v3.js"), "utf8");
const lay = readFileSync(join(HERE, "layout.mjs"), "utf8").replace(/^import .*$/gm, "").replace(/^export /gm, "");
ok(!/#[0-9a-fA-F]{3,6}\b|rgba?\(\s*\d/.test(src.replace("/*__TOKENS__*/", "")), "시안 CSS 색 하드코딩");
const DATA = { base, M, VAR };
const html = src.replace("/*__TOKENS__*/", () => tokens).replace("/*__DATA__*/null", () => JSON.stringify(DATA)).replace("/*__LAYOUT__*/", () => lay).replace("/*__JS__*/", () => js);
writeFileSync(join(HERE, "lineage-v3.html"), html);
console.log("안.상태\t높이\t상자\t선\t숨김\t교차\t꺾임\tS곡선\t잉크px\t실패y");
for (const [k, m] of Object.entries(M)) console.log([k, m.H, m.boxes, m.lines, m.hidden, m.cross, m.bends, m.sCurves, m.ink, m.badY ?? ""].join("\t"));
console.log(`checks ${checks} ok → lineage-v3.html ${(html.length / 1024).toFixed(0)}KB`);
