/*
 * 홈 화면 기간(04 §6.1 · 01 §3.7 ⑤ · 02 §3.1) — 헤더 H-R 슬롯 기간 세그먼트 + `직접` O8 팝오버(06 §5.4).
 * 순서 1주 · 1개월 · 3개월 · 올해 · 6개월 · 1년 · 전체 · 직접. 기본 1개월(URL 비움), 1주는 ?r=1w 명시.
 * 직접 = ?r=custom&from=&to= (옛 ?from=&to= 만 있는 주소도 직접으로 읽는다).
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { isoMs } from "./format.js";
import { mmdd } from "./homeFmt.js";

export const RANGES = [["1w", "1주"], ["1m", "1개월"], ["3m", "3개월"], ["ytd", "올해"], ["6m", "6개월"], ["1y", "1년"], ["all", "전체"], ["custom", "직접"]];
export const DEFAULT_RANGE = "1m";
const MONTHS = { "1m": 1, "3m": 3, "6m": 6, "1y": 12 };

/** ISO 날짜 문자열(UTC) 더하기 */
export const addDays = (iso, n) => new Date(isoMs(iso) + n * 864e5).toISOString().slice(0, 10);
export const addMonths = (iso, n) => {
  const [y, m, d] = iso.split("-").map(Number);
  const last = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 + n, Math.min(d, last))).toISOString().slice(0, 10);
};
export const daysBetween = (a, b) => Math.round((isoMs(b) - isoMs(a)) / 864e5);

/**
 * URL(?r= · ?from=&to=) → 화면 기간 { r, qFrom, from, to, note, label, days, past }.
 * API는 date_from 날의 종가를 시작값으로 쓰므로 qFrom = 보이는 시작일(from)의 하루 전. 올해 = 1월 1일 전날.
 */
export function resolveRange(sp, asOf, first) {
  let r = sp.get("r") || (sp.get("from") || sp.get("to") ? "custom" : DEFAULT_RANGE);
  if (!RANGES.some(([k]) => k === r)) r = DEFAULT_RANGE;
  let qFrom, to = asOf, note = "";
  if (r === "custom") {
    to = sp.get("to") && sp.get("to") < asOf ? sp.get("to") : asOf;
    if (sp.get("to") && sp.get("to") > asOf) note = `${mmdd(asOf)}까지 반영`;
    const f = sp.get("from") || addMonths(to, -1);
    qFrom = addDays(f, -1);
  } else if (MONTHS[r]) qFrom = addMonths(asOf, -MONTHS[r]);
  else if (r === "ytd") qFrom = `${+asOf.slice(0, 4) - 1}-12-31`;
  else if (r === "all") qFrom = first;
  else qFrom = addDays(asOf, -7);
  if (qFrom < first) { qFrom = first; note = note || `데이터 ${mmdd(first)}부터`; }
  if (qFrom > to) qFrom = to;
  const label = r === "custom" ? `${mmdd(addDays(qFrom, 1))}–${mmdd(to)}` : RANGES.find((x) => x[0] === r)[1];
  return { r, qFrom, from: addDays(qFrom, 1), to, note, label, days: daysBetween(qFrom, to), past: to !== asOf };
}

/** 기간 → URL 쿼리(1개월 = 비움) */
export const rangeQuery = (k) => (k === DEFAULT_RANGE ? {} : { r: k });

/** O8 기간 직접 입력 — 300 폭, `직접` 아래 8 · 오른쪽 맞춤. 비모달 role=dialog, 첫 초점 = 시작 날짜, 바깥 누름 · Tab 이탈 · Esc 닫힘 */
function RangePop({ anchor, init, min, max, onApply, onClose }) {
  const ref = useRef(null);
  const [v, setV] = useState(init);
  const [pos, setPos] = useState(null);
  const bad = v.from && v.to && v.from > v.to;
  useLayoutEffect(() => {
    const place = () => {
      const r = anchor.current?.getBoundingClientRect();
      if (r) setPos({ top: r.bottom + 8, left: Math.max(8, r.right - 300) });
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [anchor]);
  useEffect(() => {
    ref.current?.querySelector("input")?.focus();
    const down = (e) => { if (!ref.current?.contains(e.target) && !anchor.current?.contains(e.target)) onClose(false); };
    document.addEventListener("pointerdown", down, true);
    return () => document.removeEventListener("pointerdown", down, true);
  }, [anchor, onClose]);
  const submit = (e) => {
    e.preventDefault();
    if (!bad && v.from && v.to) onApply(v);
  };
  return (
    <form ref={ref} className="sh-pop hm-o8" role="dialog" aria-label="기간 직접 입력" style={pos || { visibility: "hidden" }} onSubmit={submit}
      onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); e.nativeEvent.stopImmediatePropagation?.(); onClose(true); } }}
      onBlur={(e) => { if (e.relatedTarget && !ref.current?.contains(e.relatedTarget) && !anchor.current?.contains(e.relatedTarget)) onClose(false); }}>
      <h3>기간 직접 입력</h3>
      <label className="hm-o8-f"><span>시작</span><input type="date" min={min} max={max} value={v.from} onChange={(e) => setV({ ...v, from: e.target.value })} /></label>
      <label className="hm-o8-f"><span>끝</span><input type="date" min={min} max={max} value={v.to} onChange={(e) => setV({ ...v, to: e.target.value })} /></label>
      {bad && <p className="hm-o8-err" role="alert">시작이 끝보다 늦음</p>}
      <div className="hm-o8-act">
        <button type="button" className="cl-btn-ghost" onClick={() => onClose(true)}>취소</button>
        <button type="submit" className="cl-btn" disabled={bad || !v.from || !v.to}>적용</button>
      </div>
    </form>
  );
}

/** 헤더 기간 세그먼트(H-R3). rg = resolveRange 결과, first = 첫 보유일, asOf = 기준일. onPick(k) · onCustom({from, to}) */
export function HomePeriod({ rg, first, asOf, onPick, onCustom }) {
  const [open, setOpen] = useState(false);
  const btn = useRef(null);
  const close = (refocus) => { setOpen(false); if (refocus) btn.current?.focus(); };
  return (
    <>
      <div className="sh-pills" role="group" aria-label="화면 기간">
        {RANGES.map(([k, l]) => k === "custom" ? (
          <button key={k} ref={btn} type="button" aria-pressed={rg?.r === k} aria-haspopup="dialog" aria-expanded={open} disabled={!rg}
            onClick={() => setOpen((o) => !o)}>{l}</button>
        ) : (
          <button key={k} type="button" aria-pressed={rg?.r === k} disabled={!rg} onClick={() => { setOpen(false); onPick(k); }}>{l}</button>
        ))}
      </div>
      {open && rg && (
        <RangePop anchor={btn} init={{ from: rg.from, to: rg.to }} min={addDays(first, 1)} max={asOf} onClose={close}
          onApply={(v) => { setOpen(false); onCustom(v); btn.current?.focus(); }} />
      )}
    </>
  );
}
