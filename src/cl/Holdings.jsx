/*
 * 보유 `/portfolio` — 08-portfolio.md 규격(시안 docs/redesign/assets/portfolio.html).
 * 12컬럼 그리드: r1 O-01 전체 요약 c1–5 · O-02 계좌 · 유동성 비중 c6–12(h118) / r2 O-03 보유 종목 c1–12(가변)
 *               / r3 O-04 계좌별 손익 c1–8(가변) · O-05 자산 구성 c9–12(h300).
 * 묶음은 셸 헤더 하나(?scope=), O-02 계좌 조각 · O-04 행이 같은 값을 쓴다. 상태는 카드 단위:
 * `view=account_product` 실패 → O-01 · O-02 · O-04 · O-05, `view=product` 실패 → O-03 만.
 * hover(tip.js E): O-02 조각 틀 A(mark, 250ms 뒤 O-04 링 연동) · O-05 도넛 가운데 교체 · 용어 `?` 클릭 토글팁 · 표 셀 툴팁 없음.
 */
import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { useAccounts, useDataHealth, usePositions } from "../lib/queries.js";
import { HeadControls } from "./Shell.jsx";
import { ACCOUNT_GROUPS as GROUPS, CardError, EmptyState, InfoTip, SCOPES, Skeleton, TYPE_LABEL, useHashScroll, useOpenItem, useQueryPatch } from "./parts.jsx";
import { Tip, TipHead, TipHero, TipNote, TipRow, useHvLink, useIntent } from "./tip.jsx";
import { md, sWon, shortName, won } from "./format.js";
import { man1, manU, pct, tri, wonS, wonU } from "./homeFmt.js";
import { Donut } from "./Donut.jsx";
import "./holdings.css";

const SCN = Object.fromEntries(SCOPES);
/** 유동성 3단 [키, 이름, 설명] — 서버 계좌 `liquidity`(HIGH · RESTRICTED · LOCKED)와 1:1(03 §5-5, 2026-12-18). 쏠림 화면과 같은 기준 */
const LIQ = [["free", "유동", "매도 · 인출 뒤 2영업일 안에 현금화한다."], ["cond", "준유동", "해지 · 중도 인출하면 세제 혜택이나 약정 이율을 잃는다."], ["lock", "장기", "연금 수령 · 퇴직 · 당첨 전까지 인출이 막힌다."]];
const LIQ_KEY = { HIGH: "free", RESTRICTED: "cond", LOCKED: "lock" };
/** 자산 종류(금현물 = 현금성, 02 §5.2) · 통화 → [이름, 카테고리 색] */
const AT = { STOCK: ["주식·ETF", "c1"], FUND: ["펀드", "c4"], CASH: ["현금성", "c6"], GOLD: ["현금성", "c6"], CRYPTO: ["가상자산", "c5"] };
const CUR = { KRW: ["원화", "c3"], USD: ["달러", "c2"] };
/** 추이 열은 카드 안쪽 ≥ 1100(CSS 컨테이너 쿼리)에서만 보인다. JS 는 이 폭이 된 적이 있을 때만 시세를 받는다 */
const SPARK_MIN = 1100;
const gOf = (type) => GROUPS.find((g) => g.types.includes(type));
const share = (v, t) => (t ? `${((v / t) * 100).toFixed(1)}%` : "—");
/** 평가금 보조 글자 `1억` · `8,400만`(03 §3-5 #8) */
const manE = (v) => (Math.abs(v) >= 1e8 && Math.abs(v) % 1e8 < 5e6 ? `${Math.round(Math.abs(v) / 1e8)}억` : manU(v));
const dirOf = (v) => (Math.abs(v) < 1e-9 ? "" : v > 0 ? "up" : "dn");
const nf = new Intl.NumberFormat("ko-KR");
const nf2 = new Intl.NumberFormat("ko-KR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** 단가(08 §3.3 값 표기): 원화 정수(1만 미만 소수는 2자리), 펀드 · 달러 2자리 */
const pxC = (v, cur, at) => (cur === "USD" ? "$" + nf2.format(v || 0) : at === "FUND" || ((v || 0) < 1e4 && v % 1) ? nf2.format(v || 0) : nf.format(Math.round(v || 0)));
const qtyN = (q, at) => (at === "CRYPTO" ? (+q || 0).toFixed(4) : nf.format(Math.round(q || 0)));
const unitQ = (at) => (at === "FUND" ? "좌" : at === "CRYPTO" ? "개" : at === "GOLD" ? "g" : "주");

/** 헤더 오른쪽 묶음(H-R1). 기간 없음 */
function HeadPills({ items, value, onChange, label }) {
  return (
    <div className="sh-pills" role="group" aria-label={label}>
      {items.map(([k, l]) => <button key={k} type="button" aria-pressed={k === value} onClick={() => onChange(k)}>{l}</button>)}
    </div>
  );
}

/* ── 1.1 O-01 전체 요약(h118, A안) — 묶음과 무관하게 전체 ── */
function Summary({ m, q }) {
  let body;
  if (q.isLoading) body = <Skeleton h={54} className="po-mt8" />;
  else if (q.isError) body = <CardError what="전체 요약" q={q} h={54} className="po-mt8" />;
  else {
    const { T, C, nProd, free, nAcct } = m, pl = T - C, r = C ? (pl / C) * 100 : 0, d = dirOf(pl);
    body = (
      <div className="po-s1">
        <div className="po-s1l">
          <div className="po-kv"><b>{won(T)}</b><span className="u">원</span></div>
          <div className="po-kt">총평가 · 계좌 <span className="n">{nAcct}</span></div>
        </div>
        <dl className="po-s1r">
          <div><dt>평가손익</dt><dd>{d && <span className={`g ${d}`} aria-hidden="true">{tri(pl)}</span>}<span className={d}>{man1(pl)}</span> <span className="m">· </span><span className={dirOf(+r.toFixed(2))}>{pct(r)}</span></dd></div>
          <div><dt>종목</dt><dd>{nProd}</dd></div>
          <div><dt>유동 자산</dt><dd>{manU(free)} <span className="m">· {share(free, T)}</span></dd></div>
        </dl>
      </div>
    );
  }
  const aria = m ? `전체 요약, 총평가 ${wonU(m.T)}, 평가손익 ${wonS(m.T - m.C)} ${pct(m.C ? ((m.T - m.C) / m.C) * 100 : 0)}, 종목 ${m.nProd}, 유동 자산 ${wonU(m.free)} ${share(m.free, m.T)}` : undefined;
  return (
    <section className="po-card po-h118 c1-5" id="summary" aria-labelledby={m ? undefined : "po-sum-h"} aria-label={aria}>
      <div className="po-ch"><h2 id="po-sum-h">전체 요약</h2><span className="po-sub">현금성 포함</span><InfoTip term="holdSum" /></div>
      {body}
    </section>
  );
}

/**
 * 100% 가로 막대 한 줄(O-02) — 호스트 1개(tabindex 0), 포커스만으로 첫 조각, ←/→ · Home/End · Enter · Esc.
 * hover = 틀 A(mark: 머무름 200 · 이웃 즉시 · 유예 100), 조각 아래 고정. 같은 막대 형제 흐림 · 연동은 250ms 뒤(link).
 * items = [{ key, name, value, c, oc, pressed?, onClick? }], tip(i) = 4단 JSX, say(i) = live 문장
 */
function VBar({ k, items, T, tip, say, onLink, onUnlink }) {
  const host = useRef(null);
  const trk = useRef(null);
  const [cur, setCur] = useState(-1);
  const [dim, setDim] = useState(false);
  const [live, setLive] = useState("");
  const n = items.length;
  const hv = useIntent("mark", {
    at: (x, y) => {
      const el = document.elementFromPoint(x, y)?.closest?.("[data-seg]");
      return el && trk.current?.contains(el) ? +el.dataset.seg : null;
    },
    open: (i, how) => { setCur(i); if (how === "key") setLive(say(i)); },
    close: () => setCur(-1),
    link: (i) => { setDim(true); onLink?.(i); },
    unlink: () => { setDim(false); onUnlink?.(); },
  });
  const setHost = useCallback((el) => { host.current = el; hv(el); }, [hv]);
  // 칸 안 라벨은 칸 안쪽 폭(− 12)에 들어갈 때만(08 §8.1)
  useLayoutEffect(() => {
    const el = trk.current;
    if (!el) return undefined;
    const fit = () => [...el.children].forEach((s) => { const l = s.firstElementChild; s.dataset.fit = l && l.offsetWidth <= s.clientWidth - 12 ? "1" : "0"; });
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [items.map((x) => `${x.key}:${x.value}`).join(), T]); // eslint-disable-line react-hooks/exhaustive-deps
  const key = (e) => {
    const go = (i) => { e.preventDefault(); hv.api.current?.show(((i % n) + n) % n, "key"); };
    if (e.key === "ArrowRight" || e.key === "ArrowDown") go(cur + 1);
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") go(cur - 1);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(n - 1);
    else if (e.key === "Enter" && cur >= 0 && items[cur].onClick) { e.preventDefault(); items[cur].onClick(); }
    else if (e.key === "Escape" && cur >= 0) { e.preventDefault(); hv.api.current?.hide("esc"); }
  };
  return (
    <div className="po-vb po-host" ref={setHost} tabIndex={0} role="group" aria-label={`${k} 비중`} onKeyDown={key}
      onFocus={(e) => { if (e.target === e.currentTarget && e.currentTarget.matches(":focus-visible")) hv.api.current?.show(Math.max(cur, 0), "key"); }}
      onBlur={() => hv.api.current?.hide("blur")}>
      <span className="po-vk" aria-hidden="true">{k}</span>
      <div className="po-vtrk" ref={trk}>
        {items.map((x, i) => {
          const style = { flex: `${x.value} 1 0`, "--c": x.c, "--oc": x.oc };
          const cls = `${i === cur ? "on" : ""}${dim && i !== cur ? " po-dim45" : ""}` || undefined;
          const lab = <span className="vl">{x.name} <span className="n">{share(x.value, T).replace(".0%", "%")}</span></span>;
          return x.onClick
            ? <button key={x.key} type="button" tabIndex={-1} data-seg={i} className={cls} style={style} aria-pressed={!!x.pressed} aria-label={`${x.name} ${wonU(x.value)} ${share(x.value, T)}`} onClick={x.onClick}>{lab}</button>
            : <span key={x.key} data-seg={i} className={cls} style={style}>{lab}</span>;
        })}
      </div>
      {cur >= 0 && <Tip anchor={() => trk.current?.querySelector(`[data-seg="${cur}"]`)} place="below" frame="A">{tip(cur)}</Tip>}
      <span className="sr-only" aria-live="polite">{live}</span>
    </div>
  );
}

const TipM = ({ f, color }) => <span className="t-m"><i style={{ width: `${Math.max(2, Math.min(100, f * 100)).toFixed(1)}%`, background: color }} /></span>;

/* ── 1.2 O-02 계좌 · 유동성 비중(h118) ── */
function MixCard({ m, q, scope, pick, setLinkG }) {
  let body;
  if (q.isLoading) body = <Skeleton h={54} className="po-mt8" />;
  else if (q.isError) body = <CardError what="계좌 비중" q={q} h={54} className="po-mt8" />;
  else {
    const { T, A, L, gv, nOf } = m;
    const accItems = A.map(({ g, v }) => ({ key: g.id, name: g.name, value: v, c: `var(--a-${g.id})`, oc: `var(--on-a-${g.id})`, pressed: !!g.scope && g.scope === scope, onClick: () => pick(g) }));
    const liqItems = L.map((x) => ({ key: x.k, name: x.nm, value: x.v, c: `var(--l-${x.k})`, oc: `var(--on-l-${x.k})` }));
    body = (
      <>
        <div className="po-vbs">
          <VBar k="계좌" items={accItems} T={T}
            say={(i) => `${A[i].g.name} ${wonU(A[i].v)}, ${share(A[i].v, T)}`}
            onLink={(i) => setLinkG(A[i].g.id)} onUnlink={() => setLinkG(null)}
            tip={(i) => {
              const { g, v } = A[i], lq = LIQ.find((l) => l[0] === m.gk(g));
              return (<>
                <TipHead chip={lq[1]}>{g.name}</TipHead>
                <TipHero side={share(v, T)}>{manU(v)}원</TipHero>
                <TipRow k="전체 중" viz={<TipM f={v / T} color="var(--series-deposit)" />}>{share(v, T)}</TipRow>
                <TipRow k="종목">{nOf(g)}</TipRow>
                <TipRow k="세제">{g.tax}</TipRow>
                <TipNote><kbd>Enter</kbd> {g.scope ? "이 묶음 보기" : "표의 현금성 줄"}</TipNote>
              </>);
            }} />
          <VBar k="유동성" items={liqItems} T={T}
            say={(i) => `${L[i].nm} ${wonU(L[i].v)}, ${share(L[i].v, T)}`}
            tip={(i) => {
              const x = L[i];
              return (<>
                <TipHead chip="유동성">{x.nm}</TipHead>
                <TipHero side={share(x.v, T)}>{manU(x.v)}원</TipHero>
                {x.gs.map(({ g, v }) => <TipRow key={g.id} k={g.name} viz={<TipM f={v / (x.v || 1)} color="var(--series-deposit)" />}>{manU(v)}</TipRow>)}
                <TipNote>{x.sub}</TipNote>
              </>);
            }} />
        </div>
        <table className="sr-only">
          <caption>계좌 · 유동성 비중</caption>
          <tbody>
            {A.map(({ g, v }) => <tr key={g.id}><th scope="row">{g.name}</th><td>{wonU(v)}</td><td>{share(v, T)}</td></tr>)}
            {L.map((x) => <tr key={x.k}><th scope="row">{x.nm}</th><td>{wonU(x.v)}</td><td>{share(x.v, T)}</td></tr>)}
          </tbody>
        </table>
      </>
    );
  }
  return (
    <section className="po-card po-h118 c6-12" id="mix" aria-labelledby="po-vb-h">
      <div className="po-ch"><h2 id="po-vb-h">계좌 · 유동성 비중</h2><span className="po-sub">평가금 기준</span></div>
      {body}
    </section>
  );
}

/** 3개월 추이 72 × 20(면 없음 E, 03 §3-6): 선 --ink 1.25 · 평단 점선 --faint · 끝 점 손익색 */
function Spark({ pts, avg, up }) {
  const held = (pts || []).filter((p) => p[1] != null);
  if (held.length < 2) return <span className="po-mut" aria-label="추이 없음">—</span>;
  const W = 72, H = 20, n = pts.length;
  const vs = held.map((p) => p[1]).concat(avg ? [avg] : []);
  const lo = Math.min(...vs), hi = Math.max(...vs);
  const x = (i) => (i / (n - 1 || 1)) * (W - 4), y = (v) => 2 + (1 - (v - lo) / (hi - lo || 1)) * (H - 4);
  let d = "", pen = false, last = null;
  pts.forEach((p, i) => { if (p[1] == null) { pen = false; return; } d += `${pen ? "L" : "M"}${x(i).toFixed(1)},${y(p[1]).toFixed(1)}`; pen = true; last = i; });
  const ch = ((held[held.length - 1][1] - held[0][1]) / held[0][1]) * 100;
  return (
    <svg className="po-spark" width={W} height={H} role="img" aria-label={`최근 3개월 ${pct(ch)}`}>
      {avg ? <line className="po-spark-avg" x1="0" x2={W - 4} y1={y(avg)} y2={y(avg)} /> : null}
      <path className="po-spark-l" d={d} />
      <circle className={up ? "po-end-up" : "po-end-dn"} cx={x(last)} cy={y(pts[last][1])} r="2.5" />
    </svg>
  );
}

/** O-03 머리 품질 표식 `◐ 환율 지연`(ui 툴팁 300/150, 버튼 아래) */
function FxMark({ h, n }) {
  const ref = useRef(null);
  const [open, setOpen] = useState(false);
  const hv = useIntent("ui", { open: () => setOpen(true), close: () => setOpen(false) });
  const set = useCallback((el) => { ref.current = el; hv(el); }, [hv]);
  const days = h.fx_worst_days_stale || 1;
  const fxDay = new Date(Date.parse(`${String(h.as_of).slice(0, 10)}T00:00:00Z`) - days * 864e5).toISOString().slice(0, 10);
  return (
    <span className="po-qm" ref={set} tabIndex={0} role="note" aria-label={`환율 지연 ${days}일, 해외 ${n}종목`}>
      <span className="g" aria-hidden="true">◐</span>환율 지연
      {open && (
        <Tip anchor={() => ref.current} place="below" hoverable>
          <TipHead chip={`${md(fxDay)} 환율`}>환율 지연 {days}일</TipHead>
          <TipRow k="해외 종목">{n}</TipRow>
          <TipNote>해외 종목 평가금은 전일 환율로 계산한다.</TipNote>
        </Tip>
      )}
    </span>
  );
}

/* ── 2.1 O-03 보유 종목(가변) ── */
function HoldCard({ scope, setScope, apRows, health, cashRef, cashFlash }) {
  const sc = scope === "all" ? null : scope;
  const pq = usePositions("product", sc);
  const card = useRef(null);
  const [wide, setWide] = useState(false);
  useLayoutEffect(() => {
    const el = card.current;
    if (!el || wide) return undefined;
    const ro = new ResizeObserver(([e]) => e.contentRect.width >= SPARK_MIN && setWide(true));
    ro.observe(el);
    return () => ro.disconnect();
  }, [wide]);
  const sq = useQuery({
    queryKey: ["sparklines", sc || "all"], enabled: wide,
    queryFn: () => api.get(`/positions/sparklines?days=92${sc ? `&scope_code=${sc}` : ""}`),
  });
  const spark = sq.data?.series;
  const [sort, setSort] = useState(["ev", -1]);
  const [open, setOpen] = useState(() => new Set());
  useEffect(() => setOpen(new Set()), [scope]);
  const fxLink = useHvLink("fx"); // footer 환율 지연 칩 → 이 카드 링 + 이유 칩(08 §4 fx)
  const openItem = useOpenItem();

  const rows = useMemo(() => {
    const k = sort[0];
    const val = (p) => (k === "cost" ? p.cost_krw_real : k === "pl" ? p.eval_krw - p.cost_krw_real : k === "r" ? (p.cost_krw_real ? (p.eval_krw - p.cost_krw_real) / p.cost_krw_real : 0) : p.eval_krw);
    return (pq.data?.positions || []).filter((p) => p.asset_type !== "CASH").sort((a, b) => sort[1] * (val(a) - val(b)));
  }, [pq.data, sort]);
  // 표에서 뺀 현금성 — 계좌 × 상품의 CASH 행, 상품 이름별 합(묶음이면 그 묶음 계좌만)
  const cash = useMemo(() => Object.entries((apRows || []).filter((r) => r[2] === "CASH" && (scope === "all" || gOf(r[4])?.scope === scope))
    .reduce((o, r) => { o[r[1]] = (o[r[1]] || 0) + r[5]; return o; }, {})).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]), [apRows, scope]);
  const sortBy = (k) => setSort(([sk, sd]) => [k, sk === k ? -sd : -1]);
  const toggle = (code) => setOpen((s) => { const n = new Set(s); n.has(code) ? n.delete(code) : n.add(code); return n; });
  const nUsd = rows.filter((p) => p.currency_code === "USD").length;
  const fx = health?.fx_stale_positions > 0 && nUsd > 0;

  const cashLine = cash.length > 0 && (
    <p className={`po-cashl${cashFlash ? " flash" : ""}`} ref={cashRef} tabIndex={-1}>
      <span>표에서 뺀 현금성</span>
      {cash.map(([l, v]) => <span key={l}>{l} <b>{manU(v)}</b></span>)}
    </p>
  );
  const th = (k, children) => (
    <th scope="col" className="r" aria-sort={sort[0] === k ? (sort[1] < 0 ? "descending" : "ascending") : "none"}>
      <button type="button" className="po-sortb" onClick={() => sortBy(k)}>{children}
        <svg viewBox="0 0 12 12" aria-hidden="true">{sort[0] === k && <path d={sort[1] < 0 ? "M3 4.5l3 3 3-3" : "M3 7.5l3-3 3 3"} />}</svg>
      </button>
    </th>
  );

  let body, fixedH = false;
  if (pq.isLoading) { body = <Skeleton rows={3} className="po-mt8" />; fixedH = true; }
  else if (pq.isError) { body = <CardError what="보유 종목" q={pq} className="po-mt8 po-errfill" />; fixedH = true; }
  else if (!rows.length) {
    body = (
      <>
        <EmptyState title={`${SCN[scope]} 보유 종목 없음`} body="현금성만 보유" action={scope !== "all" ? { label: "전체 보기", onClick: () => setScope("all") } : undefined} />
        {cashLine}
      </>
    );
  } else {
    const TC = rows.reduce((s, p) => s + p.cost_krw_real, 0), TV = rows.reduce((s, p) => s + p.eval_krw, 0), TPL = TV - TC, rT = TC ? (TPL / TC) * 100 : 0;
    body = (
      <>
        <table className="po-tbl po-hd" aria-description="종목 이름 클릭 · Enter 종목 상세">
          <caption className="sr-only">{SCN[scope]} 보유 종목, 금액 단위 원</caption>
          <thead><tr>
            <th scope="col" className="po-c-nm">종목</th><th scope="col" className="r po-c-avg">평단</th><th scope="col" className="r po-c-qty">수량</th>
            {th("cost", "매입금")}<th scope="col" className="r po-c-px">현재가</th>{th("ev", "평가금")}{th("r", "수익률")}{th("pl", "평가손익")}
            <th scope="col" className="r po-spk">3개월 추이</th>
          </tr></thead>
          <tbody>
            {rows.map((p) => {
              const at = p.asset_type, cur = p.currency_code, pl = p.eval_krw - p.cost_krw_real, rr = p.cost_krw_real ? (pl / p.cost_krw_real) * 100 : 0;
              // 계좌 유형별 펼침(같은 유형 계좌는 합친다)
              const parts = Object.values((p.account_detail || []).reduce((o, s) => {
                const t = s.account_type, x = (o[t] ||= { t, q: 0, ev: 0, cost: 0, avgW: 0 });
                x.q += s.quantity || 0; x.ev += s.eval_krw || 0; x.cost += s.cost_krw_real || 0; x.avgW += (s.unit_purchase_price || 0) * (s.quantity || 0);
                return o;
              }, {}));
              const multi = parts.length > 1, isOpen = multi && open.has(p.product_code), nm = shortName(p.product_name);
              const fundU = at === "FUND" ? <span className="u">/1,000좌</span> : null;
              return (
                <Fragment key={p.product_code}>
                  <tr>
                    <td className="po-c-nm">
                      <div className="po-nmw">
                        <button type="button" className="po-nmb" data-item={p.product_code} aria-haspopup="dialog" title={p.product_name} onClick={(e) => openItem(p.product_code, e.currentTarget)}>{nm}</button>
                        {cur === "USD" && <span className="po-tagx">USD</span>}
                        {at === "FUND" && <span className="po-tagx">펀드</span>}
                        {multi && (
                          <button type="button" className="po-mchip" aria-expanded={isOpen} aria-label={`${nm} ${parts.length}계좌 ${isOpen ? "접기" : "펼치기"}`} onClick={() => toggle(p.product_code)}>
                            {parts.length}계좌<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5l3 3 3-3" /></svg>
                          </button>
                        )}
                      </div>
                      <div className="po-sub2">{qtyN(p.quantity, at)}{unitQ(at)} · 평단 {pxC(p.unit_purchase_price, cur, at)} → {pxC(p.unit_market_price, cur, at)}</div>
                    </td>
                    <td className="r po-c-avg">{pxC(p.unit_purchase_price, cur, at)}{fundU}</td>
                    <td className="r po-c-qty">{qtyN(p.quantity, at)}<span className="u">{unitQ(at)}</span></td>
                    <td className="r">{won(p.cost_krw_real)}</td>
                    <td className="r po-c-px">{pxC(p.unit_market_price, cur, at)}{fundU}</td>
                    <td className="r">{won(p.eval_krw)}</td>
                    <td className={`r ${dirOf(+rr.toFixed(2))}`}>{pct(rr)}</td>
                    <td className={`r ${dirOf(Math.round(pl))}`}>{sWon(Math.round(pl))}</td>
                    <td className="r po-spk">{spark ? <Spark pts={spark[p.product_code]} avg={sq.data?.avg_cost?.[p.product_code] ?? p.unit_purchase_price} up={pl >= 0} /> : null}</td>
                  </tr>
                  {isOpen && parts.map((s) => {
                    const apl = s.ev - s.cost, ar = s.cost ? (apl / s.cost) * 100 : 0;
                    return (
                      <tr key={s.t} className="po-acc">
                        <td className="po-c-nm">{TYPE_LABEL[s.t] || s.t}</td>
                        <td className="r po-c-avg">{pxC(s.q ? s.avgW / s.q : 0, cur, at)}</td>
                        <td className="r po-c-qty">{qtyN(s.q, at)}<span className="u">{unitQ(at)}</span></td>
                        <td className="r">{won(s.cost)}</td><td className="r po-c-px" /><td className="r">{won(s.ev)}</td>
                        <td className={`r ${dirOf(+ar.toFixed(2))}`}>{pct(ar)}</td><td className={`r ${dirOf(Math.round(apl))}`}>{sWon(Math.round(apl))}</td><td className="po-spk" />
                      </tr>
                    );
                  })}
                </Fragment>
              );
            })}
          </tbody>
          <tfoot><tr>
            <td className="po-c-nm">합계 · {rows.length}종목</td><td className="po-c-avg" /><td className="po-c-qty" />
            <td className="r">{won(TC)}</td><td className="po-c-px" /><td className="r">{won(TV)}</td>
            <td className={`r ${dirOf(+rT.toFixed(2))}`}>{pct(rT)}</td><td className={`r ${dirOf(Math.round(TPL))}`}>{sWon(Math.round(TPL))}</td><td className="po-spk" />
          </tr></tfoot>
        </table>
        {cashLine}
      </>
    );
  }
  const n = rows.length;
  return (
    <section className={`po-card po-tblc c1-12${fixedH ? " po-h216" : ""}${fxLink ? " cl-link" : ""}`} id="holdings" aria-labelledby="po-hd-h" ref={card}>
      {fxLink && <span className="cl-cue">전일 환율 기준 평가금</span>}
      <div className="po-ch"><h2 id="po-hd-h">보유 종목</h2><span className="po-sub">{SCN[scope]} · 현금성 제외{pq.data ? ` · ${n}종목` : ""}</span>{fx && <FxMark h={health} n={nUsd} />}</div>
      {body}
    </section>
  );
}

/* ── 3.1 O-04 계좌별 손익(가변) ── */
function AcctCard({ m, q, scope, pick, linkG }) {
  let body, fixedH = false;
  if (q.isLoading) { body = <Skeleton rows={3} className="po-mt8" />; fixedH = true; }
  else if (q.isError) { body = <CardError what="계좌별 손익" q={q} className="po-mt8 po-errfill" />; fixedH = true; }
  else {
    const { T, ap, gv, gc, nOf, gk } = m;
    body = (
      <table className="po-tbl po-ac" aria-description="행 클릭 묶음 선택">
        <caption className="sr-only">계좌 묶음별 평가금과 손익, 금액 단위 원</caption>
        <thead><tr><th scope="col">계좌</th><th scope="col" className="r">평가금</th><th scope="col" className="r">비중</th><th scope="col" className="r">평가손익</th><th scope="col" className="r">수익률</th><th scope="col" className="r">종목</th><th scope="col">유동성 · 세제</th></tr></thead>
        <tbody>
          {GROUPS.map((g) => {
            const v = gv(g), c = gc(g), pl = v - c, flat = Math.abs(pl) < 1, lq = LIQ.find((l) => l[0] === gk(g));
            const by = Object.entries(ap.filter((r) => g.types.includes(r[4])).reduce((o, r) => { const l = g.id === "cash" && r[2] === "CASH" ? r[1] : TYPE_LABEL[r[4]]; o[l] = (o[l] || 0) + r[5]; return o; }, {}))
              .filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]);
            const sub = by.length > 1 ? by.slice(0, 2).map(([t, x]) => `${t} ${manE(x)}`).join(" · ") + (by.length > 2 ? ` 외 ${by.length - 2}` : "") : g.liq;
            const sel = !!g.scope && g.scope === scope;
            return (
              <tr key={g.id} className={`${sel ? "sel" : ""}${linkG === g.id ? " hl" : ""}` || undefined} aria-selected={sel || undefined} onClick={(e) => { if (!e.target.closest("button")) pick(g); }}>
                <td>
                  <div className="po-an" style={{ "--c": `var(--a-${g.id})` }}><i aria-hidden="true" />
                    <span><button type="button" className="po-nmb" onClick={() => pick(g)}><b>{g.name}</b></button><small title={by.length > 2 ? by.map(([t, x]) => `${t} ${manE(x)}`).join(" · ") : undefined}>{sub}</small></span>
                  </div>
                </td>
                <td className="r">{won(v)}</td>
                <td className="r"><span className="po-shr"><span className="t" aria-hidden="true"><i style={{ width: `${Math.min(100, (v / T) * 250).toFixed(1)}%` }} /></span>{share(v, T)}</span></td>
                <td className={`r ${flat ? "po-mut" : dirOf(pl)}`}>{flat ? "0" : sWon(Math.round(pl))}</td>
                <td className={`r ${flat ? "po-mut" : dirOf(pl)}`}>{flat ? "원금형" : pct((pl / c) * 100)}</td>
                <td className="r">{nOf(g)}</td>
                <td><span className="po-lq" style={{ "--c": `var(--l-${gk(g)})`, "--oc": `var(--on-l-${gk(g)})` }}>{lq[1]}</span><small>{g.tax}</small></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    );
  }
  return (
    <section className={`po-card c1-8${fixedH ? " po-h216" : ""}${linkG ? " cl-link" : ""}`} id="acct" aria-labelledby="po-ac-h">
      {linkG && <span className="cl-cue">같은 계좌 묶음</span>}
      <div className="po-ch"><h2 id="po-ac-h">계좌별 손익</h2><span className="po-sub">계좌 6 · 묶음 선택</span></div>
      {body}
    </section>
  );
}

/* ── 3.2 O-05 자산 구성(h300) — 묶음을 고르면 그 묶음 계좌만 ── */
function CompCard({ m, q, scope }) {
  const g0 = GROUPS.find((g) => g.scope && g.scope === scope);
  let body, subTxt = "평가금 기준";
  if (q.isLoading) body = <Skeleton h={236} className="po-mt8" />;
  else if (q.isError) body = <CardError what="자산 구성" q={q} h={236} className="po-mt8" />;
  else {
    const sel = g0 ? m.ap.filter((r) => g0.types.includes(r[4])) : m.ap;
    const tot = sel.reduce((a, r) => a + r[5], 0);
    const by = (f, map) => Object.values(sel.reduce((o, r) => {
      const [nm, c] = map[f(r)] || [f(r), "c3"];
      (o[nm] ||= { key: nm, label: nm, value: 0, color: `var(--${c})` }).value += r[5];
      return o;
    }, {})).filter((x) => x.value > 0).sort((a, b) => b.value - a.value);
    const sub = g0 ? g0.name : "평가금";
    if (g0) subTxt = `${g0.name} · ${manU(tot)}원 기준`;
    const say = (x) => `${x.label} ${share(x.value, tot)}, ${wonU(x.value)}`;
    body = (
      <div className="po-dns">
        <Donut id="dnA" title="자산 종류" items={by((r) => r[2], AT)} total={tot} sub={sub} amt={manE} say={say} />
        <Donut id="dnC" title="통화" items={by((r) => r[3], CUR)} total={tot} sub={sub} amt={manE} say={say} />
      </div>
    );
  }
  return (
    <section className="po-card po-h300 c9-12" id="comp" aria-labelledby="po-cp-h">
      <div className="po-ch"><h2 id="po-cp-h">자산 구성</h2><span className="po-sub">{subTxt}</span></div>
      {body}
    </section>
  );
}

export default function Holdings() {
  const [sp] = useSearchParams();
  const scope = SCOPES.some(([k]) => k === sp.get("scope")) ? sp.get("scope") : "all";
  const setQ = useQueryPatch();
  const setScope = useCallback((k) => setQ({ scope: k === "all" ? null : k }), [setQ]);
  const pq = usePositions("account_product");
  const aq = useAccounts();
  const health = useDataHealth().data;
  const cashRef = useRef(null);
  const [cashFlash, setCashFlash] = useState(false);
  const [linkG, setLinkG] = useState(null);
  useHashScroll(!!pq.data);

  // 계좌 × 상품 행 [0 코드, 1 이름, 2 자산유형, 3 통화, 4 계좌유형, 5 평가금, 6 매입금] — 계좌 유형이 없으면 계좌 이름으로 찾는다
  const m = useMemo(() => {
    if (!pq.data) return null;
    const byName = Object.fromEntries((aq.data || []).map((a) => [a.account_name, a.account_type]));
    const ap = (pq.data.positions || []).map((p) => [p.product_code, p.product_name, p.asset_type, p.currency_code,
      p.account_type || p.account_types?.[0] || byName[p.accounts?.[0]], p.eval_krw, p.cost_krw_real ?? p.cost_krw_nominal ?? p.eval_krw]);
    const gv = (g) => ap.filter((r) => g.types.includes(r[4])).reduce((a, r) => a + r[5], 0);
    const gc = (g) => ap.filter((r) => g.types.includes(r[4])).reduce((a, r) => a + r[6], 0);
    const nOf = (g) => new Set(ap.filter((r) => g.types.includes(r[4]) && r[2] !== "CASH").map((r) => r[0])).size;
    const T = ap.reduce((a, r) => a + r[5], 0), C = ap.reduce((a, r) => a + r[6], 0);
    const A = GROUPS.map((g) => ({ g, v: gv(g) })).filter((x) => x.v > 0);
    // 유동성 = 행 계좌 유형의 서버 `liquidity`(없으면 묶음 기본값). 같은 유형이 여럿이면 첫 계좌 값(reverse 뒤 fromEntries)
    // shortcut: 계좌 유형 단위로 하나만 본다, 같은 유형 계좌끼리 liquidity가 갈리는 데이터가 생기면 계좌 단위로 집계한다
    const lqT = Object.fromEntries((aq.data || []).filter((a) => LIQ_KEY[a.liquidity]).map((a) => [a.account_type, LIQ_KEY[a.liquidity]]).reverse());
    const lk = (r) => lqT[r[4]] || gOf(r[4])?.liqk || "free";
    const L = LIQ.map(([k, nm, sub]) => {
      const gs = GROUPS.map((g) => ({ g, v: ap.filter((r) => g.types.includes(r[4]) && lk(r) === k).reduce((a, r) => a + r[5], 0) })).filter((x) => x.v > 0);
      return { k, nm, sub, gs, v: gs.reduce((a, x) => a + x.v, 0) };
    }).filter((x) => x.v > 0);
    // 묶음 칩 = 묶음 안 평가금이 가장 큰 유동성 단(현금성 · 연금저축처럼 섞이면 툴팁 · 유동성 막대가 나눠 보인다)
    const gk = (g) => { const s = {}; ap.filter((r) => g.types.includes(r[4])).forEach((r) => { s[lk(r)] = (s[lk(r)] || 0) + r[5]; }); return Object.entries(s).sort((a, b) => b[1] - a[1])[0]?.[0] || g.liqk; };
    return {
      ap, gv, gc, nOf, gk, T, C, A, L,
      free: L.find((x) => x.k === "free")?.v || 0,
      nProd: new Set(ap.filter((r) => r[2] !== "CASH").map((r) => r[0])).size,
      nAcct: new Set(ap.map((r) => r[4]).filter(Boolean)).size,
    };
  }, [pq.data, aq.data]);

  // 묶음 선택 — 계좌 조각 · 계좌별 손익 행. 현금성은 묶음이 아니라 전체로 돌리고 표 아래 현금성 줄로(1초 강조)
  const flashT = useRef(0);
  const pick = useCallback((g) => {
    if (!g.scope) {
      setScope("all");
      requestAnimationFrame(() => requestAnimationFrame(() => { cashRef.current?.scrollIntoView({ block: "center" }); cashRef.current?.focus({ preventScroll: true }); }));
      setCashFlash(true);
      clearTimeout(flashT.current);
      flashT.current = setTimeout(() => setCashFlash(false), 1000);
      return;
    }
    setScope(scope === g.scope ? "all" : g.scope);
  }, [scope, setScope]);
  useEffect(() => () => clearTimeout(flashT.current), []);

  return (
    <>
      <HeadControls><HeadPills items={SCOPES} value={scope} onChange={setScope} label="묶음" /></HeadControls>
      <div className="po-grid">
        <Summary m={m} q={pq} />
        <MixCard m={m} q={pq} scope={scope} pick={pick} setLinkG={setLinkG} />
        <HoldCard scope={scope} setScope={setScope} apRows={m?.ap} health={health} cashRef={cashRef} cashFlash={cashFlash} />
        <AcctCard m={m} q={pq} scope={scope} pick={pick} linkG={linkG} />
        <CompCard m={m} q={pq} scope={scope} />
      </div>
    </>
  );
}
