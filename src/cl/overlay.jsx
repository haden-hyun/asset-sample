/* 오버레이 공통 동작(X-08, 06 §3.2 ~ §3.4 · §6) — useOverlay(kind) 하나 + 중앙 모달 틀 Modal · ConfirmModal.
 *
 * 분류 kind: "D" 오른쪽 드로어 · "M" 중앙 모달. P 팝오버는 셸(Shell.jsx usePop · useLayer)이 맡는다.
 *  - 슬롯: D 1 · M 1. 같은 분류를 새로 열면 먼저 열린 것을 onReplaced(없으면 onClose)로 닫는다(06 §3.2).
 *  - Esc: 가장 위 하나(M > P > D). M 은 window 캡처 단계에서 먼저 받아 아래 층으로 넘기지 않는다.
 *    D 는 document 버블 단계에서 받는다 — 셸 P 층(useLayer, document 캡처 + stopPropagation)과
 *    찾기(Search.jsx, Esc 에 preventDefault)가 먼저 가져가면 D 는 닫히지 않는다.
 *    useLayer 는 aria-modal 이 있으면 Esc 를 양보하므로 M(aria-modal=true)과 겹치지 않는다. D 에는 aria-modal 이 없다.
 *  - 초점: 열 때 initialFocus(요소 ref · 선택자 · 없으면 첫 컨트롤 · 그것도 없으면 틀 자체). 닫을 때 연 요소로 복귀
 *    (returnFocus=false 면 호출부가 맡는다 — 종목 · 노드 드로어는 교체 · 딥링크 복귀 규칙이 있어 직접 한다).
 *  - M 만: aria-modal · 초점 가둠(Tab 순환) · 뒤 inert(body 의 다른 자식 전부) · html 스크롤 잠금.
 *  - D 만: 본문(main) 안 바깥 클릭 = 닫힘. 그 클릭이 이동(다른 종목 · 노드 트리거, 링크)을 일으켰으면 닫지 않는다(교체).
 *    패널 · 헤더 · footer · 다른 오버레이 클릭은 그대로 둔다.
 *  - 열 때 window 에 "cl:overlay" 이벤트(detail.kind)를 보낸다 — P 팝오버 · hover 툴팁이 듣고 닫는 계약(셸 · Tip 쪽 연결).
 */
import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import "./overlay.css";

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
/** 보이는 초점 대상 목록 */
export const focusables = (el) => (el ? [...el.querySelectorAll(FOCUSABLE)].filter((x) => x.getClientRects().length > 0) : []);

/** 열린 층. 뒤가 위. 항목 = { kind, el(ref), close(ref), replaced(ref), dismissible(ref), at(연 시각) } */
const stack = [];
const topOf = (kind) => { for (let i = stack.length - 1; i >= 0; i--) if (stack[i].kind === kind) return stack[i]; return null; };

/* M — 가장 위 모달이 Esc · Tab 을 먼저 받는다 */
function onModalKey(e) {
  const m = topOf("M");
  if (!m) return;
  const el = m.el.current;
  if (e.key === "Escape") {
    e.preventDefault();
    e.stopPropagation();
    if (m.dismissible.current) m.close.current?.();
    return;
  }
  if (e.key !== "Tab" || !el) return;
  const f = focusables(el);
  if (!f.length) { e.preventDefault(); el.focus(); return; }
  const first = f[0], last = f[f.length - 1], at = document.activeElement;
  if (!el.contains(at)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
  else if (e.shiftKey && (at === first || at === el)) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && at === last) { e.preventDefault(); first.focus(); }
}
/* D — 위 층(M · P · 찾기)이 가져가지 않은 Esc 만 */
function onDrawerKey(e) {
  if (e.key !== "Escape" || e.defaultPrevented || topOf("M")) return;
  if (document.querySelector('[aria-modal="true"]')) return; // 이 훅 밖 모달(찾기)이 떠 있다
  const d = topOf("D");
  if (d) d.close.current?.();
}
/* D — 본문 안 바깥 클릭. 캡처 단계에서 주소를 적어 두고, 클릭 처리(다른 종목 · 노드로 교체, 링크 이동)가 끝난 뒤
   주소가 그대로일 때만 닫는다 */
function onDrawerClick(e) {
  const d = topOf("D");
  // 연 클릭 자체는 건너뛴다(그 클릭 처리 중에 열려 등록된 경우)
  if (!d || topOf("M") || e.button !== 0 || e.timeStamp <= d.at) return;
  const t = e.target;
  if (!(t instanceof Element) || !t.isConnected) return;
  const el = d.el.current;
  if (!el || el.contains(t) || !t.closest("main") || t.closest('[role="dialog"],[role="alertdialog"],[role="tooltip"]')) return;
  const href = window.location.href;
  setTimeout(() => {
    if (window.location.href === href && stack.includes(d)) d.close.current?.();
  }, 0);
}

let bound = false;
function bind(on) {
  if (on === bound) return;
  bound = on;
  const f = on ? "addEventListener" : "removeEventListener";
  window[f]("keydown", onModalKey, true);
  document[f]("keydown", onDrawerKey);
  document[f]("click", onDrawerClick, true);
}

/* M 뒤를 inert 로 — 모달 층 루트를 뺀 body 의 자식. 이미 inert 인 것은 건드리지 않는다(겹친 M 이 순서대로 되돌린다) */
function inertOthers(root) {
  const done = [];
  for (const x of document.body.children) {
    if (x === root || x.contains(root) || x.inert || x.tagName === "SCRIPT") continue;
    x.inert = true;
    done.push(x);
  }
  return () => done.forEach((x) => { x.inert = false; });
}

function pickFocus(el, initialFocus) {
  if (!el) return null;
  if (initialFocus && typeof initialFocus === "object" && "current" in initialFocus) return initialFocus.current;
  if (typeof initialFocus === "string") return el.querySelector(initialFocus);
  return focusables(el)[0] || el;
}

/**
 * 오버레이 공통 훅. 열려 있는 동안(open) 층에 올린다.
 * @param {"D"|"M"} kind
 * @param {object} o
 *   ref           틀 요소(role=dialog 가 붙은 것)
 *   onClose       닫기(Esc · 바깥 클릭 · scrim)
 *   onReplaced    같은 분류가 새로 열려 밀려날 때(기본 onClose). URL 로 여는 D 는 replace 로 키만 지우게 넘긴다
 *   open          기본 true
 *   initialFocus  ref | 선택자 | 없음(첫 컨트롤)
 *   returnFocus   닫힐 때 연 요소로 초점 복귀(기본 M true · D false)
 *   dismissible   false 면 Esc · scrim 으로 닫히지 않는다(재로그인 O6)
 */
export function useOverlay(kind, { ref, onClose, onReplaced, open = true, initialFocus, returnFocus = kind === "M", dismissible = true } = {}) {
  const close = useRef(onClose);
  const replaced = useRef(onReplaced);
  const dis = useRef(dismissible);
  close.current = onClose;
  replaced.current = onReplaced;
  dis.current = dismissible;
  const focusRef = useRef(initialFocus);
  focusRef.current = initialFocus;

  useEffect(() => {
    if (!open) return undefined;
    const opener = document.activeElement;
    const entry = { kind, el: ref, close, replaced, dismissible: dis, at: performance.now() };
    // 슬롯 하나 — 먼저 열린 같은 분류를 내보낸다
    stack.filter((x) => x.kind === kind).forEach((x) => (x.replaced.current || x.close.current)?.());
    stack.push(entry);
    bind(true);
    window.dispatchEvent(new CustomEvent("cl:overlay", { detail: { kind } }));

    let undoInert = null, prevOverflow = null;
    if (kind === "M") {
      const root = ref.current?.closest("[data-ov-root]") || ref.current;
      undoInert = root ? inertOthers(root) : null;
      prevOverflow = document.documentElement.style.overflow;
      document.documentElement.style.overflow = "hidden";
    }
    pickFocus(ref.current, focusRef.current)?.focus?.({ preventScroll: kind === "D" });

    return () => {
      const i = stack.indexOf(entry);
      if (i >= 0) stack.splice(i, 1);
      if (!stack.length) bind(false);
      if (kind === "M") {
        undoInert?.();
        if (!topOf("M")) document.documentElement.style.overflow = prevOverflow || "";
      }
      // 초점이 틀 안(또는 사라진 틀과 함께 body)에 있었을 때만 돌려준다 — 바깥을 눌러 닫았으면 그 자리 그대로
      if (returnFocus && opener instanceof HTMLElement && opener.isConnected) {
        const at = document.activeElement;
        if (!at || at === document.body || ref.current?.contains(at)) opener.focus({ preventScroll: true });
      }
    };
    // 열림 · 분류가 바뀔 때만 다시 건다(콜백은 ref 로 최신값)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, kind]);
}

/**
 * 중앙 모달 틀(M, 06 §3.1 · §5.5). body 로 포털 — scrim 이 패널까지 전체를 덮고 뒤는 inert.
 * role: "dialog"(찾기 등) | "alertdialog"(확인 · 재로그인). 제목은 title(문자열) 또는 aria-labelledby 를 직접.
 */
export function Modal({ title, describedBy, role = "alertdialog", onClose, dismissible = true, initialFocus, className = "", children }) {
  const ref = useRef(null);
  const tid = useId();
  useOverlay("M", { ref, onClose, dismissible, initialFocus });
  return createPortal(
    <div className="cl-app ov-m-layer" data-ov-root="">
      <div className="ov-scrim" aria-hidden="true" onMouseDown={() => dismissible && onClose?.()} />
      <div className={`ov-m ${className}`.trim()} role={role} aria-modal="true" aria-labelledby={title ? tid : undefined}
        aria-describedby={describedBy} ref={ref} tabIndex={-1}>
        {title && <h2 id={tid} className="ov-m-title">{title}</h2>}
        {children}
      </div>
    </div>,
    document.body,
  );
}

/**
 * 확인 모달(O7, 06 §5.5) — 제목 · 내용 · [취소][실행]. 첫 초점 = 취소(덜 위험한 쪽).
 * busy 면 실행 버튼을 잠근다(저장 슬롯, save.jsx useSaveSlot). Esc · scrim = 취소.
 */
export function ConfirmModal({ title, text, cancelLabel = "취소", confirmLabel, onCancel, onConfirm, busy = false, className = "", children }) {
  const did = useId();
  const cancelRef = useRef(null);
  return (
    <Modal title={title} describedBy={text ? did : undefined} onClose={onCancel} initialFocus={cancelRef} className={className}>
      {text && <p id={did} className="ov-m-text">{text}</p>}
      {children}
      <div className="ov-m-btns">
        <button type="button" ref={cancelRef} className="cl-btn-ghost" onClick={onCancel}>{cancelLabel}</button>
        <button type="button" className="cl-btn" disabled={busy} aria-busy={busy || undefined} onClick={onConfirm}>{confirmLabel}</button>
      </div>
    </Modal>
  );
}
