/*
 * 오른쪽 드로어(ov-d) 너비 조정 손잡이 — 06 §5.1. 왼쪽 가장자리 8px, WAI-ARIA window splitter 패턴.
 * 끌기(포인터 캡처) · ←/→ 16px(Shift 64) · Home/End 최소/최대 · 두 번 누름 = 기본 폭. ≤760 은 CSS 가 숨긴다(전체 폭 시트).
 * 폭은 드로어 요소의 --ov-w 로만 바꾸고(리렌더 없음, rAF), 놓을 때 localStorage 에 둔다(없거나 막히면 기본 폭).
 */
import { useCallback, useEffect, useRef, useState } from "react";

const MIN = 400, MAX = 960, GAP = 360; // GAP = 본문이 최소한 보이도록 남기는 폭
const maxW = () => Math.max(MIN, Math.min(MAX, (typeof innerWidth === "number" ? innerWidth : 1440) - GAP));
const clamp = (w) => Math.round(Math.min(maxW(), Math.max(MIN, w)));

function load(key, def) {
  try { const v = +localStorage.getItem(key); return v > 0 ? clamp(v) : def; } catch { return def; }
}
function save(key, w) {
  try { localStorage.setItem(key, String(w)); } catch { /* 저장 불가 — 이번 세션만 */ }
}

/** host = 드로어 요소 ref. 드로어에 className "ov-rs" 를 함께 붙여야 --ov-w 가 폭이 된다 */
export function DrawerResizer({ host, storageKey, def = 480, label = "드로어 너비" }) {
  const [w, setW] = useState(() => load(storageKey, def));
  const wRef = useRef(w);
  const raf = useRef(0);
  const drag = useRef(null);

  const apply = useCallback((nw, commit) => {
    const v = clamp(nw);
    wRef.current = v;
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => host.current?.style.setProperty("--ov-w", `${v}px`));
    if (commit) { setW(v); save(storageKey, v); }
  }, [host, storageKey]);

  useEffect(() => {
    host.current?.style.setProperty("--ov-w", `${w}px`);
    const onResize = () => { if (wRef.current > maxW()) apply(wRef.current, true); };
    addEventListener("resize", onResize);
    return () => { removeEventListener("resize", onResize); cancelAnimationFrame(raf.current); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const onPointerDown = (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* 합성 이벤트 등 — 캡처 없이도 move 는 손잡이 위에서 받는다 */ }
    drag.current = { x: e.clientX, w: wRef.current };
    host.current?.classList.add("ov-rs-drag");
  };
  const onPointerMove = (e) => {
    if (!drag.current) return;
    apply(drag.current.w + (drag.current.x - e.clientX), false); // 왼쪽으로 끌면 넓어진다
  };
  const end = () => {
    if (!drag.current) return;
    drag.current = null;
    host.current?.classList.remove("ov-rs-drag");
    apply(wRef.current, true);
  };
  const onKeyDown = (e) => {
    const step = e.shiftKey ? 64 : 16;
    let nw = null;
    if (e.key === "ArrowLeft") nw = wRef.current + step;
    else if (e.key === "ArrowRight") nw = wRef.current - step;
    else if (e.key === "Home") nw = MIN;
    else if (e.key === "End") nw = maxW();
    else if (e.key === "Enter") nw = def;
    if (nw == null) return;
    e.preventDefault();
    apply(nw, true);
  };

  return (
    <div className="ov-rs-h" role="separator" aria-orientation="vertical" aria-label={label} tabIndex={0}
      aria-valuenow={w} aria-valuemin={MIN} aria-valuemax={maxW()} aria-valuetext={`${w}픽셀`}
      title="끌어서 너비 조정 · 두 번 누르면 기본 너비"
      onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}
      onDoubleClick={() => apply(def, true)} onKeyDown={onKeyDown} />
  );
}
