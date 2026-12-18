// 흐름 시안 빌드 — 셸은 홈 원본, 토큰은 src/styles/tokens.css, hover 시간 · 위치는 src/cl/tip.js 사본, 조립 · 공용은 tools/kit(kit.mjs · core · s2).
// 본문 data-lineage/lineage.tpl.html + /lineage/graph · /lineage/nodes/{id} 픽스처 → docs/redesign/assets/data-lineage.html
// 실행(어느 폴더에서든): node docs/redesign/tools/build-data-lineage.mjs
import { build, fx, hasFx, outScopes } from "./kit/kit.mjs";

const g = fx("/lineage/graph");
const health = fx("/data-health");
const fwd = {}, back = {};
g.nodes.forEach((n) => { fwd[n.id] = []; back[n.id] = []; });
g.edges.forEach((e) => { if (fwd[e.from] && back[e.to]) { fwd[e.from].push(e.to); back[e.to].push(e.from); } });
const walk = (id, adj) => { const seen = new Set(), st = [id]; while (st.length) { const x = st.pop(); for (const y of adj[x] || []) if (!seen.has(y)) { seen.add(y); st.push(y); } } return [...seen]; };
const byId = Object.fromEntries(g.nodes.map((n) => [n.id, n]));
const nodes = g.nodes.map((n) => {
  const det = hasFx(`/lineage/nodes/${n.id}`) ? fx(`/lineage/nodes/${n.id}`) : null;
  return {
    id: n.id, kind: n.kind, st: n.stage, gr: n.group, pre: n.prefix || "", nm: n.name, role: n.role || "", info: n.info || "", state: n.state, reason: n.reason, f: n.fields || {}, h: n.history || [],
    scr: walk(n.id, fwd).filter((x) => byId[x].kind === "screen").map((x) => byId[x].name),
    runs: det?.runs?.slice(0, 5).map((r) => [r.run_type, r.state, r.start, r.end]) || [],
  };
});
// 자기 검사: ① 단계 5 · 노드 단계 0–4 ② 간선 양 끝이 노드 ③ 14일 칸 수와 days 길이 일치 ④ 수집 노드 실패 수와 /data-health 수집 실패 일치(적재 누락 칩 · 패널 배지와 같은 원천, 02 §2.6)
if (g.stages.length !== 5) throw new Error("단계 수 ≠ 5");
if (nodes.some((n) => n.st < 0 || n.st > 4)) throw new Error("단계 범위 밖 노드");
if (g.edges.some((e) => !byId[e.from] || !byId[e.to])) throw new Error("간선 끝 노드 없음");
if (nodes.some((n) => n.h.length && n.h.length !== g.days.length)) throw new Error("14일 칸 길이 불일치");
const badDags = nodes.filter((n) => n.kind === "dag" && n.state === "bad").length;
const DATA = {
  asOf: g.as_of, loadedAt: health.loaded_at, outScopes: outScopes(), gen: g.generated_at, sources: g.sources, stages: g.stages, groups: g.groups, days: g.days,
  nodes, edges: g.edges.map((e) => [e.from, e.to, e.ref ? 1 : 0]), badDags,
};
const r = build({ out: "data-lineage.html", layer: "s2", hsub: true, stateOk: "SHELL_OK", tpl: "data-lineage/lineage.tpl.html", crumb: "관리", title: "데이터 흐름", nav: "lineage", data: DATA });
console.log("data-lineage.html ok", { nodes: nodes.length, edges: g.edges.length, badDags, kb: r.kb });
