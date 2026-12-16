/* /api 호출 — 실패하면 ApiError(status, message=서버 detail, requestId) 를 던진다.
   /auth/ 밖 요청의 401 은 세션 만료로 알린다(재로그인 모달 O6, lib/session.js — 메서드로 읽기 · 저장을 가른다). 다시 보내지는 않는다 */
import { markExpired } from "./session.js";

export class ApiError extends Error {
  constructor(status, message, requestId) {
    super(message);
    this.status = status;
    this.requestId = requestId ?? null;
  }
}

async function request(path, options = {}) {
  try {
    return await send(path, options);
  } catch (e) {
    if (e?.status === 401 && !path.startsWith("/auth/")) markExpired(options.method);
    throw e;
  }
}

async function send(path, options) {
  // 샘플 빌드(--mode sample)만 픽스처를 읽는다. 운영 빌드에서는 상수 폴딩으로 이 줄과 api.sample.js 가 빠진다
  if (import.meta.env.VITE_SAMPLE) return (await import("./api.sample.js")).request(path, options);
  const res = await fetch(`/api${path}`, {
    credentials: "include",
    headers: { "content-type": "application/json", ...options.headers },
    ...options,
  });
  if (!res.ok) {
    let message = res.statusText;
    try {
      const body = await res.json();
      message = body.detail || message;
    } catch {
      /* JSON 본문 없음 */
    }
    throw new ApiError(res.status, message, res.headers.get("x-request-id"));
  }
  if (res.status === 204) return null;
  return res.json();
}

export const api = {
  get: (path) => request(path),
  post: (path, data) => request(path, { method: "POST", body: JSON.stringify(data) }),
  put: (path, data) => request(path, { method: "PUT", body: JSON.stringify(data) }),
};
