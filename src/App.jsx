import { useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { useAuth } from "./lib/auth.jsx";
import { Shell } from "./cl/Shell.jsx";
import { ErrorBoundary } from "./components/ErrorBoundary.jsx";
import Login from "./pages/Login.jsx";
import Home from "./cl/Home.jsx";
import Performance from "./cl/Performance.jsx";
import Holdings from "./cl/Holdings.jsx";
import Trades from "./cl/Trades.jsx";
import Allocation, { Concentration } from "./cl/Allocation.jsx";
import { DividendPage } from "./cl/Dividend.jsx";
import Data from "./cl/Data.jsx";
import Colors from "./cl/Colors.jsx";
import { legacyRedirect } from "./cl/routes.js";
import { Relogin } from "./cl/session.jsx";
import { clearReturn, peekReturn } from "./lib/session.js";

/** 로그인 확인 후 셸 안에 화면을 그린다 */
function RequireAuth({ children }) {
  const { status } = useAuth();
  if (status === "checking") return null;
  if (status === "out") return <Navigate to="/login" replace />;
  return (
    <>
      <Shell>
        <ErrorBoundary label="이 화면">{children}</ErrorBoundary>
      </Shell>
      <Relogin />
    </>
  );
}

/** 로그인 화면 — 로그인되면 재로그인(O6) '다른 계정으로 로그인'이 맡긴 주소(쿼리 · 해시 포함), 없으면 홈으로.
 *  같은 계정 재로그인은 O6 모달 안에서 끝나 이 화면을 거치지 않는다 */
function LoginRoute() {
  const { status } = useAuth();
  if (status === "in") return <BackTo />;
  return <Login />;
}
function BackTo() {
  useEffect(() => clearReturn(), []);
  return <Navigate to={peekReturn() || "/"} replace />;
}

/** 12화면 + 별칭 1(목표 편집 /allocation/settings, 패널 항목 없음 — routes.js ALIASES). 02 §1.1. 하위 화면은 prop 으로 고른다(01 §3.5) */
const PAGES = [
  ["/", <Home />],
  ["/portfolio", <Holdings />],
  ["/performance", <Performance />],
  ["/trades", <Trades />],
  ["/dividend", <DividendPage />],
  ["/concentration", <Concentration />],
  ["/manual", <Data tab="manual" />],
  ["/allocation", <Allocation tab="status" />],
  ["/allocation/settings", <Allocation tab="settings" />],
  ["/allocation/contrib", <Allocation tab="contrib" />],
  ["/allocation/rebal", <Allocation tab="rebal" />],
  ["/data/lineage", <Data tab="lineage" />],
  ["/data/colors", <Colors />],
];

export default function App() {
  const { pathname, search, hash } = useLocation();
  // 옛 주소(tab 쿼리 · #concentration · #ledger · /ledger · /timeseries · /flows · /data · side 쿼리) → 최종 주소 한 번에
  const moved = legacyRedirect(pathname, search, hash);
  if (moved) return <Navigate to={moved} replace />;
  return (
    <Routes>
      <Route path="/login" element={<LoginRoute />} />
      {PAGES.map(([path, element]) => (
        <Route key={path} path={path} element={<RequireAuth>{element}</RequireAuth>} />
      ))}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
