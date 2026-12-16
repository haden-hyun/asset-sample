/* 로그인 상태 — status: "checking" | "in" | "out", userId(알면), login(id, password), logout(), expire()(세션 중 401 → 로그인 화면)
 * login 은 로그인 화면과 재로그인 모달(O6) 둘 다 쓴다. 성공하면 만료 표시를 지우고 다른 탭에 알린다(lib/session.js announceLogin). */
import { createContext, useContext, useEffect, useState } from "react";
import { api } from "./api.js";
import { announceLogin, clearExpired } from "./session.js";

const AuthContext = createContext(null);

/** /auth/me 응답에서 아이디(필드 이름은 서버 미확인 — 있으면 쓴다) */
const idOf = (me) => (me && typeof me === "object" ? me.id ?? me.username ?? me.user_id ?? null : null);

export function AuthProvider({ children }) {
  const [status, setStatus] = useState("checking");
  const [userId, setUserId] = useState(null);

  useEffect(() => {
    api
      .get("/auth/me")
      .then((me) => {
        const id = idOf(me);
        if (typeof id === "string" && id) setUserId(id);
        setStatus("in");
      })
      .catch(() => setStatus("out"));
  }, []);

  async function login(id, password) {
    await api.post("/auth/login", { id, password });
    setUserId(id);
    clearExpired();
    announceLogin();
    setStatus("in");
  }

  async function logout() {
    await api.post("/auth/logout", {});
    setStatus("out");
  }

  /** 세션 만료를 받아들이고 로그인 화면으로(재로그인 모달 O6 의 '다른 계정으로 로그인'). 서버 호출 없음 */
  function expire() {
    clearExpired();
    setStatus("out");
  }

  return <AuthContext.Provider value={{ status, userId, login, logout, expire }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
