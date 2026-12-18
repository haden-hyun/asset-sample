/*
 * O2a 종목 시세 드로어(06 §5.1 X-01 · 08 §3.6 · 10 §3.4) — 오른쪽 480 비모달, 머리 64 고정 + 본문 스크롤.
 * 본문: 현재가 → 기간 · 차트(읽기 줄 · 가격 플롯 · 매매 띠 · 범례) → 보유 → 매매(최근 5) → 배당 → 주석.
 * 매매 표시(2026-12-18 사용자 결정, 매매 띠 대체): 매매 날마다 플롯 바닥 → 그 날 종가까지 세로 점선 + 종가 위 점.
 * 매수 = 청록(--trade-buy-mark) 점선 + 채운 점, 매도 = 호박(--trade-sell-mark) 점선 + 고리, 내 평단 = 회색(--ref-line) 가로 파선.
 * 표는 칩 + 부호 수량(잉크) + 금액.
 * 연동: 차트 스크럽 · 고정 · ↑/↓(이전 · 다음 매매) → 그 날 표 행 강조, 표 행 머묾(mark 200ms) → 그 세로선 진하게 · 나머지 흐림 + 고리.
 * 상태는 URL ?item=<코드>&ip=<기간> 이 전부이고, 셸의 ItemDrawer 가 어느 화면에서든 띄운다.
 */
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { useAccounts, useDividends, usePositions } from "../lib/queries.js";
import { useSources } from "../lib/sources.jsx";
import { CardError, PERIODS_DRAWER, Skeleton, TYPE_LABEL, takeItemOpener } from "./parts.jsx";
import { MINUS, isoMs as T, md, won, ymd } from "./format.js";
import { man1, manU, pct, tri, ymdDot } from "./homeFmt.js";
import { areaGrad, niceTicks, vGrid } from "./charts.js";
import { useOverlay } from "./overlay.jsx";
import { useIntent, useMarkHost } from "./tip.jsx";
import { DrawerResizer } from "./DrawerResize.jsx";
import "./holdings.css";

const DAY = 864e5;
const PNAME = Object.fromEntries(PERIODS_DRAWER.map(([k, l]) => [k, l]));
const SOURCE_TEXT = { asset_daily: "보유일 종가", product_price: "일봉(시세 수집)" };
const nf = new Intl.NumberFormat("ko-KR");
const nf2 = new Intl.NumberFormat("ko-KR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const dirOf = (v) => (Math.abs(v || 0) < 1e-9 ? "" : v > 0 ? "up" : "dn");
const sideW = (s) => (s === "sell" ? "매도" : "매수");
/** 단가 `265,000원` · `$128.63` · 펀드 `1,046.21원` · 1만 미만 소수 2자리 */
const pxf = (v, a) => (v == null ? "—" : a.cur === "USD" ? "$" + nf2.format(v) : (a.fund || (Math.abs(v) < 1e4 && v % 1) ? nf2.format(v) : nf.format(Math.round(v))) + "원");
const qtyU = (a) => (a.fund ? "좌" : a.crypto ? "개" : a.gold ? "g" : "주");
const qtyf = (q, a) => (a.crypto ? (+q || 0).toFixed(4) : nf.format(Math.round(q || 0))) + qtyU(a);
/** 매매 금액 — 원화 `x.x만`(1억 이상 억), 달러 `$n` */
const nf1 = new Intl.NumberFormat("ko-KR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const amtf = (v, a) => (a.cur === "USD" ? "$" + nf.format(Math.round(v)) : Math.abs(v) >= 1e8 ? `${nf1.format(v / 1e8)}억` : `${nf1.format(v / 1e4)}만`);
/** ▲ +28.00% (손익색은 부르는 쪽) */
const tpct = (r) => `${tri(+r.toFixed(2)) ? `${tri(+r.toFixed(2))} ` : ""}${pct(r)}`;
const Delta = ({ v, children }) => <span className={dirOf(+v.toFixed(2))}>{children}</span>;

/** 기간으로 자른 시세 · 매매 — 보유기간 = 응답 첫 점부터(서버가 보유 시작일부터 준다), 그 밖은 기간 일수 */
function cut(data, period) {
  const all = data?.series || [];
  if (!all.length) return { pts: [], priced: [], evs: [], t0: 0, t1: 0, endIso: null };
  const endIso = all[all.length - 1].d, t1 = T(endIso);
  const days = (PERIODS_DRAWER.find(([k]) => k === period) || [])[2];
  const t0 = period === "hold" ? T(all[0].d) : t1 - (days || 366) * DAY;
  const pts = all.filter((p) => T(p.d) >= t0);
  const evs = (data.events || []).filter((e) => T(e.d) >= t0 && T(e.d) <= t1);
  return { pts, priced: pts.filter((p) => p.close != null), evs, t0, t1, endIso };
}

/** 매매 시점 합침 — 같은 방향, 중심 간격 < 4px 면 한 선으로(금액 · 수량 · 건수 합) */
function groupPx(evs) {
  const out = [];
  ["buy", "sell"].forEach((s) => evs.filter((e) => e.side === s).sort((a, b) => a.x - b.x).forEach((e) => {
    const last = out.filter((o) => o.side === s).pop();
    if (last && e.x - last.x1 < 4) { last.amt += e.amt; last.items.push(e); last.x1 = e.x; }
    else out.push({ side: s, amt: e.amt, items: [e], x0: e.x, x1: e.x });
  }));
  return out;
}

/**
 * 종가 차트(SVG 200 = 가격 플롯 y 10–172 + x 눈금 y 194). 매매는 바닥 → 종가 세로 점선 + 종가 점(06 §5.1).
 * 선 굵기 3단계(03 §3-6): 종가 꺾은선 2 > 내 평단 가로 파선 1.5 > 매매 세로 점선 1.
 * 스크럽 = 틀 D(tip.js intent "scrub", 상자 없음): 읽기 줄이 그 날 값. 마우스 클릭 = 고정('고정' 칩). 터치 = 누른 채 끌기.
 * linkD = 표 행 머묾 날짜(띠 강조), onSel(날짜 | null) = 스크럽 · 고정 날짜(표 행 강조)
 */
function PriceChart({ data, cutv, a, avgNow, name, linkD, onSel }) {
  const host = useRef(null);
  const [W, setW] = useState(0);
  const [hi, setHi] = useState(null);
  const [pin, setPin] = useState(false);
  const idxRef = useRef(null);
  const scrub = useIntent("scrub", {
    at: (x) => idxRef.current?.(x) ?? null,
    open: (i, how) => { setHi(i); setPin(how === "pin"); },
    close: () => { setHi(null); setPin(false); },
  }, { clickPin: true });
  const hid = useId().replace(/:/g, "");
  useLayoutEffect(() => {
    const el = host.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    setW(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  const { pts, priced, evs: rawEvs, t0, t1, endIso } = cutv;
  const hd = hi == null ? null : pts[hi]?.d;
  useEffect(() => { onSel?.(hd && rawEvs.some((e) => e.d === hd) ? hd : null); }, [hd]); // eslint-disable-line react-hooks/exhaustive-deps

  if (priced.length < 2) {
    return (
      <div className="pd-chart" ref={host}>
        <div className="pd-ro" />
        <p className="pd-plot-empty">{(data.series || []).some((p) => p.close != null) ? "기간 내 시세 없음" : "시세 없음"}</p>
      </div>
    );
  }
  const H = 200, m = { l: 46, r: 62, t: 10 };
  const pb = 172; // 가격 플롯 y 10–172(매매 띠 없음), x 눈금 y 194
  const ref = avgNow ?? null;
  const vals = priced.map((p) => p.close);
  if (ref != null) vals.push(ref);
  let lo = Math.min(...vals), top = Math.max(...vals);
  const rg = top - lo || Math.abs(top) * 0.02 || 1;
  lo -= rg * 0.1; top += rg * 0.08;
  const Wd = W || 440;
  const xL = m.l, xR = Wd - m.r;
  const X = (iso) => xL + ((T(iso) - t0) / (t1 - t0 || 1)) * (xR - xL);
  const Y = (v) => m.t + (1 - (v - lo) / (top - lo)) * (pb - m.t);
  const fmt = (v) => (a.cur === "USD" ? "$" + (Math.abs(v) >= 100 ? Math.round(v) : v.toFixed(1)) : Math.abs(v) >= 1e8 ? `${+(v / 1e8).toFixed(2)}억` : Math.abs(v) >= 1e6 ? `${nf.format(Math.round(v / 1e4))}만` : Math.abs(v) >= 1e5 ? `${+(v / 1e4).toFixed(1)}만` : won(v));
  const fmtOk = (v) => {
    const u = a.cur === "USD" ? (Math.abs(v) >= 100 ? 1 : 0.1) : Math.abs(v) >= 1e8 ? 1e6 : Math.abs(v) >= 1e6 ? 1e4 : Math.abs(v) >= 1e5 ? 1e3 : 1;
    const r = v / u;
    return Math.abs(r - Math.round(r)) < 1e-6;
  };
  const grid = niceTicks(lo, top, 3, 4, false, fmtOk);
  const vg = vGrid(pts.map((p) => T(p.d)), pts.map((p) => X(p.d)), m.t, pb);
  const span = t1 - t0, xt = [];
  if (span <= 40 * DAY) {
    for (let t = t0 + DAY; t <= t1; t += DAY) if (new Date(t).getUTCDay() === 1) xt.push(new Date(t).toISOString().slice(0, 10));
  } else {
    const step = span > 200 * DAY ? 2 : 1;
    const d = new Date(t0); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + 1);
    if (step === 2 && d.getUTCMonth() % 2 === 1) d.setUTCMonth(d.getUTCMonth() + 1); // 격월은 홀수 달(1월 = 연도 표기)
    for (; d.getTime() <= t1; d.setUTCMonth(d.getUTCMonth() + step)) xt.push(d.toISOString().slice(0, 10));
  }
  // 종가 선: 보유 전(--faint) · 보유 중(평단 위 --rise · 아래 --fall). 시세 없는 날은 끊는다
  const isHeld = (p) => p.qty > 0;
  let lPre = "", lHeld = "", penP = false, penH = false;
  pts.forEach((p, i) => {
    if (p.close == null) { penP = penH = false; return; }
    const x = X(p.d).toFixed(1), y = Y(p.close).toFixed(1);
    if (isHeld(p)) {
      if (penH) lHeld += `L${x},${y}`;
      else if (i > 0 && pts[i - 1].close != null) lHeld += `M${X(pts[i - 1].d).toFixed(1)},${Y(pts[i - 1].close).toFixed(1)}L${x},${y}`;
      else lHeld += `M${x},${y}`;
      penH = true; penP = false;
    } else { lPre += `${penP ? "L" : "M"}${x},${y}`; penP = true; penH = false; }
  });
  const yRef = ref != null ? Y(ref) : null;
  const heldPts = priced.filter(isHeld);
  let area = "";
  if (heldPts.length > 1 && yRef != null) {
    let run = [];
    const flush = () => { if (run.length > 1) area += run.map((p, k) => `${k ? "L" : "M"}${X(p.d).toFixed(1)},${Y(p.close).toFixed(1)}`).join("") + `L${X(run[run.length - 1].d).toFixed(1)},${yRef.toFixed(1)}L${X(run[0].d).toFixed(1)},${yRef.toFixed(1)}Z`; run = []; };
    pts.forEach((p) => { if (p.close != null && isHeld(p)) run.push(p); else flush(); });
    flush();
  }
  // 면 D(03 §3-6): 평단 위 --rise · 아래 --fall, 보유 구간 극값 --price-area-op → 평단 0%. 평단이 없으면 면 없음(E)
  const hc = heldPts.map((p) => p.close);
  const ag = area && yRef != null ? { up: areaGrad(Y(Math.max(ref, ...hc)), yRef, "rise", "price-area-op"), dn: areaGrad(Y(Math.min(ref, ...hc)), yRef, "fall", "price-area-op") } : {};
  // 시세 없는 구간(상장 전 등) 빗금
  const hatch = [];
  const firstP = priced[0].d;
  if (T(firstP) > t0 + 3 * DAY) hatch.push([xL, X(firstP)]);
  let gapFrom = null;
  pts.forEach((p, i) => {
    if (T(p.d) < T(firstP)) return;
    if (p.close == null && gapFrom == null) gapFrom = i ? X(pts[i - 1].d) : X(p.d);
    if (p.close != null && gapFrom != null) { hatch.push([gapFrom, X(p.d)]); gapFrom = null; }
  });
  const hf = data.held_from;
  const xHold = hf && T(hf) > t0 + DAY && T(hf) <= t1 ? X(hf) : null;
  const qev = (data.quality_events || []).filter((e) => T(e.d) >= t0 && T(e.d) <= t1).map((e) => {
    const p = priced.find((x) => T(x.d) >= T(e.d)) || priced[priced.length - 1];
    return { ...e, y: Y(p.close) };
  });
  // 매매 → 그 날(또는 다음 시세일) 점, 금액 = 수량 × 체결가(펀드는 1,000좌 기준가)
  const idxOn = (d) => { const i = pts.findIndex((p) => p.close != null && T(p.d) >= T(d)); return i < 0 ? pts.length - 1 : i; };
  const evs = rawEvs.map((e) => { const i = idxOn(e.d); return { ...e, i, x: X(pts[i].d), y: Y(pts[i].close ?? priced[priced.length - 1].close), amt: Math.abs(e.qty || 0) * (e.px || 0) * (a.mul || 1) }; });
  // 매매 시점 = 같은 방향 4px 안은 한 선(가운데 x · 종가 평균). 같은 자리 매수 · 매도는 ±1.5px 나란히
  const gs = groupPx(evs).map((g) => ({ ...g, x: (g.x0 + g.x1) / 2, y: g.items.reduce((s, e) => s + e.y, 0) / g.items.length }));
  gs.forEach((g) => { if (g.side === "buy" && gs.some((o) => o.side === "sell" && Math.abs(o.x - g.x) < 3)) { g.x -= 1.5; gs.filter((o) => o.side === "sell" && Math.abs(o.x - g.x - 1.5) < 3).forEach((o) => { o.x += 1.5; }); } });
  const tradeIdx = [...new Set(evs.map((e) => e.i))].sort((p, q) => p - q);

  const last = priced[priced.length - 1];
  const yc = Y(last.close);
  const upNow = ref == null || last.close >= ref;
  let dc = 0;
  if (yRef != null && Math.abs(yc - yRef) < 20) dc = yc <= yRef ? -10 : 10;

  const h = hi == null ? null : pts[hi];
  const selD = h ? h.d : linkD;
  const selE = selD ? evs.filter((e) => e.d === selD) : [];
  const dimAll = selE.length > 0;
  const idxOf = (clientX) => {
    const r = host.current.querySelector("svg").getBoundingClientRect();
    const x = ((clientX - r.left) / r.width) * Wd;
    let b = 0, bd = Infinity;
    pts.forEach((p, i) => { const dd = Math.abs(X(p.d) - x); if (dd < bd) { bd = dd; b = i; } });
    return b;
  };
  idxRef.current = idxOf;
  const pick = (clientX) => setHi(idxOf(clientX));
  const key = (i) => scrub.api.current?.show(Math.max(0, Math.min(pts.length - 1, i)), "key");
  const onKey = (e) => {
    const cur = hi == null ? pts.length - 1 : hi;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); key(cur + (e.key === "ArrowLeft" ? -1 : 1)); }
    else if (e.key === "Home" || e.key === "End") { e.preventDefault(); key(e.key === "Home" ? 0 : pts.length - 1); }
    else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      // ↑/↓ = 이전 · 다음 매매 날짜(03 §3-2 G2), 없으면 그대로
      e.preventDefault();
      const base = hi == null ? (e.key === "ArrowUp" ? pts.length : -1) : hi;
      const k = e.key === "ArrowUp" ? tradeIdx.filter((i) => i < base).pop() : tradeIdx.find((i) => i > base);
      key(k ?? cur);
    } else if (e.key === "Escape" && hi != null) { e.preventDefault(); scrub.api.current?.hide("esc"); setHi(null); } // 스크럽 · 고정 먼저, 드로어는 다음 Esc
  };
  const nB = rawEvs.filter((e) => e.side === "buy").length, nS = rawEvs.length - nB;
  const fdr = String(pts[0].d).slice(0, 4) === String(endIso).slice(0, 4) ? md : ymd; // 해를 넘는 범위는 YY.MM.DD(03 §5-4)
  const label = `${name} 일별 종가, ${fdr(pts[0].d)}–${fdr(endIso)}, 마지막 ${pxf(last.close, a)}${ref != null ? `, 내 평단 ${pxf(ref, a)}` : ""}, 매수 ${nB}건, 매도 ${nS}건`;
  const keys = `←/→ 날짜 이동${tradeIdx.length ? ", ↑/↓ 이전 · 다음 매매" : ""}`;
  const flagX = h ? Math.min(Math.max(X(h.d) - 26, xL), xR - 52) : 0;
  const hev = h ? rawEvs.filter((e) => e.d === h.d) : [];
  const hAvg = h ? h.avg_cost ?? ref : null;
  const hpr = h && isHeld(h) && h.close != null && hAvg ? ((h.close - hAvg) / hAvg) * 100 : null;

  return (
    <div className="pd-chart" ref={host}>
      <div className="pd-ro" aria-live="polite">
        {h ? <>{ymdDot(h.d)}{pin && <span className="cl-pin">고정</span>} · 종가 <b>{h.close != null ? pxf(h.close, a) : "없음"}</b>
          {isHeld(h) ? <>{hpr != null && <> · 평단 대비 <Delta v={hpr}>{tpct(hpr)}</Delta></>} · 보유 <b>{qtyf(h.qty, a)}</b></> : " · 보유 전"}
          {hev.map((e, i) => <span key={i}> · <b>{sideW(e.side)} {qtyf(Math.abs(e.qty), a)}</b> {e.px ? pxf(e.px, a) : ""}</span>)}</>
          : <>기간 끝 {md(endIso)} · 종가 <b>{pxf(last.close, a)}</b>{ref != null && <> · 내 평단 <b>{pxf(ref, a)}</b></>}</>}
      </div>
      <svg ref={scrub} className="pd-plot" viewBox={`0 0 ${Wd} ${H}`} height={H} tabIndex={0} role="img" aria-label={label} aria-description={keys} onKeyDown={onKey}
        onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) key(hi ?? pts.length - 1); }}
        onBlur={() => { scrub.api.current?.hide(); setHi(null); }}
        onPointerDown={(e) => { if (e.pointerType === "mouse") return; e.currentTarget.setPointerCapture?.(e.pointerId); pick(e.clientX); }}
        onPointerMove={(e) => { if (e.pointerType !== "mouse" && e.buttons) pick(e.clientX); }}>
        <defs>
          <pattern id={`pd-h-${hid}`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line className="pd-hatch-l" x1="0" y1="0" x2="0" y2="6" /></pattern>
          {yRef != null && <>
            <clipPath id={`pd-cu-${hid}`}><rect x="0" y="0" width={Wd} height={yRef} /></clipPath>
            <clipPath id={`pd-cd-${hid}`}><rect x="0" y={yRef} width={Wd} height={pb - yRef + 2} /></clipPath>
            {["up", "dn"].map((k) => ag[k] && (
              <linearGradient key={k} id={`pd-${k}-${hid}`} gradientUnits="userSpaceOnUse" x1={ag[k].x1} y1={ag[k].y1} x2={ag[k].x2} y2={ag[k].y2}>
                {ag[k].stops.map((st) => <stop key={st.offset} offset={st.offset} style={{ stopColor: st.color, stopOpacity: st.opacity }} />)}
              </linearGradient>
            ))}
          </>}
        </defs>
        {hatch.filter(([a0, a1]) => a1 - a0 > 1).map(([a0, a1], i) => (
          <g key={i}>
            <rect x={a0} y={m.t} width={a1 - a0} height={pb - m.t} fill={`url(#pd-h-${hid})`} />
            {a1 - a0 > 56 && <text className="pd-ax-ui" x={a0 + 8} y={m.t + 14}>{T(firstP) > t0 + 3 * DAY && a0 === xL ? "상장 전 · 시세 없음" : "시세 없음"}</text>}
          </g>
        ))}
        <g dangerouslySetInnerHTML={{ __html: vg }} />
        {grid.map((v) => (
          <g key={v}><line className="pd-grid" x1={xL} x2={xR} y1={Y(v)} y2={Y(v)} /><text className="pd-ax" x={xL - 8} y={Y(v) + 4} textAnchor="end">{fmt(v)}</text></g>
        ))}
        <line className="pd-base" x1={xL} x2={xR} y1={pb} y2={pb} />
        {xt.map((d) => <text key={d} className="pd-ax" x={X(d)} y={H - 6} textAnchor="middle">{span <= 40 * DAY ? md(d) : `${+d.slice(5, 7) === 1 ? `${d.slice(2, 4)}년 ` : ""}${+d.slice(5, 7)}월`}</text>)}
        {ag.up && <path className="pd-area" d={area} fill={`url(#pd-up-${hid})`} clipPath={`url(#pd-cu-${hid})`} />}
        {ag.dn && <path className="pd-area" d={area} fill={`url(#pd-dn-${hid})`} clipPath={`url(#pd-cd-${hid})`} />}
        {yRef != null && <line className="pd-ref" x1={xL} x2={xR} y1={yRef} y2={yRef} />}
        {xHold != null && <g><line className="pd-holdline" x1={xHold} x2={xHold} y1={m.t} y2={pb} /><text className="pd-ax-ui" x={xHold + 6} y={m.t + 12}>보유 시작</text></g>}
        {gs.map((g, i) => {
          // 매매 시점 세로선(플롯 바닥 → 그 날 종가 점 아래, 종가 위로는 그리지 않음): 매수 --trade-buy-mark(청록) · 매도 --trade-sell-mark(호박) 점선, 꺾은선 뒤. 선택된 날은 진하게, 나머지 흐림
          const on = selD && g.items.some((e) => e.d === selD);
          return <line key={`m${i}`} className={`pd-mk pd-mk-${g.side}${on ? " pd-on" : dimAll ? " pd-dim" : ""}`} x1={g.x} x2={g.x} y1={pb} y2={Math.min(pb, g.y + 3)} />;
        })}
        {lPre && <path className="pd-line-pre" d={lPre} />}
        {yRef != null ? <>
          <path className="pd-line pd-line-up" d={lHeld} clipPath={`url(#pd-cu-${hid})`} />
          <path className="pd-line pd-line-dn" d={lHeld} clipPath={`url(#pd-cd-${hid})`} />
        </> : <path className="pd-line" d={lHeld} />}
        {gs.map((g, i) => {
          // 종가 위 점: 매수 채운 점 · 매도 고리(색 말고 모양으로도 갈린다, WCAG 1.4.1)
          const on = selD && g.items.some((e) => e.d === selD);
          return <circle key={`c${i}`} className={`pd-cap-${g.side}${dimAll && !on ? " pd-dim" : ""}`} cx={g.x} cy={g.y} r="3" />;
        })}
        {qev.map((e) => (
          <g key={e.d}><circle className="pd-qring" cx={X(e.d)} cy={e.y} r="5" /><text className="pd-qlb" x={X(e.d) + 8} y={e.y + 16}>재산정</text></g>
        ))}
        {selE.slice(0, 1).map((e) => <circle key="sel" className="pd-sel-ring" cx={gs.find((g) => g.items.includes(e))?.x ?? e.x} cy={e.y} r="5" />)}
        <circle className={`pd-end ${upNow ? "pd-end-up" : "pd-end-dn"}`} cx={X(last.d)} cy={yc} r="4" />
        <g className={`pd-pill ${upNow ? "pd-pill-up" : "pd-pill-dn"}`}><rect x={xR + 4} y={yc - 9 + dc} width={m.r - 4} height="18" rx="9" /><text x={xR + 4 + (m.r - 4) / 2} y={yc + 4 + dc} textAnchor="middle">{fmt(last.close)}</text></g>
        {yRef != null && <g className="pd-pill pd-pill-ref"><rect x={xR + 4} y={yRef - 9 - dc} width={m.r - 4} height="18" rx="9" /><text x={xR + 4 + (m.r - 4) / 2} y={yRef + 4 - dc} textAnchor="middle">평단 {fmt(ref)}</text></g>}
        {h && (
          <g>
            <line className="pd-cross" x1={X(h.d)} x2={X(h.d)} y1={m.t} y2={pb} />
            {h.close != null && <circle className="pd-dot" cx={X(h.d)} cy={Y(h.close)} r="4" />}
            <g className="pd-flag"><rect x={flagX} y={H - 19} width="52" height="18" rx="4" /><text x={flagX + 26} y={H - 6} textAnchor="middle">{ymdDot(h.d)}</text></g>
          </g>
        )}
      </svg>
    </div>
  );
}

/** 범례 — 있는 것만(P5). 매매 띠 견본은 띠와 같은 모양 */
function Legend({ cutv, data, avg, unit }) {
  const sw = (inner) => <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">{inner}</svg>;
  const hasB = cutv.evs.some((e) => e.side === "buy"), hasS = cutv.evs.some((e) => e.side === "sell");
  return (
    <div className="pd-lg">
      <span>{sw(<line className="pd-sw-up" x1="1" x2="13" y1="7" y2="7" />)}종가(평단 위 · 아래)</span>
      {avg != null && <span>{sw(<line className="pd-ref" x1="1" x2="13" y1="7" y2="7" />)}내 평단</span>}
      {cutv.pts.some((p) => p.close != null && !(p.qty > 0)) && <span>{sw(<line className="pd-line-pre" x1="1" x2="13" y1="7" y2="7" />)}보유 전</span>}
      {hasB && <span>{sw(<><line className="pd-mk pd-mk-buy" x1="7" x2="7" y1="0" y2="14" /><circle className="pd-cap-buy" cx="7" cy="7" r="3" /></>)}매수</span>}
      {hasS && <span>{sw(<><line className="pd-mk pd-mk-sell" x1="7" x2="7" y1="0" y2="14" /><circle className="pd-cap-sell" cx="7" cy="7" r="3" /></>)}매도</span>}
      {(data.quality_events || []).some((e) => T(e.d) >= cutv.t0) && <span>{sw(<circle className="pd-qring" cx="7" cy="7" r="4" />)}기준가 재산정</span>}
      {unit && <span>단위 {unit}</span>}
    </div>
  );
}

/** 매매 최근 5(표 2: 구분 칩 맨 왼쪽 + 날짜 + 부호 수량 + 금액). 행 = 클릭 동작 없는 데이터 마크 — 머묾 200ms 뒤 차트 띠 강조(onLink) */
function Trades({ cutv, a, period, selD, onLink }) {
  const evs = [...cutv.evs].sort((p, q) => (p.d < q.d ? 1 : p.d > q.d ? -1 : 0));
  const rows = evs.slice(0, 5);
  const nB = evs.filter((e) => e.side === "buy").length, nS = evs.length - nB;
  const mk = useMarkHost("data-tr");
  const hovD = mk.hov ? rows[mk.hov.i]?.d : null;
  useEffect(() => { onLink(hovD ?? null); }, [hovD]); // eslint-disable-line react-hooks/exhaustive-deps
  const on = selD || hovD;
  return (
    <section className="pd-sec" aria-labelledby="pd-tr-h">
      <h3 id="pd-tr-h">매매{evs.length > 0 && <span className="aux">{PNAME[period]} {evs.length}건 · 매수 {nB} · 매도 {nS}</span>}<Link to="/trades?kind=buy,sell">거래내역 ›</Link></h3>
      {rows.length ? (
        <>
          <table className="pd-tbl" ref={mk.ref}>
            <caption className="sr-only">최근 매매 {rows.length}건, 매수 {nB}건, 매도 {nS}건</caption>
            <colgroup><col style={{ width: 48 }} /><col style={{ width: 76 }} /><col /><col style={{ width: 104 }} /><col style={{ width: 76 }} /></colgroup>
            <thead><tr><th scope="col">구분</th><th scope="col">날짜</th><th scope="col" className="r">수량</th><th scope="col" className="r">가격</th><th scope="col" className="r">금액</th></tr></thead>
            <tbody>
              {rows.map((e, i) => (
                <tr key={`${e.d}-${i}`} data-tr={i} className={on === e.d ? "on" : undefined}>
                  <td><span className={`pd-side ${e.side === "sell" ? "s" : "b"}`}>{sideW(e.side)}</span></td>
                  <td className="n">{ymdDot(e.d)}</td>
                  <td className="r n">{e.side === "sell" ? MINUS : "+"}{qtyf(Math.abs(e.qty), a)}</td>
                  <td className="r n">{e.px ? pxf(e.px, a) : "—"}{e.px_kind === "close" ? " *" : ""}</td>
                  <td className="r n">{e.px ? amtf(Math.abs(e.qty) * e.px * (a.mul || 1), a) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.some((e) => e.px_kind === "close") && <p className="pd-note">* 그날 종가로 추정한 가격이다.</p>}
        </>
      ) : <p className="pd-empty">{PNAME[period]} 매매 없음</p>}
    </section>
  );
}

/** 배당 3열 dl. ttm = 시세 응답의 배당 요약(없으면 /dividends 에서 찾는다). 배당 원천이 없으면 섹션을 그리지 않는다 */
function Dividend({ code, a, ttm }) {
  const q = useDividends("all", "pre", { enabled: !ttm });
  if (!ttm && !q.data?.available) return null;
  let body;
  if (a.fund) body = <p className="pd-empty">재투자형 · 분배금은 기준가에 포함</p>;
  else if (a.crypto) body = <p className="pd-empty">배당 없음 · 가상자산</p>;
  else {
    const r = ttm || (q.data.products || []).find((x) => x.product_code === code);
    const dps = r ? r.ttm_dps ?? r.dps_ttm : null;
    if (!r || !dps) body = <p className="pd-empty">분배 이력 없음</p>;
    else {
      const ca = { ...a, cur: r.currency_code || a.cur, fund: false };
      body = (
        <dl className="pd-kv">
          <div><dt>주당(최근 12개월)</dt><dd>{pxf(dps, ca)}</dd></div>
          <div><dt>지급</dt><dd>{r.pays_per_year ? `연 ${r.pays_per_year}회` : "—"}</dd></div>
          <div><dt>예상 연배당</dt><dd>{r.expected_annual_krw != null ? `${manU(r.expected_annual_krw)}원` : "—"}{r.expected_is_reference && <span className="pd-chip">참고치</span>}</dd></div>
          <div><dt>시가 배당률</dt><dd>{r.yield_on_market_pct != null ? `${(+r.yield_on_market_pct).toFixed(2)}%` : "—"}</dd></div>
          <div><dt>매입가 대비</dt><dd>{r.yield_on_cost_pct != null ? `${(+r.yield_on_cost_pct).toFixed(2)}%` : "—"}</dd></div>
        </dl>
      );
    }
  }
  return (
    <section className="pd-sec" aria-labelledby="pd-dv-h">
      <h3 id="pd-dv-h">배당<Link to="/dividend">배당 ›</Link></h3>
      {body}
    </section>
  );
}

/** 드로어 본체. pos = 보유 합산 행(없으면 시세 응답만), accountsLabel = 부제의 계좌 유형 */
function PriceDrawer({ code, period, onPeriod, onClose, onReplaced, pos, accountsLabel }) {
  const src = useSources();
  const ref = useRef(null);
  const titleRef = useRef(null);
  const tid = useId();
  const q = useQuery({
    queryKey: ["price", code, period, "all"],
    queryFn: () => api.get(`/positions/${encodeURIComponent(code)}/price?period=${period}`),
    retry: (n, e) => e?.status !== 404 && n < 2,
  });
  // 오버레이 공통(X-08): D 비모달 — 열면 제목으로 초점, Esc · 본문 바깥 클릭 = 닫기. 초점 복귀는 ItemDrawer 가 한다
  useOverlay("D", { ref, onClose, onReplaced, initialFocus: titleRef });
  const [selD, setSelD] = useState(null); // 차트 스크럽 · 고정 날짜(그날 매매가 있을 때)
  const [linkD, setLinkD] = useState(null); // 표 행 머묾 날짜
  useEffect(() => { setSelD(null); setLinkD(null); }, [code, period]);

  const d = q.data;
  const name = pos?.product_name || d?.product_name || code;
  const at = pos?.asset_type || d?.asset_type;
  const a = useMemo(() => {
    const mul = pos?.multiplier || (d?.unit_note && /1,?000/.test(d.unit_note) ? 0.001 : 1);
    return { cur: pos?.currency_code || d?.currency_code || "KRW", mul, fund: Math.abs(mul - 1) > 1e-9, crypto: at === "CRYPTO", gold: at === "GOLD" };
  }, [pos, d, at]);
  const cutv = useMemo(() => cut(d, period), [d, period]);
  const series = d?.series || [];
  const lastS = series.length ? series[series.length - 1] : null;
  const now = pos?.unit_market_price ?? [...series].reverse().find((p) => p.close != null)?.close;
  const avg = pos?.unit_purchase_price ?? lastS?.avg_cost ?? null;
  const vsAvg = now != null && avg ? ((now - avg) / avg) * 100 : null;
  const c0 = cutv.priced[0]?.close, c1 = cutv.priced[cutv.priced.length - 1]?.close;
  const chg = c0 && c1 && cutv.priced.length > 1 ? ((c1 - c0) / c0) * 100 : null;
  const unitNote = d?.unit_note || (a.fund ? "원/1,000좌" : null);
  const sub = [code, accountsLabel, d ? d.source_label || SOURCE_TEXT[d.source] : null].filter(Boolean).join(" · ");
  const pl = pos ? pos.eval_krw - pos.cost_krw_real : null;
  const plp = pos?.cost_krw_real ? (pl / pos.cost_krw_real) * 100 : null;
  const failed = q.isError || d?.available === false;

  return (
    <div className="hd-drawer ov-d ov-rs pd" role="dialog" aria-labelledby={tid} ref={ref}>
      <DrawerResizer host={ref} storageKey="hja.drawerW.item" label="종목 드로어 너비" />
      <div className="pd-head">
        <div className="pd-tt">
          <h2 id={tid} ref={titleRef} tabIndex={-1} title={name}>{name}</h2>
          <div className="pd-sub">{sub}</div>
        </div>
        <button type="button" className="pd-x" aria-label="닫기" onClick={onClose}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      </div>
      <div className="pd-body">
        <section className="pd-sec" aria-label="현재가">
          {now != null ? (
            <div className="pd-val"><span className="bn">{pxf(now, a)}</span>{vsAvg != null && <span className="d">평단 대비 <Delta v={vsAvg}>{tpct(vsAvg)}</Delta></span>}</div>
          ) : q.isLoading ? <Skeleton h={30} /> : <p className="pd-empty">시세 없음</p>}
          {cutv.endIso && <div className="pd-val2">{md(cutv.endIso)} 종가{chg != null && <> · {PNAME[period]} 등락 <Delta v={chg}>{tpct(chg)}</Delta></>}</div>}
        </section>
        <section className="pd-sec" aria-label="시세">
          <div className="sh-pills sh-sm" role="group" aria-label="기간">
            {PERIODS_DRAWER.map(([k, l]) => <button key={k} type="button" aria-pressed={k === period} onClick={() => onPeriod(k)}>{l}</button>)}
          </div>
          {q.isLoading ? <Skeleton h={228} className="pd-mt8" />
            : q.isError && q.error?.status !== 404 ? <CardError what="시세" q={q} h={228} className="pd-mt8" />
              : failed ? <p className="pd-plot-empty pd-mt8">시세 없음</p>
                : <>
                  <PriceChart key={period} data={d} cutv={cutv} a={a} avgNow={avg} name={name} linkD={linkD} onSel={setSelD} />
                  <Legend cutv={cutv} data={d} avg={avg} unit={unitNote} />
                </>}
        </section>
        <section className="pd-sec" aria-labelledby="pd-ho-h">
          <h3 id="pd-ho-h">보유</h3>
          {pos ? (
            <dl className="pd-kv">
              <div><dt>수량</dt><dd>{qtyf(pos.quantity, a)}</dd></div>
              <div><dt>내 평단</dt><dd>{pxf(pos.unit_purchase_price, a)}</dd></div>
              <div><dt>평가금</dt><dd>{manU(pos.eval_krw)}원</dd></div>
              <div><dt>평가손익</dt><dd><Delta v={pl}>{tri(Math.round(pl / 1e3)) ? `${tri(pl)} ` : ""}{man1(pl)}</Delta></dd></div>
              <div><dt>수익률</dt><dd>{plp == null ? "—" : <Delta v={plp}>{tpct(plp)}</Delta>}</dd></div>
              <div><dt>비중</dt><dd>{pos.weight_pct != null ? `${(+pos.weight_pct).toFixed(1)}%` : "—"}</dd></div>
            </dl>
          ) : <p className="pd-empty">보유 없음</p>}
        </section>
        {d && !failed && <Trades cutv={cutv} a={a} period={period} selD={selD} onLink={setLinkD} />}
        {src.dividend && d && <Dividend code={code} a={a} ttm={d.dividend_ttm} />}
        {d && (
          <p className="pd-note">
            매수가는 원가 변화를 수량 변화로 나눈 추정값이다.{d.source === "asset_daily" ? " 시세는 보유한 날의 종가만 있다." : ""}{a.cur === "USD" ? " 미국 종가는 하루 늦게 반영되는 날이 있다." : ""}{a.crypto ? " 가상자산은 아침 7시 시세다." : ""}
          </p>
        )}
      </div>
    </div>
  );
}

const isPeriod = (k) => PERIODS_DRAWER.some(([x]) => x === k);

/**
 * 셸 수준 드로어 — 주소의 ?item= 이 있으면 띄운다.
 * 닫기: 히스토리에 쌓아 연 것이면 뒤로, 주소로 바로 들어왔으면 item·ip 만 지운다. 옛 주소(/portfolio?item=&p=)는 p → ip.
 */
export function ItemDrawer() {
  const [sp] = useSearchParams();
  const loc = useLocation();
  const navigate = useNavigate();
  const item = sp.get("item");
  const legacyP = item && !sp.has("ip") && loc.pathname === "/portfolio" && isPeriod(sp.get("p")) ? sp.get("p") : null;
  const raw = sp.get("ip") ?? legacyP;
  const period = isPeriod(raw) ? raw : "hold"; // 기본 = 보유기간

  const setParams = useCallback((patch) => {
    const n = new URLSearchParams(window.location.search);
    Object.entries(patch).forEach(([k, v]) => (v == null || v === "" ? n.delete(k) : n.set(k, v)));
    // setSearchParams 는 #hash 를 버리므로 쿼리만 바꿔 이동한다
    navigate({ search: n.toString() ? `?${n}` : "", hash: window.location.hash }, { replace: true, state: loc.state });
  }, [navigate, loc.state]);
  useEffect(() => {
    if (legacyP) setParams({ p: null, ip: legacyP === "hold" ? null : legacyP });
  }, [legacyP, setParams]);
  // 참조 고정 — 기간을 바꿀 때 드로어의 초점 effect 가 다시 돌지 않게
  const closeRef = useRef(null);
  closeRef.current = () => {
    if (loc.state?.item && window.history.state?.idx > 0) navigate(-1);
    else setParams({ item: null, ip: null });
  };
  const close = useCallback(() => closeRef.current(), []);
  // 다른 D(노드 상세)가 열려 슬롯을 내줄 때 — 기록을 되감지 않고 키만 지운다
  const replaced = useCallback(() => setParams({ item: null, ip: null }), [setParams]);

  // 닫히면 연 자리로 초점을 돌려준다(스크롤 그대로)
  const opener = useRef(null);
  const prev = useRef(null);
  useEffect(() => {
    if (item && !prev.current) opener.current = takeItemOpener();
    else if (item) takeItemOpener(); // 열린 채 종목만 바뀌면 남은 opener 를 버린다
    if (prev.current && !item) {
      const el = opener.current?.isConnected ? opener.current : document.querySelector(`[data-item="${CSS.escape(prev.current)}"]`);
      (el || document.querySelector("main h1"))?.focus?.({ preventScroll: true });
      opener.current = null;
    }
    prev.current = item;
  }, [item]);

  // 부제(계좌 유형) · 보유 섹션 — 보유 화면과 같은 쿼리 키로 캐시를 나눠 쓴다
  const pall = usePositions("product", null, { enabled: !!item });
  const pq = usePositions("account_product", null, { enabled: !!item });
  const aq = useAccounts({ enabled: !!item });
  if (!item) return null;
  const pos = (pall.data?.positions || []).find((p) => p.product_code === item);
  const byName = Object.fromEntries((aq.data || []).map((a) => [a.account_name, a.account_type]));
  const typeOf = (p) => p.account_type || p.account_types?.[0] || byName[p.accounts?.[0]];
  const accts = [...new Set((pq.data?.positions || []).filter((r) => r.product_code === item).map((r) => TYPE_LABEL[typeOf(r)]).filter(Boolean))].join(" + ");
  return (
    <PriceDrawer code={item} period={period} onPeriod={(k) => setParams({ ip: k === "hold" ? null : k })}
      onClose={close} onReplaced={replaced} pos={pos} accountsLabel={accts} />
  );
}
