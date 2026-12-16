/* 홈 카드 숫자 표기(04 §3 글자 열, 03 §5-4) — 시안(home.tpl.html)의 man1 · manU · mF · pct 와 같은 규칙 */
import { MINUS } from "./format.js";

const nf = new Intl.NumberFormat("ko-KR");
/** 부호 — 반올림 결과가 0이면 없음 */
export const sg = (v) => (v > 0 ? "+" : v < 0 ? MINUS : "");
/** ▲ · ▼ (0이면 없음) */
export const tri = (v) => (v > 0 ? "▲" : v < 0 ? "▼" : "");
/** 부호 만 원 소수 1자리 `+222.6만`, 1억 이상 `+1.2억` */
export const man1 = (v) => {
  const a = Math.abs(v || 0), r = a >= 1e8 ? +(a / 1e8).toFixed(1) : +(a / 1e4).toFixed(1);
  return (r === 0 ? "" : sg(v)) + (a >= 1e8 ? `${r.toFixed(1)}억` : `${nf.format(r)}${Number.isInteger(r) ? ".0" : ""}만`);
};
/** 부호 없는 금액(원금 · 매수 · 목표) `9,153.9만` · `600만` · `1.2억` */
export const manU = (v) => (Math.abs(v || 0) >= 1e8 ? `${(Math.abs(v) / 1e8).toFixed(1)}억` : `${nf.format(Math.round(Math.abs(v || 0) / 1e3) / 10)}만`);
/** 축과 같은 금액(1억 이상 억 소수 2자리까지) `1억` · `9,153.9만`. signed = 부호 붙임 */
export const mF = (v, signed = true) => (signed ? sg(Math.round((v || 0) / 1e3)) : "")
  + (Math.abs(v || 0) >= 1e8 ? `${+(Math.abs(v) / 1e8).toFixed(2)}억` : `${nf.format(Math.round(Math.abs(v || 0) / 1e3) / 10)}만`);
/** 부호 퍼센트 `+0.19%` (반올림 0이면 부호 없음) */
export const pct = (v, d = 2) => (v == null ? "—" : sg(+(+v).toFixed(d)) + Math.abs(v).toFixed(d) + "%");
/** %p 차이 `−0.05%p` */
export const pp = (v, d = 2) => `${sg(+(+v).toFixed(d))}${Math.abs(v).toFixed(d)}%p`;
/** 원 단위 부호 `+498,358원` */
export const wonS = (v) => `${sg(Math.round(v || 0))}${nf.format(Math.round(Math.abs(v || 0)))}원`;
export const wonU = (v) => `${nf.format(Math.round(Math.abs(v || 0)))}원`;
/** 소수 고정 천 단위 `3,412.58` */
export const fix = (v, d = 2) => (v == null ? "—" : Math.abs(v).toLocaleString("ko-KR", { minimumFractionDigits: d, maximumFractionDigits: d }));
export const num = (v) => nf.format(v);
/** 26.10.20 */
export const ymdDot = (iso) => String(iso).slice(2, 10).replace(/-/g, ".");
/** 09/24 (04 표기: 월 · 일 두 자리) */
export const mmdd = (iso) => `${String(iso).slice(5, 7)}/${String(iso).slice(8, 10)}`;
