/*
 * 배분 › 납입 차트 — 올해 누적 납입 계단 · 균등 페이스 점선 · 한도 가로선 · 오늘 점. x 축 = 1/1 ~ 12/31.
 * hover = 틀 D 스크럽(03 §4-1 #3, 상자 없음): 월 단위로 크로스헤어 + 점, 플롯 위 읽기 줄 `n월 · 누적 · 페이스`.
 * 시간은 tip.js intent("scrub")(80ms) · 마우스 클릭 = 그 달 고정(읽기 줄 끝 '고정', U-4 A), 키보드 ←/→ · Home/End 월 이동 · Esc, 터치는 누른 채 끌기. 이동마다 aria-live 문장.
 */
import { esc } from "./charts.js";
import { axWon, isoMs, krw, niceStep } from "./format.js";
import { intent } from "./tip.js";

const SVGNS = "http://www.w3.org/2000/svg";

/**
 * 누적 계단 꼭짓점 — 지난 달은 말일, 기준일이 든 달은 기준일에 오른다.
 * rows = [{month:'YYYY-MM', v}] → [{t(ms), cum}] (1/1 0원에서 시작)
 */
function cumSteps(year, asOf, rows) {
  const y0 = Date.UTC(year, 0, 1), aMs = isoMs(asOf), aMon = String(asOf).slice(0, 7);
  const pts = [{ t: y0, cum: 0 }];
  let cum = 0;
  rows.slice().sort((a, b) => a.month.localeCompare(b.month)).forEach((r) => {
    const mo = +r.month.slice(5, 7);
    const end = Math.min(Date.UTC(year, mo, 0), aMs);
    if (r.month > aMon) return;
    cum += r.v;
    pts.push({ t: r.month === aMon ? aMs : end, cum });
  });
  return pts;
}

/** opts = { year, asOf(YYYY-MM-DD), rows:[{month, v}], target(한도, 원), label(낭독 요약) } */
export function drawContrib(host, W, { year, asOf, rows, target, label = "" }) {
  host.onkeydown = host.onfocus = host.onblur = null;
  host.removeAttribute("tabindex");
  if (!asOf) { host.innerHTML = `<p class="cl-goal-note">납입 없음</p>`; return; }
  if (!target) { host.innerHTML = `<p class="cl-goal-note">한도 없음</p>`; return; }
  const narrow = W < 520;
  const H = narrow ? 190 : 220;
  const m = narrow ? { l: 44, r: 16, t: 22, b: 28 } : { l: 56, r: 24, t: 24, b: 30 };
  const pb = H - m.b;
  const t0 = Date.UTC(year, 0, 1), t1 = Date.UTC(year, 11, 31), aMs = Math.min(t1, Math.max(t0, isoMs(asOf)));
  const pts = cumSteps(year, asOf, rows);
  const now = pts[pts.length - 1].cum;
  const lo = Math.min(0, ...pts.map((p) => p.cum));
  const hiRaw = Math.max(target, now, 1) * 1.06;
  // 가로 격자 4줄(0 포함) — 위 끝을 간격의 배수로 올린다
  const st = niceStep((hiRaw - lo) / 3);
  const hi = Math.max(hiRaw, Math.ceil(hiRaw / st) * st);
  const x = (t) => m.l + ((t - t0) / (t1 - t0)) * (W - m.l - m.r);
  const y = (v) => m.t + ((hi - v) / (hi - lo)) * (pb - m.t);
  let g = "";
  for (let v = Math.ceil(lo / st) * st; v <= hi + 1e-6; v += st)
    g += `<line class="${Math.abs(v) < 1e-6 ? "cl-base-l" : "cl-grid-l"}" x1="${m.l}" x2="${W - m.r}" y1="${y(v)}" y2="${y(v)}"/><text class="cl-ax" x="${m.l - 8}" y="${y(v) + 4}" text-anchor="end">${axWon(v)}</text>`;
  // 월 경계 세로 점선 + 월 라벨(좁으면 홀수 달만)
  let mo = "";
  for (let k = 0; k < 12; k++) {
    const a = Date.UTC(year, k, 1), b = Date.UTC(year, k + 1, 1);
    if (k) mo += `<line class="cl-ctb-mgrid" x1="${x(a)}" x2="${x(a)}" y1="${m.t}" y2="${pb}"/>`;
    if (!narrow || k % 2 === 0) mo += `<text class="cl-ax" x="${(x(a) + x(b)) / 2}" y="${pb + 18}" text-anchor="middle">${k + 1}월</text>`;
  }
  const yt = y(target);
  const cap = `<line class="cl-ctb-cap" x1="${m.l}" x2="${W - m.r}" y1="${yt}" y2="${yt}"/><text class="cl-ctb-capl" x="${W - m.r}" y="${yt - 6}" text-anchor="end">한도 ${esc(krw(target))}</text>`;
  // 균등 페이스 — 1/1 0원 → 12/31 한도
  const pace = `<line class="cl-ctb-pace" x1="${x(t0)}" y1="${y(0)}" x2="${x(t1)}" y2="${yt}"/>`;
  // 누적 계단(오른쪽으로 간 뒤 위로)
  let d = `M${x(pts[0].t).toFixed(1)},${y(0).toFixed(1)}`;
  if (pts.length === 1) d += `H${x(aMs).toFixed(1)}`;
  pts.slice(1).forEach((p, i) => { d += `H${x(p.t).toFixed(1)}V${y(p.cum).toFixed(1)}`; if (i === pts.length - 2 && p.t < aMs) d += `H${x(aMs).toFixed(1)}`; });
  const ex = x(aMs), ey = y(now);
  // 끝값 라벨: 오른쪽 여유가 없으면 점 왼쪽, 한도 라벨과 가까우면 아래로(월 라벨 위까지)
  const right = ex + 70 < W - m.r;
  const ly = Math.min(Math.abs(ey - (yt - 6)) < 14 ? ey + 16 : ey - 8, pb - 4);
  const dot = `<circle class="cl-ctb-dot" cx="${ex}" cy="${ey}" r="4.5"/><text class="cl-end-label cl-ctb-endl" x="${right ? ex + 8 : ex - 8}" y="${ly}" text-anchor="${right ? "start" : "end"}">${esc(krw(now))}</text>`;
  host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" aria-hidden="true">${g}${mo}${cap}${pace}<path class="cl-ctb-line" d="${d}"/>${dot}<g class="cl-ctb-scrub"></g></svg><div class="sr-only" aria-live="polite"></div>`;
  host.setAttribute("role", "img");
  host.setAttribute("aria-label", `${label} · ←/→ 월 이동`);
  bindMonthScrub(host, { year, asOf, rows, target, x, y, m, W, pb, t0, t1, aMs });
}

/** 월 스크럽 — 1월 ~ 기준일이 든 달. 각 달 끝(기준일 달은 기준일)의 누적 · 균등 페이스 */
function bindMonthScrub(host, { year, asOf, rows, target, x, y, m, W, pb, t0, t1, aMs }) {
  const s = host.querySelector("svg"), layer = s.querySelector(".cl-ctb-scrub"), live = host.querySelector("[aria-live]");
  const aMon = String(asOf).slice(0, 7), last = +aMon.slice(5, 7) - 1;
  if (+aMon.slice(0, 4) !== year || last < 0) return;
  const months = [];
  for (let k = 0, cum = 0; k <= last; k++) {
    const key = `${year}-${String(k + 1).padStart(2, "0")}`;
    cum += rows.filter((r) => r.month === key).reduce((a, r) => a + r.v, 0);
    const t = Math.min(Date.UTC(year, k + 1, 0), aMs);
    months.push({ k, t, cum, pace: (target * (t - t0)) / (t1 - t0) });
  }
  const n = months.length;
  const mk = (tag, attrs) => { const e = document.createElementNS(SVGNS, tag); for (const a in attrs) e.setAttribute(a, attrs[a]); layer.appendChild(e); return e; };
  let i = -1;
  const show = (k, pinned) => {
    i = k;
    const p = months[k], px = x(p.t), py = y(p.cum);
    layer.innerHTML = "";
    mk("line", { x1: px, x2: px, y1: m.t, y2: pb, stroke: "var(--ink)", "stroke-width": 1, "stroke-dasharray": "3 3" });
    mk("circle", { cx: px, cy: py, r: 3.5, fill: "var(--surface)", stroke: "var(--ink)", "stroke-width": 1.5 });
    const gap = p.cum - p.pace;
    const txt = `${k + 1}월${p.t === aMs ? ` ${asOf.slice(5, 7)}/${asOf.slice(8, 10)}` : ""} · 누적 ${krw(p.cum)} · 균등 페이스 ${krw(p.pace)} · ${gap >= 0 ? "앞섬" : "뒤처짐"} ${krw(Math.abs(gap))}`;
    const right = px > W / 2;
    const t = mk("text", { x: right ? px - 6 : px + 6, y: m.t - 8, "text-anchor": right ? "end" : "start", class: "cl-ctb-capl" });
    t.textContent = txt;
    if (pinned) { const ts = document.createElementNS(SVGNS, "tspan"); ts.setAttribute("class", "cl-pin-t"); ts.textContent = " · 고정"; t.appendChild(ts); }
    if (live) live.textContent = txt;
  };
  const clear = () => { i = -1; layer.innerHTML = ""; };
  const at = (cx) => {
    const r = s.getBoundingClientRect(), sx = ((cx - r.left) / r.width) * W;
    let b = 0;
    months.forEach((p, k) => { if (Math.abs(x(p.t) - sx) < Math.abs(x(months[b].t) - sx)) b = k; });
    return b;
  };
  const hv = intent(s, "scrub", { group: host, clickPin: true, at: (cx) => at(cx), open: (k, how) => show(k, how === "pin"), close: () => clear() });
  s.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse") return; s.setPointerCapture?.(e.pointerId); show(at(e.clientX)); });
  s.addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse" && e.buttons) show(at(e.clientX)); });
  const up = (e) => { if (e.pointerType !== "mouse") clear(); };
  s.addEventListener("pointerup", up);
  s.addEventListener("pointercancel", up);
  const go = (k) => hv.show(Math.max(0, Math.min(n - 1, k)), "key");
  host.tabIndex = 0;
  host.onkeydown = (e) => {
    if (e.key === "ArrowRight" || e.key === "ArrowDown") go(i < 0 ? n - 1 : i + 1);
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") go(i < 0 ? n - 1 : i - 1);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(n - 1);
    else if (e.key === "Escape") { hv.hide("esc"); return; }
    else return;
    e.preventDefault();
  };
  host.onfocus = () => { if (host.matches(":focus-visible")) go(i < 0 ? n - 1 : i); };
  host.onblur = () => hv.hide();
}
