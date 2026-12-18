/*
 * H-07 시장(04 §3.6) — 값 타일 3×2(D안: 이름 · 종가 · 변동 + 격자 스파크) c1–8, 기간 시작 0% 비교선 c9–12.
 * 비교선 = lineChart 다중 계열(지수 4, 쉼 1.25px · 강조 ink 2px, 대시 4종). hover = 카드 안 리드아웃:
 * 오른쪽 112 칸이 그 날짜 순위표로, 머리 주석이 날짜로 바뀐다(떠 있는 상자 없음). 환율은 비교선에 넣지 않는다.
 * '내 투자'는 서버 INVESTED 집계 전이라 '준비 중'(02 §5.5, 01 A2) — 선 · 끝 라벨 없이 그 자리에 `내 투자 준비 중`.
 * 타일 = 클릭 토글팁(2026-12-17 사용자 결정, 06 P-tip 규칙): hover 는 타일 테두리(진입 피드백, CSS :hover)만이고 아무것도 열지 않는다.
 * 클릭 · Enter · Space = 틀 B 상자(타일 아래, 공간 없으면 위) + 비교선의 그 지수 선 강조(host.lc.highlight). 다시 클릭 · Esc · 바깥 누름 ·
 * Tab/화살표로 떠남 · 오버레이가 열리면 닫는다. 비교선 hover = 스크럽 80ms + 클릭 고정(03 §4-5 시계열 규칙), 선 hover → 그 타일 테두리.
 */
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { lineChart, useChart } from "./charts.js";
import { CardError, Skeleton } from "./states.jsx";
import { Tip, TipHead, TipHero, TipNote } from "./tip.jsx";
import { fix, mmdd, num, pct, sg, tri, ymdDot } from "./homeFmt.js";

const ORDER = ["KOSPI", "KOSDAQ", "USDKRW", "SPX", "COMP", "JPYKRW100"];
const SHORT = { KOSPI: "코스피", KOSDAQ: "코스닥", SPX: "S&P 500", COMP: "나스닥", USDKRW: "원/달러", JPYKRW100: "원/100엔" };
const LONG = { COMP: "나스닥(나스닥 종합)" };
const DASH = { KOSPI: "5 3", KOSDAQ: "1.5 2.5", SPX: "8 3 2 3", COMP: "3 2" };
const CMP_R = 112, CMP_H = 152;

/** 스파크 눈금(04 §3.6): 1 · 2 · 2.5 · 5 × 10ⁿ 중 범위 안 2~3개 · 라벨 기준선 간격 ≥ 14px 인 가장 작은 값, 없으면 도메인을 넓힌다 */
function sparkTicks(lo, hi, span) {
  if (!(hi > lo)) { const d = Math.abs(lo) * 0.01 || 1; lo -= d; hi += d; }
  const e0 = Math.floor(Math.log10(hi - lo)) - 1, cs = [];
  for (let e = e0; e <= e0 + 3; e++) for (const m of [1, 2, 2.5, 5]) cs.push(m * 10 ** e);
  cs.sort((a, b) => a - b);
  const mk = (l, h, st) => { const t = []; for (let v = Math.ceil(l / st - 1e-9) * st; v <= h + 1e-9; v += st) t.push(+v.toFixed(6)); return t; };
  for (const st of cs) { const t = mk(lo, hi, st); if (t.length >= 2 && t.length <= 3 && (st * span) / (hi - lo) >= 14) return { lo, hi, t, st }; }
  for (const st of cs) { const l = Math.floor(lo / st) * st, h = Math.ceil(hi / st) * st, t = mk(l, h, st); if (t.length >= 2 && t.length <= 3 && (st * span) / (h - l) >= 14) return { lo: l, hi: h, t, st }; }
  return { lo, hi, t: [lo, hi], st: hi - lo };
}

const ms = (d) => Date.parse(`${String(d).slice(0, 10)}T00:00:00Z`);

function Spark({ m, isFx, from, to, SW }) {
  const SH = 56, PW = SW - 28;
  const s = (m.series || []).filter((p) => p.close != null);
  if (s.length < 2) return <svg width={SW} height={SH} aria-hidden="true" />;
  const vals = s.map((p) => p.close), tk = sparkTicks(Math.min(...vals), Math.max(...vals), 50);
  const t0 = ms(from), t1 = ms(to), fx01 = (d) => (ms(d) - t0) / (t1 - t0 || 1);
  const Y = (v) => 3 + (1 - (v - tk.lo) / (tk.hi - tk.lo)) * 50;
  const lp = s[s.length - 1];
  return (
    <svg width={SW} height={SH} className="hm-svg" aria-hidden="true">
      {tk.t.map((v) => (
        <g key={v}>
          <line x1="0" x2={PW} y1={Y(v)} y2={Y(v)} className="hm-sp-grid" />
          <text x={SW} y={Math.min(SH - 4, Math.max(12, Y(v) + 3))} textAnchor="end" className="hm-sp-lab">{tk.st < 1 ? v.toFixed(1) : num(v)}</text>
        </g>
      ))}
      <path d={s.map((p, i) => `${i ? "L" : "M"}${(fx01(p.date) * (PW - 3)).toFixed(1)},${Y(p.close).toFixed(1)}`).join("")} className="hm-sp-line" />
      <circle cx={fx01(lp.date) * (PW - 3)} cy={Y(lp.close)} r="2.5" className={isFx ? "hm-sp-end" : `hm-sp-end ${m.change > 0 ? "up" : m.change < 0 ? "down" : ""}`} />
    </svg>
  );
}

function useWidth() {
  const ref = useRef(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    setW(el.clientWidth);
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

/** 시장 카드. rg = 화면 기간, asOf = 기준일, link = 연동 표시 { cue, fx }(H-04 '환' hover · footer 환율 지연 칩 hover). 카드 테두리는 이유 칩이 있을 때만(03 §4-6), fx = 환율 타일 테두리 */
export function MarketCard({ rg, asOf, link }) {
  const q = useQuery({
    queryKey: ["market", rg.qFrom, rg.to],
    queryFn: () => api.get(`/market/overview?date_from=${rg.qFrom}&date_to=${rg.to}`),
    placeholderData: (prev) => prev,
    enabled: rg.qFrom < rg.to,
  });
  const d = q.data;
  const n = d ? (d.indices_available ? (d.indices || []).length : 0) : 4, nf = d ? (d.fx || []).length : 2;
  let body;
  if (rg.qFrom >= rg.to) body = <div className="hm-mkt-full hm-muted">기간 데이터 없음</div>;
  else if (q.isError) body = <div className="hm-mkt-full"><CardError what="시세" q={q} h={164} /></div>;
  else if (!d) body = <div className="hm-mkt-full"><Skeleton h={164} /></div>;
  else if (!n && !nf) body = <div className="hm-mkt-full hm-muted">시장 데이터 없음</div>;
  return (
    <section className={`hm-card hm-mkt hm-c1-12${link?.cue ? " hm-link" : ""}`} aria-labelledby="hm-mk-h" aria-busy={q.isFetching}>
      {link?.cue && <span className="hm-cue">{link.cue}</span>}
      <div className="hm-ch">
        <h2 id="hm-mk-h">시장</h2>
        <span className="hm-sub cl-num">{rg.label} · 지수 {n} · 환율 {nf}</span>
      </div>
      {body || <MarketBody d={d} asOf={asOf} label={rg.label} linkFx={!!link?.fx} />}
    </section>
  );
}

/** 타일 토글팁 공통 값 — 기간 시작 · 최저 · 최고 · 현지일 · 위치 문장 */
function tileVals(m, label, asOf) {
  const s = (m.series || []).filter((p) => p.close != null), vals = s.map((p) => p.close);
  const lo = vals.length ? Math.min(...vals) : m.close, hi = vals.length ? Math.max(...vals) : m.close, st = s.length ? s[0].close : m.close;
  const f = (v) => (hi > lo ? ((v - lo) / (hi - lo)) * 100 : 50);
  const ld = s.length ? s[s.length - 1].date : null, loc = !m.fx && ld && ld !== asOf ? `현지 ${mmdd(ld)}` : "";
  const fc = f(m.close), pos = fc >= 90 ? "기간 고점 부근" : fc <= 10 ? "기간 저점 부근" : `기간 범위의 ${Math.round(fc)}% 지점`;
  const pd = Math.abs(m.change || 0) >= 1000 ? 1 : 2;
  const chg = m.change == null ? "—" : `${sg(m.change)}${fix(m.change, pd)}`;
  const fxNote = m.fx && m.change ? `원화 ${m.change > 0 ? "약세로" : "강세로"} ${m.key === "JPYKRW100" ? "엔화" : "달러"} 자산 원화 평가가 ${pct(m.change_pct)} 바뀌었다.` : "";
  return { lo, hi, st, f, chip: loc || label, pos, chg, fxNote };
}
const tileSay = (m, label, asOf) => {
  const v = tileVals(m, label, asOf);
  return [`${SHORT[m.key] || m.name} ${v.chip}.`, `${fix(m.close)}, ${v.chg} (${pct(m.change_pct)}).`, `기간 시작 ${num(v.st)}, 최저 ${num(v.lo)}, 최고 ${num(v.hi)}, ${v.pos}.`, v.fxNote].filter(Boolean).join(" ");
};

/** H-07 타일 토글팁(틀 B 300): ① 이름 + 현지일 · 기간 ② 종가 · 변동 ③ 범위 막대(최저~최고, 시작 │, 지금 ●) ④ 환율 문장.
 *  '내 투자' · '차이' 행과 지수 ④ 문장은 INVESTED 집계 전이라 숨긴다(04 §3.6 상태) */
function TileTip({ m, label, asOf }) {
  const v = tileVals(m, label, asOf), up = m.close >= v.st;
  const cls = m.fx ? "" : m.change > 0 ? "up" : m.change < 0 ? "dn" : "";
  return (
    <>
      <TipHead chip={v.chip}>{SHORT[m.key] || m.name}</TipHead>
      <TipHero cls={cls} side={`${m.fx || !tri(m.change) ? "" : `${tri(m.change)} `}${v.chg} (${pct(m.change_pct)})`}>{fix(m.close)}</TipHero>
      <div className="t-rng" aria-hidden="true">
        <span className="bar">
          <i className="fill" style={{ left: `${Math.min(v.f(v.st), v.f(m.close))}%`, width: `${Math.abs(v.f(m.close) - v.f(v.st))}%`, background: m.fx ? "var(--ink)" : `var(--bar-${up ? "rise" : "fall"})` }} />
          <i className="st" style={{ left: `${v.f(v.st)}%` }} /><i className="cur" style={{ left: `${v.f(m.close)}%` }} />
        </span>
        <span className="lo">최저 {num(v.lo)}</span><span className="hi">최고 {num(v.hi)}</span>
      </div>
      <div className="t-sub">│ 기간 시작 {num(v.st)} → ● 지금 · {v.pos}</div>
      <TipNote>{v.fxNote}</TipNote>
    </>
  );
}

/** 본문 — 머리 오른쪽 주석(.hm-ch-note, 머리 행 위에 절대 위치)은 리드아웃 상태를 같이 써서 여기서 그린다 */
function MarketBody({ d, asOf, label, linkFx }) {
  const [tilesRef, tw] = useWidth();
  const [open, setOpen] = useState(null);   // 클릭으로 연 타일 번호(토글팁) — 그 지수 선을 비교선에서 강조
  const [, reflow] = useState(0);
  const tipId = useId();
  const btns = useRef([]);
  const box = useRef(null);
  const [lineHi, setLineHi] = useState(null); // 비교선 선 hover → 타일 테두리
  const [ro, setRo] = useState(null);       // 리드아웃 { date, rows }
  const idx = useMemo(() => (d.indices_available ? d.indices || [] : []), [d]);
  const all = useMemo(() => {
    const by = Object.fromEntries([...idx.map((x) => [x.key, { ...x, fx: false }]), ...(d.fx || []).map((x) => [x.key, { ...x, fx: true }])]);
    const known = ORDER.filter((k) => by[k]).map((k) => by[k]);
    return [...known, ...Object.values(by).filter((x) => !ORDER.includes(x.key))];
  }, [idx, d.fx]);
  const SW = Math.max(93, Math.floor(tw / 3 - 8 - 16 - 2 - 112 - 10));
  // 비교선: 지수 4개의 거래일 합집합, 빈 날은 직전 값(이월). 기간 시작 0% 재기준
  const cmp = useMemo(() => {
    const ser = idx.filter((x) => (x.series || []).length >= 2);
    const dates = [...new Set(ser.flatMap((x) => x.series.map((p) => p.date)))].sort();
    const series = ser.map((x) => {
      const base = x.series[0].close;
      let j = -1;
      const v = dates.map((dt) => { while (j + 1 < x.series.length && x.series[j + 1].date <= dt) j++; return j < 0 ? null : (x.series[j].close / base - 1) * 100; });
      return { key: x.key, name: SHORT[x.key] || x.name, v, kind: "index", dash: DASH[x.key], end: false, color: "ink" };
    });
    return { dates, series };
  }, [idx]);
  const keyOfS = (k) => (k == null ? null : cmp.series[k]?.key ?? null);
  const cmpLabel = `기간 시작 0% 비교선, 내 투자 준비 중, ${cmp.series.map((s) => `${s.name} ${pct(s.v[s.v.length - 1])}`).join(", ")}`;
  const chartRef = useChart((host, W) => { lineChart(host, W, {
    dates: cmp.dates, series: cmp.series, H: CMP_H, zero: 0, mr: CMP_R,
    yFmt: (v) => (v === 0 ? "0%" : `${sg(v)}${Math.abs(+v.toFixed(1))}%`),
    endFmt: (v) => pct(v, 1),
    label: cmpLabel,
    readout: (i, pin) => {
      if (i == null) { setRo(null); return; }
      const rows = cmp.series.map((s) => ({ key: s.key, name: s.name, v: s.v[i] })).filter((r) => r.v != null).sort((a, b) => b.v - a.v);
      setRo({ date: cmp.dates[i], rows, pin });
    },
    say: (i) => `${mmdd(cmp.dates[i])}, 기간 시작 대비, ${cmp.series.map((s) => `${s.name} ${pct(s.v[i])}`).join(", ")}`,
    onHighlight: (k) => setLineHi(keyOfS(k)),
  });
  // 조작 안내는 홈 정본 형식(04 §3.6)으로 덮는다 — 이름은 명사 나열, 안내는 설명(03 §5-2 aria 구조)
  if (host.tabIndex === 0) { host.setAttribute("aria-label", cmpLabel); host.setAttribute("aria-description", "←/→ · Home/End 날짜 이동"); }
  host.lc?.highlight(hiK.current); // 다시 그려도 열린 타일의 선 강조를 잇는다
  }, [cmp]);
  // 열린 타일 → 비교선 그 지수 선 강조(환율 타일은 비교선에 없어 선 강조 없음)
  const hiKey = open != null && !all[open]?.fx ? all[open]?.key ?? null : null;
  const hiK = useRef(null);
  hiK.current = hiKey == null ? null : (() => { const k = cmp.series.findIndex((s) => s.key === hiKey); return k >= 0 ? k : null; })();
  useLayoutEffect(() => { chartRef.current?.lc?.highlight(hiK.current); }, [hiKey, chartRef]);
  // `내 투자 준비 중`은 내 투자 끝 라벨 자리(오른쪽 112 칸)에 있다. 강조된 지수 끝 라벨(타일 클릭 · 선 hover)과 겹치면
  // 라벨 반대쪽으로 비킨다 — 시안의 '강조 라벨을 내 투자 라벨에서 16px 밀기'와 같은 규칙, 데이터 위치가 없는 글자 쪽을 옮긴다(03 §3-3 비교선)
  const pendRef = useRef(null);
  useLayoutEffect(() => {
    const p = pendRef.current;
    if (!p) return;
    p.style.marginTop = "";
    const lab = chartRef.current?.querySelector(".cl-end-opt.on .cl-end-label");
    if (!lab) return;
    const a = lab.getBoundingClientRect(), b = p.getBoundingClientRect(), GAP = 4, M0 = parseFloat(getComputedStyle(p).marginTop) || 0;
    if (a.bottom + GAP <= b.top || a.top - GAP >= b.bottom) return;
    const col = chartRef.current.getBoundingClientRect(), top0 = b.top - M0; // 칸 맨 위(여백 0일 때 글자 위)
    const below = a.bottom + GAP - top0, above = a.top - GAP - b.height - top0;
    p.style.marginTop = `${Math.round(top0 + below + b.height <= col.bottom ? below : Math.max(0, above))}px`;
  });
  // 토글팁 닫기(06 P-tip): 바깥 누름 · Esc(오버레이가 없을 때) · 오버레이 열림. 스크롤 · 크기 바뀜은 위치만 다시 잰다
  useEffect(() => {
    if (open == null) return undefined;
    const inside = (t) => btns.current[open]?.contains(t) || box.current?.contains(t);
    const down = (e) => { if (!inside(e.target)) setOpen(null); };
    const key = (e) => {
      if (e.key !== "Escape" || document.querySelector('[aria-modal="true"]')) return;
      e.preventDefault();
      e.stopPropagation(); // 비교선 고정 · 다른 층이 같은 Esc 로 함께 닫히지 않게
      setOpen(null);
    };
    const move = () => reflow((n) => n + 1);
    const over = () => setOpen(null);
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
  const tileKey = (e, i) => {
    const bs = btns.current.filter(Boolean);
    if (e.key === "ArrowRight") { bs[(i + 1) % bs.length].focus(); e.preventDefault(); }
    else if (e.key === "ArrowLeft") { bs[(i + bs.length - 1) % bs.length].focus(); e.preventDefault(); }
  };
  const om = open != null ? all[open] : null;
  return (
    <>
      <span className={`hm-ch-note${ro ? " ro" : ""}`} aria-hidden={ro ? "true" : undefined}>{ro ? `${ymdDot(ro.date)} · 기간 시작 대비 · 지수 ${ro.rows.length}` : "가격지수 · 현지 통화 기준"}{ro?.pin && <span className="cl-pin">고정</span>}</span>
      <div className="hm-tiles" ref={tilesRef} role="group" aria-label="지수·환율 타일">
        {all.map((m, i) => {
          const isFx = m.fx, s = m.series || [], ld = s.length ? s[s.length - 1].date : null, loc = !isFx && ld && ld !== asOf ? mmdd(ld) : "";
          const nm = SHORT[m.key] || m.name, pd = Math.abs(m.change || 0) >= 1000 ? 1 : 2;
          const chg = m.change == null ? "—" : `${sg(m.change)}${fix(m.change, pd)}`;
          const on = open === i || lineHi === m.key || (linkFx && isFx);
          return (
            <button key={m.key} ref={(el) => { btns.current[i] = el; }} type="button" data-ti={i} className={`hm-tile${on ? " on" : ""}${linkFx && isFx ? " hm-tile-link" : ""}`}
              aria-label={`${LONG[m.key] || nm} ${fix(m.close)}, ${chg} (${pct(m.change_pct)})${loc ? `, 현지 ${loc} 종가` : ""}`}
              aria-expanded={open === i} aria-controls={open === i ? tipId : undefined}
              onClick={() => setOpen((o) => (o === i ? null : i))}
              onBlur={(ev) => { if (open === i && ev.relatedTarget && !box.current?.contains(ev.relatedTarget)) setOpen(null); }}
              onKeyDown={(e) => tileKey(e, i)}>
              <span className="hm-tile-t">
                <span className="hm-tn">
                  {nm}
                  {!isFx && DASH[m.key] && <svg width="12" height="6" aria-hidden="true"><line x1="0" x2="12" y1="3" y2="3" className="hm-tile-sw" strokeDasharray={DASH[m.key]} /></svg>}
                  {loc && <span className="hm-loc">현지 {loc}</span>}
                </span>
                <span className="hm-tv">{fix(m.close)}</span>
                {isFx ? <span className="hm-tc ink">{chg} {pct(m.change_pct)}</span> : (
                  <span className={`hm-tc cl-${m.change > 0 ? "up" : m.change < 0 ? "down" : "flat"}`}>{tri(m.change) && <span className="hm-gl" aria-hidden="true">{tri(m.change)}</span>}{chg} {pct(m.change_pct)}</span>
                )}
              </span>
              <Spark m={m} isFx={isFx} from={d.date_from} to={d.date_to || asOf} SW={SW} />
            </button>
          );
        })}
      </div>
      <span className="sh-sr" role="status">{om ? tileSay(om, label, asOf) : ""}</span>
      {om && (
        <Tip id={tipId} anchor={() => btns.current[open]} place="below" frame="B" role="note" className="hm-tiletip" boxRef={box}>
          <TileTip m={om} label={label} asOf={asOf} />
        </Tip>
      )}
      <div className={`hm-cmp${ro ? " ro" : ""}`}>
        {cmp.dates.length >= 2 ? <div className="hm-cmp-host" ref={chartRef} /> : <p className="hm-muted">지수 데이터 없음</p>}
        <div className="hm-cmp-r" aria-hidden="true">
          {ro ? ro.rows.map((r) => (
            <div key={r.key} className="hm-ro-row">
              <svg width="14" height="6"><line x1="0" x2="14" y1="3" y2="3" className="hm-tile-sw" strokeDasharray={DASH[r.key]} /></svg>
              <span className="hm-ro-nm">{r.name}</span>
              <b className={`cl-num cl-${r.v > 0 ? "up" : r.v < 0 ? "down" : "flat"}`}>{pct(r.v)}</b>
            </div>
          )) : <span ref={pendRef} className="hm-mine-pend">내 투자 준비 중</span>}
        </div>
      </div>
    </>
  );
}
