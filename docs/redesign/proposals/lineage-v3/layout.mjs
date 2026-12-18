// 제안 · 데이터 흐름 v3 — 4안 배치(순수 함수). build.mjs 가 지표 계산에 쓰고, 같은 코드가 시안 HTML 에 그대로 들어간다(export 만 뺀다).
// 입력 G = { stages, groups, nodes:[{id,kind,st,gr,role,nm,info,state,path}], edges:[[from,to,ref]] }. 출력 = 상자 · 선(그릴 것) · 경로 강조용 선 · 지표.
// 안: "0" 현행(옛 짜임 복원) · "A" 같은 자리 + 직교 묶음선 + 띠 · "B" 담당 묶음 접기 + 상태 우선 · "C" 상태 행렬 + 경로 요약

export const W = 1096; // 1440 펼침 카드 안 폭(1136 − 좌우 20)
const RH = 48, NH = 40, BGAP = 12, PAD = 4, FR = [0.22, 0.19, 0.19, 0.22, 0.18];
const COMMON = "_";

// ── 공통: 이웃 · 경로 ──
export function adj(G) {
  const fwd = {}, back = {};
  G.nodes.forEach((n) => { fwd[n.id] = []; back[n.id] = []; });
  G.edges.forEach(([a, b], i) => { fwd[a].push([b, i]); back[b].push([a, i]); });
  return { fwd, back };
}
export function pathOf(G, id) { // 앞 · 뒤 단계 전부: 노드 집합 + 연결 번호 집합
  const { fwd, back } = adj(G), ns = new Set([id]), es = new Set();
  for (const A of [fwd, back]) { const st = [id], seen = new Set([id]); while (st.length) { const x = st.pop(); for (const [y, i] of A[x]) { es.add(i); ns.add(y); if (!seen.has(y)) { seen.add(y); st.push(y); } } } }
  return { ns, es };
}

// ── 공통: 기하 ──
const cubic = (x1, y1, x2, y2, dx, n = 14) => { const p = []; for (let k = 0; k <= n; k++) { const t = k / n, u = 1 - t; p.push([u * u * u * x1 + 3 * u * u * t * (x1 + dx) + 3 * u * t * t * (x2 - dx) + t * t * t * x2, u * u * u * y1 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y2]); } return p; };
const segX = (p, q, r, s) => { // 진짜 교차만(끝점 닿음 · 평행 겹침 제외)
  const d = (q[0] - p[0]) * (s[1] - r[1]) - (q[1] - p[1]) * (s[0] - r[0]);
  if (Math.abs(d) < 1e-9) return false;
  const t = ((r[0] - p[0]) * (s[1] - r[1]) - (r[1] - p[1]) * (s[0] - r[0])) / d, u = ((r[0] - p[0]) * (q[1] - p[1]) - (r[1] - p[1]) * (q[0] - p[0])) / d;
  const e = 1e-3; return t > e && t < 1 - e && u > e && u < 1 - e;
};
export function crossings(paths) { // paths[k].pl = 폴리라인 묶음. 서로 다른 선 사이 교차 점 수(가까운 점 2px 안은 한 번)
  const segs = [];
  paths.forEach((p, k) => p.pl.forEach((pl) => { for (let i = 0; i < pl.length - 1; i++) segs.push([k, pl[i], pl[i + 1]]); }));
  const box = segs.map(([, a, b]) => [Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[1], b[1])]);
  const hits = [];
  for (let i = 0; i < segs.length; i++) for (let j = i + 1; j < segs.length; j++) {
    if (segs[i][0] === segs[j][0]) continue;
    const A = box[i], B = box[j]; if (A[1] < B[0] || B[1] < A[0] || A[3] < B[2] || B[3] < A[2]) continue;
    if (segX(segs[i][1], segs[i][2], segs[j][1], segs[j][2])) {
      const [p, q] = [segs[i][1], segs[i][2]], [r, s] = [segs[j][1], segs[j][2]];
      const d = (q[0] - p[0]) * (s[1] - r[1]) - (q[1] - p[1]) * (s[0] - r[0]), t = ((r[0] - p[0]) * (s[1] - r[1]) - (r[1] - p[1]) * (s[0] - r[0])) / d;
      const pt = [p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])], key = `${Math.min(segs[i][0], segs[j][0])}|${Math.max(segs[i][0], segs[j][0])}`;
      if (!hits.some((h) => h.key === key && Math.hypot(h.pt[0] - pt[0], h.pt[1] - pt[1]) < 2)) hits.push({ key, pt });
    }
  }
  return hits.length;
}
const plLen = (pl) => pl.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - pl[i - 1][0], p[1] - pl[i - 1][1]) : 0), 0);
const corners = (pl) => { let k = 0; for (let i = 1; i < pl.length - 1; i++) { const a = [pl[i][0] - pl[i - 1][0], pl[i][1] - pl[i - 1][1]], b = [pl[i + 1][0] - pl[i][0], pl[i + 1][1] - pl[i][1]]; if (Math.abs(a[0] * b[1] - a[1] * b[0]) > 1e-6) k++; } return k; };
const dPl = (pl) => pl.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("");
const dOrth = (pl, r = 5) => { // 직교 폴리라인을 모서리 둥근 d 로
  let d = `M${pl[0][0]} ${pl[0][1]}`;
  for (let i = 1; i < pl.length - 1; i++) {
    const [p, q, s] = [pl[i - 1], pl[i], pl[i + 1]], l1 = Math.hypot(q[0] - p[0], q[1] - p[1]), l2 = Math.hypot(s[0] - q[0], s[1] - q[1]), k = Math.min(r, l1 / 2, l2 / 2);
    if (!k) { d += `L${q[0]} ${q[1]}`; continue; }
    const a = [q[0] - ((q[0] - p[0]) / l1) * k, q[1] - ((q[1] - p[1]) / l1) * k], b = [q[0] + ((s[0] - q[0]) / l2) * k, q[1] + ((s[1] - q[1]) / l2) * k];
    d += `L${a[0].toFixed(1)} ${a[1].toFixed(1)}Q${q[0]} ${q[1]} ${b[0].toFixed(1)} ${b[1].toFixed(1)}`;
  }
  const z = pl.at(-1); return d + `L${z[0]} ${z[1]}`;
};

// ── 열 x ──
function cols(gut, gap) {
  const usable = W - gut - gap * 4 - PAD * 10, CW = FR.map((f) => Math.floor(usable * f)), TX = [];
  CW.reduce((x, cw, i) => { TX[i] = x; return x + cw + PAD * 2 + gap; }, gut);
  return { CW, TX, L: (c) => TX[c] + PAD, R: (c) => TX[c] + PAD + CW[c], TW: (c) => CW[c] + PAD * 2 };
}

// ── 0 · A 공통 자리(현행 lineage.tpl.html yLayout 그대로 옮김: 띠 격자 + 경유점 + 무게중심 4회 + 다듬기 6회) ──
function yLayout(G) {
  const gOf = (n) => (n.st > 0 && n.st < 4 ? n.gr || COMMON : null);
  const V = {};
  G.nodes.forEach((n) => { V[n.id] = { id: n.id, c: n.st, g: gOf(n), via: false }; });
  const E = [], SEG = [];
  G.edges.forEach(([from, to, ref], i) => {
    if (!V[from] || !V[to] || from === to) return;
    const fw = V[from].c <= V[to].c, e = { i, from, to, a: fw ? from : to, b: fw ? to : from, dash: !!ref, segs: [] };
    E.push(e);
    if (V[e.a].c === V[e.b].c) { e.same = true; return; }
    const chain = [e.a];
    for (let c = V[e.a].c + 1; c < V[e.b].c; c++) { const id = `via${i}_${c}`; V[id] = { id, c, g: V[e.a].g || V[e.b].g || COMMON, via: true }; chain.push(id); }
    chain.push(e.b);
    for (let k = 0; k < chain.length - 1; k++) { const s = { a: chain[k], b: chain[k + 1], e }; SEG.push(s); e.segs.push(s); }
  });
  const all = Object.values(V), COL = [0, 1, 2, 3, 4].map((c) => all.filter((v) => v.c === c));
  const used = new Set(all.map((v) => v.g).filter(Boolean));
  const GO = [...new Set([...G.groups.map((g) => g.id), ...used, COMMON])].filter((k) => used.has(k)).sort((p, q) => (p === COMMON) - (q === COMMON));
  const GR = {}; let top = 0;
  GO.forEach((k) => { const rows = Math.max(1, ...[1, 2, 3].map((c) => COL[c].filter((v) => v.g === k).length)); GR[k] = { rows, top, h: rows * RH + 8 }; top += GR[k].h + BGAP; });
  const H = Math.max(top - BGAP, COL[0].length * RH, COL[4].length * RH, NH), mid = (v) => v.y + NH / 2;
  COL.forEach((col, c) => {
    if (c === 0 || c === 4) { const slot = Math.max(RH, H / Math.max(1, col.length)); col.forEach((v, i) => { v.y = Math.round(slot * i + (slot - NH) / 2); }); }
    else GO.forEach((k) => { const g = GR[k], part = col.filter((v) => v.g === k); part.forEach((v, i) => { v.y = g.top + 8 + Math.floor((g.rows - part.length) / 2) * RH + i * RH; }); });
  });
  const ins = {}, outs = {};
  all.forEach((v) => { ins[v.id] = []; outs[v.id] = []; });
  SEG.forEach((s) => { outs[s.a].push(s.b); ins[s.b].push(s.a); });
  const bary = (v, fromLeft) => { const nb = fromLeft ? ins[v.id] : outs[v.id], use = nb.length ? nb : (fromLeft ? outs[v.id] : ins[v.id]); return use.length ? use.reduce((s, id) => s + mid(V[id]), 0) / use.length : mid(v); };
  const place = (c, fromLeft) => {
    const col = COL[c]; col.forEach((v) => { v.b = bary(v, fromLeft); });
    if (c === 0 || c === 4) {
      const list = col.slice().sort((p, q) => p.b - q.b);
      list.forEach((v, i) => { v.y = Math.max(v.b - NH / 2, 0, i ? list[i - 1].y + RH : 0); });
      for (let i = list.length - 1; i >= 0; i--) list[i].y = Math.round(Math.min(list[i].y, H - NH, i < list.length - 1 ? list[i + 1].y - RH : H));
      return;
    }
    GO.forEach((k) => {
      const g = GR[k], list = col.filter((v) => v.g === k).sort((p, q) => p.b - q.b);
      const r = list.map((v) => Math.min(g.rows - 1, Math.max(0, Math.round((v.b - NH / 2 - g.top - 8) / RH))));
      for (let i = 1; i < r.length; i++) r[i] = Math.max(r[i], r[i - 1] + 1);
      for (let i = r.length - 1; i >= 0; i--) r[i] = Math.min(r[i], i < r.length - 1 ? r[i + 1] - 1 : g.rows - 1);
      list.forEach((v, i) => { v.y = g.top + 8 + r[i] * RH; });
    });
  };
  const cost = () => {
    let x = 0, len = 0;
    for (let i = 0; i < SEG.length; i++) {
      const s = SEG[i], a = mid(V[s.a]), b = mid(V[s.b]); len += Math.abs(a - b);
      for (let j = i + 1; j < SEG.length; j++) { const t = SEG[j]; if (V[t.a].c === V[s.a].c && s.a !== t.a && s.b !== t.b && (a - mid(V[t.a])) * (b - mid(V[t.b])) < 0) x++; }
    }
    return x + len / 100000;
  };
  const snap = () => all.map((v) => v.y);
  let best = cost(), keep = snap();
  for (let it = 0; it < 4; it++) { for (let c = 1; c <= 4; c++) place(c, true); for (let c = 3; c >= 0; c--) place(c, false); const k = cost(); if (k < best) { best = k; keep = snap(); } }
  all.forEach((v, i) => { v.y = keep[i]; });
  for (let pass = 0; pass < 6; pass++) {
    let moved = false;
    all.forEach((v) => {
      const c = v.c, mates = COL[c].filter((u) => u !== v && (c === 0 || c === 4 || u.g === v.g)), cand = mates.map((u) => ({ u, y: u.y }));
      if (c > 0 && c < 4) { const g = GR[v.g]; for (let r = 0; r < g.rows; r++) { const y = g.top + 8 + r * RH; if (!mates.some((u) => u.y === y) && y !== v.y) cand.push({ u: null, y }); } }
      else for (let y = 0; y <= H - NH; y += RH / 4) if (!mates.some((u) => Math.abs(u.y - y) < RH) && y !== v.y) cand.push({ u: null, y });
      cand.forEach((m) => { const y0 = v.y; v.y = m.y; if (m.u) m.u.y = y0; const k = cost(); if (k < best - 1e-9) { best = k; moved = true; } else { v.y = y0; if (m.u) m.u.y = m.y; } });
    });
    if (!moved) break;
  }
  return { V, E, SEG, GO, GR, H, mid };
}

function lanesOf(Y, X, mode) { // 0 = 열마다 타일(9장), A = 띠 하나(가로 전체 1장)
  const out = [];
  Y.GO.forEach((k) => {
    const g = Y.GR[k];
    if (mode === "tiles") [1, 2, 3].forEach((c) => out.push({ g: k, x: X.TX[c], y: g.top, w: X.TW(c), h: g.h, c }));
    else out.push({ g: k, x: X.TX[1], y: g.top, w: X.TX[3] + X.TW(3) - X.TX[1], h: g.h });
  });
  return out;
}

// ── 안 0: 현행 ──
function lay0(G) {
  const Y = yLayout(G), X = cols(40, 40), { V, mid } = Y;
  const port = (v, i, k) => (k === 1 || v.via ? mid(v) : v.y + 8 + ((i + 0.5) * (NH - 16)) / k);
  const outY = new Map(), inY = new Map();
  Object.values(V).forEach((v) => {
    Y.SEG.filter((s) => s.a === v.id).sort((p, q) => mid(V[p.b]) - mid(V[q.b])).forEach((s, i, o) => outY.set(s, port(v, i, o.length)));
    Y.SEG.filter((s) => s.b === v.id).sort((p, q) => mid(V[p.a]) - mid(V[q.a])).forEach((s, i, o) => inY.set(s, port(v, i, o.length)));
  });
  const paths = Y.E.map((e) => {
    if (e.same) { const a = V[e.a], b = V[e.b], x = X.R(a.c), y1 = mid(a), y2 = mid(b); return { e: [e.i], ref: e.dash, same: true, d: `M${x} ${y1}C${x + 20} ${y1} ${x + 20} ${y2} ${x} ${y2}`, pl: [], dots: [[x + 2, y1], [x + 2, y2]] }; }
    let d = "", pl = [], end;
    e.segs.forEach((sg, k) => {
      const a = V[sg.a], b = V[sg.b], x1 = X.R(a.c), y1 = outY.get(sg), x2 = X.L(b.c), y2 = inY.get(sg), dx = Math.max(12, (x2 - x1) * 0.5);
      if (k === 0) d += `M${x1} ${y1}`;
      d += `C${x1 + dx} ${y1} ${x2 - dx} ${y2} ${x2} ${y2}`; pl.push(...cubic(x1, y1, x2, y2, dx));
      if (b.via) { d += `L${x2 + X.CW[b.c]} ${y2}`; pl.push([x2 + X.CW[b.c], y2]); } else end = [x2, y2];
    });
    return { e: [e.i], ref: e.dash, d, pl: [pl], dots: [[X.R(V[e.a].c) + 2, outY.get(e.segs[0])], [end[0] - 2, end[1]]] };
  });
  const boxes = G.nodes.map((n) => ({ k: "n", id: n.id, ids: [n.id], x: X.L(n.st), y: V[n.id].y, w: X.CW[n.st], h: NH, c: n.st }));
  return { opt: "0", H: Y.H, X, boxes, paths, hl: null, lanes: lanesOf(Y, X, "tiles"), laneLabels: Y.GO.map((k) => ({ g: k, y: Y.GR[k].top, h: Y.GR[k].h })), curve: true };
}

// ── 안 A: 같은 자리 + 직교 묶음선(출발 노드마다 줄기 1개, ELK orthogonal · 합류 그림) + 띠 1장 ──
function layA(G) {
  const Y = yLayout(G), X = cols(40, 64), { V, mid } = Y;
  const tracks = new Map(); // 출발 꼭짓점 id → 줄기 x
  for (let c = 0; c < 4; c++) {
    const srcs = [...new Set(Y.SEG.filter((s) => V[s.a].c === c).map((s) => s.a))], x0 = X.R(c), x1 = X.L(c + 1);
    const tg = (a) => Y.SEG.filter((s) => s.a === a).map((s) => mid(V[s.b]));
    const avg = (a) => { const t = tg(a); return t.reduce((p, q) => p + q, 0) / t.length; };
    const orders = [(p, q) => mid(V[p]) - mid(V[q]), (p, q) => mid(V[q]) - mid(V[p]), (p, q) => avg(p) - mid(V[p]) - (avg(q) - mid(V[q])), (p, q) => avg(q) - mid(V[q]) - (avg(p) - mid(V[p]))];
    let best = null;
    for (const o of orders) {
      const list = srcs.slice().sort(o), tx = new Map(list.map((a, i) => [a, Math.round(x0 + ((x1 - x0) * (i + 1)) / (list.length + 1))]));
      const ps = list.map((a) => ({ pl: trunk(a, tx.get(a)) }));
      const k = crossings(ps); if (!best || k < best.k) best = { k, tx };
    }
    best.tx.forEach((x, a) => tracks.set(a, x));
  }
  function trunk(a, xt) { // 줄기 = 출발 가로 + 세로 + 도착 가로들
    const v = V[a], ys = mid(v), outs = Y.SEG.filter((s) => s.a === a), x0 = v.via ? X.L(v.c) + X.CW[v.c] : X.R(v.c);
    const ty = outs.map((s) => mid(V[s.b])), lo = Math.min(ys, ...ty), hi = Math.max(ys, ...ty);
    const pls = [[[x0, ys], [xt, ys]]];
    if (hi > lo) pls.push([[xt, lo], [xt, hi]]);
    outs.forEach((s) => { const b = V[s.b], y = mid(b); pls.push([[xt, y], [b.via ? X.L(b.c) + X.CW[b.c] : X.L(b.c), y]]); });
    return pls;
  }
  const paths = [];
  [...tracks.keys()].forEach((a) => {
    const outs = Y.SEG.filter((s) => s.a === a), pl = trunk(a, tracks.get(a)), ref = outs.every((s) => s.e.dash);
    paths.push({ e: [...new Set(outs.map((s) => s.e.i))], ref, trunk: true, d: pl.map((p) => dPl(p)).join(""), pl, dots: outs.filter((s) => !V[s.b].via).map((s) => [X.L(V[s.b].c) - 2, mid(V[s.b])]), bends: (pl.length > 1 ? 1 : 0) + outs.filter((s) => mid(V[s.b]) !== mid(V[a])).length });
  });
  const hl = {}; // 경로 강조 = 연결 하나씩의 직교선
  Y.E.forEach((e) => {
    if (e.same) { const a = V[e.a], b = V[e.b], x = X.R(a.c); hl[e.i] = `M${x} ${mid(a)}H${x + 14}V${mid(b)}H${x}`; return; }
    const pl = [];
    e.segs.forEach((sg) => { const a = V[sg.a], b = V[sg.b], xt = tracks.get(sg.a), x0 = a.via ? X.L(a.c) + X.CW[a.c] : X.R(a.c); pl.push([x0, mid(a)], [xt, mid(a)], [xt, mid(b)], [X.L(b.c), mid(b)]); if (b.via) pl.push([X.L(b.c) + X.CW[b.c], mid(b)]); });
    hl[e.i] = dOrth(pl.filter((p, i) => !i || p[0] !== pl[i - 1][0] || p[1] !== pl[i - 1][1]));
  });
  Y.E.filter((e) => e.same).forEach((e) => paths.push({ e: [e.i], ref: e.dash, same: true, d: hl[e.i], pl: [], dots: [] }));
  const boxes = G.nodes.map((n) => ({ k: "n", id: n.id, ids: [n.id], x: X.L(n.st), y: V[n.id].y, w: X.CW[n.st], h: NH, c: n.st }));
  return { opt: "A", H: Y.H, X, boxes, paths, hl, lanes: lanesOf(Y, X, "band"), laneLabels: Y.GO.map((k) => ({ g: k, y: Y.GR[k].top, h: Y.GR[k].h })), curve: false };
}

// ── 안 B: 담당 × 단계 묶음 상자(접힘) + 실패 칸만 펼침 + 묶음선 굵기 = 연결 수 ──
const SEV = { bad: 0, late: 1, up: 2, unknown: 3, man: 4, ok: 5 };
function layB(G, open = []) { // 띠 순서 6가지 중: 실패가 있는 띠가 위 → 교차가 적은 것
  const ids = G.groups.map((g) => g.id), perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  let best = null;
  const badG = G.nodes.find((n) => n.state === "bad" && n.gr)?.gr;
  for (const p of perms) { const GO = p.map((i) => ids[i]), L = layB1(G, open, GO), k = (badG ? GO.indexOf(badG) * 1000 : 0) + crossings(L.paths.filter((q) => !q.same)); if (!best || k < best.k) best = { k, L }; }
  return best.L;
}
function layB1(G, open, GO) {
  const X = cols(64, 48), BH = 52, LP = 8;
  const byId = Object.fromEntries(G.nodes.map((n) => [n.id, n]));
  const cells = {};
  G.nodes.filter((n) => n.st > 0 && n.st < 4).forEach((n) => { const k = `${n.st}:${n.gr || COMMON}`; (cells[k] = cells[k] || { k, c: n.st, g: n.gr || COMMON, ids: [] }).ids.push(n.id); });
  Object.values(cells).forEach((cl) => { cl.open = open.includes(cl.k) || cl.ids.some((id) => byId[id].state === "bad"); cl.h = cl.open ? 26 + cl.ids.length * RH : BH; });
  const lanes = {}; let top = 0;
  GO.forEach((g) => { const h = Math.max(BH, ...[1, 2, 3].map((c) => cells[`${c}:${g}`]?.h || 0)) + LP * 2; lanes[g] = { top, h }; top += h + BGAP; });
  const H0 = top - BGAP;
  const boxOf = {}, boxes = [];
  Object.values(cells).forEach((cl) => {
    const L = lanes[cl.g], y = L.top + LP + (cl.open ? 0 : Math.round((L.h - LP * 2 - BH) / 2));
    const b = { k: cl.open ? "gopen" : "g", id: `cell:${cl.k}`, ids: cl.ids, x: X.L(cl.c), y, w: X.CW[cl.c], h: cl.h, c: cl.c, g: cl.g };
    boxes.push(b);
    if (!cl.open) cl.ids.forEach((id) => { boxOf[id] = b; });
  });
  const midB = (b) => b.y + b.h / 2;
  // 펼친 칸 안 노드: 이웃 상자 y 평균 순
  const nbY = (id) => { const ys = G.edges.filter(([a, b]) => a === id || b === id).map(([a, b]) => (a === id ? b : a)).map((o) => boxOf[o]).filter(Boolean).map(midB); return ys.length ? ys.reduce((p, q) => p + q, 0) / ys.length : 0; };
  boxes.filter((b) => b.k === "gopen").forEach((b) => { b.ids.slice().sort((p, q) => nbY(p) - nbY(q)).forEach((id, i) => { const nb = { k: "n", id, ids: [id], x: b.x + 6, y: b.y + 24 + i * RH, w: b.w - 12, h: NH, c: b.c, in: b.id }; boxes.push(nb); boxOf[id] = nb; }); });
  // 출처 · 화면: 이웃 상자 무게중심 순, 행 48
  for (const c of [0, 4]) {
    const col = G.nodes.filter((n) => n.st === c), H = Math.max(H0, col.length * RH);
    const items = col.map((n) => ({ n, b: nbY(n.id) })).sort((p, q) => p.b - q.b);
    items.forEach((it, i) => { it.y = Math.max(it.b - NH / 2, 0, i ? items[i - 1].y + RH : 0); });
    for (let i = items.length - 1; i >= 0; i--) items[i].y = Math.round(Math.min(items[i].y, H - NH, i < items.length - 1 ? items[i + 1].y - RH : H));
    items.forEach((it) => { const b = { k: "n", id: it.n.id, ids: [it.n.id], x: X.L(c), y: it.y, w: X.CW[c], h: NH, c }; boxes.push(b); boxOf[it.n.id] = b; });
  }
  const H = Math.max(H0, ...boxes.map((b) => b.y + b.h));
  // 묶음선
  const agg = new Map(), internal = [];
  G.edges.forEach(([a, b, ref], i) => {
    const A = boxOf[a], B = boxOf[b]; if (A === B) { internal.push(i); return; }
    const k = `${A.id}>${B.id}`; const o = agg.get(k) || { A, B, e: [], ref: true }; o.e.push(i); o.ref = o.ref && !!ref; agg.set(k, o);
  });
  const list = [...agg.values()];
  const outs = new Map(), ins = new Map();
  list.forEach((o) => { if (o.A.c === o.B.c) return; (outs.get(o.A) || outs.set(o.A, []).get(o.A)).push(o); (ins.get(o.B) || ins.set(o.B, []).get(o.B)).push(o); });
  const port = (b, i, k) => (k === 1 ? midB(b) : b.y + 8 + ((i + 0.5) * (b.h - 16)) / k);
  outs.forEach((os, b) => os.sort((p, q) => midB(p.B) - midB(q.B)).forEach((o, i) => { o.y1 = port(b, i, os.length); }));
  ins.forEach((os, b) => os.sort((p, q) => midB(p.A) - midB(q.A)).forEach((o, i) => { o.y2 = port(b, i, os.length); }));
  const gapY = (g) => lanes[g] ? lanes[g].top + lanes[g].h + BGAP / 2 : H0 + 6;
  const paths = list.map((o) => {
    const n = o.e.length, w = Math.min(3.5, 1.25 + 0.75 * Math.log2(n));
    if (o.A.c === o.B.c) { const x = o.A.x + o.A.w, y1 = midB(o.A), y2 = midB(o.B); return { e: o.e, ref: o.ref, same: true, w, d: `M${x} ${y1}C${x + 20} ${y1} ${x + 20} ${y2} ${x} ${y2}`, pl: [], dots: [], from: o.A.id, to: o.B.id }; }
    const x1 = o.A.x + o.A.w, x2 = o.B.x;
    if (o.B.c - o.A.c > 1) { // 단계를 건너뛰는 선 = 띠 사이 틈으로
      const gy = gapY(o.A.g || byId[G.edges[o.e[0]][0]].gr),xa = X.L(o.A.c + 1), xb = X.R(o.B.c - 1), dx = (xa - x1) * 0.5;
      const pl = [...cubic(x1, o.y1, xa, gy, dx), [xb, gy], ...cubic(xb, gy, x2, o.y2, (x2 - xb) * 0.5)];
      return { e: o.e, ref: o.ref, w, d: `M${x1} ${o.y1}C${x1 + dx} ${o.y1} ${xa - dx} ${gy} ${xa} ${gy}L${xb} ${gy}C${xb + (x2 - xb) / 2} ${gy} ${x2 - (x2 - xb) / 2} ${o.y2} ${x2} ${o.y2}`, pl: [pl], dots: [[x1 + 2, o.y1], [x2 - 2, o.y2]], from: o.A.id, to: o.B.id };
    }
    const dx = Math.max(12, (x2 - x1) * 0.5);
    return { e: o.e, ref: o.ref, w, d: `M${x1} ${o.y1}C${x1 + dx} ${o.y1} ${x2 - dx} ${o.y2} ${x2} ${o.y2}`, pl: [cubic(x1, o.y1, x2, o.y2, dx)], dots: [[x1 + 2, o.y1], [x2 - 2, o.y2]], from: o.A.id, to: o.B.id };
  });
  return { opt: "B", H, X, boxes, paths, hl: null, internal, boxOf: Object.fromEntries(Object.entries(boxOf).map(([k, b]) => [k, b.id])), lanes: GO.map((g) => ({ g, x: X.TX[1], y: lanes[g].top, w: X.TX[3] + X.TW(3) - X.TX[1], h: lanes[g].h })), laneLabels: GO.map((g) => ({ g, y: lanes[g].top, h: lanes[g].h })), cells, curve: true };
}

// ── 안 C: 상태 행렬(상태를 가진 노드 × 화면) + 고른 행의 경로 요약(선 없음) ──
function layC(G, sel) {
  const { fwd, back } = adj(G), byId = Object.fromEntries(G.nodes.map((n) => [n.id, n]));
  const reach = (id, A) => { const s = new Set(), st = [id]; while (st.length) { const x = st.pop(); for (const [y] of A[x]) if (!s.has(y)) { s.add(y); st.push(y); } } return s; };
  const GO = G.groups.map((g) => g.id);
  const rows = G.nodes.filter((n) => n.kind === "dag" || n.kind === "mv").sort((p, q) => (p.st - q.st) || (SEV[p.state] - SEV[q.state]) || (GO.indexOf(p.gr) - GO.indexOf(q.gr)) || p.role.localeCompare(q.role, "ko"));
  const scr = G.nodes.filter((n) => n.kind === "screen");
  const dn = Object.fromEntries(rows.map((r) => [r.id, reach(r.id, fwd)]));
  const colsS = scr.slice().sort((p, q) => rows.filter((r) => dn[r.id].has(q.id)).length - rows.filter((r) => dn[r.id].has(p.id)).length || p.nm.localeCompare(q.nm, "ko"));
  const cells = rows.map((r) => colsS.map((s) => (dn[r.id].has(s.id) ? 1 : 0)));
  const pick = sel && rows.some((r) => r.id === sel) ? sel : (rows.find((r) => r.state === "bad") || rows.find((r) => r.state !== "ok" && r.state !== "man") || rows[0]).id;
  const up = reach(pick, back), down = dn[pick];
  const path = [0, 1, 2, 3, 4].map((c) => G.nodes.filter((n) => n.st === c && (n.id === pick || up.has(n.id) || down.has(n.id))).map((n) => n.id));
  const RHc = 36, HEAD = 30, GROWH = 22, groupsN = new Set(rows.map((r) => r.st)).size;
  const mH = HEAD + rows.length * RHc + groupsN * GROWH;
  const chipsPerRow = 2, pH = 30 + Math.max(...path.map((p) => Math.ceil(p.length / chipsPerRow))) * 30;
  return { opt: "C", rows: rows.map((r) => r.id), cols: colsS.map((s) => s.id), cells, pick, path, H: 64 + mH + 16 + pH, mH, pH, paths: [], boxes: [] };
}

export function layout(G, opt, o = {}) {
  return opt === "0" ? lay0(G) : opt === "A" ? layA(G) : opt === "B" ? layB(G, o.open || []) : layC(G, o.sel);
}

export function metrics(G, L) {
  const vis = L.paths.filter((p) => !p.same);
  const len = vis.reduce((s, p) => s + p.pl.reduce((a, pl) => a + plLen(pl), 0), 0);
  const bends = L.curve === false ? vis.reduce((s, p) => s + (p.bends ?? p.pl.reduce((a, pl) => a + corners(pl), 0)), 0) : 0;
  const sCurves = L.curve ? vis.filter((p) => p.pl[0] && Math.abs(p.pl[0][0][1] - p.pl[0].at(-1)[1]) > 1).length : 0;
  const boxes = L.opt === "C" ? L.rows.length : L.boxes.filter((b) => b.k !== "gopen").length;
  return { H: Math.round(L.H), boxes, lines: vis.length, hidden: L.paths.length - vis.length, cross: crossings(vis), bends, sCurves, ink: Math.round(len) };
}
