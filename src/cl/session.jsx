/* O6 재로그인 모달(G-16, 06 §5.5 · 02 §2.7) — 세션 중 401 이면 띄운다. 상태는 lib/session.js.
 * Esc · scrim 으로 닫히지 않는다(닫으면 갈 곳이 없다). 첫 초점 = 다시 로그인.
 * 다시 로그인 = 지금 주소(경로 + 쿼리 + 해시, ?item= 포함)를 맡기고 로그인 화면으로. 로그인하면 App 의 LoginRoute 가 돌려보낸다. */
import { useRef } from "react";
import { useAuth } from "../lib/auth.jsx";
import { saveReturn, useSessionExpired } from "../lib/session.js";
import { Modal } from "./overlay.jsx";

export function Relogin() {
  const expired = useSessionExpired();
  const { expire } = useAuth();
  const btn = useRef(null);
  if (!expired) return null;
  const go = () => {
    const { pathname, search, hash } = window.location;
    saveReturn(pathname + search + hash);
    expire();
  };
  return (
    <Modal title="세션 만료" describedBy="ov-relogin-text" dismissible={false} initialFocus={btn}>
      <p id="ov-relogin-text" className="ov-m-text">다시 로그인하면 지금 화면으로 돌아온다.</p>
      <div className="ov-m-btns">
        <button type="button" ref={btn} className="cl-btn" onClick={go}>다시 로그인</button>
      </div>
    </Modal>
  );
}
