/*
 * 배당 `/dividend` — 11-dividend.md 규격 + 2026-12-17 결정(proposals/dividend-trend 권장 A · dividend-history 권장 B + C 표로 보기).
 * 12컬럼 그리드: r1 D-02 지표 4칸(118) / r2 D-03 배당 추이 c1–8(300, DivTrend.jsx) · D-04 지급 예정 c9–12(300) / r3 D-05 종목별 배당(가변) / r4 D-06 지급 내역(300, DivHistory.jsx).
 * 제목 · 기준일은 셸 헤더, 묶음(H-R1) · 세전/세후(H-R2)는 헤더 H-R 슬롯. URL ?scope= · ?tax=post · ?mx=ytd. 상태는 카드 단위(11 §4).
 * 연동(03 §4-6): 추이 달 ↔ 지급 내역 같은 달(250ms 뒤, 양방향). 지급 예정 행 = 틀 A 상자, 종목별 표는 툴팁 없음(표 자체가 정밀값).
 */
import { useCallback, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useDividends } from "../lib/queries.js";
import { useSources } from "../lib/sources.jsx";
import { HeadControls } from "./Shell.jsx";
import { CardError, EmptyState, InfoTip, SCOPES as ALL_SCOPES, Skeleton, useOpenItem, useQueryPatch } from "./parts.jsx";
import { Tip, TipHead, TipHero, TipNote, TipRow, useMarkHost } from "./tip.jsx";
import DivTrend from "./DivTrend.jsx";
import DivHistory, { useMatrix } from "./DivHistory.jsx";
import { SCOPE_NAME, UPC, dpsF, freq, man1u, manK, mmdd, won, wonU } from "./divFmt.js";
import "./div.css";

/** 배당 묶음 — 가상자산은 배당이 없어 뺀다. 퇴직연금은 그 묶음에 배당이 있을 때만(eligible) */
const SCOPES = ALL_SCOPES.filter(([k]) => k !== "CRYPTO");
const TAX_ITEMS = [["pre", "세전"], ["post", "세후"]];
const NO_SOURCE = "증권사 배당 내역 적재가 켜지면 다음 날부터 나타난다.";
const NOTE = {
  all: "ISA · 위탁 · 연금저축 합계다. 퇴직연금은 재투자형 펀드라 뺀다.",
  ISA: "ISA 는 지급 때 원천징수가 없어 세전과 세후가 같다.",
  BROKERAGE: "국내는 실수령, 미국은 원천징수 15%를 뺀 추정이다.",
  PENSION_SAVINGS: "과세이연 계좌라 세전과 세후가 같다.",
  RETIREMENT: "IRP·DC 분배금은 과세이연이라 세전과 세후가 같다.",
};
const rate = (v) => (v == null ? "—" : `${v.toFixed(2)}%`);
const dayGap = (a, b) => Math.max(0, Math.round((Date.parse(`${String(a).slice(0, 10)}T00:00:00Z`) - Date.parse(`${String(b).slice(0, 10)}T00:00:00Z`)) / 864e5));

/** 헤더 세그먼트(알약 그룹) — 성과 HeadPills 와 같은 셸 클래스 */
function HeadPills({ items, value, onChange, label }) {
  return (
    <div className="sh-pills" role="group" aria-label={label}>
      {items.map(([k, l]) => <button key={k} type="button" aria-pressed={k === value} onClick={() => onChange(k)}>{l}</button>)}
    </div>
  );
}

/* ── r1 D-02 지표 칸(118: 머리 24 · 8 · 값 36 · 꼬리 18) ── */
function Kpi({ col, label, chip, term, extra, value, tail, aria, stale }) {
  return (
    <section className={`dv-card dv-kpi ${col}`} role="group" aria-label={aria}>
      <div className="dv-ch"><span className="dv-kl">{label}</span>{chip && <span className="dv-tagc">{chip}</span>}<InfoTip term={term} extra={extra} />
        {stale ? <span className="dv-qm"><span aria-hidden="true">◐</span> 지연 {stale}일</span> : null}</div>
      <div className="dv-kv cl-num">{value}</div>
      <div className="dv-kt cl-num">{tail}</div>
    </section>
  );
}
const Fig = ({ n, u }) => (n == null ? <span className="dv-na">—</span> : <><b>{n}</b><span className="dv-u">{u}</span></>);
function Kpis({ d, scope, tax, stale }) {
  const c = d.cards || {}, w = c.withheld_ttm_krw || 0;
  const tail1 = scope === "ISA" && c.isa_tax_reference_krw ? `ISA 원장 세액 ${manK(c.isa_tax_reference_krw)} · 만기 정산 참고`
    : (scope === "all" || scope === "BROKERAGE") && w > 0 ? (tax === "post" ? `위탁 원천징수 ${manK(w)} 뺌` : `위탁 원천징수 ${manK(w)} 별도`) : "세전과 세후 같음";
  const tail2 = `지금 보유 기준${c.has_us_estimate ? ` · 추정 ${c.estimated_share_pct}% 포함` : ""}`;
  const pv = (v) => (v == null ? null : v.toFixed(2));
  return (
    <>
      <Kpi col="c1-3" label="받은 배당" chip="12개월" term="received" extra={NOTE[scope]} stale={stale} value={<Fig n={c.received_ttm_krw == null ? null : won(c.received_ttm_krw)} u="원" />} tail={tail1}
        aria={`받은 배당 12개월 ${wonU(c.received_ttm_krw)}, ${tail1}. ${NOTE[scope] || ""}`} />
      <Kpi col="c4-6" label="예상 연배당" term="expected" value={<Fig n={c.expected_annual_krw == null ? null : won(c.expected_annual_krw)} u="원" />} tail={tail2}
        aria={`예상 연배당 ${wonU(c.expected_annual_krw)}, ${tail2}`} />
      <Kpi col="c7-9" label="시가배당률" term="yield" value={<Fig n={pv(c.yield_on_market_pct)} u="%" />} tail={`묶음 평가금 대비 ${rate(c.yield_on_scope_value_pct)}`}
        aria={`시가배당률 ${rate(c.yield_on_market_pct)}, 묶음 평가금 대비 ${rate(c.yield_on_scope_value_pct)}`} />
      <Kpi col="c10-12" label="매입가 대비" term="yoc" value={<Fig n={pv(c.yield_on_cost_pct)} u="%" />} tail="매입 원가 기준"
        aria={`매입가 대비 배당률 ${rate(c.yield_on_cost_pct)}, 매입 원가 기준`} />
    </>
  );
}

/* ── r2 D-04 지급 예정(고정 7행 × 28 + 8 + 꼬리 20) ── */
function Upcoming({ d, taxL }) {
  const list = (d.upcoming || []).slice(0, 7);
  const more = d.upcoming_total_count || list.length;
  const open = useOpenItem();
  const [kf, setKf] = useState(-1);
  const mk = useMarkHost("data-up");
  const ti = mk.hov ? mk.hov.i : kf;
  const u = list[ti];
  return (
    <section className="dv-card dv-h300 c9-12" aria-labelledby="dv-up-h">
      <div className="dv-ch"><h2 id="dv-up-h">지급 예정</h2><span className="dv-sub">{taxL}</span></div>
      {list.length === 0 ? <EmptyState h={224} title="지급 예정 없음" body="앞으로 12개월 안 공시·추정 지급이 없다." /> : (
        <>
          <ul className="dv-upc" ref={mk.ref}>
            {Array.from({ length: 7 }, (_, i) => {
              const x = list[i];
              if (!x) return <li key={`b${i}`} className="dv-blank" aria-hidden="true" />;
              return (
                <li key={`${x.pay_date}-${x.product_code}-${i}`} data-up={i} className={ti === i ? "hv-me" : ""} tabIndex={0} role="button" aria-haspopup="dialog"
                  aria-label={`${mmdd(x.pay_date)} ${x.product_name}${UPC[x.status] ? ` ${UPC[x.status]}` : ""} ${x.amount_krw == null ? "금액 미정" : wonU(x.amount_krw)}`}
                  onClick={(e) => open(x.product_code, e.currentTarget)}
                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(x.product_code, e.currentTarget); } else if (e.key === "Escape") setKf(-1); }}
                  onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) setKf(i); }} onBlur={() => setKf(-1)}>
                  <span className="dv-dt cl-num">{mmdd(x.pay_date)}</span>
                  <span className="dv-unm"><span>{x.product_name}</span>{UPC[x.status] && <span className="dv-tag">{UPC[x.status]}</span>}</span>
                  <span className="dv-am cl-num">{x.amount_krw == null ? "—" : manK(x.amount_krw)}</span>
                </li>
              );
            })}
          </ul>
          <div className="dv-upft cl-num">앞으로 12개월 {more}건 중 가까운 {list.length}건</div>
        </>
      )}
      {u && (
        <Tip anchor={() => mk.host.current?.querySelector(`[data-up="${ti}"]`)} place="beside" frame="A">
          <TipHead chip={UPC[u.status] || "확정"}>{u.product_name}</TipHead>
          <TipHero side={taxL}>{u.amount_krw == null ? "금액 미정" : man1u(u.amount_krw)}</TipHero>
          <TipRow k="지급일">{mmdd(u.pay_date)}</TipRow>
          <TipRow k="계좌">{(u.scopes || []).map((s) => SCOPE_NAME[s] || s).join(" · ") || "—"}</TipRow>
          <TipNote>{u.status === "projected" ? "작년 같은 달 주당 배당 × 지금 보유 수량이다." : "공시된 주당 배당 × 지금 보유 수량이다."} Enter 종목 상세</TipNote>
        </Tip>
      )}
    </section>
  );
}

/* ── r3 D-05 종목별 배당(가변: 상위 8 + 그 외 펼침 + 합계) ── */
function Products({ d, taxL }) {
  const rows = d.products || [], funds = d.funds_excluded || [];
  const [key, setKey] = useState("expected_annual_krw");
  const [all, setAll] = useState(false);
  const go = useOpenItem();
  const sorted = useMemo(() => rows.slice().sort((a, b) => (b[key] ?? -1) - (a[key] ?? -1)), [rows, key]);
  const top = all ? sorted : sorted.slice(0, 8), rest = sorted.slice(8);
  const sum = sorted.reduce((t, r) => t + (r.expected_annual_krw || 0), 0);
  const restSum = rest.reduce((t, r) => t + (r.expected_annual_krw || 0), 0);
  const ev = sorted.reduce((t, r) => t + (r.ev_krw || 0), 0), cost = sorted.reduce((t, r) => t + (r.cost_krw || 0), 0);
  const max = Math.max(1, ...sorted.map((r) => r.expected_annual_krw || 0));
  const bar = key === "expected_annual_krw"; // 배당률로 정렬하면 데이터 막대를 숨긴다(03 §3-3)
  const sortBtn = (k, l) => (
    <th scope="col" className="dv-n" aria-sort={key === k ? "descending" : "none"}>
      <button type="button" className="dv-sbtn" onClick={() => setKey(k)}>{l}{key === k && <span aria-hidden="true"> ↓</span>}</button>
    </th>
  );
  return (
    <section className="dv-card c1-12" aria-labelledby="dv-pr-h">
      <div className="dv-ch"><h2 id="dv-pr-h">종목별 배당</h2><span className="dv-sub">지금 보유 기준 · {taxL}{funds.length ? ` · 재투자형 펀드 ${funds.length} 제외` : ""}</span></div>
      {sorted.length === 0 ? <EmptyState title="배당 종목 없음" body="분배형 종목을 사면 다음 지급 뒤 나타난다." /> : (
        <table className="dv-tb">
          <caption className="sr-only">종목별 배당 — 지금 보유 기준</caption>
          <colgroup><col /><col style={{ width: 56 }} /><col style={{ width: 104 }} /><col style={{ width: 84 }} /><col style={{ width: 220 }} /><col style={{ width: 96 }} /><col style={{ width: 96 }} /><col style={{ width: 84 }} /></colgroup>
          <thead><tr>
            <th scope="col">종목</th><th scope="col">주기</th><th scope="col" className="dv-n">주당 · 12개월</th><th scope="col" className="dv-n">보유</th>
            {sortBtn("expected_annual_krw", "예상 연배당")}{sortBtn("yield_on_market_pct", "시가배당률")}{sortBtn("yield_on_cost_pct", "매입가 대비")}
            <th scope="col" className="dv-n">최근 지급</th>
          </tr></thead>
          <tbody>
            {top.map((r) => (
              <tr key={r.product_code} tabIndex={0} aria-haspopup="dialog" onClick={(e) => go(r.product_code, e.currentTarget)}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); go(r.product_code, e.currentTarget); } }}>
                <td className="dv-pnm"><span className="dv-pnm-t">{r.product_name}</span>{r.has_history === false && <span className="dv-tag">분배 이력 없음</span>}{r.expected_is_reference && <span className="dv-tag">참고치</span>}</td>
                <td className="dv-mu">{r.pays_per_year ? freq(r.pays_per_year) : "—"}</td>
                <td className="dv-n cl-num">{dpsF(r.ttm_dps, r.currency_code)}</td>
                <td className="dv-n cl-num">{won(r.quantity)}<span className="dv-mu">주</span></td>
                <td className="dv-n"><span className="dv-dbar">{bar && <span className="dv-tr">{r.expected_annual_krw > 0 && <i style={{ width: `${Math.max(1.5, (r.expected_annual_krw / max) * 100)}%` }} />}</span>}<b className="cl-num">{won(r.expected_annual_krw)}</b></span></td>
                <td className="dv-n cl-num">{rate(r.yield_on_market_pct)}</td>
                <td className="dv-n cl-num">{rate(r.yield_on_cost_pct)}</td>
                <td className="dv-n dv-mu cl-num">{r.last_pay_date ? mmdd(r.last_pay_date) : "—"}</td>
              </tr>
            ))}
            {rest.length > 0 && (
              <tr className="dv-fold"><td colSpan={8}>
                <button type="button" className="dv-lnk" aria-expanded={all} onClick={() => setAll((v) => !v)}>{all ? "상위 8종목만" : `그 외 ${rest.length}종목 · 합 ${manK(restSum)}`}</button>
              </td></tr>
            )}
          </tbody>
          <tfoot><tr>
            <td>합계 · {sorted.length}종목</td><td /><td /><td />
            <td className="dv-n cl-num">{won(sum)}</td><td className="dv-n cl-num">{ev ? rate((sum / ev) * 100) : "—"}</td><td className="dv-n cl-num">{cost ? rate((sum / cost) * 100) : "—"}</td><td />
          </tr></tfoot>
        </table>
      )}
      {sorted.some((r) => r.expected_is_reference) && <p className="dv-note">참고치는 지급 주기를 판정할 수 없어 최근 12개월 실지급 합으로 계산한 예상 연배당이다.</p>}
    </section>
  );
}

/** 로딩 — 고정 카드 줄무늬(높이 그대로), 가변 표 = 머리 + 3행(11 §4) */
function LoadingGrid() {
  const head = (t) => <div className="dv-ch"><h2>{t}</h2></div>;
  return (
    <div className="dv-grid">
      {["c1-3", "c4-6", "c7-9", "c10-12"].map((c) => <section key={c} className={`dv-card dv-kpi ${c}`}><Skeleton h={84} /></section>)}
      <section className="dv-card dv-h300 c1-8">{head("배당 추이")}<Skeleton h={234} className="dv-mt8" /></section>
      <section className="dv-card dv-h300 c9-12">{head("지급 예정")}<Skeleton h={234} className="dv-mt8" /></section>
      <section className="dv-card c1-12">{head("종목별 배당")}<Skeleton rows={4} className="dv-mt8" /></section>
      <section className="dv-card dv-h300 c1-12">{head("지급 내역")}<Skeleton h={234} className="dv-mt8" /></section>
    </div>
  );
}

function Body({ scope, tax, mx, setQ, d, q }) {
  const taxL = tax === "post" ? "세후" : "세전";
  const [trLink, setTrLink] = useState(null); // 추이 → 내역
  const [hmLink, setHmLink] = useState(null); // 내역 달 머리 → 추이
  const onTr = useCallback((m) => setTrLink(m), []);
  const onHm = useCallback((m) => setHmLink(m), []);
  // 추이 툴팁 ③ 종목 = 12개월 matrix 그 달 상위(지급 내역 12개월과 같은 캐시)
  const tq = useMatrix(scope, tax, "ttm");
  const top = useMemo(() => {
    const m = tq.data;
    if (!m?.months) return null;
    return Object.fromEntries(m.months.map((mo, k) => [mo, { list: (m.rows || []).map((r) => [r.product_name, r.cells?.[k]?.amt || 0]).filter((x) => x[1]).sort((a, b) => b[1] - a[1]) }]));
  }, [tq.data]);
  const src = d.sources?.dividend;
  const stale = src?.state === "stale" ? Math.max(1, dayGap(d.as_of || d.ref_date, src.latest)) : 0;
  return (
    <div className="dv-grid" aria-busy={q.isFetching}>
      <Kpis d={d} scope={scope} tax={tax} stale={stale} />
      <DivTrend d={d} tax={tax} scope={scope} top={top} stale={stale} onLink={onTr} linkIn={hmLink} />
      <Upcoming d={d} taxL={taxL} />
      <Products d={d} taxL={taxL} />
      <DivHistory scope={scope} tax={tax} mx={mx} setQ={setQ} d={d} linkIn={trLink} onLink={onHm} />
    </div>
  );
}

/** /dividend 페이지 — 헤더 H-R1 묶음 · H-R2 세전/세후, 본문 카드 */
export function DividendPage() {
  const [sp] = useSearchParams();
  const src = useSources();
  const setQ = useQueryPatch();
  const scope = SCOPES.some(([k]) => k === sp.get("scope")) ? sp.get("scope") : "all";
  const tax = sp.get("tax") === "post" ? "post" : "pre";
  const mx = sp.get("mx");
  const q = useDividends(scope, tax, { placeholderData: (prev) => prev, enabled: !src.loading && src.dividend });
  const d = q.data;
  // 퇴직연금은 그 묶음에 배당이 있을 때만(서버 scopes eligible), 지금 고른 묶음이면 남긴다
  const chips = SCOPES.filter(([k]) => k !== "RETIREMENT" || scope === "RETIREMENT" || (d?.scopes || []).some((x) => (x.scope_code ?? x) === "RETIREMENT" && x.eligible !== false));
  const label = SCOPES.find(([k]) => k === scope)[1];
  const c = d?.cards || {};
  const scopeEmpty = d?.available && !c.received_ttm_krw && !c.expected_annual_krw && !(d.products || []).length;
  let body;
  if (src.loading || (q.isLoading && src.dividend)) body = <LoadingGrid />;
  else if (!src.dividend || d?.available === false) body = <section className="dv-card dv-solo"><EmptyState title="배당 기록 없음" body={NO_SOURCE} /></section>;
  else if (q.isError) body = (
    <div className="dv-grid">
      <section className="dv-card dv-kpi c1-12 dv-kerr"><CardError what="배당" q={q} /></section>
      <section className="dv-card dv-h300 c1-8"><div className="dv-ch"><h2>배당 추이</h2></div><CardError what="배당 추이" q={q} h={234} className="dv-mt8" /></section>
      <section className="dv-card dv-h300 c9-12"><div className="dv-ch"><h2>지급 예정</h2></div><CardError what="지급 예정" q={q} h={234} className="dv-mt8" /></section>
      <section className="dv-card c1-12"><div className="dv-ch"><h2>종목별 배당</h2></div><CardError what="종목별 배당" q={q} className="dv-mt8" /></section>
      <DivHistory scope={scope} tax={tax} mx={mx} setQ={setQ} d={null} />
    </div>
  );
  else if (scopeEmpty) body = (
    <section className="dv-card dv-solo">
      <EmptyState title={`${label} 배당 없음`} body={scope === "RETIREMENT" ? "재투자형 펀드만 있어 분배금이 기준가에 들어간다." : "분배형 종목을 사면 다음 지급 뒤 나타난다."}
        action={scope !== "all" ? { label: "전체 보기", onClick: () => setQ({ scope: null }) } : undefined} />
    </section>
  );
  else body = <Body scope={scope} tax={tax} mx={mx} setQ={setQ} d={d} q={q} />;
  return (
    <>
      <HeadControls>
        <HeadPills items={chips} value={scope} onChange={(k) => setQ({ scope: k === "all" ? null : k })} label="묶음" />
        <HeadPills items={TAX_ITEMS} value={tax} onChange={(k) => setQ({ tax: k === "pre" ? null : k })} label="세금 기준" />
      </HeadControls>
      {body}
    </>
  );
}

export default DividendPage;
