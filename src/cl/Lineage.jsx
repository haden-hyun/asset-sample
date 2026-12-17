/* 관리 › 데이터 흐름 `/data/lineage` — 18-data-lineage.md(시안 assets/data-lineage.html). /lineage/graph · /lineage/nodes/{id}
   L-01 점검 띠(실패 · 확인 불가 때만, 40) · L-02 지표 4칸(118) · L-03 전체 흐름(480: 단계 머리 28 + 그래프 380) · L-04 단계별 상태(가변)
   · O2b 노드 상세 창(?node=<id>, 06 §5). 노드 이름 = 역할(한글, 18 §8 #1 A). 실패 = ✖︎(▲ 는 손익 전용, 03 §2-2).
   hover(03 §4, E): 노드 · 14일 칸 = 데이터 마크(머무름 200ms, 틀 A 옆), 경로 강조 = 툴팁 250ms 뒤 연동, 클릭 · Enter = 노드 상세 + 경로 고정. */
import { Fragment, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useLineage, useLineageNode, useManualEntry } from "../lib/queries.js";
import { Failed, Loading, useHeadSub } from "./Shell.jsx";
import { CardError, EmptyState, Skeleton } from "./parts.jsx";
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

/* ── 배치(18 §3.3): 5열 폭 비율 15 · 21 · 22 · 25 · 17%, 열 간격 28. 수집 · 저장 · 계산은 담당 띠(응답 groups 순서), 노드 20 · 행 22 · 띠 사이 12.
   출처 · 화면 열은 전체 높이에 고르게, 띠 안은 앞 단계 이웃 y 평균(무게중심)으로 2회 정렬 ── */
const PITCH = 22, NH = 20, LGAP = 12, GUT = 28, FR = [0.15, 0.21, 0.22, 0.25, 0.17];
function layout(N, back, groups, W) {
  const usable = W - GUT * 4;
  const CW = FR.map((f) => Math.floor(usable * f)), CX = [];
  CW.reduce((x, w, i) => { CX[i] = x; return x + w + GUT; }, 0);
  const banded = (n) => n.c > 0 && n.c < 4;
  const order = [...(groups || []).map((g) => g.id), ...N.filter(banded).map((n) => n.gr)];
  const lanes = [...new Set(order)].filter((k) => N.some((n) => banded(n) && n.gr === k));
  const rows = Object.fromEntries(lanes.map((k) => [k, Math.max(...[1, 2, 3].map((c) => N.filter((n) => n.c === c && n.gr === k).length))]));
  const LT = {};
  let y = 0;
  lanes.forEach((k) => { LT[k] = { top: y, h: rows[k] * PITCH }; y += rows[k] * PITCH + LGAP; });
  const H = Math.max(NH, y - LGAP), pos = {};
  [0, 4].forEach((c) => {
    const col = N.filter((n) => n.c === c), slot = H / Math.max(1, col.length);
    col.forEach((n, i) => { pos[n.id] = { c, y: Math.round(slot * i + (slot - NH) / 2) }; });
  });
  [1, 2, 3].forEach((c) => lanes.forEach((k) => N.filter((n) => n.c === c && n.gr === k).forEach((n, i) => { pos[n.id] = { c, y: LT[k].top + i * PITCH }; })));
  for (let pass = 0; pass < 2; pass++) {
    [1, 2, 3, 4].forEach((c) => {
      (c === 4 ? [null] : lanes).forEach((k) => {
        const col = N.filter((n) => n.c === c && (c === 4 || n.gr === k));
        const bc = (n) => {
          const nb = (back.get(n.id) || []).filter((x) => pos[x] && pos[x].c < c);
          return nb.length ? nb.reduce((a, x) => a + pos[x].y, 0) / nb.length : pos[n.id].y;
        };
        const ys = col.map((n) => pos[n.id].y).sort((a, b) => a - b);
        col.slice().sort((a, b) => bc(a) - bc(b)).forEach((n, i) => { pos[n.id].y = ys[i]; });
      });
    });
  }
  return { CW, CX, lanes, LT, H, pos };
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
    return { ...n, c, gr: c > 0 && c < 4 ? n.group || "_" : null, scr: [...walk(n.id, fwd)].map((id) => byId[id]).filter((x) => x.kind === "screen") };
  });
  const idx = Object.fromEntries(N.map((n, i) => [n.id, i]));
  const label = Object.fromEntries((d.groups || []).map((g) => [g.id, g.label]));
  label._ = "공통";
  return { N, idx, byId, fwd, back, edges, label, stages: d.stages || [], ref: refDay(d) };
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

/* ── L-03 전체 흐름(480) ── */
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

function Graph({ m, stage, setStage, sel, onNode, graphRef }) {
  const { N, idx, edges, stages } = m;
  const [wRef, W] = useWidth();
  const L = useMemo(() => (W > 0 ? layout(N, m.back, (m.groups || []), W) : null), [N, m, W]);
  const [preview, setPreview] = useState(-1);
  // 키보드 순서: 열 → 위에서 아래
  const keys = useMemo(() => (L ? N.map((n, i) => i).sort((a, b) => N[a].c - N[b].c || L.pos[N[a].id].y - L.pos[N[b].id].y) : []), [N, L]);
  const nav = (k, key) => {
    const me = N[k];
    if (key === "ArrowUp" || key === "ArrowDown") {
      const col = keys.filter((i) => N[i].c === me.c), j = col.indexOf(k) + (key === "ArrowDown" ? 1 : -1);
      return col[Math.max(0, Math.min(col.length - 1, j))];
    }
    if (key === "ArrowLeft" || key === "ArrowRight") {
      const s = key === "ArrowRight" ? 1 : -1;
      for (let c = me.c + s; c >= 0 && c <= 4; c += s) {
        const col = keys.filter((i) => N[i].c === c);
        if (col.length) return col.reduce((b, i) => (Math.abs(L.pos[N[i].id].y - L.pos[me.id].y) < Math.abs(L.pos[N[b].id].y - L.pos[me.id].y) ? i : b));
      }
      return k;
    }
    return undefined;
  };
  const mk = useMarks("data-n", {
    keys, nav, place: "beside",
    tip: (k) => (N[k] ? nodeTip(N[k], m) : null),
    say: (k) => { const n = N[k]; return `${stages[n.c]} ${nameOf(n)}, ${qOf(n.state).t}, 앞 ${walk(n.id, m.back).size} · 뒤 ${walk(n.id, m.fwd).size}`; },
    onLink: (k) => setPreview(k),
  });
  const focusId = preview >= 0 && N[preview] ? N[preview].id : sel;
  const path = useMemo(() => {
    if (!focusId) return null;
    const up = walk(focusId, m.back), down = walk(focusId, m.fwd);
    return { id: focusId, up, down, on: new Set([focusId, ...up, ...down]) };
  }, [focusId, m]);
  const edgeOn = (e) => !!path && (((e.from === path.id || path.down.has(e.from)) && path.down.has(e.to)) || (path.up.has(e.from) && (e.to === path.id || path.up.has(e.to))));

  const setRef = useCallback((el) => { wRef(el); mk.host.ref(el); }, [wRef, mk.host.ref]); // eslint-disable-line react-hooks/exhaustive-deps
  const onKeyDown = (e) => {
    if (e.key === "Enter" && mk.cur != null && N[mk.cur]) { e.preventDefault(); onNode(N[mk.cur].id, e.currentTarget); return; }
    mk.host.onKeyDown(e);
  };
  // 띠 행이 늘어 그래프가 378 을 넘으면 행 간격을 줄이지 않고 카드를 늘린다(18 §8 #3)
  const gh = L ? Math.max(378, L.H + 2) : 378;
  const probOf = (c) => {
    const col = N.filter((n) => n.c === c), p = col.filter((n) => isProb(n.state)).length;
    return { n: col.length, p, bad: col.some((n) => n.state === "bad") };
  };

  return (
    <section className="ln-card ln-h480 c1-12" ref={graphRef} aria-labelledby="ln-g-h" style={gh > 378 ? { height: 480 + gh - 378 } : undefined}>
      <div className="ln-ch">
        <h2 id="ln-g-h">전체 흐름</h2>
        <span className="ln-sub cl-num">노드 {N.length} · 연결 {edges.length}</span>
        <span className="ln-lgq" aria-hidden="true">
          {["ok", "late", "bad", "man", "unknown"].map((s) => <span key={s}><G s={s} />{s === "unknown" ? "확인 불가" : qOf(s).t}</span>)}
        </span>
      </div>
      <div className="ln-stg" role="group" aria-label="단계 — 단계별 상태 표에 보일 단계">
        {L && stages.map((s, c) => {
          const x = probOf(c);
          return (
            <button key={c} type="button" aria-pressed={stage === c} style={{ left: L.CX[c], width: L.CW[c] }} onClick={() => setStage(c)}>
              {s}<b className="cl-num">{x.n}</b>
              {x.p > 0 && <span className={`ln-sq ln-g ${x.bad ? "bad" : "part"}`}><span aria-hidden="true">{x.bad ? BAD : "◐"}</span> <span className="cl-num">{x.p}</span><span className="sr-only">문제</span></span>}
            </button>
          );
        })}
      </div>
      <div className={`ln-gw${path ? " is-path" : ""}`} ref={setRef} style={gh > 378 ? { height: gh } : undefined} tabIndex={0} onKeyDown={onKeyDown} onBlur={mk.host.onBlur}
        role="group" aria-roledescription="흐름 그래프"
        aria-label={`전체 흐름 노드 ${N.length}, 단계 ${stages.join(" · ")}. 화살표로 노드를 읽고 Enter 로 노드 상세를 연다.`}
        onClick={(e) => { const el = e.target.closest?.("[data-n]"); if (el) onNode(N[+el.dataset.n].id, e.currentTarget); }}>
        {L && (
          <>
            <svg width={W} height={gh} aria-hidden="true">
              {L.lanes.map((k) => <rect key={k} className="ln-lane" x={L.CX[1] - 8} y={L.LT[k].top - 3} width={L.CX[3] + L.CW[3] - L.CX[1] + 16} height={L.LT[k].h + 4} rx={6} />)}
              {edges.map((e, i) => {
                const p = L.pos[e.from], q = L.pos[e.to];
                if (!p || !q || p.c === q.c) return null;
                const [a, b] = p.c < q.c ? [p, q] : [q, p];
                const x1 = L.CX[a.c] + L.CW[a.c], y1 = a.y + NH / 2, x2 = L.CX[b.c], y2 = b.y + NH / 2, dx = Math.max(16, (x2 - x1) / 2);
                return <path key={i} className={`ln-e${e.ref ? " ref" : ""}${edgeOn(e) ? " on" : ""}`} d={`M${x1},${y1} C${x1 + dx},${y1} ${x2 - dx},${y2} ${x2},${y2}`} />;
              })}
              {L.lanes.map((k) => <text key={k} className="ln-lab" transform={`translate(${L.CX[1] - 14},${L.LT[k].top + L.LT[k].h / 2}) rotate(-90)`} textAnchor="middle">{m.label[k] || k}</text>)}
            </svg>
            {N.map((n, i) => {
              const p = L.pos[n.id], q = qOf(n.state);
              const cls = ["ln-nd", p.c === stage && "col-on", path?.on.has(n.id) && "on", path?.id === n.id && "me", mk.on(i) && "hv-me"].filter(Boolean).join(" ");
              return (
                <div key={n.id} className={cls} data-n={i} data-node={n.id} data-q={n.state} aria-current={n.id === sel ? "true" : undefined}
                  style={{ left: L.CX[p.c], top: p.y, width: L.CW[p.c] }}>
                  <span className={`ln-g ${q.k}`} aria-hidden="true">{q.g}</span><span className="ln-t">{nameOf(n)}</span>
                </div>
              );
            })}
          </>
        )}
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
        <div className="ln-tscroll" {...(hasStrip ? { ...mk.host, "aria-label": `${stages[stage]} 단계 14일 기록 — 화살표로 날짜 · 행을 옮긴다` } : {})}>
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
                        <span className="ln-strip" role="img" aria-label={`14일 기록 · 문제 ${n.history.filter((v) => v === "bad" || v === "late" || v === "up").length}일`}>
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
    <div className={`ln-strip${big ? " ln-strip-big" : ""}`} role="img" aria-label={`14일 기록 · 문제 ${bad}일`}>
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
  const err = kind === "error";
  return (
    <div className="ln-grid" aria-busy={!err || undefined}>
      {["수집 성공", "최근 저장", "계산 갱신", "영향 화면"].map((k) => (
        <KpiCell key={k} k={k}>
          {err ? <div className="ln-kerr" role="alert"><b>흐름 불러오기 실패</b></div> : <Skeleton h={62} className="ln-kskel" />}
        </KpiCell>
      ))}
      <section className="ln-card ln-h480 c1-12" aria-labelledby="ln-g-h">
        <div className="ln-ch"><h2 id="ln-g-h">전체 흐름</h2></div>
        {err ? <CardError what="흐름" q={q} className="ln-fill" /> : <Skeleton h={416} className="ln-mt8" />}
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
