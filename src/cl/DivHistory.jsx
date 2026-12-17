/*
 * 지급 내역 D-06 — 본문 = 종목 × 월 금액 표(2026-12-17 사용자 의견 "금액 적힌 표가 더 보기 좋다, 직관적"), 보조 = `막대로 보기`(안 B 종목 스트립) · `건별로 보기`(안 C 월별 건 표).
 * 금액 표: 행 = 종목(이름 160 · 15칸 = 받음 n달 + 예상 3달 · 합계 76). 칸 = `0.3만`(한 단위, 1천 미만만 원), 칸 바탕색 없음 — 받음 ink 500 / 예상 body 400 + 예상 면 · 외곽선(공시 실선 · 추정 점선).
 * 상위 7 + 그 외(카드 300 고정). `전 종목 n` = 카드가 늘어난다(카드 안 스크롤 없음). 월 합계 줄 없음(추이 카드가 맡는다, 달 머리 툴팁 + 양방향 연동).
 * 예상 칸: 지금 API 는 가까운 지급(`upcoming`, 8건)만 준다 → 그 건만 적는다. 종목 × 앞 3개월 예상은 API 요청 중(01 §4.1 A14).
 * 락일 · 지급일: matrix 칸에 날짜가 없다(날짜 없음 변형). 예상 칸만 upcoming 의 지급일을 툴팁에 적는다.
 * ↑ 분배금 인상: 원화 = matrix `up`, 외화 = 주당(외화) 직전 지급보다 클 때만(원화 환산 증가에는 붙이지 않는다).
 * hover E: 칸 = 데이터 마크(틀 C, 칸 옆, 머무름 200ms) + 250ms 뒤 행 · 열 머리 강조, 달 머리 = 마크(머리 아래) + 250ms 뒤 추이 그 달 막대(onLink). 추이 → 이 카드 그 달 열(linkIn).
 * 키보드: 표(스트립) 호스트 — ←/→ 달 · ↑/↓ 종목 · Home/End · Esc · Enter 종목 상세. 종목 이름은 단추(클릭 · Enter = 종목 드로어).
 */
import { Fragment, useCallback, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { useDividends } from "../lib/queries.js";
import { CardError, EmptyState, Skeleton, useOpenItem } from "./parts.jsx";
import { Tip, TipHead, TipHero, TipNote, TipRow, useMarkHost } from "./tip.jsx";
import { SCOPE_NAME, addM, dpsF, freq, man1u, manK, mlab, mmdd, mspan, shortNm, upcKind, won, wonU, useWidth } from "./divFmt.js";

const AHEAD = 3;
const C = { nm: 168, fq: 40, tot: 150, yc: 52, nx: 140, gap: 10 };
const RH = 24, BASE = 21, BMAX = 11;
const mhead = (ym, i) => (i === 0 || ym.endsWith("-01") ? `${ym.slice(2, 4)}.${ym.slice(5, 7)}` : `${+ym.slice(5, 7)}월`);

export const useMatrix = (scope, tax, period, enabled = true) => useQuery({
  queryKey: ["div-matrix", scope, tax, period],
  queryFn: () => api.get(`/dividends/matrix?scope_code=${scope}&tax=${tax}&period=${period}&base=cost`),
  placeholderData: (prev) => prev,
  enabled,
});

/** matrix + /dividends → 행 모형. cells[k] = { amt, up, held, dps, rate }(받음), fut[j] = { amt, kind 'a'|'e', pay, st } | null */
function model(m, d) {
  const months = m?.months || [];
  if (!months.length) return { months: [], pm: [], fm: [], nP: 0, rows: [] };
  const fm = Array.from({ length: AHEAD }, (_, i) => addM(months.at(-1), i + 1));
  const prod = new Map((d?.products || []).map((p) => [p.product_code, p]));
  const up = new Map();
  (d?.upcoming || []).forEach((u) => {
    const k = `${u.product_code}|${String(u.pay_date).slice(0, 7)}`;
    const o = up.get(k) || { amt: 0, pay: u.pay_date, st: u.status, name: u.product_name, cur: u.currency_code, sc: u.scopes };
    o.amt += u.amount_krw || 0;
    up.set(k, o);
  });
  const make = (code, name, ppy, cellsIn, rate) => {
    const p = prod.get(code);
    const cur = p?.currency_code || (/^[A-Z]+$/.test(code) ? "USD" : "KRW");
    let prevDps = null;
    const cells = months.map((mo, k) => {
      const c = cellsIn?.[k] || { month: mo };
      const amt = c.amt || 0;
      // 외화는 주당(외화) 기준으로만 인상 판정(proposals/dividend-history X3)
      let isUp = !!c.up;
      if (cur !== "KRW" && amt) { isUp = prevDps != null && c.dps != null && c.dps > prevDps + 1e-9; }
      if (amt && c.dps != null) prevDps = c.dps;
      return { amt, up: amt ? isUp : false, held: c.held !== false, dps: c.dps ?? null, rate: c.rate ?? null };
    });
    const fut = fm.map((f) => { const o = up.get(`${code}|${f}`); return o ? { amt: o.amt, kind: upcKind(o.st), pay: o.pay, st: o.st } : null; });
    const tot = cells.reduce((a, c) => a + c.amt, 0);
    const ni = fut.findIndex(Boolean);
    return { code, name, cur, ppy: ppy ?? p?.pays_per_year, sc: p?.scopes || [], yc: rate, held: p ? (p.quantity || 0) > 0 : cells.length ? cells.at(-1).held : true, tot, cells, fut, ni, nx: ni < 0 ? null : fut[ni] };
  };
  const rows = (m.rows || []).map((r) => make(r.product_code, r.product_name, r.pays_per_year, r.cells, r.total_rate_pct));
  const have = new Set(rows.map((r) => r.code));
  // 지급 예정만 있는 종목(받음 기간 안 지급 없음)도 행으로
  up.forEach((o, k) => { const code = k.split("|")[0]; if (!have.has(code) && fm.includes(k.split("|")[1])) { have.add(code); rows.push(make(code, o.name, null, null, null)); } });
  return { months: [...months, ...fm], pm: months, fm, nP: months.length, rows: rows.filter((r) => r.tot > 0 || r.fut.some(Boolean)) };
}

const cellAt = (r, k, nP) => (k < nP ? r.cells[k] : r.fut[k - nP]);
const amtAt = (r, k, nP) => { const c = cellAt(r, k, nP); return c ? c.amt || 0 : 0; };
const rowAmt = (r, k, nP) => (r.rest ? r.members.reduce((a, m) => a + amtAt(m, k, nP), 0) : amtAt(r, k, nP));

/** 상위 7 + 그 외(G7). 전 종목 보기거나 8행 이하면 그대로 */
function topRest(rows, all, n = 7) {
  if (all || rows.length <= n + 1) return rows;
  const rest = rows.slice(n);
  return [...rows.slice(0, n), { rest: true, code: "_rest", name: `그 외 ${rest.length}종목`, members: rest, tot: rest.reduce((a, r) => a + r.tot, 0), cells: [], fut: [] }];
}

/* ── 툴팁 ── */
function CellTip({ r, k, M, taxL, period }) {
  const { nP, months } = M, ym = months[k], c = r.rest ? null : cellAt(r, k, nP);
  const usd = r.cur && r.cur !== "KRW";
  if (r.rest) {
    const list = r.members.map((m) => [m, amtAt(m, k, nP)]).filter((x) => x[1]).sort((a, b) => b[1] - a[1]);
    const v = list.reduce((a, x) => a + x[1], 0);
    return (<>
      <TipHead chip={mlab(ym)}>{r.name}</TipHead>
      <TipHero side={v ? (k < nP ? taxL : "예상") : null}>{v ? man1u(v) : "지급 없음"}</TipHero>
      {list.slice(0, 3).map(([m, a]) => <TipRow key={m.code} k={shortNm(m.name)}>{man1u(a)}</TipRow>)}
      {list.length > 3 && <TipNote>외 {list.length - 3}종목</TipNote>}
    </>);
  }
  if (k >= nP) {
    if (!c) return (<>
      <TipHead chip={mlab(ym)}>{r.name}</TipHead>
      <TipHero>{r.held ? "예상 없음" : "보유 안 함"}</TipHero>
      <TipNote>{r.held ? "가까운 지급 예정만 받는다. 종목별 앞 3개월 예상은 집계 준비 중이다." : "지금 보유하지 않는 종목이다."}</TipNote>
    </>);
    const ly = period === "ttm" ? r.cells[k - nP]?.amt : 0;
    return (<>
      <TipHead chip={`${mlab(ym)} · ${c.kind === "a" ? "공시" : "추정"}`}>{r.name}</TipHead>
      <TipHero side={`${taxL} · 예상`}>{man1u(c.amt)}</TipHero>
      <TipRow k="지급일">{c.pay ? mmdd(c.pay) : `${+ym.slice(5, 7)}월 중`}</TipRow>
      {ly > 0 && <TipRow k="작년 같은 달">{man1u(ly)}</TipRow>}
      <TipRow k="계좌">{r.sc.map((s) => SCOPE_NAME[s] || s).join(" · ") || "—"}</TipRow>
      <TipNote>{c.kind === "a" ? "공시된 주당 배당 × 지금 보유 수량이다." : "작년 같은 달 주당 배당 × 지금 보유 수량이다."}{usd ? " 원화 환산은 오늘 환율이다." : ""} Enter 종목 상세</TipNote>
    </>);
  }
  if (!c.amt) return (<>
    <TipHead chip={mlab(ym)}>{r.name}</TipHead>
    <TipHero>{c.held ? "지급 없음" : "보유 안 함"}</TipHero>
    {c.held && r.ppy ? <TipNote>{freq(r.ppy)} 지급 종목이다.</TipNote> : null}
  </>);
  let prev = 0, pd = null;
  for (let j = k - 1; j >= 0; j--) if (r.cells[j].amt) { prev = r.cells[j].amt; pd = r.cells[j].dps; break; }
  const how = c.up ? "↑ 인상" : pd != null && c.dps != null ? (c.dps < pd ? "주당 감소" : "주당 같음") : "";
  return (<>
    <TipHead chip={mlab(ym)}>{r.name}</TipHead>
    <TipHero side={taxL}>{man1u(c.amt)}</TipHero>
    <TipRow k="직전 지급">{prev ? `${man1u(prev)}${how ? ` · ${how}` : ""}` : "기간 안 첫 지급"}</TipRow>
    <TipRow k="배당률 · 주당">{c.rate != null ? `${c.rate.toFixed(2)}%` : "—"} · {dpsF(c.dps, r.cur)}</TipRow>
    <TipNote>배당률은 매입가 대비 연환산(세전)이다.{usd ? " 외화 배당은 지급일 환율 원화 환산이고, ↑는 주당(외화) 기준이다." : ""} Enter 종목 상세</TipNote>
  </>);
}
function cellSay(r, k, M) {
  const { nP, months } = M, nm = r.rest ? r.name : r.name;
  if (r.rest) { const v = rowAmt(r, k, nP); return `${nm} ${mlab(months[k])} ${v ? wonU(v) : "지급 없음"}`; }
  const c = cellAt(r, k, nP);
  if (k >= nP) return c ? `${nm} ${mlab(months[k])} 예상 ${wonU(c.amt)}, ${c.kind === "a" ? "공시" : "추정"}${c.pay ? `, 지급일 ${mmdd(c.pay)}` : ""}` : `${nm} ${mlab(months[k])} 예상 없음`;
  return c.amt ? `${nm} ${mlab(months[k])} ${wonU(c.amt)}${c.up ? ", 분배금 인상" : ""}` : `${nm} ${mlab(months[k])} ${c.held ? "지급 없음" : "보유 안 함"}`;
}
function HeadTip({ k, M, rows, taxL, cur }) {
  const ym = M.months[k], fut = k >= M.nP;
  const list = rows.map((r) => [r, amtAt(r, k, M.nP)]).filter((x) => x[1]).sort((a, b) => b[1] - a[1]);
  const v = list.reduce((a, x) => a + x[1], 0);
  return (<>
    <TipHead chip={fut ? "예상" : taxL}>{mlab(ym)}</TipHead>
    <TipHero side={cur === "all" ? (fut ? "예상 합계" : "월 합계") : cur === "KRW" ? "원화 종목 합" : "외화 종목 합"}>{v ? man1u(v) : "지급 없음"}</TipHero>
    <TipRow k="지급 종목">{list.length}</TipRow>
    {list[0] && <TipRow k="가장 큰 지급">{shortNm(list[0][0].name)} {manK(list[0][1])}</TipRow>}
    {fut && <TipNote>예상 합계는 가까운 지급 예정의 합이라 추이 카드의 예상과 다를 수 있다.</TipNote>}
  </>);
}

/* ── 안 B 종목 스트립 ── */
function Strip({ M, shown, period, taxL, cur, sort, setSort, linkIn, onLink, open }) {
  const [wrap, W] = useWidth();
  const { months, nP } = M, nC = months.length;
  const sw0 = Math.max(120, W - C.nm - C.fq - C.tot - C.yc - C.nx - C.gap * 5);
  const sw = sw0 / nC, x0 = C.nm + C.fq + C.gap * 2;
  const bw = Math.min(8, Math.max(5, sw * 0.24));
  const totMax = Math.max(1, ...shown.filter((r) => !r.rest).map((r) => r.tot));
  const every = sw < 30 ? 2 : 1;
  // 칸 마크(머무름 200ms) · 키보드
  const [kc, setKc] = useState(null); // { r, c }
  const [live, setLive] = useState("");
  const mk = useMarkHost("data-cell");
  const hk = mk.hov ? { r: Math.floor(mk.hov.i / 100), c: mk.hov.i % 100 } : kc;
  const go = useCallback((r, c) => { setKc({ r, c }); setLive(cellSay(shown[r], c, M)); }, [shown, M]);
  const onKeyDown = (e) => {
    const p = kc || { r: 0, c: nP - 1 };
    if (e.key === "Escape") { setKc(null); return; }
    if (e.key === "Enter" && kc) { const r = shown[kc.r]; if (!r.rest) { e.preventDefault(); open(r.code, e.currentTarget); } return; }
    const to = { ArrowRight: [p.r, p.c + 1], ArrowLeft: [p.r, p.c - 1], ArrowDown: [p.r + 1, p.c], ArrowUp: [p.r - 1, p.c], Home: [p.r, 0], End: [p.r, nC - 1] }[e.key];
    if (!to) return;
    e.preventDefault();
    go(Math.max(0, Math.min(shown.length - 1, to[0])), Math.max(0, Math.min(nC - 1, to[1])));
  };
  const onFocus = (e) => { if (e.target === e.currentTarget && e.currentTarget.matches(":focus-visible") && !kc) go(0, nP - 1); };
  const onBlur = (e) => { if (!e.currentTarget.contains(e.relatedTarget)) setKc(null); };
  const slot = (r, c) => {
    const row = mk.host.current?.querySelector(`[data-srow="${r}"] svg`);
    if (!row) return null;
    const rr = row.getBoundingClientRect();
    return { left: rr.left + c * sw, right: rr.left + (c + 1) * sw, top: rr.top, bottom: rr.bottom, width: sw, height: rr.height };
  };
  // 달 머리 마크 → 추이 그 달 막대(250ms 뒤)
  const hm = useMarkHost("data-mo", { link: (k) => onLink?.(months[k]), unlink: () => onLink?.(null) });
  const hmI = hm.hov ? hm.hov.i : -1;
  const linkK = linkIn ? months.indexOf(linkIn) : -1;
  const sortBtn = (key, label) => <button type="button" className="dv-sbtn" aria-pressed={sort === key} onClick={() => setSort(key)}>{label}{sort === key && <span aria-hidden="true"> ↓</span>}</button>;
  return (
    <div className="dv-st" ref={wrap} style={{ "--st-cols": `${C.nm}px ${C.fq}px ${sw0}px ${C.tot}px ${C.yc}px ${C.nx}px` }}>
      {linkK >= 0 && <div className="dv-st-ov dv-mo-link" style={{ left: x0 + linkK * sw, width: sw }} aria-hidden="true" />}
      <div className="dv-st-h">
        <span>{sortBtn("name", "종목")}</span><span>주기</span>
        <span className="dv-st-mo cl-num" ref={hm.ref} aria-hidden="true">
          {months.map((m, k) => ((k % every === 0 || k === nP) ? <span key={m} data-mo={k} className={hmI === k || linkK === k ? "dv-mo-on" : ""} style={{ left: k * sw + sw / 2 }}>{mhead(m, k)}</span> : null))}
          {months.map((m, k) => <i key={m} data-mo={k} className="dv-mo-hit" style={{ left: k * sw, width: sw }} />)}
        </span>
        <span className="dv-rt">{sortBtn("tot", period === "ytd" ? "올해 합계" : "12개월 합계")}</span><span className="dv-rt">배당률</span><span className="dv-rt">{sortBtn("next", "다음 지급")}</span>
      </div>
      <div className="dv-st-ov dv-bnd" style={{ left: x0 + nP * sw }} aria-hidden="true" />
      <div className="dv-st-body" ref={mk.ref} tabIndex={0} role="group" onKeyDown={onKeyDown} onFocus={onFocus} onBlur={onBlur}
        aria-label={`종목별 월 지급 스트립, ${taxL}. 마지막 ${AHEAD}개월은 예상. 화살표로 칸마다 읽고 Enter 로 종목 상세를 연다.`}>
        {shown.map((r, ri) => {
          const amts = months.map((_, k) => rowAmt(r, k, nP));
          const rmax = Math.max(1, ...amts);
          // 보유 기간 선(보유 중인 달만) — 끊긴 곳 = 보유 안 함
          const segs = []; let seg = null;
          months.forEach((_, k) => { const held = r.rest ? true : k < nP ? r.cells[k].held : r.held; if (held) { if (!seg) seg = [k, k]; else seg[1] = k; } else if (seg) { segs.push(seg); seg = null; } });
          if (seg) segs.push(seg);
          const nx = r.rest || !r.nx ? null : r.nx;
          const hv = hk && hk.r === ri;
          return (
            <div key={r.code} className={`dv-st-r${r.rest ? " dv-rest" : ""}${hv ? " hv-row" : ""}`} data-srow={ri}>
              <span className="dv-nm"><span>{r.rest ? r.name : shortNm(r.name)}</span>{!r.rest && r.cur !== "KRW" && <span className="dv-tag">{r.cur}</span>}</span>
              <span className="dv-fq">{r.rest ? "" : freq(r.ppy)}</span>
              <span className="dv-sv">
                <svg width={sw0} height={RH} aria-hidden="true">
                  {segs.map(([a, b]) => <line key={a} className="dv-trk" x1={a * sw + 2} x2={(b + 1) * sw - 2} y1={BASE + 0.5} y2={BASE + 0.5} />)}
                  {months.map((_, k) => {
                    const a = amts[k];
                    const c = r.rest ? null : cellAt(r, k, nP);
                    const x = k * sw + (sw - bw) / 2, hgt = Math.max(2, (a / rmax) * BMAX);
                    return (
                      <g key={k}>
                        {a > 0 && (k >= nP
                          ? <rect className={`dv-fut ${r.rest ? "dv-fut-e" : `dv-fut-${c.kind}`}`} x={x + 0.5} y={BASE - hgt + 0.5} width={bw - 1} height={Math.max(1, hgt - 1)} />
                          : <rect className="dv-bar" x={x} y={BASE - hgt} width={bw} height={hgt} />)}
                        {a > 0 && c && k < nP && c.up && <text className="dv-upt" x={x + bw / 2} y={BASE - hgt - 2} textAnchor="middle">↑</text>}
                        <rect className="dv-cellhit" data-cell={ri * 100 + k} x={k * sw} y={0} width={sw} height={RH} />
                        {hv && hk.c === k && <rect className="dv-cellon" x={k * sw + 1} y={1} width={sw - 2} height={RH - 2} rx="3" />}
                      </g>
                    );
                  })}
                </svg>
              </span>
              <span className="dv-dbar"><span className="dv-tr">{!r.rest && <i style={{ width: `${Math.max(2, (r.tot / totMax) * 100)}%` }} />}</span><b className="cl-num">{manK(r.tot)}</b></span>
              <span className="dv-rt cl-num">{r.rest || r.yc == null ? "—" : `${r.yc.toFixed(2)}%`}</span>
              <span className="dv-rt dv-nx cl-num">{r.rest ? "" : nx ? <>{+M.fm[r.ni].slice(5, 7)}월 · {manK(nx.amt)}{nx.kind === "e" && <span className="dv-tag">추정</span>}</> : "—"}</span>
            </div>
          );
        })}
      </div>
      <div className="sr-only" aria-live="polite">{live}</div>
      <div className="sr-only">
        <table>
          <caption>종목별 월별 배당금(원), {taxL}, 마지막 {AHEAD}개월은 예상</caption>
          <thead><tr><th scope="col">종목</th>{months.map((m) => <th key={m} scope="col">{mlab(m)}</th>)}<th scope="col">합계</th></tr></thead>
          <tbody>{shown.map((r) => <tr key={r.code}><th scope="row">{r.name}</th>{months.map((m, k) => { const a = rowAmt(r, k, nP); return <td key={m}>{a ? `${wonU(a)}${k >= nP ? " 예상" : ""}` : "없음"}</td>; })}<td>{wonU(r.tot)}</td></tr>)}</tbody>
        </table>
      </div>
      {hk && shown[hk.r] && <Tip anchor={() => slot(hk.r, hk.c)} place="beside" frame="C"><CellTip r={shown[hk.r]} k={hk.c} M={M} taxL={taxL} period={period} /></Tip>}
      {hmI >= 0 && <Tip anchor={() => { const el = hm.host.current; if (!el) return null; const r = el.getBoundingClientRect(); return { left: r.left + hmI * sw, right: r.left + (hmI + 1) * sw, top: r.top, bottom: r.bottom, width: sw, height: r.height }; }} place="above" frame="C">
        <HeadTip k={hmI} M={M} rows={M.rowsAll} taxL={taxL} cur={cur} /></Tip>}
    </div>
  );
}

/* ── 본문 · 종목 × 월 금액 표(2026-12-17 사용자 의견: 칸마다 금액) ── */
const GC = { nm: 160, tot: 76 };
/** 칸 값 — 한 단위(만, 소수 1자리)로 맞춰 자릿수 · 소수점이 세로로 줄선다. 1천 미만만 원(03 §5-4 X2 · 11 §3.5) */
const cellK = (v) => (v >= 1e3 ? `${(v / 1e4).toFixed(1)}만` : `${Math.round(v)}원`);
function AmtGrid({ M, shown, period, taxL, cur, sort, setSort, linkIn, onLink, open }) {
  const { months, nP } = M, nC = months.length;
  const [kc, setKc] = useState(null); // 키보드 칸 { r, c }
  const [live, setLive] = useState("");
  const mk = useMarkHost("data-cell");
  const hk = mk.hov ? { r: Math.floor(mk.hov.i / 100), c: mk.hov.i % 100 } : kc;
  // 행 · 열 머리 강조 = 마우스는 연동 250ms 뒤(linked), 키보드는 바로
  const xk = kc || (mk.linked >= 0 ? { r: Math.floor(mk.linked / 100), c: mk.linked % 100 } : null);
  const go = useCallback((r, c) => { setKc({ r, c }); setLive(cellSay(shown[r], c, M)); }, [shown, M]);
  const onKeyDown = (e) => {
    if (e.target !== e.currentTarget) return; // 이름 단추의 키는 단추가 쓴다
    const p = kc || { r: 0, c: nP - 1 };
    if (e.key === "Escape") { setKc(null); return; }
    if (e.key === "Enter" && kc) { const r = shown[kc.r]; if (!r.rest) { e.preventDefault(); open(r.code, e.currentTarget); } return; }
    const to = { ArrowRight: [p.r, p.c + 1], ArrowLeft: [p.r, p.c - 1], ArrowDown: [p.r + 1, p.c], ArrowUp: [p.r - 1, p.c], Home: [p.r, 0], End: [p.r, nC - 1] }[e.key];
    if (!to) return;
    e.preventDefault();
    go(Math.max(0, Math.min(shown.length - 1, to[0])), Math.max(0, Math.min(nC - 1, to[1])));
  };
  const onFocus = (e) => { if (e.target === e.currentTarget && e.currentTarget.matches(":focus-visible") && !kc) go(0, nP - 1); };
  const onBlur = (e) => { if (!e.currentTarget.contains(e.relatedTarget)) setKc(null); };
  // 달 머리 마크 → 추이 그 달 막대(250ms 뒤)
  const hm = useMarkHost("data-mo", { link: (k) => onLink?.(months[k]), unlink: () => onLink?.(null) });
  const hmI = hm.hov ? hm.hov.i : -1;
  const linkK = linkIn ? months.indexOf(linkIn) : -1;
  const cellEl = (r, c) => mk.host.current?.querySelector(`[data-cell="${r * 100 + c}"]`);
  const sortBtn = (key, label) => <button type="button" className="dv-sbtn" aria-pressed={sort === key} onClick={() => setSort(key)}>{label}{sort === key && <span aria-hidden="true"> ↓</span>}</button>;
  const colCls = (k) => `${k >= nP ? " dv-xc" : ""}${k === nP ? " dv-b0" : ""}${linkK === k ? " dv-mo-link" : ""}`;
  return (
    <div className="dv-mtw">
      <div className="dv-mth" ref={mk.ref} tabIndex={0} role="group" onKeyDown={onKeyDown} onFocus={onFocus} onBlur={onBlur}
        aria-label={`종목별 월 지급 금액 표, ${taxL}. 마지막 ${AHEAD}개월은 예상. 화살표로 칸마다 읽고 Enter 로 종목 상세를 연다.`}>
        <table className="dv-mt">
          <caption className="sr-only">종목별 월별 배당금, {taxL}, 마지막 {AHEAD}개월은 예상</caption>
          <colgroup><col style={{ width: GC.nm }} />{months.map((m) => <col key={m} />)}<col style={{ width: GC.tot }} /></colgroup>
          <thead ref={hm.ref}>
            <tr>
              <th scope="col" className="dv-mt-nm">{sortBtn("name", "종목")}</th>
              {months.map((m, k) => (
                <th key={m} scope="col" data-mo={k} className={`cl-num${colCls(k)}${hmI === k || (xk && xk.c === k) ? " dv-xh" : ""}`}>
                  <span aria-hidden="true">{mhead(m, k)}</span><span className="sr-only">{mlab(m)}{k >= nP ? " 예상" : ""}</span>
                </th>
              ))}
              <th scope="col" className="dv-mt-tot">{sortBtn("tot", period === "ytd" ? "올해 합계" : "12개월 합계")}</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r, ri) => (
              <tr key={r.code} className={`${r.rest ? "dv-rest" : ""}${xk && xk.r === ri ? " dv-xr" : ""}`}>
                <th scope="row" className="dv-mt-nm">
                  {r.rest ? <span className="dv-nmt">{r.name}</span>
                    : <button type="button" className="dv-nmb" aria-haspopup="dialog" onClick={(e) => open(r.code, e.currentTarget)}><span className="dv-nmt">{shortNm(r.name)}</span>{r.cur !== "KRW" && <span className="dv-tag">{r.cur}</span>}</button>}
                </th>
                {months.map((m, k) => {
                  const a = rowAmt(r, k, nP), c = r.rest ? null : cellAt(r, k, nP);
                  const fut = k >= nP, on = hk && hk.r === ri && hk.c === k;
                  const held = r.rest || (fut ? r.held : c.held);
                  let inner;
                  if (a > 0) {
                    const up = !fut && c && c.up;
                    const kind = fut ? (r.rest ? "e" : c.kind) : null;
                    inner = (<>
                      <span aria-hidden="true" className={fut ? `dv-xv dv-xv-${kind}` : undefined}>{up && <span className="dv-upg">↑</span>}{cellK(a)}</span>
                      <span className="sr-only">{wonU(a)}{up ? ", 분배금 인상" : ""}{fut ? `, 예상${r.rest ? "" : kind === "a" ? " 공시" : " 추정"}` : ""}</span>
                    </>);
                  } else if (fut) inner = <span className="sr-only">예상 없음</span>;
                  else inner = held ? <><span aria-hidden="true" className="dv-dot">·</span><span className="sr-only">지급 없음</span></> : <span className="sr-only">보유 안 함</span>;
                  return <td key={m} data-cell={ri * 100 + k} className={`cl-num${a > 0 && !fut ? " dv-rv" : ""}${colCls(k)}${on ? " dv-con" : ""}`}>{inner}</td>;
                })}
                <td className="dv-mt-tot cl-num">{manK(r.tot)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="sr-only" aria-live="polite">{live}</div>
      {hk && shown[hk.r] && <Tip anchor={() => cellEl(hk.r, hk.c)?.getBoundingClientRect() || null} place="beside" frame="C"><CellTip r={shown[hk.r]} k={hk.c} M={M} taxL={taxL} period={period} /></Tip>}
      {hmI >= 0 && <Tip anchor={() => hm.host.current?.querySelector(`[data-mo="${hmI}"]`)?.getBoundingClientRect() || null} place="below" frame="C">
        <HeadTip k={hmI} M={M} rows={M.rowsAll} taxL={taxL} cur={cur} /></Tip>}
    </div>
  );
}

/* ── 안 C 월별 표(건 단위, 접기) ── */
function Ledger({ M, other, d2, taxL, tax, linkIn, openSet, setOpenSet }) {
  const oRow = new Map((other?.rows || []).map((r) => [r.code, r]));
  const { months, nP } = M;
  const items = (k) => M.rowsAll.map((r) => {
    const c = cellAt(r, k, nP); if (!c || !c.amt) return null;
    const o = oRow.get(r.code), oc = o ? cellAt(o, k, nP) : null, ov = oc ? oc.amt || 0 : c.amt;
    return { r, c, pre: tax === "pre" ? c.amt : ov, post: tax === "pre" ? ov : c.amt, fut: k >= nP };
  }).filter(Boolean).sort((a, b) => b.pre - a.pre);
  const chev = <svg className="dv-cv" viewBox="0 0 10 10" aria-hidden="true"><path d="M3 1.5 6.5 5 3 8.5" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>;
  const flip = (ym) => setOpenSet((s) => { const n = new Set(s); if (n.has(ym)) n.delete(ym); else n.add(ym); return n; });
  const group = (k) => {
    const ym = months[k], list = items(k), on = openSet.has(ym);
    const v = list.reduce((a, x) => a + (tax === "pre" ? x.pre : x.post), 0);
    const sm = list.length ? `${list.length}건 · 최대 ${shortNm(list[0].r.name)}` : "지급 없음";
    return (
      <Fragment key={ym}>
        <tr className="dv-gh"><td colSpan={6}>
          <button type="button" className={`dv-grp${linkIn === ym ? " dv-mo-link" : ""}`} aria-expanded={on} disabled={!list.length} onClick={() => flip(ym)}>
            {chev}<span className="dv-mo">{mlab(ym)}{k === nP - 1 ? " · 이번 달" : ""}</span><span className="dv-sm">{sm}</span><span className="dv-v cl-num">{v ? `${manK(v)} ${taxL}` : ""}</span>
          </button>
        </td></tr>
        {on && list.map((x) => (
          <tr key={x.r.code} className={`dv-lrow${x.fut ? " dv-lrowx" : ""}`}>
            <td>{x.r.name}{x.r.cur !== "KRW" && <span className="dv-tag">{x.r.cur}</span>}</td>
            <td className="dv-mu">{x.r.sc.map((s) => SCOPE_NAME[s] || s).join(" · ") || "—"}</td>
            <td className="dv-n cl-num">{x.fut ? "—" : dpsF(x.c.dps, x.r.cur)}</td>
            <td className="dv-n cl-num">{won(x.pre)}</td>
            <td className="dv-n cl-num">{d2 || !x.fut ? won(x.post) : "—"}</td>
            <td>{x.fut ? <span className="dv-st-tag"><i className={`dv-sw dv-xk dv-xk-${x.c.kind}`} />{x.c.kind === "a" ? "공시" : "추정"}</span>
              : x.c.up ? <span className="dv-st-tag"><span className="dv-upg">↑</span>받음 · 인상</span> : "받음"}</td>
          </tr>
        ))}
      </Fragment>
    );
  };
  const fut = []; for (let k = nP; k < months.length; k++) fut.push(group(k));
  const past = []; for (let k = nP - 1; k >= 0; k--) past.push(group(k));
  return (
    <div className="dv-ldg">
      <table className="dv-lt">
        <caption className="sr-only">월별 배당 지급 건(원), 세전과 세후</caption>
        <colgroup><col /><col style={{ width: 140 }} /><col style={{ width: 84 }} /><col style={{ width: 92 }} /><col style={{ width: 92 }} /><col style={{ width: 100 }} /></colgroup>
        <thead><tr><th scope="col">종목</th><th scope="col">계좌</th><th scope="col" className="dv-n">주당</th><th scope="col" className="dv-n">세전</th><th scope="col" className="dv-n">세후</th><th scope="col">상태</th></tr></thead>
        <tbody>
          <tr className="dv-sec"><td colSpan={6}>예정 · 앞으로 {M.fm.length}개월 · 가까운 지급 예정만</td></tr>
          {fut}
          <tr className="dv-sec"><td colSpan={6}>받음 · {mspan(M.pm[0], M.pm.at(-1))}</td></tr>
          {past}
        </tbody>
      </table>
    </div>
  );
}

const CUR_ITEMS = [["all", "전체"], ["KRW", "원화"], ["USD", "외화"]];
const MX_ITEMS = [["ttm", "12개월"], ["ytd", "올해"]];
function Pills({ items, value, onChange, label }) {
  return (
    <div className="dv-pills" role="group" aria-label={label}>
      {items.map(([k, l]) => <button key={k} type="button" aria-pressed={k === value} onClick={() => onChange(k)}>{l}</button>)}
    </div>
  );
}

export default function DivHistory({ scope, tax, mx, setQ, d, linkIn, onLink }) {
  const period = mx === "ytd" ? "ytd" : "ttm";
  const taxL = tax === "post" ? "세후" : "세전";
  const otax = tax === "post" ? "pre" : "post";
  const [view, setView] = useState("amt"); // amt 금액 표(본문) · bar 막대(보조) · case 건별(보조)
  const [cur, setCur] = useState("all");
  const [sort, setSort] = useState("tot");
  const [all, setAll] = useState(false);
  const [openSet, setOpenSet] = useState(null);
  const open = useOpenItem();
  const q = useMatrix(scope, tax, period);
  const qo = useMatrix(scope, otax, period, view === "case");
  const d2q = useDividends(scope, otax, { enabled: view === "case" });
  const M = useMemo(() => {
    const base = model(q.data?.available === false ? null : q.data, d);
    let rows = base.rows;
    if (cur === "KRW") rows = rows.filter((r) => r.cur === "KRW");
    if (cur === "USD") rows = rows.filter((r) => r.cur !== "KRW");
    const cmp = {
      tot: (a, b) => b.tot - a.tot,
      next: (a, b) => (a.ni < 0) - (b.ni < 0) || a.ni - b.ni || (b.nx?.amt || 0) - (a.nx?.amt || 0),
      name: (a, b) => a.name.localeCompare(b.name, "ko"),
    }[sort];
    rows = rows.slice().sort(cmp);
    return { ...base, rows, rowsAll: rows };
  }, [q.data, d, cur, sort]);
  const other = useMemo(() => (view === "case" && qo.data ? model(qo.data, d2q.data || d) : null), [view, qo.data, d2q.data, d]);
  const shown = useMemo(() => topRest(M.rows, all), [M.rows, all]);
  const os = openSet || new Set(M.nP ? [M.months[M.nP], M.months[M.nP - 1]] : []);
  const linkOk = linkIn && M.months.includes(linkIn);
  const grow = view === "case" || (all && M.rows.length > 8);
  const sub = M.nP ? (view === "case" ? `${mspan(M.pm[0], M.fm.at(-1))} · 건 단위 · 날짜 없음, 금액 순` : `${mspan(M.pm[0], M.pm.at(-1))} 받음 · ${mspan(M.fm[0], M.fm.at(-1))} 예상 · ${taxL}`) : "";
  const body = () => {
    if (q.isLoading) return <Skeleton h={226} className="dv-mt8" />;
    if (q.isError) return <CardError what="지급 내역" q={q} h={226} className="dv-mt8" />;
    if (!M.rows.length) return <EmptyState h={226} title={cur === "USD" ? "외화 배당 없음" : "받은 배당 없음"} body={cur === "USD" ? "이 묶음에는 외화 배당 종목이 없다." : "증권사 배당 내역 적재가 켜지면 다음 날부터 나타난다."} />;
    if (view === "case") return <Ledger M={M} other={other} d2={!!d2q.data} taxL={taxL} tax={tax} linkIn={linkOk ? linkIn : null} openSet={os} setOpenSet={(f) => setOpenSet(f(os))} />;
    const P = { M, shown, period, taxL, cur, sort, setSort, linkIn: linkOk ? linkIn : null, onLink, open };
    return view === "bar" ? <Strip {...P} /> : <AmtGrid {...P} />;
  };
  const ready = !q.isLoading && !q.isError && M.rows.length > 0;
  return (
    <section className={`dv-card c1-12${grow ? "" : " dv-h300"}${linkOk ? " cl-link" : ""}`} aria-labelledby="dv-hm-h">
      {linkOk && <span className="cl-cue">같은 달 지급 내역</span>}
      <div className="dv-ch">
        <h2 id="dv-hm-h">지급 내역</h2>
        <span className="dv-sub cl-num">{sub}</span>
        <div className="dv-r">
          <Pills items={CUR_ITEMS} value={cur} onChange={setCur} label="통화" />
          <Pills items={MX_ITEMS} value={period} onChange={(k) => setQ({ mx: k === "ttm" ? null : k })} label="지급 내역 기간" />
        </div>
      </div>
      {body()}
      {ready && (view === "case" ? (
        <div className="dv-hlg">
          <span><i className="dv-sw dv-xk dv-xk-a" />공시</span><span><i className="dv-sw dv-xk dv-xk-e" />추정</span>
          <span><span className="dv-upg">↑</span>분배금 인상</span><span>세전 · 세후 함께</span><span>금액 순</span>
          <span className="dv-r">
            <button type="button" className="dv-lnk" onClick={() => setOpenSet(os.size >= M.months.length ? new Set() : new Set(M.months))}>{os.size >= M.months.length ? "모두 접기" : "모두 펼치기"}</button>
            <button type="button" className="dv-lnk" onClick={() => setView("amt")}>금액으로 보기</button>
          </span>
        </div>
      ) : view === "bar" ? (
        <div className="dv-hlg">
          <span aria-hidden="true"><i className="dv-sw" style={{ background: "var(--series-primary)", width: 7 }} />받음</span>
          <span aria-hidden="true"><svg width="16" height="10"><line x1="0" x2="16" y1="9.5" y2="9.5" className="dv-trk" /></svg>보유 기간</span>
          <span aria-hidden="true"><i className="dv-sw dv-xk dv-xk-a" style={{ width: 7 }} />공시 예상</span>
          <span aria-hidden="true"><i className="dv-sw dv-xk dv-xk-e" style={{ width: 7 }} />추정 예상</span>
          <span aria-hidden="true"><span className="dv-upg">↑</span>분배금 인상</span>
          <span className="dv-lg-n" aria-hidden="true">막대 높이는 행마다 최대 지급 기준</span>
          <span className="dv-r">
            {M.rows.length > 8 && <button type="button" className="dv-lnk" aria-expanded={all} onClick={() => setAll((v) => !v)}>{all ? "상위 7종목만" : `전 종목 ${M.rows.length}`}</button>}
            <button type="button" className="dv-lnk" onClick={() => setView("amt")}>금액으로 보기</button>
            <button type="button" className="dv-lnk" onClick={() => setView("case")}>건별로 보기</button>
          </span>
        </div>
      ) : (
        <div className="dv-hlg">
          <span aria-hidden="true"><i className="dv-sw dv-xk dv-xk-a" />예상 · 공시</span>
          <span aria-hidden="true"><i className="dv-sw dv-xk dv-xk-e" />예상 · 추정</span>
          <span aria-hidden="true"><span className="dv-upg">↑</span>분배금 인상</span>
          <span aria-hidden="true"><span className="dv-dot">·</span>지급 없음</span>
          <span className="dv-lg-n" aria-hidden="true">원 단위 · 배당률은 툴팁</span>
          <span className="dv-r">
            {M.rows.length > 8 && <button type="button" className="dv-lnk" aria-expanded={all} onClick={() => setAll((v) => !v)}>{all ? "상위 7종목만" : `전 종목 ${M.rows.length}`}</button>}
            <button type="button" className="dv-lnk" onClick={() => setView("bar")}>막대로 보기</button>
            <button type="button" className="dv-lnk" onClick={() => setView("case")}>건별로 보기</button>
          </span>
        </div>
      ))}
    </section>
  );
}
