/*
 * 성과 차트 2종(05 §3.3 P-02f 수익률 · §3.7 P-04f 하락 폭). 시안 docs/redesign/tools/performance/perf.tpl.html 의 그리기를 옮겼다.
 * 둘 다 틀 D(떠 있는 상자 없음): 크로스헤어 + 점 + x 날짜 알약(+ P-02f y 값 알약). 읽기 값은 부르는 쪽이 그린다(onScrub).
 * 호스트 tabindex=0 · role=img · ←/→ · Home/End · Esc, 키보드 포커스만으로 첫 날짜. live 문장은 opts.live 요소에 쓴다.
 * 색은 토큰만(--rise · --fall · --line-excl · --dd-*). 면 = 03 §3-6 D(기준선 0% → 극값 --pl-area-op · --dd-area-op 세로 그라데이션), 선 그림자 없음.
 */
import { areaGrad } from "./charts.js";
import { MINUS } from "./format.js";
import { intent } from "./tip.js";

const NS = "http://www.w3.org/2000/svg";
function el(tag, attrs, parent) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
  parent?.appendChild(e);
  return e;
}
/** areaGrad(charts.js) → defs 안 <linearGradient id>. 그릴 면이 없으면(극값 = 기준) null */
function gradEl(defs, id, g) {
  if (!g) return null;
  const lg = el("linearGradient", { id, gradientUnits: "userSpaceOnUse", x1: g.x1, y1: g.y1, x2: g.x2, y2: g.y2 }, defs);
  g.stops.forEach((st) => el("stop", { offset: st.offset, style: `stop-color:${st.color};stop-opacity:${st.opacity}` }, lg));
  return `url(#${id})`;
}
const sgn = (v) => (v > 0 ? "+" : v < 0 ? MINUS : "");
/** 퍼센트 값 → "+10.83%"(소수 2자리로 0이면 부호 없음) */
export const pc2 = (v) => { const r = +(v ?? 0).toFixed(2); return sgn(r) + Math.abs(r).toFixed(2) + "%"; };

/** 축 눈금(%) — 도메인 = 값 범위 + 4% 여유, 눈금 = 1 · 2 · 2.5 · 5 × 10ⁿ 간격 중 도메인 안 값(0 포함) */
function pctTicks(lo, hi, n = 5) {
  const pad = (hi - lo) * 0.04 || 1, a = lo - (lo < 0 ? pad : 0), b = hi + (hi > 0 ? pad : 0);
  const raw = (b - a) / n, p = 10 ** Math.floor(Math.log10(raw)), st = [1, 2, 2.5, 5, 10].map((m) => m * p).find((x) => x >= raw), t = [];
  for (let v = Math.ceil(a / st) * st; v <= b + 1e-9; v += st) t.push(+v.toFixed(6));
  return { a, b, t, st };
}
const axP = (v, st) => (v === 0 ? "0%" : `${sgn(v)}${Math.abs(v).toFixed(st % 1 ? 1 : 0)}%`);
/** x축: 홀수 달 `n월`, 1월은 `YY년 1월`. 기간이 4개월 미만이면 달 경계마다(1개월 · 3개월에 라벨이 0~1개만 남지 않게) */
function monthLabs(dates, X, s, H) {
  let last = "";
  const every = (Date.parse(dates[dates.length - 1]) - Date.parse(dates[0])) / 864e5 < 120;
  dates.forEach((d, i) => {
    const m = d.slice(0, 7);
    if (m !== last && i > 0 && (every || +m.slice(5) % 2 === 1)) {
      const t = el("text", { x: X(i), y: H - 4, "text-anchor": "middle", class: "pf-ax" }, s);
      t.textContent = +m.slice(5) === 1 ? `${m.slice(2, 4)}년 1월` : `${+m.slice(5)}월`;
    }
    last = m;
  });
}
/** 스크럽 알약(--scrub-pill-*) */
function pill(s, x, y, txt, anchor = "middle") {
  const g = el("g", { class: "pf-pill" }, s);
  const t = el("text", { x, y: y + 4, "text-anchor": anchor }, g);
  t.textContent = txt;
  const w = t.getComputedTextLength() + 10;
  const rx = anchor === "middle" ? x - w / 2 : anchor === "end" ? x - w + 5 : x - 5;
  g.insertBefore(el("rect", { x: rx, y: y - 9, width: w, height: 18, rx: 4 }), t);
  return g;
}
/** 시간축 호스트 공통 — 틀 D 스크럽(상자 없음). 마우스 = tip.js intent("scrub")(0.5px/ms 이하 80ms 뒤 시작, 열린 뒤 끊김 없이 따라감)
 *  · 클릭 = 그 날짜 고정(다시 클릭 · Esc · 바깥 누름 해제, U-4 A), 터치 = 누른 채 끌기(떼면 최근 값), 키보드 = 포커스 즉시 · ←/→ · Home/End · Esc.
 *  show(i, speak, pinned) / clear() */
function bindScrub(host, s, n, X0, W0, { show, clear }) {
  const at = (cx) => { const r = host.getBoundingClientRect(); return Math.max(0, Math.min(n - 1, Math.round(((cx - r.left - X0) / W0) * (n - 1)))); };
  let i = -1;
  const hv = intent(s, "scrub", { group: host, clickPin: true, at: (x) => at(x), open: (k, how) => { i = k; show(k, how === "key", how === "pin"); }, close: () => { i = -1; clear(); } });
  s.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse") return; s.setPointerCapture?.(e.pointerId); show(at(e.clientX), false); });
  s.addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse" && e.buttons) show(at(e.clientX), false); });
  const up = (e) => { if (e.pointerType !== "mouse") clear(); };
  s.addEventListener("pointerup", up);
  s.addEventListener("pointercancel", up);
  const go = (k) => hv.show(Math.max(0, Math.min(n - 1, k)), "key");
  host.tabIndex = 0;
  host.onkeydown = (e) => {
    if (e.key === "ArrowRight" || e.key === "ArrowDown") go(i + 1);
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") go(i < 0 ? n - 1 : i - 1);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(n - 1);
    else if (e.key === "Escape") { hv.hide("esc"); return; }
    else return;
    e.preventDefault();
  };
  host.onfocus = () => { if (host.matches(":focus-visible")) go(Math.max(i, 0)); };
  host.onblur = () => hv.hide();
}

/**
 * P-02f 수익률. series = [{ k, nm, v[], main?, stroke?, dash?, w? }] — series[0] = 주선(0 위 --rise · 아래 --fall + 같은 색 12% 면).
 * evIdx = 재산정 날 인덱스(○ 표식). fd = 날짜 표기. onScrub(i | null, pinned) = 범례 읽기 값(pinned = 클릭 고정 → '고정' 칩). label = 호스트 aria-label
 * 축 왼쪽 44, 오른쪽 여백 계열 1개 10 · 2개 이상 100(끝 라벨 칸, 13px 간격으로 밀어 겹침 0)
 */
export function retChart(host, W, { dates, series, evIdx = [], fd, onScrub, live, label }) {
  host.innerHTML = "";
  host.onkeydown = host.onfocus = host.onblur = null;
  const n = dates.length;
  if (n < 2) return;
  const multi = series.length > 1;
  const H = host.clientHeight || 260, L = 44, Rr = multi ? 100 : 10, T = 8, B = 20;
  const all = series.flatMap((x) => x.v).filter((v) => v != null);
  const { a, b, t, st } = pctTicks(Math.min(0, ...all), Math.max(0, ...all));
  const X = (i) => L + (i / (n - 1)) * (W - L - Rr), Y = (v) => T + (1 - ((v ?? 0) - a) / (b - a)) * (H - T - B);
  const s = el("svg", { width: W, height: H, class: "pf-svg", "aria-hidden": "true" }, host);
  t.forEach((v) => {
    el("line", { x1: L, x2: W - Rr, y1: Y(v), y2: Y(v), class: v === 0 ? "pf-g0" : "pf-gl" }, s);
    el("text", { x: L - 6, y: Y(v) + 4, "text-anchor": "end", class: "pf-ax" }, s).textContent = axP(v, st);
  });
  monthLabs(dates, X, s, H);
  const id = "pr" + Math.random().toString(36).slice(2, 7), y0 = Y(0);
  const defs = el("defs", {}, s);
  el("rect", { x: 0, y: -20, width: W, height: y0 + 20 }, el("clipPath", { id: id + "u" }, defs));
  el("rect", { x: 0, y: y0, width: W, height: H }, el("clipPath", { id: id + "d" }, defs));
  const pth = (v) => v.map((x, i) => `${i ? "L" : "M"}${X(i).toFixed(1)},${Y(x).toFixed(1)}`).join("");
  const m = series[0].v, area = pth(m) + `L${X(n - 1)},${y0}L${X(0)},${y0}Z`;
  // 면 D: 0선 위 · 아래로 나눠 각 극값(보이는 구간) → 0선 0%. 극값이 0선과 1px 안이면 그쪽 면 없음
  const mv = m.filter((x) => x != null), far = { u: Y(Math.max(0, ...mv)), d: Y(Math.min(0, ...mv)) };
  for (const k of ["u", "d"]) {
    const fill = gradEl(defs, `${id}g${k}`, areaGrad(far[k], y0, k === "u" ? "rise" : "fall", "pl-area-op"));
    if (fill) el("path", { d: area, class: `pf-area-${k}`, fill, "clip-path": `url(#${id + k})` }, s);
  }
  series.slice(1).forEach((x) => el("path", { d: pth(x.v), class: `pf-ln pf-ln-${x.k}` }, s));
  for (const k of ["u", "d"]) el("path", { d: pth(m), class: `pf-ln pf-main-${k}`, "clip-path": `url(#${id + k})` }, s);
  evIdx.forEach((i) => el("circle", { cx: X(i), cy: Y(m[i]), r: 3.5, class: "pf-ev" }, s));
  el("circle", { cx: X(n - 1), cy: Y(m[n - 1]), r: 3, class: (m[n - 1] ?? 0) >= 0 ? "pf-end-up" : "pf-end-down" }, s);
  // 끝 라벨: 계열 2개 이상일 때만, 13px 간격으로 아래로 밀어 겹침 0
  if (multi) {
    const labs = series.map((x) => ({ x, y: Y(x.v[n - 1]) })).sort((p, q) => p.y - q.y);
    labs.forEach((l, k) => { if (k && l.y - labs[k - 1].y < 13) l.y = labs[k - 1].y + 13; });
    labs.forEach((l) => {
      const v = l.x.v[n - 1];
      const cls = l.x.main ? ((v ?? 0) >= 0 ? "pf-lab-up" : "pf-lab-down") : `pf-lab-${l.x.k}`;
      el("text", { x: X(n - 1) + 6, y: Math.min(H - B, Math.max(T + 8, l.y)) + 4, class: `pf-lab ${cls}`, "data-k": l.x.k }, s).textContent = `${l.x.nm} ${pc2(v)}`;
    });
  }
  const cross = el("line", { y1: T, y2: H - B, class: "pf-cross", visibility: "hidden" }, s);
  const dots = series.map((x) => el("circle", { r: 3.5, class: `pf-dot pf-dot-${x.main ? "main" : x.k}`, visibility: "hidden" }, s));
  let pills = [];
  const show = (i, speak, pinned) => {
    cross.setAttribute("x1", X(i)); cross.setAttribute("x2", X(i)); cross.setAttribute("visibility", "visible");
    dots.forEach((d, k) => { d.setAttribute("cx", X(i)); d.setAttribute("cy", Y(series[k].v[i])); d.setAttribute("visibility", "visible"); });
    pills.forEach((p) => p.remove());
    pills = [pill(s, Math.min(Math.max(X(i), L + 30), W - Rr - 30), H - 9, fd(dates[i])), pill(s, 4, Y(m[i]), pc2(m[i]), "start")];
    onScrub?.(i, !!pinned);
    if (speak && live) live.textContent = `${fd(dates[i])} · ${series.map((x) => `${x.nm} ${pc2(x.v[i])}`).join(" · ")}`;
  };
  const clear = () => {
    cross.setAttribute("visibility", "hidden"); dots.forEach((d) => d.setAttribute("visibility", "hidden"));
    pills.forEach((p) => p.remove()); pills = [];
    onScrub?.(null);
  };
  bindScrub(host, s, n, L, W - L - Rr, { show, clear });
  host.setAttribute("role", "img");
  host.setAttribute("aria-label", label);
  host.setAttribute("aria-description", "←/→ 날짜 이동");
}

/** 하락 폭 계열의 표식 — 최대 하락 저점(lo), 그 직전 0 지점(pk = 고점), 저점 뒤 첫 0 지점(ri = 회복, 없으면 -1). 하락이 없으면 null */
export function ddMarks(v) {
  if (v.length < 2) return null;
  let lo = 0;
  v.forEach((x, i) => { if ((x ?? 0) < (v[lo] ?? 0)) lo = i; });
  if (!((v[lo] ?? 0) < 0)) return null;
  let pk = lo;
  while (pk > 0 && (v[pk] ?? 0) < -1e-9) pk--;
  const ri = v.findIndex((x, i) => i > lo && (x ?? 0) >= -1e-9);
  return { pk, lo, ri };
}

/**
 * P-04f 하락 폭. v = drawdown_pct[], mk = ddMarks(v). onScrub(i | null, pinned) = 머리 주석 읽기 값.
 * 표식 라벨 위치 규칙(05 §3.7): y 도메인 아래 끝을 늘려 저점 밑 라벨 줄 18px 확보, 저점 라벨은 저점 바로 아래(기준선 = 저점 + 14).
 * 가로는 저점 x 에서 오른쪽, 플롯 끝을 넘으면 왼쪽(끝 정렬). 회복 라벨이 저점 라벨과 겹치면 눈금 왼쪽(끝 정렬)
 */
export function ddChart(host, W, { dates, v, mk, fd, onScrub, live, label }) {
  host.innerHTML = "";
  host.onkeydown = host.onfocus = host.onblur = null;
  const n = dates.length;
  if (n < 2) return;
  const H = host.clientHeight || 160, L = 44, Rr = 10, T = 6, B = 20, LAB = 18, ph = H - T - B;
  const mn = Math.min(...v.map((x) => x ?? 0)), lo = mk ? v[mk.lo] : 0;
  const { a, b, t, st } = pctTicks(mn < 0 ? (mn * ph) / (ph - LAB) : mn, 0, 4);
  const X = (i) => L + (i / (n - 1)) * (W - L - Rr), Y = (x) => T + (1 - ((x ?? 0) - a) / (b - a)) * (H - T - B);
  const s = el("svg", { width: W, height: H, class: "pf-svg", "aria-hidden": "true" }, host);
  t.forEach((x) => {
    el("line", { x1: L, x2: W - Rr, y1: Y(x), y2: Y(x), class: x === 0 ? "pf-g0" : "pf-gl" }, s);
    el("text", { x: L - 6, y: Y(x) + 4, "text-anchor": "end", class: "pf-ax" }, s).textContent = axP(x, st);
  });
  monthLabs(dates, X, s, H);
  const pth = v.map((x, i) => `${i ? "L" : "M"}${X(i).toFixed(1)},${Y(x).toFixed(1)}`).join("");
  // 면 D: 0선 0% → 최대 저점 --dd-area-op(깊을수록 진함)
  const ddFill = gradEl(el("defs", {}, s), "dd" + Math.random().toString(36).slice(2, 7), areaGrad(Y(mn), Y(0), "ink", "dd-area-op"));
  if (ddFill) el("path", { d: pth + `L${X(n - 1)},${Y(0)}L${X(0)},${Y(0)}Z`, class: "pf-dd-area", fill: ddFill }, s);
  el("path", { d: pth, class: "pf-dd-line" }, s);
  const ddP = (x) => `${MINUS}${Math.abs(x).toFixed(2)}%`;
  if (mk) {
    el("circle", { cx: X(mk.pk), cy: Y(0), r: 3.5, class: "pf-dd-peak" }, s);
    el("circle", { cx: X(mk.lo), cy: Y(lo), r: 3, class: "pf-dd-low" }, s);
    const lt = el("text", { x: X(mk.lo), y: Y(lo) + 14, class: "pf-mk" }, s);
    lt.textContent = `최대 ${ddP(lo)} · ${fd(dates[mk.lo])}`;
    if (X(mk.lo) + lt.getComputedTextLength() > W - Rr) lt.setAttribute("text-anchor", "end");
    if (mk.ri >= 0) {
      el("line", { x1: X(mk.ri), x2: X(mk.ri), y1: Y(0) - 4, y2: H - B, class: "pf-g0" }, s);
      const rt = el("text", { x: X(mk.ri) + 4, y: H - B - 4, class: "pf-mk pf-mk-m" }, s);
      rt.textContent = `회복 ${fd(dates[mk.ri])}`;
      const A = lt.getBBox(), R = rt.getBBox();
      if (!(A.x + A.width <= R.x || R.x + R.width <= A.x || A.y + A.height <= R.y || R.y + R.height <= A.y)) { rt.setAttribute("x", X(mk.ri) - 4); rt.setAttribute("text-anchor", "end"); }
    }
  }
  const cross = el("line", { y1: T, y2: H - B, class: "pf-cross", visibility: "hidden" }, s);
  const dot = el("circle", { r: 3.5, class: "pf-dot pf-dot-dd", visibility: "hidden" }, s);
  let pl = null;
  const show = (i, speak, pinned) => {
    cross.setAttribute("x1", X(i)); cross.setAttribute("x2", X(i)); cross.setAttribute("visibility", "visible");
    dot.setAttribute("cx", X(i)); dot.setAttribute("cy", Y(v[i])); dot.setAttribute("visibility", "visible");
    pl?.remove();
    pl = pill(s, Math.min(Math.max(X(i), L + 30), W - Rr - 30), H - 9, fd(dates[i]));
    const r = onScrub?.(i, !!pinned);
    if (speak && live && r) live.textContent = r;
  };
  const clear = () => { cross.setAttribute("visibility", "hidden"); dot.setAttribute("visibility", "hidden"); pl?.remove(); pl = null; onScrub?.(null); };
  bindScrub(host, s, n, L, W - L - Rr, { show, clear });
  host.setAttribute("role", "img");
  host.setAttribute("aria-label", label);
  host.setAttribute("aria-description", "←/→ 날짜 이동");
}
