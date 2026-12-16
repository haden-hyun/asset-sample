/* 세션 중 401(O6 · G-16, 06 §5.5 · 01 §3.6) — 상태만 둔다. 화면(재로그인 모달)은 src/cl/session.jsx.
 *
 * api.js 가 /auth/ 밖 요청에서 401 을 받으면 markExpired() 를 부른다. 시작 시점 /auth/me 401 은 로그인 화면으로 가는
 * 기존 흐름(AuthProvider)이라 여기 오지 않는다. 자동 재전송은 하지 않는다(저장 중 401 이면 입력값 · dirty 는 화면이 유지).
 * 돌아올 주소(경로 + 쿼리 + 해시)는 sessionStorage 에 두고 로그인 직후 한 번 꺼낸다.
 */
import { useSyncExternalStore } from "react";

let expired = false;
const subs = new Set();
const emit = () => subs.forEach((f) => f());

export function markExpired() {
  if (expired) return;
  expired = true;
  emit();
}
export function clearExpired() {
  if (!expired) return;
  expired = false;
  emit();
}
const subscribe = (f) => { subs.add(f); return () => subs.delete(f); };
const snap = () => expired;
/** 세션 만료 여부 — true 면 재로그인 모달(O6)을 띄운다 */
export const useSessionExpired = () => useSyncExternalStore(subscribe, snap, snap);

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

// 개발 서버 전용 — 샘플 픽스처는 401 을 내지 않아 콘솔에서 O6 를 띄워 본다(window.__clExpire()). 빌드에서는 빠진다
if (import.meta.env.DEV && typeof window !== "undefined") window.__clExpire = markExpired;
