/*
 * 납입 › 1.1 납입 차트(A-04, 15 §3.2) — 올해 누적 납입 계단(--a-pension) · 균등 페이스 점선(--faint) · 한도 점선(--ink). 면 없음(03 §3-6 E). 플롯 h188.
 * hover = 틀 D 스크럽(상자 없음): 크로스헤어 + 계단 ● + 페이스 ○ + 아래 날짜 알약, 읽기 값은 카드 범례 줄(onRead)이 바꾼다.
 * 시간은 tip.js intent("scrub")(80ms) · 마우스 클릭 = 그 꼭짓점 고정(onRead(…, pinned)), 키보드 ←/→ · Home/End · Esc, 터치는 누른 채 끌기. 이동마다 aria-live.
 */
import { esc } from "./charts.js";
import { isoMs } from "./format.js";
import { intent } from "./tip.js";

const nf = new Intl.NumberFormat("ko-KR");
const manU = (v) => (Math.abs(v) >= 1e8 ? (Math.abs(v) / 1e8).toFixed(1) + "억" : nf.format(Math.round(Math.abs(v) / 1e3) / 10) + "만");
const won = (v) => nf.format(Math.round(v || 0));
/** y 눈금 = 1 · 2 · 2.5 · 5 × 10ⁿ */
const nice = (v) => { const e = 10 ** Math.floor(Math.log10(v)), f = v / e; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * e; };
const mdT = (t) => { const d = new Date(t); return `${String(d.getUTCMonth() + 1).padStart(2, "0")}/${String(d.getUTCDate()).padStart(2, "0")}`; };

/**
 * 계단 꼭짓점 — 1/1 0원, 지난 달은 말일, 기준일이 든 달은 기준일에 오른다.
 * rows = [{month:'YYYY-MM', v}] → [{t(ms), cum}]
 */
export function contribSteps(year, asOf, rows) {
  const t0 = Date.UTC(year, 0, 1), aMs = isoMs(asOf), aMon = String(asOf).slice(0, 7);
  const pts = [{ t: t0, cum: 0 }];
  let cum = 0;
  rows.slice().sort((a, b) => a.month.localeCompare(b.month)).forEach((r) => {
    if (r.month > aMon || !r.month.startsWith(String(year))) return;
    const mo = +r.month.slice(5, 7);
    cum += r.v;
    pts.push({ t: r.month === aMon ? aMs : Date.UTC(year, mo, 0), cum });
  });
  return pts;
}
/** 균등 페이스(1/1 0원 → 12/31 한도) */
export const paceAt = (year, target, t) => target * ((t - Date.UTC(year, 0, 1)) / (Date.UTC(year, 11, 31) - Date.UTC(year, 0, 1)));

/**
 * opts = { year, asOf(YYYY-MM-DD), rows:[{month, v}], target(한도, 원), label(낭독 요약), onRead({ t, d, cum, pace } | null, pinned), live(aria-live 요소) }
 */
export function drawContrib(host, W, { year, asOf, rows, target, label = "", onRead, live }) {
  host.onkeydown = host.onfocus = host.onblur = null;
  host.hv?.destroy();
  const H = 188, m = { l: 48, r: 12, t: 10, b: 22 }, pb = H - m.b;
  const t0 = Date.UTC(year, 0, 1), t1 = Date.UTC(year, 11, 31);
  const steps = contribSteps(year, asOf, rows);
  const last = steps[steps.length - 1];
  const hiRaw = Math.max(target, last.cum, 1) * 1.08, st = nice(hiRaw / 3), hi = Math.ceil(hiRaw / st) * st;
  const x = (t) => m.l + ((t - t0) / (t1 - t0)) * (W - m.l - m.r);
  const y = (v) => m.t + ((hi - v) / hi) * (pb - m.t);
  let g = "";
  for (let v = 0; v <= hi + 1; v += st) g += `<line class="al-ctb-grid${v === 0 ? " z" : ""}" x1="${m.l}" x2="${W - m.r}" y1="${y(v)}" y2="${y(v)}"/><text class="cl-ax al-ctb-ax" x="${m.l - 8}" y="${y(v) + 4}" text-anchor="end">${v ? manU(v).replace(".0만", "만") : "0"}</text>`;
  for (let k = 0; k < 12; k++) {
    const a = Date.UTC(year, k, 1), b = Date.UTC(year, k + 1, 1);
    if (k) g += `<line class="al-ctb-mg" x1="${x(a)}" x2="${x(a)}" y1="${m.t}" y2="${pb}"/>`;
    g += `<text class="cl-ax al-ctb-ax" x="${(x(a) + x(b)) / 2}" y="${pb + 16}" text-anchor="middle">${k + 1}월</text>`;
  }
  const yt = y(target);
  g += `<line class="al-ctb-cap" x1="${m.l}" x2="${W - m.r}" y1="${yt}" y2="${yt}"/><text class="al-ctb-capl" x="${W - m.r}" y="${yt - 5}" text-anchor="end">한도 ${esc(manU(target))}</text>`;
  g += `<line class="al-ctb-pace" x1="${x(t0)}" y1="${y(0)}" x2="${x(t1)}" y2="${yt}"/>`;
  let d = `M${x(steps[0].t).toFixed(1)},${y(0).toFixed(1)}`;
  for (let i = 1; i < steps.length; i++) d += `H${x(steps[i].t).toFixed(1)}V${y(steps[i].cum).toFixed(1)}`;
  g += `<path class="al-ctb-step" d="${d}"/><circle class="al-ctb-dot" cx="${x(last.t)}" cy="${y(last.cum)}" r="3.5"/><g class="al-ctb-x"></g>`;
  host.innerHTML = `<svg width="${W}" height="${H}" aria-hidden="true">${g}</svg>`;
  host.setAttribute("role", "img");
  host.setAttribute("aria-label", label);
  host.setAttribute("aria-description", "←/→ 달 이동");
  if (steps.length < 2) return;
  bindScrub(host, { steps, x, y, m, pb, W, year, target, onRead, live });
}

function bindScrub(host, { steps, x, y, m, pb, W, year, target, onRead, live }) {
  const layer = host.querySelector(".al-ctb-x"), s = host.querySelector("svg");
  const n = steps.length - 1;
  let ki = n;
  const info = (k) => { const p = steps[k]; return { t: p.t, d: mdT(p.t), cum: p.cum, pace: paceAt(year, target, p.t) }; };
  const show = (k, how) => {
    ki = k;
    const p = info(k), X = x(p.t), w = p.d.length * 6.2 + 10;
    const px = Math.max(m.l, Math.min(W - m.r - w, X - w / 2));
    layer.innerHTML = `<line class="al-ctb-xl" x1="${X}" x2="${X}" y1="${m.t}" y2="${pb}"/><circle cx="${X}" cy="${y(p.cum)}" r="4" class="al-ctb-on"/><circle cx="${X}" cy="${y(p.pace)}" r="3" class="al-ctb-pon"/><rect class="al-ctb-pill" x="${px}" y="${pb + 2}" width="${w}" height="18" rx="4"/><text class="al-ctb-pillt" x="${px + w / 2}" y="${pb + 15}" text-anchor="middle">${p.d}</text>`;
    onRead?.(p, how === "pin");
    if (live) live.textContent = `${p.d}, 누적 납입 ${won(p.cum)}원, 균등 페이스 ${won(p.pace)}원`;
  };
  const clear = () => { layer.innerHTML = ""; onRead?.(null, false); };
  const near = (cx) => {
    const r = s.getBoundingClientRect(), px = cx - r.left;
    if (px < m.l - 4 || px > W) return null;
    let b = 1, bd = Infinity;
    for (let i = 1; i <= n; i++) { const dd = Math.abs(x(steps[i].t) - px); if (dd < bd) { bd = dd; b = i; } }
    return b;
  };
  const hv = intent(host, "scrub", { clickPin: true, at: (cx) => near(cx), open: (k, how) => show(k, how), close: () => clear() });
  host.hv = hv;
  // 터치 = 누른 채 끌기(뗄 때 해제)
  s.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse") return; s.setPointerCapture?.(e.pointerId); const k = near(e.clientX); if (k != null) show(k); });
  s.addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse" && e.buttons) { const k = near(e.clientX); if (k != null) show(k); } });
  const up = (e) => { if (e.pointerType !== "mouse") clear(); };
  s.addEventListener("pointerup", up);
  s.addEventListener("pointercancel", up);
  host.tabIndex = 0;
  host.onkeydown = (e) => {
    if (["ArrowRight", "ArrowLeft", "Home", "End"].includes(e.key)) {
      e.preventDefault();
      ki = e.key === "Home" ? 1 : e.key === "End" ? n : Math.max(1, Math.min(n, ki + (e.key === "ArrowRight" ? 1 : -1)));
      hv.show(ki, "key");
    } else if (e.key === "Escape") hv.hide("esc");
  };
  host.onfocus = () => { if (host.matches(":focus-visible")) hv.show(ki, "key"); };
  host.onblur = () => { if (!hv.isPinned()) hv.hide("blur"); };
}
