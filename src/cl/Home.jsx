/*
 * 개요 › 홈 `/`(04 · 01 §3.7 ⑤). 12컬럼 그리드 1개, 모든 카드 높이 고정(04 §2).
 *   r1 H-02 점검 띠(c1–12, 접힘 40 · 항목 0이면 없음)
 *   r2 총자산 카드 = H-03 총자산(c1–5) + H-04 기간 증감(c6–12), h150
 *   r3 H-06 자산 추이(c1–7) · H-05 등락 분리 트리맵(c8–12), h320
 *   r4 H-07 시장(c1–12), h210
 *   r5 H-08 기간 매매 · H-09 이번 달 배당 · H-10 납입 목표(c1–4 · c5–8 · c9–12, h216). 배당 원천 없으면 c1–6 · c7–12
 * 제목 · 기준일은 셸 헤더(02 §2.5), 기간 세그먼트는 헤더 H-R 슬롯(HeadControls). 상태는 카드 단위(04 §4).
 * hover 시간 · 위치는 tip.js(D안). H-02 요약줄 = UI 카드(300ms · 150ms 유예), 셸 배지 · footer 칩 연동은 useHvLink.
 * 데이터 마크(트리맵 · 4행 · 목표 행)의 상자 툴팁과 연동 250ms 지연은 ④ hover 2단계 — 지금은 부품 onActive 로 연동만 즉시 잇는다.
 */
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { useAllocations, useDataHealth, useDividends, useGoals, useXray } from "../lib/queries.js";
import { useSources } from "../lib/sources.jsx";
import { HeadControls } from "./Shell.jsx";
import { EmptyState, ItemLink, scopeName, useOpenItem } from "./parts.jsx";
import { CardError, Skeleton } from "./states.jsx";
import { EqLine, ZeroRows } from "./bars.jsx";
import { SplitTreemap, TreemapLegend, rangeP } from "./Treemap.jsx";
import { monthsLeft, shortName } from "./format.js";
import { HomePeriod, addDays, rangeQuery, resolveRange } from "./HomeRange.jsx";
import { TrendCard } from "./HomeTrend.jsx";
import { MarketCard } from "./HomeMarket.jsx";
import { man1, manU, mmdd, pct, pp, tri, wonS, wonU } from "./homeFmt.js";
import { Tip, TipBand, TipHead, TipHero, TipNote, TipRow, hvLink, useIntent, useHvLink, useMarkHost } from "./tip.jsx";
import "./home.css";

const PERF_P = new Set(["1m", "3m", "6m", "ytd", "1y", "all"]);
const Chev = () => <svg className="hm-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>;
/** 카드 머리 이동 링크 `화면 ›` */
const Go = ({ to, children }) => <Link className="hm-lnk" to={to}>{children}<Chev /></Link>;
/** 손익 값(손익색 + ▲▼) */
const Pnl = ({ v, children, className = "" }) => (
  <b className={`cl-num cl-${v > 0 ? "up" : v < 0 ? "down" : "flat"} ${className}`}>{tri(v) && <span className="hm-gl" aria-hidden="true">{tri(v)} </span>}{children}</b>
);
/** 연동 이유 칩 */
const Cue = ({ link }) => (link?.cue ? <span className="hm-cue">{link.cue}</span> : null);

/** 화면 기간 요약 — 총자산 수익률 소열 · 기간 증감이 같은 쿼리를 나눠 쓴다 */
const useRangeSummary = (rg) => useQuery({
  queryKey: ["perf-sum", "range", rg.qFrom, rg.to],
  queryFn: () => api.get(`/performance/summary?date_from=${rg.qFrom}&date_to=${rg.to}`),
  placeholderData: (prev) => prev,
  enabled: rg.qFrom < rg.to,
});

/* ───────────── H-02 점검 띠 ───────────── */

const CATS = [["out", "◆", "범위 밖", "warn"], ["risk", "◐", "쏠림 주의", "part"], ["goal", "◐", "남은 납입", "part"], ["event", "◐", "재산정", "part"]];
/** 점검 항목 [{ cat, name, measure, go, to }] — 범위 밖 · 쏠림 주의 · 남은 납입(첫 1개) · 재산정 */
function useCheckItems(sumAll) {
  const { scopes, details } = useAllocations();
  const xray = useXray();
  const goals = useGoals();
  const loading = scopes.isLoading || xray.isLoading || goals.isLoading || details.some((d) => d.isLoading);
  const failed = scopes.isError || xray.isError || goals.isError;
  const items = [];
  details.forEach((d) => (d.data?.categories || []).forEach((c) => {
    if (c.in_band === false) items.push({
      cat: "out", name: `${scopeName(d.data)} ${shortName(c.category_name)}`, dev: Math.abs(c.current_ratio_pct - c.target_ratio_pct),
      cur: c.current_ratio_pct, tg: c.target_ratio_pct, bd: c.band_pp,
      measure: `${c.current_ratio_pct.toFixed(1)}% / 목표 ${c.target_ratio_pct}±${c.band_pp}`, go: "리밸런싱 계산", to: `/allocation/rebal?scope=${d.data.scope_code}`,
    });
  }));
  items.sort((a, b) => (b.dev || 0) - (a.dev || 0)); // 범위 밖은 가장 벗어난 항목부터
  (xray.data?.rules || []).filter((r) => r.verdict === "warn").forEach((r) => items.push({
    cat: "risk", name: r.label, go: "쏠림 점검", to: "/concentration",
    measure: `${Number(r.value).toLocaleString("ko-KR")}${r.unit || ""} / 기준 ${Number(r.threshold?.warn).toLocaleString("ko-KR")}${r.unit || ""}`,
  }));
  const g = goals.data?.goals?.find((x) => x.remaining_krw > 0);
  if (g) {
    const left = monthsLeft(goals.data.as_of);
    items.push({ cat: "goal", key: g.key, name: g.label, measure: `남은 ${manU(g.remaining_krw)} · 월 ${manU(g.remaining_krw / left)} × ${left}개월`, go: "납입 계획", to: "/allocation/contrib" });
  }
  if (sumAll?.event_dates?.length) items.push({
    cat: "event", name: "기준가 재산정", measure: `${sumAll.event_dates.length}건 · 제외 시 ${pct(sumAll.twr_ex_events_pct)}`, go: "성과", to: "/performance",
  });
  const order = CATS.map((c) => c[0]);
  return { items: items.sort((a, b) => order.indexOf(a.cat) - order.indexOf(b.cat)), loading, failed };
}

/** 띠 밖으로 벗어난 만큼(%p) */
const offOf = (x) => (x.cur > x.tg + x.bd ? x.cur - x.tg - x.bd : x.cur - (x.tg - x.bd));
const pp1 = (v) => `${v >= 0 ? "+" : "−"}${Math.abs(v).toFixed(1)}%p`;

/** H-02 요약줄 카드(03 §4-8 틀 C) — 무엇이 몇 개, 제일 급한 것. 접혀 있을 때만 */
function CheckSummaryTip({ items }) {
  const worst = items.find((x) => x.cat === "out") || items[0];
  return (
    <>
      <TipHead chip={worst.cat === "out" ? "가장 벗어난 항목" : null}>점검 {items.length}</TipHead>
      {worst.cat === "out"
        ? <><TipHero side={pp1(offOf(worst))}>{worst.name} {worst.cur.toFixed(1)}%</TipHero>
          <TipRow k="허용 범위" viz={<TipBand cur={worst.cur} tg={worst.tg} bd={worst.bd} />}>목표 {worst.tg}±{worst.bd}</TipRow></>
        : <TipHero>{worst.name}</TipHero>}
      {CATS.map(([cat, g, lab, cls]) => {
        const n = items.filter((x) => x.cat === cat).length;
        return n ? <TipRow key={cat} k={<><span className={`t-g ${cls}`} aria-hidden="true">{g}</span> {lab}</>}>{n}항목</TipRow> : null;
      })}
      <TipNote><kbd>Enter</kbd> 펼침</TipNote>
    </>
  );
}

function CheckBand({ sumAll, link }) {
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const { items, loading, failed } = useCheckItems(sumAll);
  const tRef = useRef(null);
  const [tip, setTip] = useState(false);
  const hv = useIntent("ui", {
    open: () => setTip(true), close: () => setTip(false),
    link: () => hvLink({ to: "badge-warn" }), unlink: () => hvLink(null),
  });
  const setT = useCallback((el) => { tRef.current = el; hv(el); }, [hv]);
  if (loading) return <section className="hm-card hm-chk hm-c1-12" aria-label="점검" aria-busy="true"><div className="hm-chk-skel"><Skeleton rows={1} /></div></section>;
  if (failed || !items.length) return null; // 0개 = 띠 없음(자리도 없음). 원천 실패도 그리지 않는다[추정 04 §3.1]
  const sum = CATS.map(([cat, g, lab, cls]) => {
    const l = items.filter((x) => x.cat === cat);
    if (!l.length) return null;
    return { cat, g, lab, cls, text: `${lab} ${l.length} · ${l.slice(0, 2).map((x) => x.name).join(", ")}${l.length > 2 ? ` 외 ${l.length - 2}` : ""}` };
  }).filter(Boolean);
  return (
    <section className={`hm-card hm-chk hm-c1-12${link ? " hm-link" : ""}`} aria-label="점검">
      <Cue link={link} />
      <button type="button" className="hm-chk-t" ref={setT} aria-expanded={open} aria-controls="hm-chk-l" onClick={() => setOpen((o) => !o)}>
        <span className="hm-chk-h">점검<span className="cl-num">{items.length}</span></span>
        <span className="hm-chk-sum">
          {sum.map((s, i) => (
            <span key={s.cat}>
              {i > 0 && <span className="hm-sep" aria-hidden="true">|</span>}
              <span className={`hm-g-${s.cls}`} aria-hidden="true">{s.g}</span> {s.text}
            </span>
          ))}
        </span>
        <svg className="hm-i hm-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
      </button>
      {tip && !open && <Tip anchor={() => tRef.current} place="below" frame="C" hoverable><CheckSummaryTip items={items} /></Tip>}
      {open && (
        <ul className="hm-chk-l" id="hm-chk-l">
          {items.map((it) => {
            const c = CATS.find((x) => x[0] === it.cat);
            return (
              <li key={`${it.cat}-${it.name}`}>
                <span className={`hm-g-${c[3]}`} role="img" aria-label={it.cat === "out" ? "범위 밖" : "주의"}>{c[1]}</span>
                <b>{it.name}</b>
                <span className="cl-num">{it.measure}</span>
                <button type="button" className="hm-btn-g" onClick={() => nav(it.to)}>{it.go}</button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/* ───────────── H-03 + H-04 총자산 카드 ───────────── */

/** 기준일 전날(달력)이 토 · 일이면 '전 거래일 대비'(공휴일 판정 원천은 미확정, 04 §3.2) */
const prevLabel = (to) => ([0, 6].includes(new Date(`${addDays(to, -1)}T00:00:00Z`).getUTCDay()) ? "전 거래일 대비" : "전일 대비");

function TotalLeft({ ser, rg, rq, onLatest }) {
  const capRef = useRef(null);
  const [hideCap, setHideCap] = useState(false);
  const pts = ser.data?.points || [];
  let i = pts.length - 1;
  while (i > 0 && pts[i].date > rg.to) i--;
  const p = pts[i], p0 = i > 0 ? pts[i - 1] : null;
  const inv = p?.invested_krw ?? 0, pnl = p ? p.market_value_krw - inv : 0;
  useLayoutEffect(() => {
    const el = capRef.current;
    if (!el) return;
    setHideCap(false);
    requestAnimationFrame(() => { if (el.scrollWidth > el.clientWidth + 1) setHideCap(true); });
  }, [inv, pnl]);
  const s = rq.data?.has_data ? rq.data : null;
  const head = (
    <div className="hm-lab" id="hm-tot-lab">
      총자산
      {rg.past && <><span className="hm-tag cl-num">{mmdd(rg.to)} 기준</span><button type="button" className="hm-btn-t" onClick={onLatest}>최신으로</button></>}
    </div>
  );
  let main;
  if (ser.isError) main = <>{head}<CardError what="자산 추이" q={ser} h={106} /></>;
  else if (!p) main = <>{head}<Skeleton h={106} /></>;
  else {
    const dd = p0 ? p.market_value_krw - p0.market_value_krw - (p.invested_krw - p0.invested_krw) : null;
    const ddp = p0 && p0.market_value_krw ? (dd / p0.market_value_krw) * 100 : null;
    const lab = prevLabel(p.date), tot = inv + Math.max(pnl, 0) || 1;
    main = (
      <>
        {head}
        <div className="hm-big"><span className="hm-bn">{Math.round(p.market_value_krw).toLocaleString("ko-KR")}</span><span className="hm-u">원</span></div>
        {dd == null ? <div className="hm-dd">{lab} —</div> : (
          <div className="hm-dd" role="group" tabIndex={0} aria-label={`${lab} ${wonS(dd)} ${pct(ddp)}`}>
            {lab} <Pnl v={dd}>{wonS(dd)}</Pnl><span className="cl-num">({pct(ddp)})</span>
          </div>
        )}
        <div className="hm-cum" role="img" tabIndex={0} aria-label={`처음부터 · 넣은 원금 ${wonU(inv)} · 손익 ${wonS(pnl)}`}>
          <div className="hm-cum-bar" aria-hidden="true">
            <i style={{ width: `${(Math.max(0, inv) / tot) * 100}%`, background: "var(--series-deposit)" }} />
            {pnl > 0 && <i style={{ flex: 1, background: "var(--bar-rise)" }} />}
          </div>
          <div className="hm-cum-cap" ref={capRef} aria-hidden="true">
            {!hideCap && <span>처음부터</span>}
            <span className="hm-sw" style={{ background: "var(--series-deposit)" }} />넣은 원금 <span className="cl-num">{manU(inv)}</span>
            <span className="hm-sw" style={{ background: `var(--bar-${pnl >= 0 ? "rise" : "fall"})` }} />손익 <Pnl v={pnl}>{man1(pnl)}</Pnl>
          </div>
        </div>
      </>
    );
  }
  const r1 = s ? s.twr_total_pct ?? s.twr_pct : null, r3 = s ? s.mwr_period_pct : null;
  return (
    <div className="hm-tot-l">
      <div className="hm-tot-m">{main}</div>
      <dl className="hm-rets" role="group" tabIndex={0}
        aria-label={s ? `수익률 ${rg.label}: 총자산 ${pct(r1)}, 내 돈 ${pct(r3)}${r1 != null && r3 != null ? `, 차이 ${pp(r3 - r1)}` : ""}` : `수익률 ${rg.label}`}>
        <div className="hm-rets-h">수익률 <span className="hm-tag hm-tag-s">{rg.label}</span></div>
        {rq.isError ? <div className="hm-muted">불러오기 실패</div> : (
          <>
            <div><dt>총자산 수익률</dt><dd>{s ? <Pnl v={r1}>{pct(r1)}</Pnl> : rg.qFrom >= rg.to ? <b className="cl-num">—</b> : <span className="hm-skel-t" />}</dd></div>
            <div><dt>내 돈 수익률</dt><dd>{s ? <Pnl v={r3}>{pct(r3)}</Pnl> : rg.qFrom >= rg.to ? <b className="cl-num">—</b> : <span className="hm-skel-t" />}</dd></div>
          </>
        )}
      </dl>
    </div>
  );
}

const LINK_ROWS = [
  { to: "tm", cue: "가격 요인의 종목별 내역" },
  { to: "mkt", cue: "환 요인의 두 환율", fx: true },
  { to: "dv", cue: "배당 요인의 지급 내역" },
  null,
];
const amt = (v) => (Math.abs(v || 0) < 500 ? "0" : man1(v));

function TotalRight({ rg, rq, onRow }) {
  const s = rq.data;
  const range = rg.r === "custom" ? rg.label : `${rg.label} · ${mmdd(rg.from)}–${mmdd(rg.to)}`;
  const head = (
    <div className="hm-ch">
      <h2>기간 증감</h2>
      <span className="hm-sub cl-num">{range}</span>
      <Go to={`/performance${PERF_P.has(rg.r) ? `?p=${rg.r}` : ""}#causes`}>성과</Go>
    </div>
  );
  let body;
  if (rg.qFrom >= rg.to || (s && !s.has_data)) body = <div className="hm-eq-none">기간 데이터 없음</div>;
  else if (rq.isError) body = <CardError what="기간 증감" q={rq} h={94} />;
  else if (!s) body = <Skeleton h={94} />;
  else {
    const ch = s.end_value_krw - s.start_value_krw, dep = s.net_flow_krw, mk = s.total_gain_krw;
    const div = s.dividend_krw ?? 0; // 배당 = 락일 기준(04 §3.3). 기타도 같은 기준으로 맞춘다
    const other = mk - s.price_gain_krw - s.fx_gain_krw - div;
    const rows = [["가격", s.price_gain_krw], ["환", s.fx_gain_krw], ["배당", div], ["기타", other]].map(([label, v]) => ({ key: label, label, v, text: amt(v) }));
    body = (
      <>
        <EqLine size="md" items={[
          { name: "증감", v: ch, text: man1(ch), tone: "ink" },
          { name: dep < 0 ? "출금" : "입금", v: dep, text: man1(dep), tone: "ink" },
          { name: "시장", v: mk, text: man1(mk), tone: "pnl", glyph: true },
        ]} />
        <div className="hm-zb">
          <ZeroRows rows={rows} layout="h04" role="img" label={`시장 몫 분해: ${rows.map((r) => `${r.label} ${r.text}`).join(", ")}`}
            say={(r) => `${r.label} ${wonS(r.v)}`} onActive={(i) => onRow(i >= 0 ? LINK_ROWS[i] : null)} />
        </div>
      </>
    );
  }
  return <div className="hm-tot-r" aria-busy={rq.isFetching}>{head}{body}</div>;
}

function TotalCard({ ser, rg, onLatest, onRow, link }) {
  const rq = useRangeSummary(rg);
  return (
    <section className={`hm-card hm-tot hm-c1-12${link ? " hm-link" : ""}`} aria-labelledby="hm-tot-lab">
      <Cue link={link} />
      <TotalLeft ser={ser} rg={rg} rq={rq} onLatest={onLatest} />
      <TotalRight rg={rg} rq={rq} onRow={onRow} />
    </section>
  );
}

/* ───────────── H-05 등락 ───────────── */

function MoversCard({ rg, onCell, link }) {
  const open = useOpenItem();
  const q = useQuery({
    queryKey: ["movers", rg.qFrom, rg.to],
    queryFn: () => api.get(`/positions/movers?date_from=${rg.qFrom}&date_to=${rg.to}`),
    placeholderData: (prev) => prev,
    enabled: rg.qFrom < rg.to,
  });
  const d = q.data;
  let body;
  if (rg.qFrom >= rg.to) body = <div className="hm-empty-c"><b>기간 데이터 없음</b></div>;
  else if (q.isError) body = <CardError what="등락" q={q} h={260} />;
  else if (!d) body = <Skeleton h={260} />;
  else body = <SplitTreemap rows={d.rows || []} P={rangeP(rg.days)} onOpen={open} onActive={(info) => onCell(info?.kind === "cell" && info.row ? info : null)} />;
  return (
    <section className={`hm-card hm-h320 hm-c8-12${link ? " hm-link" : ""}`} aria-labelledby="hm-tm-h" aria-busy={q.isFetching}>
      <Cue link={link} />
      <div className="hm-ch">
        <h2 id="hm-tm-h">등락</h2>
        <span className="hm-sub cl-num">{d?.clipped ? `${mmdd(d.date_from)}부터` : rg.label}</span>
        <TreemapLegend className="hm-ch-r" />
      </div>
      <div className="hm-tm">{body}</div>
    </section>
  );
}

/* ───────────── H-08 · H-09 · H-10 ───────────── */

/**
 * 행 hover(03 §4-5) — 행 배경은 진입 즉시(0ms), 상자 툴팁은 tip.js 데이터 마크(머무름 200ms · 이웃 즉시 · 유예 100ms),
 * 같은 카드 다른 행 흐림(.45)과 onRow 연동은 툴팁이 250ms 머문 뒤. 키보드 ↑/↓ · Home/End 는 즉시 + live.
 * n = 행 수, say(i), onRow(i | -1), opts = { tip(i) → JSX(4단 조각), frame }. 반환 tip = 그릴 상자(행 오른쪽, 화면 끝이면 왼쪽)
 */
function useRows(n, say, onRow, { tip: content, frame = "A" } = {}) {
  const [cur, setCur] = useState(-1); // 키보드 행
  const [hot, setHot] = useState(-1); // 포인터 진입 피드백(행 배경)
  const [live, setLive] = useState("");
  const onRowRef = useRef(onRow);
  onRowRef.current = onRow;
  const mk = useMarkHost("data-hr", { ok: () => !!content, link: (i) => onRowRef.current?.(i), unlink: () => onRowRef.current?.(-1) });
  const go = (i, speak) => { setCur(i); onRow?.(i); if (speak && i >= 0) setLive(say(i)); };
  const onKeyDown = (e) => {
    if (!n) return;
    if (e.key === "ArrowDown" || e.key === "ArrowRight") go(cur < 0 ? 0 : (cur + 1) % n, true);
    else if (e.key === "ArrowUp" || e.key === "ArrowLeft") go(cur < 0 ? 0 : (cur + n - 1) % n, true);
    else if (e.key === "Home") go(0, true);
    else if (e.key === "End") go(n - 1, true);
    else if (e.key === "Escape") go(-1);
    else return;
    e.preventDefault();
  };
  const act = cur >= 0 ? cur : mk.linked; // 흐림 기준 행: 키보드는 즉시, 포인터는 연동 시점
  const row = (i) => ({
    "data-hr": i,
    className: act >= 0 && act !== i ? "hm-dim" : act === i || hot === i ? "hm-on" : "",
    onPointerEnter: (e) => e.pointerType === "mouse" && setHot(i),
    onPointerLeave: (e) => e.pointerType === "mouse" && setHot(-1),
  });
  const ti = cur >= 0 ? cur : mk.hov ? mk.hov.i : -1;
  const body = content && ti >= 0 && ti < n ? content(ti) : null;
  const tip = body ? <Tip anchor={() => mk.host.current?.querySelector(`[data-hr="${ti}"]`)} place="beside" frame={frame}>{body}</Tip> : null;
  return { cur, live, row, tip, host: { ref: mk.ref, tabIndex: 0, onKeyDown, onBlur: (e) => { if (!e.currentTarget.contains(e.relatedTarget)) go(-1); } } };
}

const NEXT = { "1w": "1m", "1m": "3m", "3m": "ytd", ytd: "6m", "6m": "1y", "1y": "all" };

function TradesCard({ rg, onPick, wide }) {
  const open = useOpenItem();
  const q = useQuery({
    queryKey: ["trades", rg.qFrom, rg.to],
    queryFn: () => api.get(`/positions/trades?date_from=${rg.qFrom}&date_to=${rg.to}`),
    placeholderData: (prev) => prev,
    enabled: rg.qFrom < rg.to,
  });
  const d = q.data;
  const rows = useMemo(() => [...(d?.rows || [])].sort((a, b) => b.amount_krw - a.amount_krw).slice(0, 5), [d]);
  const buyN = (d?.rows || []).filter((r) => r.side === "buy").length;
  const mx = rows[0]?.amount_krw || 1;
  // 행 툴팁(03 §4-8 H-08, 틀 A): ① 종목 + `매수 k위` ② 금액 ③ 매수(매도) 총액 중 몫 · 수량 · 횟수 · 마지막 날 ④ 키 힌트
  const tradeTip = (i) => {
    const r = rows[i], buy = r.side === "buy", tot = (buy ? d?.buy_krw : d?.sell_krw) || 0, w = tot ? r.amount_krw / tot : 0;
    const rk = rows.filter((x) => x.side === r.side).indexOf(r) + 1, nm = buy ? "매수" : "매도";
    return (
      <>
        <TipHead chip={`${nm} ${rk}위`}>{r.product_name}</TipHead>
        <TipHero>{man1(r.amount_krw).replace(/^[+−-]/, "")}원</TipHero>
        <TipRow k={`${nm} 총액 중`} viz={<span className="t-m" aria-hidden="true"><i style={{ width: `${Math.max(2, w * 100)}%`, background: `var(--trade-${r.side})` }} /></span>}>{(w * 100).toFixed(1)}%</TipRow>
        <TipRow k="수량 · 횟수">{r.qty != null ? `${(+r.qty).toLocaleString("ko-KR")} · ` : ""}{r.count}회</TipRow>
        <TipRow k={`마지막 ${nm}`}>{mmdd(r.last_date)}</TipRow>
        <TipNote><kbd>Enter</kbd> 종목 상세</TipNote>
      </>
    );
  };
  const nav = useRows(rows.length, (i) => { const r = rows[i]; return `${r.product_name} ${r.side === "buy" ? "매수" : "매도"} ${wonU(r.amount_krw)} · ${r.count}회 · ${mmdd(r.last_date)}`; }, undefined, { tip: tradeTip });
  let body;
  if (rg.qFrom >= rg.to) body = <div className="hm-empty-c"><b>기간 데이터 없음</b></div>;
  else if (q.isError) body = <CardError what="기간 매매" q={q} h={166} />;
  else if (!d) body = <Skeleton h={166} />;
  else if (!d.rows?.length) body = <EmptyState h={166} title="기간 내 매매 없음" body="매수 0 · 매도 0" action={NEXT[rg.r] ? { label: "기간 넓히기", onClick: () => onPick(NEXT[rg.r]) } : undefined} />;
  else body = (
    <>
      <div className="hm-sumline">매수 <b className="cl-num">{manU(d.buy_krw)}</b><span className="cl-num">{buyN}종목</span><span className="hm-dot" aria-hidden="true">·</span>매도 <b className={`cl-num${d.sell_krw ? "" : " hm-b-none"}`}>{d.sell_krw ? manU(d.sell_krw) : "없음"}</b></div>
      <ul className="hm-trows" aria-label={`매매 상위 ${rows.length}`} {...nav.host}>
        {rows.map((r, i) => (
          <li key={`${r.side}-${r.product_code}`} {...nav.row(i)}>
            <ItemLink code={r.product_code} tabIndex={-1}>{r.product_name}</ItemLink>
            <span className="hm-dbar" aria-hidden="true"><i className={r.side === "sell" ? "sell" : ""} style={{ width: `${Math.max(4, (r.amount_krw / mx) * 100)}%` }} /></span>
            <span className="cl-num hm-n">{manU(r.amount_krw)}</span>
          </li>
        ))}
      </ul>
      <div className="sr-only" aria-live="polite">{nav.live}</div>
      {nav.tip}
    </>
  );
  const onKey = (e) => { if (e.key === "Enter" && nav.cur >= 0) open(rows[nav.cur].product_code, e.currentTarget); };
  return (
    <section className={`hm-card hm-h216 ${wide ? "hm-c1-6" : "hm-c1-4"}`} aria-labelledby="hm-tr-h" aria-busy={q.isFetching} onKeyDown={onKey}>
      <div className="hm-ch"><h2 id="hm-tr-h">기간 매매</h2><span className="hm-sub">{rg.label}</span><Go to="/trades">매매</Go></div>
      {body}
    </section>
  );
}

function DividendCard({ q, link }) {
  const t = q.data?.this_month;
  const nav = useRows(1, () => `받음 ${wonU(t?.received_krw)} · 예정 ${wonU(t?.pending_krw)} · ${t?.pending_count || 0}건`);
  const mon = t?.month ? `${+t.month.slice(5, 7)}월` : "이번 달";
  let body;
  if (q.isError) body = <CardError what="이번 달 배당" q={q} h={166} />;
  else if (!q.data) body = <Skeleton h={166} />;
  else {
    const rec = t?.received_krw || 0, pend = t?.pending_krw || 0, tot = rec + pend;
    const next = t?.next && (
      <><dt>다음 지급</dt><dd><span className="cl-num">{mmdd(t.next.pay_date)}</span> <ItemLink code={t.next.product_code}>{t.next.product_name}</ItemLink> <span className="cl-num">{wonU(t.next.amount_krw)}</span></dd></>
    );
    body = !tot ? (
      <>
        <div className="hm-empty-c hm-empty-s"><b>이번 달 배당 없음</b></div>
        {next && <dl className="hm-dl">{next}</dl>}
      </>
    ) : (
      <>
        <div className="hm-dvbig"><span className="hm-bn cl-num">{Math.round(rec).toLocaleString("ko-KR")}</span><span className="hm-u">원 받음</span></div>
        <div className="hm-dvhit" role="img" aria-label={`받음 ${wonU(rec)}, 예정 ${wonU(pend)}`} {...nav.host}>
          <div className="hm-dvbar" aria-hidden="true">
            <i style={{ width: `${(rec / tot) * 100}%` }} />
            {pend > 0 && <i className="exp" style={{ flex: 1 }} />}
          </div>
        </div>
        <dl className="hm-dl">
          <dt>받음</dt><dd className="cl-num">{wonU(rec)}</dd>
          <dt>예정</dt><dd className="cl-num">{wonU(pend)} · {t.pending_count || 0}건{t.estimated_count ? ` · 추정 ${t.estimated_count}` : ""}</dd>
          {next}
        </dl>
        <div className="sr-only" aria-live="polite">{nav.live}</div>
      </>
    );
  }
  return (
    <section className={`hm-card hm-h216 hm-c5-8${link ? " hm-link" : ""}`} aria-labelledby="hm-dv-h">
      <Cue link={link} />
      <div className="hm-ch"><h2 id="hm-dv-h">이번 달 배당</h2><span className="hm-sub">{mon} · 세전</span><Go to="/dividend">배당</Go></div>
      {body}
    </section>
  );
}

function GoalsCard({ wide, onBehind }) {
  const nav0 = useNavigate();
  const q = useGoals();
  const gs = q.data?.goals || [];
  // 행 툴팁(03 §4-8 H-10, 틀 C): ① 목표명 + 연도 ② 실적 % ③ 눈금과 차 · 남은 금액 · 월 필요액 ④ 앞섬/뒤처짐. 링크 없음(행동은 머리 `납입 ›`)
  const goalTip = (i) => {
    const g = gs[i], pace = g.pace_pct ?? q.data?.pace_pct ?? 0, gap = (g.progress_pct ?? 0) - pace, left = monthsLeft(q.data?.as_of);
    return (
      <>
        <TipHead chip={q.data?.year ? `${q.data.year}년` : null}>{g.label}</TipHead>
        <TipHero side={`진행 눈금 ${Math.round(pace)}%`}>실적 {(+(g.progress_pct ?? 0)).toFixed(1)}%</TipHero>
        <TipRow k="눈금과 차">{pp(gap, 1)}</TipRow>
        {g.remaining_krw > 0 && <TipRow k="남은 금액">{manU(g.remaining_krw)}원</TipRow>}
        {g.remaining_krw > 0 && left > 0 && <TipRow k="월 필요액">{manU(g.remaining_krw / left)}원 × {left}개월</TipRow>}
        <TipNote>{gap >= 0 ? "진행 눈금보다 앞선다." : "진행 눈금보다 뒤처진다."}</TipNote>
      </>
    );
  };
  const nav = useRows(gs.length, (i) => { const g = gs[i]; return `${g.label} 실적 ${g.progress_pct}% · 목표 ${wonU(g.target_krw)} · 진행 눈금 ${g.pace_pct}%`; },
    (i) => onBehind(i >= 0 && gs[i] && !gs[i].on_track && gs[i].remaining_krw > 0), { tip: goalTip, frame: "C" });
  let body;
  if (q.isError) body = <CardError what="납입 목표" q={q} h={166} />;
  else if (!q.data) body = <Skeleton h={166} />;
  else if (!gs.length) body = <EmptyState h={166} title="납입 목표 없음" action={{ label: "목표 설정", onClick: () => nav0("/allocation/settings") }} />;
  else body = (
    <>
      <div className="hm-goals" aria-label={`납입 목표 ${gs.length} · 연 진행 ${q.data.pace_pct}%`} {...nav.host}>
        {gs.map((g, i) => (
          <div key={g.key} {...nav.row(i)}>
            <div className="hm-gl-t"><span>{g.label}</span><span className="cl-num">{manU(g.actual_krw)} / {manU(g.target_krw)}</span></div>
            <div className="hm-gbar" aria-hidden="true">
              <i style={{ width: `${Math.min(100, g.progress_pct)}%` }} />
              <span className="hm-pace" style={{ left: `calc(${Math.min(100, g.pace_pct ?? q.data.pace_pct)}% - 1px)` }} />
            </div>
          </div>
        ))}
      </div>
      <div className="sr-only" aria-live="polite">{nav.live}</div>
      {nav.tip}
    </>
  );
  return (
    <section className={`hm-card hm-h216 ${wide ? "hm-c7-12" : "hm-c9-12"}`} aria-labelledby="hm-gl-h">
      <div className="hm-ch"><h2 id="hm-gl-h">납입 목표</h2>{q.data?.year && <span className="hm-sub">{q.data.year}년</span>}<Go to="/allocation/contrib">납입</Go></div>
      {body}
    </section>
  );
}

/* ───────────── 화면 ───────────── */

export default function Home() {
  const src = useSources();
  const [sp, setSp] = useSearchParams();
  const sum = useQuery({ queryKey: ["perf-sum", "all"], queryFn: () => api.get("/performance/summary?preset=all") });
  const ser = useQuery({ queryKey: ["series-value", "all"], queryFn: () => api.get("/performance/series?metric=value&preset=all") });
  const dh = useDataHealth();
  const divQ = useDividends("all", "pre", { enabled: src.dividend });
  const pts = ser.data?.points || [];
  const settled = (sum.data || sum.isError) && (ser.data || ser.isError);
  const asOf = sum.data?.as_of || ser.data?.meta?.as_of || dh.data?.as_of;
  const first = pts[0]?.date || (asOf ? `${+asOf.slice(0, 4) - 10}${asOf.slice(4)}` : null);
  const rg = settled && asOf ? resolveRange(sp, asOf, first) : null;
  const [link, setLink] = useState(null); // { to: 'chk'|'tot'|'tm'|'mkt'|'dv', cue, fx }
  const pick = useCallback((k) => setSp(rangeQuery(k), { replace: true }), [setSp]);
  const custom = useCallback((v) => setSp({ r: "custom", from: v.from, to: v.to }, { replace: true }), [setSp]);
  const shell = useHvLink("chk", "fx"); // 패널 '목표 대비' 배지 · footer 환율 지연 칩 hover(03 §4-6)
  const ext = shell?.to === "chk" ? { chk: { to: "chk", cue: shell.cue } } : shell?.to === "fx" ? { tot: { to: "tot", cue: shell.cue }, mkt: { to: "mkt", fx: true } } : {};
  const lk = (to) => (link?.to === to ? link : ext[to] || null);
  const divOn = src.dividend && !(divQ.data && !divQ.data.available);
  return (
    <section className="hm">
      <HeadControls>
        <HomePeriod rg={rg} first={first} asOf={asOf} onPick={pick} onCustom={custom} />
      </HeadControls>
      {!rg ? <HomeSkeleton /> : (
        <div className="hm-grid">
          <CheckBand sumAll={sum.data} link={lk("chk")} />
          <TotalCard ser={ser} rg={rg} onLatest={() => pick("1m")} link={lk("tot")} onRow={setLink} />
          {ser.isError ? <ErrCard cls="hm-h320 hm-c1-7" title="자산 추이" q={ser} h={260} /> : <TrendCard pts={pts} quality={ser.data?.meta?.quality} />}
          <MoversCard rg={rg} link={lk("tm")} onCell={(info) => setLink(info ? { to: "tot", cue: "이 종목 몫이 들어간 요인" } : null)} />
          <MarketCard rg={rg} asOf={asOf} link={lk("mkt")} />
          <TradesCard rg={rg} onPick={pick} wide={!divOn} />
          {divOn && <DividendCard q={divQ} link={lk("dv")} />}
          <GoalsCard wide={!divOn} onBehind={(on) => setLink(on ? { to: "chk", cue: "점검 띠의 같은 항목" } : null)} />
        </div>
      )}
    </section>
  );
}

function ErrCard({ cls, title, q, h }) {
  return (
    <section className={`hm-card ${cls}`} aria-label={title}>
      <div className="hm-ch"><h2>{title}</h2></div>
      <CardError what={title} q={q} h={h} />
    </section>
  );
}

/** 첫 로딩 — 셸 · 카드 머리를 먼저 그리고 본문은 줄무늬(높이 = 최종) */
function HomeSkeleton() {
  const C = ({ cls, title, h }) => (
    <section className={`hm-card ${cls}`} aria-busy="true">
      {title && <div className="hm-ch"><h2>{title}</h2></div>}
      <Skeleton h={h} />
    </section>
  );
  return (
    <div className="hm-grid">
      <C cls="hm-chk hm-c1-12 hm-chk-skel" h={12} />
      <C cls="hm-tot hm-tot-skel hm-c1-12" h={116} />
      <C cls="hm-h320 hm-c1-7" title="자산 추이" h={260} />
      <C cls="hm-h320 hm-c8-12" title="등락" h={260} />
      <C cls="hm-mkt hm-mkt-skel hm-c1-12" title="시장" h={152} />
      <C cls="hm-h216 hm-c1-4" title="기간 매매" h={156} />
      <C cls="hm-h216 hm-c5-8" title="이번 달 배당" h={156} />
      <C cls="hm-h216 hm-c9-12" title="납입 목표" h={156} />
    </div>
  );
}

