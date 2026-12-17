/* 라우트 표 · 옛 주소 리다이렉트 — 셸(패널·헤더·하단 탭·더보기 시트) · App · 찾기 · scripts/check-redirects.mjs 가 같이 쓴다. JSX 없음(node 로 바로 읽는다).
   정본 docs/redesign/02 §1.1 · §3.3(IA v2 안 B, proposals/ia-v2 §4) */

/** 4그룹 12화면 — [그룹 키, 그룹 이름, [[경로, 이름, 아이콘 키, 배지 종류]]] */
export const ROUTES = [
  ["overview", "개요", [["/", "홈", "home"]]],
  ["portfolio", "포트폴리오", [["/portfolio", "보유", "portfolio"], ["/performance", "성과", "performance"], ["/trades", "거래내역", "trades"],
    ["/dividend", "배당", "dividend"], ["/concentration", "쏠림 점검", "concentration"], ["/manual", "수기 입력", "data"]]],
  ["plan", "계획", [["/allocation", "목표", "allocation-settings", "warn"], ["/allocation/contrib", "납입", "allocation-contrib"],
    ["/allocation/rebal", "리밸런싱", "allocation-rebal"]]],
  ["manage", "관리", [["/data/lineage", "데이터 흐름", "data-lineage", "bad"], ["/data/colors", "색상", "colors"]]],
];

/** 패널 항목 없이 다른 항목을 활성으로 두는 라우트(같은 화면의 다른 상태, 02 §1.1) — 경로 → 메뉴 경로 */
export const ALIASES = { "/allocation/settings": "/allocation" };

/** 경로 → { g, gl(그룹 이름), name, to(활성 메뉴 경로) } | null. 별칭 경로는 그 메뉴 항목으로 본다 */
export function routeOf(path) {
  const to = ALIASES[path] || path;
  for (const [g, gl, items] of ROUTES) for (const [p, name] of items) if (p === to) return { g, gl, name, to };
  return null;
}

const ALLOC_TABS = ["settings", "contrib", "rebal"];
/** 옛 입출금 kind 값(dep · q · ev) → 거래내역 kind 값 */
const FLOW_KIND = { dep: ["in", "out"], q: ["q"], ev: ["ev"] };
const FLOW_ALL = "in,out,q,ev";

/**
 * 옛 주소 → 새 주소(한 번에 최종 주소, 2중 이동 없음). 바꿀 것이 없으면 null.
 * tab 은 버리고 나머지 쿼리(scope · p 등)는 넘긴다. 해시는 규칙이 쓰지 않으면 넘긴다.
 */
export function legacyRedirect(path, search = "", hash = "") {
  const sp = new URLSearchParams(search);
  const tab = sp.get("tab");
  sp.delete("tab");
  const url = (p, h = hash, q = sp) => { const s = q.toString(); return `${p}${s ? `?${s}` : ""}${h}`; };
  // 옛 입출금 → 거래내역의 입출금 · 누락 · 재산정 행. kind 변환, 없으면 넷 다. p 가 없으면 올해(옛 입출금 기본 기간)
  const flows = (h = hash) => {
    const k = (sp.get("kind") || "").split(",").flatMap((x) => FLOW_KIND[x] || []);
    sp.set("kind", k.length ? [...new Set(k)].join(",") : FLOW_ALL);
    if (!sp.has("p")) sp.set("p", "ytd");
    return url("/trades", h);
  };
  if (path === "/timeseries") return url("/performance");                                  // 13
  if (path === "/ledger" || path === "/flows") return flows();                             // 7 · 14
  if (path === "/trades") {                                                                // 15
    if (!sp.has("side")) return null;
    const side = sp.get("side");
    sp.delete("side");
    if ((side === "buy" || side === "sell") && !sp.has("kind")) sp.set("kind", side);
    return url("/trades");
  }
  if (path === "/portfolio") {
    if (hash === "#concentration") return url("/concentration", "");                       // 2
    if (tab == null) return null;
    if (!sp.has("scope")) sp.set("scope", tab);                                            // 1
    return url("/portfolio");
  }
  if (path === "/allocation") {
    if (hash === "#concentration") return url("/concentration", "");                       // 3
    if (hash === "#ledger") return flows("");                                              // 6
    if (tab == null) return null;
    return ALLOC_TABS.includes(tab) ? url(`/allocation/${tab}`) : url("/allocation");      // 5 · 4
  }
  if (path === "/performance" && tab != null) {
    if (tab === "log") return flows();                                                     // 8
    if (tab === "div") { sp.delete("p"); return url("/dividend"); }                        // 9
    if (tab === "dep") return url("/allocation/contrib");                                  // 10
    if (tab === "why") return url("/performance", "#causes");                              // 11
    return url("/performance");
  }
  if (path === "/data") return url(tab === "lineage" ? "/data/lineage" : "/manual");       // 12 · 16
  if (tab != null) return url(path); // 그 밖의 ?tab= 은 버린다
  return null;
}

/** 저장된 앱 내부 URL(경로?쿼리#해시) → 리다이렉트 적용 URL */
export function migrateUrl(u) {
  const m = /^([^?#]*)(\?[^#]*)?(#.*)?$/.exec(String(u || ""));
  return (m && legacyRedirect(m[1], m[2] || "", m[3] || "")) || u;
}
