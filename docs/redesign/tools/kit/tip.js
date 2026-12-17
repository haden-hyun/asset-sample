/*
 * hover 공통 — 시간 함수 1개(intent) + 위치 함수 1개(place). 01 §3.6 '.cl-tip 사용 계약'.
 * 문자열 SVG 차트(charts.js · perf-chart.js)는 intent(host, kind, { at, open, close })로 바로 부르고,
 * React 카드는 tip.jsx 의 useIntent · Tip 으로 같은 함수를 부른다. 값은 HOVER 표 한 곳(03 §4-5, proposals/hover D안).
 *
 * 판정(D안 — 종류별 차등):
 *   mark  데이터 마크 상자 툴팁: 최근 100ms 속도 ≤ 0.2px/ms 가 200ms 이어지면 연다. 같은 무리(group) 이웃은 즉시,
 *         단 0.6px/ms 넘게 움직이는 동안은 숨기고 같은 무리에서 다시 느려지면 즉시 다시. 이탈 100ms 유예.
 *   scrub 시계열 스크럽(상자 없음): ≤ 0.5px/ms 가 80ms. 열린 뒤에는 끊김 없이 따라간다. 이탈 즉시.
 *   ui    아이콘 · 배지 · 칩: 300ms(시간만) · 150ms 유예 · 툴팁 위로 옮길 수 있다(hoverable).
 *   (용어 ? 는 hover 대상이 아니다 — 클릭 토글팁 InfoTip, 06 P-tip. proposals/hover/click-vs-delay U-2 A)
 *   warm  닫힌 뒤 300ms 안에 같은 무리로 돌아오면 판정 없이 즉시(스크럽 제외).
 *   link  연동 테두리 · 이유 칩 · 형제 흐림은 툴팁이 250ms 머문 뒤(ui · 키보드 · 탭 고정은 즉시).
 *   키보드 포커스(:focus-visible)는 0ms(show), 터치 탭 = 고정 · 다시 탭 · 바깥 탭 = 해제. Esc 는 닫고 그 요소를 떠날 때까지 다시 열지 않는다.
 *   마우스 클릭으로 고정하는 것은 시계열 스크럽뿐이다(차트가 pin() 을 부른다, U-4 A). 클릭 동작 없는 데이터 마크는 마우스 클릭 고정 없음(U-6 A).
 * 한 번에 하나만 열린다(포인터가 하나라서). D · M 오버레이가 열리면('cl:overlay') 닫는다(06 §2.1).
 */

// (tip.css 는 시안 툴팁 CSS — home/hover.v2.html 조각 — 가 대신한다)

const HOVER = {
  mark: { dwell: 200, vmax: 0.2, grace: 100, link: 250 },
  scrub: { dwell: 80, vmax: 0.5, grace: 0, link: 250 },
  ui: { dwell: 300, vmax: Infinity, grace: 150, link: 0 },
  warm: 300,
  fast: 0.6,
  span: 100, // 속도를 재는 창(ms)
};

const now = () => performance.now();
const REG = new WeakMap(); // 요소 → 등록 { el, kind, group, h }
const ST = { cur: null, cand: null, last: null, closeT: 0, linkT: 0, tickT: 0, warm: { group: null, until: 0 }, pinned: null, supp: null, overTip: false, x: 0, y: 0, samples: [] };
let wired = false;

/** 최근 100ms 이동 속도(px/ms). 표본이 끊긴 지 60ms 넘으면 0(멈춤) */
function speed(t) {
  const S = ST.samples;
  let i = S.length - 1;
  if (i < 0 || t - S[i].t > 60) return 0;
  while (i > 0 && t - S[i - 1].t <= HOVER.span) i--;
  const a = S[Math.max(0, i - 1)], b = S[S.length - 1];
  return Math.hypot(b.x - a.x, b.y - a.y) / Math.max(16, b.t - a.t);
}

const same = (a, b) => !!a && !!b && a.reg === b.reg && a.key === b.key;
const groupOf = (tg) => tg.reg.group;

/** 포인터 아래 대상 → { reg, key } | null. 호스트 하나에 마크가 여럿이면 h.at(x, y)가 키를 준다(없으면 null = 빈 곳) */
function resolve(target, x, y) {
  const el = target?.closest?.("[data-hv]");
  const reg = el && REG.get(el);
  if (!reg) return null;
  const key = reg.h.at ? reg.h.at(x, y) : el;
  return key == null ? null : { reg, key };
}

function unlink() {
  clearTimeout(ST.linkT);
  ST.linkT = 0;
  if (ST.linked) { const l = ST.linked; ST.linked = null; l.reg.h.unlink?.(l.key); }
}
function doLink(tg) {
  if (!tg.reg.h.link) return;
  ST.linked = tg;
  tg.reg.h.link(tg.key);
}

function open(tg, how = "hover") {
  clearTimeout(ST.closeT);
  ST.closeT = 0;
  const prev = ST.cur;
  if (same(prev, tg)) return;
  unlink();
  if (prev && prev.reg !== tg.reg) prev.reg.h.close?.("switch");
  ST.cur = { ...tg, kind: tg.reg.kind, how };
  ST.cand = null;
  tg.reg.h.open?.(tg.key, how, { x: ST.x, y: ST.y });
  const L = HOVER[tg.reg.kind].link;
  if (!L || how !== "hover") doLink(tg);
  else ST.linkT = setTimeout(() => { ST.linkT = 0; if (same(ST.cur, tg)) doLink(tg); }, L);
}

function close(reason) {
  clearTimeout(ST.closeT);
  ST.closeT = 0;
  const c = ST.cur;
  if (!c) return;
  unlink();
  ST.cur = null;
  ST.warm = reason === "esc" || c.kind === "scrub" ? { group: null, until: 0 } : { group: c.reg.group, until: now() + HOVER.warm };
  c.reg.h.close?.(reason);
}

function tick() {
  clearTimeout(ST.tickT);
  ST.tickT = ST.cand && !ST.pinned ? setTimeout(() => evaluate(), 16) : 0;
}

/** 포인터 대상이 바뀔 때, 움직일 때, 그리고 후보가 있는 동안 16ms마다(멈춘 포인터) 부른다 */
function evaluate(tg) {
  const t = now(), v = speed(t);
  if (tg === undefined) tg = ST.last; else ST.last = tg;
  if (ST.supp && tg?.reg.el !== ST.supp) ST.supp = null; // Esc 억제는 그 요소를 떠나면 풀린다
  if (ST.pinned) return; // 고정 중(터치 탭 · 시계열 클릭)에는 포인터 이동을 무시한다
  // 1) 열려 있는 것
  if (ST.cur) {
    const cur = ST.cur, c = HOVER[cur.kind];
    if (tg && tg.reg === cur.reg && (tg.key === cur.key || cur.kind === "scrub")) {
      clearTimeout(ST.closeT); ST.closeT = 0;
      if (cur.kind === "scrub") { if (tg.key !== cur.key) { unlink(); ST.cur = { ...tg, kind: "scrub", how: cur.how }; tg.reg.h.open?.(tg.key, "move", { x: ST.x, y: ST.y }); doLinkLater(ST.cur); } }
      else if (cur.kind === "mark" && v > HOVER.fast) close("fast");
      else if (cur.kind === "mark") cur.reg.h.move?.(cur.key, { x: ST.x, y: ST.y });
      tick();
      return;
    }
    if (ST.overTip && cur.kind === "ui") { clearTimeout(ST.closeT); ST.closeT = 0; return; }
    if (tg && tg.reg.kind === cur.kind && groupOf(tg) === cur.reg.group && cur.kind !== "scrub") {
      if (cur.kind === "mark" && v > HOVER.fast) { close("fast"); ST.cand = { tg, since: null }; tick(); return; }
      open(tg); // 같은 무리 이웃 = 즉시
      return;
    }
    if (!ST.closeT) {
      if (c.grace) ST.closeT = setTimeout(() => { ST.closeT = 0; close("leave"); evaluate(); }, c.grace);
      else close("leave");
    }
    if (ST.cur && ST.closeT) return;
  }
  // 2) 후보
  if (!tg || tg.reg.el === ST.supp) { ST.cand = null; tick(); return; }
  const kind = tg.reg.kind, c = HOVER[kind];
  if (kind !== "scrub" && ST.warm.group === groupOf(tg) && t < ST.warm.until) {
    if (kind !== "mark" || v <= HOVER.fast) { open(tg); return; }
    ST.warm.until = t + HOVER.warm; // 빠르게 훑는 동안은 숨기고, 같은 무리에서 느려지면 즉시 다시
    ST.cand = { tg, since: null }; tick();
    return;
  }
  if (!same(ST.cand?.tg, tg)) ST.cand = { tg, since: v <= c.vmax ? t : null };
  else if (v > c.vmax) ST.cand.since = null;
  else if (ST.cand.since == null) ST.cand.since = t;
  if (ST.cand.since != null && t - ST.cand.since >= c.dwell) open(tg);
  else tick();
}
function doLinkLater(tg) {
  const L = HOVER[tg.reg.kind].link;
  if (!L || tg.how !== "hover") doLink(tg);
  else ST.linkT = setTimeout(() => { ST.linkT = 0; if (same(ST.cur, tg)) doLink(tg); }, L);
}

function onMove(e) {
  if (e.pointerType === "touch") return; // 터치는 탭 고정만(스크럽 끌기는 차트가 맡는다)
  ST.x = e.clientX; ST.y = e.clientY;
  ST.samples.push({ x: ST.x, y: ST.y, t: now() });
  if (ST.samples.length > 30) ST.samples.shift();
  ST.overTip = !!e.target?.closest?.("[data-hv-tip]");
  evaluate(ST.overTip ? null : resolve(e.target, ST.x, ST.y));
}

function wire() {
  if (wired || typeof document === "undefined") return;
  wired = true;
  document.addEventListener("pointermove", onMove, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => { ST.overTip = false; evaluate(null); });
  // 스크롤하면 닫는다. 키보드로 연 것은 Tab 이 일으킨 스크롤 뒤 다시 붙인다(자리만 다시 계산)
  addEventListener("scroll", () => {
    const c = ST.cur;
    if (!c) return;
    if (c.how === "key") c.reg.h.open?.(c.key, "key", { x: ST.x, y: ST.y });
    else if (c.how === "pin" && c.kind === "scrub") return; // 시계열 고정은 화면 상태 — 스크롤로 풀지 않는다
    else { ST.pinned = null; close("scroll"); }
  }, { capture: true, passive: true });
  // 탭(터치) = 고정 토글, 바깥 누름 = 해제. 툴팁 안 누름은 그대로 둔다
  document.addEventListener("pointerdown", (e) => {
    ST.downType = e.pointerType;
    if (e.target?.closest?.("[data-hv-tip]")) return;
    const tg = e.pointerType === "touch" ? resolve(e.target, e.clientX, e.clientY) : null;
    // 마크: 첫 탭 = 고정(그 탭의 click 은 삼킨다 — 칸 · 행의 드로어가 바로 열리지 않게),
    // 같은 마크를 다시 탭 = 해제하고 click 을 그대로 보낸다(행동은 두 번째 탭, 03 §4-7)
    if (tg && tg.reg.kind === "mark") {
      ST.x = e.clientX; ST.y = e.clientY;
      if (ST.pinned && same(ST.cur, tg)) { ST.pinned = null; close("unpin"); return; }
      ST.pinned = null; close("switch"); ST.pinned = tg; open(tg, "pin");
      ST.eatClick = performance.now();
      return;
    }
    if (ST.pinned && !(ST.pinned.reg.el.contains(e.target))) { ST.pinned = null; close("unpin"); }
    // UI 요소를 누르면 그 행동(이동 · 팝오버)이 미리보기를 대신한다. 떠날 때까지 다시 열지 않는다
    const c = ST.cur;
    if (c && c.kind === "ui" && c.reg.el.contains(e.target)) { ST.supp = c.reg.el; ST.cand = null; close("click"); }
    else if (ST.cand?.tg.reg.kind === "ui" && ST.cand.tg.reg.el.contains(e.target)) { ST.supp = ST.cand.tg.reg.el; ST.cand = null; }
  }, true);
  document.addEventListener("click", (e) => {
    if (!ST.eatClick) return;
    const fresh = performance.now() - ST.eatClick < 1000;
    ST.eatClick = 0;
    if (fresh) { e.preventDefault(); e.stopPropagation(); }
  }, true);
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !ST.cur) return;
    if (ST.pinned && ST.cur.kind === "scrub") e.preventDefault(); // 시계열 고정 해제가 이 Esc 를 쓴다 — 아래 드로어는 다음 Esc(overlay.jsx)
    ST.supp = ST.cur.reg.el; ST.pinned = null; ST.cand = null;
    close("esc");
  });
  addEventListener("cl:overlay", () => { ST.pinned = null; ST.cand = null; close("overlay"); });
}

/**
 * 요소 하나를 hover 대상으로 등록한다. kind = "mark" | "scrub" | "ui".
 * h = {
 *   group     같은 무리 키(이웃 즉시 · warm 범위). 기본 = 요소 자신
 *   at(x, y)  호스트 하나에 마크가 여럿일 때 포인터 아래 키(없으면 null). 없으면 키 = 요소
 *   open(key, how, pt)  how = "hover" | "key" | "pin" | "move"(스크럽 이동). pt = 포인터 좌표
 *   move(key, pt)       열린 마크 위에서 포인터가 움직일 때(커서 추종 자리)
 *   close(reason)
 *   link(key) · unlink(key)  연동 테두리 · 이유 칩 · 형제 흐림
 *   focus     true 면 :focus-visible 포커스에 즉시 열고 blur 에 닫는다(단일 요소용. 차트 호스트는 show 를 직접 부른다)
 *   clickPin  true 면 마우스 클릭 = 그 키 고정(open(key, "pin")), 고정 중 다시 클릭 = 해제하고 포인터 자리에서 바로 스크럽을 잇는다.
 *             고정 중 포인터 이동은 무시, Esc · 바깥 누름 · blur(hide) = 해제. 시계열 스크럽 전용(03 §4-5 '시계열 고정', U-4 A)
 * }
 * 반환: { show(key, how="key"), hide(), toggle(key), pin(key), isPinned(), destroy() }
 */
function intent(el, kind, h = {}) {
  wire();
  const reg = { el, kind, group: h.group ?? el, h };
  REG.set(el, reg);
  el.dataset.hv = kind;
  const api = {
    show(key = el, how = "key") {
      ST.pinned = null; // 키보드 이동이 고정을 대신한다(← / → 로 옮기면 고정 칩이 사라진다)
      const tg = { reg, key };
      if (same(ST.cur, tg) && ST.cur.how !== how) { ST.cur.how = how; return; }
      open(tg, how);
    },
    hide(reason = "blur") { if (ST.cur?.reg === reg) { if (ST.pinned?.reg === reg) ST.pinned = null; close(reason); } },
    toggle(key = el) {
      const tg = { reg, key };
      if (same(ST.cur, tg) && (ST.pinned || ST.cur.how !== "hover")) { ST.pinned = null; ST.supp = el; close("unpin"); return; }
      ST.pinned = null; ST.pinned = tg; open(tg, "pin"); if (ST.cur) ST.cur.how = "pin";
    },
    pin(key) {
      const tg = { reg, key };
      ST.pinned = tg; ST.cand = null; ST.supp = null;
      if (same(ST.cur, tg)) { ST.cur.how = "pin"; unlink(); h.open?.(key, "pin", { x: ST.x, y: ST.y }); doLink(tg); }
      else open(tg, "pin");
    },
    isPinned: () => ST.pinned?.reg === reg,
    isOpen: () => ST.cur?.reg === reg,
    destroy() {
      if (ST.cur?.reg === reg) close("destroy");
      if (ST.cand?.tg.reg === reg) ST.cand = null;
      if (ST.last?.reg === reg) ST.last = null;
      if (ST.pinned?.reg === reg) ST.pinned = null;
      if (REG.get(el) === reg) { REG.delete(el); delete el.dataset.hv; }
      el.removeEventListener("focus", onFocus);
      el.removeEventListener("blur", onBlur);
      el.removeEventListener("click", onClick);
    },
  };
  // 시계열 클릭 고정 — 마우스만(터치는 차트의 누른 채 끌기, 키보드는 ←/→). click(뗄 때)에서 판정한다(WCAG 2.5.2)
  const onClick = (e) => {
    if (e.button !== 0 || (e.pointerType || ST.downType) !== "mouse") return;
    ST.x = e.clientX; ST.y = e.clientY;
    const key = h.at ? h.at(e.clientX, e.clientY) : el;
    if (ST.pinned?.reg === reg) {
      ST.pinned = null; close("unpin");
      if (key != null) open({ reg, key }, "hover");
      return;
    }
    if (key != null) api.pin(key);
  };
  if (h.clickPin) el.addEventListener("click", onClick);
  const onFocus = () => { if (el.matches(":focus-visible")) api.show(el, "key"); };
  const onBlur = () => { if (ST.cur?.reg === reg && ST.cur.how === "key") close("blur"); };
  if (h.focus) { el.addEventListener("focus", onFocus); el.addEventListener("blur", onBlur); }
  // 등록이 다시 일어나면(React 다시 그림) 열린 상태를 새 등록으로 옮긴다
  if (ST.cur?.reg.el === el && ST.cur.reg !== reg) ST.cur = { ...ST.cur, reg };
  return api;
}

/* ───────── 위치 함수 1개 (03 §4-4) ───────── */

const EDGE = 8, FOOT = 40, GAP = { beside: 8, below: 6, above: 6, rail: 8, cursor: 14 };

/**
 * 툴팁 상자 자리(뷰포트 좌표). box = { width, height }, a = DOMRect | { x, y }(포인터), mode:
 *   "beside" 요소 오른쪽 위 맞춤(모자라면 왼쪽) · "below" 요소 아래 왼쪽 맞춤(모자라면 위) · "above" 위(모자라면 아래)
 *   "rail"   요소 오른쪽 8, 세로 가운데 · "cursor" 포인터 +14(끝에서 반대로)
 * 공통: 화면 가장자리 8px 안, footer 위 40px 안.
 */
function place(box, a, mode = "below") {
  const W = innerWidth, H = innerHeight, w = box.width, h = box.height, g = GAP[mode] ?? 8;
  const r = a && "left" in a ? a : { left: a.x, right: a.x, top: a.y, bottom: a.y, width: 0, height: 0 };
  let x, y;
  if (mode === "cursor") {
    x = r.left + g; y = r.top + g;
    if (x + w > W - EDGE) x = r.left - g - w;
    if (y + h > H - FOOT) y = r.top - g - h;
  } else if (mode === "beside" || mode === "rail") {
    x = r.right + g; y = mode === "rail" ? r.top + r.height / 2 - h / 2 : r.top;
    if (x + w > W - EDGE) x = r.left - g - w;
  } else if (mode === "above") {
    x = r.left; y = r.top - g - h;
    if (y < EDGE) y = r.bottom + g;
  } else {
    x = r.left; y = r.bottom + g;
    if (y + h > H - FOOT) y = r.top - g - h;
  }
  return { left: Math.round(Math.max(EDGE, Math.min(x, W - EDGE - w))), top: Math.round(Math.max(EDGE, Math.min(y, H - FOOT - h))) };
}

/** 호스트 안 absolute 툴팁(문자열 SVG 차트의 `.cl-tip`)용 — place() 결과를 호스트 기준 좌표로 */
function placeIn(host, tipEl, a, mode) {
  const p = place({ width: tipEl.offsetWidth, height: tipEl.offsetHeight }, a, mode);
  const hr = host.getBoundingClientRect();
  return { left: p.left - hr.left, top: p.top - hr.top };
}

/**
 * body 에 붙는 떠 있는 툴팁 한 벌(바닐라 · 문자열 HTML). 차트가 intent 의 open/close 에서 부른다.
 * const t = floatTip(); t.show(html, anchorRect | {x,y}, mode, { wide, hoverable }); t.hide();
 */
function floatTip(id) {
  let el = null;
  const make = () => {
    el = document.createElement("div");
    el.className = "cl-tip cl-tip-f";
    el.setAttribute("role", "tooltip");
    if (id) el.id = id;
    el.hidden = true;
    document.body.appendChild(el);
  };
  return {
    get el() { if (!el) make(); return el; },
    show(html, a, mode = "beside", o = {}) {
      if (!el) make();
      el.innerHTML = html;
      el.classList.toggle("cl-tip-w", !!o.wide);
      el.classList.toggle("cl-tip-hov", !!o.hoverable);
      if (o.hoverable) el.dataset.hvTip = ""; else delete el.dataset.hvTip;
      el.hidden = false;
      const p = place({ width: el.offsetWidth, height: el.offsetHeight }, a, mode);
      el.style.left = `${p.left}px`; el.style.top = `${p.top}px`;
    },
    hide() { if (el) el.hidden = true; },
    destroy() { el?.remove(); el = null; },
  };
}
