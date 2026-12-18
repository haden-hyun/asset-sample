/*
 * 계획 3화면 — 목표(13-allocation.md: 보기 /allocation ↔ 편집 /allocation/settings, 메뉴 하나) · 납입 /allocation/contrib(15) · 리밸런싱 /allocation/rebal(16).
 * 화면 제목은 셸 헤더. 묶음은 목표 = 본문 카드 5장(보기 · 편집 모두) · 납입 · 리밸런싱 = 헤더 H-R1.
 * 이 파일 = 입구 + 목표 화면 틀(카드 5장 · 목표 없음 줄 · r3 두 칸 · 헤더 전환 버튼) + 보기 상태 r3. 편집 상태 r3 AllocSettings.jsx, 납입 · 리밸런싱 AllocPlan.jsx, 공용 alloc-parts.jsx.
 */
import { useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { HeadControls, useHeadSub } from "./Shell.jsx";
import { CardError, EmptyState, InfoTip, Skeleton } from "./parts.jsx";
import { TipBand, TipHead, TipHero, TipNote, TipRow } from "./tip.jsx";
import { ChevR, In, Out, Track, TrackAxis, fT, manU, nameOf, outCount, p1, pp1, useAllocData, useF, useRowNav, useScope, wonS } from "./alloc-parts.jsx";
import { Editor, EditorPlaceholder } from "./AllocSettings.jsx";
import { Contrib, Rebal } from "./AllocPlan.jsx";
import "./alloc.css";

/** 쏠림 `/concentration` 은 Concentration.jsx(12-concentration.md). App 이 여기서 가져가므로 다시 내보낸다 */
export { Concentration } from "./Concentration.jsx";

/** 목표 없음 줄 이름(13 §3.3) */
/** 묶음 평가 = 비중 분모(total_krw, 대기 현금 제외) + 대기 현금 */
const ev = (x) => (x.total_krw || 0) + (x.mode === "categories" ? x.cash_krw || 0 : 0);
/** 목표까지 되돌릴 금액(+매수 · −매도) = 목표 × total − 현재 금액 */
const toTgt = (d, c) => (c.target_ratio_pct / 100) * d.total_krw - c.current_amount_krw;
const moveTxt = (t) => (Math.round(Math.abs(t) / 1e3) ? `${t > 0 ? "매수" : "매도"} ${manU(t)}` : "0");

/** 1.1 관리 묶음 카드 5장(A-01 · A-08, h88) */
function ScopeCards({ managed, value, onPick }) {
  return (
    <div className="al-scs" role="group" aria-label="목표 관리 묶음">
      {managed.map((x) => {
        const o = outCount(x), n = x.categories.length;
        return (
          <button key={x.scope_code} type="button" className="al-sc" aria-pressed={x.scope_code === value} onClick={() => x.scope_code !== value && onPick(x.scope_code)}
            aria-label={`${nameOf(x)} ${wonS(ev(x))}원, ${o ? `범위 밖 ${o}` : "범위 안"}, 카테고리 ${n}`}>
            <span className="al-sc-top"><b>{nameOf(x)}</b><span className={`al-sc-st${o ? " o" : ""}`}>{o ? <><Out /> 범위 밖 {o}</> : <><In /> 범위 안</>}</span></span>
            <span className="al-sc-v">{manU(ev(x)).replace("만", "")}{manU(ev(x)).endsWith("만") && <span className="u">만</span>}</span>
            <span className="al-sc-s">카테고리 {n}{x.cash_krw > 0 ? ` · 대기 현금 ${manU(x.cash_krw)}` : ""}</span>
          </button>
        );
      })}
    </div>
  );
}

/** 트랙 행 · 범위 밖 목록 행 공용 툴팁(틀 B, 13 §3.6) */
function trackTip(d, c) {
  const o = c.in_band === false, t = toTgt(d, c);
  return (
    <>
      <TipHead chip={o ? "◆ 범위 밖" : "● 범위 안"}>{c.category_name}</TipHead>
      <TipHero side={`목표 ${fT(c.target_ratio_pct)} · ${pp1(c.current_ratio_pct - c.target_ratio_pct)}`}>{p1(c.current_ratio_pct)}</TipHero>
      <TipRow k="허용 범위" viz={<TipBand cur={c.current_ratio_pct} tg={c.target_ratio_pct} bd={c.band_pp} />}>{fT(c.target_ratio_pct - c.band_pp)}–{fT(c.target_ratio_pct + c.band_pp)}</TipRow>
      <TipRow k="금액">{manU(c.current_amount_krw)}</TipRow>
      <TipRow k="목표까지">{moveTxt(t)}</TipRow>
      <TipNote>허용 범위는 목표 비중의 25%와 5%p 중 작은 값이다.</TipNote>
    </>
  );
}
const trackSay = (c) => `${c.category_name}, 현재 ${p1(c.current_ratio_pct)}, 목표 ${fT(c.target_ratio_pct)}, 허용 ${fT(c.target_ratio_pct - c.band_pp)}에서 ${fT(c.target_ratio_pct + c.band_pp)}, ${c.in_band === false ? `범위 밖 ${pp1(c.current_ratio_pct - c.target_ratio_pct)}` : "범위 안"}`;

/** 3.1 목표 대비 트랙(c1–8, h360) + 3.2 범위 밖 요약 · CTA(c9–12) — 두 카드가 행 hover 로 서로 잇는다 */
function TrackPair({ d }) {
  const cats = d.categories, n = cats.length;
  const mx = Math.max(40, Math.ceil(Math.max(...cats.map((c) => Math.max(c.current_ratio_pct, c.target_ratio_pct + c.band_pp))) / 10) * 10);
  const F = useF(mx);
  const rh = Math.max(28, Math.min(44, Math.floor(224 / n)));
  const outs = cats.map((c, i) => ({ c, i })).filter((x) => x.c.in_band === false);
  const tk = useRowNav({ attr: "data-tk", n, tip: (i) => trackTip(d, cats[i]), say: (i) => trackSay(cats[i]), anchor: (h, i) => h.querySelector(`[data-tk="${i}"] .al-tk`) });
  const ol = useRowNav({ attr: "data-ol", n: outs.length, tip: (k) => trackTip(d, outs[k].c), say: (k) => trackSay(outs[k].c) });
  // 연동(250ms 뒤 · 키보드 즉시): 트랙 범위 밖 행 → 3.2 같은 행, 3.2 행 → 3.1 같은 행
  const olLinked = tk.act >= 0 ? outs.findIndex((x) => x.i === tk.act) : -1;
  const tkLinked = ol.act >= 0 ? outs[ol.act]?.i ?? -1 : -1;
  const rule = d.band_rule || "5/25";
  return (
    <>
      <section className={`al-card al-h360 c1-8${n > 8 ? " al-grow" : ""}`} aria-labelledby="al-tk-h">
        <div className="al-ch"><h2 id="al-tk-h">목표 대비</h2><span className="al-sub">{nameOf(d)} {manU(d.total_krw)} · 허용 {rule}</span><InfoTip term="band" /></div>
        <div className="al-tkh" aria-hidden="true"><span>카테고리</span><TrackAxis mx={mx} /><span>현재 / 목표</span></div>
        <div className="al-tkl al-host" {...tk.host} role="img" aria-label={`${nameOf(d)} 목표 대비, 카테고리 ${n}, 범위 밖 ${outs.length}`} aria-description="화살표 카테고리 이동">
          {tk.tip}
          {cats.map((c, i) => {
            const o = c.in_band === false;
            return (
              <div key={c.category_id} data-tk={i} style={{ height: rh }}
                className={`al-tkr${o ? " o" : ""}${tk.on(i) ? " hl" : ""}${tkLinked === i ? " cl-link" : ""}`}>
                {tkLinked === i && <span className="cl-cue">같은 카테고리</span>}
                <span className="al-tkn">{c.category_name}</span>
                <Track cur={c.current_ratio_pct} tgt={c.target_ratio_pct} band={c.band_pp} out={o} F={F} />
                <span className="al-tkv">{o && <Out />}<b>{p1(c.current_ratio_pct)}</b> / {fT(c.target_ratio_pct)}</span>
              </div>
            );
          })}
        </div>
        <div className="sh-sr" aria-live="polite">{tk.live}</div>
        <div className="al-a11">
          {d.cash_krw > 0 && <div>대기 현금(RP 등) <b>{manU(d.cash_krw)}</b> · 목표 밖, 비중 계산 제외 <InfoTip term="cash" /></div>}
          {d.unmapped_krw > 0.5 && <div>미분류 종목 <b>{manU(d.unmapped_krw)}</b> · 분모에 포함, 비중 합 100% 미만</div>}
        </div>
      </section>
      <section className="al-card al-oo c9-12" aria-labelledby="al-oo-h">
        <div className="al-ch"><h2 id="al-oo-h">범위 밖</h2><span className="al-sub">{nameOf(d)}</span></div>
        {outs.length ? (
          <>
            <div className="al-oo-big"><Out /><b>{outs.length}</b><span>카테고리 · 허용 {rule}</span></div>
            <div className="al-oo-dir">목표까지 {outs.map(({ c }, k) => { const t = toTgt(d, c); return <span key={c.category_id}>{k ? " · " : ""}{c.category_name} {t > 0 ? "매수" : "매도"} <b>{manU(t)}</b></span>; })}</div>
            <ul className="al-ool al-host" {...ol.host} aria-label="범위 밖 카테고리">
              {ol.tip}
              {outs.map(({ c }, k) => (
                <li key={c.category_id} data-ol={k} className={`${ol.on(k) ? "hl" : ""}${olLinked === k ? " cl-link" : ""}`}>
                  {olLinked === k && <span className="cl-cue">같은 범위 밖 항목</span>}
                  <span className="n1"><Out />{c.category_name}</span>
                  <span className="n2">{p1(c.current_ratio_pct)} · 목표 {fT(c.target_ratio_pct)}</span>
                  <span className="n3">{pp1(c.current_ratio_pct - c.target_ratio_pct)}</span>
                </li>
              ))}
            </ul>
            <div className="sh-sr" aria-live="polite">{ol.live}</div>
          </>
        ) : (
          <>
            <div className="al-oo-big"><In /><b>0</b><span>모두 범위 안</span></div>
            <p className="al-oo-ok">카테고리 {n}개가 모두 허용 범위 안이다.</p>
          </>
        )}
        <div className="al-oo-cta">
          <Link className={`al-btn${outs.length ? "" : " al-gh"}`} to={`/allocation/rebal?scope=${d.scope_code}`}>리밸런싱 계산<ChevR /></Link>
          <Link className="al-btn al-gh" to={`/allocation/settings?scope=${d.scope_code}`}>목표 편집</Link>
        </div>
      </section>
    </>
  );
}

/** 헤더 오른쪽 전환 버튼(13 §4.1) — 보기 `편집` → /allocation/settings, 편집 `보기` → /allocation. 묶음은 ?scope= 로 넘긴다.
 *  링크라 편집 중 저장 안 한 변경이면 useLeaveGuard 가 가로채 O7(X-09)을 띄운다. 값 선택 세그먼트가 아니다(02 §1.1) */
function ModeSwitch({ edit, scope }) {
  const q = scope ? `?scope=${scope}` : "";
  return (
    <HeadControls>
      <Link className="al-btn al-gh al-mode" to={`${edit ? "/allocation" : "/allocation/settings"}${q}`}
        aria-label={edit ? "목표 보기로 전환" : "목표 편집으로 전환"}>{edit ? "보기" : "편집"}</Link>
    </HeadControls>
  );
}

/** 목표 `/allocation`(보기) · `/allocation/settings`(편집) — 같은 칸 배치, r3 두 칸만 바뀐다(13 §4) */
function Goal({ edit }) {
  const A = useAllocData();
  const navigate = useNavigate();
  const { scope, pick, d } = useScope(A.managed);
  const confirmRef = useRef(null);
  const outScopes = A.managed.filter((x) => outCount(x)).length;
  const sub = A.loading || (A.failed && !A.managed.length) ? "" : `묶음 ${A.managed.length}${A.managed.length ? ` · 범위 밖 ${outScopes}` : ""}`;
  useHeadSub(sub && edit ? `${sub} · 편집 중` : sub);
  // 편집 중 카드 5장: 저장 안 한 변경이 있으면 바꾸기 전에 O7(X-09)
  const onPick = async (k) => { if (edit && confirmRef.current && !(await confirmRef.current())) return; pick(k); };
  const sw = <ModeSwitch edit={edit} scope={scope} />;
  if (A.loading) {
    return (
      <div className="al-grid" aria-busy="true">
        {sw}
        <div className="al-scs">{[0, 1, 2, 3, 4].map((i) => <div key={i} className="al-sc al-sc-sk" aria-hidden="true"><span className="al-sk" style={{ width: 48 }} /><span className="al-sk" style={{ width: 96, height: 18 }} /><span className="al-sk" style={{ width: 120 }} /></div>)}</div>
        <p className="al-free"><span className="al-sk" style={{ width: 360 }} /></p>
        {edit ? <EditorPlaceholder A={A} /> : (
          <>
            <section className="al-card al-h360 c1-8" aria-label="목표 대비"><div className="al-ch"><h2>목표 대비</h2></div><Skeleton h={294} className="al-mt8" /></section>
            <section className="al-card c9-12" aria-label="범위 밖"><div className="al-ch"><h2>범위 밖</h2></div><Skeleton h={294} className="al-mt8" /></section>
          </>
        )}
      </div>
    );
  }
  if (!A.managed.length && !A.failed) {
    if (edit) return <div className="al-grid">{sw}<EditorPlaceholder A={A} /></div>;
    return (
      <section className="al-card al-empty" aria-label="목표 대비">
        {sw}
        <div className="al-ch"><h2>목표 대비</h2></div>
        <EmptyState title="목표 관리 묶음 없음" body="카테고리 목표 비중을 정하면 묶음 카드와 트랙이 생긴다." action={{ label: "목표 편집", onClick: () => navigate("/allocation/settings") }} />
      </section>
    );
  }
  const freeT = A.free.reduce((a, x) => a + (x.total_krw || 0), 0);
  return (
    <div className="al-grid">
      {sw}
      {A.managed.length > 0 && <ScopeCards managed={A.managed} value={scope} onPick={onPick} />}
      {A.free.length > 0 && (
        <p className="al-free">목표 없음 {A.free.length} · {A.free.map((x, i) => <span key={x.scope_code}>{i ? " · " : ""}{nameOf(x)} <b>{manU(x.total_krw)}</b></span>)} · 합계 <b>{manU(freeT)}</b></p>
      )}
      {edit ? (d ? <Editor key={d.scope_code} d={d} confirmRef={confirmRef} /> : <EditorPlaceholder A={A} />)
        : d ? <TrackPair key={d.scope_code} d={d} /> : (
          <>
            <section className="al-card al-h360 c1-8" aria-label="목표 대비"><div className="al-ch"><h2>목표 대비</h2></div><CardError what="목표 대비" error={A.error} onRetry={A.retry} h={294} className="al-mt8" /></section>
            <section className="al-card c9-12" aria-label="범위 밖"><div className="al-ch"><h2>범위 밖</h2></div></section>
          </>
        )}
    </div>
  );
}

/** 계획 화면 — tab = "status"(목표 보기) | "settings"(목표 편집) | "contrib" | "rebal"(App.jsx 경로 표) */
export default function Allocation({ tab = "status" }) {
  if (tab === "contrib") return <Contrib />;
  if (tab === "rebal") return <Rebal />;
  return <Goal edit={tab === "settings"} />;
}
