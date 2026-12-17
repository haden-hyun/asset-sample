/* 두 화면 이상이 쓰는 부품 — 종목 드로어 링크 · URL 쿼리 갱신 · 공통 상수(묶음·계좌 묶음·기간) · 용어 툴팁 · 빈 상태(+ 상태 변형 재수출) */
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { GLOSSARY } from "./glossary.js";
import { Tip } from "./tip.jsx";
import "./vz.css";

/* 카드 상태 변형(로딩 · 오류 · 준비 중) — states.jsx. 빈 상태는 아래 EmptyState */
export { CardError, Pending, PendingFig, Skeleton, errorCode } from "./states.jsx";

/** 계좌 유형(DB account_type) → 화면 이름 */
export const TYPE_LABEL = {
  PENSION_CREDIT: "연금저축(세공)", PENSION_NON_CREDIT: "연금저축(안세공)", IRP: "IRP", DC: "DC", ISA: "ISA",
  REGULAR: "위탁", CRYPTO: "가상자산", GOLD: "금현물", HOUSING_SUBSCRIPTION: "주택청약", INSTALLMENT_SAVINGS: "적금", CMA: "CMA",
};

/*
 * 종목 시세 드로어 열기 — 지금 주소에 ?item=코드 를 더한다(셸의 ItemDrawer 가 띄운다). 기간은 ?ip=.
 * 새로 열면 히스토리에 쌓아 뒤로 가기로 닫히게, 이미 열려 있으면 바꿔 끼운다.
 * 연 요소는 닫힌 뒤 초점을 돌려주려고 맡아 둔다(takeItemOpener 로 한 번 꺼낸다).
 */
let itemOpener = null;
export const takeItemOpener = () => { const el = itemOpener; itemOpener = null; return el; };
function itemHref(loc, code) {
  const n = new URLSearchParams(loc.search);
  n.set("item", code);
  n.delete("ip");
  return `${loc.pathname}?${n}${loc.hash || ""}`;
}
export function useOpenItem() {
  const loc = useLocation();
  const navigate = useNavigate();
  return useCallback((code, el) => {
    itemOpener = el || document.activeElement;
    const swap = new URLSearchParams(loc.search).has("item");
    navigate(itemHref(loc, code), { replace: swap, state: swap ? loc.state : { ...(loc.state || {}), item: true } });
  }, [loc, navigate]);
}
/** URL 쿼리 부분 갱신 — patch { 키: 값 }, null·"" 은 지운다. 기록을 늘리지 않게 replace 로 이동(#hash 는 버린다) */
export function useQueryPatch() {
  const [, setSp] = useSearchParams();
  return useCallback((patch) => {
    const n = new URLSearchParams(window.location.search);
    Object.entries(patch).forEach(([k, v]) => (v == null || v === "" ? n.delete(k) : n.set(k, v)));
    setSp(n, { replace: true });
  }, [setSp]);
}
/**
 * 해시 진입 스크롤 공통 훅(02 §3.3) — ready 가 되면 #id 요소로 스크롤한다. 위 카드가 늦게 그려져 밀리면
 * 2.5초 동안 따라가고, 사용자가 먼저 스크롤·키 입력을 하면 그만둔다. 이동(loc.key)마다 한 번
 */
export function useHashScroll(ready) {
  const { hash, key } = useLocation();
  useEffect(() => {
    if (!ready || !hash) return undefined;
    const el = document.getElementById(decodeURIComponent(hash.slice(1)));
    if (!el) return undefined;
    const go = () => el.scrollIntoView({ block: "start" });
    const ro = new ResizeObserver(go);
    const stop = () => { ro.disconnect(); clearTimeout(t); ["wheel", "touchstart", "keydown"].forEach((e) => window.removeEventListener(e, stop)); };
    const t = setTimeout(stop, 2500);
    ["wheel", "touchstart", "keydown"].forEach((e) => window.addEventListener(e, stop, { passive: true }));
    ro.observe(el.closest("main") || document.body); // body 는 높이가 고정이라 본문 열을 본다
    requestAnimationFrame(go);
    return stop;
  }, [ready, hash, key]);
}
/** 종목 이름 링크 — 누르면 지금 화면 위에 시세 드로어. 보조 키를 누르면 브라우저 기본 동작(새 탭 등). */
export function ItemLink({ code, children, ...rest }) {
  const loc = useLocation();
  const open = useOpenItem();
  return (
    <Link to={itemHref(loc, code)} data-item={code} aria-haspopup="dialog" {...rest}
      onClick={(e) => { if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); open(code, e.currentTarget); }}>
      {children}
    </Link>
  );
}

/** 관리 묶음 [scope_code, 라벨]. 'all' = 필터 없음 */
export const SCOPES = [["all", "전체"], ["ISA", "ISA"], ["BROKERAGE", "위탁"], ["PENSION_SAVINGS", "연금저축"], ["RETIREMENT", "퇴직연금"], ["CRYPTO", "가상자산"]];
/** 배분 묶음 이름 — DB scope_name('크립토' 등) 대신 SCOPES 라벨. 목표 없는 배분 묶음은 02 §5.3 · 13 §3.3 이름(유동성 · 목적자금).
 *  '현금성'은 계좌 묶음(CMA · 금현물 · 청약 · 적금 = LIQUIDITY + PURPOSE_SAVINGS) 이름이라 배분 묶음 하나에 쓰지 않는다. d = { scope_code, scope_name } */
const SCOPE_NAME = { ...Object.fromEntries(SCOPES), LIQUIDITY: "유동성", PURPOSE_SAVINGS: "목적자금" };
export const scopeName = (d) => SCOPE_NAME[d?.scope_code] || d?.scope_name || "";

/** 계좌 유형 11개 → 세금·인출 성격이 같은 6묶음(유동 → 장기 순). scope = 잔고 요약 탭(DB scope_code), liqk = 유동성 단계.
 *  tax · liq = O-04 세제 · 유동성 설명(08 §3.4 시안 문구, 1440 c1–8 표 폭에 맞춘 짧은 꼴).
 *  asset_type CASH 행(RP·발행어음 등)은 어느 계좌에 있든 현금성 묶음으로 간다 */
export const ACCOUNT_GROUPS = [
  { id: "invest", scope: "BROKERAGE", liqk: "free", name: "위탁", types: ["REGULAR"], tax: "과세", liq: "즉시 현금화" },
  { id: "crypto", scope: "CRYPTO", liqk: "free", name: "가상자산", types: ["CRYPTO"], tax: "과세 시행 전", liq: "24시간 거래" },
  { id: "isa", scope: "ISA", liqk: "cond", name: "ISA", types: ["ISA"], tax: "비과세 200만원", liq: "의무보유 3년" },
  { id: "cash", scope: null, liqk: "cond", name: "현금성", types: ["HOUSING_SUBSCRIPTION", "INSTALLMENT_SAVINGS", "CMA", "GOLD"], tax: "이자 비과세 포함", liq: "해지 시 혜택 소멸" },
  { id: "pension", scope: "PENSION_SAVINGS", liqk: "lock", name: "연금저축", types: ["PENSION_CREDIT", "PENSION_NON_CREDIT"], tax: "과세이연", liq: "55세 이후 수령" },
  { id: "retire", scope: "RETIREMENT", liqk: "lock", name: "퇴직연금", types: ["IRP", "DC"], tax: "과세이연", liq: "중도인출 제한" },
];

/** 기간 [키(서버 preset), 라벨, 일수] */
export const PERIODS = [["1m", "1개월", 31], ["3m", "3개월", 92], ["6m", "6개월", 183], ["1y", "1년", 366], ["all", "전체", Infinity]];
/** 성과 · 입출금 · 매매 기간 — 02 §2.5 · §3.1 공통 세트 순서(1주 · 직접은 홈 전용). '올해' = 1월 1일부터 */
export const PERIODS_PERF = [["1m", "1개월"], ["3m", "3개월"], ["ytd", "올해"], ["6m", "6개월"], ["1y", "1년"], ["all", "전체"]];
/** 시세 드로어 기간 — 기본 '보유기간'(이번 보유 시작일부터). 시세가 최대 1년이라 '전체' 없음 */
export const PERIODS_DRAWER = [["hold", "보유기간", null], ...PERIODS.filter(([k]) => k !== "all")];

/** 용어 토글팁(원형 i 아이콘, 06 P-tip · 03 §4-5). term = GLOSSARY 키. hover · 포커스로는 열지 않는다(hover = 아이콘 색만).
 *  열기: 클릭 · 탭 · Enter · Space — 모두 button 의 click 이벤트(뗄 때, WCAG 2.5.2), 0ms.
 *  닫기: 다시 누름 · Esc · 바깥 누름 · Tab 으로 버튼을 떠남 · D/M 오버레이가 열림('cl:overlay'). 스크롤은 닫지 않고 자리만 다시 잰다.
 *  초점은 옮기지 않는다(조작 없음). 낭독은 버튼 옆 상시 라이브 영역(role="status")이 맡는다 — 열 때 내용을 넣는다.
 *  P 하나 규칙: 다른 P(셸 팝오버 · 다른 토글팁)를 누르면 그쪽의 바깥 누름으로 이것이 닫히고, 이것을 누르면 그쪽이 닫힌다.
 *  ≤760 은 아래 시트(cl.css). proposals/hover/click-vs-delay U-2 A · U-5 A */
/** 용어 토글팁 자리 — 버튼 가운데 아래 8(폭 290 기준, 아래 공간이 없으면 위) */
const itAnchor = (b) => { if (!b) return null; const r = b.getBoundingClientRect(), l = r.left + r.width / 2 - 145; return { left: l, right: l + 290, top: r.top - 2, bottom: r.bottom + 2, width: 290, height: r.height + 4 }; };
export function InfoTip({ term, extra = "" }) {
  const g = GLOSSARY[term];
  const id = useId();
  const btn = useRef(null);
  const box = useRef(null);
  const [open, setOpen] = useState(false);
  const [, reflow] = useState(0);
  useEffect(() => {
    if (!open) return undefined;
    const inside = (t) => btn.current?.contains(t) || box.current?.contains(t);
    const down = (e) => { if (!inside(e.target)) setOpen(false); };
    const key = (e) => {
      if (e.key !== "Escape" || document.querySelector('[aria-modal="true"]')) return;
      e.preventDefault();
      e.stopPropagation(); // 아래 층(드로어) · hover 툴팁 · 차트 고정이 같은 Esc 로 함께 닫히지 않게(P > D)
      setOpen(false);
    };
    const move = () => reflow((n) => n + 1);
    const over = () => setOpen(false);
    document.addEventListener("pointerdown", down, true);
    document.addEventListener("keydown", key, true);
    addEventListener("scroll", move, { capture: true, passive: true });
    addEventListener("resize", move);
    addEventListener("cl:overlay", over);
    return () => {
      document.removeEventListener("pointerdown", down, true);
      document.removeEventListener("keydown", key, true);
      removeEventListener("scroll", move, { capture: true });
      removeEventListener("resize", move);
      removeEventListener("cl:overlay", over);
    };
  }, [open]);
  if (!g) return null;
  const [t, d0, f, e, n] = g; // 이름 · 정의 · 식 · 예 · 덧붙임 — 빈 칸은 그리지 않는다. extra = 화면이 붙이는 문장(배당 묶음 문장 등)
  const d = extra ? `${d0} ${extra}` : d0;
  return (
    <>
      <button ref={btn} type="button" className="cl-info" aria-label={`${t} 설명`} aria-expanded={open} aria-controls={open ? id : undefined}
        onClick={() => setOpen((o) => !o)}
        onBlur={(ev) => { if (ev.relatedTarget && !box.current?.contains(ev.relatedTarget)) setOpen(false); }}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7.5v.01" /></svg></button>
      <span className="sh-sr" role="status">{open ? [`${t}.`, d, f, e, n].filter(Boolean).join(" ") : ""}</span>
      {open && (
        <Tip id={id} anchor={() => itAnchor(btn.current)} place="below" role="note" className="cl-infotip" boxRef={box}>
          <div className="cl-it-t">{t}</div><div>{d}</div>{f && <div className="cl-it-f">{f}</div>}{e && <div className="cl-it-e">{e}</div>}{n && <div className="cl-it-n">{n}</div>}
        </Tip>)}
    </>
  );
}

/** 길이 가변 문장(흐름 실패 사유 · 수기 입력 오류) — 숨긴 title 대신 상시 표시(click-vs-delay K44 · 03 §4-7 필수 정보).
 *  2줄까지 보이고 넘치면 `펼침` 버튼으로 행 안에서 펼친다(다시 누르면 `접기`). 버튼 누름은 행의 클릭으로 올라가지 않는다 */
export function WrapText({ text, className = "" }) {
  const ref = useRef(null);
  const [over, setOver] = useState(false);
  const [open, setOpen] = useState(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || open) return undefined;
    const m = () => setOver(el.scrollHeight > el.clientHeight + 1);
    m();
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(m);
    ro?.observe(el);
    return () => ro?.disconnect();
  }, [text, open]);
  if (!text) return null;
  return (
    <span className={`cl-wrap2${open ? " open" : ""}${className ? ` ${className}` : ""}`}>
      <span ref={ref} className="cl-wrap2-t">{text}</span>
      {(over || open) && <button type="button" className="cl-wrap2-b" aria-expanded={open} onClick={(e) => { e.stopPropagation(); setOpen((o) => !o); }}>{open ? "접기" : "펼침"}</button>}
    </span>
  );
}

/** 빈 상태 — title(`대상 + 없음`) · body(왜 비었나·무엇을 하면 되나) · action = { label, onClick }(행위 버튼 1개).
 *  h = 카드 본문 높이(px)를 주면 그 높이로 고정하고 02 §2.8 '빈 상태' 치수(머리 아래 24 · 제목 14 · 본문 13)를 쓴다 */
export function EmptyState({ title, body, action, h }) {
  return (
    <div className={`cl-empty${h ? " vz-empty" : ""}`} style={h ? { height: h } : undefined} role="status">
      <b>{title}</b>
      {body && <span>{body}</span>}
      {action && <button type="button" className="cl-btn-ghost" onClick={action.onClick}>{action.label}</button>}
    </div>
  );
}
