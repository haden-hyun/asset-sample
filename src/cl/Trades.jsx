/*
 * 매매 `/trades` — 10-trades.md 규격(시안 docs/redesign/assets/trades.html).
 * 12컬럼 그리드: r1 T-01 지표 4칸(h118) / r2 T-02 툴바(한 줄 막대 48) / r3 T-03 매매 내역 표(가변).
 * 묶음 · 기간 = 셸 헤더(H-R1 · H-R3, `?scope=` · `?p=`, 기본 3개월). 보기 `?view=`, 방향 `?side=`.
 * 매수 · 매도 · 순매수는 손익이 아니다 — 잉크 + 부호. 실현손익만 손익색 + ▲▼(표 안은 ▲▼ 생략, 03 §2-2 #4).
 * 수량 열은 부호를 붙인다(매수 +, 매도 −, trade-marks 결정 3 — 드로어 매매 표와 같은 표기).
 * 표 셀 hover 없음(행 배경만). 종목 이름 → O2a 종목 드로어(셸 ItemDrawer, ?item=).
 * 원천은 /positions/trades(일별 수량 · 원가 변화 추정).
 */
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { HeadControls } from "./Shell.jsx";
import { CardError, InfoTip, PERIODS_PERF, SCOPES, Skeleton, useOpenItem, useQueryPatch } from "./parts.jsx";
import { GLOSSARY } from "./glossary.js";
import { MINUS, dir, isoMs, won } from "./format.js";
import "./ledger.css";
import "./trades.css";

/* 용어 툴팁 문안(10 §3.1). 정본 용어표(03 §5-5)에 들어가면 glossary.js 로 옮긴다 — 지금은 없을 때만 채운다 */
const TERMS = {
  tradeBuy: ["매수", "매수 금액은 그날 원가 증가분이다. 수량은 원가 변화를 수량 변화로 나눠 맞춘다.", "", ""],
  tradeSell: ["매도", "매도 금액은 그날 평가액에 판 수량을 곱한 추정값이다.", "", ""],
  tradeRealized: ["실현손익", "매도 금액에서 판 수량의 매입 원가를 뺀 값이다. 매도 금액이 추정이라 실현손익도 추정이다.", "", ""],
};
for (const [k, v] of Object.entries(TERMS)) GLOSSARY[k] ||= v;

const VIEWS = [["day", "날짜별"], ["product", "종목별"]];
const SIDES = [["all", "전체"], ["buy", "매수"], ["sell", "매도"]];
const PN = Object.fromEntries(PERIODS_PERF), SN = Object.fromEntries(SCOPES);
const NEXT = { "1m": "3m", "3m": "ytd", ytd: "6m", "6m": "1y", "1y": "all" };
const pick = (items, v, d) => (items.some(([k]) => k === v) ? v : d);
/** API date_from 은 시작 전날(미포함) — 보이는 시작일은 그다음 날 */
const nextDay = (iso) => new Date(isoMs(iso) + 864e5).toISOString().slice(0, 10);
const mmdd = (d) => `${d.slice(5, 7)}/${d.slice(8, 10)}`;
const yymd = (d) => `${d.slice(2, 4)}.${d.slice(5, 7)}.${d.slice(8, 10)}`;
const sg = (v) => (v > 0 ? "+" : v < 0 ? MINUS : "");
const sWonN = (v) => `${sg(Math.round(v))}${won(Math.abs(v))}`; // 원 단위 부호, `원` 생략(표)
const UNIT = { FUND: "좌", CRYPTO: "개", GOLD: "g" };
const qtyN = (q, type) => (type === "CRYPTO" ? (+q).toFixed(4) : won(q));
const FOLD = 20;

/** 부호 수량 — 매수 `+n주`, 매도 `−n주`(U+2212, 잉크, 손익색 · ▲▼ 없음). 단위 11px muted */
const Qty = ({ q, type, side }) => <>{side === "sell" ? MINUS : "+"}{qtyN(Math.abs(q), type)}<span className="tx-qu">{UNIT[type] || "주"}</span></>;
/** 구분 칩 — 글자가 뜻을 전달한다(색만으로 구분하지 않음) */
const SideChip = ({ s }) => <span className={`tx-side ${s === "sell" ? "s" : "b"}`}>{s === "sell" ? "매도" : "매수"}</span>;
/** 실현손익 칸 — 매수 `—`, 매도 부호 + 손익색 */
const plCell = (side, v) => (side !== "sell" || v == null ? { cls: "r", body: <span className="tx-mut">—</span> } : { cls: `r cl-${dir(Math.round(v))}`, body: sWonN(v) });

/** 헤더 오른쪽 — 묶음(H-R1) → 기간(H-R3) */
function HeadPills({ items, value, onChange, label }) {
  return (
    <div className="sh-pills" role="group" aria-label={label}>
      {items.map(([k, l]) => <button key={k} type="button" aria-pressed={k === value} onClick={() => onChange(k)}>{l}</button>)}
    </div>
  );
}

/** KPI 칸(02 §2.8 118) — 머리 24(라벨 + 칩 + 용어) · 값 36 · 꼬리 18. state: 'loading' | 'error' */
function Kpi({ col, label, tags, term, value, tail, aria, state }) {
  return (
    <section className={`lk-card tx-kpi ${col}`} role="group" aria-label={state ? `${label} ${tags[0]}` : aria}>
      <div className="lk-ch"><span className="tx-kl">{label}</span>{tags.map((t) => <span key={t} className="lk-tag">{t}</span>)}{term && <InfoTip term={term} />}</div>
      {state === "loading" ? <Skeleton h={52} className="tx-kskel" />
        : state === "error" ? <div className="tx-kerr" role="alert"><b>매매 불러오기 실패</b></div>
          : (
            <>
              <div className="tx-kv cl-num">{value}</div>
              <div className="tx-kt cl-num">{tail}</div>
            </>
          )}
    </section>
  );
}

function Kpis({ d, period, state }) {
  const ev = d?.events || [];
  const nB = ev.filter((x) => x.side === "buy").length, nS = ev.length - nB;
  const nP = new Set(ev.filter((x) => x.side === "buy").map((x) => x.product_code)).size;
  const buy = d?.buy_krw ?? 0, sell = d?.sell_krw ?? 0, net = buy - sell, rv = d?.realized_krw ?? 0;
  const wonU = (v) => `${won(v)}원`;
  const big = (v) => <><b>{won(v)}</b><span className="tx-u">원</span></>;
  const rd = dir(Math.round(rv));
  const tags = [period];
  return (
    <>
      <Kpi col="c1-3" label="매수" tags={tags} term="tradeBuy" state={state} value={big(buy)}
        tail={nB ? <><span className="n">{nB}</span>건 · <span className="n">{nP}</span>종목</> : "기간 내 매수 없음"}
        aria={`매수 ${period} ${wonU(buy)}, ${nB}건`} />
      <Kpi col="c4-6" label="매도" tags={tags} term="tradeSell" state={state} value={big(sell)}
        tail={nS ? <><span className="n">{nS}</span>건 · 추정</> : "기간 내 매도 없음"}
        aria={`매도 ${period} ${wonU(sell)}, ${nS}건, 추정`} />
      <Kpi col="c7-9" label="순매수" tags={tags} state={state}
        value={<><b>{sWonN(net)}</b><span className="tx-u">원</span></>}
        tail={<>매수 <span className="n">{nB}</span>건 · 매도 <span className="n">{nS}</span>건</>}
        aria={`순매수 ${period} ${sWonN(net)}원`} />
      <Kpi col="c10-12" label="실현손익" tags={[period, "추정"]} term="tradeRealized" state={state}
        value={rd === "flat" ? <><b className="tx-flat">0</b><span className="tx-u">원</span></>
          : <><span className={`tx-g cl-${rd}`} aria-hidden="true">{rd === "up" ? "▲" : "▼"}</span><b className={`cl-${rd}`}>{sWonN(rv)}</b><span className="tx-u">원</span></>}
        tail={nS ? <>매도 <span className="n">{nS}</span>건 기준</> : "기간 내 매도 없음"}
        aria={`실현손익 ${period} 추정 ${rd === "flat" ? "0원" : `${sWonN(rv)}원`}`} />
    </>
  );
}

/** 접기 — 상위 FOLD 행만, 나머지는 펼치기 */
function Fold({ n, all, onToggle, cols, unit }) {
  if (n <= FOLD) return null;
  return (
    <tr className="tx-fold"><td colSpan={cols}><button type="button" className="tx-foldb" aria-expanded={all} onClick={onToggle}>
      {all ? `처음 ${FOLD}${unit}만 보기` : `나머지 ${n - FOLD}${unit} 펼치기`}</button></td></tr>
  );
}

function NameBtn({ code, name }) {
  const open = useOpenItem();
  return <button type="button" className="tx-nmb" data-item={code} aria-haspopup="dialog" title={name} onClick={(e) => open(code, e.currentTarget)}>{name}</button>;
}

/** tfoot 합계 — 방향마다 한 줄(매수 · 매도 금액을 한 칸에 섞지 않는다) */
function totals(shown) {
  const by = (s) => shown.filter((x) => x.side === s);
  const B = by("buy"), S = by("sell");
  const line = (arr, s) => ({ s, n: arr.reduce((a, x) => a + (x.count || 1), 0), a: arr.reduce((p, x) => p + x.amount_krw, 0), r: arr.reduce((p, x) => p + (x.realized_krw || 0), 0) });
  return [B.length && line(B, "buy"), S.length && line(S, "sell")].filter(Boolean);
}

function DayTable({ rows, fd, all, setAll }) {
  const tot = totals(rows);
  return (
    <table className="tx-t">
      <caption className="sr-only">날짜별 매매, 금액 단위 원. 종목 이름을 누르면 종목 드로어가 열린다</caption>
      <thead><tr>
        <th scope="col" className="tx-dt">날짜</th><th scope="col" className="tx-nm">종목</th><th scope="col">계좌</th><th scope="col" className="tx-sd">구분</th>
        <th scope="col" className="r">수량</th><th scope="col" className="r">금액</th><th scope="col" className="r">실현손익</th>
      </tr></thead>
      <tbody>
        {(all ? rows : rows.slice(0, FOLD)).map((e) => {
          const pl = plCell(e.side, e.realized_krw);
          return (
            <tr key={`${e.date}-${e.account_code}-${e.product_code}-${e.side}`}>
              <td className="tx-dt">{fd(e.date)}</td>
              <td className="tx-nm"><NameBtn code={e.product_code} name={e.product_name} /></td>
              <td className="tx-ac">{e.account_name}</td>
              <td className="tx-sd"><SideChip s={e.side} /></td>
              <td className="r"><Qty q={e.qty} type={e.asset_type} side={e.side} /></td>
              <td className="r">{won(e.amount_krw)}</td>
              <td className={pl.cls}>{pl.body}</td>
            </tr>
          );
        })}
        <Fold n={rows.length} all={all} onToggle={() => setAll(!all)} cols={7} unit="건" />
      </tbody>
      <tfoot>
        {tot.map((t, i) => {
          const pl = plCell(t.s, t.r);
          return (
            <tr key={t.s}>
              <td className="tx-dt">{i === 0 ? "합계" : ""}</td><td className="tx-nm cl-num">{t.n}건</td><td /><td className="tx-sd"><SideChip s={t.s} /></td><td />
              <td className="r">{won(t.a)}</td><td className={pl.cls}>{pl.body}</td>
            </tr>
          );
        })}
      </tfoot>
    </table>
  );
}

function ProductTable({ rows, fd, all, setAll }) {
  const tot = totals(rows);
  return (
    <table className="tx-t">
      <caption className="sr-only">종목별 매매, 금액 단위 원. 종목 이름을 누르면 종목 드로어가 열린다</caption>
      <thead><tr>
        <th scope="col" className="tx-nm">종목</th><th scope="col" className="tx-sd">구분</th><th scope="col" className="r">횟수</th>
        <th scope="col" className="r">수량</th><th scope="col" className="r">금액</th><th scope="col" className="r">실현손익</th><th scope="col" className="r">마지막</th>
      </tr></thead>
      <tbody>
        {(all ? rows : rows.slice(0, FOLD)).map((r) => {
          const pl = plCell(r.side, r.realized_krw);
          return (
            <tr key={`${r.product_code}-${r.side}`}>
              <td className="tx-nm"><NameBtn code={r.product_code} name={r.product_name} /></td>
              <td className="tx-sd"><SideChip s={r.side} /></td>
              <td className="r">{r.count}회</td>
              <td className="r"><Qty q={r.qty} type={r.asset_type} side={r.side} /></td>
              <td className="r">{won(r.amount_krw)}</td>
              <td className={pl.cls}>{pl.body}</td>
              <td className="r">{fd(r.last_date)}</td>
            </tr>
          );
        })}
        <Fold n={rows.length} all={all} onToggle={() => setAll(!all)} cols={7} unit="줄" />
      </tbody>
      <tfoot>
        {tot.map((t, i) => {
          const pl = plCell(t.s, t.r);
          return (
            <tr key={t.s}>
              <td className="tx-nm cl-num">{i === 0 ? "합계 · " : ""}{t.n}건</td><td className="tx-sd"><SideChip s={t.s} /></td><td /><td />
              <td className="r">{won(t.a)}</td><td className={pl.cls}>{pl.body}</td><td />
            </tr>
          );
        })}
      </tfoot>
    </table>
  );
}

export default function Trades() {
  const [sp] = useSearchParams();
  const setQ = useQueryPatch();
  const scope = pick(SCOPES, sp.get("scope"), "all");
  const preset = pick(PERIODS_PERF, sp.get("p"), "3m");
  const view = pick(VIEWS, sp.get("view"), "day");
  const side = pick(SIDES, sp.get("side"), "all");
  const all = sp.has("all");
  const setAll = (v) => setQ({ all: v ? "1" : null });
  const period = PN[preset];
  const q = useQuery({
    queryKey: ["trades", "page", preset, scope],
    queryFn: () => api.get(`/positions/trades?preset=${preset}${scope === "all" ? "" : `&scope_code=${scope}`}`),
    placeholderData: (prev) => prev,
  });
  const d = q.data;
  const state = q.isLoading ? "loading" : q.isError ? "error" : null;
  const start = d?.date_from ? nextDay(d.date_from) : null;
  const fd = start && start.slice(0, 4) !== String(d.date_to).slice(0, 4) ? yymd : mmdd;
  // 날짜별: 날짜 내림차순, 같은 날은 종목 이름순. 종목별: 종목 × 방향 한 줄, 금액 큰 순
  const events = [...(d?.events || [])].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.product_name.localeCompare(b.product_name, "ko")));
  const prodRows = [...(d?.rows || [])].sort((a, b) => b.amount_krw - a.amount_krw);
  const bySide = (list) => (side === "all" ? list : list.filter((r) => r.side === side));
  const shownEv = bySide(events), shownRows = bySide(prodRows);
  const nProducts = new Set(shownEv.map((r) => r.product_code)).size;
  const sideN = side === "buy" ? "매수" : "매도";
  const wider = NEXT[preset];

  let body;
  if (state === "loading") body = <Skeleton rows={3} className="lk-mt8" />;
  else if (state === "error") body = <CardError what="매매" q={q} className="lk-mt8" />;
  else if (!events.length) body = (
    <div className="lk-empty" role="status">
      <b>기간 내 매매 없음</b><span>{period} · {SN[scope]}</span>
      {wider ? <button type="button" className="cl-btn-ghost" onClick={() => setQ({ p: wider === "3m" ? null : wider })}>기간 넓히기</button>
        : scope !== "all" ? <button type="button" className="cl-btn-ghost" onClick={() => setQ({ scope: null })}>전체 묶음 보기</button> : null}
    </div>
  );
  else if (!shownEv.length) body = (
    <div className="lk-empty" role="status">
      <b>기간 내 {sideN} 없음</b><span>{period} · {SN[scope]}</span>
      <button type="button" className="cl-btn-ghost" onClick={() => setQ({ side: null })}>방향 전체</button>
    </div>
  );
  else {
    const excl = [d.ignored && `원가 변화 없이 수량만 바뀐 날 ${d.ignored}건`, d.unpriced && `환율 없는 날 ${d.unpriced}건`].filter(Boolean);
    body = (
      <>
        {view === "day" ? <DayTable rows={shownEv} fd={fd} all={all} setAll={setAll} /> : <ProductTable rows={shownRows} fd={fd} all={all} setAll={setAll} />}
        {excl.length > 0 && <p className="lk-note">{excl.join(" · ")} 제외</p>}
      </>
    );
  }

  return (
    <>
      <HeadControls>
        <HeadPills items={SCOPES} value={scope} onChange={(k) => setQ({ scope: k === "all" ? null : k })} label="묶음" />
        <HeadPills items={PERIODS_PERF} value={preset} onChange={(k) => setQ({ p: k === "3m" ? null : k })} label="기간" />
      </HeadControls>
      <div className="lk-grid" aria-busy={q.isFetching}>
        <Kpis d={d} period={period} state={state} />

        <section className="lk-card lk-bar1 c1-12" aria-label="매매 보기와 방향">
          <span className="lk-grpk" id="tx-vw-l">보기</span>
          <div className="lk-seg" role="group" aria-labelledby="tx-vw-l">
            {VIEWS.map(([k, l]) => <button key={k} type="button" aria-pressed={k === view} onClick={() => setQ({ view: k === "day" ? null : k, all: null })}>{l}</button>)}
          </div>
          <span className="lk-grpk" id="tx-sd-l">방향</span>
          <div className="lk-seg" role="group" aria-labelledby="tx-sd-l">
            {SIDES.map(([k, l]) => <button key={k} type="button" aria-pressed={k === side} onClick={() => setQ({ side: k === "all" ? null : k })}>{l}</button>)}
          </div>
          <div className="lk-right cl-num">
            {!state && (view === "day"
              ? <span><span className="n">{shownEv.length}</span>건 · <span className="n">{nProducts}</span>종목</span>
              : <span><span className="n">{nProducts}</span>종목 · <span className="n">{shownEv.length}</span>건</span>)}
          </div>
        </section>

        <section className={`lk-card c1-12${state ? " lk-h216" : ""}`} aria-labelledby="tx-h">
          <div className="lk-ch"><h2 id="tx-h">매매 내역</h2><span className="lk-sub cl-num">{start ? `${period} · ${fd(start)}–${fd(d.date_to)} · ${SN[scope]}` : period}</span></div>
          {body}
        </section>
      </div>
    </>
  );
}
