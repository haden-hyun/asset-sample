/* 로그인 상태 — status: "checking" | "in" | "out", login(id, password), logout(), expire()(세션 중 401 → 재로그인) */
import { createContext, useContext, useEffect, useState } from "react";
import { api } from "./api.js";
import { clearExpired } from "./session.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [status, setStatus] = useState("checking");

  useEffect(() => {
    api
      .get("/auth/me")
      .then(() => setStatus("in"))
      .catch(() => setStatus("out"));
  }, []);

  async function login(id, password) {
    await api.post("/auth/login", { id, password });
    clearExpired();
    setStatus("in");
  }

  async function logout() {
    await api.post("/auth/logout", {});
    setStatus("out");
  }

  /** 세션 만료를 받아들이고 로그인 화면으로(재로그인 모달 O6 의 '다시 로그인'). 서버 호출 없음 */
  function expire() {
    clearExpired();
    setStatus("out");
  }

  return <AuthContext.Provider value={{ status, login, logout, expire }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
