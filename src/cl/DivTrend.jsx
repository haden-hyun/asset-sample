/*
 * 배당 추이 D-03 — proposals/dividend-trend 안 A '막대 정돈'(2026-12-17) + proposals/dividend-v3 안 1 '모두 쌓기' + proposals/dividend-v4 D1–D4(2026-12-18 결정).
 * 머리(+ 오른쪽 범례) 24 · 8 · 요약 줄 40 · 10 · 플롯 184(x 라벨 20 포함) = 카드 300.
 * 막대 15 = 받음 12(이번 달 포함) + 예상 3(monthly 의 projected 앞 3개), 띠 폭 56%(최대 28).
 * 범위 전체: 계좌별 누적(아래 → 위 ISA · 위탁 · 연금저축 · 퇴직연금, 조각 사이 2px 틈, 맨 위 조각 윗모서리 r3). 받음 = 배당 전용 계좌 색 --div-acc-1…4(P1 톤 맞춤 — 계좌 토큰 --a-* 와 색상은 같고 채도 · 명도만 맞춤),
 *   예상 · 이번 달 남은 예정 = 같은 색 28% on surface + 막대 외곽선 --body 1.25px.
 * 입체(D3): 받은 조각 위에 바탕 쪽 음영(--ink, 라이트 위 0 → 아래 .14 · 다크 위 .12 → 아래 0). 윗변(값 가장자리) 대비를 깎는 광택 · 하이라이트 · 그림자는 쓰지 않는다.
 * 계좌 하나: 받음 `--accent-fill` 단색(윗모서리 r3 + 같은 음영) · 예상 = 예상 면 + accent 1.25px 외곽선.
 * 1년 전 같은 달 눈금(--ink 2px) = 그 달 1년 전 받음이 응답에 있을 때만(지금 API = 예상 3달).
 * 요약 줄: 올해 받음 · 올해 예상(달력 연도) · 다음 3개월 예상 vs 작년 같은 3개월(받음).
 * hover: 달 열 = 데이터 마크(틀 C, 막대 위 고정, 머무름 200ms · 이웃 즉시 · 키보드 0ms). 연동 250ms 뒤 → 지급 내역 같은 달 열(onLink).
 * 역연동: 지급 내역 달 머리 → 이 카드 그 달 막대 링 + 카드 링 `같은 달 합계`(linkIn).
 */
import { useCallback, useMemo, useState } from "react";
import { InfoTip } from "./parts.jsx";
import { Tip, TipHead, TipHero, TipNote, TipRow, useMarkHost } from "./tip.jsx";
import { SCOPE_NAME, addM, isProj, man1u, manK, mlab, mspan, niceTop, pctS, summary, valOf, wonU, useWidth } from "./divFmt.js";

const STACK = [["ISA", "div-acc-1"], ["BROKERAGE", "div-acc-2"], ["PENSION_SAVINGS", "div-acc-3"], ["RETIREMENT", "div-acc-4"]];
const GAP = 2, RAD = 3;
const AHEAD = 3;
const H = 184, L = 44, T = 18, B = 20, PH = H - T - B;

/** 위쪽 둥근 막대(반경 RAD — 평평한 윗변 = 값 높이, 모서리는 막대 안쪽으로 깎임). r = 0 이면 사각 */
function barPath(x, y, w, h, rad = RAD) {
  const r = Math.min(rad, h / 2, w / 2), b = y + h;
  return `M${x},${b}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${b}Z`;
}
const xLab = (m, every) => { const mo = +m.slice(5, 7); return mo === 1 ? `${m.slice(2, 4)}년 1월` : mo % every === 1 % every ? `${mo}월` : ""; };


export default function DivTrend({ d, tax, scope, top, stale, onLink, linkIn }) {
  const ms = useMemo(() => { const all = d.monthly || [], k = all.findIndex(isProj); return k < 0 ? all : all.slice(0, k + AHEAD); }, [d]);
  // 범위 전체면 계좌별 누적 — 15개월 안에 값이 있는 계좌만
  const stack = useMemo(() => { const st = scope === "all" ? STACK.filter(([k]) => ms.some((x) => (x.by_scope?.[k] || 0) + (x.pending_by_scope?.[k] || 0) > 0)) : []; return st.length ? st : null; }, [scope, ms]); // 값 있는 계좌가 없으면 단색
  const byM = useMemo(() => Object.fromEntries(ms.map((x) => [x.month, x])), [ms]);
  const s = useMemo(() => summary(d.monthly || [], d.as_of || d.ref_date), [d]); // 올해 예상은 전체 응답, 그리기만 15개월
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
    const y = (v) => T + PH - (v / tp) * PH, band = (W - L) / n, bw = Math.min(28, band * 0.56);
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
        {stack && stack.map(([k, c]) => { const a = (x.by_scope?.[k] || 0) + (x.pending_by_scope?.[k] || 0); return a > 0 && <TipRow key={k} k={<><i className="dv-tsw" style={{ background: `var(--${c})` }} />{SCOPE_NAME[k]}</>}>{manK(a)} · {Math.round((a / v) * 100)}%</TipRow>; })}
        {!isProj(x) && tp && <TipRow k="종목">{tp.list.length ? `${tp.list[0][0].length > 12 ? `${tp.list[0][0].slice(0, 11)}…` : tp.list[0][0]} ${manK(tp.list[0][1])}${tp.list.length > 1 ? ` 외 ${tp.list.length - 1}` : ""}` : "—"}</TipRow>}
        <TipNote>{isProj(x) ? `예상은 지금 보유 수량 × 작년 같은 달 주당 배당이다${stack ? "(계좌별 같은 식)" : ""}. 1년 전과의 차이는 보유 수량 변화다.`
          : x.kind === "current" ? `이번 달은 받은 몫${x.pending_krw ? `과 남은 예정 ${manK(x.pending_krw)}` : ""}을 함께 그린다.`
            : "받은 날 기준이다."}</TipNote>
      </>
    );
  };

  /** 계좌별 누적 조각(아래 → 위). 위 조각 밑에 2px 틈(맨 위 윗변 = 값 높이 그대로), 맨 위 조각 윗모서리 r3.
   *  예상 몫(예상 달 전부 · 이번 달 남은 예정) = 같은 색 28% 면 + 그 몫 전체 외곽선 --body. 받은 조각 위 바탕 쪽 음영 */
  const stacked = (x, bx, proj, t0, pend) => {
    const segs = [];
    stack.forEach(([k, c]) => { const v = x.by_scope?.[k] || 0; if (v > 0) segs.push({ k, c, v, exp: proj }); });
    if (!proj) stack.forEach(([k, c]) => { const v = x.pending_by_scope?.[k] || 0; if (v > 0) segs.push({ k, c, v, exp: true }); });
    let base = g.y(0), recvTop = null;
    const out = segs.map((sg, j) => {
      const h = g.y(0) - g.y(sg.v), tp = base - h, hh = Math.max(1, h - (j ? GAP : 0));
      base = tp;
      if (!sg.exp) recvTop = tp;
      return <path key={`${sg.k}${sg.exp ? "p" : ""}`} className={sg.exp ? "dv-sk-p" : undefined} d={barPath(bx, tp, g.bw, hh, j === segs.length - 1 ? RAD : 0)} style={{ "--k": `var(--${sg.c})` }} fill={sg.exp ? undefined : `var(--${sg.c})`} />;
    });
    if (recvTop != null) out.push(<path key="sh" className="dv-shade" d={barPath(bx, recvTop, g.bw, g.y(0) - recvTop, segs.every((z) => !z.exp) ? RAD : 0)} />);
    const ev = proj ? t0 : pend;
    if (ev > 0) { const top = g.y(proj ? t0 : t0 + pend), h = g.y(0) - g.y(ev); out.push(<path key="o" className="dv-sk-o" d={barPath(bx + 0.625, top + 0.625, g.bw - 1.25, Math.max(0.5, h - 1.25), RAD - 0.5)} />); }
    return out;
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
          {stack ? (<>
            {stack.map(([k, c]) => <span key={k}><i style={{ background: `var(--${c})` }} />{SCOPE_NAME[k]}</span>)}
            <span><i className="dv-k-pn" />예상(옅은 면)</span>
          </>) : (<>
            <span><i className="dv-k-rv" />받음</span>
            <span><i className="dv-k-pj" />예상</span>
          </>)}
          {hasGhost && <span><i className="dv-k-gh" />1년 전 같은 달</span>}
        </span>
      </div>
      <div className="dv-sum">
        <div className="dv-f"><span className="dv-k">올해 받음</span><span className="dv-v"><b className="cl-num">{manK(s.rY)}</b>{s.last && <span className="cl-num">1–{+s.last.slice(5, 7)}월</span>}</span></div>
        <div className="dv-f"><span className="dv-k">올해 예상</span><span className="dv-v"><b className="cl-num">{manK(s.rY + s.pY)}</b>{s.last && +s.last.slice(5, 7) < 12 && <span className="cl-num">{+s.last.slice(5, 7) + 1}–12월 예상 {manK(s.pY)} 포함</span>}</span></div>
        <div className="dv-f"><span className="dv-k">다음 3개월 예상<InfoTip term="divNext3" /></span><span className="dv-v"><b className="cl-num">{manK(s.ntm)}</b>{s.ly != null && <span className="cl-num">작년 같은 3개월 {manK(s.ly)} 대비 <em>{pctS(s.ntm, s.ly)}</em></span>}</span></div>
      </div>
      <div className="dv-plot" ref={wrap}>
        <div className="dv-host" ref={mk.ref} tabIndex={0} role="group" onKeyDown={onKeyDown} onFocus={onFocus} onBlur={onBlur}
          aria-label={`배당 추이, ${taxL}${stack ? ", 계좌별 쌓기" : ""}, 올해 받음 ${wonU(s.rY)}, 올해 예상 ${wonU(s.rY + s.pY)}, 다음 3개월 예상 ${wonU(s.ntm)}${s.ly != null ? `, 작년 같은 3개월 받음 ${wonU(s.ly)}` : ""}`} aria-description="화살표 달 이동">
          {g && (
            <svg width={W} height={H} aria-hidden="true" className="dv-svg">
              <defs><linearGradient id="dv-shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" className="dv-shd0" /><stop offset="1" className="dv-shd1" /></linearGradient></defs>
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
                    {stack ? stacked(x, bx, proj, t0, pend)
                      : proj ? (t0 > 0 && <path className="dv-pj" d={barPath(bx + 0.625, g.y(t0) + 0.625, g.bw - 1.25, Math.max(2, g.y(0) - g.y(t0)) - 0.625)} />)
                      : (<>
                        {t0 > 0 && (() => { const hh = Math.max(2, g.y(0) - g.y(t0)), d = barPath(bx, g.y(0) - hh, g.bw, hh, pend ? 0 : RAD); return <><path className="dv-rv" d={d} /><path className="dv-shade" d={d} /></>; })()}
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
