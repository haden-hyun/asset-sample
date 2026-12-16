/*
 * React 쪽 hover 길 — tip.js 의 intent(시간) · place(위치)를 그대로 부른다(01 §3.6 '.cl-tip 사용 계약' ②).
 *   useIntent(kind, handlers, opts) → ref 콜백(+ api: show · hide · toggle)
 *   <Tip anchor place frame hoverable> — body 포털, role="tooltip", 03 §4-2 4단 조각(TipHead · TipHero · TipRow · TipNote …)
 */
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { intent, place } from "./tip.js";

/**
 * 요소 하나를 hover 대상으로 등록하는 ref 콜백을 돌려준다. handlers = { open, close, link, unlink, move, at }(tip.js intent).
 * opts = { group, focus, clickPin(시계열: 마우스 클릭 = 고정) }. 반환 ref 에 .api(show · hide · toggle · pin · isPinned)가 붙는다.
 */
export function useIntent(kind, handlers, opts = {}) {
  const hRef = useRef(handlers);
  hRef.current = handlers;
  const api = useRef(null);
  const { group, focus = kind === "ui", clickPin = false } = opts;
  const ref = useCallback((el) => {
    api.current?.destroy();
    api.current = el ? intent(el, kind, {
      group, focus, clickPin,
      at: hRef.current.at ? (x, y) => hRef.current.at(x, y) : undefined,
      open: (...a) => hRef.current.open?.(...a),
      close: (...a) => hRef.current.close?.(...a),
      move: (...a) => hRef.current.move?.(...a),
      link: (...a) => hRef.current.link?.(...a),
      unlink: (...a) => hRef.current.unlink?.(...a),
    }) : null;
  }, [kind, group, focus, clickPin]);
  ref.api = api;
  return ref;
}

/**
 * 떠 있는 툴팁. anchor = 요소 | DOMRect | { x, y } | () => 그중 하나. place = tip.js place 의 mode.
 * frame = "A" | "B" | "C"(B 는 폭 300 고정). hoverable = 포인터가 툴팁 위로 갈 수 있다(UI 툴팁 · 배지 카드).
 * role 기본 "tooltip"(용어 토글팁은 "note" — 낭독은 InfoTip 의 라이브 영역). boxRef = 상자 요소 ref(바깥 누름 판정용)
 */
export function Tip({ id, anchor, place: mode = "below", frame, hoverable, role = "tooltip", boxRef, className = "", children }) {
  const own = useRef(null);
  const ref = boxRef || own;
  const [pos, setPos] = useState(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const a = typeof anchor === "function" ? anchor() : anchor;
    if (!a) return;
    const r = a instanceof Element ? a.getBoundingClientRect() : a;
    const p = place({ width: el.offsetWidth, height: el.offsetHeight }, r, mode);
    setPos((o) => (o && o.left === p.left && o.top === p.top ? o : p));
  });
  return createPortal(
    <div ref={ref} id={id} role={role} data-hv-tip={hoverable ? "" : undefined}
      className={`cl-tip cl-tip-f${frame === "B" ? " cl-tip-w" : ""}${hoverable ? " cl-tip-hov" : ""}${className ? ` ${className}` : ""}`}
      style={pos ? { left: pos.left, top: pos.top } : { left: 0, top: 0, visibility: "hidden" }}>
      {children}
    </div>, document.body);
}

/* ── 4단 조각(03 §4-2): ① 머리 · ② 핵심 값 · ③ 맥락 행(최대 3) · ④ 주석 · 행동 ── */
export const TipHead = ({ chip, children }) => <div className="t-h"><span>{children}</span>{chip && <span className="t-chip">{chip}</span>}</div>;
export const TipHero = ({ side, cls = "", children }) => <div className="t-hero"><b className={cls}>{children}</b>{side && <span className={cls}>{side}</span>}</div>;
export const TipRow = ({ k, viz, children, me }) => <div className={`t-row${me ? " me" : ""}`}><span>{k}</span>{viz || <span />}<span className="n">{children}</span></div>;
export const TipGroup = ({ children }) => <div className="t-grp">{children}</div>;
export const TipNote = ({ children }) => (children ? <div className="t-n">{children}</div> : null);
export const TipAct = ({ left, children }) => <div className="t-act"><span>{left}</span>{children}</div>;
/** 밴드 막대(허용 범위 hair-strong 띠 · 목표 눈금 · 지금 ◆). cur · tg · bd = % */
export function TipBand({ cur, tg, bd }) {
  const top = Math.max(cur, tg + bd) * 1.25 || 1, F = (v) => `${Math.max(0, Math.min(100, (v / top) * 100))}%`;
  return (
    <span className="t-band" aria-hidden="true">
      <span className="bg" /><span className="ok" style={{ left: F(tg - bd), width: F(2 * bd) }} />
      <span className="tg" style={{ left: F(tg) }} /><span className="cur" style={{ left: F(cur) }}>◆</span>
    </span>
  );
}

/* ── 다른 카드 연동(03 §4-6) — 셸(배지 · footer 칩)과 화면 카드가 서로 모르므로 window 이벤트 하나로 잇는다.
   detail = { to, cue } | null(해제). to: "chk"(H-02) · "fx"(H-04 '환' + H-07 환율 타일) · "events"(P-02f 재산정 표식)
   · "chip-fails"(footer 실패 칩) · "badge-bad"(패널 흐름 배지). 보내는 쪽은 intent 의 link · unlink 에서 부른다(시간 규칙 그대로) ── */
const LINK_EV = "cl:hvlink";
export const hvLink = (detail) => dispatchEvent(new CustomEvent(LINK_EV, { detail: detail || null }));
/** 연동 받기 — to 가 맞으면 detail, 아니면 null 을 돌려준다 */
export function useHvLink(...tos) {
  const [d, setD] = useState(null);
  const key = tos.join(" ");
  useLayoutEffect(() => {
    const on = (e) => setD(e.detail && key.split(" ").includes(e.detail.to) ? e.detail : null);
    addEventListener(LINK_EV, on);
    return () => removeEventListener(LINK_EV, on);
  }, [key]);
  return d;
}

/**
 * 데이터 마크 호스트 하나(행 · 칸 여럿) — intent("mark")를 호스트에 한 번 걸고 포인터 아래 `[attr]` 요소의 번호를 키로 쓴다.
 * 반환 { ref(호스트 ref 콜백), hov: { i, pt, how } | null(지금 열린 상자), linked: i | -1(연동 · 형제 흐림 — 툴팁 250ms 뒤) }.
 * opts = { ok(i)(열 수 있는 마크인가), link(i), unlink() } — 연동은 부르는 쪽 onActive 로 넘긴다. 키보드는 부품의 행 이동이 따로 즉시 연다.
 */
export function useMarkHost(attr, opts = {}) {
  const o = useRef(opts);
  o.current = opts;
  const host = useRef(null);
  const [hov, setHov] = useState(null);
  const [linked, setLinked] = useState(-1);
  const hv = useIntent("mark", {
    at: (x, y) => {
      const el = document.elementFromPoint(x, y)?.closest?.(`[${attr}]`);
      if (!el || !host.current?.contains(el)) return null;
      const i = +el.getAttribute(attr);
      return o.current.ok && !o.current.ok(i) ? null : i;
    },
    open: (i, how, pt) => setHov({ i, how, pt }),
    move: (i, pt) => setHov((h) => (h && h.i === i ? { ...h, pt } : h)),
    close: () => setHov(null),
    link: (i) => { setLinked(i); o.current.link?.(i); },
    unlink: () => { setLinked(-1); o.current.unlink?.(); },
  });
  const ref = useCallback((el) => { host.current = el; hv(el); }, [hv]);
  return { ref, host, hov, linked };
}

/**
 * 요소 툴팁 묶음(네이티브 title 대신, 01 §3.6) — 호스트 안 `[attr="n"]` 마크마다 content(n)(JSX)를 틀 A 상자로 띄운다.
 * 시간은 데이터 마크(intent "mark"), 탭 = 고정. 반환 { ref(호스트), tip(그릴 요소), hov }
 */
export function useDataTips(attr, content, { place: mode = "below", frame = "A" } = {}) {
  const mk = useMarkHost(attr);
  const i = mk.hov?.i;
  const body = i != null ? content(i) : null;
  const tip = body ? <Tip anchor={() => mk.host.current?.querySelector(`[${attr}="${i}"]`)} place={mode} frame={frame}>{body}</Tip> : null;
  return { ref: mk.ref, tip, hov: mk.hov };
}
