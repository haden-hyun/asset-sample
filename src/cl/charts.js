/* SVG 차트 — host 요소 하나에 innerHTML 로 그린다. 색은 CSS 클래스·토큰으로만 지정한다(라이트/다크 자동). */
import { useEffect, useRef } from "react";
import { isoMs as T0, monthOf, niceStep } from "./format.js";
import { intent } from "./tip.js";

/** draw(host, width) 를 마운트·deps 변경·폭 변경 때 호출한다. 반환 = host 에 달 ref. */
export function useChart(draw, deps) {
  const ref = useRef(null);
  useEffect(() => {
    const host = ref.current;
    if (!host) return undefined;
    let raf = 0, lastW = -1;
    // 폭이 같으면 다시 그리지 않는다 — 그린 결과로 높이가 바뀌어 오는 ResizeObserver 알림은 건너뛴다
    const run = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const w = host.clientWidth;
        if (!w || w === lastW) return;
        lastW = w;
        draw(host, w);
      });
    };
    run();
    const ro = new ResizeObserver(run);
    ro.observe(host);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      host.ft?.destroy(); // body 에 띄운 상자(floatTip)는 차트와 함께 치운다
      host.ft = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return ref;
}

/** 월이 바뀌는 자리마다 'n월' 눈금(x(i) = 점 i 의 x). 첫 점은 그달 5일 이전일 때만 단다. */
export const monthTicks = (dates, x, y0) => {
  let xl = "", lm = -1;
  dates.forEach((d, i) => {
    const mo = monthOf(d);
    if (mo !== lm) {
      if (i > 0 || +String(d).slice(8, 10) <= 5)
        xl += `<text class="cl-ax" x="${x(i)}" y="${y0}" text-anchor="${i ? "middle" : "start"}">${mo}월</text>`;
      lm = mo;
    }
  });
  return xl;
};

/**
 * 가로 격자 눈금값 — 1·2·2.5·5×10ⁿ 간격 중 [lo, hi] 안에 max 줄 이하인 가장 촘촘한 간격(min 줄 미만이면 max+2 줄까지 허용).
 * from0 = 0 줄을 빼고 센다(막대 기준선). ok(v) = 라벨이 반올림 없이 읽히는 값만 허용.
 */
export function niceTicks(lo, hi, min = 4, max = 5, from0 = false, ok = null) {
  const at = (st) => {
    const t = [];
    for (let k = Math.ceil(lo / st - 1e-9); k * st <= hi + st * 1e-9; k++) if (!from0 || k) t.push(k ? k * st : 0);
    return t;
  };
  let st = niceStep((hi - lo) / (max + 4)), prev = null;
  for (let n = 0; n < 20; n++) {
    const t = at(st);
    if (ok && !t.every(ok)) { st = niceStep(st * 1.0001); continue; }
    if (t.length <= max) return t.length < min && prev && prev.length <= max + 2 ? prev : t;
    prev = t;
    st = niceStep(st * 1.0001);
  }
  // ok 를 만족하는 간격이 없으면 ok 없이 — 격자가 사라지지 않게
  return prev || (ok ? niceTicks(lo, hi, min, max, from0, null) : []);
}

/** 세로 격자 SVG — 월 경계(40일 이하는 월요일) 점선. ts = 점별 시각(ms), xs = 점별 x. 칸이 좁으면 분기·해 경계만. */
export function vGrid(ts, xs, y1, y2) {
  const N = ts.length, span = ts[N - 1] - ts[0], short = span <= 40 * 864e5;
  const mKey = (d) => d.getUTCFullYear() * 12 + d.getUTCMonth();
  const cand = [];
  let last = mKey(new Date(ts[0]));
  for (let i = 1; i < N; i++) {
    const d = new Date(ts[i]), key = mKey(d);
    if (short ? d.getUTCDay() === 1 : key !== last) cand.push([i, d.getUTCMonth()]);
    last = key;
  }
  const w = xs[N - 1] - xs[0], gap = w / (cand.length + 1);
  const keep = short || gap >= 18 ? cand : cand.filter(([, mo]) => (gap * 3 >= 18 ? mo % 3 === 0 : mo === 0));
  return keep.map(([i]) => `<line class="cl-grid-v" x1="${xs[i].toFixed(1)}" x2="${xs[i].toFixed(1)}" y1="${y1}" y2="${y2}"/>`).join("");
}

export const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/**
 * 꺾은선 면 세로 그라데이션(03 §3-6) — 면은 장식, 기준 쪽 끝은 늘 0%.
 * yFar = 진한 끝(보이는 구간 극값 y), yBase = 0% 끝(기준선 y: 0선 · 평단 · 플롯 바닥), color = 색 토큰, op = 불투명도 토큰(숫자).
 * gradientUnits="userSpaceOnUse" 좌표라 기간 · 크기가 바뀌면 다시 계산한다. 둘 차이가 1px 미만이면 null(면을 그리지 않는다).
 * 반환 { x1, y1, x2, y2, stops:[{offset, color, opacity}] } — SVG 문자열 · DOM · JSX 어디서든 같은 값으로 그린다. id 는 부르는 쪽이 차트마다 고유하게 준다.
 */
export function areaGrad(yFar, yBase, color, op) {
  if (!Number.isFinite(yFar) || !Number.isFinite(yBase) || Math.abs(yFar - yBase) < 1) return null;
  const c = `var(--${color})`;
  return {
    x1: 0, y1: +yFar.toFixed(1), x2: 0, y2: +yBase.toFixed(1),
    stops: [{ offset: 0, color: c, opacity: `var(--${op})` }, { offset: 1, color: c, opacity: 0 }],
  };
}

/**
 * 시간축 선 차트. series = [{v:[..], cls, color?, dy?,
 *   name?(계열 이름 — 리드아웃 · live), end?(false 면 끝 라벨 없음), dash?(stroke-dasharray), kind?('index' = 쉼/강조 지수 선)}]
 * opts: zero(기준선 값) · endFmt(선 끝 값 라벨) · band([a, b] 두 계열 사이 면) · hover(i)(옛 상자 툴팁 — 시계열은 스크럽이라 더 그리지 않고 키보드 · 스크럽만 켠다, readout 을 쓴다) · label(낭독 요약)
 *   면 채움 없음(03 §3-6: 비교선 · 다계열은 E). 기준선 면이 필요한 차트는 areaGrad 로 직접 그린다
 *   mr(오른쪽 여백 — 끝 라벨 칸, H-07 비교선 112) · readout(i | null → 카드 안 리드아웃, 03 §4-4. 떠 있는 상자 대신 부르는 쪽이 그린다)
 *   say(i → live 문장) · onHighlight(k | null → 강조된 지수 선, 타일 연동용)
 * hover 나 readout 을 주면 호스트가 키보드로 움직인다(tabindex 0, ←/→ · Home/End · Esc, aria-live).
 * 다 그린 뒤 host.lc = { highlight(k | null) } — 바깥(타일 hover · 포커스)에서 지수 선 k 를 강조한다(--line-index-hover, 끝 라벨 표시).
 */
export function lineChart(host, W, { dates, series, H, yFmt, zero, evIndex = [], hover, endFmt, band, label, mr, readout, say, onHighlight }) {
  const N = dates.length;
  host.onkeydown = null;
  host.onblur = null;
  host.lc = null;
  if (N < 2) { host.removeAttribute("tabindex"); host.removeAttribute("role"); host.innerHTML = `<p class="cl-goal-note">데이터 없음</p>`; return; }
  const live = !!(hover || readout);
  const m = { l: W < 520 ? 48 : 60, r: mr ?? (endFmt ? 64 : 12), t: 12, b: 28 }, pb = H - m.b;
  let lo = Infinity, hi = -Infinity;
  series.forEach((s) => s.v.forEach((v) => { if (v != null) { lo = Math.min(lo, v); hi = Math.max(hi, v); } }));
  if (zero != null) { lo = Math.min(lo, zero); hi = Math.max(hi, zero); }
  const pad = (hi - lo) * 0.08 || 1;
  lo -= pad; hi += pad;
  const x = (i) => m.l + (i / (N - 1)) * (W - m.l - m.r), y = (v) => m.t + ((hi - v) / (hi - lo)) * (pb - m.t);
  let g = vGrid(dates.map(T0), dates.map((_, i) => x(i)), m.t, pb);
  (H < 150 ? niceTicks(lo, hi, 3, 4) : niceTicks(lo, hi)).forEach((t) => {
    g += `<line class="cl-grid-l" x1="${m.l}" x2="${W - m.r}" y1="${y(t)}" y2="${y(t)}"/><text class="cl-ax" x="${m.l - 10}" y="${y(t) + 4}" text-anchor="end">${yFmt(t)}</text>`;
  });
  if (zero != null) g += `<line class="cl-base-l" x1="${m.l}" x2="${W - m.r}" y1="${y(zero)}" y2="${y(zero)}"/>`;
  let paths = "", ends = "";
  if (band) {
    const [a, b] = band.map((k) => series[k].v);
    const top = a.map((v, i) => (i ? "L" : "M") + x(i).toFixed(1) + "," + y(v ?? 0).toFixed(1)).join("");
    const bot = b.map((v, i) => "L" + x(i).toFixed(1) + "," + y(v ?? 0).toFixed(1)).reverse().join("");
    paths += `<path class="cl-area-div" d="${top}${bot}Z"/>`;
  }
  // 지수 선(kind 'index')은 쉼 상태로 먼저, 나머지(내 투자 등)는 위에 그린다
  const order = series.map((s, k) => k).sort((a, b) => (series[a].kind === "index" ? 0 : 1) - (series[b].kind === "index" ? 0 : 1));
  order.forEach((k) => {
    const s = series[k];
    let d = "";
    s.v.forEach((v, i) => { d += (i ? "L" : "M") + x(i).toFixed(1) + "," + y(v ?? 0).toFixed(1); });
    paths += `<path class="${s.cls || ""}${s.kind === "index" ? " cl-l-idx" : ""}" data-s="${k}" d="${d}"${s.dash ? ` stroke-dasharray="${s.dash}"` : ""}/>`;
    if (endFmt) {
      const v = s.v[N - 1], ex = x(N - 1), ey = y(v);
      const c = s.color || "accent";
      // 끝 라벨 끈 계열(end:false)도 지수 선이면 숨긴 라벨을 둔다 — 강조할 때만 보인다
      const opt = s.end === false ? (s.kind === "index" ? ` cl-end-opt" data-e="${k}` : null) : "";
      if (opt != null) ends += `<g class="cl-end${opt}"><circle class="cl-end-ring" cx="${ex}" cy="${ey}" r="4.5" style="stroke:var(--${c})"/><text class="cl-end-label" x="${ex + 9}" y="${ey + 4 + (s.dy || 0)}" style="fill:var(--${c})">${endFmt(v)}</text></g>`;
    }
  });
  const evm = evIndex.map((i) => `<circle class="cl-ev-ring" cx="${x(i)}" cy="${y(series[0].v[i])}" r="5"/>`).join("");
  // 크로스헤어 점: readout 이면 계열마다, 아니면 첫 계열 하나
  const dots = readout ? series.map((s, k) => `<circle class="cl-dot-s" data-d="${k}" r="3.5" style="fill:var(--${s.color || (s.kind === "index" ? "muted" : "accent")})"/>`).join("") : `<circle class="cl-dot-a" r="4.5"/>`;
  if (live) {
    host.setAttribute("role", "group");
    if (label) host.setAttribute("aria-label", label);
    host.setAttribute("aria-description", "←/→ 날짜 이동"); // 이름 = 명사 나열, 조작 안내 = 설명(03 §5-2 aria 구조)
    host.tabIndex = 0;
  }
  host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" ${live ? 'aria-hidden="true"' : `role="img"${label ? ` aria-label="${esc(label)}"` : ""}`}>${g}${paths}${evm}${ends}${monthTicks(dates, x, pb + 20)}
    ${live ? `<g class="xh" style="display:none"><line class="cl-cross" y1="${m.t}" y2="${pb}"/>${dots}</g><rect x="${m.l}" y="${m.t}" width="${W - m.l - m.r}" height="${pb - m.t}" fill="transparent" class="hit"/>` : ""}</svg>${live ? '<div class="sr-only" aria-live="polite"></div>' : ""}`;
  // 지수 선 강조 — ext = 바깥에서 건 강조(타일), hov = 선 위 hover. hov 가 우선
  let ext = null, hov = null;
  const paint = () => {
    const k = hov ?? ext;
    host.querySelectorAll(".cl-l-idx").forEach((p) => p.classList.toggle("on", +p.dataset.s === k));
    host.querySelectorAll(".cl-end-opt").forEach((e) => e.classList.toggle("on", +e.dataset.e === k));
  };
  const setHov = (k) => { if (k === hov) return; hov = k; paint(); onHighlight?.(k); };
  host.lc = { highlight: (k) => { ext = k ?? null; paint(); } };
  if (!live) return;
  // 시계열 = 틀 D 스크럽(03 §4-1 #3 · §4-4, tip.js intent "scrub"): 상자를 띄우지 않는다. 화면 값은 readout(i, pinned)(카드 안 리드아웃), 낭독은 say(i).
  // 마우스 클릭 = 그 날짜 고정(pinned = true → 리드아웃 '고정' 칩), 다시 클릭 · Esc · 바깥 누름 해제(U-4 A)
  const xh = host.querySelector(".xh"), sr = host.querySelector(".sr-only");
  const [ln] = xh.children;
  const show = (i, speak, pinned) => {
    xh.style.display = "";
    ln.setAttribute("x1", x(i)); ln.setAttribute("x2", x(i));
    if (readout) xh.querySelectorAll(".cl-dot-s").forEach((c) => { const v = series[+c.dataset.d].v[i]; c.setAttribute("cx", x(i)); c.setAttribute("cy", y(v ?? 0)); c.style.display = v == null ? "none" : ""; });
    else { const d0 = xh.children[1]; d0.setAttribute("cx", x(i)); d0.setAttribute("cy", y(series[0].v[i] ?? 0)); }
    readout?.(i, !!pinned);
    if (speak && say) sr.textContent = say(i);
  };
  const hide = () => { xh.style.display = "none"; readout?.(null); setHov(null); };
  const hit = host.querySelector(".hit");
  const idxAt = (e) => {
    const r = host.getBoundingClientRect(), sx = W / (r.width || W);
    return { i: Math.min(N - 1, Math.max(0, Math.round((((e.clientX - r.left) * sx - m.l) / (W - m.l - m.r)) * (N - 1)))), py: (e.clientY - r.top) * sx };
  };
  let ki = N, py = -1;
  const hv = intent(hit, "scrub", { group: host, clickPin: true, at: (cx) => idxAt({ clientX: cx, clientY: 0 }).i, open: (i, how) => { ki = i; show(i, how === "key", how === "pin"); lineAt(i); }, close: () => { ki = N; hide(); } });
  // 선 hover: 스크럽이 열려 있을 때 그 날짜에서 8px 안에 있는 가장 가까운 지수 선
  const lineAt = (i) => {
    if (py < 0) return;
    let best = null, bd = 8;
    series.forEach((s, k) => { if (s.kind === "index" && s.v[i] != null) { const d = Math.abs(y(s.v[i]) - py); if (d < bd) { bd = d; best = k; } } });
    setHov(best);
  };
  hit.addEventListener("pointermove", (e) => { const a = idxAt(e); py = a.py; if (xh.style.display !== "none") lineAt(a.i); });
  hit.addEventListener("pointerleave", () => { py = -1; });
  host.onkeydown = (e) => {
    let k = ki;
    if (e.key === "ArrowLeft") k = Math.max(0, Math.min(N, ki) - 1);
    else if (e.key === "ArrowRight") k = Math.min(N - 1, ki + 1);
    else if (e.key === "Home") k = 0;
    else if (e.key === "End") k = N - 1;
    else if (e.key === "Escape") { hv.hide("esc"); return; }
    else return;
    e.preventDefault();
    hv.show(k, "key");
  };
  host.onfocus = () => { if (host.matches(":focus-visible")) hv.show(N - 1, "key"); };
  host.onblur = () => hv.hide();
}
