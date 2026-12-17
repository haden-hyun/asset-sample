/* 셸 — 좌측 패널(240 · 레일 56) · 헤더 56 · footer 상태바 32 · 표시 설정(O3) · 데이터 상태(O4) · 모바일 하단 탭 + 더보기 시트 · 종목 드로어. 공통 Loading/Failed 도 여기 있다. 규격 docs/redesign/02 §2 */
import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation } from "react-router-dom";
import { useAllocations, useDataHealth, useLineage, useManualEntry } from "../lib/queries.js";
import { useAuth } from "../lib/auth.jsx";
import { useTheme } from "../lib/theme.jsx";
import { useFreshness } from "../lib/freshness.jsx";
import { md } from "./format.js";
import { collectStats } from "./lineageFmt.js";
import { Find } from "./Search.jsx";
import { ItemDrawer } from "./PriceDrawer.jsx";
import { ROUTES, routeOf } from "./routes.js";
import { useOverlay } from "./overlay.jsx";
import { intent } from "./tip.js";
import { Tip, TipAct, TipBand, TipGroup, TipHead, TipNote, TipRow, hvLink, useHvLink, useIntent } from "./tip.jsx";
import { shortName } from "./format.js";

/** 화면 아이콘 — docs/redesign/assets/icons/*.svg 의 내용 그대로(24 뷰박스 선형). 입출금(flows) · 배분(allocation)은 IA v2 에서 은퇴 */
const ICON = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9v12h14V9"/>',
  portfolio: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 10v10"/>',
  performance: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  trades: '<path d="M7 20V4M3 8l4-4 4 4"/><path d="M17 4v16M13 16l4 4 4-4"/>',
  dividend: '<path d="M12 2.5v8M8.5 7 12 10.5 15.5 7"/><circle cx="12" cy="16.5" r="5"/><path d="M12 14.5v4"/>',
  concentration: '<path d="M11 4.05A8 8 0 1 0 19.95 13H11z"/><path d="M14 2.6A7 7 0 0 1 21.4 10H14z"/>',
  "allocation-settings": '<circle cx="11" cy="13" r="7.5"/><circle cx="11" cy="13" r="3.5"/><path d="M11 13 19 5M16 5h3v3"/>',
  "allocation-contrib": '<ellipse cx="9" cy="6" rx="6" ry="2.5"/><path d="M3 6v4.5c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5V6"/><path d="M3 10.5V15c0 1.4 2.7 2.5 6 2.5"/><path d="M18 13.5v7M14.5 17h7"/>',
  "allocation-rebal": '<path d="M12 4v16M8 20h8"/><path d="M5 7.5h14"/><path d="M5 7.5 2.5 13a2.5 2.5 0 0 0 5 0z"/><path d="M19 7.5 16.5 13a2.5 2.5 0 0 0 5 0z"/>',
  data: '<path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17z"/><path d="M14.5 7.5l3 3"/><path d="M13 20h7"/>',
  colors: '<path d="M12 3a9 9 0 1 0 0 18c1 0 1.6-.7 1.6-1.6 0-.4-.2-.8-.5-1.1-.3-.3-.5-.7-.5-1.1 0-.9.7-1.6 1.6-1.6H16a5 5 0 0 0 5-5C21 6.5 17 3 12 3z"/><circle cx="7.5" cy="11.5" r="1.25"/><circle cx="10.5" cy="7.5" r="1.25"/><circle cx="15.5" cy="8" r="1.25"/>',
  "data-lineage": '<circle cx="5" cy="6" r="2"/><circle cx="5" cy="18" r="2"/><circle cx="19" cy="12" r="2"/><path d="M7 6h2.5a3 3 0 0 1 3 3v0a3 3 0 0 0 3 3H17M7 18h2.5a3 3 0 0 0 3-3v0a3 3 0 0 1 3-3"/>',
  settings: '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 0 0 16z" fill="currentColor" stroke="none"/>',
  account: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/>',
  "panel-collapse": '<path d="M4 4v16"/><path d="M20 12H9M13 8l-4 4 4 4"/>',
  "panel-expand": '<path d="M20 4v16"/><path d="M4 12h11M11 8l4 4-4 4"/>',
  chevD: '<path d="M6 9l6 6 6-6"/>',
  chevU: '<path d="M6 15l6-6 6 6"/>',
  more: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
};
const Ico = ({ k, className = "sh-i" }) => <svg className={className} viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ICON[k] }} />;

/** 모바일(≤760) 하단 탭 — 모바일 설계 전 임시. 5개 + 6번째 자리 '더보기'(01 §6 D1). 이름 · 아이콘은 패널 항목과 같다(IA v2 §9) */
const TABS = [["/", "홈", "home"], ["/performance", "성과", "performance"], ["/portfolio", "보유", "portfolio"], ["/trades", "거래내역", "trades"], ["/allocation", "목표", "allocation-settings"]];
const TAB_PATHS = new Set(TABS.map(([to]) => to));
/** 더보기 시트의 화면 링크 — 하단 탭에 없는 나머지 화면(라우트 표 순서, 그룹별) */
/** 지금 경로가 이 메뉴 항목인가 — 별칭(목표 편집 /allocation/settings → 목표)도 같은 항목으로 본다. NavLink end 대신 쓴다 */
const isOn = (path, to) => (routeOf(path)?.to ?? path) === to;
const MORE_GROUPS = ROUTES.map(([g, gl, items]) => [g, gl, items.filter(([to]) => !TAB_PATHS.has(to))]).filter(([, , items]) => items.length);

const BAD = "✖︎";
const WD = { Mon: "월", Tue: "화", Wed: "수", Thu: "목", Fri: "금", Sat: "토", Sun: "일" };
const MK = { KR: "국내", US: "미국" };
const hm = (iso) => String(iso || "").slice(11, 16);

/* localStorage — 읽기 실패는 기본값 */
const PANEL_KEY = "cl-panel.v1";
const GROUPS_KEY = "cl-groups.v1";
const readPanel = () => { try { return localStorage.getItem(PANEL_KEY) === "rail" ? "rail" : "open"; } catch { return "open"; } };
const readGroups = () => {
  try { const v = JSON.parse(localStorage.getItem(GROUPS_KEY) || "[]"); return Array.isArray(v) ? v.filter((k) => ROUTES.some(([g]) => g === k)) : []; } catch { return []; }
};
const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* 저장 실패는 표시에 영향 없음 */ } };

function useMedia(q) {
  const [m, setM] = useState(() => typeof matchMedia !== "undefined" && matchMedia(q).matches);
  useEffect(() => {
    const mq = matchMedia(q);
    const on = () => setM(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [q]);
  return m;
}

/* ── 헤더 슬롯 계약: 화면은 부제(useHeadSub)와 H-R 컨트롤(HeadControls, createPortal)만 넘긴다. 화면을 떠나면 비운다 ── */
const HeadCtx = createContext(null);
export function useHeadSub(text) {
  const c = useContext(HeadCtx);
  const set = c?.setSub;
  useEffect(() => {
    if (!set) return undefined;
    set(text || "");
    return () => set("");
  }, [set, text]);
}
/** 헤더 오른쪽(묶음 → 토글 → 기간 순서로 넣는다) */
export function HeadControls({ children }) {
  const slot = useContext(HeadCtx)?.slot;
  return slot ? createPortal(children, slot) : null;
}

/* ── 상태 집계: /data-health + /lineage/graph → footer F-L · F-C · O4 (02 §2.6) ── */
function useStatus() {
  const fresh = useFreshness(); // 새 적재 감지 — 화면 전체 쿼리를 다시 받는다
  const h = useDataHealth().data;
  const lin = useLineage().data;
  return useMemo(() => {
    if (!h) return null;
    if (!h.has_data) return { none: true };
    // '7일 안' = 기준일 포함 7일(as_of − 6일 ~ as_of, 0 ≤ d ≤ 6). 날짜만 잘라 UTC 자정으로 비교한다 — 시각이 붙은 값의 KST 어긋남 방지(02 §2.6)
    const asOf = ymd(h.as_of);
    const recentGap = (h.recent_gaps || [])
      .map((g) => ({ ...g, date: ymd(g?.date) }))
      .filter((g) => { const d = (dayMs(asOf) - dayMs(g.date)) / 864e5; return d >= 0 && d <= 6; })
      .sort((a, b) => a.date.localeCompare(b.date)).pop();
    const fx = h.fx_stale_positions > 0;
    const divStale = h.sources?.dividend?.state === "stale";
    const delays = [recentGap, fx, divStale].filter(Boolean).length;
    const dags = lin?.nodes ? collectStats(lin.nodes) : null;
    const fails = dags ? dags.dags.filter((n) => n.state === "bad").length : 0;
    const manual = lin?.nodes ? lin.nodes.filter((n) => n.state === "man").length : 0;
    const day = h.markets?.as_of || {};
    const closed = ["KR", "US"].filter((m) => day[m] && !day[m].open && day[m].reason !== "주말");
    return { h, recentGap, fx, divStale, delays, fails, dags, manual, closed, events: h.price_events || [], refreshing: fresh.spineStale };
  }, [h, lin, fresh.spineStale]);
}

/** 날짜 값 → 'YYYY-MM-DD'(시각은 버린다) · 그 날의 UTC 자정 ms(형식이 틀리면 NaN → 비교에서 빠진다) */
const ymd = (v) => String(v ?? "").slice(0, 10);
const dayMs = (d) => (/^\d{4}-\d{2}-\d{2}$/.test(d) ? Date.parse(`${d}T00:00:00Z`) : NaN);

/** F-L 글리프 · 문구 — footer 와 더보기 시트가 같이 쓴다(s = useStatus 결과, 준비된 것) */
function statusOf(s) {
  const n = s.fails + s.delays;
  return { c: s.fails ? "bad" : n ? "part" : "ok", g: s.fails ? BAD : n ? "◐" : "●", text: n ? `주의 ${n}` : "이상 없음" };
}
/** F-C 칩 목록(02 §2.6 표 순서) — [키, 칩 색, 글리프|null, 글자, O4 강조 행|null(눌리지 않는 칩)] */
function chipsOf(s) {
  return [
    s.events.length > 0 && ["events", "part", "◐", `재산정 ${s.events.length}`, "재산정"],
    s.recentGap && ["gap", "part", "◐", `누락 ${md(s.recentGap.date)}`, "적재"],
    s.fx && ["fx", "part", "◐", `환율 지연 ${s.h.fx_worst_days_stale}일`, "환율"],
    s.divStale && ["div", "part", "◐", "배당 지연", "배당"],
    s.fails > 0 && ["fails", "bad", BAD, `실패 ${s.fails}`, "수집 흐름"],
    s.closed.length > 0 && ["closed", "neu", null, "휴장", "휴장"],
    s.refreshing && ["refresh", "neu", null, "갱신 중", null],
  ].filter(Boolean);
}

/** 원천 상태 → [글리프 클래스, 글리프, 문구] */
const srcRow = (x) => {
  if (!x) return ["", "—", "확인 불가"];
  if (x.state === "stale") return ["part", "◐", `지연 · ${x.latest ? md(x.latest) : "—"}부터`];
  if (x.available === false) return ["", "—", "없음"];
  return ["ok", "●", `정상${x.latest ? ` · ${md(x.latest)}` : ""}`];
};
const G = ({ c, g }) => <span className={`sh-g ${c}`} aria-hidden="true">{g}</span>;

/** O4 수기 원장 행 — 수기 계좌가 있을 때만(열렸을 때만 부른다) */
function ManualRow({ hit }) {
  const accts = useManualEntry().data?.accounts || [];
  if (!accts.length) return null;
  const last = accts.map((a) => a.last_date).filter(Boolean).sort().pop();
  return (
    <div className={`sh-row${hit === "수기 원장" ? " sh-hit" : ""}`}><dt>수기 원장</dt>
      <dd>{last ? md(last) : "없음"} · <Link to="/manual">포트폴리오 › 수기 입력</Link></dd></div>
  );
}

/** O4 데이터 상태 — F-L 위 6px, 왼쪽을 F-L 에 맞춤 */
function StatusPop({ s, anchor, hit, onClose }) {
  const ref = usePop(onClose, anchor, null); // O4 = 팝오버 자체에 초점(06 §3.4)
  const pos = useAnchorPos(anchor, "above");
  const { h } = s;
  const pr = srcRow(h.sources?.price);
  const dv = srcRow(h.sources?.dividend);
  const last = s.events[s.events.length - 1];
  const rows = [
    ["기준일", <>{md(h.as_of)} ({WD[h.weekday] || h.weekday}) 종가</>],
    ["가격", <><G c={pr[0]} g={pr[1]} />{pr[2]}</>],
    ["배당", <><G c={dv[0]} g={dv[1]} />{dv[2]}</>],
    ["환율", s.fx ? <><G c="part" g="◐" />지연 {h.fx_worst_days_stale}일 · 해외 {h.fx_stale_positions}종목</> : <><G c="ok" g="●" />정상</>],
    ["수집 흐름", !s.dags ? "확인 중"
      : s.fails ? <><G c="bad" g={BAD} />실패 {s.fails} · <Link to="/data/lineage">관리 › 데이터 흐름</Link></>
        : <><G c="ok" g="●" />{s.dags.ok} 정상 · ○ 수동 {s.manual}</>],
    ["적재", <>{h.loaded_at ? `${md(String(h.loaded_at).slice(0, 10))} ${hm(h.loaded_at)}` : "—"} · {h.rows_today ?? 0}행
      {s.recentGap && <> · <G c="part" g="◐" />누락 {md(s.recentGap.date)}</>}</>],
    s.events.length > 0 && ["재산정", <><G c="part" g="◐" />{s.events.length}건 · 최근 {md(last.date)}</>],
    s.closed.length > 0 && ["휴장", s.closed.map((m) => `${MK[m]}(${h.markets.as_of[m].reason})`).join(" · ")],
  ].filter(Boolean);
  return (
    <div className="sh-pop sh-o4" role="dialog" aria-label="데이터 상태 상세" ref={ref} tabIndex={-1}
      style={pos}>
      <h3>데이터 상태</h3>
      <dl>
        {rows.map(([k, v]) => <div key={k} className={`sh-row${hit === k ? " sh-hit" : ""}`}><dt>{k}</dt><dd>{v}</dd></div>)}
        <ManualRow hit={hit} />
      </dl>
    </div>
  );
}

/* ── 셸 층(레일 오버레이 · 팝오버) Esc — 가장 위 하나만 닫는다(06 §3.4). 나중에 연 것이 위.
   모달(M, aria-modal: 찾기 · 확인 · 재로그인 · 더보기 시트)이 떠 있으면 Esc 는 그쪽 것이라 손대지 않는다.
   캡처 단계라 모달이 Esc 로 먼저 닫혀 사라지기 전에 판정한다. 드로어(D)는 비모달이라 여기서 먼저 가져가면
   D 는 닫히지 않는다(P > D, overlay.jsx). D · M 이 새로 열리면 'cl:overlay' 로 셸 층을 닫는다(useOverlayClose) ── */
const layers = [];
const onLayerKey = (e) => {
  if (e.key !== "Escape" || !layers.length || document.querySelector('[aria-modal="true"]')) return;
  e.preventDefault();
  e.stopPropagation(); // 아래 층 · InfoTip · 차트 고정이 같은 Esc 로 함께 닫히지 않게
  layers[layers.length - 1].current();
};
/** D · M 이 열릴 때(overlay.jsx 가 window 에 'cl:overlay' 를 보낸다) 셸 층을 닫는다 — 초점은 옮기지 않는다(새 층이 가져간다) */
function useOverlayClose(active, onOpen) {
  const fn = useRef(onOpen);
  fn.current = onOpen;
  useEffect(() => {
    if (!active) return undefined;
    const h = () => fn.current();
    window.addEventListener("cl:overlay", h);
    return () => window.removeEventListener("cl:overlay", h);
  }, [active]);
}
function useLayer(active, onEsc) {
  const fn = useRef(onEsc);
  fn.current = onEsc;
  useEffect(() => {
    if (!active) return undefined;
    if (!layers.length) document.addEventListener("keydown", onLayerKey, true);
    layers.push(fn);
    return () => {
      const i = layers.indexOf(fn);
      if (i >= 0) layers.splice(i, 1);
      if (!layers.length) document.removeEventListener("keydown", onLayerKey, true);
    };
  }, [active]);
}

/** 팝오버(P) 공통 — 열면 first(선택자, 없으면 팝오버 자체)로 초점. Esc = 닫고 트리거로 초점.
    바깥 누름 · Tab 으로 벗어남 = 닫기(초점은 옮기지 않는다) */
function usePop(onClose, anchor, first) {
  const ref = useRef(null);
  useLayer(true, () => onClose(true));
  useOverlayClose(true, () => onClose(false));
  useEffect(() => {
    const el = ref.current;
    (first && el?.querySelector(first) || el)?.focus();
  }, [first]);
  useEffect(() => {
    const el = ref.current;
    const inside = (t) => el?.contains(t) || anchor.current?.contains(t);
    const down = (e) => { if (!inside(e.target)) onClose(false); };
    const out = (e) => { if (e.relatedTarget && !inside(e.relatedTarget)) onClose(false); };
    document.addEventListener("mousedown", down);
    el?.addEventListener("focusout", out);
    return () => { document.removeEventListener("mousedown", down); el?.removeEventListener("focusout", out); };
  }, [onClose, anchor]);
  return ref;
}

/** 팝오버 위치 — 트리거 기준(side: 오른쪽 + 8, 아래 맞춤 / above: 위 + 6, 왼쪽 맞춤).
    창 크기 · 레일 ↔ 펼침 전환으로 트리거가 움직이면(ResizeObserver 가 패널 · 본문 열 폭을 본다) 다시 잰다 */
function useAnchorPos(anchor, mode) {
  const measure = useCallback(() => {
    const r = anchor.current?.getBoundingClientRect();
    if (!r) return mode === "side" ? { left: 248, bottom: 8 } : { left: 0, bottom: 40 };
    return mode === "side" ? { left: r.right + 8, bottom: innerHeight - r.bottom } : { left: r.left, bottom: innerHeight - r.top + 6 };
  }, [anchor, mode]);
  const [pos, setPos] = useState(measure);
  useLayoutEffect(() => {
    const upd = () => setPos((p) => { const n = measure(); return n.left === p.left && n.bottom === p.bottom ? p : n; });
    upd();
    addEventListener("resize", upd);
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(upd);
    const a = anchor.current;
    if (ro && a) { ro.observe(a); const box = a.closest(".sh-side, .sh-col"); if (box) ro.observe(box); }
    return () => { removeEventListener("resize", upd); ro?.disconnect(); };
  }, [anchor, measure]);
  return pos;
}

function Footer({ s }) {
  const btn = useRef(null);
  const opener = useRef(null); // F-L 또는 F-C 칩 — Esc 로 닫히면 여기로 초점
  const [open, setOpen] = useState(false);
  const [hit, setHit] = useState(null);
  const close = useCallback((refocus) => {
    setOpen(false); setHit(null);
    if (refocus) (opener.current?.isConnected ? opener.current : btn.current)?.focus();
  }, []);
  const chip = (row) => (e) => { opener.current = e.currentTarget; setHit(row); setOpen(true); };
  let fl;
  if (!s) fl = <span className="sh-skel-t" style={{ width: 64 }} aria-label="확인 중" />;
  else if (s.none) fl = "확인 중";
  else {
    const st = statusOf(s);
    fl = <><G c={st.c} g={st.g} />{st.text}</>;
  }
  const ready = s && !s.none;
  const at = ready && s.h.spine?.refreshed_at;
  return (
    <footer className="sh-foot"><div className="sh-wrap">
      <button type="button" className="sh-fl" ref={btn} aria-expanded={open} aria-haspopup="dialog" disabled={!ready}
        onClick={(e) => (open ? close(false) : chip(null)(e))}>{fl}<Ico k="chevU" /></button>
      {ready && (
        <div className="sh-fc">
          {chipsOf(s).map(([k, c, g, t, row]) => <FootChip key={k} k={k} c={c} g={g} t={t} s={s} onClick={row ? chip(row) : undefined} />)}
        </div>
      )}
      <div className="sh-fr">
        {at && <span>집계 {md(String(at).slice(0, 10))} {hm(at)}</span>}
        {import.meta.env.VITE_SAMPLE && <span className="sh-tag">가상 데이터</span>}
      </div>
      {open && ready && <StatusPop s={s} anchor={btn} hit={hit} onClose={close} />}
    </div></footer>
  );
}

/** F-C 칩 + hover 카드(02 §2.6 'hover 300ms → 칩 위 카드', 03 §4-8 틀 C). 연동은 03 §4-6 표.
    받는 쪽: events → 성과 P-02f 재산정 표식 · 거래내역 표 카드 + 재산정 행, gap → 거래내역 표 카드 + 누락 행(IA v2 §9), fx → 홈 · 보유, fails → 패널 데이터 흐름 배지 */
const CHIP_LINK = { events: { to: "events", cue: "같은 재산정 날짜" }, gap: { to: "gap", cue: "같은 누락 날짜" }, fx: { to: "fx", cue: "전일 환율 기준 환 요인" }, fails: { to: "badge-bad" }, div: { to: "div-stale", cue: "배당 지연 영향" } };
function FootChip({ k, c, g, t, s, onClick }) {
  const ref = useRef(null);
  const [open, setOpen] = useState(false);
  const lk = useHvLink("chip-fails");
  const hv = useIntent("ui", {
    open: () => setOpen(true), close: () => setOpen(false),
    link: () => CHIP_LINK[k] && hvLink(CHIP_LINK[k]), unlink: () => CHIP_LINK[k] && hvLink(null),
  }, { group: "fc" });
  const set = useCallback((el) => { ref.current = el; hv(el); }, [hv]);
  const cls = `sh-chip ${c}${k === "fails" && lk ? " sh-hv-on" : ""}`;
  const body = <>{g && <G g={g} />}{t}</>;
  return (
    <>
      {onClick ? <button ref={set} type="button" className={cls} onClick={onClick}>{body}</button>
        : <span ref={set} className={cls}>{body}</span>}
      {open && <Tip anchor={() => ref.current} place="above" frame="C" hoverable><ChipCard k={k} s={s} /></Tip>}
    </>
  );
}
/** 칩 카드 내용 — ① 칩 글자 / ③ 마지막 수집 · 영향 / ④ 상세 위치(누르면 데이터 상태의 그 행). 링크 없음(행동은 칩 누름) */
function ChipCard({ k, s }) {
  const { h } = s;
  const where = (row) => <TipNote>누르면 데이터 상태의 {row} 행을 연다.</TipNote>;
  if (k === "events") {
    const last = s.events[s.events.length - 1];
    return (<><TipHead chip="기준가">◐ 재산정 {s.events.length}</TipHead>
      <TipRow k="최근">{md(last.date)}{last.magnitude_pct != null ? ` · ${last.magnitude_pct > 0 ? "+" : "−"}${Math.abs(last.magnitude_pct).toFixed(1)}%` : ""}</TipRow>
      <TipNote>재산정 날은 성과 수익률 차트에 ○로 표시하고, 재산정 제외 선이 그날을 뺀다. 누르면 데이터 상태의 재산정 행을 연다.</TipNote></>);
  }
  if (k === "gap") return (<><TipHead chip="7일 안">◐ 누락 {md(s.recentGap.date)}</TipHead>
    <TipRow k="마지막 적재">{h.loaded_at ? `${md(String(h.loaded_at).slice(0, 10))} ${hm(h.loaded_at)}` : "—"}</TipRow>
    <TipNote>그날 잔고가 적재되지 않아 앞뒤 날 값으로 잇는다. 누르면 데이터 상태의 적재 행을 연다.</TipNote></>);
  if (k === "fx") return (<><TipHead chip={`${h.fx_worst_days_stale}일`}>◐ 환율 지연</TipHead>
    <TipRow k="영향">해외 {h.fx_stale_positions}종목 원화 평가</TipRow>
    <TipNote>환율 타일과 기간 증감의 환 요인은 전일 환율 기준이다. 누르면 데이터 상태의 환율 행을 연다.</TipNote></>);
  if (k === "div") return (<><TipHead>◐ 배당 지연</TipHead>
    <TipRow k="마지막 기록">{h.sources?.dividend?.latest ? md(h.sources.dividend.latest) : "—"}</TipRow>
    <TipNote>그 뒤 지급은 아직 반영되지 않았다. 누르면 데이터 상태의 배당 행을 연다.</TipNote></>);
  if (k === "fails") return (<><TipHead>{BAD} 실패 {s.fails}</TipHead>
    {s.dags.dags.filter((n) => n.state === "bad").slice(0, 3).map((n) => <TipRow key={n.id ?? n.name} k="실패 단계">{n.name}</TipRow>)}
    {where("수집 흐름")}</>);
  if (k === "closed") return (<><TipHead>휴장</TipHead>
    {s.closed.map((m) => <TipRow key={m} k={MK[m]}>{h.markets.as_of[m].reason}</TipRow>)}
    <TipNote>휴장 시장의 종목은 직전 거래일 종가로 평가한다. 누르면 데이터 상태의 휴장 행을 연다.</TipNote></>);
  return (<><TipHead>갱신 중</TipHead><TipNote>새 적재를 감지해 화면 값을 다시 가져오는 중이다.</TipNote></>);
}

/** 헤더 세그먼트(알약 그룹) */
function Pills({ label, items, value, onPick, sm }) {
  return (
    <div className={`sh-pills${sm ? " sh-sm" : ""}`} role="group" aria-label={label}>
      {items.map(([k, l]) => <button key={k} type="button" aria-pressed={value === k} onClick={() => onPick(k)}>{l}</button>)}
    </div>
  );
}

/** O3 표시 설정 행 — 테마(기기·라이트·다크) · 상승색. 밀도 없음. 팝오버와 더보기 시트가 같이 쓴다 */
function DisplayRows() {
  const t = useTheme();
  return (
    <>
      <div className="sh-row"><span>테마</span><Pills sm label="테마" items={[["system", "기기"], ["light", "라이트"], ["dark", "다크"]]} value={t.theme} onPick={t.setTheme} /></div>
      <div className="sh-row"><span>상승색</span><Pills sm label="상승색" items={[["kr", "▲ 빨강"], ["global", "▲ 초록"]]} value={t.sign} onPick={t.setSign} /></div>
    </>
  );
}

/** O3 표시 설정 팝오버 */
function DisplayPop({ anchor, onClose }) {
  const ref = usePop(onClose, anchor, '[aria-label="테마"] [aria-pressed="true"]'); // O3 = 선택된 테마
  const pos = useAnchorPos(anchor, "side");
  return (
    <div className="sh-pop sh-o3" role="dialog" aria-label="표시 설정" tabIndex={-1} ref={ref} style={pos}>
      <h3>표시 설정</h3>
      <DisplayRows />
    </div>
  );
}

function AccountPop({ anchor, onClose }) {
  const { logout } = useAuth();
  const ref = usePop(onClose, anchor, "button");
  const pos = useAnchorPos(anchor, "side");
  return (
    <div className="sh-pop sh-acct" role="dialog" aria-label="계정" tabIndex={-1} ref={ref} style={pos}>
      <button type="button" className="sh-btn" onClick={logout}>로그아웃</button>
    </div>
  );
}

/** 패널 배지 수 — 목표 ◆ 범위 밖 묶음 수 · 데이터 흐름 ✖ 실패 수집 수 */
function useBadges() {
  const { details } = useAllocations();
  const lin = useLineage().data;
  const warn = details.filter((d) => (d.data?.categories || []).some((c) => c.in_band === false)).length;
  const bad = lin?.nodes ? lin.nodes.filter((n) => n.kind === "dag" && n.state === "bad").length : 0;
  return { warn, bad };
}

/** 목표 % 차(허용 띠 밖으로 벗어난 만큼) */
const offOf = (c) => { const hi = c.target_ratio_pct + c.band_pp, lo = c.target_ratio_pct - c.band_pp; return c.current_ratio_pct > hi ? c.current_ratio_pct - hi : c.current_ratio_pct - lo; };
const pp1 = (v) => `${v >= 0 ? "+" : "−"}${Math.abs(v).toFixed(1)}%p`;

/** 패널 배지 상태 카드(02 §2.4 배지 표, 03 §4-8 틀 C hoverable) — warn = 목표 범위 밖, bad = 데이터 흐름 수집 실패.
    hover 미리보기라 링크를 두지 않는다 — 행동은 항목 클릭(화면 이동). proposals/hover/click-vs-delay U-1 A */
function BadgeCard({ kind }) {
  const { details } = useAllocations();
  const lin = useLineage().data;
  if (kind === "warn") {
    const grp = details.map((d) => d.data).filter(Boolean)
      .map((d) => ({ d, out: (d.categories || []).filter((c) => c.in_band === false) })).filter((x) => x.out.length);
    const n = grp.reduce((a, x) => a + x.out.length, 0);
    return (
      <>
        <TipHead chip={`◆ 범위 밖 ${grp.length}묶음 · ${n}항목`}>목표</TipHead>
        {grp.map(({ d, out }) => (
          <div key={d.scope_code}>
            <TipGroup>{SCOPE_LABEL[d.scope_code] || d.scope_name}</TipGroup>
            {out.slice(0, 6).map((c) => (
              <TipRow key={c.category_id ?? c.category_name} k={shortName(c.category_name)} viz={<TipBand cur={c.current_ratio_pct} tg={c.target_ratio_pct} bd={c.band_pp} />}>
                {c.current_ratio_pct.toFixed(1)}% <small>{pp1(offOf(c))}</small>
              </TipRow>))}
          </div>
        ))}
        <TipAct left={<><i className="t-sw" aria-hidden="true" />허용 범위 · <span className="t-g warn" aria-hidden="true">◆</span> 지금</>} />
        <TipNote>누르면 목표 화면으로 간다.</TipNote>
      </>
    );
  }
  const bad = (lin?.nodes || []).filter((x) => x.kind === "dag" && x.state === "bad");
  return (
    <>
      <TipHead chip={`${BAD} 실패 ${bad.length}`}>데이터 흐름</TipHead>
      {bad.slice(0, 6).map((x) => (
        <TipRow key={x.id} k={`${x.prefix || ""}${x.name}`}><span className="t-g bad" aria-hidden="true">{BAD}</span> {x.fields?.failed_task || "실패"}</TipRow>))}
      {bad.length > 6 && <TipRow k={`외 ${bad.length - 6}`} />}
      <TipNote>{bad.find((x) => x.reason)?.reason}</TipNote>
      <TipNote>누르면 데이터 흐름 화면으로 간다.</TipNote>
    </>
  );
}
const SCOPE_LABEL = { ISA: "ISA", BROKERAGE: "위탁", PENSION_SAVINGS: "연금저축", RETIREMENT: "퇴직연금", CRYPTO: "가상자산" };

function Panel({ rail, over, onToggle, toggleRef, path }) {
  const badges = useBadges();
  const [folded, setFolded] = useState(readGroups);
  const [pop, setPop] = useState(null); // "disp" | "acct"
  const [tip, setTip] = useState(null); // { el, badge: "warn"|"bad"|null, text }
  const sideRef = useRef(null);
  const tips = useRef(new Map()); // 요소 → intent api
  const badgeLink = useHvLink("badge-bad", "badge-warn"); // footer 실패 칩 · H-02 요약줄 hover → 배지 항목 테두리
  const setRef = useRef(null);
  const acctRef = useRef(null);
  const cur = routeOf(path)?.g;
  const icon = rail && !over;
  const fold = (g) => setFolded((f) => {
    const n = f.includes(g) ? f.filter((x) => x !== g) : [...f, g];
    write(GROUPS_KEY, JSON.stringify(n));
    return n;
  });
  const popRef = useRef(null);
  popRef.current = pop;
  const closePop = useCallback((refocus) => {
    const p = popRef.current;
    setPop(null);
    if (refocus) (p === "disp" ? setRef : acctRef).current?.focus();
  }, []);
  // 레일 이름 툴팁(레일일 때만) · 배지 상태 카드(펼침 · 레일 모두) — UI 종류(tip.js intent "ui": 300ms · 150ms 유예, 같은 무리 즉시)
  useEffect(() => {
    const apis = new Map();
    sideRef.current?.querySelectorAll("[data-tip]").forEach((el) => {
      const b = el.querySelector(".sh-badge");
      const badge = b ? (b.classList.contains("warn") ? "warn" : "bad") : null;
      if (!icon && !badge) return;
      apis.set(el, intent(el, "ui", {
        group: "rail",
        open: () => setTip({ el, badge, text: el.dataset.tip }),
        close: () => setTip(null),
        link: () => badge && hvLink(badge === "warn" ? { to: "chk", cue: "점검 띠의 같은 항목" } : { to: "chip-fails" }),
        unlink: () => badge && hvLink(null),
      }));
    });
    tips.current = apis;
    return () => { apis.forEach((a) => a.destroy()); setTip(null); };
  }, [icon, path, folded, badges.warn, badges.bad]);
  // 키보드 포커스 = 즉시(찾기처럼 data-tip 이 감싼 칸 안의 버튼도 같은 칸으로 본다)
  const tipFocus = (e) => { const a = tips.current.get(e.target.closest?.("[data-tip]")); if (a && e.target.matches(":focus-visible")) a.show(); };
  const tipBlur = (e) => tips.current.get(e.target.closest?.("[data-tip]"))?.hide();

  return (
    <aside className="sh-side" aria-label="주 메뉴" ref={sideRef} onFocus={tipFocus} onBlur={tipBlur}>
      <div className="sh-p1">
        <Link to="/" className="sh-brand" aria-label="홈" data-tip="홈"><span className="sh-mark" aria-hidden="true" /><span className="sh-lbl">자산 대시보드</span>
          {import.meta.env.VITE_SAMPLE && <span className="sh-tag">샘플</span>}</Link>
        <button type="button" className="sh-ib" ref={toggleRef} aria-expanded={!icon} aria-label={icon ? "패널 펼치기" : "패널 접기"} onClick={onToggle}><Ico k={icon ? "panel-expand" : "panel-collapse"} /></button>
      </div>
      <div className="sh-p2" data-tip="찾기"><Find className="sh-find" /></div>
      <nav className="sh-p3" aria-label="화면">
        {ROUTES.map(([g, gl, items]) => {
          const closed = !icon && folded.includes(g) && g !== cur;
          return (
            <div key={g} className="sh-grp">
              {/* 레일에서는 구분선일 뿐이라 접근성 트리에서 뺀다. 현재 그룹은 접을 수 없다 */}
              <button type="button" className="sh-grp-h" aria-expanded={icon ? undefined : !closed} aria-hidden={icon || undefined}
                aria-disabled={!icon && g === cur ? true : undefined} onClick={() => !icon && g !== cur && fold(g)} tabIndex={icon ? -1 : 0} disabled={icon || undefined}>
                <span>{gl}</span><Ico k="chevD" className={`sh-i sh-chev${closed ? " sh-closed" : ""}`} />
              </button>
              {!closed && items.map(([to, name, ic, b]) => {
                const n = b ? badges[b] : 0;
                const bt = n ? `${b === "warn" ? "범위 밖" : "실패"} ${n}` : "";
                const glyph = b === "warn" ? "◆" : BAD;
                return (
                  <Link key={to} to={to} aria-current={isOn(path, to) ? "page" : undefined} className={`sh-nav${n > 0 && badgeLink?.to === `badge-${b}` ? " sh-hv-on" : ""}`} data-tip={`${name}${bt ? ` · ${glyph} ${bt}` : ""}`}>
                    <Ico k={ic} /><span className="sh-lbl">{name}</span>
                    {n > 0 && <span className={`sh-badge ${b}`}><span aria-hidden="true">{glyph}</span><span aria-hidden="true">{n}</span><span className="sh-sr"> · {bt}</span></span>}
                    {n > 0 && <span className={`sh-dot ${b}`} aria-hidden="true">{glyph}</span>}
                  </Link>
                );
              })}
            </div>
          );
        })}
      </nav>
      <div className="sh-p45">
        <button type="button" className="sh-nav" ref={setRef} data-tip="표시 설정" aria-haspopup="dialog" aria-expanded={pop === "disp"}
          onClick={() => setPop((p) => (p === "disp" ? null : "disp"))}><Ico k="settings" /><span className="sh-lbl">표시 설정</span></button>
        {pop === "disp" && <DisplayPop anchor={setRef} onClose={closePop} />}
        <button type="button" className="sh-nav" ref={acctRef} data-tip="계정" aria-haspopup="dialog" aria-expanded={pop === "acct"}
          onClick={() => setPop((p) => (p === "acct" ? null : "acct"))}><Ico k="account" /><span className="sh-lbl">계정</span></button>
        {pop === "acct" && <AccountPop anchor={acctRef} onClose={closePop} />}
      </div>
      {tip && (tip.badge
        ? <Tip anchor={tip.el} place="beside" frame="C" hoverable><BadgeCard kind={tip.badge} /></Tip>
        : <Tip anchor={tip.el} place="rail" className="cl-tip-nm">{tip.text}</Tip>)}
    </aside>
  );
}

/** ≤760 더보기 시트(중앙 모달과 같은 M 층, 06 §3: aria-modal · 초점 가둠 · 뒤 inert · Esc · 닫히면 더보기 탭으로 초점).
    찾기 · 하단 탭에 없는 화면 · 표시 설정(O3) · 데이터 상태 요약 · 계정(로그아웃). 01 §6 D1 */
function MoreSheet({ s, path, onClose }) {
  const ref = useRef(null);
  const tid = useId();
  const { logout } = useAuth();
  useOverlay("M", { ref, onClose });
  // 찾기 팔레트는 패널의 찾기 버튼이 가진다(≤760 에서 패널은 숨김). 시트를 닫아 초점이 더보기로 돌아온 뒤 연다 → 팔레트가 닫히면 더보기로
  const find = () => { onClose(); requestAnimationFrame(() => document.querySelector(".sh-app .sh-find")?.click()); };
  const ready = s && !s.none;
  const st = ready ? statusOf(s) : null;
  const at = ready && s.h.spine?.refreshed_at;
  return createPortal(
    <div className="cl-app sh-sheet-layer" data-ov-root="">
      <div className="sh-sheet-scrim" aria-hidden="true" onMouseDown={onClose} />
      <div className="sh-sheet" role="dialog" aria-modal="true" aria-labelledby={tid} ref={ref} tabIndex={-1}>
        <div className="sh-sheet-h"><h2 id={tid}>더보기</h2><button type="button" className="sh-sheet-x" onClick={onClose}>닫기</button></div>
        <button type="button" className="sh-sheet-find" onClick={find} aria-label="찾기 — 종목·계좌 유형·화면·용어">
          <svg className="cl-find-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></svg>찾기
        </button>
        <nav className="sh-sheet-nav" aria-label="다른 화면">
          {MORE_GROUPS.map(([g, gl, items]) => (
            <div key={g} className="sh-sheet-grp">
              <h3>{gl}</h3>
              {items.map(([to, name, ic]) => <Link key={to} to={to} aria-current={isOn(path, to) ? "page" : undefined} className="sh-nav" onClick={onClose}><Ico k={ic} /><span>{name}</span></Link>)}
            </div>
          ))}
        </nav>
        <section className="sh-sheet-sec" aria-label="표시 설정"><h3>표시 설정</h3><DisplayRows /></section>
        <section className="sh-sheet-sec" aria-label="데이터 상태">
          <h3>데이터 상태</h3>
          <p className="sh-sheet-st">
            {!s ? "확인 중" : s.none ? "확인 중" : <><G c={st.c} g={st.g} />{st.text}<span className="sh-sheet-sub">{md(s.h.as_of)} 종가{at ? ` · 집계 ${md(String(at).slice(0, 10))} ${hm(at)}` : ""}</span></>}
          </p>
          {ready && chipsOf(s).length > 0 && (
            <ul className="sh-sheet-chips">{chipsOf(s).map(([k, c, g, t]) => <li key={k} className={`sh-chip ${c}`}>{g && <G g={g} />}{t}</li>)}</ul>
          )}
        </section>
        <section className="sh-sheet-sec" aria-label="계정"><h3>계정</h3><button type="button" className="sh-btn" onClick={logout}>로그아웃</button></section>
      </div>
    </div>,
    document.body,
  );
}

function Header({ sub, setSlot }) {
  const { pathname } = useLocation();
  const r = routeOf(pathname);
  const h = useDataHealth().data;
  return (
    <header className="sh-head"><div className="sh-wrap">
      <div className="sh-hl">
        {r && <><span className="sh-crumb">{r.gl}</span><span className="sh-crumb-sep" aria-hidden="true">/</span><h1>{r.name}</h1></>}
        <span className="sh-asof">{h ? (h.has_data ? `${md(h.as_of)} 종가` : "—") : <span className="sh-skel-t" style={{ width: 56 }} aria-label="기준일 확인 중" />}</span>
        {sub && <span className="sh-sub">· {sub}</span>}
      </div>
      <div className="sh-hr" ref={setSlot} />
    </div></header>
  );
}

export function Shell({ children }) {
  const { pathname } = useLocation();
  const wide = useMedia("(min-width:1410px)");
  const [pref, setPref] = useState(readPanel);
  const [over, setOver] = useState(false);
  const [sub, setSub] = useState("");
  const [slot, setSlot] = useState(null);
  const toggleRef = useRef(null);
  const narrow = useMedia("(max-width:760px)");
  const [more, setMore] = useState(false);
  const closeMore = useCallback(() => setMore(false), []);
  const s = useStatus();
  const rail = !wide || pref === "rail";
  const toggle = () => {
    if (!wide) { setOver((o) => !o); return; }
    const n = pref === "rail" ? "open" : "rail";
    setPref(n);
    write(PANEL_KEY, n);
  };
  useEffect(() => setOver(false), [pathname, wide]);
  useEffect(() => { if (!narrow) setMore(false); }, [narrow]); // 760 을 넘게 넓히면 시트는 닫는다(패널 · footer 가 다시 보인다)
  const inMore = MORE_GROUPS.some(([, , items]) => items.some(([to]) => isOn(pathname, to)));
  useLayer(over, () => { setOver(false); toggleRef.current?.focus(); });
  useOverlayClose(over, () => setOver(false));
  const ctx = useMemo(() => ({ slot, setSub }), [slot]);
  return (
    <HeadCtx.Provider value={ctx}>
      <div className={`cl-app sh-app${rail ? " sh-rail" : ""}${over ? " sh-over" : ""}`}>
        <Panel rail={rail} over={over} onToggle={toggle} toggleRef={toggleRef} path={pathname} />
        {over && <div className="sh-scrim" onClick={() => setOver(false)} />}
        <div className="sh-col">
          <Header sub={sub} setSlot={setSlot} />
          <main className="sh-main"><div className="sh-wrap">{children}</div></main>
          {/* 오른쪽 드로어(D) 슬롯 — 본문 다음 · footer 앞(DOM 순서 = Tab 순서, 06 §8 X-01 셸) */}
          <ItemDrawer />
          <Footer s={s} />
        </div>
        <nav className="cl-tabbar" aria-label="주 메뉴">
          {TABS.map(([to, label, ic]) => <Link key={to} to={to} aria-current={isOn(pathname, to) ? "page" : undefined}><Ico k={ic} className="" /><span>{label}</span></Link>)}
          {/* 클릭이 초점을 안 주는 브라우저(Safari)에서도 닫힐 때 여기로 돌아오게 먼저 초점을 준다 */}
          <button type="button" className={inMore ? "sh-more-on" : undefined} aria-haspopup="dialog" aria-expanded={more}
            onClick={(e) => { e.currentTarget.focus(); setMore((m) => !m); }}><Ico k="more" className="" /><span>더보기</span></button>
        </nav>
        {more && narrow && <MoreSheet s={s} path={pathname} onClose={closeMore} />}
      </div>
    </HeadCtx.Provider>
  );
}

/** 패널 불러오는 중 */
export function Loading() {
  return <div className="cl-skel" aria-label="불러오는 중" />;
}
/** 패널 오류 — q = 실패한 쿼리(다시 시도), what = 무엇을 못 불렀나 */
export function Failed({ q, what = "데이터" }) {
  return (
    <div className="cl-err" role="alert">
      {what} 불러오기 실패{q?.error?.message ? ` (${q.error.message})` : ""}{" "}
      <button type="button" className="cl-btn-text" onClick={() => q?.refetch?.()}>다시 시도</button>
    </div>
  );
}
