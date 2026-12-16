/* 세션 중 401(O6 · G-16, 06 §5.5 · 01 §3.6) — 상태만 둔다. 화면(모달 안 로그인)은 src/cl/session.jsx.
 *
 * api.js 가 /auth/ 밖 요청에서 401 을 받으면 markExpired(method) 를 부른다. 시작 시점 /auth/me 401 은 로그인 화면으로 가는
 * 기존 흐름(AuthProvider)이라 여기 오지 않는다. 자동 재전송은 하지 않는다 — 화면 · 입력값을 그대로 두고 모달 안에서
 * 다시 로그인한 뒤 사용자가 저장을 다시 누른다(06 §5.5). 쓰기 요청(GET 밖)이 401 이었으면 상태 "save" 로 문구를 바꾼다.
 * 다른 탭에서 로그인하면 localStorage 신호(announceLogin)가 storage 이벤트로 와서 모달이 세션을 확인하고 닫힌다.
 * '다른 계정으로 로그인'(로그인 화면으로 이동)일 때만 돌아올 주소(경로 + 쿼리 + 해시)를 sessionStorage 에 맡긴다.
 */
import { useSyncExternalStore } from "react";

/** null = 살아 있음 · "read" = 읽기 중 401 · "save" = 쓰기(저장) 중 401 */
let expired = null;
const subs = new Set();
const emit = () => subs.forEach((f) => f());

export function markExpired(method = "GET") {
  const kind = String(method).toUpperCase() === "GET" ? "read" : "save";
  if (expired === kind || expired === "save") return; // 저장 실패는 뒤이은 읽기 401 로 덮지 않는다
  expired = kind;
  emit();
}
export function clearExpired() {
  if (!expired) return;
  expired = null;
  emit();
}
const subscribe = (f) => { subs.add(f); return () => subs.delete(f); };
const snap = () => expired;
/** 세션 만료 상태 — null 이 아니면 재로그인 모달(O6)을 띄운다 */
export const useSessionExpired = () => useSyncExternalStore(subscribe, snap, snap);

/* 탭 사이 로그인 신호 — 값은 시각뿐(아이디 · 토큰 없음). 세션 자체는 쿠키라 탭이 같이 쓴다 */
export const LOGIN_SIGNAL = "cl.login";
export function announceLogin() {
  try { localStorage.setItem(LOGIN_SIGNAL, String(Date.now())); } catch { /* 저장소 막힘 — 다른 탭은 화면 복귀 때 확인한다 */ }
}

const RETURN_KEY = "cl.returnTo";
/** 로그인 뒤 돌아올 주소를 맡긴다. 앱 안 경로(/로 시작, //로 시작하지 않음)만 받는다 */
export function saveReturn(url) {
  if (typeof url !== "string" || !url.startsWith("/") || url.startsWith("//")) return;
  try { sessionStorage.setItem(RETURN_KEY, url); } catch { /* 저장소 막힘 — 홈으로 돌아간다 */ }
}
/** 맡긴 주소(없으면 null). 렌더 중에 읽으므로 지우지 않는다 — 이동한 뒤 clearReturn() */
export function peekReturn() {
  try {
    const url = sessionStorage.getItem(RETURN_KEY);
    return url && url.startsWith("/") && !url.startsWith("//") && !url.startsWith("/login") ? url : null;
  } catch {
    return null;
  }
}
export function clearReturn() {
  try { sessionStorage.removeItem(RETURN_KEY); } catch { /* 무시 */ }
}

// 개발 서버 전용 — 샘플 픽스처는 401 을 내지 않아 콘솔에서 O6 를 띄워 본다(window.__clExpire(), 저장 중이면 __clExpire("POST")). 빌드에서는 빠진다
if (import.meta.env.DEV && typeof window !== "undefined") window.__clExpire = (method) => markExpired(method);
