/*
 * 배당 추이 D-03 — proposals/dividend-trend 권장 A '막대 정돈'(2026-12-17 결정). charts.js divBars 를 쓰지 않는다(광택 · 그라데이션 · 쌓기 없음).
 * 머리(+ 오른쪽 범례) 24 · 8 · 요약 줄 40 · 10 · 플롯 184(x 라벨 20 포함) = 카드 300.
 * 막대 24: 받음 `--accent-fill` 단색(위 반경 2) · 예상 = accent 12% on surface 면 + accent 1.25px 외곽선 · 이번 달 남은 예정 = 같은 외곽선 조각.
 * 1년 전 같은 달 눈금(--ink 2px) = 그 달 1년 전 받음이 응답에 있을 때만(지금 API = 예상 12달. 받음 24개월은 API 요청 중).
 * 요약 줄: 올해 받음 · 올해 예상(달력 연도) · 다음 12개월 예상(projected 합) vs 지난 12개월.
 * hover: 달 열 = 데이터 마크(틀 C, 막대 위 고정, 머무름 200ms · 이웃 즉시 · 키보드 0ms). 연동 250ms 뒤 → 지급 내역 같은 달 열(onLink).
 * 역연동: 지급 내역 달 머리 → 이 카드 그 달 막대 링 + 카드 링 `같은 달 합계`(linkIn).
 */
import { useCallback, useMemo, useState } from "react";
import { InfoTip } from "./parts.jsx";
import { Tip, TipHead, TipHero, TipNote, TipRow, useMarkHost } from "./tip.jsx";
import { SCOPE_NAME, addM, isProj, man1u, manK, mlab, mspan, niceTop, pctS, valOf, wonU, useWidth } from "./divFmt.js";

const STACK = ["ISA", "BROKERAGE", "PENSION_SAVINGS", "RETIREMENT"];
const H = 184, L = 44, T = 18, B = 20, PH = H - T - B;

/** 위쪽 둥근 막대(반경 2, 높이 < 4 면 사각) */
function barPath(x, y, w, h) {
  const r = Math.min(2, h / 2, w / 2), b = y + h;
  return `M${x},${b}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${b}Z`;
}
const xLab = (m, every) => { const mo = +m.slice(5, 7); return mo === 1 ? `${m.slice(2, 4)}년 1월` : mo % every === 1 % every ? `${mo}월` : ""; };

/** 요약 줄 값: 올해 받음 · 올해 예상 · 다음 12개월 예상(지난 12개월 대비) */
function summary(ms, asOf) {
  const yr = String(asOf).slice(0, 4);
  const recvY = ms.filter((x) => x.month.startsWith(yr) && !isProj(x)), projY = ms.filter((x) => x.month.startsWith(yr) && isProj(x));
  const rY = recvY.reduce((a, x) => a + (x.total_krw || 0), 0);
  const pY = projY.reduce((a, x) => a + valOf(x), 0) + recvY.reduce((a, x) => a + (x.pending_krw || 0), 0);
  const ttm = ms.filter((x) => !isProj(x)).reduce((a, x) => a + (x.total_krw || 0), 0);
  const ntm = ms.filter(isProj).reduce((a, x) => a + (x.total_krw || 0), 0);
  return { yr, rY, pY, last: recvY.at(-1)?.month, ttm, ntm };
}

export default function DivTrend({ d, tax, scope, top, stale, onLink, linkIn }) {
  const ms = useMemo(() => d.monthly || [], [d]);
  const byM = useMemo(() => Object.fromEntries(ms.map((x) => [x.month, x])), [ms]);
  const s = useMemo(() => summary(ms, d.as_of || d.ref_date), [ms, d]);
  const taxL = tax === "post" ? "세후" : "세전";
  const [wrap, W] = useWidth();
  const n = ms.length;
  // 1년 전 같은 달 받음(응답 안에 있을 때만 — 지금 API 는 받음 12개월이라 예상 달만)
  const ghost = (x) => { const p = byM[addM(x.month, -12)]; return p && !isProj(p) ? valOf(p) : null; };
  const g = useMemo(() => {
    if (!W || !n) return null;
    const vals = ms.map(valOf), gv = ms.map(ghost);
    const max = Math.max(1, ...vals, ...gv.map((v) => v || 0));
    let { step, top: tp } = niceTop(max, 3);
    if (max > tp * (1 - 16 / PH)) tp = max / (1 - 16 / PH); // 최댓값 라벨 자리
    const y = (v) => T + PH - (v / tp) * PH, band = (W - L) / n, bw = Math.min(22, band * 0.64);
    const ticks = []; for (let v = 0; v <= tp + 0.5; v += step) ticks.push(v);
    const ci = ms.findIndex((x) => x.kind === "current");
    const iR = vals.reduce((a, v, i) => (!isProj(ms[i]) && v > vals[a] ? i : a), 0);
    const iP = vals.reduce((a, v, i) => (isProj(ms[i]) && (a < 0 || v > vals[a]) ? i : a), -1);
    return { vals, gv, y, band, bw, ticks, ci, iR, iP, cx: (i) => L + band * i + band / 2 };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [W, ms, byM]);

  // hover · 키보드
  const [cur, setCur] = useState(-1);
  const [live, setLive] = useState("");
  const kindOf = (x) => (isProj(x) ? "예상" : x.kind === "current" ? "이번 달" : "받음");
  const mk = useMarkHost("data-col", { link: (i) => onLink?.(ms[i]?.month || null), unlink: () => onLink?.(null) });
  const go = useCallback((i) => {
    setCur(i);
    if (i < 0) { onLink?.(null); return; }
    const x = ms[i];
    setLive(`${mlab(x.month)} ${kindOf(x)} ${wonU(valOf(x))}`);
    onLink?.(x.month); // 키보드는 즉시
  }, [ms, onLink]);
  const onKeyDown = (e) => {
    if (!n) return;
    const c = cur < 0 ? n - 1 : cur;
    const to = { ArrowRight: c + 1, ArrowLeft: c - 1, Home: 0, End: n - 1 }[e.key];
    if (e.key === "Escape") { go(-1); return; }
    if (to == null) return;
    e.preventDefault();
    go(Math.max(0, Math.min(n - 1, to)));
  };
  const onFocus = (e) => { if (e.currentTarget.matches(":focus-visible") && cur < 0) go(n - 1); };
  const onBlur = () => { if (cur >= 0) go(-1); };
  const ti = mk.hov ? mk.hov.i : cur;
  const anchor = () => {
    const el = mk.host.current;
    if (!el || !g || ti < 0) return null;
    const r = el.getBoundingClientRect(), x = r.left + L + g.band * ti;
    const tp = Math.min(g.y(g.vals[ti]), g.gv[ti] ? g.y(g.gv[ti]) : 1e9, T + PH - 2);
    return { left: x, right: x + g.band, top: r.top + tp, bottom: r.top + tp + 10, width: g.band, height: 10 };
  };
  const linkI = linkIn ? ms.findIndex((x) => x.month === linkIn) : -1;

  const tip = (i) => {
    const x = ms[i], v = valOf(x), pv = ghost(x);
    const tp = top?.[x.month];
    return (
      <>
        <TipHead chip={taxL}>{mlab(x.month)}</TipHead>
        <TipHero side={kindOf(x)}>{v ? man1u(v) : "0원"}</TipHero>
        <TipRow k="1년 전">{pv != null ? `${manK(pv)} → ${manK(v)} · ${pctS(v, pv)}` : "기록 없음"}</TipRow>
        {scope === "all" && <TipRow k="묶음">{STACK.filter((k) => x.by_scope?.[k]).map((k) => `${SCOPE_NAME[k]} ${manK(x.by_scope[k])}`).join(" · ") || "—"}</TipRow>}
        {!isProj(x) && tp && <TipRow k="종목">{tp.list.length ? `${tp.list[0][0].length > 12 ? `${tp.list[0][0].slice(0, 11)}…` : tp.list[0][0]} ${manK(tp.list[0][1])}${tp.list.length > 1 ? ` 외 ${tp.list.length - 1}` : ""}` : "—"}</TipRow>}
        <TipNote>{isProj(x) ? "예상은 지금 보유 수량 × 작년 같은 달 주당 배당이다. 1년 전과의 차이는 보유 수량 변화다."
          : x.kind === "current" ? `이번 달은 받은 몫${x.pending_krw ? `과 남은 예정 ${manK(x.pending_krw)}` : ""}을 함께 그린다.`
            : "받은 날 기준이다. 1년 전 받음은 API 확장(받음 24개월) 뒤 나온다."}</TipNote>
      </>
    );
  };

  const first = ms[0]?.month, last = ms.at(-1)?.month;
  const hasGhost = ms.some((x) => ghost(x) != null);
  return (
    <section className={`dv-card dv-h300 c1-8${linkI >= 0 ? " cl-link" : ""}`} aria-labelledby="dv-tr-h">
      {linkI >= 0 && <span className="cl-cue">같은 달 합계</span>}
      <div className="dv-ch">
        <h2 id="dv-tr-h">배당 추이</h2>
        {first && <span className="dv-sub cl-num">{mspan(first, last)} · {taxL}</span>}
        {stale > 0 && <span className="dv-qm"><span aria-hidden="true">◐</span> 지연 {stale}일</span>}
        <span className="dv-lgd" aria-hidden="true">
          <span><i className="dv-k-rv" />받음</span>
          <span><i className="dv-k-pj" />예상</span>
          {hasGhost && <span><i className="dv-k-gh" />1년 전 같은 달</span>}
        </span>
      </div>
      <div className="dv-sum">
        <div className="dv-f"><span className="dv-k">올해 받음</span><span className="dv-v"><b className="cl-num">{manK(s.rY)}</b>{s.last && <span className="cl-num">1–{+s.last.slice(5, 7)}월</span>}</span></div>
        <div className="dv-f"><span className="dv-k">올해 예상</span><span className="dv-v"><b className="cl-num">{manK(s.rY + s.pY)}</b>{s.last && +s.last.slice(5, 7) < 12 && <span className="cl-num">{+s.last.slice(5, 7) + 1}–12월 예상 {manK(s.pY)} 포함</span>}</span></div>
        <div className="dv-f"><span className="dv-k">다음 12개월 예상<InfoTip term="divNext12" /></span><span className="dv-v"><b className="cl-num">{manK(s.ntm)}</b><span className="cl-num">지난 12개월 {manK(s.ttm)} 대비 <em>{pctS(s.ntm, s.ttm)}</em></span></span></div>
      </div>
      <div className="dv-plot" ref={wrap}>
        <div className="dv-host" ref={mk.ref} tabIndex={0} role="group" onKeyDown={onKeyDown} onFocus={onFocus} onBlur={onBlur}
          aria-label={`배당 추이 ${taxL}. 올해 받음 ${wonU(s.rY)}, 올해 예상 ${wonU(s.rY + s.pY)}, 다음 12개월 예상 ${wonU(s.ntm)}, 지난 12개월 받음 ${wonU(s.ttm)}. 화살표로 달마다 읽는다.`}>
          {g && (
            <svg width={W} height={H} aria-hidden="true" className="dv-svg">
              {g.ticks.map((v) => (
                <g key={v}>
                  <line className={v ? "dv-gl" : "dv-g0"} x1={L} x2={W} y1={g.y(v)} y2={g.y(v)} />
                  <text className="dv-ax" x={L - 8} y={g.y(v) + 4} textAnchor="end">{v ? manK(v) : "0"}</text>
                </g>
              ))}
              {g.ci >= 0 && g.ci < n - 1 && (() => { const dx = L + g.band * (g.ci + 1); return (
                <g><line className="dv-sep" x1={dx} x2={dx} y1={T - 14} y2={T + PH} />
                  <text className="dv-axu" x={dx - 6} y={T - 6} textAnchor="end">받음</text><text className="dv-axu" x={dx + 6} y={T - 6}>예상</text></g>); })()}
              {ms.map((x, i) => {
                const bx = g.cx(i) - g.bw / 2, v = g.vals[i], proj = isProj(x), gv = g.gv[i];
                const t0 = x.total_krw || 0, pend = proj ? 0 : x.pending_krw || 0;
                const lb = xLab(x.month, g.band < 22 ? 3 : 2);
                const on = ti === i || linkI === i;
                return (
                  <g key={x.month} data-col={i} className={`dv-col${on ? " hv-me" : ""}`}>
                    <rect className="dv-hit" x={L + g.band * i} y={T - 2} width={g.band} height={PH + 2} />
                    {proj ? (t0 > 0 && <path className="dv-pj" d={barPath(bx + 0.625, g.y(t0) + 0.625, g.bw - 1.25, Math.max(2, g.y(0) - g.y(t0)) - 0.625)} />)
                      : (<>
                        {t0 > 0 && <path className="dv-rv" d={pend ? `M${bx},${g.y(0)}V${g.y(t0)}H${bx + g.bw}V${g.y(0)}Z` : barPath(bx, g.y(0) - Math.max(2, g.y(0) - g.y(t0)), g.bw, Math.max(2, g.y(0) - g.y(t0)))} />}
                        {pend > 0 && <path className="dv-pj" d={barPath(bx + 0.625, g.y(t0 + pend) + 0.625, g.bw - 1.25, g.y(t0) - g.y(t0 + pend))} />}
                      </>)}
                    {gv != null && gv > 0 && <line className="dv-gh" x1={bx - 3} x2={bx + g.bw + 3} y1={g.y(gv)} y2={g.y(gv)} />}
                    {(i === g.iR || i === g.iP) && v > 0 && <text className={i === g.iR ? "dv-vl" : "dv-vlm"} x={g.cx(i)} y={Math.min(g.y(v), gv ? g.y(gv) : 1e9) - 6} textAnchor="middle">{manK(v)}</text>}
                    {linkI === i && <rect className="dv-lk" x={bx - 3} y={g.y(Math.max(v, gv || 0)) - 3} width={g.bw + 6} height={g.y(0) - g.y(Math.max(v, gv || 0)) + 3} rx="3" />}
                    {lb && <text className="dv-ax" x={g.cx(i)} y={H - 4} textAnchor="middle">{lb}</text>}
                  </g>
                );
              })}
            </svg>
          )}
        </div>
      </div>
      <div className="sr-only" aria-live="polite">{live}</div>
      <div className="sr-only">
        <table>
          <caption>배당 추이 월별 금액(원), {taxL}</caption>
          <thead><tr><th scope="col">달</th><th scope="col">금액</th><th scope="col">구분</th><th scope="col">1년 전 같은 달</th></tr></thead>
          <tbody>{ms.map((x) => { const pv = ghost(x); return <tr key={x.month}><th scope="row">{mlab(x.month)}</th><td>{wonU(valOf(x))}</td><td>{kindOf(x)}</td><td>{pv != null ? wonU(pv) : "기록 없음"}</td></tr>; })}</tbody>
        </table>
      </div>
      {ti >= 0 && ms[ti] && g && <Tip anchor={anchor} place="above" frame="C">{tip(ti)}</Tip>}
    </section>
  );
}
