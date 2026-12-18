/*
 * 납입 `/allocation/contrib`(15) · 리밸런싱 `/allocation/rebal`(16) — 시안 assets/allocation-contrib.html · allocation-rebal.html.
 * 납입: r1 납입 차트(c1–8 h280, #status) · 납입 목표(c9–12 h280) / r2 금액 입력(c1–4, #plan, 결과 행 높이) · 배분 결과(c5–12) / r3 지난 계획(#history).
 * 리밸런싱: r1 옵션(c1–4) · 리밸런싱 결과(c5–12) / r2 지난 계획.
 * 결과 부품(15 §3.4) = 금액 발산 + 편차 덤벨 + 합계 줄 + 표(종목 접힘, 안 A) + (세금 줄 · 실행 뒤 쏠림 줄) + 저장 줄. 높이 식 A = 153 + 54(n+1) (+30 세금 +44 쏠림, 리밸런싱).
 */
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api } from "../lib/api.js";
import { useGoals, usePositions, useXray } from "../lib/queries.js";
import { CardError, EmptyState, InfoTip, Skeleton, useHashScroll } from "./parts.jsx";
import { useChart } from "./charts.js";
import { drawContrib, paceAt } from "./contrib-chart.js";
import { monthsLeft as leftMonths } from "./format.js";
import { errorCode } from "./states.jsx";
import { TipHead, TipHero, TipNote, TipRow } from "./tip.jsx";
import { Check, ChevD, In, MINUS, nowStamp, Out, ScopePills, fT, manA, manS, manU, mmdd, nameOf, nfmt, outCount, p1, pp1, toNum, useAllocData, useRowNav, useScope, wonS, ymdhm } from "./alloc-parts.jsx";

/** 결과 카드 높이 식 A(15 §3.4, 01 §4.2 #29). 리밸런싱 = 세금 줄 30 + 실행 뒤 쏠림 줄 44(16 §3.3) */
const planH = (n, mode) => 153 + 54 * (n + 1) + (mode === "R" ? 30 + 44 : 0);
const niceD = (v) => [1, 2, 3, 5, 8, 10, 15, 20, 30, 50, 100].find((s) => s >= v) || 100;
const z0 = (v) => Math.round(Math.abs(v || 0) / 1e3) === 0;
const manK = (v) => manU(v).replace(".0만", "만");

/** 리밸런싱 세금 줄(16 §3.3) */
const TAX = {
  BROKERAGE: "해외주식 매도 차익은 연 250만원 초과분에 22% 과세된다. 매수만이면 세금이 없다.",
  ISA: "ISA 안 매매 손익은 합산해 비과세 한도 200만원까지 세금이 없다.",
  PENSION_SAVINGS: "연금저축 안 매매는 세금이 생기지 않고 인출할 때까지 미뤄진다.",
  CRYPTO: "가상자산 매매 차익은 지금 비과세다(과세 시행 전).",
  RETIREMENT: "퇴직연금 안 매매는 과세가 이연된다. 위험자산은 70%까지만 담을 수 있다.",
};

/* ── 납입 › 1.1 납입 차트(A-04, h280) ── */
function contribGoal(goals) {
  return goals.find((x) => x.key === "PENSION_IRP_TOTAL") || goals.find((x) => x.scope_kind === "account_type" && /IRP/.test(x.scope_value || "")) || null;
}
const Sw = ({ k }) => (k === "s" ? <svg width="14" height="8" aria-hidden="true"><path d="M0 6h6V2h8" fill="none" stroke="var(--a-pension)" strokeWidth="2" /></svg>
  : k === "p" ? <svg width="14" height="8" aria-hidden="true"><path d="M0 7L14 1" stroke="var(--faint)" strokeWidth="1.5" strokeDasharray="3 3" /></svg>
    : <svg width="14" height="8" aria-hidden="true"><path d="M0 4h14" stroke="var(--ink)" strokeWidth="1" strokeDasharray="6 3" /></svg>);

function ChartCard({ g }) {
  const mq = useQuery({ queryKey: ["goals-monthly"], queryFn: () => api.get("/goals/monthly") });
  const gd = g.data, pen = gd ? contribGoal(gd.goals || []) : null;
  const asOf = gd?.as_of ? String(gd.as_of).slice(0, 10) : null;
  const year = gd?.year || mq.data?.year;
  const rows = useMemo(() => (mq.data?.rows || []).map((r) => ({ month: r.month, v: r.pension_krw || 0 })), [mq.data]);
  const target = pen?.target_krw || 0, paid = pen?.actual_krw || 0;
  const [ro, setRo] = useState(null); // { d, cum, pace } | null(최근)
  const [pin, setPin] = useState(false);
  const live = useRef(null);
  const last = useMemo(() => {
    if (!asOf || !year) return null;
    const aMs = Date.parse(asOf + "T00:00:00Z");
    return { d: mmdd(asOf), cum: paid, pace: paceAt(year, target, aMs) };
  }, [asOf, year, paid, target]);
  const ready = !!(pen && asOf && mq.data);
  const ref = useChart((host, W) => {
    if (!ready) return;
    drawContrib(host, W, {
      year, asOf, rows, target, live: live.current,
      label: `${year}년 ${pen.label} 누적 납입 ${wonS(paid)}원, 한도 ${wonS(target)}원, 균등 페이스 대비 ${manS(paid - last.pace)}`,
      onRead: (p, pinned) => { setRo(p); setPin(!!p && pinned); },
    });
  }, [ready, rows, target, asOf]);
  const p = ro || last;
  const busy = g.isLoading || mq.isLoading, err = g.isError ? g : mq.isError ? mq : null;
  return (
    <section className="al-card al-h280 c1-8" id="status" aria-labelledby="al-ct-h">
      <div className="al-ch">
        <h2 id="al-ct-h">납입</h2>
        {pen && <span className="al-sub">{year}년 · {pen.label}</span>}
        {pen && !busy && <span className="al-fig"><b>{manU(paid)}</b> / {manU(target)}{target > paid ? ` · 남은 ${manU(target - paid)}` : " · 한도 채움"}</span>}
      </div>
      {busy ? <Skeleton h={214} className="al-mt8" />
        : err ? <CardError what="납입" q={err} h={214} className="al-mt8" />
          : !pen || !asOf ? <EmptyState title="납입 목표 없음" body="연금저축 · IRP 합산 목표가 있으면 올해 누적 납입이 그려진다." h={214} />
            : (
              <>
                <div className="al-lgr" aria-hidden="true">
                  <span className="ro-d">{ro ? p.d : `최근 ${p.d}`}{pin && <span className="cl-pin">고정</span>}</span>
                  <span><Sw k="s" />누적 납입 <b>{manU(p.cum)}</b></span>
                  <span><Sw k="p" />균등 페이스 <b>{manU(p.pace)}</b></span>
                  <span>차 <b>{manS(p.cum - p.pace)}</b></span>
                  <span><Sw k="c" />한도 <b>{manU(target)}</b></span>
                </div>
                <div className="al-plot al-host" ref={ref} />
                <div className="sh-sr" aria-live="polite" ref={live} />
              </>
            )}
    </section>
  );
}

/* ── 납입 › 1.2 납입 목표(A-04, h280) ── */
function GoalsCard({ g }) {
  const gd = g.data, list = gd?.goals || [], pace = gd?.pace_pct ?? 0;
  const ml = gd?.as_of ? leftMonths(gd.as_of) : 1;
  const tip = (i) => {
    const x = list[i], pct = x.progress_pct ?? (x.target_krw ? (x.actual_krw / x.target_krw) * 100 : 0), gap = pct - pace, rem = x.remaining_krw || 0;
    return (
      <>
        <TipHead chip={`${gd.year}년`}>{x.label}</TipHead>
        <TipHero side={`${manU(x.actual_krw)} / ${manU(x.target_krw)}`}>{pct.toFixed(1)}%</TipHero>
        <TipRow k="눈금과 차" viz={<span className="t-m" aria-hidden="true"><i style={{ width: `${Math.max(2, Math.min(100, pct))}%`, background: "var(--series-deposit)" }} /></span>}>{pp1(gap)}</TipRow>
        <TipRow k="남은 금액">{rem > 0 ? manU(rem) : "0"}</TipRow>
        <TipRow k="월 필요액">{rem > 0 ? `${manU(rem / ml)} × ${ml}` : "—"}</TipRow>
        <TipNote>{gap >= 0 ? "진행 눈금보다 앞선다." : "진행 눈금보다 뒤처진다."}</TipNote>
      </>
    );
  };
  const nav = useRowNav({ attr: "data-gl", n: list.length, tip, frame: "C", say: (i) => { const x = list[i]; return `${x.label}, 실적 ${(x.progress_pct ?? 0).toFixed(1)}%, ${wonS(x.actual_krw)}원, 목표 ${wonS(x.target_krw)}원, 진행 눈금 ${pace}%`; } });
  return (
    <section className="al-card al-h280 al-glc c9-12" aria-labelledby="al-gl-h">
      <div className="al-ch"><h2 id="al-gl-h">납입 목표</h2>{gd && <><span className="al-sub">{gd.year}년 · 진행 눈금 {Math.round(pace)}%</span><InfoTip term="pace" /></>}</div>
      {g.isLoading ? <Skeleton h={214} className="al-mt8" />
        : g.isError ? <CardError what="납입 목표" q={g} h={214} className="al-mt8" />
          : !list.length ? <EmptyState title="납입 목표 없음" body="연간 납입 목표를 정하면 진행 눈금과 함께 보인다." h={214} />
            : (
              <>
                <div className={`al-gls al-host${nav.act >= 0 ? " dim" : ""}`} {...nav.host} aria-label="납입 목표" aria-description="화살표 목표 이동">
                  {nav.tip}
                  {list.map((x, i) => {
                    const pct = x.progress_pct ?? 0;
                    return (
                      <div key={x.key} data-gl={i} className={`al-gl${nav.on(i) ? " hl" : ""}${nav.act === i ? " me" : ""}`}>
                        <div className="al-gl-t"><span>{x.label}</span><span className="n"><b>{pct.toFixed(1)}%</b> · {manU(x.actual_krw)} / {manU(x.target_krw)}</span></div>
                        <div className="al-gb" aria-hidden="true"><i style={{ width: `${Math.min(100, pct)}%` }} /><span className="pace" style={{ left: `calc(${pace}% - 1px)` }} /></div>
                      </div>
                    );
                  })}
                </div>
                <div className="sh-sr" aria-live="polite">{nav.live}</div>
                {gd.tax && <div className="al-gl-tax">세액공제 예상 <b>{manU(gd.tax.estimated_saving_krw || 0)}</b> · {gd.tax.rate_pct}% <InfoTip term="tax" /><span className="lg"><i />진행 눈금</span></div>}
              </>
            )}
    </section>
  );
}

/* ── 결과 부품(A-05 · A-06) ── */
/** 계산 응답 + 묶음 상세 → 행 모델. 비중 · 범위는 묶음 상세(목표 대비와 같은 값), 매매 금액은 계산 응답 */
function resultModel(res, d) {
  const T2 = (res.total_krw || 0) + (res.buy_total_krw || 0) + (res.sell_total_krw || 0); // 매도 합계는 음수
  return d.categories.map((c, i) => {
    const x = res.categories.find((y) => y.category_id === c.category_id) || { amount_krw: 0, products: [] };
    const a = x.amount_krw || 0;
    const after = T2 ? ((c.current_amount_krw + a) / T2) * 100 : 0;
    const now = c.current_ratio_pct - c.target_ratio_pct, aft = after - c.target_ratio_pct;
    return { i, id: c.category_id, n: c.category_name, tgt: c.target_ratio_pct, cur: c.current_ratio_pct, amt: c.current_amount_krw, band: c.band_pp, a, after, now, aft, outNow: c.in_band === false, outAfter: Math.abs(aft) > c.band_pp + 1e-9, prods: x.products || [] };
  });
}
function resultTip(r) {
  const act = z0(r.a) ? "매매 없음" : `${r.a > 0 ? "매수" : "매도"} ${manU(r.a)}원`;
  const D = Math.max(Math.abs(r.now), Math.abs(r.aft), r.band) * 1.2 || 1, X = (v) => ((v + D) / (2 * D)) * 100;
  const a = Math.min(X(r.now), X(r.aft)), b = Math.max(X(r.now), X(r.aft));
  const bd = fT(r.band).replace("%", "%p");
  return (
    <>
      <TipHead chip={r.outNow ? "◆ 범위 밖" : "● 범위 안"}>{r.n}</TipHead>
      <TipHero>{act}</TipHero>
      <TipRow k="편차" viz={<span className="t-db" aria-hidden="true"><i className="tr" /><i className="bd" style={{ left: `${X(-r.band)}%`, width: `${X(r.band) - X(-r.band)}%` }} /><i className="t0" style={{ left: "50%" }} /><i className="ln" style={{ left: `${a}%`, width: `${b - a}%` }} /><i className="nw" style={{ left: `${X(r.now)}%` }} /><i className="af" style={{ left: `${X(r.aft)}%` }} /></span>}>
        {pp1(r.now).replace("%p", "")} → {pp1(r.aft)}
      </TipRow>
      <TipRow k="비중">{p1(r.cur)} → {p1(r.after)}</TipRow>
      <TipRow k="금액">{manU(r.amt)} → {manU(r.amt + r.a)}</TipRow>
      <TipNote>{r.outAfter ? `◆ 이후에도 범위 밖이다. 허용 ±${bd}.` : `● 이후 범위 안이다. 허용 ±${bd}.`}</TipNote>
    </>
  );
}
const resultSay = (r) => `${r.n}, ${z0(r.a) ? "매매 없음" : `${r.a > 0 ? "매수" : "매도"} ${wonS(Math.abs(r.a))}원`}, 비중 ${p1(r.cur)}에서 ${p1(r.after)}로, 목표 ${fT(r.tgt)}, 이후 ${r.outAfter ? "범위 밖" : "범위 안"}`;

/* ── 리밸런싱 결과 끝 '실행 뒤 쏠림' 한 줄(16 §3.3) — 계획 종목 금액을 전체 보유(/positions?view=product)에 더해 다시 계산, 판정 기준은 /risk/xray ── */
const AFTER_R = [["FX_EXPOSURE", "외화 비중"], ["TOP5_CONCENTRATION", "상위 5종목"], ["SINGLE_POSITION", "최대 종목"]];
const VD_R = { pass: ["●", "ok", "정상"], caution: ["◐", "part", "주의"], warn: ["◆", "warn", "경고"] };
/** 종목 코드 → 원 금액 → 규칙 값 3개(%) */
function concOf(m, cur) {
  const T = [...m.values()].reduce((a, b) => a + b, 0) || 1;
  const w = [...m].map(([c, v]) => ({ c, w: (v / T) * 100 })).sort((a, b) => b.w - a.w);
  return {
    FX_EXPOSURE: w.filter((x) => cur[x.c] && cur[x.c] !== "KRW").reduce((a, x) => a + x.w, 0),
    TOP5_CONCENTRATION: w.slice(0, 5).reduce((a, x) => a + x.w, 0),
    SINGLE_POSITION: w[0]?.w || 0,
  };
}
const verdictOf = (v, t) => (t?.warn != null && v >= t.warn ? "warn" : t?.caution != null && v >= t.caution ? "caution" : "pass");
function AfterConc({ res }) {
  const pq = usePositions("product"), xq = useXray();
  const pos = pq.data?.positions, rules = xq.data?.rules;
  const r = useMemo(() => {
    if (!pos?.length || !rules) return null;
    const now = new Map(pos.map((p) => [p.product_code, p.eval_krw || 0])), cur = Object.fromEntries(pos.map((p) => [p.product_code, p.currency_code]));
    const aft = new Map(now);
    // 지금 보유하지 않은 종목을 새로 사면 통화는 계획 응답 값으로 센다(없으면 원화)
    res.categories.forEach((c) => (c.products || []).forEach((q) => { aft.set(q.product_code, Math.max(0, (aft.get(q.product_code) || 0) + (q.amount_krw || 0))); cur[q.product_code] ??= q.currency_code; }));
    const b = concOf(now, cur), a = concOf(aft, cur);
    return AFTER_R.map(([id, n]) => {
      const t = rules.find((x) => x.id === id)?.threshold;
      return { id, n, b: b[id], a: a[id], vb: verdictOf(b[id], t), va: verdictOf(a[id], t) };
    });
  }, [pos, rules, res]);
  const moved = (r || []).filter((x) => x.va !== x.vb);
  return (
    <div className="al-rs-cc">
      <b className="k">실행 뒤 쏠림</b>
      {!r ? <span className="mu">{pq.isError || xq.isError ? "보유 불러오기 실패" : pq.isLoading || xq.isLoading ? "계산 중" : "보유 없음"}</span> : (
        <>
          {r.map((x) => <span key={x.id}>{x.n} <span className="cl-num">{p1(x.b)} → <b>{p1(x.a)}</b></span></span>)}
          <span className="vd">{moved.length ? moved.map((x) => <span key={x.id}><span className={`al-g al-q-${VD_R[x.va][1]}`} aria-hidden="true">{VD_R[x.va][0]}</span> {x.n} → {VD_R[x.va][2]}</span>)
            : <><span className="al-g al-q-ok" aria-hidden="true">●</span> 판정 그대로</>}</span>
        </>
      )}
      <Link className="al-lnk" to="/concentration">쏠림 ›</Link>
    </div>
  );
}

/** 종목 하위 행 */
function ProdRow({ q }) {
  const qty = Math.abs(q.quantity || 0), amt = q.amount_krw || 0, per = qty ? Math.abs(amt / qty) : 0;
  const qs = q.fractional_allowed ? qty.toFixed(4).replace(/0+$/, "").replace(/\.$/, "") : nfmt(qty);
  const act = q.side === "HOLD" || !qty ? <span className="mu">1주 미만</span> : `${q.side === "SELL" ? "매도" : "매수"} ${qs}주`;
  return (
    <tr className="sub-r">
      <td colSpan={2}><span className="pn">{q.product_name}{q.capped_by_holding && <span className="tg">보유 한도</span>}</span></td>
      <td className="tx">{act}</td>
      <td>{per ? `1주 ${manU(per)}` : ""}</td>
      <td>{Math.abs(q.leftover_krw || 0) >= 1e3 ? `남는 금액 ${manU(q.leftover_krw)}` : ""}</td>
      <td>{qty ? manU(amt) : ""}</td>
    </tr>
  );
}

/**
 * 계산 결과 본문. res = 계산 응답, d = 묶음 상세, M2 = resultModel, mode = "C" | "R", save = { msg, label, disabled, onClick, bad }, open = 펼친 카테고리 i 집합
 */
function Result({ res, d, M2, mode, save, open, setOpen }) {
  const mxB = Math.max(0, ...M2.map((r) => r.a)), mxS = Math.max(0, ...M2.map((r) => -r.a));
  const D = niceD(Math.max(...M2.map((r) => Math.max(Math.abs(r.now), Math.abs(r.aft), r.band))) * 1.1);
  const hasS = mxS > 0, hasB = mxB > 0, LW = 64, nL = (hasS ? 1 : 0) + (hasB ? 1 : 0) || 1, den = mxS + mxB || 1;
  // 금액 칸 안 위치(px 상수 + 칸 폭 비율): 0축 = 왼쪽 라벨 칸(매도 있으면 64) + 나머지 × 매도 몫
  const pos = (f) => `calc(${hasS ? LW : 0}px + (100% - ${nL * LW}px) * ${f})`;
  const zf = mxS / den;
  const X = (v) => ((Math.max(-D, Math.min(D, v)) + D) / (2 * D)) * 100;
  const nav = useRowNav({ attr: "data-rs", n: M2.length, tip: (i) => resultTip(M2[i]), say: (i) => resultSay(M2[i]), anchor: (h, i) => h.querySelector(`[data-rs="${i}"] .al-rs-d`) });
  const toggle = (i) => setOpen((s) => { const n = new Set(s); n.has(i) ? n.delete(i) : n.add(i); return n; });
  const label = `${nameOf(d)} ${mode === "C" ? "납입 배분" : "리밸런싱"} 결과, 카테고리 ${M2.length}, 매수 합계 ${wonS(res.buy_total_krw)}원, 매도 합계 ${wonS(Math.abs(res.sell_total_krw || 0))}원`;
  return (
    <>
      <div className={`al-rs-g al-host${nav.act >= 0 ? " dim" : ""}`} {...nav.host} role="img" aria-label={label} aria-description="화살표 카테고리 이동">
        {nav.tip}
        <div className="al-rs-h" aria-hidden="true">
          <span>카테고리</span>
          <span className="ha">
            {hasS && hasB && <span className="ax" style={{ left: 0 }}>매도</span>}
            <span className="ax" style={{ left: pos(zf), transform: `translateX(${hasS && hasB ? "-50%" : hasS ? "-100%" : "0"})` }}>{hasS && hasB ? "0" : hasB ? "0 · 매수 →" : hasS ? "← 매도 · 0" : "0"}</span>
            {hasS && hasB && <span className="ax" style={{ right: 0 }}>매수</span>}
          </span>
          <span className="hd"><span className="ax" style={{ left: 0 }}>{MINUS}{D}%p</span><span className="ax" style={{ left: "50%", transform: "translateX(-50%)" }}>목표</span><span className="ax" style={{ right: 0 }}>+{D}%p</span></span>
        </div>
        {M2.map((r) => {
          const w = Math.abs(r.a) / den, same = Math.abs(r.now - r.aft) < 0.05;
          const a = Math.min(X(r.now), X(r.aft)), b = Math.max(X(r.now), X(r.aft));
          const edge = r.now > 0 ? X(r.band) : X(-r.band);
          return (
            <div key={r.id} data-rs={r.i} className={`al-rs-r${r.outNow ? " o" : ""}${nav.on(r.i) ? " hl" : ""}${nav.act === r.i ? " me" : ""}`}>
              <span className="al-rs-n">{r.outNow && <Out />}<span className="t">{r.n}</span></span>
              <span className="al-rs-a">
                <i className="z" style={{ left: `calc(${pos(zf)} - .5px)` }} />
                {z0(r.a) ? <span className="lb z0" style={{ left: `calc(${pos(zf)} + 5px)` }}>0</span>
                  : r.a > 0 ? <><i className="bar b" style={{ left: pos(zf), width: `max(2px, calc((100% - ${nL * LW}px) * ${w}))` }} /><span className="lb" style={{ left: `calc(${pos(zf)} + max(2px, calc((100% - ${nL * LW}px) * ${w})) + 4px)` }}>매수 {manU(r.a)}</span></>
                    : <><i className="bar s" style={{ left: `calc(${pos(zf)} - max(2px, calc((100% - ${nL * LW}px) * ${w})))`, width: `max(2px, calc((100% - ${nL * LW}px) * ${w}))` }} /><span className="lb" style={{ right: `calc(100% - ${pos(zf)} + max(2px, calc((100% - ${nL * LW}px) * ${w})) + 4px)` }}>매도 {manU(r.a)}</span></>}
              </span>
              <span className="al-rs-d">
                <i className="tr" /><i className="bd" style={{ left: `${X(-r.band)}%`, width: `${X(r.band) - X(-r.band)}%` }} /><i className="t0" style={{ left: `${X(0)}%` }} />
                {r.outNow && <i className="gp" style={{ left: `${Math.min(edge, X(r.now))}%`, width: `${Math.abs(X(r.now) - edge)}%` }} />}
                {!same && <i className="ln" style={{ left: `${a}%`, width: `${b - a}%` }} />}
                {r.outNow ? <i className="nw o" style={{ left: `${X(r.now)}%` }}>◆</i> : <i className="nw" style={{ left: `${X(r.now)}%` }} />}
                <i className={`af${same ? " same" : ""}`} style={{ left: `${X(r.aft)}%` }} />
              </span>
            </div>
          );
        })}
      </div>
      <div className="sh-sr" aria-live="polite">{nav.live}</div>
      <div className="al-rs-sum">
        {mode === "R" && !res.triggered && <span><In /> 모두 범위 안 · 목표로 되돌릴 때의 계산</span>}
        <span>매수 합계 <b>{manA(res.buy_total_krw)}</b></span>
        <span>매도 합계 <b>{manA(res.sell_total_krw)}</b></span>
        {res.external_cash_needed_krw > 0 && <span>필요한 입금 <b>{manA(res.external_cash_needed_krw)}</b></span>}
        {mode === "R" && <span>범위 밖 <b>{res.breach_count ?? 0}</b></span>}
        <span className="lg">● 지금 · ○ 이후 · 띠 허용 범위</span>
      </div>
      <table className="al-tbl al-rs-t">
        <colgroup><col /><col style={{ width: "13%" }} /><col style={{ width: "20%" }} /><col style={{ width: "15%" }} /><col style={{ width: "11%" }} /><col style={{ width: "14%" }} /></colgroup>
        <thead><tr><th>카테고리</th><th>현재</th><th>매매</th><th>이후</th><th>목표</th><th>종목</th></tr></thead>
        {M2.map((r) => (
          <Fragment key={r.id}>
            <tbody>
              <tr className={nav.act === r.i ? "hl" : ""}>
                <td>{r.outNow && <><span className="al-g al-warn" aria-label="범위 밖">◆</span> </>}{r.n}</td>
                <td>{p1(r.cur)}</td>
                {z0(r.a) ? <td className="mu">0</td> : <td>{r.a > 0 ? "매수" : "매도"} {manU(r.a)}</td>}
                <td>{r.outAfter && <><span className="al-g al-warn" aria-label="범위 밖">◆</span> </>}{p1(r.after)}</td>
                <td className="mu">{fT(r.tgt)}</td>
                <td>{r.prods.length ? <button type="button" className="xb" aria-expanded={open.has(r.i)} onClick={() => toggle(r.i)}>종목 {r.prods.length}<ChevD /></button> : <span className="mu dash">—</span>}</td>
              </tr>
            </tbody>
            {open.has(r.i) && <tbody className="subs">{r.prods.map((q) => <ProdRow key={q.product_code} q={q} />)}</tbody>}
          </Fragment>
        ))}
      </table>
      {mode === "R" && TAX[d.scope_code] && <div className="al-rs-tax"><span className="al-tag">세금</span><p>{TAX[d.scope_code]}</p></div>}
      {mode === "R" && <AfterConc res={res} />}
      <div className="al-rs-save">
        <span className={`al-svmsg${save.bad ? " bad" : ""}`} role="status">{save.msg}</span>
        <button type="button" className="al-btn al-ac" disabled={save.disabled} onClick={save.onClick}>{save.label}</button>
      </div>
    </>
  );
}

/** 2.2 · 1.2 결과 카드 — 계산 상태(대기 · 계산 중 · 오류 · 결과) · 저장 슬롯 */
function ResultCard({ d, mode, plan, sub, inp, onCalc, onSaved }) {
  const n = d.categories.length, H = planH(n, mode);
  const [open, setOpen] = useState(() => new Set()); // 펼친 카테고리(기본 모두 접힘, 안 A)
  const [sv, setSv] = useState({ s: "idle" }); // idle · saving · saved · fail · sample
  const res = plan.data;
  useEffect(() => { setSv({ s: "idle" }); setOpen(new Set()); }, [res]);
  const M2 = useMemo(() => (res ? resultModel(res, d) : []), [res, d]);
  const withP = M2.filter((r) => r.prods.length).map((r) => r.i);
  const allOpen = withP.length > 0 && withP.every((i) => open.has(i));
  const commit = useMutation({ mutationFn: () => api.post(`/allocation/${d.scope_code}/plan/commit`, { mode: mode === "C" ? "CONTRIBUTE" : "REBALANCE", amount_krw: inp, result: res }) });
  const doSave = async () => {
    if (sv.s === "saving" || sv.s === "saved") return;
    setSv({ s: "saving" });
    try { await commit.mutateAsync(); setSv({ s: "saved", at: nowStamp() }); onSaved(res); } catch (e) {
      if (e?.status === 401) setSv({ s: "idle" });
      else if (import.meta.env.VITE_SAMPLE && e?.status === 403) setSv({ s: "sample" });
      else setSv({ s: "fail", code: errorCode(e) });
    }
  };
  const asOf = d.as_of ? mmdd(d.as_of) : "";
  const save = {
    msg: sv.s === "saving" ? <b>저장 중</b>
      : sv.s === "saved" ? <><Check /><b>저장됨</b> · {sv.at} · 지난 계획 맨 위</>
        : sv.s === "sample" ? <><b>저장되지 않음</b> · 샘플 사이트</>
          : sv.s === "fail" ? <><b>저장 실패</b>{sv.code ? ` · ${sv.code}` : ""}</>
            : `${asOf} 종가 기준 계산 · 저장 전`,
    bad: sv.s === "fail",
    label: sv.s === "saving" ? "저장 중" : sv.s === "saved" ? "저장됨" : sv.s === "fail" ? "다시 시도" : "계획 저장",
    disabled: sv.s === "saving" || sv.s === "saved" || sv.s === "sample",
    onClick: doSave,
  };
  const title = mode === "C" ? "배분 결과" : "리밸런싱 결과";
  return (
    <section className="al-card al-res c5-12" style={open.size ? undefined : { height: H }} aria-labelledby="al-res-h" aria-busy={plan.isPending}>
      <div className="al-ch"><h2 id="al-res-h">{title}</h2><span className="al-sub">{sub}</span>
        {mode === "C" && res && !plan.isPending && !plan.isError && withP.length > 0 && <button type="button" className="al-btn-text" aria-expanded={allOpen} onClick={() => setOpen(new Set(allOpen ? [] : withP))}>{allOpen ? "종목 모두 접기" : "종목 모두 펼치기"}</button>}
      </div>
      {plan.isPending ? <Skeleton h={H - 66} className="al-mt8" />
        : plan.isError ? <CardError what={title} error={plan.error} onRetry={onCalc} h={H - 66} className="al-mt8" />
          : !res ? (
            <div className="al-rs-empty" style={{ height: H - 66 }} role="status">
              <b>{title} 없음</b>
              <span>{mode === "C" ? "금액을 넣고 계산하면 카테고리별 매수 금액이 나온다." : "방식과 추가 납입을 정하고 계산하면 카테고리별 매매 금액이 나온다."}</span>
              <button type="button" className="cl-btn-ghost al-btn-g" onClick={onCalc}>계산</button>
            </div>
          ) : <Result res={res} d={d} M2={M2} mode={mode} save={save} open={open} setOpen={setOpen} />}
    </section>
  );
}

/* ── 지난 계획(A-07) ── */
function History({ scope, name, fresh }) {
  const q = useQuery({ queryKey: ["alloc-history", scope], queryFn: () => api.get(`/allocation/${scope}/history`) });
  const rows = (q.data?.rows || []).slice(0, 20);
  const toPlan = () => { const t = document.getElementById("plan"); t?.scrollIntoView({ block: "start" }); t?.querySelector("input")?.focus({ preventScroll: true }); };
  const list = fresh ? [fresh, ...rows.filter((r) => !(r.run_id && r.run_id === fresh.run_id))] : rows;
  return (
    <section className="al-card c1-12" id="history" aria-labelledby="al-hs-h">
      <div className="al-ch"><h2 id="al-hs-h">지난 계획</h2><span className="al-sub">{name} · 최근 20</span></div>
      {q.isLoading ? <Skeleton h={96} className="al-mt8" />
        : q.isError ? <CardError what="지난 계획" q={q} h={96} className="al-mt8" />
          : !list.length ? <EmptyState title="저장한 계획 없음" body="계획을 저장하면 맨 위에 쌓인다." action={{ label: "배분 계산으로", onClick: toPlan }} />
            : (
              <table className="al-tbl al-mt8">
                <colgroup><col style={{ width: "22%" }} /><col style={{ width: "14%" }} /><col /><col /><col /><col style={{ width: "12%" }} /></colgroup>
                <thead><tr><th>저장 시각</th><th>방식</th><th>넣은 금액</th><th>매수</th><th>매도</th><th>범위 밖</th></tr></thead>
                <tbody>
                  {list.map((r, i) => (
                    <tr key={r.run_id ?? `${r.insert_datetime}-${i}`} className={fresh && i === 0 ? "new" : ""}>
                      <td className="tx">{ymdhm(r.insert_datetime || r.run_date)}</td>
                      <td className="tx">{r.mode === "REBALANCE" ? "리밸런싱" : "납입"}</td>
                      <td>{manA(+r.input_amount || 0)}</td><td>{manA(r.buy_total_krw)}</td><td>{manA(r.sell_total_krw)}</td>
                      <td>{r.mode === "REBALANCE" ? r.breach_count ?? 0 : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
    </section>
  );
}

/** 요약 3행(묶음 평가 · 대기 현금 · 범위 밖) */
function Kv({ d }) {
  const o = outCount(d);
  return (
    <dl className="al-kvl">
      <dt>묶음 평가</dt><dd>{manU((d.total_krw || 0) + (d.cash_krw || 0))}</dd>
      <dt>대기 현금 <InfoTip term="cash" /></dt><dd>{manU(d.cash_krw || 0)}</dd>
      <dt>범위 밖</dt><dd>{o ? <span className="al-warn-t"><Out /> {o}</span> : "0"}</dd>
    </dl>
  );
}

/** 계산 상태 + 저장한 계획(지난 계획 맨 위 새 행) — 묶음 · 금액 · 방식이 바뀌면 다시 계산 */
function usePlanCalc(d, mode, body) {
  const qc = useQueryClient();
  const plan = useMutation({ mutationFn: (b) => api.post(`/allocation/${d.scope_code}/plan`, b) });
  const [fresh, setFresh] = useState(null);
  const run = (b = body) => plan.mutate(b);
  const onSaved = (res) => {
    const t = new Date(), z = (x) => String(x).padStart(2, "0");
    setFresh({ insert_datetime: `${t.getFullYear()}-${z(t.getMonth() + 1)}-${z(t.getDate())}T${z(t.getHours())}:${z(t.getMinutes())}`, mode: mode === "C" ? "CONTRIBUTE" : "REBALANCE", input_amount: body.amount_krw, buy_total_krw: res.buy_total_krw, sell_total_krw: res.sell_total_krw, breach_count: res.breach_count });
    qc.invalidateQueries({ queryKey: ["alloc-history", d.scope_code] });
  };
  return { plan, run, fresh, onSaved };
}

/** 납입 `/allocation/contrib`(15) */
export function Contrib() {
  const A = useAllocData();
  const g = useGoals();
  const { scope, pick, d } = useScope(A.managed);
  return (
    <div className="al-grid">
      <ScopePills managed={A.managed} value={scope} onPick={pick} />
      <ChartCard g={g} />
      <GoalsCard g={g} />
      {A.loading ? <PlanSkel mode="C" n={2} /> : !d ? <PlanFail A={A} mode="C" /> : <ContribPlan key={d.scope_code} d={d} />}
    </div>
  );
}
function ContribPlan({ d }) {
  const [amt, setAmt] = useState("1,000,000");
  const [err, setErr] = useState("");
  const [inp, setInp] = useState(1000000);
  const body = { mode: "CONTRIBUTE", amount_krw: inp, allow_sell: false };
  const { plan, run, fresh, onSaved } = usePlanCalc(d, "C", body);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { run(); }, []);
  useHashScroll(!plan.isIdle && !plan.isPending);
  const submit = (e) => {
    e?.preventDefault();
    const v = toNum(amt);
    if (!v) { setErr("0보다 큰 금액"); return; }
    setErr(""); setAmt(nfmt(v)); setInp(v);
    run({ ...body, amount_krw: v });
  };
  const v = toNum(amt);
  return (
    <>
      <section className="al-card al-inc c1-4" id="plan" aria-labelledby="al-in-h">
        <div className="al-ch"><h2 id="al-in-h">금액 입력</h2><span className="al-sub">매수만</span></div>
        <form noValidate onSubmit={submit} className="al-form">
          <label className="al-fld"><span>넣을 금액</span>
            <span className={`al-inp${err ? " bad" : ""}`}><input type="text" inputMode="numeric" autoComplete="off" value={amt} aria-describedby="al-amt-help" aria-invalid={err ? true : undefined}
              onChange={(e) => { setAmt(e.target.value); if (toNum(e.target.value)) setErr(""); }} onBlur={() => { const x = toNum(amt); if (x) setAmt(nfmt(x)); }} /><span className="u">원</span></span></label>
          <div className={`al-help${err ? " bad" : ""}`} id="al-amt-help">{err || `${manK(v)}원 · 저장한 목표 기준으로 모자란 카테고리부터 매수`}</div>
          <Kv d={d} />
          <div className="al-go"><button type="submit" className="al-btn">계산</button></div>
        </form>
      </section>
      <ResultCard d={d} mode="C" plan={plan} inp={inp} onCalc={() => submit()} onSaved={onSaved} sub={`${nameOf(d)} · ${manK(inp)} · 매수만`} />
      <History scope={d.scope_code} name={nameOf(d)} fresh={fresh} />
    </>
  );
}

/** 리밸런싱 `/allocation/rebal`(16) */
export function Rebal() {
  const A = useAllocData();
  const { scope, pick, d } = useScope(A.managed);
  return (
    <div className="al-grid">
      <ScopePills managed={A.managed} value={scope} onPick={pick} />
      {A.loading ? <PlanSkel mode="R" n={2} /> : !d ? <PlanFail A={A} mode="R" /> : <RebalPlan key={d.scope_code} d={d} />}
    </div>
  );
}
function RebalPlan({ d }) {
  const [sell, setSell] = useState(true);
  const [amt, setAmt] = useState("0");
  const [inp, setInp] = useState(0);
  const body = { mode: "REBALANCE", amount_krw: inp, allow_sell: sell };
  const { plan, run, fresh, onSaved } = usePlanCalc(d, "R", body);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { run(); }, []);
  const submit = (e) => {
    e?.preventDefault();
    const v = toNum(amt);
    setAmt(nfmt(v)); setInp(v);
    run({ ...body, amount_krw: v });
  };
  const pickSell = (s) => { setSell(s); run({ ...body, allow_sell: s }); }; // 방식을 바꾸면 바로 다시 계산
  const v = toNum(amt);
  return (
    <>
      <section className="al-card al-inc c1-4" id="opt" aria-labelledby="al-op-h">
        <div className="al-ch"><h2 id="al-op-h">옵션</h2><span className="al-sub">묶음 안에서만 매매</span></div>
        <form noValidate onSubmit={submit} className="al-form">
          <fieldset className="al-rad"><legend>방식</legend>
            <label><input type="radio" name="al-sell" checked={sell} onChange={() => pickSell(true)} /><span><b>매도 포함</b></span><small>목표에 맞춤 · 넘친 카테고리를 판다</small></label>
            <label><input type="radio" name="al-sell" checked={!sell} onChange={() => pickSell(false)} /><span><b>매수만</b></span><small>추가 납입으로 맞춤 · 팔지 않는다</small></label>
          </fieldset>
          <label className="al-fld"><span>추가 납입</span>
            <span className="al-inp"><input type="text" inputMode="numeric" autoComplete="off" value={amt} aria-describedby="al-amt-help"
              onChange={(e) => setAmt(e.target.value)} onBlur={() => setAmt(nfmt(toNum(amt)))} /><span className="u">원</span></span></label>
          <div className="al-help" id="al-amt-help">{v ? `${manK(v)}원 · 계좌 밖에서 더 넣을 돈` : "0원 · 묶음 안 금액만으로 맞춤"}</div>
          <Kv d={d} />
          <div className="al-go"><button type="submit" className="al-btn">계산</button></div>
        </form>
      </section>
      <ResultCard d={d} mode="R" plan={plan} inp={inp} onCalc={() => submit()} onSaved={onSaved}
        sub={`${nameOf(d)} · ${sell ? "매도 포함" : "매수만"}${inp ? ` · 추가 ${manK(inp)}` : ""}`} />
      <History scope={d.scope_code} name={nameOf(d)} fresh={fresh} />
    </>
  );
}

/** 묶음 응답 전(스켈레톤 높이 = 식 A, n = 2 가정) */
function PlanSkel({ mode, n }) {
  return (
    <>
      <section className="al-card al-inc c1-4" aria-label={mode === "C" ? "금액 입력" : "옵션"}><div className="al-ch"><h2>{mode === "C" ? "금액 입력" : "옵션"}</h2></div><Skeleton h={160} className="al-mt8" /></section>
      <section className="al-card al-res c5-12" style={{ height: planH(n, mode) }} aria-label="결과"><div className="al-ch"><h2>{mode === "C" ? "배분 결과" : "리밸런싱 결과"}</h2></div><Skeleton h={planH(n, mode) - 66} className="al-mt8" /></section>
      <section className="al-card c1-12" style={{ height: 160 }} aria-label="지난 계획"><div className="al-ch"><h2>지난 계획</h2></div><Skeleton h={94} className="al-mt8" /></section>
    </>
  );
}
function PlanFail({ A, mode }) {
  const t = mode === "C" ? "배분 결과" : "리밸런싱 결과";
  return (
    <section className="al-card c1-12" aria-label={t}><div className="al-ch"><h2>{t}</h2></div>
      {A.failed ? <CardError what="목표 묶음" error={A.error} onRetry={A.retry} className="al-mt8" />
        : <EmptyState title="목표 관리 묶음 없음" body="카테고리 목표 비중을 정하면 계산할 수 있다." />}
    </section>
  );
}
