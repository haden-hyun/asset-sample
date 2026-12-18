/*
 * 분리 트리맵(01 §3.6 ④ 신규 1, 규격 04 §3.4 · 03 §1-6 트리맵 · §3-3 H-05 · §3-5 범례).
 * 왼쪽 상승 맵 · 오른쪽 하락 맵(사이 8, 선 없음). 넓이 = |기여금액|, 칸 색 = 등락률 단계만(P 기준 4단계).
 * 영향 상위 5(두 맵 합산)는 이중 테두리 + 세 줄. 글자 폭은 렌더 서체로 잰다(canvas measureText, 웹폰트 로드 뒤).
 *
 * 맵 영역 260 고정: 머리 16 + 4 + 맵 240 / 보조 줄 있으면 맵 224 + 2 + 줄 14 / 한쪽 0개면 맵 206 + 6 + 빈 띠 28(보조 줄도 있으면 맵 190).
 * hover(tip.js D안): 칸 = 데이터 마크(머무름 200ms 뒤 틀 A 상자, 이웃 즉시, 큰 칸 > 200×120 은 커서 추종). 형제 흐림 .38 과
 * onActive(info | null)(다른 카드 연동)는 툴팁이 250ms 머문 뒤. 맵 머리 · 보조 줄 = UI 카드(300ms · 150ms 유예). 키보드는 즉시.
 * info = { kind:'cell', side, row, rank, el }.
 * 칸 클릭 · Enter → onOpen(code, el)(종목 드로어, ItemLink 와 같은 동작은 화면이 넘긴다).
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { MINUS, md, sWon } from "./format.js";
import { intent } from "./tip.js";
import { Tip, TipHead, TipHero, TipNote, TipRow, useMarkHost } from "./tip.jsx";
import "./vz.css";

/** 영역 상수(04 §3.4) */
const AREA = 260, HEAD = 16, HEAD_GAP = 4, SPLIT = 8, EMPTY = 28, FOOT = 14, MAX_CELLS = 20;

/** 기간 길이 D(일) → 색 범위 P(%) — D = qFrom(시작 전날)부터 to 까지 일수. 1개월(30) = 10 */
export function rangeP(days) {
  return days <= 14 ? 5 : days <= 52 ? 10 : days <= 130 ? 15 : days <= 258 ? 20 : days <= 400 ? 30 : 40;
}
/** |등락률| ÷ P → 단계 1~4(P 초과는 4로 포화) */
export const stepOf = (p, P) => { const q = Math.abs(p) / P; return q <= 0.25 ? 1 : q <= 0.5 ? 2 : q <= 0.75 ? 3 : 4; };
/** 칸 금액 축약 — 만 원 반올림 `+42만`, 1억 이상 `+1.2억` */
export const amtShort = (v) => {
  const a = Math.abs(v), s = v > 0 ? "+" : v < 0 ? MINUS : "";
  return a >= 1e8 ? `${s}${(a / 1e8).toFixed(1)}억` : `${s}${Math.round(a / 1e4).toLocaleString("ko-KR")}만`;
};
const pctS = (p, dec = 1) => { const r = +Math.abs(p).toFixed(dec); return `${r === 0 ? "" : p > 0 ? "+" : MINUS}${r.toFixed(dec)}%`; };
const fmtTick = (v) => String(+v.toFixed(2));

/** squarified 배치 — items[].v 큰 순으로 이미 정렬. 반환 = { ...item, x, y, w, h } */
export function squarify(items, x, y, w, h) {
  const tot = items.reduce((s, d) => s + d.v, 0);
  if (!tot || w <= 0 || h <= 0) return [];
  const sc = (w * h) / tot, out = [];
  const its = items.map((d) => ({ ...d, a: d.v * sc }));
  const worst = (row, len) => {
    const s = row.reduce((t, r) => t + r.a, 0);
    let mx = 0, mn = Infinity;
    for (const r of row) { mx = Math.max(mx, r.a); mn = Math.min(mn, r.a); }
    return Math.max((len * len * mx) / (s * s), (s * s) / (len * len * mn));
  };
  let rect = { x, y, w, h }, row = [], i = 0;
  const lay = () => {
    const s = row.reduce((t, r) => t + r.a, 0);
    if (rect.w >= rect.h) {
      const cw = s / rect.h; let yy = rect.y;
      for (const r of row) { const hh = r.a / cw; out.push({ ...r, x: rect.x, y: yy, w: cw, h: hh }); yy += hh; }
      rect = { x: rect.x + cw, y: rect.y, w: rect.w - cw, h: rect.h };
    } else {
      const rh = s / rect.w; let xx = rect.x;
      for (const r of row) { const ww = r.a / rh; out.push({ ...r, x: xx, y: rect.y, w: ww, h: rh }); xx += ww; }
      rect = { x: rect.x, y: rect.y + rh, w: rect.w, h: rect.h - rh };
    }
    row = [];
  };
  while (i < its.length) {
    const len = Math.min(rect.w, rect.h);
    if (!row.length || worst([...row, its[i]], len) <= worst(row, len)) row.push(its[i++]);
    else lay();
  }
  if (row.length) lay();
  return out;
}

/** 글자 폭 — 이름 600 11px Pretendard, 금액 · % 500 11px Plex(04 §3.4 '글자 폭 측정') */
let ctx = null;
const measure = (txt, name) => {
  if (!ctx) ctx = document.createElement("canvas").getContext("2d");
  ctx.font = name ? `600 11px "Pretendard CL","Pretendard Variable",Pretendard,"IBM Plex Sans",sans-serif` : `500 11px "IBM Plex Sans","Pretendard CL","Pretendard Variable",sans-serif`;
  return ctx.measureText(txt).width;
};

/** 영향 상위 5 라벨 폴백 ①~⑤. w · h = 칸(간격 제외). 반환 = { mode, lines } */
function topLabel(name, amt, pc, w, h) {
  const fitName = () => {
    for (let n = name.length; n >= 3; n--) { const s = n === name.length ? name : name.slice(0, n) + "…"; if (measure(s, true) + 14 <= w) return s; }
    return null;
  };
  const nm = fitName(), lw = Math.max(measure(amt), measure(pc)), both = `${amt} · ${pc}`;
  if (h >= 50 && nm && Math.max(measure(nm, true), lw) + 14 <= w) return { mode: "3", lines: [[nm, 1], [amt], [pc]] };
  if (h >= 37 && nm && measure(both) + 14 <= w) return { mode: "2a", lines: [[nm, 1], [both]] };
  if (h >= 37 && lw + 14 <= w) return { mode: "2b", lines: [[amt], [pc]] };
  if (h >= 24 && measure(amt) + 14 <= w) return { mode: "1", lines: [[amt]] };
  return { mode: "none", lines: [] };
}

/**
 * 배치 계산(순수 함수, 테스트 가능). rows = movers rows[]. W = 영역 폭. P = 색 범위(%).
 * 반환 = { up, dn, flat, cells, heads, empty, foot, mapH, clamp, total }
 */
export function layoutTreemap(rows, W, P) {
  const live = [], flat = [];
  rows.forEach((r) => (Math.abs(r.change_pct ?? 0) < 0.05 || Math.abs(r.change_krw ?? 0) < 1 ? flat : live).push(r));
  const up = live.filter((r) => r.change_krw > 0).sort((a, b) => b.change_krw - a.change_krw);
  const dn = live.filter((r) => r.change_krw < 0).sort((a, b) => a.change_krw - b.change_krw);
  const ranked = [...live].sort((a, b) => Math.abs(b.change_krw) - Math.abs(a.change_krw));
  const rankOf = new Map(ranked.map((r, i) => [r.product_code, i + 1]));
  const top = new Set(ranked.slice(0, 5).map((r) => r.product_code));
  const base = { up, dn, flat, rankOf, top, total: live.length };
  if (!up.length && !dn.length) return { ...base, cells: [], heads: [], empty: "both", foot: null, mapH: 0, clamp: "" };
  const su = up.reduce((s, r) => s + r.change_krw, 0), sd = -dn.reduce((s, r) => s + r.change_krw, 0);
  let share = su / (su + sd), clamp = "";
  if (share < 0.25) { share = 0.25; clamp = "up"; } else if (share > 0.75) { share = 0.75; clamp = "dn"; }
  const both = up.length && dn.length;
  const wu = both ? Math.round((W - SPLIT) * share) : up.length ? W : 0;
  const wd = both ? W - SPLIT - wu : dn.length ? W : 0;
  const oneSide = !both;
  const top0 = HEAD + HEAD_GAP;
  const build = (withFoot) => {
    const mapH = AREA - top0 - (oneSide ? 6 + EMPTY : 0) - (withFoot ? 2 + FOOT : 0);
    const cells = [];
    const map = (list, x0, w, side) => {
      if (!list.length) return;
      // 20칸 초과 → 하위를 '그 외 n' 한 칸으로
      const keep = list.length > MAX_CELLS ? list.slice(0, MAX_CELLS - 1) : list, rest = list.slice(keep.length);
      const items = keep.map((r) => ({ v: Math.abs(r.change_krw), row: r }));
      if (rest.length) items.push({ v: rest.reduce((s, r) => s + Math.abs(r.change_krw), 0), other: rest });
      for (const c of squarify(items, x0, top0, w, mapH)) {
        // 칸 사이 2px(--div-gap) — 소수 오차로 맵 밖에 나가지 않게 맵 사각형 안으로 자른다
        const x = c.x + 1, y = c.y + 1, cw = Math.max(0, Math.min(c.w, x0 + w - c.x) - 2), ch = Math.max(0, Math.min(c.h, top0 + mapH - c.y) - 2);
        if (c.other) {
          const t = `그 외 ${c.other.length}`;
          cells.push({ side, other: c.other, x, y, w: cw, h: ch, mode: cw >= measure(t) + 10 && ch >= 18 ? "o" : "none", lines: [[t]] });
          continue;
        }
        const r = c.row, amt = amtShort(r.change_krw), pc = pctS(r.change_pct), nm = r.product_name + (r.start_date ? "*" : "");
        let lab;
        if (top.has(r.product_code)) lab = topLabel(nm, amt, pc, cw, ch);
        else if (cw >= 76 && ch >= 34) lab = { mode: "np", lines: [[nm, 1], [pc]] };
        else if (cw >= 44 && ch >= 22 && measure(pc) + 6 <= cw) lab = { mode: "p", lines: [[pc]] };
        else lab = { mode: "none", lines: [] };
        cells.push({ side, row: r, x, y, w: cw, h: ch, step: stepOf(r.change_pct, P), top: top.has(r.product_code), ...lab });
      }
    };
    map(up, 0, wu, "up");
    map(dn, up.length ? wu + SPLIT : 0, wd, "dn");
    return { cells, mapH };
  };
  let { cells, mapH } = build(false);
  const missed = () => cells.filter((c) => c.top && c.mode !== "3");
  let foot = null;
  if (missed().length || flat.length) {
    ({ cells, mapH } = build(true));
    const m = missed();
    foot = {
      y: AREA - FOOT, missed: m.map((c) => c.row),
      text: [m.length ? `영향 상위 · ${m.map((c) => `${c.row.product_name} ${amtShort(c.row.change_krw)} · ${pctS(c.row.change_pct)}`).join(" · ")}` : "", flat.length ? `변동 없음 ${flat.length}` : ""].filter(Boolean).join("  "),
    };
  }
  const heads = [];
  if (up.length) heads.push({ side: "up", x: 0, w: wu, n: up.length, clamp: clamp === "up" });
  if (dn.length) heads.push({ side: "dn", x: up.length ? wu + SPLIT : 0, w: wd, n: dn.length, clamp: clamp === "dn" });
  const empty = oneSide ? { side: up.length ? "dn" : "up", y: top0 + mapH + 6 } : null;
  return { ...base, cells, heads, empty, foot, mapH, clamp };
}

/** 폭 관찰 — 웹폰트 로드 뒤 한 번 더 그린다(글자 폭 측정) */
function useWidth() {
  const ref = useRef(null);
  const [w, setW] = useState(0);
  const [, setFonts] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    setW(el.clientWidth);
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => { let on = true; document.fonts?.ready.then(() => on && setFonts((n) => n + 1)); return () => { on = false; }; }, []);
  return [ref, w];
}

/** 카드 머리 오른쪽 범례(A안) — `[□■] 손익 금액` · `[▣] 영향 상위 5` */
export function TreemapLegend({ className = "" }) {
  return (
    <span className={`vz-tm-lg ${className}`}>
      <span className="vz-sz" aria-hidden="true"><i /><i /></span><span>손익 금액</span>
      <span className="vz-ring-sw" aria-hidden="true" /><span>영향 상위 5</span>
    </span>
  );
}

/**
 * 분리 트리맵. rows = /positions/movers rows[](product_code · product_name · change_krw · change_pct(%) · eval_krw · weight_pct · start_date).
 * P = 색 범위(%) — rangeP(일수). onOpen(code, el) · onActive(info | null).
 */
export function SplitTreemap({ rows = [], P = 10, onOpen, onActive, className = "" }) {
  const [ref, W] = useWidth();
  const L = useMemo(() => (W > 0 ? layoutTreemap(rows, W, P) : null), [rows, W, P]);
  const [cur, setCur] = useState(-1);
  const [live, setLive] = useState("");
  const cells = L?.cells || [];
  useEffect(() => { setCur(-1); }, [L]);
  const tk = [1, 2, 3].map((q) => fmtTick((P * q) / 4));
  const cellEl = (i) => ref.current?.querySelector(`[data-cell="${i}"]`);
  const info = (i, el) => {
    const c = cells[i];
    return { kind: "cell", side: c.side, row: c.row || null, other: c.other || null, rank: c.row ? L.rankOf.get(c.row.product_code) : null, total: L.total, el };
  };
  const sayOf = (i, prev) => {
    const c = cells[i], map = c.side === "up" ? "상승 맵" : "하락 맵";
    const pre = prev < 0 || cells[prev]?.side !== c.side ? `${map} · ` : "";
    if (c.other) return `${pre}그 외 ${c.other.length}종목 합계 ${sWon(c.other.reduce((s, r) => s + r.change_krw, 0))}원`;
    return `${pre}${c.row.product_name} ${sWon(c.row.change_krw)}원 ${pctS(c.row.change_pct, 2)}${c.row.start_date ? ` · ${md(c.row.start_date)} 편입` : ""}`;
  };
  const mk = useMarkHost("data-cell", { link: (i) => cells[i] && onActive?.(info(i, cellEl(i))), unlink: () => onActive?.(null) });
  const me = mk.linked >= 0 ? mk.linked : cur;
  // 맵 머리 · 보조 줄 — UI 카드(같은 무리 "tm-ui")
  const [ui, setUi] = useState(null); // { kind:'head'|'foot', side?, el }
  const hostEl = mk.host;
  useEffect(() => {
    const els = hostEl.current ? [...hostEl.current.querySelectorAll(".vz-tm-h[data-side], .vz-tm-foot")] : [];
    const apis = els.map((el) => intent(el, "ui", {
      group: "tm-ui",
      open: () => setUi(el.dataset.side ? { kind: "head", side: el.dataset.side, el } : { kind: "foot", el }),
      close: () => setUi(null),
    }));
    return () => { apis.forEach((a) => a.destroy()); setUi(null); };
  }, [L, hostEl]);
  const go = (i) => {
    const prev = cur;
    setCur(i);
    if (i < 0) { onActive?.(null); return; }
    setLive(sayOf(i, prev));
    onActive?.(info(i, cellEl(i)));
  };
  const onKeyDown = (e) => {
    const n = cells.length;
    if (!n) return;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") go(cur < 0 ? 0 : Math.min(n - 1, cur + 1));
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") go(cur < 0 ? 0 : Math.max(0, cur - 1));
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(n - 1);
    else if (e.key === "Enter" && cur >= 0 && cells[cur].row) onOpen?.(cells[cur].row.product_code, cellEl(cur));
    else if (e.key === "Escape") go(-1);
    else return;
    e.preventDefault();
  };
  const ti = mk.hov ? mk.hov.i : cur;
  const tc = ti >= 0 ? cells[ti] : null;
  const big = tc && tc.w > 200 && tc.h > 120;
  const cellTip = tc && (
    <Tip anchor={mk.hov && mk.hov.how === "hover" && big ? mk.hov.pt : () => cellEl(ti)} place={mk.hov && mk.hov.how === "hover" && big ? "cursor" : "beside"} frame="A">
      {tc.other ? (
        <>
          <TipHead chip={tc.side === "up" ? "상승" : "하락"}>그 외 {tc.other.length}종목</TipHead>
          <TipHero cls={tc.side === "up" ? "up" : "dn"}>{tc.side === "up" ? "▲" : "▼"} {amtShort(tc.other.reduce((t, r) => t + r.change_krw, 0))}원</TipHero>
          {tc.other.slice(0, 3).map((r) => <TipRow key={r.product_code} k={r.product_name}>{amtShort(r.change_krw)} · {pctS(r.change_pct)}</TipRow>)}
          <TipNote>작은 종목은 한 칸으로 묶었다.</TipNote>
        </>
      ) : (() => {
        const r = tc.row, side = tc.side === "up" ? L.up : L.dn, k = side.indexOf(r) + 1, up = tc.side === "up";
        return (
          <>
            <TipHead chip={`${up ? "상승" : "하락"} ${k}위 / ${side.length}`}>{r.product_name}</TipHead>
            <TipHero cls={up ? "up" : "dn"} side={pctS(r.change_pct)}>{up ? "▲" : "▼"} {amtShort(r.change_krw)}원</TipHero>
            {r.weight_pct != null && <TipRow k="포트폴리오 비중">{(+r.weight_pct).toFixed(1)}%{r.eval_krw != null ? ` · ${amtShort(r.eval_krw).replace(/^\+/, "")}` : ""}</TipRow>}
            {L.rankOf.get(r.product_code) && <TipRow k="영향 순위">{L.rankOf.get(r.product_code)}위 / {L.total}</TipRow>}
            <TipNote>넓이는 손익 금액, 색은 등락률이다.{r.start_date ? ` ${md(r.start_date)} 편입.` : ""} 클릭 · <kbd>Enter</kbd> 종목 상세</TipNote>
          </>
        );
      })()}
    </Tip>
  );
  const uiTip = ui && L && (
    <Tip anchor={() => ui.el} place="below" frame="C" hoverable>
      {ui.kind === "head" ? (() => {
        const list = ui.side === "up" ? L.up : L.dn, h = L.heads.find((x) => x.side === ui.side);
        return (
          <>
            <TipHead>{ui.side === "up" ? "상승" : "하락"} {list.length}</TipHead>
            {list.slice(0, 3).map((r) => <TipRow key={r.product_code} k={r.product_name}>{amtShort(r.change_krw)}원</TipRow>)}
            <TipNote>{h?.clamp ? "작은 쪽 맵은 최소 25% 폭으로 확대해 그린다." : "넓이는 손익 금액, 색은 등락률이다."}</TipNote>
          </>
        );
      })() : (
        <>
          <TipHead chip={L.flat.length ? "등락률 ±0.05% 미만" : null}>{L.flat.length ? `변동 없음 ${L.flat.length}` : "영향 상위 · 칸이 작은 종목"}</TipHead>
          {(L.foot?.missed || []).map((r) => <TipRow key={r.product_code} k={r.product_name}>{amtShort(r.change_krw)} · {pctS(r.change_pct)}</TipRow>)}
          {L.flat.length > 0 && <TipNote>{L.flat.slice(0, 6).map((r) => r.product_name).join(", ")}{L.flat.length > 6 ? ` 외 ${L.flat.length - 6}` : ""}</TipNote>}
        </>
      )}
    </Tip>
  );
  const hostLabel = L ? `등락, 상승 ${L.up.length}, 하락 ${L.dn.length}, 넓이 손익 금액, 색 등락률` : "등락";
  const table = (list, cap) => (
    <table>
      <caption>{cap}</caption>
      <thead><tr><th scope="col">종목</th><th scope="col">등락 금액</th><th scope="col">등락률</th></tr></thead>
      <tbody>{list.map((r) => <tr key={r.product_code}><td>{r.product_name}</td><td>{sWon(r.change_krw)}원</td><td>{pctS(r.change_pct ?? 0, 2)}</td></tr>)}</tbody>
    </table>
  );
  return (
    <div className={`vz-tm ${className}`} ref={ref}>
      {L && L.empty === "both" ? <div className="vz-tm-empty vz-tm-none">기간 내 등락 없음</div> : L && (
        <div className={`vz-tm-host${me >= 0 ? " hv-dim" : ""}`} ref={mk.ref} role="group" aria-label={hostLabel} aria-description="←/→ 상승 맵 큰 순 · 하락 맵 큰 순 이동" tabIndex={0} onKeyDown={onKeyDown}
          onFocus={(e) => { if (cur < 0 && e.target === e.currentTarget && e.currentTarget.matches(":focus-visible")) go(0); }}
          onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) go(-1); }}>
          {L.heads.map((h) => (
            <div key={h.side} className="vz-tm-h" data-side={h.side} style={{ left: h.x, width: h.w }} aria-hidden="true">
              <span className={`vz-g cl-${h.side === "up" ? "up" : "down"}`}>{h.side === "up" ? "▲" : "▼"}</span>
              <span>{h.side === "up" ? "상승" : "하락"} <span className="cl-num">{h.n}</span></span>
              {h.clamp && <span className="vz-tm-tag" aria-label="확대 표시">{h.w < 140 ? "확대" : "확대 표시"}</span>}
              {h.w >= 150 && (
                <span className="vz-tm-ramp cl-num" aria-label={`등락률 색 띠 ${tk.join(" · ")}%`}>
                  {[1, 2, 3, 4].map((s) => <span key={s}><i className={`vz-${h.side === "up" ? "r" : "f"}${s}`} /><b>{s < 4 ? tk[s - 1] : "%"}</b></span>)}
                </span>
              )}
            </div>
          ))}
          {cells.map((c, i) => (
            <div key={c.row?.product_code || `o-${c.side}`} data-cell={i} data-mode={c.mode} aria-hidden="true"
              className={`vz-tm-c ${c.other ? "vz-tm-other" : `vz-${c.side === "up" ? "r" : "f"}${c.step}`}${c.top ? " vz-top" : ""}${c.row?.start_date ? " vz-new" : ""}${c.mode === "p" || c.mode === "o" ? " vz-ctr" : ""}${cur === i ? " vz-hl" : ""}${me === i ? " hv-me" : ""}`}
              style={{ left: c.x, top: c.y, width: c.w, height: c.h }}
              onClick={c.row ? (e) => onOpen?.(c.row.product_code, e.currentTarget) : undefined}>
              {c.lines.map(([t, isName], k) => <span key={k} className={isName ? "vz-nm" : "vz-v cl-num"}>{t}</span>)}
            </div>
          ))}
          {L.empty && (
            <div className="vz-tm-empty" style={{ top: L.empty.y }}>
              <span className={`vz-g cl-${L.empty.side === "up" ? "up" : "down"}`} aria-hidden="true">{L.empty.side === "up" ? "▲" : "▼"}</span>&nbsp;{L.empty.side === "up" ? "상승" : "하락"} 종목 없음
            </div>
          )}
          {L.foot && (
            <div className="vz-tm-foot" style={{ top: L.foot.y }}>{L.foot.text}</div>
          )}
        </div>
      )}
      <div className="sr-only">
        {table([...(L?.up || []), ...(L?.flat || []).filter((r) => (r.change_krw ?? 0) >= 0)], "상승 종목(변동 없음 포함)")}
        {table([...(L?.dn || []), ...(L?.flat || []).filter((r) => (r.change_krw ?? 0) < 0)], "하락 종목(변동 없음 포함)")}
      </div>
      {cellTip}
      {uiTip}
      <div className="sr-only" aria-live="polite">{live}</div>
    </div>
  );
}
