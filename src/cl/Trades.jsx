/*
 * 거래내역 `/trades` — 10-trades.md 규격(IA v2 안 B, 입출금 `/flows` 흡수 2026-12-17).
 * 12컬럼 그리드: r1 T-01 지표 4칸(순입금 · 매수 · 매도 · 실현손익, h118) / r2 T-02 툴바(종류 필 · 보기 · 수기 입력 ›, h48) /
 * r3 T-03 거래내역 표(가변) — 달 머리 줄(월 합계 · 접기) + 날짜 행(매수 · 매도 · 입금 · 출금 · 누락 · 재산정).
 * 묶음 · 기간 = 셸 헤더(H-R1 · H-R3, `?scope=` · `?p=`, 기본 3개월). 종류 `?kind=buy,sell,in,out,q,ev`(없으면 전부), 보기 `?view=`,
 * 펼친 달 `?open=`(없으면 최근 달부터 20행까지, 날짜별 접기는 달 단위), 종목별 접기 `?all`.
 * 매수 · 매도 · 입금 · 출금 · 순입금은 손익이 아니다 — 잉크 + 부호. 실현손익만 손익색 + ▲▼(표 안은 ▲▼ 생략, 03 §2-2 #4).
 * 종류 열은 맨 왼쪽(side-column M): 매매 = 알약 칩(매수 채움 · 매도 테마별 잉크 칩 L), 입출금 = 네모 견본 + 글자, 누락 · 재산정 = ◐ + 글자.
 * 누락 · 재산정은 묶음과 무관한 전체 기준이고 달을 접어도 늘 보인다(01 P3). footer 재산정 · 누락 칩 → 표 카드 + 그 행(03 §4-6).
 * 원천: /positions/trades(일별 수량 · 원가 변화 추정) + /performance/series?metric=flow(날 합계) + /data-health(누락 · 재산정).
 */
import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { useDataHealth } from "../lib/queries.js";
import { HeadControls } from "./Shell.jsx";
import { CardError, InfoTip, PERIODS_PERF, SCOPES, Skeleton, useOpenItem, useQueryPatch } from "./parts.jsx";
import { dir, isoMs, md as mmdd, MINUS, won, ymd as yymd } from "./format.js";
import { useHvLink } from "./tip.jsx";
import "./trades.css";

const KINDS = [["buy", "매수"], ["sell", "매도"], ["in", "입금"], ["out", "출금"], ["q", "누락"], ["ev", "재산정"]];
const ALL = KINDS.map(([k]) => k);
const KN = Object.fromEntries(KINDS);
const REG = ["buy", "sell", "in", "out"]; // 접기 · 합계 대상(누락 · 재산정은 늘 보인다)
const VIEWS = [["day", "날짜별"], ["product", "종목별"]];
const PN = Object.fromEntries(PERIODS_PERF), SN = Object.fromEntries(SCOPES);
const NEXT = { "1m": "3m", "3m": "ytd", ytd: "6m", "6m": "1y", "1y": "all" };
const MONTHS = { "1m": 1, "3m": 3, "6m": 6, "1y": 12 };
const pick = (items, v, d) => (items.some(([k]) => k === v) ? v : d);
/** API date_from 은 시작 전날(미포함) — 보이는 시작일은 그다음 날 */
const nextDay = (iso) => new Date(isoMs(iso) + 864e5).toISOString().slice(0, 10);
/** 기간 시작일(서버 resolve_preset 과 같은 규칙, 기준 = asOf, 포함). 'all' 은 null — 매매 응답이 없을 때만 쓴다 */
function startOf(preset, asOf) {
  if (!asOf || preset === "all") return null;
  const [y, m, d] = String(asOf).slice(0, 10).split("-").map(Number);
  if (preset === "ytd") return `${y}-01-01`;
  const n = MONTHS[preset];
  if (!n) return null;
  const last = new Date(Date.UTC(y, m - 1 - n + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 - n, Math.min(d, last))).toISOString().slice(0, 10);
}
const sg = (v) => (v > 0 ? "+" : v < 0 ? MINUS : "");
const sWonN = (v) => `${sg(Math.round(v))}${won(Math.abs(v))}`; // 원 단위 부호, `원` 생략(표)
const manU = (v) => { const a = Math.abs(v ?? 0); return a >= 1e8 ? `${(a / 1e8).toFixed(1)}억` : `${(Math.round(a / 1e3) / 10).toLocaleString("ko-KR")}만`; };
const manS = (v) => (Math.round((v ?? 0) / 1e3) === 0 ? "0" : sg(v) + manU(v)); // 만 단위 부호(손익 아님: 잉크)
const pct2 = (v) => (v == null ? "—" : `${sg(+v.toFixed(2))}${Math.abs(v).toFixed(2)}%`);
const UNIT = { FUND: "좌", CRYPTO: "개", GOLD: "g" };
const qtyN = (q, type) => (type === "CRYPTO" ? (+q).toFixed(4) : won(q));
const FOLD = 20;
const COLS = 7;

const ChevR = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>;
const ChevD = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>;

/** 부호 수량 — 매수 `+n주`, 매도 `−n주`(U+2212, 잉크, 손익색 · ▲▼ 없음). 단위 11px muted */
const Qty = ({ q, type, side }) => <>{side === "sell" ? MINUS : "+"}{qtyN(Math.abs(q), type)}<span className="tx-qu">{UNIT[type] || "주"}</span></>;
/** 매매 칩 — 매수 옅은 면 · 매도 잉크 링, 글자는 둘 다 잉크(side-column-v2 T8). 글자가 뜻을 전달한다 */
const SideChip = ({ s }) => <span className={`tx-side ${s === "sell" ? "s" : "b"}`}>{KN[s]}</span>;
/** 종류 표식 — 매매 알약 칩 · 입출금 네모 견본 · 누락 · 재산정 ◐ (모양 계열이 셋으로 갈린다) */
function KindMark({ k }) {
  if (k === "buy" || k === "sell") return <SideChip s={k} />;
  if (k === "in" || k === "out") return <span className="tx-cash"><i className={k} aria-hidden="true" />{KN[k]}</span>;
  return <span className="tx-qe"><span className="lk-g" aria-hidden="true">◐</span>{KN[k]}</span>;
}
/** 실현손익 칸 — 매도만 부호 + 손익색, 매수 `—`, 그 밖은 빈칸 */
const plCell = (k, v) => (k === "sell" && v != null ? { cls: `r cl-${dir(Math.round(v))}`, body: sWonN(v) } : k === "buy" ? { cls: "r", body: <span className="tx-mut">—</span> } : { cls: "r", body: null });

/** 헤더 오른쪽 — 묶음(H-R1) → 기간(H-R3) */
function HeadPills({ items, value, onChange, label }) {
  return (
    <div className="sh-pills" role="group" aria-label={label}>
      {items.map(([k, l]) => <button key={k} type="button" aria-pressed={k === value} onClick={() => onChange(k)}>{l}</button>)}
    </div>
  );
}

/** KPI 칸(02 §2.8 118) — 머리 24(라벨 + 칩 + 용어) · 값 36 · 꼬리 18. state: 'loading' | 'error' */
function Kpi({ col, label, tags, term, value, tail, aria, state, what }) {
  return (
    <section className={`lk-card tx-kpi ${col}`} role="group" aria-label={state ? `${label} ${tags[0]}` : aria}>
      <div className="lk-ch"><span className="tx-kl">{label}</span>{tags.map((t) => <span key={t} className="lk-tag">{t}</span>)}{term && <InfoTip term={term} />}</div>
      {state === "loading" ? <Skeleton h={52} className="tx-kskel" />
        : state === "error" ? <div className="tx-kerr" role="alert"><b>{what} 불러오기 실패</b></div>
          : (
            <>
              <div className="tx-kv cl-num">{value}</div>
              <div className="tx-kt cl-num">{tail}</div>
            </>
          )}
    </section>
  );
}

function Kpis({ d, F, period, tState, fState }) {
  const ev = d?.events || [];
  const nB = ev.filter((x) => x.side === "buy").length, nS = ev.length - nB;
  const buy = d?.buy_krw ?? 0, sell = d?.sell_krw ?? 0, rv = d?.realized_krw ?? 0;
  const fin = F?.in ?? 0, fout = F?.out ?? 0, net = fin + fout;
  const wonU = (v) => `${won(v)}원`;
  const big = (v) => <><b>{won(v)}</b><span className="tx-u">원</span></>;
  const rd = dir(Math.round(rv));
  const tags = [period];
  return (
    <>
      <Kpi col="c1-3" label="순입금" tags={tags} term="netIn" state={fState} what="입출금"
        value={<><b>{sWonN(net)}</b><span className="tx-u">원</span></>}
        tail={F?.n ? <>입금 <span className="n">{manS(fin)}</span> · 출금 <span className="n">{manS(fout)}</span></> : "기간 내 입출금 없음"}
        aria={`순입금 ${period} ${sWonN(net)}원, 입금 ${wonU(fin)}, 출금 ${sWonN(fout)}원`} />
      <Kpi col="c4-6" label="매수" tags={tags} term="tradeBuy" state={tState} what="매매" value={big(buy)}
        tail={nB ? <><span className="n">{nB}</span>건 · 순매수 <span className="n">{manS(buy - sell)}</span></> : "기간 내 매수 없음"}
        aria={`매수 ${period} ${wonU(buy)}, ${nB}건, 순매수 ${sWonN(buy - sell)}원`} />
      <Kpi col="c7-9" label="매도" tags={tags} term="tradeSell" state={tState} what="매매" value={big(sell)}
        tail={nS ? <><span className="n">{nS}</span>건 · 추정</> : "기간 내 매도 없음"}
        aria={`매도 ${period} ${wonU(sell)}, ${nS}건, 추정`} />
      <Kpi col="c10-12" label="실현손익" tags={[period, "추정"]} term="tradeRealized" state={tState} what="매매"
        value={rd === "flat" ? <><b className="tx-flat">0</b><span className="tx-u">원</span></>
          : <><span className={`tx-g cl-${rd}`} aria-hidden="true">{rd === "up" ? "▲" : "▼"}</span><b className={`cl-${rd}`}>{sWonN(rv)}</b><span className="tx-u">원</span></>}
        tail={nS ? <>매도 <span className="n">{nS}</span>건 기준</> : "기간 내 매도 없음"}
        aria={`실현손익 ${period} 추정 ${rd === "flat" ? "0원" : `${sWonN(rv)}원`}`} />
    </>
  );
}

function NameBtn({ code, name }) {
  const open = useOpenItem();
  return <button type="button" className="tx-nmb" data-item={code} aria-haspopup="dialog" title={name} onClick={(e) => open(code, e.currentTarget)}>{name}</button>;
}

/** 거래 행 한 벌 — 매매 · 입출금은 묶음 · 기간, 누락 · 재산정은 기간만(전체 기준) */
function buildRows(d, flow, health, start) {
  const inR = (x) => !start || x >= start;
  const rows = [];
  (d?.events || []).forEach((e) => rows.push({ k: e.side === "sell" ? "sell" : "buy", d: e.date, e, amt: e.side === "sell" ? -e.amount_krw : e.amount_krw }));
  (flow?.points || []).filter((p) => inR(p.date) && Math.abs(p.flow_krw) >= 1000)
    .forEach((p) => rows.push({ k: p.flow_krw > 0 ? "in" : "out", d: String(p.date).slice(0, 10), amt: p.flow_krw }));
  (health?.recent_gaps || []).filter((g) => inR(String(g.date).slice(0, 10)))
    .forEach((g) => rows.push({ k: "q", d: String(g.date).slice(0, 10), n: g.stale_pairs }));
  (health?.price_events || []).filter((x) => inR(String(x.date).slice(0, 10)))
    .forEach((x) => rows.push({ k: "ev", d: String(x.date).slice(0, 10), mg: x.magnitude_pct }));
  const ord = { in: 0, out: 1, buy: 2, sell: 2, q: 3, ev: 4 };
  return rows.sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : ord[a.k] - ord[b.k] || (a.e && b.e ? a.e.product_name.localeCompare(b.e.product_name, "ko") : 0)));
}

/** 입출금 합(KPI) — 날 합계 기준, 기간 · 묶음 적용 */
function flowSum(flow, start) {
  const fl = (flow?.points || []).filter((p) => (!start || p.date >= start) && Math.abs(p.flow_krw) >= 1000).map((p) => p.flow_krw);
  return { n: fl.length, in: fl.filter((v) => v > 0).reduce((a, v) => a + v, 0), out: fl.filter((v) => v < 0).reduce((a, v) => a + v, 0) };
}

/** tfoot 합계 — 종류마다 한 줄(금액을 한 칸에 섞지 않는다) */
function totals(rows) {
  return REG.map((k) => {
    const arr = rows.filter((r) => r.k === k);
    return arr.length && { k, n: arr.length, a: arr.reduce((p, r) => p + r.amt, 0), r: arr.reduce((p, r) => p + (r.e?.realized_krw || 0), 0) };
  }).filter(Boolean);
}

function DayTable({ rows, kinds, scope, fd, cross, openSet, onToggle, onOpenAll, hlKind }) {
  const ymL = (ym) => (cross ? `${ym.slice(2, 4)}년 ${+ym.slice(5)}월` : `${+ym.slice(5)}월`);
  const months = [];
  rows.forEach((r) => { const ym = r.d.slice(0, 7); if (months.at(-1)?.ym !== ym) months.push({ ym, rows: [] }); months.at(-1).rows.push(r); });
  let shut = 0;
  const flowsOn = kinds.includes("in") || kinds.includes("out");
  const tradesOn = kinds.includes("buy") || kinds.includes("sell");
  const tot = totals(rows);
  const groups = months.map((m) => {
    const reg = m.rows.filter((r) => REG.includes(r.k));
    const sum = (k) => reg.filter((r) => r.k === k).reduce((a, r) => a + r.amt, 0);
    const cnt = (k) => reg.filter((r) => r.k === k).length;
    const op = reg.length > 0 && openSet.includes(m.ym);
    if (reg.length && !op) shut += 1;
    const shown = m.rows.filter((r) => op || !REG.includes(r.k)); // 누락 · 재산정은 접어도 늘 보인다
    const parts = [
      flowsOn && <span key="f">입금 <span className="n">{manS(sum("in"))}</span> · 출금 <span className="n">{manS(sum("out"))}</span></span>,
      tradesOn && <span key="t" className="tx-mut">{kinds.includes("buy") && <>매수 <span className="n">{cnt("buy")}</span>건</>}{kinds.includes("buy") && kinds.includes("sell") && " · "}{kinds.includes("sell") && <>매도 <span className="n">{cnt("sell")}</span>건</>}</span>,
    ].filter(Boolean);
    return (
      <tbody key={m.ym} className="tx-mg" data-ym={m.ym}>
        <tr className="tx-mon">
          <th scope="rowgroup" colSpan={COLS}>
            {reg.length ? (
              <button type="button" className="tx-monb" aria-expanded={op} onClick={() => onToggle(m.ym)}>
                <ChevD /><span className="tx-ym">{ymL(m.ym)}</span><span className="tx-ds">{parts}</span>
                <span className="tx-net">{flowsOn ? `순입금 ${manS(sum("in") + sum("out"))}` : ""}</span>
              </button>
            ) : (
              <div className="tx-monb"><span /><span className="tx-ym">{ymL(m.ym)}</span><span className="tx-ds"><span className="tx-mut">입출금 · 매매 없음</span></span><span /></div>
            )}
          </th>
        </tr>
        {shown.map((r) => {
          const key = `${r.k}-${r.d}-${r.e ? `${r.e.account_code}-${r.e.product_code}` : ""}`;
          if (r.k === "q" || r.k === "ev") return (
            <tr key={key} className={`tx-qr${hlKind === r.k ? " hl" : ""}`} data-kind={r.k}>
              <td className="tx-kd"><KindMark k={r.k} /></td>
              <td className="tx-dt">{fd(r.d)}</td>
              <td className="tx-nm" colSpan={4}><span className="tx-rd">{r.k === "q" ? `적재 · ${r.n}건 직전 값으로 채움` : `일간 ${pct2(r.mg)} · 성과에 포함`}{scope !== "all" && <span className="lk-tag">전체 기준</span>}</span></td>
              <td className="r"><Link className="tx-lk" to="/data/lineage">데이터 흐름<ChevR /></Link></td>
            </tr>
          );
          const pl = plCell(r.k, r.e?.realized_krw);
          return (
            <tr key={key} data-kind={r.k}>
              <td className="tx-kd"><KindMark k={r.k} /></td>
              <td className="tx-dt">{fd(r.d)}</td>
              {r.e ? <td className="tx-nm"><NameBtn code={r.e.product_code} name={r.e.product_name} /></td>
                : <td className="tx-nm tx-mut">{scope === "all" ? "—" : "계좌 사이 이체 포함"}</td>}
              <td className="tx-ac">{r.e ? r.e.account_name : SN[scope]}</td>
              <td className="r">{r.e ? <Qty q={r.e.qty} type={r.e.asset_type} side={r.k} /> : null}</td>
              <td className="r">{sWonN(r.amt)}</td>
              <td className={pl.cls}>{pl.body}</td>
            </tr>
          );
        })}
      </tbody>
    );
  });
  return (
    <table className="tx-t" aria-description="달 줄 클릭 접기 · 펼치기, 종목 이름 클릭 종목 상세">
      <caption className="sr-only">날짜별 거래내역, 금액 단위 원, 들어온 쪽 +</caption>
      <colgroup><col className="tx-kd" /><col className="tx-dt" /><col /><col /><col /><col /><col /></colgroup>
      <thead><tr>
        <th scope="col" className="tx-kd">종류</th><th scope="col" className="tx-dt">날짜</th><th scope="col" className="tx-nm">대상</th><th scope="col">계좌</th>
        <th scope="col" className="r">수량</th><th scope="col" className="r">금액</th><th scope="col" className="r">실현손익</th>
      </tr></thead>
      {groups}
      {shut > 0 && (
        <tbody><tr className="tx-fold"><td colSpan={COLS}><button type="button" className="tx-foldb" onClick={onOpenAll}>접힌 달 {shut}개 모두 펼치기</button></td></tr></tbody>
      )}
      {tot.length > 0 && (
        <tfoot>
          {tot.map((t, i) => {
            const pl = plCell(t.k, t.r);
            return (
              <tr key={t.k}>
                <td className="tx-kd"><KindMark k={t.k} /></td><td className="tx-dt">{i === 0 ? "합계" : ""}</td>
                <td className="tx-nm cl-num">{t.n}{t.k === "in" || t.k === "out" ? "일" : "건"}</td><td /><td />
                <td className="r">{sWonN(t.a)}</td><td className={pl.cls}>{pl.body}</td>
              </tr>
            );
          })}
        </tfoot>
      )}
    </table>
  );
}

/** 종목별 — 종목 × 방향 한 줄, 금액 큰 순. 구분은 종목 뒤(종목이 주인공, side-column §9 #3) */
function ProductTable({ rows, fd, all, setAll }) {
  const tot = ["buy", "sell"].map((k) => {
    const arr = rows.filter((r) => r.side === k);
    return arr.length && { k, n: arr.reduce((a, r) => a + (r.count || 1), 0), a: arr.reduce((p, r) => p + (k === "sell" ? -r.amount_krw : r.amount_krw), 0), r: arr.reduce((p, r) => p + (r.realized_krw || 0), 0) };
  }).filter(Boolean);
  return (
    <table className="tx-t" aria-description="종목 이름 클릭 종목 상세">
      <caption className="sr-only">종목별 매매, 금액 단위 원, 들어온 쪽 +</caption>
      <thead><tr>
        <th scope="col" className="tx-nm">종목</th><th scope="col" className="tx-sd">구분</th><th scope="col" className="r">횟수</th>
        <th scope="col" className="r">수량</th><th scope="col" className="r">금액</th><th scope="col" className="r">실현손익</th><th scope="col" className="r">마지막</th>
      </tr></thead>
      <tbody>
        {(all ? rows : rows.slice(0, FOLD)).map((r) => {
          const pl = plCell(r.side, r.realized_krw);
          return (
            <tr key={`${r.product_code}-${r.side}`} data-kind={r.side}>
              <td className="tx-nm"><NameBtn code={r.product_code} name={r.product_name} /></td>
              <td className="tx-sd"><SideChip s={r.side} /></td>
              <td className="r">{r.count}회</td>
              <td className="r"><Qty q={r.qty} type={r.asset_type} side={r.side} /></td>
              <td className="r">{sWonN(r.side === "sell" ? -r.amount_krw : r.amount_krw)}</td>
              <td className={pl.cls}>{pl.body}</td>
              <td className="r">{fd(r.last_date)}</td>
            </tr>
          );
        })}
        {rows.length > FOLD && (
          <tr className="tx-fold"><td colSpan={COLS}><button type="button" className="tx-foldb" aria-expanded={all} onClick={() => setAll(!all)}>
            {all ? `처음 ${FOLD}줄만 보기` : `나머지 ${rows.length - FOLD}줄 펼치기`}</button></td></tr>
        )}
      </tbody>
      <tfoot>
        {tot.map((t, i) => {
          const pl = plCell(t.k, t.r);
          return (
            <tr key={t.k}>
              <td className="tx-nm cl-num">{i === 0 ? "합계 · " : ""}{t.n}건</td><td className="tx-sd"><SideChip s={t.k} /></td><td /><td />
              <td className="r">{sWonN(t.a)}</td><td className={pl.cls}>{pl.body}</td><td />
            </tr>
          );
        })}
      </tfoot>
    </table>
  );
}

/** 포트폴리오 › 거래내역 `/trades` */
export default function Trades() {
  const [sp] = useSearchParams();
  const setQ = useQueryPatch();
  const scope = pick(SCOPES, sp.get("scope"), "all");
  const preset = pick(PERIODS_PERF, sp.get("p"), "3m");
  const view = pick(VIEWS, sp.get("view"), "day");
  const kinds = useMemo(() => { const k = (sp.get("kind") || "").split(",").filter((x) => ALL.includes(x)); return k.length ? ALL.filter((x) => k.includes(x)) : ALL; }, [sp]);
  const open = useMemo(() => (sp.has("open") ? (sp.get("open") || "").split(",").filter((x) => /^\d{4}-\d{2}$/.test(x)) : null), [sp]);
  const all = sp.has("all");
  const setAll = (v) => setQ({ all: v ? "1" : null });
  const period = PN[preset];
  const sq = scope === "all" ? "" : `&scope_code=${scope}`;
  const q = useQuery({ queryKey: ["trades", "page", preset, scope], queryFn: () => api.get(`/positions/trades?preset=${preset}${sq}`), placeholderData: (prev) => prev });
  const flow = useQuery({ queryKey: ["series-flow", preset, scope], queryFn: () => api.get(`/performance/series?metric=flow&preset=${preset}${sq}`), placeholderData: (p) => p });
  const health = useDataHealth();
  const d = q.data;
  const hLoad = health.isLoading && !health.isError;
  const tState = q.isLoading ? "loading" : q.isError ? "error" : null;
  const fState = flow.isLoading ? "loading" : flow.isError ? "error" : null;
  const state = tState || (fState === "loading" || hLoad ? "loading" : null);
  const asOf = String(d?.date_to || health.data?.as_of || "").slice(0, 10);
  const start = d?.date_from ? nextDay(d.date_from) : startOf(preset, asOf);
  const cross = !!start && start.slice(0, 4) !== asOf.slice(0, 4);
  const fd = cross ? yymd : mmdd;
  const F = useMemo(() => (flow.data ? flowSum(flow.data, start) : null), [flow.data, start]);
  const rowsAll = useMemo(() => (state ? [] : buildRows(d, flow.data, health.data, start)), [state, d, flow.data, health.data, start]);
  const rows = rowsAll.filter((r) => kinds.includes(r.k));
  const prodRows = [...(d?.rows || [])].filter((r) => kinds.includes(r.side)).sort((a, b) => b.amount_krw - a.amount_krw);
  const nTrade = rows.filter((r) => r.k === "buy" || r.k === "sell").length;
  const nFlow = rows.filter((r) => r.k === "in" || r.k === "out").length;
  const nQe = rows.length - nTrade - nFlow;
  const wider = NEXT[preset];
  const kOnly = kinds.length < ALL.length;

  const flip = (k) => {
    const nk = kinds.includes(k) ? (kinds.length > 1 ? kinds.filter((x) => x !== k) : kinds) : ALL.filter((x) => x === k || kinds.includes(x));
    setQ({ kind: nk.length === ALL.length ? null : nk.join(","), open: null, all: null });
  };
  // 펼친 달(`?open=`): 없으면 최근 달부터 행이 FOLD(20)에 닿을 때까지 펼친다. 바꾸면 펼친 달 목록을 주소에 둔다(옛 입출금 `open`과 같은 키)
  const monthsWithReg = [];
  rows.filter((r) => REG.includes(r.k)).forEach((r) => { const ym = r.d.slice(0, 7); const m = monthsWithReg.at(-1); if (m?.ym === ym) m.n += 1; else monthsWithReg.push({ ym, n: 1 }); });
  const defOpen = [];
  monthsWithReg.reduce((acc, m) => { if (acc < FOLD) defOpen.push(m.ym); return acc + m.n; }, 0);
  const openSet = open ?? defOpen;
  const same = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
  const setOpen = (nx) => setQ({ open: same(nx, defOpen) ? null : nx.join(",") || "-" });
  const toggle = (ym) => setOpen(openSet.includes(ym) ? openSet.filter((x) => x !== ym) : [...openSet, ym]);
  const openAll = () => setOpen(monthsWithReg.map((m) => m.ym));

  // 연동(03 §4-6): footer 재산정 칩 → `같은 재산정 날짜`, 누락 칩 → `같은 누락 날짜` — 표 카드 + 그 행
  const evLink = useHvLink("events");
  const gapLink = useHvLink("gap");
  const hlKind = evLink ? "ev" : gapLink ? "q" : null;
  const cue = hlKind && !state && view === "day" && kinds.includes(hlKind) ? (hlKind === "ev" ? "같은 재산정 날짜" : "같은 누락 날짜") : null;

  let body;
  if (state === "loading") body = <Skeleton rows={3} className="lk-mt8" />;
  else if (state === "error") body = <CardError what="매매" q={q} className="lk-mt8" />;
  else if (!rowsAll.length) body = (
    <div className="lk-empty" role="status">
      <b>기간 내 거래 없음</b><span>{period} · {SN[scope]}</span>
      {wider ? <button type="button" className="cl-btn-ghost" onClick={() => setQ({ p: wider === "3m" ? null : wider })}>기간 넓히기</button>
        : scope !== "all" ? <button type="button" className="cl-btn-ghost" onClick={() => setQ({ scope: null })}>전체 묶음 보기</button> : null}
    </div>
  );
  else if (view === "day" ? !rows.length : !prodRows.length) body = (
    <div className="lk-empty" role="status">
      <b>고른 종류 기록 없음</b><span>{period} · {SN[scope]} · {view === "day" ? kinds.map((k) => KN[k]).join(" · ") : "종목별은 매수 · 매도만"}</span>
      <button type="button" className="cl-btn-ghost" onClick={() => setQ({ kind: null })}>종류 모두 보기</button>
    </div>
  );
  else {
    const excl = [d.ignored && `원가 변화 없이 수량만 바뀐 날 ${d.ignored}건`, d.unpriced && `환율 없는 날 ${d.unpriced}건`].filter(Boolean);
    const notes = [
      excl.length > 0 && `${excl.join(" · ")} 제외`,
      view === "product" && kinds.some((k) => !REG.slice(0, 2).includes(k)) && "종목별 보기는 매수 · 매도만 묶는다. 입출금 · 누락 · 재산정은 날짜별 보기에 있다.",
      view === "day" && scope !== "all" && nQe > 0 && "전체 기준: 누락 · 재산정은 계좌와 무관해 묶음으로 거르지 않는다. 입출금 · 매매만 고른 묶음 기준이다.",
    ].filter(Boolean);
    body = (
      <>
        {view === "day"
          ? <DayTable rows={rows} kinds={kinds} scope={scope} fd={fd} cross={cross} openSet={openSet} onToggle={toggle} onOpenAll={openAll} hlKind={cue ? hlKind : null} />
          : <ProductTable rows={prodRows} fd={fd} all={all} setAll={setAll} />}
        {fState === "error" && (
          <p className="lk-note" role="alert">입출금 불러오기 실패 · 매매만 보인다 <button type="button" className="tx-foldb" onClick={() => flow.refetch()}>다시 시도</button></p>
        )}
        {notes.map((t) => <p key={t} className="lk-note">{t}</p>)}
      </>
    );
  }

  const countText = view === "day"
    ? [kinds.some((k) => k === "buy" || k === "sell") && <span key="t"><span className="n">{nTrade}</span>건</span>,
      kinds.some((k) => k === "in" || k === "out") && <span key="f">입출금 <span className="n">{nFlow}</span>일</span>].filter(Boolean)
    : [<span key="p"><span className="n">{new Set(prodRows.map((r) => r.product_code)).size}</span>종목 · <span className="n">{prodRows.reduce((a, r) => a + (r.count || 1), 0)}</span>건</span>];

  return (
    <>
      <HeadControls>
        <HeadPills items={SCOPES} value={scope} onChange={(k) => setQ({ scope: k === "all" ? null : k, open: null })} label="묶음" />
        <HeadPills items={PERIODS_PERF} value={preset} onChange={(k) => setQ({ p: k === "3m" ? null : k, open: null })} label="기간" />
      </HeadControls>
      <div className="lk-grid" aria-busy={q.isFetching || flow.isFetching}>
        <Kpis d={d} F={F} period={period} tState={tState} fState={fState} />

        <section className="lk-card lk-bar1 c1-12" aria-label="거래 종류와 보기">
          <span className="lk-grpk" id="tx-kd-l">종류</span>
          <div className="lk-seg tx-kinds" role="group" aria-labelledby="tx-kd-l">
            {KINDS.map(([k, l]) => (
              <button key={k} type="button" aria-pressed={kinds.includes(k)} onClick={() => flip(k)}>
                {k === "q" || k === "ev" ? <span className="lk-g" aria-hidden="true">◐</span> : <i className={`tx-sw ${k}`} aria-hidden="true" />}{l}
              </button>
            ))}
          </div>
          <span className="lk-grpk" id="tx-vw-l">보기</span>
          <div className="lk-seg" role="group" aria-labelledby="tx-vw-l">
            {VIEWS.map(([k, l]) => <button key={k} type="button" aria-pressed={k === view} onClick={() => setQ({ view: k === "day" ? null : k, all: null })}>{l}</button>)}
          </div>
          <div className="lk-right cl-num">
            {!state && <span className="tx-cnt">{countText.flatMap((x, i) => (i ? [<span key={`s${i}`} className="lk-sep">·</span>, x] : [x]))}</span>}
            <Link className="lk-lnk" to="/manual">수기 입력<ChevR /></Link>
          </div>
        </section>

        <section className={`lk-card c1-12${state ? " lk-h216" : ""}${cue ? " cl-link" : ""}`} aria-labelledby="tx-h">
          {cue && <span className="cl-cue">{cue}</span>}
          <div className="lk-ch"><h2 id="tx-h">거래내역</h2><span className="lk-sub cl-num">{start ? `${period} · ${fd(start)}–${fd(asOf)} · ${SN[scope]} · 최근 순` : `${period} · ${SN[scope]} · 최근 순`}</span></div>
          {body}
        </section>
      </div>
    </>
  );
}
