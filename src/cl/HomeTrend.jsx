/*
 * H-06 자산 추이(04 §3.5) — 카드 자체 기간 1년(기본) · 전체, 주 단위(금요일 + 첫 · 마지막 점).
 * 평가금 = ink 2px 선 + 면(03 §3-6 B: y축이 0이 아니라 --accent 세로 그라데이션, 평가금 최댓값 --series-area-op → 플롯 바닥 0%),
 * 넣은 원금 = --series-deposit 점선. y축 오른쪽 금액, x축 월.
 * hover = 틀 D 스크럽: 떠 있는 상자 없이 범례가 그 주 값으로 바뀌고, 플롯 안에 x · y 알약 · 간격 막대 · 두 점.
 * 마우스 = tip.js intent("scrub")(0.5px/ms 이하 80ms 뒤 시작, 지나가기만 하면 켜지지 않는다) · 클릭 = 그 주 고정(범례 '고정' 칩), 터치 = 누른 채 끌기,
 * 키보드 포커스 즉시(마지막 주) · ←/→ · Home/End · Esc, 이동마다 aria-live.
 */
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { areaGrad } from "./charts.js";
import { useIntent } from "./tip.jsx";
import { addMonths } from "./HomeRange.jsx";
import { mF, mmdd, tri, wonS, wonU, ymdDot } from "./homeFmt.js";

const PER = [["1y", "1년"], ["all", "전체"]];
const L = 0, R = 52, T = 24, B = 20;

/** 주 단위로 줄인다 — 금요일 또는 첫 · 마지막 점 */
const weekly = (pts) => pts.filter((p, i) => i === 0 || i === pts.length - 1 || new Date(`${p.date}T00:00:00Z`).getUTCDay() === 5);

function niceMoney(lo, hi, n = 4) {
  const span = hi - lo || Math.abs(hi) || 1, raw = span / n, p = 10 ** Math.floor(Math.log10(raw));
  const st = [1, 2, 2.5, 5, 10].map((m) => m * p).find((x) => x >= raw);
  const a = Math.floor(lo / st) * st, b = Math.ceil(hi / st) * st, t = [];
  for (let v = a; v <= b + st * 1e-6; v += st) t.push(v);
  return { a, b: b === a ? a + st : b, t };
}
const axLab = (v) => (Math.abs(v) >= 1e8 ? `${+(v / 1e8).toFixed(2)}억` : `${(v / 1e4).toLocaleString("ko-KR")}만`);

function useSize() {
  const ref = useRef(null);
  const [s, setS] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const up = () => setS({ w: el.clientWidth, h: el.clientHeight });
    up();
    const ro = new ResizeObserver(up);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, s];
}

/** pts = /performance/series?metric=value 의 points, quality = meta.quality */
export function TrendCard({ pts, quality }) {
  const [period, setPeriod] = useState("1y");
  const [cur, setCur] = useState(-1);
  const [live, setLive] = useState("");
  const [ref, { w: W, h: H }] = useSize();
  const pillX = useRef(null), pillY = useRef(null);
  const gid = `hm-tr-g${useId().replace(/[^\w-]/g, "")}`;
  const last = pts[pts.length - 1]?.date;
  const from = period === "1y" && last ? addMonths(last, -12) : null;
  const wk = useMemo(() => weekly(from ? pts.filter((p) => p.date > from) : pts).map((p) => ({ d: p.date, v: p.market_value_krw, p: p.invested_krw })), [pts, from]);
  const q = useMemo(() => {
    const inR = (quality || []).filter((x) => (!from || x.date > from));
    return { part: inR.filter((x) => x.grade === "partial").length, bad: inR.filter((x) => x.grade === "degraded").length };
  }, [quality, from]);
  useEffect(() => setCur(-1), [period]);
  const N = wk.length;
  const idxAt = (el, cx) => { const r = el.getBoundingClientRect(); return Math.max(0, Math.min(N - 1, Math.round(((cx - r.left) / (r.width || 1)) * (N - 1)))); };
  const hitEl = useRef(null);
  const [pin, setPin] = useState(false); // 마우스 클릭 고정(범례 '고정' 칩) — 다시 클릭 · Esc · 바깥 누름 · ←/→ 로 풀린다
  const scrub = useIntent("scrub", {
    at: (x) => (hitEl.current ? idxAt(hitEl.current, x) : null),
    open: (i, how) => { setCur(i); setPin(how === "pin"); },
    close: () => { setCur(-1); setPin(false); },
  }, { clickPin: true });
  const setHit = useCallback((el) => { hitEl.current = el; scrub(el); }, [scrub]);
  const ok = N >= 2 && W > 0 && H > 0;
  let body = null;
  if (ok) {
    const vals = wk.flatMap((o) => [o.v, o.p]);
    const { a, b, t } = niceMoney(Math.min(...vals), Math.max(...vals));
    const X = (i) => L + (i / (N - 1)) * (W - L - R), Y = (v) => T + (1 - (v - a) / (b - a)) * (H - T - B);
    const path = (k) => wk.map((o, i) => `${i ? "L" : "M"}${X(i).toFixed(1)},${Y(o[k]).toFixed(1)}`).join("");
    const months = [];
    let lastM = "";
    wk.forEach((o, i) => {
      const m = o.d.slice(0, 7), mo = +m.slice(5);
      if (m !== lastM && i > 0 && +o.d.slice(8) <= 7 && mo % 2 === 1) months.push([X(i), mo === 1 ? `${m.slice(2, 4)}년 1월` : `${mo}월`]);
      lastM = m;
    });
    const c = cur >= 0 ? wk[cur] : null;
    const ag = areaGrad(Y(Math.max(...wk.map((o) => o.v))), Y(a), "accent", "series-area-op");
    body = (
      <svg width={W} height={H} className="hm-svg" aria-hidden="true">
        {t.map((v) => (
          <g key={v}>
            <line x1={L} x2={W - R + 6} y1={Y(v)} y2={Y(v)} className="hm-hline" />
            <text x={W} y={Y(v) + 4} textAnchor="end" className="hm-ax">{axLab(v)}</text>
          </g>
        ))}
        {months.map(([x, l]) => <text key={l + x} x={x} y={H - 4} textAnchor="middle" className="hm-ax">{l}</text>)}
        {ag && <>
          <defs>
            <linearGradient id={gid} gradientUnits="userSpaceOnUse" x1={ag.x1} y1={ag.y1} x2={ag.x2} y2={ag.y2}>
              {ag.stops.map((st) => <stop key={st.offset} offset={st.offset} style={{ stopColor: st.color, stopOpacity: st.opacity }} />)}
            </linearGradient>
          </defs>
          <path d={`${path("v")}L${X(N - 1)},${Y(a)}L${X(0)},${Y(a)}Z`} className="hm-tr-area" fill={`url(#${gid})`} />
        </>}
        <path d={path("p")} className="hm-tr-dep" />
        <path d={path("v")} className="hm-tr-val" />
        <circle cx={X(N - 1)} cy={Y(wk[N - 1].v)} r="3.5" className="hm-tr-end" />
        {c && (
          <g pointerEvents="none">
            <line x1={X(cur)} x2={X(cur)} y1={T} y2={H - B} className="hm-cross" />
            <line x1={X(cur)} x2={X(cur)} y1={Y(c.p)} y2={Y(c.v)} className={`hm-tr-gap ${c.v >= c.p ? "up" : "down"}`} />
            <circle cx={X(cur)} cy={Y(c.p)} r="4" className="hm-tr-dot-p" />
            <circle cx={X(cur)} cy={Y(c.v)} r="4.5" className="hm-tr-dot-v" />
            <Pill gref={pillX} x={Math.max(30, Math.min(W - R - 30, X(cur)))} y={H - B + 1} anchor="middle" text={ymdDot(c.d)} />
            <Pill gref={pillY} x={W + 2} y={Y(c.v) - 9} anchor="end" text={mF(c.v, false)} />
          </g>
        )}
        <rect ref={setHit} x={L} y={T} width={Math.max(0, W - L - R)} height={Math.max(0, H - T - B)} fill="transparent" style={{ touchAction: "pan-y" }}
          onPointerDown={(e) => { if (e.pointerType === "mouse") return; e.currentTarget.setPointerCapture?.(e.pointerId); setCur(idxAt(e.currentTarget, e.clientX)); }}
          onPointerMove={(e) => { if (e.pointerType !== "mouse" && e.buttons) setCur(idxAt(e.currentTarget, e.clientX)); }}
          onPointerUp={(e) => e.pointerType !== "mouse" && setCur(-1)} />
      </svg>
    );
  }
  const shown = cur >= 0 ? wk[cur] : wk[N - 1];
  const say = (i) => { const o = wk[i]; return `${ymdDot(o.d)} 주, 평가금 ${wonU(o.v)}, 넣은 원금 ${wonU(o.p)}, 손익 ${wonS(o.v - o.p)}`; };
  const go = (i) => { if (i < 0) { scrub.api.current?.hide("esc"); setCur(-1); return; } scrub.api.current?.show(i, "key"); setCur(i); setLive(say(i)); };
  const onKeyDown = (e) => {
    if (N < 2) return;
    if (e.key === "ArrowLeft" || e.key === "ArrowDown") go(cur < 0 ? N - 1 : Math.max(0, cur - 1));
    else if (e.key === "ArrowRight" || e.key === "ArrowUp") go(cur < 0 ? N - 1 : Math.min(N - 1, cur + 1));
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(N - 1);
    else if (e.key === "Escape") go(-1);
    else return;
    e.preventDefault();
  };
  const g = shown ? shown.v - shown.p : 0;
  const perName = PER.find((p) => p[0] === period)[1];
  return (
    <section className="hm-card hm-h320 hm-c1-7" aria-labelledby="hm-trend-h">
      <div className="hm-ch">
        <h2 id="hm-trend-h">자산 추이</h2>
        <span className="hm-tag">카드 기간 · 화면 기간과 다름</span>
        <span className="hm-ch-r">
          {q.part > 0 && <span className="hm-q cl-num" aria-label={`일부 누락 ${q.part}일`}><span className="hm-g-part" aria-hidden="true">◐</span>{q.part}일</span>}
          {q.bad > 0 && <span className="hm-q cl-num" aria-label={`이상 ${q.bad}일`}><span className="hm-g-bad" aria-hidden="true">✖&#xFE0E;</span>{q.bad}일</span>}
          <span className="sh-pills sh-sm" role="group" aria-label="자산 추이 기간">
            {PER.map(([k, l]) => <button key={k} type="button" aria-pressed={period === k} onClick={() => setPeriod(k)}>{l}</button>)}
          </span>
        </span>
      </div>
      {N < 2 ? <div className="hm-empty-c"><b>기간 내 자산 기록 없음</b></div> : (
        <div className="hm-plot" ref={ref} tabIndex={0} role="img" onKeyDown={onKeyDown}
          onFocus={(e) => { if (e.target === e.currentTarget && e.currentTarget.matches(":focus-visible")) go(N - 1); }}
          onBlur={() => { scrub.api.current?.hide(); setCur(-1); }}
          aria-label={`자산 추이, ${perName}, 주 단위 ${N}점, 처음 ${wonU(wk[0].v)}, 마지막 ${wonU(wk[N - 1].v)}`} aria-description="←/→ 주별 값">
          <div className="hm-tr-lg">
            <span className="hm-tr-d cl-num">{cur >= 0 ? `${ymdDot(shown.d)} 주` : `최근 ${mmdd(shown.d)}`}{pin && cur >= 0 && <span className="cl-pin">고정</span>}</span>
            <span><i className="hm-lg-val" />평가금 <b className="cl-num">{mF(shown.v, false)}</b></span>
            <span><i className="hm-lg-dep" />넣은 원금 <b className="cl-num">{mF(shown.p, false)}</b></span>
            <span>손익 <b className={`cl-num cl-${g > 0 ? "up" : g < 0 ? "down" : "flat"}`}>{tri(g) && <span className="hm-gl" aria-hidden="true">{tri(g)} </span>}{mF(g)}</b></span>
            {cur >= 0 && <span>{period === "1y" ? "구간 시작" : "처음"} 대비 <b className="cl-num">{mF(shown.v - wk[0].v)}</b></span>}
          </div>
          {body}
        </div>
      )}
      <div className="sr-only" aria-live="polite">{live}</div>
    </section>
  );
}

/** 스크럽 알약(--scrub-pill-bg/-fg). 글자 폭을 재서 바탕을 맞춘다 */
function Pill({ gref, x, y, anchor, text }) {
  const tref = useRef(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => { setW((tref.current?.getComputedTextLength?.() || 0) + 12); }, [text]);
  const rx = anchor === "middle" ? x - w / 2 : x - w + 6;
  return (
    <g ref={gref} className="hm-pill">
      <rect x={rx} y={y} width={w} height="18" rx="4" />
      <text ref={tref} x={x} y={y + 12.5} textAnchor={anchor}>{text}</text>
    </g>
  );
}
