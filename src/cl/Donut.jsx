/**
 * 자산 구성 도넛(08 §3.5 O-05) — 112 × 112, 바깥 반지름 56 · 두께 14 · 조각 사이 2, 아래 범례(행 18).
 * hover = 틀 A 변형(상자 없음): 조각 · 범례 행에 머무르면(tip.js intent "mark") 가운데가 `이름 / % / 금액`으로 바뀌고
 * 다른 조각 .38 흐림, 범례 행 --ink-wash. 떠나면 기본(sub + 합계). 키보드: 열 = 호스트(tabindex 0), ←/→ · Home/End · Esc, live 문장.
 * items = [{ key, label, value, color }], 1개면 도넛 대신 문장 `이름 100%`(G7). 클릭 없음(자산 종류 · 통화는 묶음이 아니다).
 */
import { useCallback, useRef, useState } from "react";
import { share } from "./format.js";
import { useIntent } from "./tip.jsx";

const R = 49, C = 2 * Math.PI * R, GAP = 2;

export function Donut({ id, title, items, total, sub, amt, say }) {
  const host = useRef(null);
  const [cur, setCur] = useState(-1);
  const [live, setLive] = useState("");
  const n = items.length;
  const hv = useIntent("mark", {
    at: (x, y) => {
      const m = document.elementFromPoint(x, y)?.closest?.("[data-dn]");
      return m && host.current?.contains(m) ? +m.dataset.dn : null;
    },
    open: (i, how) => { setCur(i); if (how === "key" && items[i]) setLive(say(items[i])); },
    close: () => setCur(-1),
  });
  const setHost = useCallback((el) => { host.current = el; hv(el); }, [hv]);
  if (n === 1) {
    return (
      <div className="po-dn">
        <h3>{title}</h3>
        <p className="po-dn1 cl-num">{items[0].label} 100%</p>
      </div>
    );
  }
  const key = (e) => {
    const k = ["ArrowRight", "ArrowDown"].includes(e.key) ? cur + 1 : ["ArrowLeft", "ArrowUp"].includes(e.key) ? cur - 1
      : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : null;
    if (k != null) { e.preventDefault(); hv.api.current?.show(((k % n) + n) % n, "key"); }
    else if (e.key === "Escape" && cur >= 0) { e.preventDefault(); hv.api.current?.hide("esc"); }
  };
  let acc = 0;
  const x = cur >= 0 ? items[cur] : null;
  return (
    <div className="po-dn po-host" id={id} ref={setHost} tabIndex={0} role="group" onKeyDown={key}
      aria-label={`${title} 비중, ${items.map((it) => `${it.label} ${share(it.value, total)}`).join(", ")}`}
      onFocus={(e) => { if (e.target === e.currentTarget && e.currentTarget.matches(":focus-visible")) hv.api.current?.show(Math.max(cur, 0), "key"); }}
      onBlur={() => hv.api.current?.hide("blur")}>
      <h3>{title}</h3>
      <div className="po-dnw">
        <svg width="112" height="112" aria-hidden="true">
          {items.map((it, i) => {
            const L = total ? (it.value / total) * C : 0, len = Math.max(1, L - GAP);
            const off = acc;
            acc += L;
            return (
              <circle key={it.key} data-dn={i} className={`po-dn-sg${x && i !== cur ? " po-dim" : ""}`} cx="56" cy="56" r={R} fill="none"
                stroke={it.color} strokeWidth="14" strokeDasharray={`${len.toFixed(2)} ${(C - len).toFixed(2)}`} strokeDashoffset={(-off).toFixed(2)}
                transform="rotate(-90 56 56)" />
            );
          })}
        </svg>
        <div className="po-dnc cl-num">
          {x ? <><small>{x.label}</small><b>{share(x.value, total)}</b><small>{amt(x.value)}</small></> : <><small>{sub}</small><b>{amt(total)}</b></>}
        </div>
      </div>
      <ul className="po-dnl">
        {items.map((it, i) => (
          <li key={it.key} data-dn={i} className={i === cur ? "on" : undefined}>
            <i aria-hidden="true" style={{ background: it.color }} /><span>{it.label}</span><b className="cl-num">{share(it.value, total)}</b>
          </li>
        ))}
      </ul>
      <span className="sr-only" aria-live="polite">{live}</span>
    </div>
  );
}
