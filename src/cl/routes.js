/* 라우트 표 · 옛 주소 리다이렉트 — 셸(패널·헤더) · App · 찾기 · scripts/check-redirects.mjs 가 같이 쓴다. JSX 없음(node 로 바로 읽는다). 정본 docs/redesign/02 §1.1 · §3.3 */

/** 4그룹 13화면 — [그룹 키, 그룹 이름, [[경로, 이름, 아이콘 키, 배지 종류]]] */
export const ROUTES = [
  ["overview", "개요", [["/", "홈", "home"]]],
  ["portfolio", "포트폴리오", [["/portfolio", "보유", "portfolio"], ["/performance", "성과", "performance"], ["/flows", "입출금", "flows"],
    ["/trades", "매매", "trades"], ["/dividend", "배당", "dividend"], ["/concentration", "쏠림 점검", "concentration"]]],
  ["plan", "계획", [["/allocation", "목표 대비", "allocation", "warn"], ["/allocation/settings", "목표 설정", "allocation-settings"],
    ["/allocation/contrib", "납입", "allocation-contrib"], ["/allocation/rebal", "리밸런싱", "allocation-rebal"]]],
  ["data", "데이터", [["/data", "수기 입력", "data"], ["/data/lineage", "흐름", "data-lineage", "bad"]]],
];

/** 경로 → { g, gl(그룹 이름), name } | null */
export function routeOf(path) {
  for (const [g, gl, items] of ROUTES) for (const [to, name] of items) if (to === path) return { g, gl, name };
  return null;
}

const ALLOC_TABS = ["settings", "contrib", "rebal"];

/**
 * 옛 주소 → 새 주소(한 번에 최종 주소, 2중 이동 없음). 바꿀 것이 없으면 null.
 * tab 은 버리고 나머지 쿼리(scope · p 등)는 넘긴다. 해시는 규칙이 쓰지 않으면 넘긴다.
 */
export function legacyRedirect(path, search = "", hash = "") {
  const sp = new URLSearchParams(search);
  const tab = sp.get("tab");
  sp.delete("tab");
  const url = (p, h = hash, q = sp) => { const s = q.toString(); return `${p}${s ? `?${s}` : ""}${h}`; };
  if (path === "/timeseries") return url("/performance");                                  // 13
  if (path === "/ledger") return url("/flows");                                            // 7
  if (path === "/portfolio") {
    if (hash === "#concentration") return url("/concentration", "");                       // 2
    if (tab == null) return null;
    if (!sp.has("scope")) sp.set("scope", tab);                                            // 1
    return url("/portfolio");
  }
  if (path === "/allocation") {
    if (hash === "#concentration") return url("/concentration", "");                       // 3
    if (hash === "#ledger") return url("/flows", "");                                      // 6
    if (tab == null) return null;
    return ALLOC_TABS.includes(tab) ? url(`/allocation/${tab}`) : url("/allocation");      // 5 · 4
  }
  if (path === "/performance" && tab != null) {
    if (tab === "log") return url("/flows");                                               // 8
    if (tab === "div") { sp.delete("p"); return url("/dividend"); }                        // 9
    if (tab === "dep") return url("/allocation/contrib");                                  // 10
    if (tab === "why") return url("/performance", "#causes");                              // 11
    return url("/performance");
  }
  if (path === "/data" && tab != null) return url(tab === "lineage" ? "/data/lineage" : "/data"); // 12
  if (tab != null) return url(path); // 그 밖의 ?tab= 은 버린다
  return null;
}

/** 저장된 앱 내부 URL(경로?쿼리#해시) → 리다이렉트 적용 URL */
export function migrateUrl(u) {
  const m = /^([^?#]*)(\?[^#]*)?(#.*)?$/.exec(String(u || ""));
  return (m && legacyRedirect(m[1], m[2] || "", m[3] || "")) || u;
}
