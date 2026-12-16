/* 저장 슬롯 · 이탈 확인(01 §3.6 ④, X-09 06 §4.1 · §5.5).
 *
 * useSaveSlot() — 제출 하나만 진행한다. 진행 중 다시 부르면(버튼 연타 · Enter · 확인 창 확정 연타) 무시한다.
 *   실패는 그대로 던진다. 401 이면 api.js 가 재로그인 모달(O6)을 띄우고, 호출부는 입력값 · dirty 를 지우지 않는다(자동 재전송 없음).
 *
 * useLeaveGuard(dirty, opts) — 저장 안 한 변경이 있으면
 *   ① 새로고침 · 탭 닫기 = 브라우저 beforeunload 확인
 *   ② 앱 안 링크(<a href>, 패널 · 탭바 · 본문 링크) 클릭 = 가로채서 O7 확인 모달(`저장 안 한 변경`, 머무르기 · 이동)
 *   ③ 링크가 아닌 이동(묶음 바꾸기 등) = 호출부가 await confirmLeave() 가 true 일 때만 진행
 *   BrowserRouter(main.jsx)라 useBlocker 를 쓸 수 없어 ②는 document 캡처 단계에서 라우터보다 먼저 받는다.
 *   막지 못하는 것: 뒤로 가기(popstate), 찾기(O1) 결과처럼 navigate() 로 바로 옮기는 이동.
 *   반환 { dialog, confirmLeave } — dialog 를 화면에 그린다.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ConfirmModal } from "./overlay.jsx";

export function useSaveSlot() {
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const run = useCallback(async (fn) => {
    if (lock.current) return undefined;
    lock.current = true;
    setBusy(true);
    try {
      return await fn();
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }, []);
  return { busy, run };
}

const LEAVE_TITLE = "저장 안 한 변경";
const LEAVE_TEXT = "이동하면 바꾼 목표 비중이 사라진다.";

/** 기본 판정: 다른 경로면 이탈. 같은 경로의 쿼리 · 해시 변경(종목 드로어 ?item= 등)은 이탈이 아니다 */
const otherPath = (url) => url.pathname !== window.location.pathname;

/**
 * @param {boolean} dirty
 * @param {object} [o]
 *   text     확인 문장(기본 목표 설정 문구)
 *   isLeave  (URL) => boolean — 이 링크가 이탈인지(기본 다른 경로)
 */
export function useLeaveGuard(dirty, { text = LEAVE_TEXT, isLeave = otherPath } = {}) {
  const navigate = useNavigate();
  const [ask, setAsk] = useState(null); // { resolve }
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;
  const isLeaveRef = useRef(isLeave);
  isLeaveRef.current = isLeave;

  const confirmLeave = useCallback(() => {
    if (!dirtyRef.current) return Promise.resolve(true);
    return new Promise((resolve) => setAsk((prev) => { prev?.resolve(false); return { resolve }; }));
  }, []);

  useEffect(() => {
    if (!dirty) return undefined;
    const unload = (e) => { e.preventDefault(); e.returnValue = ""; };
    const click = (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target instanceof Element ? e.target.closest("a[href]") : null;
      if (!a || a.hasAttribute("download") || (a.target && a.target !== "_self")) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin || !isLeaveRef.current(url)) return;
      e.preventDefault();
      e.stopPropagation(); // 라우터 Link · NavLink 의 클릭 처리까지 가지 않게
      confirmLeave().then((ok) => { if (ok) navigate(url.pathname + url.search + url.hash); });
    };
    window.addEventListener("beforeunload", unload);
    document.addEventListener("click", click, true);
    return () => {
      window.removeEventListener("beforeunload", unload);
      document.removeEventListener("click", click, true);
    };
  }, [dirty, confirmLeave, navigate]);

  const done = (ok) => { ask?.resolve(ok); setAsk(null); };
  const dialog = ask ? (
    <ConfirmModal title={LEAVE_TITLE} text={text} cancelLabel="머무르기" confirmLabel="이동"
      onCancel={() => done(false)} onConfirm={() => done(true)} />
  ) : null;
  return { dialog, confirmLeave };
}
