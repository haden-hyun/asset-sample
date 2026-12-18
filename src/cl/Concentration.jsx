/*
 * 쏠림 `/concentration`(2026-12-18 화면 이름 `쏠림 점검` → `쏠림`) — 12-concentration.md 규격(시안 docs/redesign/assets/concentration.html).
 * 카드 1장 `쏠림 규칙`(A-02): 판정 · 규칙 · 경고 기준 대비 % 구간 띠 · 현재 / 경고 기준. 경고에 가까운 순, 공통 축 0–125%.
 * 결정(2026-12-17, 12 §8 권장): 숫자 열 = 경고 기준(A), 경고 넘은 끝 라벨 = ink(A).
 * 제목 · 기준일은 셸 헤더. 상태는 카드 단위(§4). hover = 행 intent("mark") 틀 C(넓은 행 = 커서 추종, 키보드 = 행 아래), tbody 하나가 키보드 호스트.
 * 보강(2026-12-18, 제안 concentration-place 권장안 C · 12 §3.2–§3.4): 펼친 행 조치 링크, r2 지수 칸 4(118), r3 상위 10종목 c1–6 · 비중 분포 c7–12.
 * 보강 값은 지금 응답에서 화면이 계산한다(/risk/xray HHI · /positions?view=product · /overview/accounts). 최대 금융사는 숫자만(판정 기준 없음, 태그 `참고`).
 */
import { Fragment, useCallback, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAccounts, usePositions, useXray } from "../lib/queries.js";
import { CardError, EmptyState, InfoTip, ItemLink, Skeleton, scopeName } from "./parts.jsx";
import { Tip, TipHead, TipHero, TipNote, TipRow, useMarkHost } from "./tip.jsx";
import { RULE, fv, op, le } from "./concRules.js";
import "./conc.css";

/** 규칙 id → 펼친 행 조치 링크 [화면, 경로, 대상(명사구)](12 §3 조치) */
const ACT = {
  UNMANAGED_ASSETS: ["목표 편집", "/allocation/settings", "목표 없는 묶음"],
  TOP5_CONCENTRATION: ["보유", "/portfolio", "상위 5종목"],
  SINGLE_POSITION: ["보유", "/portfolio", "최대 종목"],
  EFFECTIVE_N: ["보유", "/portfolio", "소액 종목"],
  SINGLE_ACCOUNT: ["납입", "/allocation/contrib", "다음 납입 계좌"],
  FX_EXPOSURE: ["목표 편집", "/allocation/settings", "국내 · 해외 목표"],
};
/** 판정 → [글리프, 클래스, 글자] (03 §2-1) */
const VD = { pass: ["●", "ok", "정상"], caution: ["◐", "part", "주의"], warn: ["◆", "warn", "경고"], unknown: ["—", "na", "확인 불가"] };
const SEV = { warn: 3, caution: 2, pass: 1, unknown: 0 };
const short = (s) => String(s || "").replace(/\(샘플\)$/, "");
/** 총자산 보조 글자 `1억` · `8,400만` */
const manK = (v) => {
  const a = Math.abs(v || 0);
  if (a >= 1e8) return `${(Math.round(a / 1e7) / 10).toString().replace(/\.0$/, "")}억`;
  if (a >= 1e4) return `${(Math.round(a / 1e3) / 10).toLocaleString("ko-KR")}만`;
  return `${Math.round(a).toLocaleString("ko-KR")}원`;
};

/** /risk/xray → 행 모형(비율 · 주의선 환산 · 이유 · 여유), 경고에 가까운 순 */
function model(d) {
  const rows = (d?.rules || []).map((r) => {
    const v = r.value == null ? null : +r.value;
    const warn = r.threshold?.warn, caution = r.threshold?.caution;
    const x = { ...r, v, warn, caution };
    // 경고 기준 대비 %: '이상이면 나쁨' = 현재 ÷ 경고, '이하이면 나쁨' = 경고 ÷ 현재. 주의선도 같은 식(03 §3-3)
    x.ratio = v == null || !warn ? null : (le(r) ? (v > 0 ? warn / v : Infinity) : v / warn) * 100;
    x.cr = !warn || caution == null ? 100 : (le(r) ? warn / caution : caution / warn) * 100;
    x.name = RULE[r.id]?.[0] || r.label;
    x.why = RULE[r.id]?.[1]
      || (r.id === "SINGLE_POSITION" ? `${short(r.detail)} · 이 종목이 10% 빠지면 전체가 약 ${v == null ? "—" : (v / 10).toFixed(1)}% 빠진다.`
        : r.id === "EFFECTIVE_N" ? `실제 보유는 ${d.position_count}종목이고 비중을 반영하면 약 ${v == null ? "—" : Math.round(v)}종목이다.`
          : r.detail);
    x.room = v == null || warn == null ? null : le(r) ? v - warn : warn - v;
    return x;
  });
  // 비율(반올림 %) 내림차순, 같으면 판정 무거운 쪽, 확인 불가는 끝(12 §3 정렬)
  rows.sort((a, b) => (Math.round(b.ratio ?? -1) - Math.round(a.ratio ?? -1)) || (SEV[b.verdict] ?? 0) - (SEV[a.verdict] ?? 0));
  const fin = rows.map((r) => r.ratio).filter((v) => v != null && Number.isFinite(v));
  const max = Math.max(125, Math.ceil(Math.max(0, ...fin) / 25) * 25); // 공통 축 0–125%(넘으면 25 단위)
  return { rows, max };
}

/** 구간 띠(트랙 3띠 + 현재 막대 + 경고선 + 끝 % 라벨) — mini = 툴팁 ③ 미니 띠(높이 10, 라벨 없음) */
function Band({ r, max, mini = false }) {
  const X = (p) => `${(Math.min(Number.isFinite(p) ? p : max, max) / max) * 100}%`;
  const cr = Math.min(r.cr, 100);
  return (
    <span className={mini ? "cc-mb" : "cc-xb"} aria-hidden="true">
      <i className="cc-bd cc-ok" style={{ left: 0, width: X(cr) }} />
      <i className="cc-bd cc-part" style={{ left: X(cr), width: `calc(${X(100)} - ${X(cr)})` }} />
      <i className="cc-bd cc-warn" style={{ left: X(100), right: 0 }} />
      {r.ratio != null && <i className="cc-vb" style={{ width: X(r.ratio) }} />}
      <i className="cc-lim" style={{ left: X(100) }} />
      {!mini && r.ratio != null && <span className="cc-pl cl-num" style={{ left: X(r.ratio) }}>{Number.isFinite(r.ratio) ? `${Math.round(r.ratio)}%` : "—"}</span>}
    </span>
  );
}

const pctTxt = (r) => (r.ratio == null || !Number.isFinite(r.ratio) ? "확인 불가" : `${Math.round(r.ratio)}%`);
const sayOf = (r) => `${r.name}, ${(VD[r.verdict] || VD.unknown)[2]}, 현재 ${fv(r, r.v)}, 경고 기준 ${op(r)}${fv(r, r.warn)}, 경고 기준 대비 ${pctTxt(r)}`;

/** 툴팁(틀 C): ① 이름 + 판정 칩 ② 현재 / 경고 ③ 미니 띠 · 경고까지 · 주의 기준 ④ 펼침 안내(이유는 펼친 행에만 — hover E S14) */
function RuleTip({ r, max }) {
  const unit = r.unit === "%" ? "p" : "";
  const room = r.room == null ? "—" : r.room > 0 ? `${fv(r, r.room)}${unit} 남음` : `${fv(r, -r.room)}${unit} 넘음`;
  return (
    <>
      <TipHead chip={(VD[r.verdict] || VD.unknown)[2]}>{r.name}</TipHead>
      <TipHero side={`/ ${op(r)}${fv(r, r.warn)}`}>{fv(r, r.v)}</TipHero>
      <TipRow k="경고 기준 대비" viz={<Band r={r} max={max} mini />}>{r.ratio == null ? "—" : pctTxt(r)}</TipRow>
      <TipRow k="경고까지">{room}</TipRow>
      <TipRow k="주의 기준">{op(r)}{fv(r, r.caution)}</TipRow>
      <TipNote>{r.v == null ? "값을 계산할 원천이 없어 판정하지 않는다." : "누르면 이유를 펼친다."}</TipNote>
    </>
  );
}

const CHEV = <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6" /></svg>;

function RulesTable({ d }) {
  const { rows, max } = useMemo(() => model(d), [d]);
  const X = (p) => `${(p / max) * 100}%`;
  const [open, setOpen] = useState(() => new Set());
  const toggle = (id) => setOpen((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  // 키보드(G2): tbody 하나가 호스트. 포커스 = 첫 행, ↑/↓ · ←/→ · Home/End, Esc. 마우스 = useMarkHost(머무름 200ms, 커서 추종)
  const [cur, setCur] = useState(-1);
  const [live, setLive] = useState("");
  const mk = useMarkHost("data-row");
  const go = useCallback((i) => { setCur(i); if (i >= 0) setLive(sayOf(rows[i])); }, [rows]);
  const onKeyDown = (e) => {
    const n = rows.length;
    if (!n) return;
    const to = { ArrowDown: cur + 1, ArrowRight: cur + 1, ArrowUp: cur - 1, ArrowLeft: cur - 1, Home: 0, End: n - 1 }[e.key];
    if (e.key === "Escape") { setCur(-1); return; }
    if (to == null) return;
    e.preventDefault();
    go(cur < 0 && (e.key === "ArrowUp" || e.key === "ArrowLeft") ? n - 1 : Math.max(0, Math.min(n - 1, to)));
  };
  const onFocus = (e) => { if (e.target === e.currentTarget && e.currentTarget.matches(":focus-visible") && cur < 0) go(0); };
  const onBlur = (e) => { if (!e.currentTarget.contains(e.relatedTarget)) setCur(-1); };
  const host = mk.ref;
  const hovI = mk.hov ? mk.hov.i : -1;
  const ti = hovI >= 0 ? hovI : cur;
  const me = ti;
  const cursor = mk.hov && mk.hov.how === "hover" && mk.hov.pt;
  const rowEl = (i) => mk.host.current?.querySelector(`[data-row="${i}"]`);
  return (
    <>
      <table className="cc-xr">
        <caption className="sr-only">쏠림 규칙별 판정, 경고 기준 대비 비율, 현재 값과 경고 기준</caption>
        <colgroup><col className="cc-cv" /><col className="cc-cn" /><col /><col className="cc-cd" /></colgroup>
        <thead><tr>
          <th scope="col">판정</th><th scope="col">규칙</th>
          <th scope="col"><span className="sr-only">경고 기준 대비</span>
            <div className="cc-xax cl-num" aria-hidden="true">{[0, 50, 100].map((t) => <span key={t} style={{ left: X(t) }}>{t}%</span>)}</div></th>
          <th scope="col">현재 / 경고 기준</th>
        </tr></thead>
        <tbody ref={host} tabIndex={0} aria-label="쏠림 규칙, 경고에 가까운 순" aria-description="화살표 행 이동, 규칙 이름 클릭 · Enter 이유 펼치기"
          onKeyDown={onKeyDown} onFocus={onFocus} onBlur={onBlur}>
          {rows.map((r, i) => {
            const [g, c, t] = VD[r.verdict] || VD.unknown;
            const on = open.has(r.id);
            return (
              <Fragment key={r.id}>
                <tr className={`cc-rw${me === i ? " hv-me" : ""}`} data-row={i} onClick={() => toggle(r.id)}>
                  <td><span className={`cc-vd${c === "na" ? " cc-na" : ""}`}><span className={`cc-g cc-${c}`} aria-hidden="true">{g}</span>{t}</span></td>
                  <td><button type="button" className="cc-rn" aria-expanded={on} aria-controls={`cc-why-${r.id}`} onClick={(e) => { e.stopPropagation(); toggle(r.id); }}>{CHEV}<span>{r.name}</span></button></td>
                  <td><Band r={r} max={max} /><span className="sr-only">경고 기준 대비 {pctTxt(r)}</span></td>
                  <td className="cc-dv cl-num"><b>{fv(r, r.v)}</b> / {op(r)}{fv(r, r.warn)}</td>
                </tr>
                <tr className="cc-why" id={`cc-why-${r.id}`} hidden={!on}>
                  <td /><td colSpan={3}>{r.why} <span className="cc-wn cl-num">· 주의 {op(r)}{fv(r, r.caution)} · 경고 {op(r)}{fv(r, r.warn)}</span>
                    {ACT[r.id] && <span className="cc-act"><Link className="cc-lnk" to={ACT[r.id][1]}>{ACT[r.id][0]} ›</Link><span className="cc-wn">{ACT[r.id][2]}</span></span>}</td>
                </tr>
              </Fragment>
            );
          })}
        </tbody>
      </table>
      <div className="sr-only" aria-live="polite">{live}</div>
      {ti >= 0 && rows[ti] && (
        <Tip anchor={cursor ? mk.hov.pt : () => rowEl(ti)} place={cursor ? "cursor" : "below"} frame="C"><RuleTip r={rows[ti]} max={max} /></Tip>
      )}
    </>
  );
}

/** 머리 오른쪽 요약 `● 정상 5 · ◐ 주의 1 · ◆ 경고 0` */
function Summary({ rules }) {
  const n = { pass: 0, caution: 0, warn: 0 };
  rules.forEach((r) => { if (r.verdict in n) n[r.verdict]++; });
  return (
    <span className="cc-sum">
      <span><span className="cc-g cc-ok" aria-hidden="true">●</span>정상 <b className="cl-num">{n.pass}</b></span>
      <span><span className="cc-g cc-part" aria-hidden="true">◐</span>주의 <b className="cl-num">{n.caution}</b></span>
      <span><span className="cc-g cc-warn" aria-hidden="true">◆</span>경고 <b className="cl-num">{n.warn}</b></span>
    </span>
  );
}

/* ── 보강(12 §3.2–§3.4) ── */
const AT = { STOCK: "주식 · ETF", FUND: "펀드", CASH: "현금성", CRYPTO: "가상자산", GOLD: "금" };
const LQ = { HIGH: "유동", RESTRICTED: "준유동", LOCKED: "장기" }; // 보유 O-02와 같은 이름(03 §5-5)
const SHADE = [72, 50, 34, 22, 13, 7]; // 분포 띠 조각 농도(ink %, 큰 조각부터) — 판정이 아니라 무채색만
const pct = (v) => `${+(+v).toFixed(1)}%`;
const n1 = (v) => (+v).toFixed(1);
/** 키별 합 → 비중(%) 내림차순 */
function share(rows, key, val) {
  const m = new Map();
  rows.forEach((r) => { const k = key(r); m.set(k, (m.get(k) || 0) + val(r)); });
  const t = [...m.values()].reduce((a, b) => a + b, 0);
  return [...m].map(([k, v]) => ({ k, w: t ? (v / t) * 100 : 0 })).sort((a, b) => b.w - a.w);
}
const acctV = (a) => +a.total_evaluation_krw || 0;
/** 계좌 분포 4종(계좌 · 금융사 · 묶음 · 유동성) */
const acctDist = (acc) => [
  ["계좌", share(acc, (a) => short(a.account_name), acctV)],
  ["금융사", share(acc, (a) => a.financial_institution || "확인 불가", acctV)],
  ["묶음", share(acc, (a) => scopeName(a) || "미지정", acctV)],
  ["유동성", share(acc, (a) => LQ[a.liquidity] || "확인 불가", acctV)],
];

/** r2 지수 칸 1장(118) — 값 · 단위 · 꼬리 한 줄 */
function Kpi({ k, q, v, u, tail, tag, term }) {
  return (
    <section className="cc-card cc-kpi c3" role="group" aria-label={k}>
      <div className="cc-ch"><span className="cc-kl">{k}</span>{term && <InfoTip term={term} />}{tag && <span className="cc-tag">{tag}</span>}</div>
      {q.isLoading ? <Skeleton h={62} className="cc-mt8" />
        : q.isError ? <div className="cc-kerr" role="alert"><b>{k} 불러오기 실패</b></div>
          : <><div className="cc-kv">{v == null ? <span className="cc-na cl-num">—</span> : <><b className="cl-num">{v}</b>{u && <span className="cc-u cl-num">{u}</span>}</>}</div>
            <div className="cc-kt">{tail}</div></>}
    </section>
  );
}
function Kpis({ xq, aq }) {
  const x = xq.data, acc = aq.data || [];
  const eN = x?.rules?.find((r) => r.id === "EFFECTIVE_N")?.value;
  const ad = acc.length ? acctDist(acc) : null, inst = ad ? ad[1][1] : [], liq = ad ? ad[3][1] : [];
  const lock = liq.find((r) => r.k === "장기"), rest = liq.filter((r) => r !== lock);
  const both = { isLoading: xq.isLoading || aq.isLoading, isError: xq.isError || aq.isError };
  return (
    <>
      <Kpi k="실질 종목 수" term="effN" q={xq} v={eN == null ? null : n1(eN)} u={x ? ` / ${x.position_count}종목` : ""}
        tail={x?.hhi_product != null ? `HHI ${Math.round(x.hhi_product).toLocaleString("ko-KR")} · 비중 반영 종목 수` : "HHI 없음"} />
      <Kpi k="실질 계좌 수" q={both} v={x?.hhi_account ? n1(1e4 / x.hhi_account) : null} u={` / ${acc.length}계좌`}
        tail={x?.hhi_account != null ? `HHI ${Math.round(x.hhi_account).toLocaleString("ko-KR")} · 비중 반영 계좌 수` : "HHI 없음"} />
      <Kpi k="최대 금융사" tag="참고" q={aq} v={inst[0] ? pct(inst[0].w) : null} tail={inst[0] ? `${inst[0].k} · 금융사 ${inst.length}곳` : "계좌 없음"} />
      <Kpi k="장기 비중" q={aq} v={liq.length ? pct(lock?.w || 0) : null}
        tail={liq.length ? `계좌 기준 · ${rest.map((r) => `${r.k} ${pct(r.w)}`).join(" · ")}` : "계좌 없음"} />
    </>
  );
}

/** r3 c1–6 상위 10종목 — 순위 · 종목(드로어) · 비중 막대 · 비중 · 누적, 5위 아래 굵은 선(머리 견본 + `상위 5 경계`) */
function TopCard({ pq }) {
  const top = useMemo(() => {
    const pos = pq.data?.positions || [];
    const T = pos.reduce((s, p) => s + (p.eval_krw || 0), 0);
    let cum = 0;
    return pos.map((p) => ({ c: p.product_code, n: short(p.product_name), w: T ? (p.eval_krw / T) * 100 : 0, cur: p.currency_code }))
      .sort((a, b) => b.w - a.w).slice(0, 10).map((x) => ({ ...x, cum: (cum += x.w) }));
  }, [pq.data]);
  const mx = Math.max(5, Math.ceil((top[0]?.w || 0) / 5) * 5); // 막대 축 0–(1위를 5 단위로 올림)
  return (
    <section className="cc-card c6" aria-labelledby="cc-top-h">
      <div className="cc-ch"><h2 id="cc-top-h">상위 10종목</h2><span className="cc-sub">전체 자산 비중 · <i className="cc-cutk" aria-hidden="true" />상위 5 경계</span></div>
      {pq.isLoading ? <Skeleton rows={6} className="cc-mt8" />
        : pq.isError ? <CardError what="상위 종목" q={pq} className="cc-mt8" />
          : !top.length ? <EmptyState title="보유 없음" body="보유 종목이 생기면 다음 적재 뒤 계산한다." />
            : (
              <table className="cc-tp">
                <caption className="sr-only">상위 10종목 전체 자산 비중과 누적 비중</caption>
                <colgroup><col className="cc-tr" /><col className="cc-tn" /><col /><col className="cc-tw" /><col className="cc-tw" /></colgroup>
                <thead><tr><th scope="col">#</th><th scope="col">종목</th><th scope="col" className="cl-num">0–{mx}%</th><th scope="col">비중</th><th scope="col">누적</th></tr></thead>
                <tbody>
                  {top.map((x, i) => (
                    <tr key={x.c} className={i === 4 && top.length > 5 ? "cc-cut" : undefined}>
                      <td className="cl-num">{i + 1}</td>
                      <td><span className="cc-pn"><ItemLink code={x.c} className="cc-il">{x.n}</ItemLink>{x.cur && x.cur !== "KRW" && <span className="cc-tag cc-tag-n">{x.cur}</span>}</span></td>
                      <td><span className="cc-hb" aria-hidden="true"><i style={{ width: `${(x.w / mx) * 100}%` }} /></span></td>
                      <td className="cl-num">{pct(x.w)}</td>
                      <td className="cl-num cc-mu">{pct(x.cum)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
    </section>
  );
}

/** r3 c7–12 비중 분포 — 100% 띠 6줄(종목 기준 2 · 계좌 기준 4), 무채색 농도 */
function DistCard({ pq, aq }) {
  const rows = useMemo(() => {
    const pos = pq.data?.positions || [], acc = aq.data || [];
    return [
      ["자산 유형", pos.length ? share(pos, (p) => AT[p.asset_type] || p.asset_type, (p) => p.eval_krw || 0) : null],
      ["표시 통화", pos.length ? share(pos, (p) => p.currency_code || "—", (p) => p.eval_krw || 0) : null],
      ...(acc.length ? acctDist(acc) : acctDist([]).map(([k]) => [k, null])),
    ];
  }, [pq.data, aq.data]);
  const busy = pq.isLoading || aq.isLoading, err = pq.isError ? pq : aq.isError ? aq : null;
  return (
    <section className="cc-card c6" aria-labelledby="cc-ds-h">
      <div className="cc-ch"><h2 id="cc-ds-h">비중 분포</h2><span className="cc-sub">전체 자산 100% · <i className="cc-shk" aria-hidden="true"><i /><i /><i /></i>큰 조각 순</span></div>
      {busy ? <Skeleton rows={6} className="cc-mt8" />
        : err ? <CardError what="비중 분포" q={err} className="cc-mt8" />
          : (
            <>
              <div className="cc-ds">
                {rows.map(([k, r]) => (
                  <Fragment key={k}>
                    <span className="cc-dk">{k}</span>
                    {r ? (
                      <span className="cc-sb" role="img" aria-label={`${k} ${r.map((x) => `${x.k} ${pct(x.w)}`).join(", ")}`}>
                        {r.map((x, i) => <i key={x.k} style={{ width: `${x.w}%`, background: `color-mix(in srgb,var(--ink) ${SHADE[Math.min(i, 5)]}%,var(--surface))` }} />)}
                      </span>
                    ) : <span className="cc-sb cc-sb0" role="img" aria-label={`${k} 없음`} />}
                    <span className="cc-dl cl-num">{r ? <><b>{r[0].k} {pct(r[0].w)}</b>{r.slice(1, 3).map((x) => ` · ${x.k} ${pct(x.w)}`).join("")}{r.length > 3 ? ` · 외 ${r.length - 3}` : ""}</> : "—"}</span>
                  </Fragment>
                ))}
              </div>
              <p className="cc-note">&lsquo;주식 · ETF&rsquo;는 상품 형태 분류라 채권 · 리츠 ETF도 든다.</p>
            </>
          )}
    </section>
  );
}

export function Concentration() {
  const q = useXray();
  const pq = usePositions("product");
  const aq = useAccounts();
  const d = q.data;
  const ok = !q.isLoading && !q.isError && d?.has_data !== false && (d?.rules || []).length > 0;
  return (
    <div className="cc-grid">
      <section className={`cc-card c1-12${q.isError ? " cc-err" : ""}`} aria-labelledby="cc-h">
        <div className="cc-ch">
          <h2 id="cc-h">쏠림 규칙</h2>
          {!q.isLoading && !q.isError && <span className="cc-sub">{ok ? `전체 자산 · ${manK(d.total_krw)} · ${d.position_count}종목` : "전체 자산"}</span>}
          {ok && <Summary rules={d.rules} />}
        </div>
        {q.isLoading ? <Skeleton rows={4} className="cc-mt8" />
          : q.isError ? <CardError what="쏠림 규칙" q={q} className="cc-mt8" />
            : !ok ? <EmptyState title="보유 없음" body="보유 종목이 생기면 다음 적재 뒤 규칙을 계산한다." />
              : <RulesTable d={d} />}
      </section>
      <Kpis xq={q} aq={aq} />
      <TopCard pq={pq} />
      <DistCard pq={pq} aq={aq} />
    </div>
  );
}

export default Concentration;
