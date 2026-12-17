/* 배당 화면 공용 — 표기(03 §5-4) · 달 계산 · 크기 훅. Dividend.jsx · DivTrend.jsx · DivHistory.jsx 가 같이 쓴다 */
import { useLayoutEffect, useRef, useState } from "react";

const nf = new Intl.NumberFormat("ko-KR");
export const MINUS = "−";
/** 칸 · 막대 · 표 보조: `1억 · 8,400만 · 3.1만`, 1만 미만 `3,036원` */
export const manK = (v) => {
  const a = Math.abs(v || 0);
  if (a >= 1e8) return `${(Math.round(a / 1e7) / 10).toString().replace(/\.0$/, "")}억`;
  if (a >= 1e4) return `${nf.format(Math.round(a / 1e3) / 10)}만`;
  return `${nf.format(Math.round(a))}원`;
};
/** 툴팁 핵심 값: 만 소수 1자리 + 원, 1만 미만 `3,288원` */
export const man1u = (v) => (Math.abs(v || 0) >= 1e4 ? `${(Math.abs(v) / 1e4).toFixed(1)}만원` : `${nf.format(Math.round(Math.abs(v || 0)))}원`);
export const wonU = (v) => `${nf.format(Math.round(v || 0))}원`;
export const won = (v) => nf.format(Math.round(v || 0));
const sg = (v) => (v > 0 ? "+" : v < 0 ? MINUS : "");
/** 차이 % — 손익이 아니라 잉크 + 부호(▲▼ 없음) */
export const pctS = (a, b) => (b ? `${sg(a - b)}${Math.abs(((a - b) / b) * 100).toFixed(1)}%` : "—");
/** 26년 10월 */
export const mlab = (m) => `${m.slice(2, 4)}년 ${+m.slice(5, 7)}월`;
/** 25.11–27.10 */
export const mspan = (a, b) => `${a.slice(2, 4)}.${a.slice(5, 7)}–${b.slice(2, 4)}.${b.slice(5, 7)}`;
/** 11/03 */
export const mmdd = (iso) => `${String(iso).slice(5, 7)}/${String(iso).slice(8, 10)}`;
export const addM = (m, n) => {
  const [y, mo] = m.split("-").map(Number), t = y * 12 + mo - 1 + n;
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, "0")}`;
};
export const FREQ = { 12: "월", 4: "분기", 2: "반기", 1: "연" };
export const freq = (p) => FREQ[p] || "불규칙";
export const SCOPE_NAME = { ISA: "ISA", BROKERAGE: "위탁", PENSION_SAVINGS: "연금저축", RETIREMENT: "퇴직연금" };
/** 지급 상태 → 태그(확정은 없음) */
export const UPC = { confirmed: null, announced: "공시", announced_amount_pending: "금액 추정", projected: "추정" };
/** 지급 상태 → 예상 칸 모양: 공시 = 실선 'a', 추정 = 점선 'e' */
export const upcKind = (st) => (st === "announced" || st === "confirmed" ? "a" : "e");
export const isProj = (x) => x.kind === "projected";
export const valOf = (x) => (x ? (x.total_krw || 0) + (x.pending_krw || 0) : 0);
export const taxName = (tax) => (tax === "post" ? "세후" : "세전");
export const shortNm = (n) => String(n || "").replace(/\(샘플\)$/, "").replace(/^VANGUARD /, "");
/** 주당 배당 — 외화는 $ */
export const dpsF = (v, cur) => (v == null ? "—" : cur && cur !== "KRW" ? `$${(+v).toFixed(2)}` : `${nf.format(v)}원`);

/** 요소 폭(ResizeObserver) — [ref, width] */
export function useWidth() {
  const ref = useRef(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const m = () => setW(el.clientWidth);
    m();
    const ro = new ResizeObserver(m);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

/** 축 눈금 1 · 2 · 2.5 · 5 × 10ⁿ 중 약 n개 */
export function niceTop(max, n = 3) {
  const raw = Math.max(1, max) / n, p = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * p).find((s) => s >= raw);
  return { step, top: Math.ceil(max / step) * step || step };
}
