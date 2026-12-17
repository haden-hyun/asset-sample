/*
 * 데이터 2화면(수기 입력 · 흐름) 전용 — 데이터 마크 호스트 하나의 hover · 키보드 · 낭독을 한 번에 묶는다.
 * 시간은 tip.js intent("mark")(useMarkHost): 상자는 머무름 200ms, 이웃 즉시, 연동(link)은 툴팁 250ms 뒤.
 * 키보드는 호스트 tabindex=0 → 화살표가 마크를 옮기고 상자 · 연동을 즉시 연다(03 §4-5 '키보드 포커스 0ms'), Esc 닫음, blur 닫음.
 *
 *   const m = useMarks("data-n", { keys, nav, tip, say, place, cursor, onLink });
 *   <div {...m.host}> … <i data-n={k} className={m.on(k) ? "hv-me" : ""} /> … </div>{m.tip}{m.live}
 *
 * keys = 마크 키 목록(숫자, 화면 순서) · nav(cur, e.key) → 다음 키 | undefined(기본: ↑↓←→ 목록 순서, Home/End)
 * tip(k) → JSX | null · say(k) → 낭독 문장 · place = 요소 기준 자리("beside" | "below") · cursor = 마우스는 커서 추종
 * onLink(k | -1, how) — 경로 강조 같은 연동. 마우스는 툴팁 250ms 뒤, 키보드는 즉시
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { Tip, useMarkHost } from "./tip.jsx";

export function useMarks(attr, { keys, nav, tip, say, place = "beside", keyPlace = place, cursor = false, frame = "A", onLink, label }) {
  const keysRef = useRef(keys);
  keysRef.current = keys;
  const linkRef = useRef(onLink);
  linkRef.current = onLink;
  const mk = useMarkHost(attr, {
    ok: (k) => keysRef.current.includes(k),
    link: (k) => linkRef.current?.(k, "hover"),
    unlink: () => linkRef.current?.(-1, "hover"),
  });
  const [cur, setCur] = useState(null);   // 키보드 마크
  const [live, setLive] = useState("");
  const go = useCallback((k) => {
    setCur(k);
    linkRef.current?.(k == null ? -1 : k, "key");
    if (k != null && say) setLive(say(k));
  }, [say]);
  // 데이터가 바뀌어 키가 사라지면 키보드 자리를 비운다
  useEffect(() => { if (cur != null && !keys.includes(cur)) setCur(null); }, [keys, cur]);

  const step = (k, key) => {
    const ks = keysRef.current, i = ks.indexOf(k);
    if (key === "Home") return ks[0];
    if (key === "End") return ks[ks.length - 1];
    if (key === "ArrowDown" || key === "ArrowRight") return ks[Math.min(ks.length - 1, i + 1)];
    if (key === "ArrowUp" || key === "ArrowLeft") return ks[Math.max(0, i - 1)];
    return undefined;
  };
  const onKeyDown = (e) => {
    if (!keysRef.current.length) return;
    if (e.key === "Escape") { if (cur != null) { go(null); e.preventDefault(); } return; }
    if (e.key === "Enter" || e.key === " ") return;
    const from = cur ?? keysRef.current[0];
    const to = cur == null && /^Arrow/.test(e.key) ? from : (nav?.(from, e.key) ?? step(from, e.key));
    if (to === undefined) return;
    e.preventDefault();
    go(to);
  };
  const host = {
    ref: mk.ref, tabIndex: 0, onKeyDown,
    onBlur: (e) => { if (!e.currentTarget.contains(e.relatedTarget)) go(null); },
  };
  const k = cur ?? (mk.hov ? mk.hov.i : null);
  const body = k != null && tip ? tip(k) : null;
  const byEl = () => mk.host.current?.querySelector(`[${attr}="${k}"]`);
  const mouse = cur == null && mk.hov?.pt && cursor;
  const node = body ? (
    <Tip anchor={mouse ? () => mk.hov.pt : byEl} place={mouse ? "cursor" : cur != null ? keyPlace : place} frame={frame}>{body}</Tip>
  ) : null;
  return {
    host, cur, k, go,
    linked: cur ?? mk.linked,
    on: (x) => x === k,
    tip: node,
    live: <span className="sr-only" aria-live="polite">{live}</span>,
    label,
  };
}
