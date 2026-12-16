/*
 * 성과 `/performance` — 05-performance.md 규격(시안 docs/redesign/assets/performance.html).
 * 12컬럼 그리드 1개: r1 KPI 3칸 / 재산정 띠 / P-02f 수익률 · P-03f 묶음별 / P-05f 요인 · 종목 기여 / P-04f 하락 폭.
 * 묶음 · 기간은 셸 헤더(H-R1 · H-R3). 상태는 카드 단위(02 §4.3 API 실패 → 카드 매핑).
 * hover 시간 · 위치는 tip.js(D안, 03 §4-5). 데이터 마크 상자(03 §4-8): ① 칸 틀 C · P-03f 행 틀 B · P-05f 요인 틀 C · 종목 기여 행 틀 A.
 * 시계열(P-02f · P-04f)은 상자 없이 스크럽. 연동: ① 칸 → 요인 카드 링, footer 재산정 칩 → P-02f.
 */
import { useCallback, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { usePositions } from "../lib/queries.js";
import { HeadControls } from "./Shell.jsx";
import { CardError, EmptyState, InfoTip, PERIODS_PERF, Pending, SCOPES, Skeleton, useHashScroll, useOpenItem, useQueryPatch } from "./parts.jsx";
import { EqLine, ZeroRows } from "./bars.jsx";
import { useChart } from "./charts.js";
import { ddChart, ddMarks, pc2, retChart } from "./perf-chart.js";
import { MINUS, dir, isoMs, sWon, won } from "./format.js";
import { Tip, TipHead, TipHero, TipNote, TipRow, hvLink, useHvLink, useIntent } from "./tip.jsx";
import "./perf.css";

/** 기간 = 공용 PERIODS_PERF(02 §2.5 순서). 기본 전체 */
const PERIODS = PERIODS_PERF;
const OPS = ["ISA", "BROKERAGE", "PENSION_SAVINGS", "RETIREMENT", "CRYPTO"]; // 관리 묶음 5
const scopeQ = (scope) => (scope === "all" ? "" : `&scope_code=${scope}`);
const normScope = (c) => (!c || String(c).toLowerCase() === "all" ? "all" : c);

/* ── 표기(03 §5-4) ── */
const sg = (v) => (v > 0 ? "+" : v < 0 ? MINUS : "");
const mmdd = (d) => `${d.slice(5, 7)}/${d.slice(8, 10)}`;
const yymd = (d) => `${d.slice(2, 4)}.${d.slice(5, 7)}.${d.slice(8, 10)}`;
/** %p 부호 2자리 */
const pp = (v) => { const r = +(v ?? 0).toFixed(2); return `${sg(r)}${Math.abs(r).toFixed(2)}%p`; };
/** 부호 만 단위 소수 1자리(1억 이상 억) */
const man1 = (v) => { const a = Math.abs(v); return sg(v) + (a >= 1e8 ? `${(a / 1e8).toFixed(1)}억` : `${(a / 1e4).toFixed(1)}만`); };
/** 만 단위 소수 1자리로 0이면 부호 없는 0 */
const m1z = (v) => (Math.round((v ?? 0) / 1e3) === 0 ? "0" : man1(v));
const z1 = (v) => (Math.round((v ?? 0) / 1e3) === 0 ? 0 : v);
/** 부호 없는 만 단위(소수 1자리까지) `7,423.1만` · `1.2억` */
const manU = (v) => { const a = Math.abs(v ?? 0); return a >= 1e8 ? `${(a / 1e8).toFixed(1)}억` : `${(Math.round(a / 1e3) / 10).toLocaleString("ko-KR")}만`; };
/** 평가금 보조 글자 `1억` · `8,400만`(03 §3-5 #8) */
const manE = (v) => (Math.abs(v) >= 1e8 && Math.abs(v) % 1e8 < 5e6 ? `${Math.round(Math.abs(v) / 1e8)}억` : manU(v));
const tri = (v) => (v > 0 ? "▲" : v < 0 ? "▼" : "");
const days = (a, b) => Math.round((isoMs(b) - isoMs(a)) / 864e5);

/** KPI 큰 숫자 — ▲▼ 16px + 28px/600 + `%` 15px */
function Big({ v }) {
  const d = dir(+(v ?? 0).toFixed(2));
  return (
    <>
      {d !== "flat" && <span className={`pf-g cl-${d}`} aria-hidden="true">{tri(v)}</span>}
      <b className={`cl-${d}`}>{pc2(v).replace("%", "")}</b><span className="pf-u">%</span>
    </>
  );
}

/** KPI 칸(02 §2.8 · 05 §3.1) — 머리 24 · 값 36 · 꼬리 18 · 보조 18. state: 'loading' | 'error' */
function Kpi({ col, label, period, term, value, tail, aux, aria, state, onRetry, tip, cue }) {
  // 값 영역 = 데이터 마크(머무름 200ms, 키보드 focus 0ms), 칸 아래 고정. 연동(cue → 요인 카드)은 툴팁 250ms 뒤
  const vRef = useRef(null);
  const [on, setOn] = useState(false);
  const hv = useIntent("mark", {
    open: () => setOn(true), close: () => setOn(false),
    link: () => cue && hvLink(cue), unlink: () => cue && hvLink(null),
  }, { focus: true });
  const has = !!tip;
  const setV = useCallback((el) => { vRef.current = el; hv(has ? el : null); }, [hv, has]);
  const tid = `pf-tip-${col}`;
  return (
    <section className={`pf-card pf-kpi ${col}`} role="group" aria-label={state ? `${label} ${period}` : aria}>
      <div className="pf-ch"><span className="pf-kl">{label}</span><span className="pf-tag">{period}</span>{term && <InfoTip term={term} />}</div>
      {state === "loading" ? <Skeleton h={72} className="pf-kskel" />
        : state === "error" ? (
          <div className="pf-kerr" role="alert"><b>성과 요약 불러오기 실패</b><button type="button" className="cl-btn-ghost" onClick={onRetry}>다시 시도</button></div>
        ) : (
          <>
            <div className="pf-kv cl-num" ref={setV} tabIndex={tip ? 0 : undefined} aria-describedby={tip && on ? tid : undefined}>{value}</div>
            <div className="pf-kt cl-num">{tail}</div>
            <div className="pf-ka cl-num">{aux}</div>
            {tip && on && <Tip id={tid} anchor={() => vRef.current?.closest(".pf-kpi")} place="below" frame="C">{tip}</Tip>}
          </>
        )}
    </section>
  );
}

/** r1 KPI 3칸. ① 총자산(묶음이면 운용) ② 투자(전체, 집계 전 준비 중) · 하락 폭(묶음) ③ 내 돈 */
function Kpis({ sq, scope, period, fd }) {
  const s = sq.data, st = sq.isLoading ? "loading" : sq.isError ? "error" : null;
  const all = scope === "all";
  const total = s?.return_basis === "total";
  const r1 = s ? (total ? s.twr_total_pct : s.twr_pct) : null;
  const l1 = all ? "총자산 수익률" : "운용 수익률";
  const tail1 = total ? `가격·환 ${pp(s.twr_price_pct)} · 배당 ${pp(s.dividend_contrib_pct)}` : "가격 기준";
  const tail3 = s ? [s.annualizable && s.observation_days >= 365 && s.mwr_pct != null ? `연 ${pc2(s.mwr_pct)}` : "", s.mwr_flag === "unstable" ? "참고치" : ""].filter(Boolean).join(" · ") : "";
  const dd = (v) => `${MINUS}${Math.abs(v ?? 0).toFixed(2)}`;
  // ① 칸 툴팁(03 §4-8 · 05 §3.1, 틀 C): 구성 막대 2칸(두 %p 절댓값 합 = 100%, 배당 칸 55%) + 가격·환 · 배당 %p
  let tip1 = null;
  if (s && r1 != null) {
    const a = s.twr_price_pct ?? 0, b = s.dividend_contrib_pct ?? 0, d1 = dir(+r1.toFixed(2));
    const bar = (v) => `var(--bar-${v >= 0 ? "rise" : "fall"})`;
    tip1 = (
      <>
        <TipHead chip={period}>{l1}</TipHead>
        <TipHero cls={d1 === "up" ? "up" : d1 === "down" ? "dn" : ""}>{tri(+r1.toFixed(2)) && `${tri(+r1.toFixed(2))} `}{pc2(r1)}</TipHero>
        {total ? (
          <>
            <span className="t-comp" aria-hidden="true"><i style={{ flex: Math.abs(a) || 0.001, background: bar(a) }} /><i style={{ flex: Math.abs(b) || 0.001, background: bar(b), opacity: 0.55 }} /></span>
            <TipRow k="가격·환">{pp(a)}</TipRow>
            <TipRow k="배당">{pp(b)}</TipRow>
            <TipNote>청약·적금 이자는 0%로 집계된다.</TipNote>
          </>
        ) : (
          <TipNote>{scope === "RETIREMENT" ? "분배금이 기준가에 재투자돼 가격 기준이다." : "배당 기록이 없는 묶음이라 가격 기준이다."}</TipNote>
        )}
      </>
    );
  }
  const cue1 = { to: "factors", cue: all ? "총자산 수익률의 금액 분해" : "운용 수익률의 금액 분해" };
  return (
    <>
      <Kpi col="c1-4" label={l1} period={period} term={total || !s ? "twrTotal" : "twrOp"} state={st} onRetry={() => sq.refetch()} tip={tip1} cue={cue1}
        value={s && <Big v={r1} />} tail={s && tail1}
        aria={s && `${l1} ${period} ${pc2(r1)}, ${total ? `가격·환 ${pp(s.twr_price_pct)}, 배당 ${pp(s.dividend_contrib_pct)}` : "가격 기준"}`} />
      {all ? (
        // 투자 수익률 = 서버 scope_code=INVESTED 집계(01 §4.1 A2). 없음 → 준비 중. 요약 오류와 무관
        <Kpi col="c5-8" label="투자 수익률" period={period} value={<span className="pf-na">—</span>} tail={<Pending />} aria={`투자 수익률 ${period}, 집계 준비 중`} />
      ) : (
        <Kpi col="c5-8" label="하락 폭" period={period} state={st} onRetry={() => sq.refetch()}
          value={s && <><b className="pf-ink">{dd(s.current_drawdown_pct)}</b><span className="pf-u">%</span></>}
          tail={s && `최대 ${dd(s.mdd_pct)}%${s.mdd_date ? ` · ${fd(s.mdd_date)}` : ""}`}
          aria={s && `하락 폭 ${period} ${dd(s.current_drawdown_pct)}%, 최대 ${dd(s.mdd_pct)}%`} />
      )}
      <Kpi col="c9-12" label="내 돈 수익률" period={period} term="mwr" state={st} onRetry={() => sq.refetch()}
        value={s && (s.mwr_period_pct == null ? <span className="pf-na">—</span> : <Big v={s.mwr_period_pct} />)} tail={tail3}
        aria={s && `내 돈 수익률 ${period} ${s.mwr_period_pct == null ? "없음" : pc2(s.mwr_period_pct)}${tail3 ? `, ${tail3}` : ""}`} />
    </>
  );
}

/** 재산정 알림 띠(05 §3.2) — 기간 안 재산정이 있을 때만 */
function RecalcBand({ s, scope, preset, fd }) {
  const ev = s?.event_dates || [];
  if (!ev.length) return null;
  const ex = s.return_basis === "total" ? s.twr_total_ex_events_pct ?? s.twr_ex_events_pct : s.twr_ex_events_pct;
  const q = new URLSearchParams({ p: preset, ...(scope === "all" ? {} : { scope }) });
  return (
    <section className="pf-card pf-band c1-12" aria-label="재산정">
      <span className="pf-band-g" aria-label="재산정">◐</span>
      <span>재산정 <b className="cl-num">{ev.length}</b> · <span className="cl-num">{ev.map(fd).join(", ")}</span> · 제외 시 {scope === "all" ? "총자산" : "운용"} 수익률 <b className={`cl-num cl-${dir(ex)}`}>{pc2(ex)}</b></span>
      <Link className="pf-lnk" to={`/flows?${q}`}>입출금 ›</Link>
    </section>
  );
}

/** 범례 견본 16×8 */
const Swatch = ({ k, up }) => (
  <svg width="16" height="8" aria-hidden="true"><line x1="0" x2="16" y1="4" y2="4" className={k === "main" ? (up ? "pf-sw-up" : "pf-sw-down") : `pf-sw-${k}`} /></svg>
);

/** P-02f 수익률(c1–8, h352). 범례 줄 = 틀 D 읽기 값 */
function ReturnsCard({ rq, s, scope, period, span, fd }) {
  const evLink = useHvLink("events"); // footer 재산정 칩 hover → 재산정 날 표식(03 §4-6)
  const total = s ? s.return_basis === "total" : true;
  const pts = useMemo(() => rq.data?.points || [], [rq.data]);
  const series = useMemo(() => {
    if (pts.length < 2) return [];
    const nm = scope === "all" ? "총자산" : "운용";
    const out = [{ k: "main", nm, main: true, v: pts.map((p) => (total ? p.cum_total_pct ?? p.cum_twr_pct : p.cum_twr_pct)) }];
    // 재산정 제외 선 = daily_return_pct 를 is_event 날만 빼고 이어 곱한 값(현행 계산, 가격 기준 — 01 §4.1 A12)
    if (pts.some((p) => p.is_event)) {
      let idx = 100;
      out.push({ k: "ex", nm: "재산정 제외", v: pts.map((p, i) => { if (i && p.daily_return_pct != null && !p.is_event) idx *= 1 + p.daily_return_pct / 100; return idx - 100; }) });
    }
    return out;
  }, [pts, scope, total]);
  const evIdx = useMemo(() => pts.map((p, i) => (p.is_event ? i : -1)).filter((i) => i >= 0), [pts]);
  const dates = useMemo(() => pts.map((p) => p.date), [pts]);
  const [at, setAt] = useState(null);
  const [pin, setPin] = useState(false); // 클릭 고정 → 범례 '고정' 칩(U-4 A)
  const live = useRef(null);
  const n = dates.length;
  const ref = useChart((host, W) => {
    retChart(host, W, {
      dates, series, evIdx, fd, onScrub: (k, p) => { setAt(k); setPin(k != null && p); }, live: live.current,
      label: `수익률 ${period} · 일 단위 ${n}점 · ${series.map((x) => `${x.nm} ${pc2(x.v[n - 1])}`).join(" · ")} · ←/→ 날짜 이동`,
    });
  }, [series, fd, period]);
  const i = at ?? n - 1;
  const up = (series[0]?.v[n - 1] ?? 0) >= 0;
  return (
    <section className={`pf-card pf-h352 c1-8${evLink ? " cl-link" : ""}`} aria-labelledby="pf-ret-h">
      {evLink?.cue && <span className="cl-cue">{evLink.cue}</span>}
      <div className="pf-ch"><h2 id="pf-ret-h">수익률</h2><span className="pf-sub cl-num">{span}</span></div>
      {rq.isLoading ? <Skeleton h={288} className="pf-mt8" />
        : rq.isError ? <CardError what="수익률 추이" q={rq} h={288} className="pf-mt8" />
          : (
            <>
              <div className="pf-lg" aria-hidden="true">
                <span className="pf-lg-d cl-num">{at == null ? `최근 ${mmdd(dates[n - 1])}` : fd(dates[i])}{pin && <span className="cl-pin">고정</span>}</span>
                {series.map((x) => {
                  const v = x.v[i];
                  return (
                    <span key={x.k}><Swatch k={x.k} up={up} />{x.nm} <b className={`cl-num${x.k === "main" ? ` cl-${dir(+(v ?? 0).toFixed(2))}` : ""}`}>{x.main && tri(+(v ?? 0).toFixed(2)) ? <span className="pf-g" aria-hidden="true">{tri(+(v ?? 0).toFixed(2))} </span> : null}{pc2(v)}</b></span>
                  );
                })}
              </div>
              <div className="pf-plot2 pf-host" ref={ref} />
              <div className="sr-only" aria-live="polite" ref={live} />
            </>
          )}
    </section>
  );
}

/** P-03f 표로 보기 — 묶음 · 평가금 · 매입금 · 손익률 · 운용 · 내 돈. 매입금 · 손익률은 지금 보유(현금성 제외) 기준 */
function ScopeTable({ rows, book, id }) {
  return (
    <div className="pf-tbl-w" id={id}>
      <table className="pf-tbl">
        <caption className="sr-only">묶음별 평가금 · 매입금 · 손익률 · 운용 수익률 · 내 돈 수익률</caption>
        <thead><tr><th scope="col">묶음</th><th scope="col">평가금</th><th scope="col">매입금</th><th scope="col">손익률</th><th scope="col">운용</th><th scope="col">내 돈</th></tr></thead>
        <tbody>
          {rows.map((r) => {
            const b = book?.[r.k], pl = b && b.cost > 0 ? (b.ev / b.cost - 1) * 100 : null;
            const v = r.twr_total_pct ?? r.twr_price_pct;
            return (
              <tr key={r.k}>
                <td>{r.label}</td>
                <td>{manU(r.ev_krw)}</td>
                <td>{b?.cost ? manU(b.cost) : "—"}</td>
                <td className={pl == null ? "" : `cl-${dir(pl)}`}>{pl == null ? "—" : pc2(pl).replace(/(\.\d)\d%$/, "$1%")}</td>
                <td className={`cl-${dir(v)}`}>{v == null ? "—" : pc2(v)}</td>
                <td className={`cl-${dir(r.mwr_period_pct)}`}>{r.mwr_period_pct == null ? "—" : pc2(r.mwr_period_pct)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** P-03f 묶음별 수익률(c9–12, h352) — 8행 발산 + 표로 보기 */
function ScopesCard({ preset, scope, setScope, period }) {
  const q = useQuery({ queryKey: ["perf-scopes", preset], queryFn: () => api.get(`/performance/scopes?preset=${preset}`) });
  const pq = useQuery({ queryKey: ["positions", "account_product", "nocash"], queryFn: () => api.get("/positions?view=account_product&exclude_cash=true") });
  const [open, setOpen] = useState(false);
  const book = useMemo(() => {
    if (!pq.data) return null;
    const o = { all: { cost: 0, ev: 0 } };
    (pq.data.positions || []).forEach((p) => {
      const c = p.cost_krw_real || 0, v = p.eval_krw || 0;
      o.all.cost += c; o.all.ev += v;
      for (const sc of p.scope_codes || (p.scope_code ? [p.scope_code] : [])) { const t = (o[sc] ||= { cost: 0, ev: 0 }); t.cost += c; t.ev += v; }
    });
    return o;
  }, [pq.data]);
  const api6 = useMemo(() => (q.data?.rows || []).map((r) => ({ ...r, k: normScope(r.scope_code) })), [q.data]);
  const rows = useMemo(() => {
    const by = Object.fromEntries(api6.map((r) => [r.k, r]));
    if (!by.all) return [];
    const opEv = OPS.reduce((a, c) => a + (by[c]?.ev_krw || 0), 0);
    const row = (r) => { const v = r.twr_total_pct ?? r.twr_price_pct; return { key: r.k, label: r.label, sub: manE(r.ev_krw), v, text: v == null ? "—" : pc2(v), ev: r.ev_krw, current: r.k === scope, basis: r.twr_total_pct == null ? "price" : "total", note: r.note }; };
    return [
      { ...row(by.all), kind: "ref" },
      // 투자자산 · 현금성 = 서버 INVESTED · 현금성 집계 전 → 준비 중(01 §4.1 A2). 평가금은 관리 5 합 · 나머지
      { key: "INVESTED", label: "투자자산", sub: manE(opEv), ev: opEv, kind: "pending", open: false },
      { key: "CASH", label: "현금성", sub: manE(by.all.ev_krw - opEv), ev: by.all.ev_krw - opEv, kind: "pending", open: false },
      ...OPS.filter((c) => by[c]).map((c) => row(by[c])),
    ];
  }, [api6, scope]);
  const say = useCallback((r) => `${r.label} ${r.kind === "pending" ? "집계 준비 중" : r.text} · 평가금 ${won(r.ev)}원`, []);
  // 행 툴팁(05 §3.4 · 03 §4-8, 틀 B 300, 행 오른쪽): ① 묶음 + 기간 ② 수익률 + 보조 ③ 전체 대비 발산 미니 막대 · 평가금 ④ 주석 · 키 힌트
  const allV = rows[0]?.v;
  const dmax = Math.max(0.01, ...rows.filter((r) => r.kind !== "ref" && r.kind !== "pending" && r.v != null && allV != null).map((r) => Math.abs(r.v - allV)));
  const tip = (r) => {
    const evRow = <TipRow k="평가금">{won(r.ev)}원</TipRow>;
    if (r.kind === "pending") return (
      <><TipHead chip={period}>{r.label}</TipHead><TipHero>집계 준비 중</TipHero>{evRow}
        {r.key === "CASH" && <TipNote>청약·적금 이자는 0%로 집계된다.</TipNote>}</>
    );
    const d = dir(+(r.v ?? 0).toFixed(2)), ref = r.kind === "ref", diff = ref || allV == null || r.v == null ? null : r.v - allV;
    const f = diff == null ? 0 : Math.min(1, Math.abs(diff) / dmax) * 50;
    const note = r.key === "RETIREMENT" ? (r.note || "분배금이 기준가에 재투자돼 가격 기준이다.") : r.basis === "price" ? "배당 기록이 없는 묶음이라 가격 기준이다." : null;
    return (
      <>
        <TipHead chip={period}>{r.label}</TipHead>
        <TipHero cls={d === "up" ? "up" : d === "down" ? "dn" : ""} side={ref || r.key === "all" ? "총자산 수익률" : "운용 수익률"}>{tri(+(r.v ?? 0).toFixed(2)) && `${tri(+(r.v ?? 0).toFixed(2))} `}{r.text}</TipHero>
        {diff != null && (
          <TipRow k="전체 대비" viz={<span className="t-dv" aria-hidden="true"><i style={{ [diff >= 0 ? "left" : "right"]: "50%", width: `${f}%`, background: `var(--bar-${diff >= 0 ? "rise" : "fall"})` }} /><b style={{ left: "50%" }} /></span>}>{pp(diff)}</TipRow>
        )}
        {evRow}
        {(note || r.open !== false) && <TipNote>{note}{note && r.open !== false ? " " : ""}{r.open !== false && <><kbd>Enter</kbd> 이 묶음 보기</>}</TipNote>}
      </>
    );
  };
  return (
    <section className={`pf-card pf-h352 c9-12${open ? " pf-open" : ""}`} aria-labelledby="pf-sc-h">
      <div className="pf-ch"><h2 id="pf-sc-h">묶음별 수익률</h2><span className="pf-sub">{period}</span></div>
      {q.isLoading ? <Skeleton h={288} className="pf-mt8" />
        : q.isError ? <CardError what="묶음별 수익률" q={q} h={288} className="pf-mt8" />
          : (
            <>
              {open ? <ScopeTable rows={api6} book={book} id="pf-sc-t" /> : (
                <div className="pf-mt8">
                  <ZeroRows rows={rows} layout="scope" say={say} label={`묶음별 수익률 ${period} · 8행 · ↑/↓ 행 이동 · Enter 묶음 선택`}
                    onOpen={(r) => setScope(r.key)} tip={tip} tipPlace="beside" tipFrame="B" />
                  <table className="sr-only">
                    <caption>묶음별 수익률</caption>
                    <thead><tr><th scope="col">묶음</th><th scope="col">평가금</th><th scope="col">수익률</th></tr></thead>
                    <tbody>{rows.map((r) => <tr key={r.key}><td>{r.label}</td><td>{won(r.ev)}원</td><td>{r.kind === "pending" ? "집계 준비 중" : r.text}</td></tr>)}</tbody>
                  </table>
                </div>
              )}
              <div className="pf-sfoot">
                <button type="button" className="pf-btn-text" aria-expanded={open} aria-controls="pf-sc-t" onClick={() => setOpen((o) => !o)}>{open ? "그래프로 보기" : "표로 보기"}</button>
              </div>
            </>
          )}
    </section>
  );
}

/** P-05f 요인(c1–6, h268, #causes) — 식 줄 `시장 = 가격 + 환 + 배당 + 기타` + 4행 고정 */
function FactorsCard({ sq, period }) {
  const s = sq.data;
  const fLink = useHvLink("factors"); // ① 칸 hover → 이 카드 링 + 이유 칩(03 §4-6)
  const [act, setAct] = useState(-1);
  const onActive = useCallback((i) => setAct(i), []);
  const f = useMemo(() => {
    if (!s) return null;
    const g = s.total_gain_krw ?? 0, price = s.price_gain_krw ?? 0, fx = s.fx_gain_krw ?? 0, dv = s.dividend_krw ?? 0;
    // 기타 = 시장 − 가격 − 환 − 배당(락일). decomposition_residual_krw(받은 날 기준)는 쓰지 않는다
    return { g, rows: [["가격", price], ["환", fx], ["배당", dv], ["기타", g - price - fx - dv]] };
  }, [s]);
  return (
    <section className={`pf-card pf-h268 c1-6${fLink ? " cl-link" : ""}`} id="causes" aria-labelledby="pf-f-h">
      {fLink?.cue && <span className="cl-cue">{fLink.cue}</span>}
      <div className="pf-ch"><h2 id="pf-f-h">요인</h2><span className="pf-sub">{period} · 입금 제외</span></div>
      {sq.isLoading ? <Skeleton h={204} className="pf-mt8" />
        : sq.isError ? <CardError what="성과 요약" q={sq} h={204} className="pf-mt8" />
          : (
            <>
              <EqLine size="sm" signOp className="pf-mt8"
                items={[{ name: "시장", v: z1(f.g), text: m1z(f.g), tone: "pnl" }, ...f.rows.map(([k, v]) => ({ name: k, v: z1(v), text: m1z(v), tone: "pnl" }))]} />
              <div className="pf-fz" data-act={act >= 0 ? act : undefined}>
                <ZeroRows layout="factor" role="img" onActive={onActive}
                  rows={f.rows.map(([k, v]) => ({ key: k, label: k, v: z1(v), text: m1z(v) }))}
                  say={(r) => `${r.label} ${sWon(f.rows.find(([k]) => k === r.key)[1])}원`}
                  label={`시장 몫 분해: ${f.rows.map(([k, v]) => `${k} ${m1z(v)}`).join(", ")}`} />
              </div>
            </>
          )}
    </section>
  );
}

/** P-05f 종목 기여(c7–12, h268) — 상위 3 · 하위 3 · 그 외 n종목, 7행 고정 */
function ContribCard({ preset, scope, period }) {
  const q = useQuery({ queryKey: ["contrib", preset, scope], queryFn: () => api.get(`/performance/contribution?preset=${preset}${scopeQ(scope)}`) });
  const pq = usePositions("account_product");
  const openItem = useOpenItem();
  const held = useMemo(() => new Set((pq.data?.positions || []).map((p) => p.product_code)), [pq.data]);
  const all = useMemo(() => (q.data?.rows || []).slice().sort((a, b) => b.total_krw - a.total_krw), [q.data]);
  const top = all.length > 6 ? [...all.slice(0, 3), ...all.slice(-3)] : all;
  const rest = all.filter((r) => !top.includes(r));
  const rows = [
    ...top.map((r) => ({ key: r.key, label: r.label, v: z1(r.total_krw), text: m1z(r.total_krw), krw: r.total_krw, open: held.has(r.key) })),
    ...(rest.length ? [{ key: "_rest", label: `그 외 ${rest.length}종목`, v: z1(rest.reduce((a, r) => a + r.total_krw, 0)), krw: rest.reduce((a, r) => a + r.total_krw, 0), kind: "other", open: false }] : []),
  ].map((r) => (r.kind === "other" ? { ...r, text: m1z(r.krw) } : r));
  while (rows.length < 7) rows.push({ key: `_b${rows.length}`, kind: "blank" });
  // 행 툴팁(05 §3.6 · 03 §4-8, 틀 A, 행 오른쪽). 합계 대비 %는 쓰지 않는다(03 §4-6). 비중 = 기말 평가금 ÷ 기여 종목 기말 합
  const byKey = useMemo(() => Object.fromEntries(all.map((r, k) => [r.key, { ...r, rank: k + 1 }])), [all]);
  const endSum = all.reduce((a, r) => a + (r.end_krw || 0), 0) || 1;
  const tip = (row) => {
    if (row.kind === "other") return (
      <><TipHead chip={period}>{row.label}</TipHead>
        <TipHero cls={row.krw > 0 ? "up" : row.krw < 0 ? "dn" : ""}>{man1(row.krw)}원</TipHero>
        <TipRow k="종목">{rest.length}</TipRow>
        <TipNote>상위 3 · 하위 3 밖 종목의 합이다.</TipNote></>
    );
    const r = byKey[row.key];
    if (!r) return null;
    const up = r.total_krw >= 0, side = all.filter((x) => (x.total_krw >= 0) === up);
    const idx = side.findIndex((x) => x.key === r.key), rk = up ? idx + 1 : side.length - idx; // 방향 안 순위(all 은 큰 순)
    const w = (r.end_krw || 0) / endSum, exGap = r.event_driven && r.total_ex_events_krw != null ? r.total_ex_events_krw - r.total_krw : 0;
    return (
      <>
        <TipHead chip={`${up ? "상승" : "하락"} 기여 ${rk}위`}>{r.label}</TipHead>
        <TipHero cls={{ up: "up", down: "dn" }[dir(z1(r.total_krw))] || ""}>{tri(z1(r.total_krw)) && `${tri(z1(r.total_krw))} `}{man1(r.total_krw)}원</TipHero>
        {r.return_pct != null && <TipRow k="등락률">{pc2(r.return_pct)}</TipRow>}
        {r.end_krw != null && <TipRow k="포트폴리오 비중" viz={<span className="t-m" aria-hidden="true"><i style={{ width: `${Math.max(2, w * 100)}%`, background: "var(--series-deposit)" }} /></span>}>{(w * 100).toFixed(1)}% · {manU(r.end_krw)}</TipRow>}
        <TipRow k="기여 순위">{r.rank}위 / {all.length}</TipRow>
        <TipNote>{Math.abs(exGap) >= 1e5 ? `재산정 제외 시 ${man1(r.total_ex_events_krw)}원. ` : ""}{held.has(r.key) ? <>클릭 · <kbd>Enter</kbd> 종목 상세</> : "지금 보유하지 않은 종목이다."}</TipNote>
      </>
    );
  };
  return (
    <section className="pf-card pf-h268 c7-12" aria-labelledby="pf-c-h">
      <div className="pf-ch"><h2 id="pf-c-h">종목 기여</h2><span className="pf-sub">{period} · 가격·환</span></div>
      {q.isLoading ? <Skeleton h={204} className="pf-mt8" />
        : q.isError ? <CardError what="종목 기여" q={q} h={204} className="pf-mt8" />
          : !all.length ? <EmptyState title="기여 종목 없음" body={`${period} 안에 보유한 종목이 없다.`} h={204} />
            : (
              <div className="pf-mt8">
                <ZeroRows layout="contrib" rows={rows}
                  say={(r) => `${r.label} ${sWon(r.krw)}원`}
                  onOpen={(r, i, el) => openItem(r.key, el)} tip={tip} tipPlace="beside" tipFrame="A"
                  label={`종목 기여 ${period} · 상위 3 · 하위 3${rest.length ? ` · 그 외 ${rest.length}종목` : ""} · ↑/↓ 행 이동`} />
              </div>
            )}
    </section>
  );
}

/** P-04f 하락 폭(c1–12, h252) — 머리 숫자 = 요약 current_drawdown_pct, 읽기 값 = 머리 오른쪽 주석 */
function DrawdownCard({ dq, sq, period, fd }) {
  const s = sq.data;
  const pts = useMemo(() => dq.data?.points || [], [dq.data]);
  const dates = useMemo(() => pts.map((p) => p.date), [pts]);
  const v = useMemo(() => pts.map((p) => p.drawdown_pct ?? 0), [pts]);
  const mk = useMemo(() => ddMarks(v), [v]);
  const [note, setNote] = useState(null);
  const [pin, setPin] = useState(false);
  const live = useRef(null);
  const n = dates.length;
  const ddP = (x) => (Math.abs(x ?? 0) < 5e-3 ? "0.00%" : `${MINUS}${Math.abs(x).toFixed(2)}%`);
  const dur = mk ? days(dates[mk.pk], mk.ri >= 0 ? dates[mk.ri] : dates[n - 1]) : 0;
  const sumTxt = !mk ? "하락 없음" : `최대 ${ddP(v[mk.lo])} ${fd(dates[mk.lo])} · ${mk.ri >= 0 ? `회복 ${fd(dates[mk.ri])}` : "회복 전"} · 낙폭 기간 ${dur}일`;
  const ref = useChart((host, W) => {
    const peakOf = (i) => { let j = i; while (j > 0 && v[j] < -1e-9) j--; return dates[j]; };
    const tag = (i) => (mk ? (i === mk.lo ? " · 최대 하락" : i === mk.pk ? " · 고점" : i === mk.ri ? " · 회복" : "") : "");
    ddChart(host, W, {
      dates, v, mk, fd, live: live.current,
      onScrub: (i, p) => {
        if (i == null) { setNote(null); setPin(false); return null; }
        setPin(p);
        setNote(`${fd(dates[i])} · 고점 대비 ${ddP(v[i])} · 고점 ${fd(peakOf(i))}${tag(i)}`);
        return `${fd(dates[i])} 고점 대비 ${ddP(v[i])}, 고점 ${fd(peakOf(i))}`;
      },
      label: `하락 폭 ${period} · 현재 ${s ? ddP(s.current_drawdown_pct) : "—"} · ${mk ? sumTxt : "하락 없음"} · ←/→ 날짜 이동`,
    });
  }, [dates, v, mk, fd, period, s?.current_drawdown_pct]);
  return (
    <section className="pf-card pf-h252 c1-12" aria-labelledby="pf-d-h">
      <div className="pf-ch">
        <h2 id="pf-d-h">하락 폭</h2>
        <b className="pf-fig cl-num">{sq.isLoading ? <span className="pf-skel-t" aria-label="불러오는 중" /> : s ? ddP(s.current_drawdown_pct) : "—"}</b>
        <span className="pf-sub">{period}</span>
        <span className={`pf-sub pf-note cl-num${note ? " pf-ro" : ""}`}>{note || "고점 대비 · 가격 기준"}{note && pin && <span className="cl-pin">고정</span>}</span>
      </div>
      {dq.isLoading ? <Skeleton h={188} className="pf-mt8" />
        : dq.isError ? <CardError what="하락 폭" q={dq} h={188} className="pf-mt8" />
          : (
            <>
              <div className="pf-plot4 pf-host" ref={ref} />
              <div className="sr-only" aria-live="polite" ref={live} />
              <div className="pf-dsum cl-num">
                {!mk ? <b>하락 없음</b> : (
                  <>
                    고점 <b>{fd(dates[mk.pk])}</b><span className="pf-sep">·</span>
                    최대 <b>{ddP(v[mk.lo])}</b> <b>{fd(dates[mk.lo])}</b><span className="pf-sep">·</span>
                    {mk.ri >= 0 ? <>회복 <b>{fd(dates[mk.ri])}</b></> : <b>회복 전</b>}<span className="pf-sep">·</span>
                    낙폭 기간 <b>{dur}일</b>
                  </>
                )}
              </div>
            </>
          )}
    </section>
  );
}

/** 헤더 오른쪽 — 묶음(H-R1) → 기간(H-R3) */
function HeadPills({ items, value, onChange, label }) {
  return (
    <div className="sh-pills" role="group" aria-label={label}>
      {items.map(([k, l]) => <button key={k} type="button" aria-pressed={k === value} onClick={() => onChange(k)}>{l}</button>)}
    </div>
  );
}

export default function Performance() {
  const [sp] = useSearchParams();
  const preset = PERIODS.some(([k]) => k === sp.get("p")) ? sp.get("p") : "all";
  const scope = SCOPES.some(([k]) => k === sp.get("scope")) ? sp.get("scope") : "all";
  const setQ = useQueryPatch(); // 상태는 URL 하나에
  const setScope = useCallback((k) => setQ({ scope: k === "all" ? null : k }), [setQ]);
  const setPreset = (k) => setQ({ p: k === "all" ? null : k });
  const sq = useQuery({ queryKey: ["perf-sum", preset, scope], queryFn: () => api.get(`/performance/summary?preset=${preset}${scopeQ(scope)}`) });
  const rq = useQuery({ queryKey: ["series-returns", preset, scope], queryFn: () => api.get(`/performance/series?metric=returns&preset=${preset}${scopeQ(scope)}`) });
  const dq = useQuery({ queryKey: ["series-dd", preset, scope], queryFn: () => api.get(`/performance/series?metric=drawdown&preset=${preset}${scopeQ(scope)}`) });
  const s = sq.data;
  const period = PERIODS.find(([k]) => k === preset)[1];
  const pts = rq.data?.points;
  // 날짜: 기간 시작 연도 ≠ 끝 연도이면 YY.MM.DD, 같으면 MM/DD(05 §3 날짜 표기)
  const cross = pts?.length > 1 && pts[0].date.slice(0, 4) !== pts[pts.length - 1].date.slice(0, 4);
  const fd = useMemo(() => (cross ? yymd : mmdd), [cross]);
  const span = pts?.length > 1 ? `${period} · ${fd(pts[0].date)}–${fd(pts[pts.length - 1].date)}` : period;
  // #causes 는 요약 응답 뒤 1회(해시 공통 훅)
  useHashScroll(!!s);
  const empty = (s && !s.has_data) || (rq.data && (pts?.length ?? 0) < 2);
  const wider = PERIODS[Math.min(PERIODS.length - 1, PERIODS.findIndex(([k]) => k === preset) + 1)][0];
  return (
    <>
      <HeadControls>
        <HeadPills items={SCOPES} value={scope} onChange={setScope} label="묶음" />
        <HeadPills items={PERIODS} value={preset} onChange={setPreset} label="기간" />
      </HeadControls>
      {empty ? (
        <section className="pf-card pf-empty" aria-label="성과">
          <EmptyState title="기간 내 수익률 기록 없음" body={`이 묶음은 ${period} 안에 평가 기록이 2일 미만이다.`}
            action={preset === "all" ? undefined : { label: "기간 넓히기", onClick: () => setPreset(wider) }} />
        </section>
      ) : (
        <div className="pf-grid">
          <Kpis sq={sq} scope={scope} period={period} fd={fd} />
          <RecalcBand s={s} scope={scope} preset={preset} fd={fd} />
          <ReturnsCard rq={rq} s={s} scope={scope} period={period} span={span} fd={fd} />
          <ScopesCard preset={preset} scope={scope} setScope={setScope} period={period} />
          <FactorsCard sq={sq} period={period} />
          <ContribCard preset={preset} scope={scope} period={period} />
          <DrawdownCard dq={dq} sq={sq} period={period} fd={fd} />
        </div>
      )}
    </>
  );
}
