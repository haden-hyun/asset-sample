/*
 * 막대 부품(01 §3.6 ④, 03 §1-6 · §3-3 · §3-4) — CSS 막대라 React 로 그린다. 클래스는 vz- 접두사.
 *
 *   EqLine     식 줄(H-04 `증감 = 입금 + 시장`, P-05f `시장 = 가격 + 환 + 배당 + 기타`)
 *   ZeroRows   공통 0축 n행 발산 막대(현행 Performance.jsx ZeroBar 확장 — H-04 4행 · P-03f 8행 · P-05f 요인 · 종목 기여)
 *   LimitBars  경고 기준 대비 % 막대(A-02, 신규 2)
 *   DevRows    금액 발산 막대 + 목표 편차 덤벨(현행 Allocation.jsx TargetRows 확장 — A-05 · A-06)
 *
 * 공통(G2 · G3): 호스트 tabindex=0, ↑/↓ · ←/→ 행 순환, Home/End 처음 · 끝, Enter = 행 동작(onOpen), Esc = 해제.
 * 이동마다 sr-only aria-live 문장을 바꾼다(원 단위 정밀값은 부르는 쪽 say() 가 만든다).
 * hover = tip.js intent("mark")(useMarkHost): 상자 툴팁은 머무름 200ms(0.2px/ms) 뒤, 이웃 행 즉시. onActive(i, el)(연동)와 형제 흐림은 툴팁이 250ms 머문 뒤,
 * 키보드 이동은 즉시. 상자 내용은 tip(row, i)(JSX)로 바꿀 수 있고 없으면 기본(이름 · 값 · 변동 크기 중 몫).
 * 색: 손익 막대만 --bar-rise/--bar-fall. 범주색을 쓰지 않는다. 막대 면은 정본 값(단색, 반경 2) — 면 스타일 제안이 정해지면 vz.css 만 바꾼다.
 */
import { useCallback, useId, useMemo, useRef, useState } from "react";
import { MINUS, dir } from "./format.js";
import { Tip, TipHead, TipHero, TipRow, useMarkHost } from "./tip.jsx";
import "./vz.css";

const pc = (f) => `${(f * 100).toFixed(3)}%`;

/** 행 키보드 이동 + live 문장. n = 행 수, say(i) = 문장, onOpen(i, el) = Enter. 반환 = 호스트 props · 지금 행 · live 문장 */
function useRowNav(n, { say, onOpen, onActive, ok = () => true }) {
  const [cur, setCur] = useState(-1);
  const [live, setLive] = useState("");
  const host = useRef(null);
  const go = useCallback((i, speak = true) => {
    setCur(i);
    const el = i >= 0 ? host.current?.querySelector(`[data-row="${i}"]`) : null;
    onActive?.(i, el);
    if (speak && i >= 0 && say) setLive(say(i));
  }, [say, onActive]);
  const step = (from, d) => {
    for (let k = 1; k <= n; k++) { const j = (((from + d * k) % n) + n) % n; if (ok(j)) return j; }
    return from;
  };
  const first = () => { for (let j = 0; j < n; j++) if (ok(j)) return j; return -1; };
  const last = () => { for (let j = n - 1; j >= 0; j--) if (ok(j)) return j; return -1; };
  const onKeyDown = (e) => {
    if (!n) return;
    let i = cur;
    if (e.key === "ArrowDown" || e.key === "ArrowRight") i = cur < 0 ? first() : step(cur, 1);
    else if (e.key === "ArrowUp" || e.key === "ArrowLeft") i = cur < 0 ? last() : step(cur, -1);
    else if (e.key === "Home") i = first();
    else if (e.key === "End") i = last();
    else if (e.key === "Enter" && cur >= 0 && onOpen) { e.preventDefault(); onOpen(cur, host.current?.querySelector(`[data-row="${cur}"]`)); return; }
    else if (e.key === "Escape") { go(-1, false); return; }
    else return;
    e.preventDefault();
    go(i);
  };
  // 포커스만으로 첫 항목이 열린다(04 §3 공통). 마우스로 누른 포커스는 건너뛴다
  const onFocus = (e) => { if (cur < 0 && e.target === e.currentTarget && e.currentTarget.matches(":focus-visible")) go(first()); };
  const onBlur = (e) => { if (!e.currentTarget.contains(e.relatedTarget)) go(-1, false); };
  return { host, cur, go, live, hostProps: { ref: host, tabIndex: n ? 0 : undefined, onKeyDown, onFocus, onBlur } };
}

/** sr-only live 영역 */
const Live = ({ text }) => <div className="sr-only" aria-live="polite">{text}</div>;

/** 행 호스트 hover 공통 — 마우스는 useMarkHost(연동 250ms 뒤), 키보드는 nav(즉시). 반환 = 호스트 ref · 행 클래스 · 툴팁 */
function useRowTip(nav, { onActive, ok, content, place = "auto", frame = "C" }) {
  const rowEl = (i) => nav.host.current?.querySelector(`[data-row="${i}"]`) || null;
  const mk = useMarkHost("data-row", { ok, link: (i) => onActive?.(i, rowEl(i)), unlink: () => onActive?.(-1, null) });
  const ref = useCallback((el) => { nav.host.current = el; mk.ref(el); }, [nav.host, mk.ref]);
  const me = mk.linked >= 0 ? mk.linked : nav.cur;
  const ti = mk.hov ? mk.hov.i : nav.cur;
  const body = ti >= 0 ? content(ti) : null;
  // place "auto" = 넓은 행 커서 추종 · 키보드 행 아래(03 §4-4), "beside" = 행 오른쪽(화면 끝이면 왼쪽, P-03f · 종목 기여 · H-08)
  const cursor = place === "auto" && mk.hov && mk.hov.how === "hover" && mk.hov.pt;
  const tip = body ? (
    <Tip anchor={cursor ? mk.hov.pt : () => rowEl(ti)} place={cursor ? "cursor" : place === "auto" ? "below" : place} frame={frame}>{body}</Tip>
  ) : null;
  return { ref, me, tip, dimCls: me >= 0 ? " hv-dim" : "", rowCls: (i) => (me === i ? " hv-me" : "") };
}
const toneOf = (v) => (v > 0 ? "up" : v < 0 ? "dn" : "");

/* ───────────────────────── 식 줄 ───────────────────────── */

/**
 * 식 줄 — items[0] 이 결과, 나머지가 항. item = { name, v, text, tone: 'pnl'(손익색) | 'ink', glyph(▲▼) }.
 * signOp = 음수 항을 연산자 `−` + 부호 없는 값으로(P-05f). 기본은 `+` + 부호 값(H-04).
 * `=` · `+` 는 화면 글자에만 쓰고 aria-label 은 쉼표 나열이다(03 §5-2).
 * size = 'md'(H-04: 26 · 값 15px) | 'sm'(P-05f: 24 · 값 14px)
 */
export function EqLine({ items, signOp = false, size = "md", className = "" }) {
  const unsigned = (t) => String(t).replace(/^[+−-]/, "");
  const aria = items.map((x) => `${x.name} ${x.text}`).join(", ");
  return (
    <div className={`vz-eq vz-eq-${size} ${className}`} role="group" aria-label={aria}>
      {items.map((x, k) => {
        const neg = signOp && k > 1 && x.v < 0; // `=` 바로 뒤 첫 항은 연산자 자리가 없으니 부호를 값에 남긴다
        const op = k === 0 ? null : k === 1 ? "=" : neg ? MINUS : "+";
        const tone = x.tone === "pnl" ? ` cl-${dir(x.v)}` : "";
        return (
          <span className="vz-eq-t" key={x.name} aria-hidden="true">
            {op && <span className="vz-eq-op">{op}</span>}
            <span className="vz-eq-n">{x.name}</span>
            <b className={`cl-num${tone}`}>{x.glyph && dir(x.v) !== "flat" ? <span className="vz-g">{x.v > 0 ? "▲" : "▼"} </span> : null}{neg ? unsigned(x.text) : x.text}</b>
          </span>
        );
      })}
    </div>
  );
}

/* ───────────────────────── 공통 0축 n행 발산 ───────────────────────── */

/** 행 치수 프리셋(03 §3-3 · 04 §3.3 · 05 §3.4~3.6) — row 행 높이, gap 행 간격, cols 열, cg 열 간격, track · bar 굵기, axis 0축 위아래 연장 */
export const ZERO_LAYOUT = {
  h04: { row: 16, gap: 0, cols: "40px minmax(0,1fr) 64px", cg: 6, track: 10, bar: 10, axis: 3, lab: "vz-z-lab-12", val: "vz-z-val-12" },
  factor: { row: 24, gap: 10, cols: "44px minmax(0,1fr) 68px", cg: 10, track: 14, bar: 10, axis: 5, lab: "vz-z-lab-13", val: "vz-z-val-13" },
  scope: { row: 32, gap: 0, cols: "64px minmax(0,1fr) 56px", cg: 8, track: 14, bar: 10, axis: 9, lab: "vz-z-lab-2", val: "vz-z-val-12" },
  contrib: { row: 24, gap: 6, cols: "minmax(0,1.3fr) minmax(0,1fr) 68px", cg: 10, track: 14, bar: 10, axis: 5, lab: "vz-z-lab-13", val: "vz-z-val-13" },
};

/**
 * 공통 0축 n행 발산 막대.
 * rows = [{ key, label, sub?(라벨 아래 둘째 줄, 예 평가금), v(숫자 | null), text(값 글자), kind? }]
 *   kind 'ref'     = 막대 없이 라벨 · 값만 + 그 값 위치에 모든 행을 가로지르는 세로 기준선(P-03f 전체)
 *   kind 'pending' = 라벨 + `집계 준비 중`(막대 · 값 없음)
 *   kind 'other'   = 채움 없음 + 1px 점선(`그 외 n`)
 *   kind 'blank'   = 빈 행(높이만 유지)
 *   current        = 이름 700 + aria-current(P-03f 선택 묶음)
 *   tone           = 'pnl'(기본, 값 손익색) | 'ink'
 * 0축 위치 = 음 최대 |값| ÷ (음 최대 + 양 최대) — ref 행 값 포함, 빈 칸 없음. 0이 아닌 작은 값은 최소 2px, 0은 2px 눈금.
 * layout = ZERO_LAYOUT 키 또는 같은 모양 객체. say(row, i) = live 문장. onOpen(row, i, el) = 클릭 · Enter(행에 open !== false 일 때)
 */
export function ZeroRows({ rows, layout = "factor", label, say, onOpen, onActive, tip, tipPlace = "auto", tipFrame = "C", role = "group", className = "" }) {
  const L = typeof layout === "string" ? ZERO_LAYOUT[layout] : layout;
  const vals = rows.filter((r) => r.kind !== "pending" && r.kind !== "blank" && r.v != null).map((r) => r.v);
  const neg = Math.max(0, ...vals.map((v) => -v)), pos = Math.max(0, ...vals);
  const span = neg + pos || 1, x0 = neg / span;
  const ref = rows.find((r) => r.kind === "ref" && r.v != null);
  const live = (i) => (say ? say(rows[i], i) : `${rows[i].label} ${rows[i].text ?? ""}`);
  const can = (i) => rows[i].kind !== "blank";
  const open = onOpen && ((i, el) => rows[i].open !== false && rows[i].kind !== "pending" && onOpen(rows[i], i, el));
  const nav = useRowNav(rows.length, { say: live, onOpen: open, onActive, ok: can });
  // 기본 상자는 값 있는 막대 행만. tip(row, i)을 주면 빈 행 밖 모든 행(기준 · 준비 중 포함)을 부르는 쪽이 정한다(null = 상자 없음)
  const barOk = (i) => rows[i] && rows[i].v != null && !["blank", "pending", "ref"].includes(rows[i].kind);
  const tipOk = tip ? (i) => !!rows[i] && rows[i].kind !== "blank" : barOk;
  const mag = rows.filter((r, i) => barOk(i) && r.kind !== "other").reduce((t, r) => t + Math.abs(r.v), 0) || 1;
  const rt = useRowTip(nav, {
    onActive, ok: tipOk, place: tipPlace, frame: tipFrame,
    content: (i) => {
      if (!tipOk(i)) return null;
      if (tip) return tip(rows[i], i);
      const r = rows[i], tone = r.tone === "ink" ? "" : toneOf(r.v);
      return (
        <>
          <TipHead>{r.label}</TipHead>
          <TipHero cls={tone}>{r.text}</TipHero>
          {r.kind !== "other" && rows.filter((x, k) => barOk(k)).length > 1 && (
            <TipRow k="변동 크기 중" viz={<span className="t-comp" aria-hidden="true">{rows.map((x, k) => (barOk(k) && x.kind !== "other"
              ? <i key={k} style={{ flex: Math.abs(x.v) || 0.001, background: k === i ? `var(--bar-${x.v >= 0 ? "rise" : "fall"})` : undefined }} /> : null))}</span>}>
              {Math.round((Math.abs(r.v) / mag) * 100)}%
            </TipRow>)}
          {r.sub != null && <TipRow k="평가금">{r.sub}</TipRow>}
        </>
      );
    },
  });
  const lw = parseFloat(L.cols), vw = parseFloat(L.cols.split(" ").pop());
  const st = { "--vz-row": `${L.row}px`, "--vz-gap": `${L.gap}px`, "--vz-cols": L.cols, "--vz-cg": `${L.cg}px`, "--vz-track": `${L.track}px`, "--vz-bar": `${L.bar}px`, "--vz-axis": `${L.axis}px` };
  // 기준선 left = 라벨 + 열 간격 + 막대 영역 × 비율(05 §3.4). 라벨이 fr 이면 기준선은 행 안에 긋는다
  const refLeft = ref && /px$/.test(L.cols.split(" ")[0]) ? `calc(${lw + L.cg}px + (100% - ${lw + vw + 2 * L.cg}px) * ${((ref.v + neg) / span).toFixed(4)})` : null;
  return (
    <div className={`vz-zr ${className}`} style={st}>
      <div className={`vz-zr-host${rt.dimCls}`} role={role} aria-label={label} {...nav.hostProps} ref={rt.ref}>
        {rows.map((r, i) => {
          if (r.kind === "blank") return <div className="vz-zr-row vz-blank" key={r.key ?? `b${i}`} data-row={i} aria-hidden="true" />;
          const d = dir(r.v), w = r.v == null ? 0 : Math.abs(r.v) / span;
          const bar = r.kind === "pending" || r.kind === "ref" || r.v == null ? null
            : d === "flat" ? <i className="vz-zr-zero" style={{ left: pc(x0) }} />
              : <i className={`vz-zr-bar${r.kind === "other" ? " vz-other" : ` vz-${d}`}`} style={r.v > 0 ? { left: pc(x0), width: `max(2px, ${pc(w)})` } : { right: pc(1 - x0), width: `max(2px, ${pc(w)})` }} />;
          const clickable = open && r.open !== false && r.kind !== "pending";
          return (
            <div key={r.key ?? r.label} data-row={i} aria-current={r.current ? "true" : undefined}
              className={`vz-zr-row${nav.cur === i ? " vz-on" : ""}${r.current ? " vz-cur" : ""}${clickable ? " vz-click" : ""}${r.kind ? ` vz-k-${r.kind}` : ""}${rt.rowCls(i)}`}
              onClick={clickable ? (e) => open(i, e.currentTarget) : undefined}>
              <span className={`vz-zr-lab ${L.lab}`}><span className="vz-zr-nm">{r.label}</span>{r.sub != null && <span className="vz-zr-sub cl-num">{r.sub}</span>}</span>
              {r.kind === "pending" ? <span className="vz-zr-pend">집계 준비 중</span> : (
                <>
                  <span className="vz-zr-trk" aria-hidden="true">{bar}<i className="vz-zr-ax" style={{ left: pc(x0) }} /></span>
                  <span className={`vz-zr-val cl-num ${L.val}${r.kind === "other" || r.tone === "ink" ? "" : ` cl-${d}`}`}>{r.text}</span>
                </>
              )}
            </div>
          );
        })}
        {refLeft && <i className="vz-zr-ref" style={{ left: refLeft }} aria-hidden="true" />}
      </div>
      {rt.tip}
      <Live text={nav.live} />
    </div>
  );
}

/* ───────────────────────── 경고 기준 대비 % 막대 ───────────────────────── */

/** 판정 → [글리프, 클래스, 낭독 이름] (03 §2-1: 정상 ● --q-ok · 주의 ◐ --q-part · 경고 ◆ --st-warn) */
const VERDICT = { pass: ["●", "vz-ok", "정상"], caution: ["◐", "vz-part", "주의"], warn: ["◆", "vz-warn", "경고"], unknown: ["—", "", "판정 없음"] };

/** 경고 기준 대비 비율 — worse 'high'(이상이면 나쁨) = 현재 ÷ 경고, 'low'(이하이면 나쁨) = 경고 ÷ 현재. 값 없음 → null */
export function limitRatio(value, limit, worse = "high") {
  if (value == null || !limit) return null;
  if (worse === "low") return value > 0 ? limit / value : Infinity;
  return value / limit;
}

/**
 * 경고 기준 대비 % 막대(A-02). 6행이 단일 눈금(0 ~ 경고선 100%)을 쓰고 경고에 가까운 순으로 정렬한다.
 * rows = [{ key, name, value, caution, warn, worse:'high'|'low', verdict:'pass'|'caution'|'warn'|'unknown', fmt(v) → '25%', detail(이유 1줄) }]
 * 띠 3(정상 < 주의 < 경고, --band-*) + 경고선 1px 점선(--bullet-limit) + 현재 막대(--bullet-value) + 막대 끝 % 라벨.
 * 숫자 열 = `현재 / 경고 기준`(`25% / ≥40%`). 행을 누르거나 Enter 로 이유 1줄을 펼친다.
 */
export function LimitBars({ rows, label = "쏠림 점검", sort = true, className = "" }) {
  const id = useId();
  const list = useMemo(() => {
    const xs = rows.map((r) => ({ ...r, r: limitRatio(r.value, r.warn, r.worse), c: limitRatio(r.caution, r.warn, r.worse) }));
    // 경고에 가까운 순(비율 큰 순). 값 없음은 맨 아래
    return sort ? xs.sort((a, b) => (b.r ?? -1) - (a.r ?? -1)) : xs;
  }, [rows, sort]);
  const fin = list.map((x) => x.r).filter((v) => v != null && Number.isFinite(v));
  // 눈금 끝 = max(125%, 최대 비율 + 여유) — 100% 경고선 오른쪽에 경고 띠가 늘 보인다
  const top = Math.max(1.25, ...fin.map((v) => Math.ceil((v * 1.08) / 0.25) * 0.25));
  const at = (v) => pc(Math.min(1, Math.max(0, v / top)));
  const [opened, setOpened] = useState(() => new Set());
  const toggle = (k) => setOpened((s) => { const n = new Set(s); n.has(k) ? n.delete(k) : n.add(k); return n; });
  const op = (x) => (x.worse === "low" ? "≤" : "≥");
  const fmt = (x, v) => (x.fmt ? x.fmt(v) : String(v));
  const pctOf = (v) => (v == null ? "—" : Number.isFinite(v) ? `${Math.round(v * 100)}%` : "—");
  const say = (i) => {
    const x = list[i];
    return `${x.name} ${VERDICT[x.verdict]?.[2] || ""}, 현재 ${x.value == null ? "없음" : fmt(x, x.value)}, 경고 기준 ${op(x)}${fmt(x, x.warn)}, 경고 기준 대비 ${pctOf(x.r)}`;
  };
  const nav = useRowNav(list.length, { say, onOpen: (i) => toggle(list[i].key) });
  return (
    <div className={`vz-lb ${className}`}>
      <div className="vz-lb-host" role="group" aria-label={`${label} · ${list.length}행 · 경고에 가까운 순 · ↑/↓ 행 이동 · Enter 이유 펼침`} {...nav.hostProps}>
        <div className="vz-lb-head" aria-hidden="true">
          <span />
          <span>규칙</span>
          <span className="vz-lb-scale"><span style={{ left: 0 }}>0</span><span style={{ left: at(1) }}>경고 기준 100%</span></span>
          <span className="vz-lb-num">현재 / 경고 기준</span>
        </div>
        {list.map((x, i) => {
          const [g, gc] = VERDICT[x.verdict] || VERDICT.unknown;
          const on = opened.has(x.key);
          const c = x.c != null && Number.isFinite(x.c) ? Math.min(x.c, 1) : 1;
          return (
            <div key={x.key} className={`vz-lb-row${nav.cur === i ? " vz-on" : ""}`} data-row={i}>
              <button type="button" className="vz-lb-line" tabIndex={-1} aria-expanded={on} aria-controls={`${id}-${i}`} onClick={() => toggle(x.key)}>
                <span className={`vz-lb-g ${gc}`} aria-hidden="true">{g}</span>
                <span className="vz-lb-nm">{x.name}</span>
                <span className="vz-lb-trk" aria-hidden="true">
                  <i className="vz-band vz-band-ok" style={{ left: 0, width: at(c) }} />
                  <i className="vz-band vz-band-part" style={{ left: at(c), width: `calc(${at(1)} - ${at(c)})` }} />
                  <i className="vz-band vz-band-warn" style={{ left: at(1), right: 0 }} />
                  {x.r != null && <i className="vz-lb-val" style={{ width: `max(2px, ${at(Number.isFinite(x.r) ? x.r : top)})` }} />}
                  <i className="vz-lb-limit" style={{ left: at(1) }} />
                  {x.r != null && <span className="vz-lb-pct cl-num" style={x.r / top > 0.82 ? { right: `calc(100% - ${at(x.r)} + 4px)` } : { left: `calc(${at(Number.isFinite(x.r) ? x.r : top)} + 4px)` }}>{pctOf(x.r)}</span>}
                </span>
                <span className="vz-lb-num cl-num"><b>{x.value == null ? "—" : fmt(x, x.value)}</b> / {op(x)}{fmt(x, x.warn)}</span>
              </button>
              {on && <div className="vz-lb-why" id={`${id}-${i}`}>{x.detail}{x.caution != null && <span className="cl-num"> · 주의 {op(x)}{fmt(x, x.caution)} · 경고 {op(x)}{fmt(x, x.warn)}</span>}</div>}
            </div>
          );
        })}
      </div>
      <Live text={nav.live} />
    </div>
  );
}

/* ───────────────────────── 금액 발산 + 목표 편차 덤벨 ───────────────────────── */

const man = (v) => {
  const a = Math.abs(v);
  return a >= 1e8 ? `${(a / 1e8).toFixed(1).replace(/\.0$/, "")}억` : `${Math.round(a / 1e4).toLocaleString("ko-KR")}만`;
};
const pp = (v) => `${v > 0.05 ? "+" : v < -0.05 ? MINUS : ""}${Math.abs(v).toFixed(1)}%p`;
/** 편차 축 반폭 — 1·2·2.5·5×10ⁿ 중 값을 담는 가장 작은 눈금 */
const niceUp = (v) => { const p = 10 ** Math.floor(Math.log10(v || 1)), f = v / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p; };

/**
 * 금액 발산 막대 + 목표 편차 덤벨(A-05 · A-06). 본문 높이 = 26 × 행 수 + 머리 26.
 * rows = [{ key, name, trade(원, + 매수 · − 매도), before(%), after(%), target(%), band(±%p) }]
 * 왼쪽: 매도 ← · 매수 →, 길이 = |금액|, 라벨 `매수 67만`(--trade-buy/--trade-sell).
 * 오른쪽: 편차 %p 축, 모든 행의 목표 = 0(--db-target), 허용 띠(--db-band), 현재 ●(--db-now) → 이후 ○(--db-after).
 * 이후가 범위 밖이면 ◆ + 띠 끝까지 점선(--db-out).
 */
export function DevRows({ rows, label = "리밸런싱 결과", onActive, className = "" }) {
  const xs = rows.map((r) => {
    const b = r.before - r.target, a = r.after - r.target;
    return { ...r, b, a, out: Math.abs(a) > r.band + 1e-9, inAfter: Math.abs(a) <= r.band + 1e-9 };
  });
  const tmax = Math.max(1, ...xs.map((x) => Math.abs(x.trade || 0)));
  const dmax = niceUp(Math.max(1, ...xs.map((x) => Math.max(Math.abs(x.b), Math.abs(x.a), x.band))) * 1.1);
  const dx = (v) => pc(0.5 + Math.max(-1, Math.min(1, v / dmax)) / 2);
  const say = (i) => {
    const x = xs[i];
    const t = Math.abs(x.trade) < 1e4 ? "거래 없음" : `${x.trade > 0 ? "매수" : "매도"} ${Math.round(Math.abs(x.trade)).toLocaleString("ko-KR")}원`;
    return `${x.name} ${t}, 편차 ${pp(x.b)}에서 ${pp(x.a)}, 허용 ±${x.band}%p, ${x.inAfter ? "범위 안" : "범위 밖"}`;
  };
  const nav = useRowNav(xs.length, { say, onActive });
  const rt = useRowTip(nav, {
    onActive,
    content: (i) => {
      const x = xs[i], t = x.trade || 0;
      return (
        <>
          <TipHead chip={x.inAfter ? "● 범위 안" : "◆ 범위 밖"}>{x.name}</TipHead>
          <TipHero>{Math.abs(t) < 1e4 ? "거래 없음" : `${t > 0 ? "매수" : "매도"} ${man(t)}원`}</TipHero>
          <TipRow k="목표 편차">{pp(x.b)} → {pp(x.a)}</TipRow>
          <TipRow k="허용 범위">±{x.band}%p</TipRow>
        </>
      );
    },
  });
  return (
    <div className={`vz-dv ${className}`}>
      <div className={`vz-dv-host${rt.dimCls}`} role="group" aria-label={`${label} · ${xs.length}행 · 금액과 목표 편차 · ↑/↓ 행 이동`} {...nav.hostProps} ref={rt.ref}>
        <div className="vz-dv-row vz-dv-head" aria-hidden="true">
          <span>범주</span>
          <span className="vz-dv-amt"><span>← 매도</span><span>매수 →</span></span>
          <span className="vz-dv-db"><span style={{ left: 0 }}>{MINUS}{dmax}</span><span style={{ left: "50%" }}>목표</span><span style={{ right: 0 }}>+{dmax}%p</span></span>
        </div>
        {xs.map((x, i) => {
          const t = x.trade || 0, w = Math.abs(t) / tmax * 0.62 / 2, buy = t > 0;
          const lo = Math.min(x.b, x.a), hi = Math.max(x.b, x.a);
          // 이후가 띠 밖이면 이후 점 → 가까운 띠 끝까지 점선
          const gap = x.out ? (x.a > 0 ? [x.band, x.a] : [x.a, -x.band]) : null;
          return (
            <div key={x.key ?? x.name} className={`vz-dv-row${nav.cur === i ? " vz-on" : ""}${x.out ? " vz-out" : ""}${rt.rowCls(i)}`} data-row={i}>
              <span className="vz-dv-nm">{x.out && <span className="vz-g vz-warn" aria-hidden="true">◆ </span>}{x.name}</span>
              <span className="vz-dv-amt" aria-hidden="true">
                <i className="vz-dv-ax" />
                {Math.abs(t) >= 1e4 && <>
                  <i className={`vz-dv-bar ${buy ? "vz-buy" : "vz-sell"}`} style={buy ? { left: "50%", width: `max(2px, ${pc(w)})` } : { right: "50%", width: `max(2px, ${pc(w)})` }} />
                  <span className="vz-dv-lbl cl-num" style={buy ? { left: `calc(50% + ${pc(w)} + 4px)` } : { right: `calc(50% + ${pc(w)} + 4px)` }}>{buy ? "매수" : "매도"} {man(t)}</span>
                </>}
              </span>
              <span className="vz-dv-db" aria-hidden="true">
                <i className="vz-dv-trk" />
                <i className="vz-dv-band" style={{ left: dx(-x.band), width: `calc(${dx(x.band)} - ${dx(-x.band)})` }} />
                <i className="vz-dv-tgt" />
                {gap && <i className="vz-dv-gap" style={{ left: dx(gap[0]), width: `calc(${dx(gap[1])} - ${dx(gap[0])})` }} />}
                <i className="vz-dv-link" style={{ left: dx(lo), width: `calc(${dx(hi)} - ${dx(lo)})` }} />
                <i className="vz-dv-now" style={{ left: dx(x.b) }} />
                <i className="vz-dv-after" style={{ left: dx(x.a) }} />
              </span>
            </div>
          );
        })}
      </div>
      {rt.tip}
      <Live text={nav.live} />
    </div>
  );
}
