/* O6 재로그인 모달(G-16, 06 §5.5 · 02 §2.7) — 세션 중 401 이면 띄우고 모달 안에서 바로 로그인한다. 상태는 lib/session.js.
 *  - 화면 · 입력값을 그대로 둔다(로그인 화면으로 나가지 않는다). 실패했던 저장은 다시 보내지 않는다 — 로그인하면 초점이
 *    모달을 연 요소(대개 저장 버튼)로 돌아가고 사용자가 다시 누른다. 멱등 키(01 §4.1 A8)는 호출부가 그대로 들고 있다.
 *  - Esc · scrim 으로 닫히지 않는다(닫으면 갈 곳이 없다). 첫 초점 = 아이디를 알면 비밀번호, 모르면 아이디.
 *  - 로그인 실패 = 모달 유지, 문구는 aria-live 로 읽는다. 비밀번호만 비우고 다시 초점.
 *  - '다른 계정으로 로그인' = 입력값이 사라진다는 확인 뒤에만 로그인 화면으로(지금 주소를 맡긴다 → LoginRoute 가 돌려보냄).
 *  - 다른 탭에서 로그인하면(storage 신호) · 탭으로 돌아오면 /auth/me 로 세션을 확인하고 살아 있으면 저절로 닫는다.
 *  - 닫히면(어느 쪽이든) 401 로 실패해 있던 읽기 쿼리를 다시 부른다. */
import { useEffect, useId, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { useAuth } from "../lib/auth.jsx";
import { LOGIN_SIGNAL, clearExpired, saveReturn, useSessionExpired } from "../lib/session.js";
import { Modal } from "./overlay.jsx";

const TEXT = {
  read: "다시 로그인하면 이 화면에서 그대로 이어 간다.",
  save: "저장되지 않았다. 입력한 값은 그대로 있다. 다시 로그인한 뒤 저장을 다시 누른다.",
};
const LEAVE_TEXT = "로그인 화면으로 가면 이 화면에 입력한 값이 사라진다.";

export function Relogin() {
  const expired = useSessionExpired();
  const qc = useQueryClient();
  const was = useRef(expired);

  // 세션 확인 — 다른 탭 로그인 신호 · 탭 복귀. /auth/ 요청이라 401 이어도 다시 만료로 표시하지 않는다
  useEffect(() => {
    if (!expired) return undefined;
    let alive = true;
    const probe = () => api.get("/auth/me").then(() => alive && clearExpired(), () => {});
    const onStorage = (e) => { if (e.key === LOGIN_SIGNAL) probe(); };
    const onVisible = () => { if (document.visibilityState === "visible") probe(); };
    window.addEventListener("storage", onStorage);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      alive = false;
      window.removeEventListener("storage", onStorage);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [expired]);

  // 만료 → 해제: 401 로 실패한 채 화면에 걸린 읽기를 다시 부른다(쓰기는 다시 보내지 않는다)
  useEffect(() => {
    if (was.current && !expired) qc.refetchQueries({ type: "active", predicate: (q) => q.state.status === "error" });
    was.current = expired;
  }, [expired, qc]);

  return expired ? <ReloginModal kind={expired} /> : null;
}

function ReloginModal({ kind }) {
  const { userId, login, expire } = useAuth();
  const [id, setId] = useState(userId || "");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const idRef = useRef(null);
  const pwRef = useRef(null);
  const stayRef = useRef(null);
  const textId = useId();
  const errId = useId();
  const knownId = Boolean(userId);
  const first = knownId ? pwRef : idRef;

  // 화면 전환(로그인 ↔ 이동 확인) 때 초점. 처음 열 때는 Modal 의 initialFocus 가 맡는다
  const mounted = useRef(false);
  useEffect(() => {
    if (!mounted.current) { mounted.current = true; return; }
    (leaving ? stayRef : first).current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leaving]);

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    if (!id.trim() || !password) {
      setError(!id.trim() ? "아이디를 입력한다." : "비밀번호를 입력한다.");
      (!id.trim() ? idRef : pwRef).current?.focus();
      return;
    }
    setError("");
    setBusy(true);
    try {
      await login(id.trim(), password); // 성공하면 clearExpired → 이 모달이 닫히고 초점은 연 요소로
    } catch (err) {
      setBusy(false);
      setPassword("");
      setError(err?.message || "로그인하지 못했다.");
      pwRef.current?.focus();
    }
  }

  function toLoginPage() {
    const { pathname, search, hash } = window.location;
    saveReturn(pathname + search + hash);
    expire();
  }

  return (
    <Modal title="세션 만료" describedBy={textId} dismissible={false} initialFocus={first} className="ov-relogin">
      {leaving ? (
        <>
          <p id={textId} className="ov-m-text">{LEAVE_TEXT}</p>
          <div className="ov-m-btns">
            <button type="button" ref={stayRef} className="cl-btn-ghost" onClick={() => setLeaving(false)}>돌아가기</button>
            <button type="button" className="cl-btn" onClick={toLoginPage}>로그인 화면으로</button>
          </div>
        </>
      ) : (
        <form onSubmit={submit} noValidate>
          <p id={textId} className="ov-m-text">{TEXT[kind] || TEXT.read}</p>
          <div style={{ display: "grid", gap: 12, marginTop: 16 }}>
            <div className="field">
              <label htmlFor="ov-relogin-id">아이디</label>
              <input id="ov-relogin-id" ref={idRef} type="text" autoComplete="username" value={id} readOnly={knownId}
                style={knownId ? { color: "var(--muted)" } : undefined}
                aria-invalid={!knownId && error && !id.trim() ? true : undefined} onChange={(e) => setId(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="ov-relogin-pw">비밀번호</label>
              <input id="ov-relogin-pw" ref={pwRef} type="password" autoComplete="current-password" value={password}
                aria-describedby={errId} aria-invalid={error && id.trim() ? true : undefined} onChange={(e) => setPassword(e.target.value)} />
            </div>
          </div>
          <p id={errId} className="error-text" aria-live="assertive" style={{ marginTop: error ? 10 : 0 }}>{error}</p>
          <div className="ov-m-btns" style={{ justifyContent: "space-between", alignItems: "center" }}>
            <button type="button" className="cl-btn-ghost" onClick={() => setLeaving(true)}>다른 계정으로 로그인</button>
            <button type="submit" className="cl-btn" disabled={busy} aria-busy={busy || undefined}>{busy ? "확인 중" : "로그인"}</button>
          </div>
        </form>
      )}
    </Modal>
  );
}
