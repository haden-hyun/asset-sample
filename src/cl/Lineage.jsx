/* 관리 › 데이터 흐름 `/data/lineage` — 18-data-lineage.md(시안 assets/data-lineage.html). /lineage/graph · /lineage/nodes/{id}
   L-01 점검 띠(실패 · 확인 불가 때만, 40) · L-02 지표 4칸(118) · L-03 전체 흐름(가변: 담당 시스템 · 단계 탭 · 담당 띠 + 묶음 상자 그래프 · 범례 — B 묶음 접기, 18 §8 #5) · L-04 단계별 상태(가변)
   · O2b 노드 상세 창(?node=<id>, 06 §5). 노드 이름 = 역할(한글, 18 §8 #1 A). 실패 = ✖︎(▲ 는 손익 전용, 03 §2-2).
   hover(03 §4, E): 노드 · 묶음 · 14일 칸 = 데이터 마크(머무름 200ms, 틀 A 옆), 경로 강조 = 툴팁 250ms 뒤 연동, 클릭 · Enter = 노드 상세 + 경로 고정, 묶음은 펼침 · 접힘(button aria-expanded). */
import { Fragment, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useLineage, useLineageNode, useManualEntry } from "../lib/queries.js";
import { Failed, Loading, useHeadSub } from "./Shell.jsx";
import { CardError, EmptyState, InfoTip, Skeleton } from "./parts.jsx";
import { won } from "./format.js";
import { collectStats, dur, kst, refDay } from "./lineageFmt.js";
import { routeOf } from "./routes.js";
import { useOverlay } from "./overlay.jsx";
import { TipHead, TipHero, TipNote, TipRow, useHvLink } from "./tip.jsx";
import { useMarks } from "./dataMarks.jsx";
import "./lineage.css";

const BAD = "✖︎";
/** 날짜 MM/DD(03 §5-4) · 시각: 기준 날짜와 같은 날이면 HH:MM, 아니면 MM/DD HH:MM */
const md = (iso) => (iso ? `${String(iso).slice(5, 7)}/${String(iso).slice(8, 10)}` : "—");
const at = (iso, ref, plusSec) => { const k = kst(iso, plusSec); return !k ? null : k.d === ref ? k.hm : `${md(k.d)} ${k.hm}`; };
/** 실패 시각 = 시작 + 소요 */
const failAt = (n, ref) => (n.fields?.last_start ? at(n.fields.last_start, ref, n.fields.duration_s || 0) : null);
/** 상태 → 글리프 · 색 · 글(03 §2-1 계보). 색만으로 말하지 않는다 — 글리프 + 표 글자 */
const Q = {
  ok: { g: "●", k: "ok", c: "var(--q-ok)", t: "정상" },
  late: { g: "◐", k: "part", c: "var(--q-part)", t: "지연" },
  up: { g: "◐", k: "part", c: "var(--q-part)", t: "이전 단계 영향" },
  bad: { g: BAD, k: "bad", c: "var(--q-bad)", t: "실패" },
  man: { g: "○", k: "man", c: "var(--muted)", t: "수동" },
  unknown: { g: "—", k: "na", c: "var(--faint)", t: "확인 불가" },
};
const qOf = (s) => Q[s] || Q.unknown;
const isProb = (s) => s === "bad" || s === "late" || s === "up";
/** 표 정렬: 실패 → 지연 → 이전 단계 영향 → 확인 불가 → 수동 → 정상 */
const SO = { bad: 0, late: 1, up: 2, unknown: 3, man: 4, ok: 5 };
const OWNER = ["외부", "Airflow", "PostgreSQL", "PostgreSQL", "대시보드"];
const RUN_TYPE = { scheduled: "정기", manual: "수동", backfill: "보충", asset_triggered: "선행 데이터" };
const RUN_STATE = { success: ["ok", "성공"], failed: ["bad", "실패"], running: ["late", "실행 중"], queued: ["late", "대기"] };
/** 14일 칸 값 → 모양 · 글(정상 = 글리프 없는 --hair-strong 면, 미실행 = --hair 빈 칸) */
const DAY = {
  ok: { k: "ok", g: "", t: "정상" },
  late: { k: "part", g: "◐", t: "지연" },
  up: { k: "part", g: "◐", t: "이전 단계 영향" },
  bad: { k: "bad", g: BAD, t: "실패" },
  man: { k: "man", g: "○", t: "수동" },
};
const dayOf = (v) => DAY[v] || { k: "none", g: "", t: "미실행" };

const colOf = (n) => Math.min(4, Math.max(0, Number(n.stage) || 0));
const full = (n) => `${n.prefix || ""}${n.name}`;
/** 화면 노드 이름 — 픽스처 카탈로그는 옛 IA(7화면, `/allocation` = 배분)라 경로로 새 13화면 이름을 찾는다(18 §8 #2) */
const screenName = (n) => routeOf(n.fields?.path)?.name || n.name;
/** 노드 이름(A안): 수집 · 저장 · 계산 = 역할(한글), 출처 · 화면 = 이름 */
const nameOf = (n) => (n.kind === "screen" ? screenName(n) : n.kind === "source" ? n.name : n.role || n.name);
const hasTech = (n) => n.kind !== "screen" && n.kind !== "source";
const line2 = (n) => (n.state === "unknown"
  ? `확인 불가${kst(n.fields?.last_start) ? ` · 마지막 ${kst(n.fields.last_start).hm}` : ""}`
  : [n.role, n.info].filter(Boolean).join(" · "));
const gKey = (g) => (g ? `var(--g-${g})` : "var(--muted)");
const gBg = (g) => (g ? `var(--g-${g}-bg)` : "transparent");
const G = ({ s, className = "" }) => <span className={`ln-g ${qOf(s).k} ${className}`} aria-hidden="true">{qOf(s).g}</span>;

/** 이전 · 이후 단계 전부(간선 방향 그대로) */
function walk(start, adj) {
  const seen = new Set(), st = [start];
  while (st.length) { const cur = st.pop(); (adj.get(cur) || []).forEach((to) => { if (!seen.has(to)) { seen.add(to); st.push(to); } }); }
  return seen;
}

/* ── 배치(18 §3.3 B 묶음 접기, 2026-12-18 proposals/lineage-v3 D2–D5):
   출처 · 화면 = 노드 40, 수집 · 저장 · 계산 = 담당 × 단계 묶음 상자 52(접힘) — 실패(✖)가 든 묶음만 자동 펼침(D3), 누르면 펼침 · 접힘.
   담당 띠 = 가로 한 장, 높이 = max(52, 펼친 칸 26 + n × 48) + 16, 띠 사이 12. 띠 순서 = 실패 띠 위 → 교차 적은 순(D4, 6가지 중).
   같은 두 상자 사이 연결은 한 줄로 합치고 굵기 = 1.25 + 0.75 × log₂(묶인 수), 최대 3.5(D5). y 는 데이터로만, x 는 폭으로 ── */
const COMMON = "_";
const RH = 48, NH = 40, BH = 52, LP = 8, BGAP = 12, GUT = 64, PAD = 4, GAP = 48, MINW = 1000, FR = [0.22, 0.19, 0.19, 0.22, 0.18];
/* 그래프 카드 높이 = 그래프 H + 206(18 §2 r3 식 + 테두리, 샘플 552 − 346 … 실측 표 18 §6).
   로딩 틀은 마지막으로 그린 기본(자동 펼침만) H(localStorage, 없으면 샘플 336)로 같은 식을 써 높이가 뛰지 않게 한다(G9) */
const GRAPH_CHROME = 206, GH_KEY = "cl-lineage-hb.v1", GH_DEF = 336;
const readGH = () => { try { return +localStorage.getItem(GH_KEY) || GH_DEF; } catch { return GH_DEF; } };
function xLayout(w) {
  const W = Math.max(MINW, Math.floor(w));
  const usable = W - GUT - GAP * 4 - PAD * 10;
  const CW = FR.map((f) => Math.floor(usable * f)), TX = [];
  CW.reduce((x, cw, i) => { TX[i] = x; return x + cw + PAD * 2 + GAP; }, GUT);
  return { W, CW, TX, TW: (c) => CW[c] + PAD * 2, L: (c) => TX[c] + PAD, R: (c) => TX[c] + PAD + CW[c] };
}
const cubicPts = (x1, y1, x2, y2, dx) => Array.from({ length: 13 }, (_, k) => { const t = k / 12, u = 1 - t; return [u * u * u * x1 + 3 * u * u * t * (x1 + dx) + 3 * u * t * t * (x2 - dx) + t * t * t * x2, u * u * u * y1 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y2]; });
/** 선끼리 진짜 교차 점 수(끝점 닿음 · 평행 제외, 같은 두 선의 2px 안 점은 하나) — 띠 순서 고르기용 */
function crossings(paths) {
  const S = [];
  paths.forEach((p, k) => { if (p.pl) for (let i = 0; i < p.pl.length - 1; i++) S.push([k, p.pl[i], p.pl[i + 1]]); });
  const hits = [];
  for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) {
    const [ka, p, q] = S[i], [kb, r, s] = S[j];
    if (ka === kb || Math.max(p[0], q[0]) < Math.min(r[0], s[0]) || Math.max(r[0], s[0]) < Math.min(p[0], q[0]) || Math.max(p[1], q[1]) < Math.min(r[1], s[1]) || Math.max(r[1], s[1]) < Math.min(p[1], q[1])) continue;
    const d = (q[0] - p[0]) * (s[1] - r[1]) - (q[1] - p[1]) * (s[0] - r[0]);
    if (Math.abs(d) < 1e-9) continue;
    const t = ((r[0] - p[0]) * (s[1] - r[1]) - (r[1] - p[1]) * (s[0] - r[0])) / d, u = ((r[0] - p[0]) * (q[1] - p[1]) - (r[1] - p[1]) * (q[0] - p[0])) / d;
    if (t <= 1e-3 || t >= 1 - 1e-3 || u <= 1e-3 || u >= 1 - 1e-3) continue;
    const pt = [p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])], key = `${Math.min(ka, kb)}|${Math.max(ka, kb)}`;
    if (!hits.some((h) => h.key === key && Math.hypot(h.pt[0] - pt[0], h.pt[1] - pt[1]) < 2)) hits.push({ key, pt });
  }
  return hits.length;
}
/** 묶음 칸: `단계:담당` → 구성 노드 id */
function cellsOf(N) {
  const cells = {};
  N.filter((n) => n.c > 0 && n.c < 4).forEach((n) => { const k = `${n.c}:${n.gr}`; (cells[k] = cells[k] || { key: k, c: n.c, g: n.gr, ids: [] }).ids.push(n.id); });
  return cells;
}
/** 배치 한 벌: GO = 띠 순서, open = 펼친 칸 key Set, X = xLayout */
function bLayout(N, edges, GO, open, X) {
  const byId = Object.fromEntries(N.map((n) => [n.id, n])), cells = cellsOf(N);
  Object.values(cells).forEach((cl) => { cl.open = open.has(cl.key); cl.h = cl.open ? 26 + cl.ids.length * RH : BH; });
  const lanes = {};
  let top = 0;
  GO.forEach((g) => { const h = Math.max(BH, ...[1, 2, 3].map((c) => cells[`${c}:${g}`]?.h || 0)) + LP * 2; lanes[g] = { top, h }; top += h + BGAP; });
  const H0 = top - BGAP;
  const boxOf = {}, boxes = [];
  const midB = (b) => b.y + b.h / 2;
  Object.values(cells).forEach((cl) => {
    const L = lanes[cl.g], y = L.top + LP + (cl.open ? 0 : Math.round((L.h - LP * 2 - BH) / 2));
    const b = { k: "cell", key: cl.key, ids: cl.ids, open: cl.open, x: X.L(cl.c), y, w: X.CW[cl.c], h: cl.h, c: cl.c, g: cl.g };
    boxes.push(b);
    if (!cl.open) cl.ids.forEach((id) => { boxOf[id] = b; });
  });
  const nbY = (id) => { const ys = edges.filter((e) => e.from === id || e.to === id).map((e) => boxOf[e.from === id ? e.to : e.from]).filter(Boolean).map(midB); return ys.length ? ys.reduce((p, q) => p + q, 0) / ys.length : 0; };
  boxes.filter((b) => b.open).forEach((b) => {
    b.ids.slice().sort((p, q) => nbY(p) - nbY(q)).forEach((id, i) => { const nb = { k: "node", id, x: b.x + 6, y: b.y + 24 + i * RH, w: b.w - 12, h: NH, c: b.c }; boxes.push(nb); boxOf[id] = nb; });
  });
  for (const c of [0, 4]) {
    const col = N.filter((n) => n.c === c), Hc = Math.max(H0, col.length * RH);
    const it = col.map((n) => ({ n, b: nbY(n.id) })).sort((p, q) => p.b - q.b);
    it.forEach((x, i) => { x.y = Math.max(x.b - NH / 2, 0, i ? it[i - 1].y + RH : 0); });
    for (let i = it.length - 1; i >= 0; i--) it[i].y = Math.round(Math.min(it[i].y, Hc - NH, i < it.length - 1 ? it[i + 1].y - RH : Hc));
    it.forEach((x) => { const b = { k: "node", id: x.n.id, x: X.L(c), y: x.y, w: X.CW[c], h: NH, c }; boxes.push(b); boxOf[x.n.id] = b; });
  }
  const H = Math.max(H0, NH, ...boxes.map((b) => b.y + b.h));
  // 묶음선: 같은 두 상자 사이 연결 → 한 줄
  const agg = new Map();
  edges.forEach((e) => {
    const A0 = boxOf[e.from], B0 = boxOf[e.to];
    if (!A0 || !B0 || A0 === B0) return;
    const [A, B] = A0.c <= B0.c ? [A0, B0] : [B0, A0], key = `${A.k}${A.key || A.id}>${B.k}${B.key || B.id}`;
    const o = agg.get(key) || { A, B, e: [], ref: true };
    o.e.push(e); o.ref = o.ref && !!e.ref; agg.set(key, o);
  });
  const list = [...agg.values()], outs = new Map(), ins = new Map();
  const push = (m, k, v) => { if (!m.has(k)) m.set(k, []); m.get(k).push(v); };
  list.forEach((o) => { if (o.A.c !== o.B.c) { push(outs, o.A, o); push(ins, o.B, o); } });
  const port = (b, i, k) => (k === 1 ? midB(b) : b.y + 8 + ((i + 0.5) * (b.h - 16)) / k);
  outs.forEach((os, b) => os.sort((p, q) => midB(p.B) - midB(q.B)).forEach((o, i) => { o.y1 = port(b, i, os.length); }));
  ins.forEach((os, b) => os.sort((p, q) => midB(p.A) - midB(q.A)).forEach((o, i) => { o.y2 = port(b, i, os.length); }));
  const dot = (x, y) => `M${x - 2} ${y}a2 2 0 1 0 4 0a2 2 0 1 0 -4 0`;
  const paths = list.map((o) => {
    const w = Math.min(3.5, 1.25 + 0.75 * Math.log2(o.e.length));
    if (o.A.c === o.B.c) { const x = o.A.x + o.A.w, y1 = midB(o.A), y2 = midB(o.B); return { ...o, w, same: true, d: `M${x} ${y1}C${x + 20} ${y1} ${x + 20} ${y2} ${x} ${y2}`, dots: dot(x + 2, y1) + dot(x + 2, y2) }; }
    const x1 = o.A.x + o.A.w, x2 = o.B.x, dots = dot(x1 + 2, o.y1) + dot(x2 - 2, o.y2);
    if (o.B.c - o.A.c > 1) { // 단계를 건너뛰는 선 = 출발 띠 아래 틈으로
      const g = o.A.g || byId[o.e[0].from].gr, gy = lanes[g] ? lanes[g].top + lanes[g].h + BGAP / 2 : H0 + 6;
      const xa = X.L(o.A.c + 1), xb = X.R(o.B.c - 1), dx = (xa - x1) / 2, dx2 = (x2 - xb) / 2;
      return { ...o, w, dots, d: `M${x1} ${o.y1}C${x1 + dx} ${o.y1} ${xa - dx} ${gy} ${xa} ${gy}L${xb} ${gy}C${xb + dx2} ${gy} ${x2 - dx2} ${o.y2} ${x2} ${o.y2}`, pl: [...cubicPts(x1, o.y1, xa, gy, dx), ...cubicPts(xb, gy, x2, o.y2, dx2)] };
    }
    const dx = Math.max(12, (x2 - x1) / 2);
    return { ...o, w, dots, d: `M${x1} ${o.y1}C${x1 + dx} ${o.y1} ${x2 - dx} ${o.y2} ${x2} ${o.y2}`, pl: cubicPts(x1, o.y1, x2, o.y2, dx) };
  });
  return { boxes, boxOf, paths, lanes, H };
}
/** 띠 순서(D4): 실패 노드가 든 띠가 위 → 기본 펼침에서 교차가 적은 순(6가지). 기준 폭 1096에서 한 번만 정한다 */
function laneOrder(N, edges, groups) {
  const used = [...new Set(N.filter((n) => n.c > 0 && n.c < 4).map((n) => n.gr))];
  const base = [...new Set([...(groups || []).map((g) => g.id), ...used])].filter((k) => used.includes(k) && k !== COMMON).concat(used.includes(COMMON) ? [COMMON] : []);
  const perm = (a) => (a.length <= 1 ? [a] : a.flatMap((x, i) => perm([...a.slice(0, i), ...a.slice(i + 1)]).map((r) => [x, ...r])));
  const open = new Set(Object.values(cellsOf(N)).filter((cl) => cl.ids.some((id) => N.find((n) => n.id === id).state === "bad")).map((cl) => cl.key));
  const badG = N.find((n) => n.state === "bad" && n.gr)?.gr, X = xLayout(1096);
  let best = null;
  for (const GO of base.length <= 4 ? perm(base) : [base]) {
    const L = bLayout(N, edges, GO, open, X), k = (badG ? GO.indexOf(badG) * 1000 : 0) + crossings(L.paths.filter((p) => !p.same));
    if (!best || k < best.k) best = { k, GO, H: L.H };
  }
  return { GO: best.GO, open, H: best.H };
}

/** 응답 → 화면 모형: 노드(+ 단계 c · 담당 gr · 영향 화면), 인접, 단계 이름, 기준 날짜 */
function model(d) {
  const byId = Object.fromEntries(d.nodes.map((n) => [n.id, n]));
  const fwd = new Map(), back = new Map();
  const edges = (d.edges || []).filter((e) => byId[e.from] && byId[e.to] && e.from !== e.to);
  edges.forEach((e) => {
    fwd.set(e.from, [...(fwd.get(e.from) || []), e.to]);
    back.set(e.to, [...(back.get(e.to) || []), e.from]);
  });
  const N = d.nodes.map((n) => {
    const c = colOf(n);
    return { ...n, c, gr: c > 0 && c < 4 ? n.group || COMMON : null, scr: [...walk(n.id, fwd)].map((id) => byId[id]).filter((x) => x.kind === "screen") };
  });
  const idx = Object.fromEntries(N.map((n, i) => [n.id, i]));
  const label = Object.fromEntries((d.groups || []).map((g) => [g.id, g.label]));
  label[COMMON] = "공통";
  return { N, idx, byId, fwd, back, edges, label, stages: d.stages || [], ref: refDay(d), ...laneOrder(N, edges, d.groups) };
}

/* ── L-01 점검 띠(40): 실패 노드 ≥ 1 · Airflow ≠ ok · 카탈로그 오류. 한 줄, 넘치면 말줄임 ── */
function Check({ d, m, onPath, onOpen }) {
  const shell = useHvLink("badge-bad"); // footer `✖ 실패 n` 칩 hover(300ms) → 이 띠 링 `같은 실패`(18 §3.1)
  const bad = m.N.filter((n) => n.state === "bad").sort((p, q) => p.c - q.c);
  const air = d.sources?.airflow;
  const cat = d.sources?.catalog;
  if (!bad.length && (air ?? "ok") === "ok" && cat !== "error") return null;
  const n = bad[0];
  let body;
  if (n) {
    const t = failAt(n, m.ref);
    const scr = n.scr.map(screenName);
    body = (
      <>
        <span className="ln-g bad" aria-hidden="true">{BAD}</span>
        <span className="ln-bt"><b>{nameOf(n)} 실패</b>{t && <> · <span className="cl-num">{t}</span></>}
          {(n.reason || n.fields?.failed_task) && ` · ${n.reason || n.fields.failed_task}`}{bad.length > 1 && ` · 외 ${bad.length - 1}곳`}
          {` · 영향 화면 ${scr.join(" · ") || "없음"}`}</span>
        <span className="ln-act">
          <button type="button" className="ln-btn-g" onClick={() => onPath(n.id)}>경로 보기</button>
          <button type="button" className="ln-lnk" data-node={n.id} onClick={(e) => onOpen(n.id, e.currentTarget)}>상세 ›</button>
        </span>
      </>
    );
  } else if ((air ?? "ok") !== "ok") {
    const k = m.N.filter((x) => x.kind === "dag").length;
    body = (
      <>
        <span className="ln-g na" aria-hidden="true">—</span>
        <span className="ln-bt"><b>Airflow 확인 불가</b> · 연결 실패 · 수집 단계 {k}곳 상태 모름 · 저장 · 계산 단계는 DB 기준</span>
      </>
    );
  } else {
    body = (
      <>
        <span className="ln-g na" aria-hidden="true">—</span>
        <span className="ln-bt"><b>DB 카탈로그 확인 불가</b> · 저장 · 계산 단계 일부만 보임</span>
      </>
    );
  }
  return (
    <section className={`ln-card ln-band c1-12${shell && n ? " cl-link" : ""}`} aria-label="흐름 점검">
      {body}
      {shell && n && <span className="cl-cue" aria-hidden="true">같은 실패</span>}
    </section>
  );
}

/* ── L-02 지표 4칸(118): 수집 성공 · 최근 저장 · 계산 갱신 · 영향 화면 ── */
function KpiCell({ k, v, u, tail, aria, children }) {
  return (
    <section className="ln-card ln-kpi c3" role="group" aria-label={aria || k}>
      <div className="ln-ch"><span className="ln-kl">{k}</span></div>
      {children || (
        <>
          <div className="ln-kv">{v === "—" ? <span className="ln-na cl-num">—</span> : <><b className="cl-num">{v}</b>{u && <span className="ln-u">{u}</span>}</>}</div>
          <div className="ln-kt">{tail}</div>
        </>
      )}
    </section>
  );
}
function Kpis({ m }) {
  const { N, ref } = m;
  const { dags, reg, known, ok } = collectStats(N);
  const tables = N.filter((n) => n.kind === "table" && n.fields?.loaded_at).sort((p, q) => Date.parse(q.fields.loaded_at) - Date.parse(p.fields.loaded_at));
  const mvs = N.filter((n) => n.kind === "mv" && n.fields?.refreshed_at).sort((p, q) => Date.parse(q.fields.refreshed_at) - Date.parse(p.fields.refreshed_at));
  const screens = N.filter((n) => n.kind === "screen");
  const hit = screens.filter((n) => n.state === "up" || n.state === "bad");
  const t = tables[0], mv = mvs[0];
  const prod = t && N.find((n) => n.kind === "dag" && n.name === t.fields.producer);
  const tAt = t ? at(t.fields.loaded_at, ref) : "—", mvAt = mv ? at(mv.fields.refreshed_at, ref) : "—";
  return (
    <>
      <KpiCell k="수집 성공" v={known.length ? `${ok}/${reg.length}` : "—"} aria={known.length ? `수집 성공 ${ok} / ${reg.length}` : "수집 성공 확인 불가"}
        tail={!reg.length ? "정기 수집 없음" : known.length ? `정기 ${reg.length} · 수동 ${dags.length - reg.length} 제외` : "Airflow 확인 불가"} />
      <KpiCell k="최근 저장" v={tAt} aria={`최근 저장 ${tAt}`}
        tail={t ? `${prod ? nameOf(prod) : t.fields.producer || nameOf(t)}${t.fields.data_date ? ` · 기준일 ${md(t.fields.data_date)}` : ""}` : "기록 없음"} />
      <KpiCell k="계산 갱신" v={mvAt} aria={`계산 갱신 ${mvAt}`}
        tail={mv ? `MV ${mvs.length}${mv.fields.duration_s != null ? ` · 소요 ${dur(mv.fields.duration_s)}` : ""}` : "기록 없음"} />
      <KpiCell k="영향 화면" v={`${hit.length}`} u="곳" aria={`영향 화면 ${hit.length}곳, 화면 ${screens.length} 중`} tail={`화면 ${screens.length} 중`} />
    </>
  );
}

/** 요소 폭(ResizeObserver) */
function useWidth() {
  const [w, setW] = useState(0);
  const ro = useRef(null);
  const ref = useCallback((el) => {
    ro.current?.disconnect();
    if (!el) return;
    setW(el.clientWidth);
    ro.current = new ResizeObserver(() => setW(el.clientWidth));
    ro.current.observe(el);
  }, []);
  return [ref, w];
}

/* ── L-03 전체 흐름(가변, 그래프 H + 206) ── */
function nodeTip(n, m) {
  const f = n.fields || {}, q = qOf(n.state);
  const side = n.state === "bad" ? (n.reason || f.failed_task) : n.state === "up" ? "앞 단계 실패의 영향" : n.info;
  let rows;
  if (n.kind === "dag") rows = [["최근 실행", f.last_start ? `${at(f.last_start, m.ref)}${f.duration_s != null ? ` · ${dur(f.duration_s)}` : ""}` : "—"], ["일정", f.schedule ? `매일 ${f.schedule}` : "수동"], ["영향 화면", `${n.scr.length}`]];
  else if (n.kind === "table") rows = [["기준일", f.data_date ? md(f.data_date) : "—"], ["최근 갱신", at(f.loaded_at, m.ref) || "—"], ["행 수", f.rows != null ? won(f.rows) : "—"]];
  else if (n.c === 3) rows = [["종류", f.type || n.kind], ["최근 갱신", f.refreshed_at ? `${at(f.refreshed_at, m.ref)}${f.duration_s != null ? ` · ${dur(f.duration_s)}` : ""}` : "조회 때 계산"], ["영향 화면", `${n.scr.length}`]];
  else if (n.kind === "screen") rows = [["경로", f.path || "—"], ["입력", f.inputs != null ? `${f.inputs}` : "—"], ["영향", `${f.affected || 0}`]];
  else rows = [["종류", f.type || "—"], ["사용 수집", f.dags != null ? `${f.dags}` : "—"]];
  return (
    <>
      <TipHead chip={m.stages[n.c]}>{nameOf(n)}</TipHead>
      <TipHero side={side}><span className={`ln-g ${q.k} ln-tip-g`} aria-hidden="true">{q.g}</span> {q.t}</TipHero>
      {rows.map(([k, v]) => <TipRow key={k} k={k}>{v}</TipRow>)}
      <TipNote>{hasTech(n) ? `${full(n)} · ` : ""}클릭 · <kbd>Enter</kbd> 노드 상세</TipNote>
    </>
  );
}

/** 노드 둘째 줄 — 출처 = 역할 · 정보, 확인 불가 = 마지막 시각, 나머지 = 정보(시각 · 기준일 · 뷰 · 입력 수) */
const sub2 = (n) => (n.state === "unknown" || n.kind === "source" ? line2(n) : n.info || "");
const SUBS = ["API · 입력", "Airflow 작업", "테이블", "MV · 뷰 · 함수", "대시보드 화면"];

/** 묶음 상태 요약(R1 · Carbon): 심한 상태 둘까지 `✖ 1 · ◐ 4`, 문제가 없으면 많은 순 둘(`● 6` · `○ 2`) */
function sumOf(ids, byId) {
  const c = {};
  ids.forEach((id) => { const s = byId[id].state in SO ? byId[id].state : "unknown"; c[s] = (c[s] || 0) + 1; });
  const ks = Object.keys(c).sort((a, b) => SO[a] - SO[b]), bad = ks.filter((k) => k !== "ok" && k !== "man");
  return (bad.length ? bad : ks).slice(0, 2).map((k) => ({ s: k, n: c[k] }));
}
const worst = (ids, byId) => ids.map((id) => byId[id].state).sort((a, b) => (SO[a] ?? 3) - (SO[b] ?? 3))[0];
const CELL0 = 1000; // 묶음 상자 마크 키 = 1000 + 칸 번호(노드 키 = 노드 번호)
function cellTip(b, m) {
  const st = sumOf(b.ids, m.byId), w = qOf(worst(b.ids, m.byId));
  const mem = b.ids.slice().sort((p, q) => SO[m.byId[p].state] - SO[m.byId[q].state]);
  return (
    <>
      <TipHead chip={m.stages[b.c]}>{m.label[b.g] || b.g} {m.stages[b.c]} {b.ids.length}</TipHead>
      <TipHero side={st.map((x) => `${qOf(x.s).t} ${x.n}`).join(" · ")}><span className={`ln-g ${w.k} ln-tip-g`} aria-hidden="true">{w.g}</span> {w.t}</TipHero>
      {mem.slice(0, 3).map((id) => { const n = m.byId[id]; return <TipRow key={id} k={<><G s={n.state} /> {nameOf(n)}</>}>{sub2(n) || "—"}</TipRow>; })}
      {mem.length > 3 && <TipRow k="그 밖">{`${mem.length - 3}곳`}</TipRow>}
      <TipNote>클릭 · <kbd>Enter</kbd> {b.open ? "접기" : "펼치기"}</TipNote>
    </>
  );
}

function Graph({ m, stage, setStage, sel, onNode, graphRef }) {
  const { N, edges, stages, byId } = m;
  const [wRef, w] = useWidth();
  const X = useMemo(() => (w > 0 ? xLayout(w) : null), [w]);
  // 펼침 = 기본(실패 칸) ⊕ 사용자가 누른 칸
  const [tog, setTog] = useState(() => new Set());
  const open = useMemo(() => { const s = new Set(m.open); tog.forEach((k) => (s.has(k) ? s.delete(k) : s.add(k))); return s; }, [m.open, tog]);
  const toggle = (key) => setTog((t) => { const s = new Set(t); if (s.has(key)) s.delete(key); else s.add(key); return s; });
  const L = useMemo(() => (X ? bLayout(N, edges, m.GO, open, X) : null), [N, edges, m.GO, open, X]);
  const cells = useMemo(() => (L ? L.boxes.filter((b) => b.k === "cell") : []), [L]);
  const [preview, setPreview] = useState(-1);
  // 마크 = 보이는 노드(번호) + 접힌 묶음(1000 + 칸 번호). 키보드 순서: 열 → 위에서 아래
  const items = useMemo(() => {
    if (!L) return [];
    const out = L.boxes.filter((b) => b.k === "node").map((b) => ({ k: m.idx[b.id], c: b.c, y: b.y }));
    cells.forEach((b, j) => out.push({ k: CELL0 + j, c: b.c, y: b.y, open: b.open }));
    return out.filter((x) => !x.open).sort((a, b) => a.c - b.c || a.y - b.y);
  }, [L, cells, m.idx]);
  const keys = useMemo(() => items.map((x) => x.k), [items]);
  const pos = useMemo(() => Object.fromEntries(items.map((x) => [x.k, x])), [items]);
  const idsOf = (k) => (k >= CELL0 ? cells[k - CELL0]?.ids || [] : N[k] ? [N[k].id] : []);
  const nav = (k, key) => {
    const me = pos[k];
    if (!me) return undefined;
    if (key === "ArrowUp" || key === "ArrowDown") {
      const col = items.filter((x) => x.c === me.c), j = col.findIndex((x) => x.k === k) + (key === "ArrowDown" ? 1 : -1);
      return col[Math.max(0, Math.min(col.length - 1, j))].k;
    }
    if (key === "ArrowLeft" || key === "ArrowRight") {
      const s = key === "ArrowRight" ? 1 : -1;
      for (let c = me.c + s; c >= 0 && c <= 4; c += s) {
        const col = items.filter((x) => x.c === c);
        if (col.length) return col.reduce((b, x) => (Math.abs(x.y - me.y) < Math.abs(b.y - me.y) ? x : b)).k;
      }
      return k;
    }
    return undefined;
  };
  const mk = useMarks("data-n", {
    keys, nav, place: "beside",
    tip: (k) => (k >= CELL0 ? (cells[k - CELL0] ? cellTip(cells[k - CELL0], m) : null) : N[k] ? nodeTip(N[k], m) : null),
    say: (k) => {
      if (k >= CELL0) { const b = cells[k - CELL0]; return b ? `${stages[b.c]} ${m.label[b.g] || b.g} 묶음 ${b.ids.length}개, ${sumOf(b.ids, byId).map((x) => `${qOf(x.s).t} ${x.n}`).join(", ")}, ${b.open ? "펼침" : "접힘"}` : ""; }
      const n = N[k]; return `${stages[n.c]} ${nameOf(n)}, ${qOf(n.state).t}, 앞 ${walk(n.id, m.back).size} · 뒤 ${walk(n.id, m.fwd).size}`;
    },
    onLink: (k) => setPreview(k),
  });
  const focus = preview >= 0 ? idsOf(preview) : sel ? [sel] : [];
  const fKey = focus.join("|");
  const path = useMemo(() => {
    if (!fKey) return null;
    const ids = fKey.split("|"), up = new Set(), down = new Set();
    ids.forEach((id) => { walk(id, m.back).forEach((x) => up.add(x)); walk(id, m.fwd).forEach((x) => down.add(x)); });
    const me = new Set(ids);
    return { me, up, down, on: new Set([...ids, ...up, ...down]) };
  }, [fKey, m]);
  const edgeOn = (e) => !!path && (((path.me.has(e.from) || path.down.has(e.from)) && path.down.has(e.to)) || (path.up.has(e.from) && (path.me.has(e.to) || path.up.has(e.to))));

  const onKeyDown = (e) => {
    if (e.key === "Enter" && e.target === e.currentTarget && mk.cur != null) {
      e.preventDefault();
      if (mk.cur >= CELL0) { const b = cells[mk.cur - CELL0]; if (b) toggle(b.key); } else if (N[mk.cur]) onNode(N[mk.cur].id, e.currentTarget);
      return;
    }
    mk.host.onKeyDown(e);
  };
  const probOf = (c) => {
    const col = N.filter((n) => n.c === c), p = col.filter((n) => isProb(n.state)).length;
    return { n: col.length, p, bad: col.some((n) => n.state === "bad") };
  };
  // 기본(자동 펼침만) 높이를 로딩 틀 높이로 저장(G9 — 사용자 펼침은 저장하지 않는다)
  useEffect(() => { try { localStorage.setItem(GH_KEY, String(m.H)); } catch { /* 저장 실패는 무시 */ } }, [m.H]);
  const lanes = m.GO;
  const cnt = (k) => N.filter((n) => n.gr === k).length;
  const H = L?.H || m.H;

  return (
    <section className="ln-card c1-12" ref={graphRef} aria-labelledby="ln-g-h">
      <div className="ln-ch">
        <h2 id="ln-g-h">전체 흐름</h2><InfoTip term="flow" />
        <span className="ln-sub cl-num">단계 {stages.length} · 담당 {lanes.filter((k) => k !== COMMON).length} · 노드 {N.length} · 연결 {edges.length}</span>
      </div>
      <div className="ln-scroll" ref={wRef}>
        {X && L && (
          <div className="ln-canvas" style={{ width: X.W }}>
            <div className="ln-zones" role="group" aria-label="담당 시스템">
              {[[0, X.TX[0], X.TW(0)], [1, X.TX[1], X.TW(1)], [2, X.TX[2], X.TW(2) + GAP + X.TW(3)], [4, X.TX[4], X.TW(4)]].map(([c, x, zw]) => (
                <div key={c} style={{ left: x, width: zw }}><span>{OWNER[c]}</span><i aria-hidden="true" /></div>
              ))}
            </div>
            <div className="ln-steps" role="group" aria-label="단계, 단계별 상태 표 범위">
              {stages.map((s, c) => {
                const x = probOf(c);
                return (
                  <Fragment key={c}>
                    <button type="button" className="ln-step" aria-pressed={stage === c} style={{ left: X.TX[c], width: X.TW(c) }} onClick={() => setStage(c)}>
                      <span className="ln-step-1">
                        <span className="ln-step-n cl-num" aria-hidden="true">{c + 1}</span>
                        <span className="ln-step-l">{s}</span>
                        <span className="ln-step-c cl-num">{x.n}</span>
                        {x.p > 0 && <span className={`ln-step-i ln-g ${x.bad ? "bad" : "part"}`}><span aria-hidden="true">{x.bad ? BAD : "◐"}</span> <span className="cl-num">{x.p}</span><span className="sr-only">문제</span></span>}
                      </span>
                      <span className="ln-step-2">{SUBS[c]}</span>
                    </button>
                    {c < stages.length - 1 && <span className="ln-chev" aria-hidden="true" style={{ left: X.TX[c] + X.TW(c), width: GAP }}>›</span>}
                  </Fragment>
                );
              })}
            </div>
            <div className={`ln-gw${path ? " is-path" : ""}`} ref={mk.host.ref} style={{ height: H }} tabIndex={0} onKeyDown={onKeyDown} onBlur={mk.host.onBlur}
              role="group" aria-roledescription="흐름 그래프"
              aria-label={`전체 흐름, 노드 ${N.length}, 단계 ${stages.join(" · ")}, 수집 · 저장 · 계산 담당별 묶음`} aria-description="화살표 노드 이동, Enter 노드 상세 · 묶음 펼치기"
              onClick={(e) => {
                const t = e.target.closest?.("[data-cell]");
                if (t) { toggle(t.dataset.cell); return; }
                const el = e.target.closest?.("[data-n]");
                if (el && +el.dataset.n < CELL0) onNode(N[+el.dataset.n].id, e.currentTarget);
              }}>
              {lanes.map((k) => (
                <Fragment key={k}>
                  <div className="ln-band-l" aria-hidden="true" style={{ top: L.lanes[k].top, height: L.lanes[k].h, width: GUT - 8, color: k === COMMON ? "var(--muted)" : gKey(k) }}>
                    <span>{m.label[k] || k}</span><span className="cl-num">{cnt(k)}개</span>
                  </div>
                  <div aria-hidden="true" className={`ln-lane${k === COMMON ? " ln-lane-c" : ""}`}
                    style={{ left: X.TX[1], top: L.lanes[k].top, width: X.TX[3] + X.TW(3) - X.TX[1], height: L.lanes[k].h, "--gk": gKey(k === COMMON ? null : k), "--gb": gBg(k === COMMON ? null : k) }} />
                </Fragment>
              ))}
              <div aria-hidden="true" className="ln-frame" style={{ left: X.TX[stage], width: X.TW(stage), height: stage === 0 || stage === 4 ? H : Math.max(...lanes.map((k) => L.lanes[k].top + L.lanes[k].h)) }} />
              <svg className="ln-edges" width={X.W} height={H} aria-hidden="true">
                <g className="ln-e-base">
                  {L.paths.filter((p) => !p.same && !p.e.some(edgeOn)).map((p, i) => <path key={i} d={p.d} className={`ln-e${p.ref ? " ref" : ""}`} style={p.w > 1.25 ? { strokeWidth: p.w } : undefined} />)}
                  <path d={L.paths.filter((p) => !p.same && !p.e.some(edgeOn)).map((p) => p.dots).join("")} className="ln-e-dot" />
                </g>
                {L.paths.filter((p) => p.e.some(edgeOn)).map((p, i) => <path key={i} d={p.d} className={`ln-e on${p.ref ? " ref" : ""}`} style={p.w > 2 ? { strokeWidth: p.w } : undefined} />)}
                <path d={L.paths.filter((p) => p.e.some(edgeOn)).map((p) => p.dots).join("")} className="ln-e-dot on" />
              </svg>
              {cells.map((b, j) => {
                const st = sumOf(b.ids, byId), wq = worst(b.ids, byId), on = path && b.ids.some((id) => path.on.has(id));
                const head = (
                  <span className="ln-gb-1">
                    <span className="ln-gb-n">{m.label[b.g] || b.g} {stages[b.c]}</span><span className="ln-gb-c cl-num">{b.ids.length}</span>
                    <span className="ln-gb-s">{st.map((x) => <span key={x.s} className={`ln-g ${qOf(x.s).k}`}><span aria-hidden="true">{qOf(x.s).g}</span> <span className="cl-num">{x.n}</span><span className="sr-only">{qOf(x.s).t}</span></span>)}</span>
                  </span>
                );
                const style = { left: b.x, top: b.y, width: b.w, height: b.h, "--gk": gKey(b.g === COMMON ? null : b.g) };
                if (b.open) {
                  return (
                    <div key={b.key} className="ln-gbo" style={style}>
                      <button type="button" className="ln-gbo-h" data-cell={b.key} aria-expanded="true" aria-label={`${m.label[b.g] || b.g} ${stages[b.c]} ${b.ids.length}개`}>{head}</button>
                    </div>
                  );
                }
                const cls = ["ln-gb", on && "on", path && b.ids.some((id) => path.me.has(id)) && "me", mk.on(CELL0 + j) && "hv-me"].filter(Boolean).join(" ");
                return (
                  <button key={b.key} type="button" className={cls} data-n={CELL0 + j} data-cell={b.key} data-q={wq} aria-expanded="false" style={style}
                    aria-label={`${m.label[b.g] || b.g} ${stages[b.c]} ${b.ids.length}개, ${st.map((x) => `${qOf(x.s).t} ${x.n}`).join(", ")}`}>
                    {head}
                    <span className="ln-gb-2">{b.ids.map((id) => nameOf(byId[id])).join(" · ")}</span>
                  </button>
                );
              })}
              {L.boxes.filter((b) => b.k === "node").map((b) => {
                const i = m.idx[b.id], n = N[i], q = qOf(n.state), s2 = sub2(n);
                const cls = ["ln-nd", path?.on.has(n.id) && "on", path?.me.has(n.id) && "me", mk.on(i) && "hv-me"].filter(Boolean).join(" ");
                return (
                  <div key={n.id} className={cls} data-n={i} data-node={n.id} data-q={n.state} aria-current={n.id === sel ? "true" : undefined}
                    style={{ left: b.x, top: b.y, width: b.w }}>
                    <span className={`ln-g ${q.k}`} aria-hidden="true">{q.g}</span>
                    <span className="ln-txt"><span className="ln-t">{nameOf(n)}</span>{s2 && <span className="ln-t2">{s2}</span>}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
      <div className="ln-legend" aria-hidden="true">
        <div>
          <span className="ln-lg-h">담당</span>
          {lanes.filter((k) => k !== COMMON).map((k) => (
            <span key={k} className="ln-lg-g" style={{ color: gKey(k), "--gk": gKey(k), "--gb": gBg(k) }}><i />{m.label[k] || k}</span>
          ))}
          {lanes.includes(COMMON) && <span>공통</span>}
        </div>
        <div>
          <span className="ln-lg-h">상태</span>
          {["ok", "late", "bad", "man", "unknown"].map((s) => <span key={s}><G s={s} />{s === "late" ? "지연 · 이전 단계 영향" : qOf(s).t}</span>)}
        </div>
        <div>
          <span className="ln-lg-h">선</span>
          <span><svg width="24" height="6"><line x1="1" y1="3" x2="23" y2="3" className="ln-e" /></svg>수집 · 저장</span>
          <span><svg width="24" height="6"><line x1="1" y1="3" x2="23" y2="3" className="ln-e ref" /></svg>참조</span>
          <span><svg width="24" height="8"><line x1="1" y1="4" x2="23" y2="4" className="ln-e" style={{ strokeWidth: 3 }} /></svg>선 굵기 · 묶인 연결 수</span>
          <span><svg width="24" height="6"><line x1="1" y1="3" x2="23" y2="3" className="ln-e on" /></svg>선택 경로</span>
        </div>
      </div>
      {mk.tip}{mk.live}
    </section>
  );
}


/* ── L-04 단계별 상태(가변) ── */
const COLS = {
  0: [["종류", (n) => n.fields?.type || "—"], ["사용 수집", (n) => (n.fields?.dags != null ? `${n.fields.dags}` : "—"), "r"]],
  1: [["일정", (n) => n.fields?.schedule || "수동", "r"],
    ["최근 실행", (n, r) => (n.fields?.last_start ? `${at(n.fields.last_start, r)}${n.fields.duration_s != null ? ` · ${dur(n.fields.duration_s)}` : ""}` : "—"), "r"],
    ["14일 실행", (n) => (n.fields?.runs_14d != null ? `${n.fields.runs_14d}회` : "—"), "r"],
    ["실패 태스크", (n) => n.fields?.failed_task || "—"]],
  2: [["기준일", (n, r) => { const v = n.fields?.data_date; return !v ? "—" : r && v > r ? `~${v.slice(2).replace(/-/g, ".")}` : md(v); }, "r"],
    ["최근 갱신", (n, r) => at(n.fields?.loaded_at, r) || "—", "r"], ["행 수", (n) => (n.fields?.rows != null ? won(n.fields.rows) : "—"), "r"]],
  3: [["종류", (n) => n.fields?.type || "—"],
    ["최근 갱신", (n, r) => (n.fields?.refreshed_at ? `${at(n.fields.refreshed_at, r)}${n.fields.duration_s != null ? ` · ${dur(n.fields.duration_s)}` : ""}` : "조회 때 계산"), "r"],
    ["행 수", (n) => (n.fields?.rows != null ? won(n.fields.rows) : "—"), "r"]],
  4: [["경로", (n) => n.fields?.path || "—"], ["입력", (n) => (n.fields?.inputs != null ? `${n.fields.inputs}` : "—"), "r"]],
};
/** 노드 상세 창 칸 [머리, 정렬, (fields, ref) → [값, 꼬리]] */
const DRAWER_COLS = {
  0: [["종류", "l", (f) => [f.type]], ["사용 수집", "r", (f) => [f.dags != null ? `${f.dags}` : null]]],
  1: [["일정", "r", (f) => [f.schedule || "수동"]], ["최근 실행", "r", (f, r) => [at(f.last_start, r), f.duration_s != null ? ` · ${dur(f.duration_s)}` : ""]],
    ["14일 실행", "r", (f) => [f.runs_14d != null ? `${f.runs_14d}회` : null]], ["실패 태스크", "l", (f) => [f.failed_task]]],
  2: [["기준일", "r", (f) => [f.data_date ? md(f.data_date) : null]], ["최근 갱신", "r", (f, r) => [at(f.loaded_at, r)]],
    ["행 수", "r", (f) => [f.rows != null ? won(f.rows) : null]], ["이번 적재", "r", (f) => [f.last_rows != null ? `${won(f.last_rows)}행` : null]], ["수집 작업", "l", (f) => [f.producer]]],
  3: [["종류", "l", (f) => [f.type]], ["기준일", "r", (f) => [f.data_date ? md(f.data_date) : null]],
    ["최근 갱신", "r", (f, r) => [at(f.refreshed_at, r), f.duration_s != null ? ` · ${dur(f.duration_s)}` : ""]], ["행 수", "r", (f) => [f.rows != null ? won(f.rows) : null]]],
  4: [["경로", "l", (f) => [f.path]], ["입력", "r", (f) => [f.inputs != null ? `${f.inputs}` : null]],
    ["영향", "r", (f) => [f.affected ? `${f.affected}` : f.inputs != null ? "0" : null]]],
};

/** 14일 칸 툴팁(틀 A) — 그날 실행은 노드 상세(실행 이력 5건)에서 찾는다 */
function DayTip({ n, day, v }) {
  const q = useLineageNode(n.id, { retry: false, staleTime: 5 * 60e3 });
  const x = dayOf(v);
  const run = q.data?.runs?.find((r) => kst(r.start)?.d === day);
  return (
    <>
      <TipHead chip={md(day)}>{nameOf(n)}</TipHead>
      <TipHero>{x.g && <span className={`ln-g ${x.k === "none" ? "na" : x.k} ln-tip-g`} aria-hidden="true">{x.g}</span>}{x.g ? " " : ""}{x.t}</TipHero>
      {run ? (
        <>
          <TipRow k="시작">{kst(run.start)?.hm || "—"}</TipRow>
          <TipRow k="끝">{kst(run.end)?.hm || "—"}</TipRow>
          <TipRow k="방식">{RUN_TYPE[run.run_type] || run.run_type || "—"}</TipRow>
        </>
      ) : <TipRow k="기록">{v == null ? "실행 없음" : q.isLoading ? "불러오는 중" : "실행 이력 5건 밖"}</TipRow>}
      <TipNote>{n.kind === "table" ? "그날 이 표에 적재가 있었는지 본다." : "그날 이 수집의 마지막 실행 결과다."}</TipNote>
    </>
  );
}

function StageTable({ d, m, stage }) {
  const { N, ref, stages, label } = m;
  const days = d.days || [];
  const rows = useMemo(() => N.filter((n) => n.c === stage)
    .sort((a, b) => (SO[a.state] ?? 9) - (SO[b.state] ?? 9) || (a.gr || "").localeCompare(b.gr || "") || nameOf(a).localeCompare(nameOf(b), "ko")), [N, stage]);
  const hasStrip = rows.some((n) => n.history?.some((v) => v != null));
  const cols = COLS[stage] || [];
  const prob = rows.filter((n) => SO[n.state] <= 2).length;
  const banded = stage > 0 && stage < 4;
  const D = days.length;
  const keys = useMemo(() => (hasStrip ? rows.flatMap((n, r) => (n.history?.some((v) => v != null) ? days.map((_, i) => r * 100 + i) : [])) : []), [rows, hasStrip, days]);
  const nav = (k, key) => {
    const r = Math.floor(k / 100), i = k % 100;
    if (key === "ArrowLeft") return r * 100 + Math.max(0, i - 1);
    if (key === "ArrowRight") return r * 100 + Math.min(D - 1, i + 1);
    if (key === "ArrowUp" || key === "ArrowDown") {
      const rs = [...new Set(keys.map((x) => Math.floor(x / 100)))], j = rs.indexOf(r) + (key === "ArrowDown" ? 1 : -1);
      return rs[Math.max(0, Math.min(rs.length - 1, j))] * 100 + i;
    }
    return undefined;
  };
  const mk = useMarks("data-d", {
    keys, nav, place: "beside",
    tip: (k) => { const n = rows[Math.floor(k / 100)], i = k % 100; return n ? <DayTip key={`${n.id}${i}`} n={n} day={days[i]} v={n.history?.[i]} /> : null; },
    say: (k) => { const n = rows[Math.floor(k / 100)], i = k % 100; return n ? `${nameOf(n)} ${md(days[i])} ${dayOf(n.history?.[i]).t}` : ""; },
  });
  return (
    <section className="ln-card c1-12" aria-labelledby="ln-t-h">
      <div className="ln-ch">
        <h2 id="ln-t-h">단계별 상태</h2>
        <span className="ln-sub">{stages[stage]} {rows.length}{prob ? ` · 문제 ${prob}` : ""} · 문제 행 위</span>
        {hasStrip && D > 0 && (
          <span className="ln-slg" aria-hidden="true">
            <span className="cl-num">14일 {md(days[0])}–{md(days[D - 1])}</span>
            <span><span className="ln-strip"><i data-k="ok" /></span>정상</span>
            <span><span className="ln-strip"><i data-k="man">○</i></span>수동</span>
            <span><span className="ln-strip"><i data-k="bad">{BAD}</i></span>실패</span>
            <span><span className="ln-strip"><i data-k="none" /></span>미실행</span>
          </span>
        )}
      </div>
      {!rows.length ? <EmptyState title={`${stages[stage] || "단계"} 없음`} /> : (
        <div className="ln-tscroll" {...(hasStrip ? { ...mk.host, "aria-label": `${stages[stage]} 단계 14일 기록`, "aria-description": "화살표 날짜 · 행 이동" } : {})}>
          <table className="ln-tb">
            <caption className="sr-only">{stages[stage]} 단계 노드 상태</caption>
            <thead><tr>
              <th scope="col">상태</th><th scope="col">{stage === 4 ? "화면" : "이름"}</th>
              {banded && <th scope="col">담당</th>}
              {cols.map(([h, , r]) => <th key={h} scope="col" className={r || undefined}>{h}</th>)}
              {hasStrip && <th scope="col">14일 기록</th>}
              <th scope="col" className="r">영향 화면</th>
            </tr></thead>
            <tbody>
              {rows.map((n, r) => {
                const q = qOf(n.state);
                return (
                  <tr key={n.id} className={SO[n.state] <= 2 ? "prob" : undefined}>
                    <td><span className="ln-stt"><G s={n.state} />{q.t}</span></td>
                    <td><span className="ln-nm">{nameOf(n)}</span>{hasTech(n) && <> <span className="ln-tech">{full(n)}</span></>}</td>
                    {banded && <td>{label[n.gr] || "공통"}</td>}
                    {cols.map(([h, fn, al]) => <td key={h} className={`${al || ""} n`}>{fn(n, ref)}</td>)}
                    {hasStrip && (
                      <td>{n.history?.some((v) => v != null) ? (
                        <span className="ln-strip" role="img" aria-label={`14일 기록, 문제 ${n.history.filter((v) => v === "bad" || v === "late" || v === "up").length}일`}>
                          {n.history.map((v, i) => { const x = dayOf(v); return <i key={i} data-k={x.k} data-d={r * 100 + i} className={mk.on(r * 100 + i) ? "hv-me" : undefined}>{x.g}</i>; })}
                        </span>
                      ) : <span className="ln-mut">—</span>}</td>
                    )}
                    <td className="r n">{n.kind === "screen" ? (n.state === "up" || n.state === "bad" ? "영향" : "—") : n.scr.length}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {mk.tip}{mk.live}
    </section>
  );
}

/** 노드 이름 — 흐린 접두어 + 기술 이름(화면 노드는 새 화면 이름) */
const Name = ({ n }) => (n.kind === "screen" ? nameOf(n) : <><span className="ln-pre">{n.prefix}</span>{n.name}</>);

/** 14일 칸 줄(노드 상세 창) */
function Strip({ history, days, big }) {
  if (!history?.some((v) => v != null)) return null;
  const bad = history.filter((v) => v === "bad" || v === "late" || v === "up").length;
  return (
    <div className={`ln-strip${big ? " ln-strip-big" : ""}`} role="img" aria-label={`14일 기록, 문제 ${bad}일`}>
      {history.map((v, i) => { const x = dayOf(v); return <i key={i} data-k={x.k} aria-label={`${days?.[i] ? md(days[i]) : ""} ${x.t}`}>{x.g}</i>; })}
    </div>
  );
}

/** 노드 상세 창(O2b, D) — 머리는 그래프 노드, 본문은 /lineage/nodes/{id}. 비모달: Esc · 본문 바깥 클릭으로 닫힘(overlay.jsx) */
function NodeDrawer({ id, d, m, onClose, onReplaced, onPick, onPath }) {
  const q = useLineageNode(id, { retry: (k, e) => e?.status !== 404 && k < 2 });
  const ref = useRef(null);
  const titleRef = useRef(null);
  const tid = useId();
  const det = q.data;
  const n = det?.node || m.byId[id];
  const air = useManualEntry({ enabled: !!det?.airflow_path }).data?.airflow_ui;

  // 오버레이 공통(X-08): 열면 제목으로 초점. 초점 복귀는 Lineage 가 연 자리로 한다
  useOverlay("D", { ref, onClose, onReplaced, initialFocus: titleRef });
  useEffect(() => { titleRef.current?.focus({ preventScroll: true }); }, [id]);

  const ref0 = m.ref;
  const c = n ? colOf(n) : 0;
  const qq = n ? qOf(n.state) : Q.unknown;
  const f = n?.fields || {};
  const label = Object.fromEntries((d.groups || []).map((g) => [g.id, g.label]));
  const t = n?.state === "bad" && failAt(n, ref0);
  const cells = n ? (DRAWER_COLS[c] || []).map(([h, , fn]) => { const [v, tail] = fn(f, ref0); return [h, v, tail]; }).filter(([, v]) => v != null && v !== "") : [];
  const hist = n?.history || [];
  const okN = hist.filter((v) => v === "ok").length, badN = hist.filter((v) => v === "bad").length;
  const near = (ids) => {
    const by = new Map();
    (ids || []).map((x) => m.byId[x]).filter(Boolean).forEach((x) => { const k = colOf(x); by.set(k, [...(by.get(k) || []), x]); });
    return [...by.entries()].sort((p, q2) => p[0] - q2[0]);
  };
  const screenName = (p) => { const x = d.nodes.find((y) => y.kind === "screen" && y.fields?.path === p); return x ? nameOf(x) : routeOf(p)?.name || p; };
  const list = (title, ids) => {
    const g = near(ids);
    return (
      <div className="ln-dr-near">
        <h3>{title}</h3>
        {!g.length && <p className="ln-dr-none">없음</p>}
        {g.map(([k, a]) => (
          <Fragment key={k}>
            <div className="ln-dr-st">{m.stages[k]}</div>
            {a.map((x) => (
              <button key={x.id} type="button" className="ln-dr-link" onClick={() => onPick(x.id)}>
                <i aria-hidden="true" style={{ color: qOf(x.state).c }}>{qOf(x.state).g}</i>
                <span><span className="ln-n1">{nameOf(x)}</span><span className="ln-n2">{x.kind === "screen" || x.kind === "source" ? line2(x) : full(x)}</span></span>
              </button>
            ))}
          </Fragment>
        ))}
      </div>
    );
  };

  return (
    <div className="hd-drawer ln-dr ov-d" role="dialog" aria-labelledby={tid} ref={ref}>
      <div className="hd-head">
        <div className="hd-titles ln-dr-titles">
          {n && (
            <div className="ln-dr-chips">
              <span className="ln-chip">{m.stages[c]}</span>
              {n.group && <span className="ln-gchip" style={{ "--gk": gKey(n.group), "--gb": gBg(n.group) }}>{label[n.group] || n.group}</span>}
              <span className="ln-dr-own">{n.role ? `${n.role} · ` : ""}담당 {OWNER[c]}{c === 1 ? ` · ${f.schedule ? `매일 ${f.schedule}` : "수동"}` : ""}</span>
            </div>
          )}
          <h2 id={tid} ref={titleRef} tabIndex={-1}>{n ? <Name n={n} /> : id}</h2>
          {n && (
            <div className="ln-dr-state">
              <span className="ln-pill" data-q={n.state}><span aria-hidden="true" style={{ color: qq.c }}>{qq.g}</span>{qq.t}{t ? <> · <span className="cl-num">{t}</span></> : null}</span>
              {n.reason && <span className="ln-dr-why">{n.reason}</span>}
            </div>
          )}
        </div>
        <button type="button" className="hd-x" aria-label="닫기" onClick={onClose}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      </div>
      <div className="hd-body ln-dr-body">
        {cells.length > 0 && (
          <dl className="ln-dr-kpis">
            {cells.map(([h, v, tail]) => <div key={h}><dt>{h}</dt><dd className={String(v).length > 12 ? "ln-dr-long" : "cl-num"}>{v}</dd>{tail && <dd className="ln-dr-k2">{tail.replace(/^ · /, "")}</dd>}</div>)}
          </dl>
        )}
        {hist.some((v) => v != null) && (
          <section className="ln-dr-sec">
            <div className="ln-dr-sech"><h3>14일 기록</h3><span>{[okN && `성공 ${okN}`, badN && `실패 ${badN}`].filter(Boolean).join(" · ")}</span></div>
            <Strip history={hist} days={d.days} big />
            {d.days?.length > 0 && <div className="ln-dr-axis cl-num"><span>{md(d.days[0])}</span><span>{md(d.days[Math.floor(d.days.length / 2)])}</span><span>{md(d.days[d.days.length - 1])}</span></div>}
          </section>
        )}
        {q.isLoading ? <Loading /> : q.isError ? (q.error?.status === 404 ? <p className="hd-note">흐름에서 사라진 항목</p> : <Failed q={q} what="상세" />) : det && (
          <>
            {det.runs?.length > 0 && (
              <section className="ln-dr-sec">
                <h3>실행 이력</h3>
                <table className="ln-dr-runs">
                  <thead><tr><th scope="col">날짜</th><th scope="col">구분</th><th scope="col">결과</th><th scope="col">실패 태스크</th><th scope="col" className="cl-n">소요</th></tr></thead>
                  <tbody>
                    {det.runs.map((r, i) => {
                      const [k, txt] = RUN_STATE[r.state] || ["unknown", r.state || "—"];
                      const s = kst(r.start);
                      const t0 = Date.parse(r.start), t1 = Date.parse(r.end);
                      const sec = t1 >= t0 ? (t1 - t0) / 1e3 : null;
                      return (
                        <tr key={i}>
                          <td className="cl-num">{s ? `${md(s.d)} ${s.hm}` : "—"}</td>
                          <td>{RUN_TYPE[r.run_type] || r.run_type || "—"}</td>
                          <td><i aria-hidden="true" className="ln-g" style={{ color: qOf(k).c }}>{qOf(k).g}</i>{txt}</td>
                          <td>{r.failed_task || ""}</td>
                          <td className="cl-n cl-num">{dur(sec) || "—"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </section>
            )}
            <section className="ln-dr-two">
              {list("이전 단계", det.upstream)}
              {list("이후 단계", det.downstream)}
            </section>
            {det.screens?.length > 0 && (
              <section className="ln-dr-screens">
                <h3>영향 화면 {det.screens.length}</h3>
                <div>{det.screens.map((p) => <Link key={p} to={p}>{screenName(p)}</Link>)}</div>
              </section>
            )}
          </>
        )}
      </div>
      <div className={`ln-dr-foot${air && det?.airflow_path ? "" : " ln-desk"}`}>
        <button type="button" className="cl-btn-ghost ln-desk" onClick={onPath}>흐름 경로</button>
        {air && det?.airflow_path && (
          <>
            <a href={`${air.replace(/\/$/, "")}${det.airflow_path}`} target="_blank" rel="noreferrer">Airflow 상세</a>
            <span>내부망 전용</span>
          </>
        )}
      </div>
    </div>
  );
}


/** 화면 상태 틀(18 §4): 로딩 · 오류 · 빈 — 카드 높이는 최종 높이와 같다(G9) */
function Frame({ kind, q }) {
  if (kind === "empty") {
    return (
      <div className="ln-grid">
        <section className="ln-card c1-12" aria-labelledby="ln-e-h">
          <div className="ln-ch"><h2 id="ln-e-h">흐름</h2></div>
          <EmptyState title="흐름 정보 없음" body="Airflow · DB 카탈로그 연결 설정이 없다." />
        </section>
      </div>
    );
  }
  const err = kind === "error", gh = readGH() + GRAPH_CHROME;
  return (
    <div className="ln-grid" aria-busy={!err || undefined}>
      {["수집 성공", "최근 저장", "계산 갱신", "영향 화면"].map((k) => (
        <KpiCell key={k} k={k}>
          {err ? <div className="ln-kerr" role="alert"><b>흐름 불러오기 실패</b></div> : <Skeleton h={62} className="ln-kskel" />}
        </KpiCell>
      ))}
      <section className={`ln-card c1-12${err ? " ln-h480" : ""}`} style={err ? undefined : { height: gh }} aria-labelledby="ln-g-h">
        <div className="ln-ch"><h2 id="ln-g-h">전체 흐름</h2></div>
        {err ? <CardError what="흐름" q={q} className="ln-fill" /> : <Skeleton h={gh - 64} className="ln-mt8" />}
      </section>
      <section className="ln-card c1-12" aria-labelledby="ln-t-h">
        <div className="ln-ch"><h2 id="ln-t-h">단계별 상태</h2></div>
        {err ? <CardError what="흐름" q={q} className="ln-mt8" /> : <Skeleton rows={3} className="ln-mt8" />}
      </section>
    </div>
  );
}

export default function Lineage() {
  const q = useLineage();
  const d = q.data;
  const [sp] = useSearchParams();
  const loc = useLocation();
  const navigate = useNavigate();
  const nodeId = sp.get("node");
  const [stage, setStage] = useState(() => { const s = Number(sp.get("stage")); return Number.isInteger(s) && s >= 0 && s <= 4 && sp.has("stage") ? s : 1; });
  const [sel, setSel] = useState(nodeId);
  const graphRef = useRef(null);
  const opener = useRef(null);
  const prevNode = useRef(nodeId);
  const k = d && kst(d.generated_at);
  useHeadSub(k ? `확인 ${md(k.d)} ${k.hm}` : "");

  const m = useMemo(() => (d?.nodes?.length ? { ...model(d), groups: d.groups || [] } : null), [d]);

  useEffect(() => { if (nodeId) setSel(nodeId); }, [nodeId]);
  // 상세 창이 닫히면 연 자리로 초점 복귀
  useEffect(() => {
    const was = prevNode.current;
    prevNode.current = nodeId;
    if (!was || nodeId) return;
    const el = opener.current?.isConnected && opener.current.offsetParent !== null ? opener.current
      : [...document.querySelectorAll(`[data-node="${CSS.escape(was)}"]`)].find((x) => x.offsetParent !== null && x.tabIndex >= 0);
    el?.focus({ preventScroll: true });
    opener.current = null;
  }, [nodeId]);

  const setNode = useCallback((id, push) => {
    const n = new URLSearchParams(window.location.search);
    if (id) n.set("node", id); else n.delete("node");
    navigate({ search: `?${n}` }, { replace: !push, state: push ? { ...(loc.state || {}), node: true } : loc.state });
  }, [navigate, loc.state]);
  const open = useCallback((id, el) => {
    // 초점 복귀 대상은 처음 연 트리거(06 §3.2 D 교체) — 열린 채 다른 노드를 누르면 바꾸지 않는다
    if (!nodeId) opener.current = el || document.activeElement;
    setSel(id);
    setNode(id, !nodeId);
  }, [nodeId, setNode]);
  const close = useCallback(() => {
    if (loc.state?.node && window.history.state?.idx > 0) navigate(-1);
    else setNode(null, false);
  }, [loc.state, navigate, setNode]);
  /** 노드 누름 · Enter — 노드 상세 + 경로 고정, 고정된 노드를 다시 누르면 해제(18 §3.3) */
  const onNode = useCallback((id, el) => {
    if (sel === id) { setSel(null); if (nodeId) close(); return; }
    open(id, el);
  }, [sel, nodeId, open, close]);
  const showPath = (id) => {
    setSel(id);
    const n = m?.byId[id];
    if (n) setStage(colOf(n));
    graphRef.current?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "nearest" });
  };

  if (q.isLoading) return <Frame kind="loading" />;
  if (q.isError) return <Frame kind="error" q={q} />;
  if (!m) return <Frame kind="empty" />;
  return (
    <div className="ln-grid">
      <Check d={d} m={m} onPath={showPath} onOpen={open} />
      <Kpis m={m} />
      <Graph m={m} stage={stage} setStage={setStage} sel={sel && m.byId[sel] ? sel : null} onNode={onNode} graphRef={graphRef} />
      <StageTable d={d} m={m} stage={stage} />
      {nodeId && <NodeDrawer id={nodeId} d={d} m={m} onClose={close} onReplaced={() => setNode(null, false)} onPick={(id) => { setSel(id); setNode(id, false); }}
        onPath={() => { close(); showPath(nodeId); }} />}
    </div>
  );
}
