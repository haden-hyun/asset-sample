/*
 * H-07 시장(04 §3.6) — 값 타일 3×2(D안: 이름 · 종가 · 변동 + 격자 스파크) c1–8, 기간 시작 0% 비교선 c9–12.
 * 비교선 = lineChart 다중 계열(지수 4, 쉼 1.25px · 강조 ink 2px, 대시 4종). hover = 카드 안 리드아웃:
 * 오른쪽 112 칸이 그 날짜 순위표로, 머리 주석이 날짜로 바뀐다(떠 있는 상자 없음). 환율은 비교선에 넣지 않는다.
 * '내 투자'는 서버 INVESTED 집계 전이라 '준비 중'(02 §5.5, 01 A2) — 선 · 끝 라벨 없이 그 자리에 `내 투자 준비 중`.
 * 타일 hover · 포커스 ↔ 비교선 그 지수 선 강조(host.lc.highlight / onHighlight). 타일 → 선 강조는 연동이라 tip.js 데이터 마크
 * 시간(머무름 200ms + 250ms 뒤, 03 §4-5)을 따르고, 키보드 포커스는 즉시다. 타일 테두리(진입 피드백)는 CSS :hover 로 즉시.
 */
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { lineChart, useChart } from "./charts.js";
import { CardError, Skeleton } from "./states.jsx";
import { useMarkHost } from "./tip.jsx";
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
      {body || <MarketBody d={d} asOf={asOf} linkFx={!!link?.fx} />}
    </section>
  );
}

/** 본문 — 머리 오른쪽 주석(.hm-ch-note, 머리 행 위에 절대 위치)은 리드아웃 상태를 같이 써서 여기서 그린다 */
function MarketBody({ d, asOf, linkFx }) {
  const [tilesRef, tw] = useWidth();
  const [hi, setHi] = useState(null);       // 타일 → 비교선 강조 지수 키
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
  const cmpLabel = `기간 시작 0% 비교선 · 내 투자 준비 중 · ${cmp.series.map((s) => `${s.name} ${pct(s.v[s.v.length - 1])}`).join(" · ")}`;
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
    say: (i) => `${mmdd(cmp.dates[i])} · 기간 시작 대비 · ${cmp.series.map((s) => `${s.name} ${pct(s.v[i])}`).join(" · ")}`,
    onHighlight: (k) => setLineHi(keyOfS(k)),
  });
  // lineChart 기본 낭독 꼬리('…옮깁니다.')는 03 §5 글자 규칙과 맞지 않아 홈 정본 형식(04 §3.6)으로 덮는다
  if (host.tabIndex === 0) host.setAttribute("aria-label", `${cmpLabel} · ←/→ · Home/End 날짜 이동`);
  }, [cmp]);
  const highlight = (key) => {
    setHi(key);
    const k = cmp.series.findIndex((s) => s.key === key);
    chartRef.current?.lc?.highlight(k >= 0 ? k : null);
  };
  // 지나가는 손에는 선 강조를 붙이지 않는다 — 환율 타일은 비교선에 없어 대상 아님
  const tm = useMarkHost("data-ti", { ok: (i) => !all[i]?.fx, link: (i) => highlight(all[i]?.key ?? null), unlink: () => highlight(null) });
  const tmRef = tm.ref;
  const setTiles = useCallback((el) => { tilesRef.current = el; tmRef(el); }, [tilesRef, tmRef]); // 안정된 ref — 다시 그릴 때 intent 등록이 풀리지 않게
  const tileKey = (e, i) => {
    const bs = [...e.currentTarget.parentElement.querySelectorAll(".hm-tile")];
    if (e.key === "ArrowRight") { bs[(i + 1) % bs.length].focus(); e.preventDefault(); }
    else if (e.key === "ArrowLeft") { bs[(i + bs.length - 1) % bs.length].focus(); e.preventDefault(); }
  };
  return (
    <>
      <span className={`hm-ch-note${ro ? " ro" : ""}`} aria-hidden={ro ? "true" : undefined}>{ro ? `${ymdDot(ro.date)} · 기간 시작 대비 · 지수 ${ro.rows.length}` : "가격지수 · 현지 통화 기준"}{ro?.pin && <span className="cl-pin">고정</span>}</span>
      <div className="hm-tiles" ref={setTiles} role="group" aria-label="지수·환율 타일">
        {all.map((m, i) => {
          const isFx = m.fx, s = m.series || [], ld = s.length ? s[s.length - 1].date : null, loc = !isFx && ld && ld !== asOf ? mmdd(ld) : "";
          const nm = SHORT[m.key] || m.name, pd = Math.abs(m.change || 0) >= 1000 ? 1 : 2;
          const chg = m.change == null ? "—" : `${sg(m.change)}${fix(m.change, pd)}`;
          const on = hi === m.key || lineHi === m.key || (linkFx && isFx);
          return (
            <button key={m.key} type="button" data-ti={i} className={`hm-tile${on ? " on" : ""}${linkFx && isFx ? " hm-tile-link" : ""}`}
              aria-label={`${LONG[m.key] || nm} ${fix(m.close)}, ${chg} (${pct(m.change_pct)})${loc ? `, 현지 ${loc} 종가` : ""}`}
              onFocus={() => !isFx && highlight(m.key)} onBlur={() => highlight(null)} onKeyDown={(e) => tileKey(e, i)}>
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
      <div className={`hm-cmp${ro ? " ro" : ""}`}>
        {cmp.dates.length >= 2 ? <div className="hm-cmp-host" ref={chartRef} /> : <p className="hm-muted">지수 데이터 없음</p>}
        <div className="hm-cmp-r" aria-hidden="true">
          {ro ? ro.rows.map((r) => (
            <div key={r.key} className="hm-ro-row">
              <svg width="14" height="6"><line x1="0" x2="14" y1="3" y2="3" className="hm-tile-sw" strokeDasharray={DASH[r.key]} /></svg>
              <span className="hm-ro-nm">{r.name}</span>
              <b className={`cl-num cl-${r.v > 0 ? "up" : r.v < 0 ? "down" : "flat"}`}>{pct(r.v)}</b>
            </div>
          )) : <span className="hm-mine-pend">내 투자 준비 중</span>}
        </div>
      </div>
    </>
  );
}
