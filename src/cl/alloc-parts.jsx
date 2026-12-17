/*
 * 계획 4화면(13 목표 대비 · 14 목표 설정 · 15 납입 · 16 리밸런싱) 공용 — 표기 · 묶음 고르기 · 용어 토글팁 · 행 마크 hover · 트랙.
 * 시안 docs/redesign/tools/kit/plan.js 를 React 로 옮긴 것. 공유 부품(parts · tip · states)은 고치지 않고 위에 얹는다.
 */
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useAllocations } from "../lib/queries.js";
import { HeadControls } from "./Shell.jsx";
import { scopeName } from "./parts.jsx";
import { Tip, useMarkHost } from "./tip.jsx";

/* ── 표기(03 §5-4) ── */
export const MINUS = "−";
const nf = new Intl.NumberFormat("ko-KR");
const sg = (v) => (v > 0 ? "+" : v < 0 ? MINUS : "");
/** 목표 비중 30% · 32.5% */
export const fT = (v) => (Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)) : (Math.round(v * 10) / 10).toFixed(1)) + "%";
/** 현재 비중 41.5% */
export const p1 = (v) => (Math.round((v || 0) * 10) / 10).toFixed(1) + "%";
/** 부호 %p 소수 1자리 */
export const pp1 = (v) => { const r = Math.round((v || 0) * 10) / 10; return (r ? sg(r) : "") + Math.abs(r).toFixed(1) + "%p"; };
/** 부호 없는 만 단위 9,153.9만 · 600만 · 1.2억 */
export const manU = (v) => (Math.abs(v || 0) >= 1e8 ? (Math.abs(v) / 1e8).toFixed(1) + "억" : nf.format(Math.round(Math.abs(v || 0) / 1e3) / 10) + "만");
/** 부호 만 단위 소수 1자리 */
const man1 = (v) => { const a = Math.abs(v || 0); return sg(v) + (a >= 1e8 ? (a / 1e8).toFixed(1) + "억" : (a / 1e4).toFixed(1) + "만"); };
/** 부호 금액, 0이면 부호 없는 0 */
export const manS = (v) => (Math.round((v || 0) / 1e3) === 0 ? "0" : man1(v));
/** 부호 없는 금액, 0이면 0 */
export const manA = (v) => (Math.round(Math.abs(v || 0) / 1e3) === 0 ? "0" : manU(v));
/** 1,000만원 단위 쉼표 */
export const nfmt = (v) => nf.format(v || 0);
export const wonS = (v) => nf.format(Math.round(v || 0));
/** 저장 시각 26.06.15 09:12 */
export const ymdhm = (s) => { const t = String(s || ""); return `${t.slice(2, 4)}.${t.slice(5, 7)}.${t.slice(8, 10)}${t.length > 10 ? " " + t.slice(11, 16) : ""}`; };
/** MM/DD */
export const mmdd = (s) => `${String(s).slice(5, 7)}/${String(s).slice(8, 10)}`;
/** 지금 시각 MM/DD HH:MM(저장 성공 문구) */
export const nowStamp = () => { const d = new Date(), p = (n) => String(n).padStart(2, "0"); return `${p(d.getMonth() + 1)}/${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`; };
/** 허용 범위(band_rule 5/25): 목표의 25%와 5%p 중 작은 값 */
export const bandOf = (t) => Math.min(5, t * 0.25);
/** 입력 글자 → 숫자(쉼표 · 원 무시). 비면 0 */
export const toNum = (s) => +String(s).replace(/[^\d]/g, "") || 0;

/** 성공 표시 — ✓ 글자 대신 SVG(03 §2-1) */
export const Check = () => <svg className="al-ck" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>;
/** › · ⌄ */
export const ChevR = () => <svg className="al-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>;
export const ChevD = () => <svg className="al-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>;
/** ◆ 범위 밖 · ● 범위 안 글리프 */
export const Out = () => <span className="al-g al-warn" aria-hidden="true">◆</span>;
export const In = () => <span className="al-g al-ok" aria-hidden="true">●</span>;

/* ── 묶음(02 §3.2) ── */
export const OPS = ["ISA", "BROKERAGE", "PENSION_SAVINGS", "RETIREMENT", "CRYPTO"]; // 관리 묶음 5 순서(02 §2.5)
const SCOPE_KEY = "cl-scope.v1";
const readUser = () => { try { return localStorage.getItem(SCOPE_KEY); } catch { return null; } };
const writeUser = (v) => { try { localStorage.setItem(SCOPE_KEY, v); } catch { /* 저장 불가면 이어 쓰기만 빠진다 */ } };
export const outCount = (d) => (d?.categories || []).filter((c) => c.in_band === false).length;
export const nameOf = scopeName;

/** 묶음 데이터 — all(전체 상세) · managed(관리 묶음, 02 §2.5 순서) · free(목표 없음) · 상태 */
export function useAllocData() {
  const { scopes, details } = useAllocations();
  const all = details.map((d) => d.data).filter(Boolean);
  const order = (d) => { const i = OPS.indexOf(d.scope_code); return i < 0 ? 99 : i; };
  const managed = all.filter((d) => d.mode === "categories" && d.categories?.length).sort((a, b) => order(a) - order(b));
  const free = all.filter((d) => !managed.includes(d));
  const loading = scopes.isLoading || details.some((d) => d.isLoading);
  const failedQ = scopes.isError ? scopes : details.find((d) => d.isError) || null;
  const retry = () => { if (scopes.isError) scopes.refetch(); details.forEach((d) => d.isError && d.refetch()); };
  return { all, managed, free, loading, failed: failedQ, retry, error: failedQ?.error };
}

/** 선택 묶음 = ?scope= → userScope(cl-scope.v1) → 범위 밖이 있는 첫 관리 묶음 → 첫 관리 묶음. pick = 사용자가 직접 고름(URL replace + userScope) */
export function useScope(managed) {
  const [sp, setSp] = useSearchParams();
  const has = (k) => managed.some((d) => d.scope_code === k);
  const q = sp.get("scope"), u = readUser();
  const scope = (has(q) && q) || (has(u) && u) || managed.find((d) => outCount(d))?.scope_code || managed[0]?.scope_code || null;
  const pick = (k) => {
    writeUser(k);
    const n = new URLSearchParams(sp);
    n.set("scope", k);
    setSp(n, { replace: true });
  };
  return { scope, pick, d: managed.find((x) => x.scope_code === scope) || null };
}

/** 헤더 H-R1 묶음 칸(관리 묶음 5). onPick 이 묻고(X-09) 바꾼다 */
export function ScopePills({ managed, value, onPick }) {
  if (!managed.length) return null;
  return (
    <HeadControls>
      <div className="sh-pills" role="group" aria-label="묶음">
        {managed.map((d) => <button key={d.scope_code} type="button" aria-pressed={d.scope_code === value} onClick={() => d.scope_code !== value && onPick(d.scope_code)}>{nameOf(d)}</button>)}
      </div>
    </HeadControls>
  );
}

/* ── 용어 토글팁(06 P-tip, parts InfoTip 과 같은 동작) — 계획 화면 용어는 GLOSSARY 에 없어 [이름, 설명] 두 칸만 쓴다 ── */
export const GLOSS = {
  band: ["허용 범위", "목표 비중에서 벗어나도 되는 폭. 목표의 25%와 5%p 중 작은 값이다(5/25). 벗어나면 범위 밖이다."],
  cash: ["대기 현금", "계좌에 남은 RP · 예수금. 목표 비중 계산에서 빠지고 납입 · 리밸런싱 금액에 쓸 수 있다."],
  pace: ["진행 눈금", "기준일까지 지난 날의 비율. 균등하게 나눠 넣었다면 실적이 이 눈금에 있다."],
  tax: ["세액공제 예상", "연금저축 · IRP 납입액에 세액공제율을 곱한 값. 총급여 5,500만원 이하 16.5%, 초과 13.2%다(지방소득세 포함)."],
};
const itAnchor = (b) => { if (!b) return null; const r = b.getBoundingClientRect(), l = r.left + r.width / 2 - 145; return { left: l, right: l + 290, top: r.top - 2, bottom: r.bottom + 2, width: 290, height: r.height + 4 }; };
export function Term({ k }) {
  const [t, d] = GLOSS[k];
  const id = useId();
  const btn = useRef(null);
  const box = useRef(null);
  const [open, setOpen] = useState(false);
  const [, reflow] = useState(0);
  useEffect(() => {
    if (!open) return undefined;
    const inside = (x) => btn.current?.contains(x) || box.current?.contains(x);
    const down = (e) => { if (!inside(e.target)) setOpen(false); };
    const key = (e) => {
      if (e.key !== "Escape" || document.querySelector('[aria-modal="true"]')) return;
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
    };
    const move = () => reflow((n) => n + 1);
    const over = () => setOpen(false);
    document.addEventListener("pointerdown", down, true);
    document.addEventListener("keydown", key, true);
    addEventListener("scroll", move, { capture: true, passive: true });
    addEventListener("resize", move);
    addEventListener("cl:overlay", over);
    return () => {
      document.removeEventListener("pointerdown", down, true);
      document.removeEventListener("keydown", key, true);
      removeEventListener("scroll", move, { capture: true });
      removeEventListener("resize", move);
      removeEventListener("cl:overlay", over);
    };
  }, [open]);
  return (
    <>
      <button ref={btn} type="button" className="cl-info al-info" aria-label={`${t} 설명`} aria-expanded={open} aria-controls={open ? id : undefined}
        onClick={() => setOpen((o) => !o)}
        onBlur={(ev) => { if (ev.relatedTarget && !box.current?.contains(ev.relatedTarget)) setOpen(false); }}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7.5v.01" /></svg></button>
      <span className="sh-sr" role="status">{open ? `${t}. ${d}` : ""}</span>
      {open && (
        <Tip id={id} anchor={() => itAnchor(btn.current)} place="below" role="note" className="cl-infotip" boxRef={box}>
          <div className="cl-it-t">{t}</div><div>{d}</div>
        </Tip>)}
    </>
  );
}

/**
 * 행 마크 호스트(hover D · E, 03 §4-5): 포인터 = intent("mark") 머무름 200ms · 이웃 즉시 · 100ms 유예, 연동 250ms 뒤.
 * 키보드 = 호스트 초점에서 ←/→ · ↑/↓ · Home/End 즉시(+ 낭독), Esc 닫기. 호스트 안 입력칸의 화살표는 그 칸이 쓴다.
 * o = { attr, n, tip(i) → JSX, say(i), frame, anchor(host, i) → 요소, ok(i) }. 반환 { host(호스트 props), on(i)(행 강조), act(연동 · 흐림 행), tip, live }
 */
export function useRowNav(o) {
  const { attr, n, tip: content, say, frame = "B", anchor } = o;
  const [cur, setCur] = useState(-1);
  const [live, setLive] = useState("");
  const mk = useMarkHost(attr, { ok: o.ok });
  const go = (i) => { setCur(i); if (i >= 0 && say) setLive(say(i)); };
  const onKeyDown = (e) => {
    if (e.target !== e.currentTarget || !n) return;
    if (e.key === "ArrowDown" || e.key === "ArrowRight") go(cur < 0 ? 0 : (cur + 1) % n);
    else if (e.key === "ArrowUp" || e.key === "ArrowLeft") go(cur < 0 ? n - 1 : (cur + n - 1) % n);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(n - 1);
    else if (e.key === "Escape") go(-1);
    else return;
    e.preventDefault();
  };
  const onFocus = (e) => { if (e.target === e.currentTarget && e.currentTarget.matches(":focus-visible") && cur < 0 && n) go(0); };
  const onBlur = (e) => { if (!e.currentTarget.contains(e.relatedTarget)) setCur(-1); };
  const ti = cur >= 0 && cur < n ? cur : mk.hov && mk.hov.i < n ? mk.hov.i : -1;
  const act = cur >= 0 && cur < n ? cur : mk.linked < n ? mk.linked : -1;
  const body = content && ti >= 0 ? content(ti) : null;
  const at = () => { const h = mk.host.current; if (!h) return null; return anchor ? anchor(h, ti) : h.querySelector(`[${attr}="${ti}"]`); };
  const tip = body ? <Tip anchor={at} place="below" frame={frame}>{body}</Tip> : null;
  return { host: { ref: mk.ref, tabIndex: 0, onKeyDown, onFocus, onBlur }, on: (i) => i === ti, act, tip, live, cur };
}

/** 목표 대비 트랙 한 줄(A-01 · A-03): 바탕 · 허용 띠 · (범위 밖 점선) · (저장된 목표 눈금) · 목표 눈금 · 현재 ●/◆. F(v) = 0~100(%) */
export function Track({ cur, tgt, band, out, was, F, ...rest }) {
  const lo = tgt - band, hi = tgt + band;
  const gap = out ? (cur > hi ? [hi, cur] : [cur, lo]) : null;
  return (
    <span className="al-tk" aria-hidden="true" {...rest}>
      <i className="gr" />
      <i className="bd" style={{ left: `${F(lo)}%`, width: `${F(hi) - F(lo)}%` }} />
      {gap && <i className="gap" style={{ left: `${F(gap[0])}%`, width: `${F(gap[1]) - F(gap[0])}%` }} />}
      {was != null && <i className="was" style={{ left: `${F(was)}%` }} />}
      <i className="tg" style={{ left: `${F(tgt)}%` }} />
      {out ? <i className="out" style={{ left: `${F(cur)}%` }}>◆</i> : <i className="now" style={{ left: `${F(cur)}%` }} />}
    </span>
  );
}

/** 축 MX 의 0 · MX/2 · MX 눈금 글자(열 머리) */
export function TrackAxis({ mx }) {
  const F = (v) => (v / mx) * 100;
  return <span className="al-tkax">{[0, mx / 2, mx].map((v) => <span key={v} style={{ left: `${F(v)}%` }}>{v}%</span>)}</span>;
}

/** 0~mx 를 0~100 으로 */
export const useF = (mx) => useMemo(() => (v) => (Math.max(0, Math.min(mx, v)) / mx) * 100, [mx]);
