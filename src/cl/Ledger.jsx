/*
 * 입출금 `/flows` — 09-flows.md 규격(시안 docs/redesign/assets/flows.html).
 * 12컬럼 그리드: r1 1.1 종류 필터 · 기간 요약(한 줄 막대 48) / r2 2.1 월별 입출금(h180) / r3 3.1 월별 타임라인(가변).
 * 묶음 · 기간 = 셸 헤더(H-R1 · H-R3, `?scope=` · `?p=`, 기본 올해). 종류 필 `?kind=`, 펼친 달 `?open=`.
 * 입금 · 출금은 손익이 아니다 — 손익색 · ▲▼ 없이 --flow-in · --flow-out + 부호(03 §1-1 #5).
 * 누락 · 재산정은 묶음과 무관한 전체 기준(02 §4.4). hover: 월 칸 틀 A(mark), 연동 → 타임라인 `같은 달 내역`,
 * footer 재산정 칩 → 타임라인 `같은 재산정 날짜`(03 §4-6).
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { useDataHealth } from "../lib/queries.js";
import { HeadControls } from "./Shell.jsx";
import { CardError, PERIODS_PERF, SCOPES, Skeleton, useQueryPatch } from "./parts.jsx";
import { MINUS, won } from "./format.js";
import { Tip, TipHead, TipHero, TipNote, TipRow, useHvLink, useMarkHost } from "./tip.jsx";
import "./ledger.css";

const KINDS = [["dep", "입출금"], ["q", "누락"], ["ev", "재산정"]];
const ALL = KINDS.map(([k]) => k);
const MONTHS = { "1m": 1, "3m": 3, "6m": 6, "1y": 12 };
const PN = Object.fromEntries(PERIODS_PERF), SN = Object.fromEntries(SCOPES);
const NEXT = { "1m": "3m", "3m": "ytd", ytd: "6m", "6m": "1y", "1y": "all" };

/** 기간 시작일(서버 resolve_preset 과 같은 규칙, 기준 = asOf, 포함). 'all' 은 null */
function startOf(preset, asOf) {
  if (!asOf || preset === "all") return null;
  const [y, m, d] = String(asOf).slice(0, 10).split("-").map(Number);
  if (preset === "ytd") return `${y}-01-01`;
  const n = MONTHS[preset];
  if (!n) return null;
  const last = new Date(Date.UTC(y, m - 1 - n + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 - n, Math.min(d, last))).toISOString().slice(0, 10);
}

/* ── 표기(03 §5-4) — 만 단위 부호(손익 아님: 잉크 + 부호), 원 단위 부호 ── */
const sg = (v) => (v > 0 ? "+" : v < 0 ? MINUS : "");
const manU = (v) => { const a = Math.abs(v ?? 0); return a >= 1e8 ? `${(a / 1e8).toFixed(1)}억` : `${(Math.round(a / 1e3) / 10).toLocaleString("ko-KR")}만`; };
const manS = (v) => (Math.round((v ?? 0) / 1e3) === 0 ? "0" : sg(v) + manU(v));
const wonD = (v) => (Math.round(v ?? 0) === 0 ? "0원" : `${sg(Math.round(v))}${won(Math.abs(v))}원`);
const mmdd = (d) => `${d.slice(5, 7)}/${d.slice(8, 10)}`;
const yymd = (d) => `${d.slice(2, 4)}.${d.slice(5, 7)}.${d.slice(8, 10)}`;
const pct2 = (v) => (v == null ? "—" : `${sg(+v.toFixed(2))}${Math.abs(v).toFixed(2)}%`);

const ChevR = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>;
const ChevD = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>;

/** 화면 데이터 한 벌: 기간 · 묶음 적용(종류는 그리기에서). 누락 · 재산정은 전체 기준 */
function buildModel(points, health, preset) {
  const asOf = String(health?.as_of || points.at(-1)?.date || "").slice(0, 10);
  const s = startOf(preset, asOf);
  const inR = (d) => !s || d >= s;
  const fl = points.filter((p) => inR(p.date) && Math.abs(p.flow_krw) >= 1000).map((p) => [p.date, p.flow_krw]);
  const first = s || points[0]?.date || asOf;
  const cross = !!first && first.slice(0, 4) !== asOf.slice(0, 4);
  const yms = [];
  if (first && asOf) {
    for (let y = +first.slice(0, 4), m = +first.slice(5, 7); `${y}-${String(m).padStart(2, "0")}` <= asOf.slice(0, 7); m === 12 ? (y++, (m = 1)) : m++) yms.push(`${y}-${String(m).padStart(2, "0")}`);
  }
  const M = Object.fromEntries(yms.map((ym) => [ym, { ym, flows: [], q: [], ev: [] }]));
  fl.forEach(([d, v]) => M[d.slice(0, 7)]?.flows.push([d, v]));
  (health?.recent_gaps || []).filter((g) => inR(g.date)).forEach((g) => M[String(g.date).slice(0, 7)]?.q.push([String(g.date).slice(0, 10), g.stale_pairs]));
  (health?.price_events || []).filter((e) => inR(e.date)).forEach((e) => M[String(e.date).slice(0, 7)]?.ev.push([String(e.date).slice(0, 10), e.magnitude_pct]));
  for (const m of Object.values(M)) {
    m.in = m.flows.filter((x) => x[1] > 0).reduce((a, x) => a + x[1], 0);
    m.out = m.flows.filter((x) => x[1] < 0).reduce((a, x) => a + x[1], 0);
    m.nIn = m.flows.filter((x) => x[1] > 0).length;
    m.nOut = m.flows.length - m.nIn;
    m.net = m.in + m.out;
  }
  const ins = fl.filter((x) => x[1] > 0), outs = fl.filter((x) => x[1] < 0);
  return {
    asOf, cross, fl, months: yms.map((ym) => M[ym]),
    tot: { nIn: ins.length, nOut: outs.length, in: ins.reduce((a, x) => a + x[1], 0), out: outs.reduce((a, x) => a + x[1], 0) },
  };
}

/** 헤더 오른쪽 — 묶음(H-R1) → 기간(H-R3) */
function HeadPills({ items, value, onChange, label }) {
  return (
    <div className="sh-pills" role="group" aria-label={label}>
      {items.map(([k, l]) => <button key={k} type="button" aria-pressed={k === value} onClick={() => onChange(k)}>{l}</button>)}
    </div>
  );
}

/* ── r1 · 1.1 종류 필터 · 기간 요약(한 줄 막대 48, 머리 없음) ── */
function KindBar({ D, kinds, onFlip, period, scope, state }) {
  const dep = kinds.includes("dep"), t = D?.tot;
  const aria = t ? `종류 필터와 기간 요약, ${period} ${SN[scope]}, 입금 ${t.nIn}일 ${wonD(t.in)}, 출금 ${t.nOut}일 ${wonD(t.out)}, 순 ${wonD(t.in + t.out)}` : "종류 필터와 기간 요약";
  let sum;
  if (state === "loading") sum = <span className="lk-sum" style={{ flex: 1 }}><Skeleton rows={1} /></span>;
  else if (state === "error") sum = <div className="lk-sum"><span>입금 <b>—</b></span><span className="lk-sep">·</span><span>출금 <b>—</b></span></div>;
  else sum = (
    <div className="lk-sum cl-num">
      {dep ? (
        <>
          <span>입금 <b>{t.nIn}</b>일 · <b>{manS(t.in)}</b></span><span className="lk-sep">·</span>
          <span>출금 <b>{t.nOut}</b>일 · <b>{manS(t.out)}</b></span><span className="lk-sep">·</span>
          <span>순 <b>{manS(t.in + t.out)}</b></span>
        </>
      ) : <span>입출금 숨김</span>}
    </div>
  );
  return (
    <section className="lk-card lk-bar1 c1-12" aria-label={aria}>
      <div className="lk-seg fl-kind" role="group" aria-label="종류">
        {KINDS.map(([k, l]) => (
          <button key={k} type="button" aria-pressed={kinds.includes(k)} onClick={() => onFlip(k)}>
            {k === "dep" ? <i aria-hidden="true" /> : <span className="lk-g" aria-hidden="true">◐</span>}{l}
          </button>
        ))}
      </div>
      {sum}
      <div className="lk-right">
        {scope !== "all" && <span className="lk-tag">누락 · 재산정 전체 기준</span>}
        <Link className="lk-lnk" to="/data">수기 입력<ChevR /></Link>
      </div>
    </section>
  );
}

/* ── r2 · 2.1 월별 입출금(틀 A 데이터 마크 · 클릭 → 그 달 펼침) ── */
function MonthBars({ D, kinds, period, scope, onOpen, onLink }) {
  const mo = D.months, n = mo.length;
  const box = useRef(null);
  const [W, setW] = useState(0);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    setW(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  const [cur, setCur] = useState(-1); // 키보드 달
  const [hot, setHot] = useState(-1); // 포인터 진입 피드백(칸 면)
  const [live, setLive] = useState("");
  const linkRef = useRef(onLink);
  linkRef.current = onLink;
  const mk = useMarkHost("data-i", { link: (i) => linkRef.current(i), unlink: () => linkRef.current(-1) });
  const setHost = useCallback((el) => { box.current = el; mk.ref(el); }, [mk.ref]); // eslint-disable-line react-hooks/exhaustive-deps
  const ymL = (ym) => (D.cross ? `${ym.slice(2, 4)}년 ${+ym.slice(5)}월` : `${+ym.slice(5)}월`);
  const say = (i) => { const m = mo[i]; return `${ymL(m.ym)}, 입금 ${wonD(m.in)}, 출금 ${wonD(m.out)}, 순 ${wonD(m.net)}`; };
  const go = (i) => { setCur(i); if (i >= 0) setLive(say(i)); linkRef.current(i); };
  const onKeyDown = (e) => {
    if (!n) return;
    if (e.key === "ArrowRight") go(cur < 0 ? 0 : Math.min(n - 1, cur + 1));
    else if (e.key === "ArrowLeft") go(cur < 0 ? 0 : Math.max(0, cur - 1));
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(n - 1);
    else if (e.key === "Enter" && cur >= 0) onOpen(mo[cur].ym);
    else if (e.key === "Escape" && cur >= 0) go(-1);
    else return;
    e.preventDefault();
  };
  const dep = kinds.includes("dep");
  const H = 116, T = 4, LB = 16, QR = 12, plotH = H - T - LB - QR;
  const maxIn = Math.max(1, ...mo.map((m) => m.in)), maxOut = Math.max(0, ...mo.map((m) => -m.out));
  const z = T + plotH * (maxIn / (maxIn + maxOut || 1)), sc = plotH / (maxIn + maxOut || 1);
  const slot = n ? W / n : 0, bw = Math.max(4, Math.min(40, slot * 0.56)), qRow = T + plotH + 2, lRow = H - 3;
  const act = cur >= 0 ? cur : mk.linked; // 흐림 기준: 키보드는 즉시, 포인터는 연동 시점(250ms 뒤)
  const ti = cur >= 0 ? cur : mk.hov ? mk.hov.i : -1;
  const curYm = D.asOf.slice(0, 7);
  const label = (m, i) => (n > 13 && i % 2 && i !== n - 1 ? "" : D.cross ? (m.ym.endsWith("-01") || i === 0 ? `${m.ym.slice(2, 4)}.${+m.ym.slice(5)}` : `${+m.ym.slice(5)}`) : `${+m.ym.slice(5)}월`);
  const tip = (i) => {
    const m = mo[i], tot = m.in - m.out || 1, qn = m.q.length, en = m.ev.length;
    return (
      <>
        <TipHead chip={period}>{ymL(m.ym)}</TipHead>
        <TipHero side="순 금액">{manS(m.net)}원</TipHero>
        <TipRow k={`입금 ${m.nIn}일`} viz={<span className="t-m" aria-hidden="true"><i style={{ width: `${(m.in / tot) * 100}%`, background: "var(--flow-in)" }} /></span>}>{manS(m.in)}</TipRow>
        <TipRow k={`출금 ${m.nOut}일`} viz={<span className="t-m" aria-hidden="true"><i style={{ width: `${(-m.out / tot) * 100}%`, background: "var(--flow-out)" }} /></span>}>{manS(m.out)}</TipRow>
        {qn + en > 0 && <TipRow k="주의 표식">누락 {qn} · 재산정 {en}</TipRow>}
        <TipNote>클릭 · <kbd>Enter</kbd> 그 달 펼침</TipNote>
      </>
    );
  };
  const first = mo[0]?.ym, last = mo.at(-1)?.ym;
  const sub = first ? `${period} · ${D.cross || first.slice(0, 4) !== last.slice(0, 4) ? `${first.slice(2, 4)}.${first.slice(5)}–${last.slice(2, 4)}.${last.slice(5)}` : `${+first.slice(5)}–${+last.slice(5)}월`} · ${SN[scope]}` : period;
  return (
    <>
      <div className="lk-ch">
        <h2 id="fl-mb-h">월별 입출금</h2><span className="lk-sub">{sub}</span>
        <span className="fl-lg" aria-hidden="true">
          <span><i style={{ background: "var(--flow-in)" }} />입금</span>
          <span><i style={{ background: "var(--flow-out)" }} />출금</span>
          <span><svg width="10" height="10"><circle cx="5" cy="5" r="3.5" fill="var(--flow-net)" stroke="var(--flow-net-ring)" strokeWidth="1.5" /></svg>순 금액</span>
          <span><span className="lk-g">◐</span>누락 · 재산정</span>
        </span>
      </div>
      <div className="fl-mb" ref={setHost} role="img" tabIndex={0}
        aria-label={`월별 입출금 ${period} ${SN[scope]}, ${n}개월, ←/→ 달 이동, Enter 그 달 펼침`}
        onKeyDown={onKeyDown}
        onFocus={(e) => { if (n && e.target === e.currentTarget && cur < 0 && e.currentTarget.matches(":focus-visible")) go(0); }}
        onBlur={() => go(-1)}
        onPointerMove={(e) => { if (e.pointerType !== "mouse") return; const c = e.target.closest?.("[data-i]"); setHot(c ? +c.getAttribute("data-i") : -1); }}
        onPointerLeave={() => setHot(-1)}
        onClick={(e) => { const c = e.target.closest?.("[data-i]"); if (c) onOpen(mo[+c.getAttribute("data-i")].ym); }}>
        {W > 0 && (
          <svg width={W} height={H} aria-hidden="true">
            <line x1="0" x2={W} y1={z} y2={z} stroke="var(--hair-strong)" />
            {mo.map((m, i) => {
              const cx = slot * (i + 0.5), x = cx - bw / 2;
              const hIn = dep ? Math.max(m.in > 0 ? 2 : 0, m.in * sc) : 0, hOut = dep ? Math.max(m.out < 0 ? 2 : 0, -m.out * sc) : 0;
              const qs = (kinds.includes("q") ? m.q.length : 0) + (kinds.includes("ev") ? m.ev.length : 0);
              const cls = `fl-col${m.ym === curYm ? " cur" : ""}${act >= 0 && act !== i ? " dim" : ""}${act === i || hot === i || ti === i ? " on" : ""}`;
              return (
                <g key={m.ym} className={cls} data-i={i}>
                  <rect className="fl-hit" x={slot * i + 1} y="0" width={Math.max(0, slot - 2)} height={H} rx="6" />
                  {hIn > 0 && <rect className="fl-bar" x={x} y={z - hIn} width={bw} height={hIn} rx="2" fill="var(--flow-in)" />}
                  {hOut > 0 && <rect className="fl-bar" x={x} y={z} width={bw} height={hOut} rx="2" fill="var(--flow-out)" />}
                  {dep && m.flows.length > 0 && <circle className="fl-bar" cx={cx} cy={z - m.net * sc} r="3.5" fill="var(--flow-net)" stroke="var(--flow-net-ring)" strokeWidth="2" />}
                  {qs > 0 && <text className="fl-mq" x={cx} y={qRow + 9} textAnchor="middle">◐{qs > 1 ? qs : ""}</text>}
                  <text className="fl-ml" x={cx} y={lRow} textAnchor="middle">{label(m, i)}</text>
                </g>
              );
            })}
          </svg>
        )}
      </div>
      <div className="sr-only" aria-live="polite">{live}</div>
      <table className="sr-only">
        <caption>월별 입출금(원)</caption>
        <thead><tr><th scope="col">달</th><th scope="col">입금</th><th scope="col">출금</th><th scope="col">순</th><th scope="col">누락</th><th scope="col">재산정</th></tr></thead>
        <tbody>{mo.map((m) => <tr key={m.ym}><th scope="row">{ymL(m.ym)}</th><td>{wonD(m.in)}</td><td>{wonD(m.out)}</td><td>{wonD(m.net)}</td><td>{m.q.length}</td><td>{m.ev.length}</td></tr>)}</tbody>
      </table>
      {ti >= 0 && ti < n && <Tip anchor={() => box.current?.querySelector(`[data-i="${ti}"] rect.fl-hit`)} place="beside" frame="A">{tip(ti)}</Tip>}
    </>
  );
}

/* ── r3 · 3.1 월별 타임라인: 달마다 한 줄(누르면 펼침), 누락 · 재산정 행은 늘 보인다 ── */
function Timeline({ D, kinds, scope, open, onToggle, hlYm, hlKind, empty }) {
  const dep = kinds.includes("dep");
  const fd = D.cross ? yymd : mmdd;
  const ymL = (ym) => (D.cross ? `${ym.slice(2, 4)}년 ${+ym.slice(5)}월` : `${+ym.slice(5)}월`);
  const blocks = D.months.slice().reverse().map((m) => {
    const items = [
      ...(kinds.includes("q") ? m.q.map(([d, n]) => ({ d, k: "q", n })) : []),
      ...(kinds.includes("ev") ? m.ev.map(([d, mg]) => ({ d, k: "ev", mg })) : []),
    ].sort((a, b) => (a.d < b.d ? 1 : -1));
    const hasF = dep && m.flows.length > 0;
    if (!hasF && !items.length) return null;
    const isOpen = hasF && open.includes(m.ym);
    return (
      <div className="fl-tm" key={m.ym} data-ym={m.ym}>
        {hasF ? (
          <button type="button" className={`fl-tmh${hlYm === m.ym ? " hl" : ""}`} aria-expanded={isOpen} onClick={() => onToggle(m.ym)}>
            <ChevD /><span className="fl-ym">{ymL(m.ym)}</span>
            <span className="fl-ds">
              <span>입금 <span className="n">{m.nIn}</span>일 · 출금 <span className="n">{m.nOut}</span>일</span>
              <span className="fl-mut">입금 <span className="n">{manS(m.in)}</span> · 출금 <span className="n">{manS(m.out)}</span></span>
            </span>
            <span className="fl-net">순 {manS(m.net)}</span>
          </button>
        ) : (
          <div className="fl-tmh"><span /><span className="fl-ym">{ymL(m.ym)}</span><span className="fl-ds"><span className="fl-mut">입출금 {dep ? "없음" : "숨김"}</span></span><span /></div>
        )}
        {isOpen && m.flows.slice().reverse().map(([d, v]) => (
          <div className="fl-row" key={d}>
            <span className="fl-dt">{fd(d)}</span>
            <span className="fl-ty"><i style={{ background: `var(--flow-${v > 0 ? "in" : "out"})` }} />{v > 0 ? "입금" : "출금"}</span>
            <span className="fl-rd">{scope === "all" ? "" : "계좌 사이 이체 포함"}</span>
            <span className="fl-am">{wonD(v)}</span>
          </div>
        ))}
        {items.map((e) => (
          <div className={`fl-row${hlKind === e.k ? " hl" : ""}`} key={`${e.k}-${e.d}`}>
            <span className="fl-dt">{fd(e.d)}</span>
            <span className="fl-ty"><span className="lk-g" aria-label={e.k === "q" ? "누락" : "재산정"}>◐</span>{e.k === "q" ? "누락" : "재산정"}</span>
            <span className="fl-rd">{e.k === "q" ? `${e.n}건 직전 값으로 채움` : `일간 ${pct2(e.mg)} · 성과에 포함`}{scope !== "all" && <span className="lk-tag">전체 기준</span>}</span>
            <Link className="fl-lk" to="/data/lineage">흐름 ›</Link>
          </div>
        ))}
      </div>
    );
  }).filter(Boolean);
  if (!blocks.length) return { n: 0, body: empty };
  return {
    n: blocks.length,
    body: (
      <>
        <div className="fl-tl">{blocks}</div>
        {scope !== "all" && <p className="lk-note">전체 기준: 누락 · 재산정은 계좌와 무관해 묶음으로 거르지 않는다. 입출금만 고른 묶음 기준이다.</p>}
      </>
    ),
  };
}

/** 포트폴리오 › 입출금 `/flows` */
export function FlowsPage() {
  const [sp] = useSearchParams();
  const setQ = useQueryPatch();
  const preset = PERIODS_PERF.some(([k]) => k === sp.get("p")) ? sp.get("p") : "ytd";
  const scope = SCOPES.some(([k]) => k === sp.get("scope")) ? sp.get("scope") : "all";
  const kinds = useMemo(() => { const k = (sp.get("kind") || "").split(",").filter((x) => ALL.includes(x)); return k.length ? ALL.filter((x) => k.includes(x)) : ALL; }, [sp]);
  const open = useMemo(() => (sp.get("open") || "").split(",").filter((x) => /^\d{4}-\d{2}$/.test(x)), [sp]);
  const period = PN[preset];
  const sq = scope === "all" ? "" : `&scope_code=${scope}`;
  const flow = useQuery({ queryKey: ["series-flow", preset, scope], queryFn: () => api.get(`/performance/series?metric=flow&preset=${preset}${sq}`), placeholderData: (p) => p });
  const health = useDataHealth();
  const D = useMemo(() => (flow.data && health.data !== undefined ? buildModel(flow.data.points || [], health.data, preset) : flow.data && health.isError ? buildModel(flow.data.points || [], null, preset) : null), [flow.data, health.data, health.isError, preset]);

  const flip = (k) => {
    const nk = kinds.includes(k) ? (kinds.length > 1 ? kinds.filter((x) => x !== k) : kinds) : ALL.filter((x) => x === k || kinds.includes(x));
    setQ({ kind: nk.length === ALL.length ? null : nk.join(",") });
  };
  const setOpen = useCallback((list) => setQ({ open: list.length ? list.join(",") : null }), [setQ]);
  const toggle = (ym) => setOpen(open.includes(ym) ? open.filter((x) => x !== ym) : [...open, ym]);
  const openMonth = (ym) => {
    if (!open.includes(ym)) setOpen([...open, ym]);
    requestAnimationFrame(() => document.querySelector(`.fl-tm[data-ym="${ym}"]`)?.scrollIntoView({ block: "nearest" }));
  };
  // 연동(03 §4-6): 월 칸 → 타임라인 `같은 달 내역`(250ms 뒤 · 키보드 즉시), footer 재산정 칩 → `같은 재산정 날짜`
  const [hlYm, setHlYm] = useState(null);
  const onLink = useCallback((i) => setHlYm(i >= 0 && D ? D.months[i]?.ym ?? null : null), [D]);
  const evLink = useHvLink("events");
  const gapLink = useHvLink("gap"); // 셸 CHIP_LINK 에 gap 이 생기면 바로 받는다(지금은 보내지 않음)
  useEffect(() => { setHlYm(null); }, [preset, scope]);
  const cue = hlYm ? "같은 달 내역" : evLink ? "같은 재산정 날짜" : gapLink ? "같은 누락 날짜" : null;
  const hlKind = evLink ? "ev" : gapLink ? "q" : null;

  const state = flow.isLoading || (health.isLoading && !health.isError) ? "loading" : flow.isError ? "error" : null;
  const wider = NEXT[preset];
  const kOnly = kinds.length < ALL.length;
  const empty = (
    <div className="lk-empty" role="status">
      <b>{kOnly ? "고른 종류 기록 없음" : "기간 내 입출금 없음"}</b>
      <span>{period} · {SN[scope]}</span>
      {kOnly ? <button type="button" className="cl-btn-ghost" onClick={() => setQ({ kind: null })}>종류 모두 보기</button>
        : wider ? <button type="button" className="cl-btn-ghost" onClick={() => setQ({ p: wider === "ytd" ? null : wider })}>기간 넓히기</button>
          : scope !== "all" ? <button type="button" className="cl-btn-ghost" onClick={() => setQ({ scope: null })}>전체 묶음 보기</button> : null}
    </div>
  );
  const tl = D && !state ? Timeline({ D, kinds, scope, open, onToggle: toggle, hlYm, hlKind, empty }) : null;

  return (
    <>
      <HeadControls>
        <HeadPills items={SCOPES} value={scope} onChange={(k) => setQ({ scope: k === "all" ? null : k })} label="묶음" />
        <HeadPills items={PERIODS_PERF} value={preset} onChange={(k) => setQ({ p: k === "ytd" ? null : k })} label="기간" />
      </HeadControls>
      <div className="lk-grid" aria-busy={flow.isFetching}>
        <KindBar D={D} kinds={kinds} onFlip={flip} period={period} scope={scope} state={state} />

        <section className="lk-card fl-h180 c1-12" aria-labelledby="fl-mb-h">
          {state ? (
            <>
              <div className="lk-ch"><h2 id="fl-mb-h">월별 입출금</h2><span className="lk-sub">{period} · {SN[scope]}</span></div>
              {state === "loading" ? <Skeleton h={116} className="lk-mt8" /> : <CardError what="입출금" q={flow} h={116} className="lk-mt8" />}
            </>
          ) : <MonthBars D={D} kinds={kinds} period={period} scope={scope} onOpen={openMonth} onLink={onLink} />}
        </section>

        <section className={`lk-card c1-12${state ? " lk-h216" : ""}${cue && !state ? " cl-link" : ""}`} aria-labelledby="fl-tl-h">
          {cue && !state && <span className="cl-cue">{cue}</span>}
          <div className="lk-ch"><h2 id="fl-tl-h">월별 타임라인</h2><span className="lk-sub">{tl ? `${period} · ${tl.n}개월 · 최근 순` : period}</span></div>
          {state === "loading" ? <Skeleton rows={3} className="lk-mt8" />
            : state === "error" ? <CardError what="입출금" q={flow} className="lk-mt8" />
              : tl.body}
        </section>
      </div>
    </>
  );
}

export default FlowsPage;
