/* ══ 시안 키트 공용(kit/core.js) — 셸 스크립트(HVK = src/cl/tip.js 사본 · HV · toggleTip · pinChip) 다음, 화면 묶음(kit/<layer>.js) 앞에 들어간다 ══
   담는 것: 툴팁 4단 함수 · tipShow(위치 = tip.js place 하나) · 연동 · UI 툴팁 · 용어 버튼(06 P-tip) · 데이터 마크 호스트 · 시계열 스크럽(클릭 고정) ·
   카드 상태 · A/B 비교 토글 · ?qa 공통. hover 시간은 모두 HVK.intent(tip.js) 하나 — 03 §4-5 hover E */
tipEl.classList.add("v2");
const ymd = (d) => `${d.slice(2, 4)}.${d.slice(5, 7)}.${d.slice(8, 10)}`;
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
function setQ(patch) { const u = new URL(location.href); for (const [k, v] of Object.entries(patch)) v == null ? u.searchParams.delete(k) : u.searchParams.set(k, v); history.replaceState(history.state, "", u); }

/* ── 툴팁 4단(03 §4-2): 머리 · 핵심 값 · 맥락 비교(최대 3행) · 주석 — 홈 hover.v2 클래스 ── */
const tH = (t, chip) => `<div class="t-h"><span>${t}</span>${chip ? `<span class="t-chip">${chip}</span>` : ""}</div>`;
const tV = (main, side, cls = "") => `<div class="t-hero"><b class="${cls}">${main}</b>${side ? `<span class="${cls}">${side}</span>` : ""}</div>`;
const tR = (k, viz, v, cls = "") => `<div class="t-row ${cls}"><span>${k}</span>${viz || "<span></span>"}<span class="n">${v}</span></div>`;
const tM = (f, color) => `<span class="t-m"><i style="width:${Math.max(2, Math.min(100, f * 100)).toFixed(1)}%;background:${color}"></i></span>`;
const tN = (n) => (n ? `<div class="t-n">${n}</div>` : "");
const tBA = (a, b) => `<div class="t-ba"><span>${a}</span>→<span>${b}</span></div>`;

/** 툴팁 한 벌 표시. 위치는 tip.js place() 하나(03 §4-4: 가장자리 8 · footer 위 40). mode = beside · below · above · cursor. o = { wide, hoverable } 또는 wide(불리언) */
function tipShow(html, a, mode = "beside", o = {}) {
  if (typeof o !== "object" || o === null) o = { wide: !!o };
  tipEl.innerHTML = html; tipEl.hidden = false; tipEl.classList.remove("nm");
  tipEl.classList.toggle("w", !!o.wide); tipEl.classList.toggle("hov", !!o.hoverable);
  if (o.hoverable) tipEl.dataset.hvTip = ""; else delete tipEl.dataset.hvTip;
  const p = HVK.place({ width: tipEl.offsetWidth, height: tipEl.offsetHeight }, a, mode);
  tipEl.style.left = p.left + "px"; tipEl.style.top = p.top + "px";
}
function tipOff() { tipHide(); tipEl.classList.remove("hov"); delete tipEl.dataset.hvTip; }

/* ── 연동(03 §4-6): 다른 카드는 테두리 2px + 이유 칩, 같은 카드 형제는 흐림. 데이터 마크는 툴팁이 250ms 머문 뒤(tip.js 가 부른다) ── */
let linked = [];
function link(el, cue) { if (!el) return; el.classList.add("hv-link"); linked.push(el); if (cue) { const c = document.createElement("span"); c.className = "hv-cue"; c.textContent = cue; el.appendChild(c); } }
const linkEl = link;
function unlinkAll() { linked.forEach((e) => { e.classList.remove("hv-link"); e.querySelectorAll(":scope > .hv-cue").forEach((c) => c.remove()); }); linked = []; }
function unlink() { unlinkAll(); document.querySelectorAll(".hv-dim").forEach((e) => e.classList.remove("hv-dim")); }

/**
 * UI 요소(배지 · 칩 · 태그): HVK.intent(el, "ui") 300ms · 150ms 유예, 툴팁 위로 옮길 수 있다(hoverable), 포커스(:focus-visible)는 즉시.
 * 툴팁 안에 링크 · 버튼을 두지 않는다(06 §2.1, hover E). x = 끝 인자: 함수면 열 때 부를 연동, 불리언이면 넓은 툴팁
 */
function uiTip(el, html, kind = "ui", mode = "below", x) {
  if (kind !== "ui") throw new Error("uiTip 종류는 ui 뿐 — 용어 버튼은 termBtn · bindTerm(클릭 토글팁)");
  return HVK.intent(el, "ui", {
    focus: true,
    open() { tipShow(typeof html === "function" ? html() : html, el.getBoundingClientRect(), mode, { hoverable: true, wide: x === true }); if (typeof x === "function") x(); },
    close() { tipOff(); unlinkAll(); },
  });
}

/* ── 용어 버튼(X-03) = 클릭 토글팁(06 P-tip): hover · 포커스로 열지 않고 클릭 · Enter · Space 로 연다. 셸 toggleTip 하나를 쓴다. 문안은 평서문 ~다(03 §5-3) ── */
const INFO_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/></svg>';
const termHTML = (name, text, extra = "") => tH(name) + `<div class="t-n">${text}</div>` + extra;
/** 버튼 마크업(묶기 전). attrs = 덧붙일 속성 문자열(data-gl 등) */
const termBtn = (name, attrs = "") => `<button type="button" class="it" aria-label="${name} 설명"${attrs}>${INFO_SVG}</button>`;
/** 버튼 요소 하나에 토글팁을 묶는다. text 는 문자열 또는 함수(열 때 계산) */
function bindTerm(b, name, text) { toggleTip(b, () => termHTML(name, typeof text === "function" ? text() : text)); return b; }
/** 묶인 버튼 요소를 만든다 */
function termEl(name, text) { const t = document.createElement("template"); t.innerHTML = termBtn(name); return bindTerm(t.content.firstElementChild, name, text); }

/**
 * 데이터 마크 호스트(틀 A~C 상자). 마크 = host 안 [data-i] 요소([data-noi] 안은 제외). hover = HVK.intent(host, "mark") 머무름 200ms · 이웃 즉시 · 100ms 유예,
 * 키보드(G2) = tabindex 0 · 포커스만으로 첫 마크 · ←/→ · ↑/↓(grid 열 수만큼) · Home/End · Enter(enter · click) · Esc. 터치 = 첫 탭 고정 · 다시 탭 해제 + click.
 * o = { html(k) · say(k) · anchor(k) → 요소 · mode(beside|below|above|cursor) · keyMode(cursor 일 때 키보드 자리, 기본 below) · wide ·
 *       link(k) · unlink(k) · dim(형제 흐림) · grid · enter(k) · click(k) · id(?tip=<id>:<키> 캡처) }
 * 화면 묶음 설정 MARK = { on: 마크 표시 클래스, dim: "marks"(마크마다 hv-dim) | "host"(호스트 hv-dimmed), num: 키를 숫자로 넘김 } — 묶음 js 가 정한다.
 * 같은 호스트에 다시 부르면 설정만 바꾼다(리스너는 한 번). 반환 = tip.js api(+ .api · .reset())
 */
const HOSTS = {};
function markHost(host, o0) {
  host._o = o0;
  if (o0.id) HOSTS[o0.id] = host._mh;
  if (host._mh) { if (o0.id) HOSTS[o0.id] = host._mh; return host._mh; }
  const o = new Proxy({}, { get: (_, k) => host._o[k] });
  const M = typeof MARK === "undefined" ? { on: "hv-me", dim: "host", num: false } : MARK;
  const K = (k) => (M.num ? +k : k);
  const marks = () => [...host.querySelectorAll("[data-i]")];
  const byI = (k) => host.querySelector(`[data-i="${k}"]`);
  let cur = null;
  const clearMarks = () => marks().forEach((m) => m.classList.remove(M.on));
  const undim = () => { if (M.dim === "host") host.classList.remove("hv-dimmed"); else marks().forEach((m) => m.classList.remove("hv-dim")); };
  const api = HVK.intent(host, "mark", {
    group: host,
    at(x, y) { const e = document.elementFromPoint(x, y)?.closest("[data-i]"); return e && host.contains(e) && !e.closest("[data-noi]") ? e.dataset.i : null; },
    open(k, how, pt) {
      const e = byI(k); if (!e) return;
      cur = k; marks().forEach((m) => m.classList.toggle(M.on, m === e));
      const a = o.anchor ? o.anchor(K(k)) : e;
      const cursor = o.mode === "cursor" && how === "hover" && pt;
      tipShow(o.html(K(k)), cursor ? pt : a.getBoundingClientRect(), cursor ? "cursor" : o.mode === "cursor" ? o.keyMode || "below" : o.mode || "beside", { wide: o.wide });
      if (o.say) live.textContent = o.say(K(k));
    },
    move(k, pt) { if (o.mode === "cursor") { const p = HVK.place({ width: tipEl.offsetWidth, height: tipEl.offsetHeight }, pt, "cursor"); tipEl.style.left = p.left + "px"; tipEl.style.top = p.top + "px"; } },
    close() { cur = null; clearMarks(); tipOff(); unlinkAll(); undim(); },
    link(k) {
      if (o.dim) { if (M.dim === "host") host.classList.add("hv-dimmed"); else marks().forEach((m) => m.classList.toggle("hv-dim", m.dataset.i !== String(k))); }
      if (o.link) o.link(K(k));
    },
    unlink(k) { undim(); unlinkAll(); if (o.unlink) o.unlink(K(k)); },
  });
  host.tabIndex = 0; host.setAttribute("aria-describedby", "tip");
  const keys = () => marks().map((m) => m.dataset.i);
  const go = (i) => { const ks = keys(); if (!ks.length) return; const n = ks.length; api.show(ks[((i % n) + n) % n], "key"); };
  const idx = () => keys().indexOf(cur);
  host.addEventListener("keydown", (e) => {
    if (e.target !== host) return; // 호스트 안 입력칸 · 버튼의 키는 그 요소가 쓴다
    const step = o.grid || 1, i = Math.max(0, idx());
    const m = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: step, ArrowUp: -step }[e.key];
    if (m != null) { e.preventDefault(); go(cur == null ? 0 : i + m); }
    else if (e.key === "Home" || e.key === "End") { e.preventDefault(); go(e.key === "Home" ? 0 : keys().length - 1); }
    else if (e.key === "Enter" && cur != null && (o.enter || o.click)) { e.preventDefault(); (o.enter || o.click)(K(cur)); }
    else if (e.key === "Escape") api.hide("esc");
  });
  host.addEventListener("focus", () => { if (host.matches(":focus-visible")) go(Math.max(0, idx())); });
  host.addEventListener("blur", () => api.hide("blur"));
  host.addEventListener("click", (e) => { const m = e.target.closest("[data-i]"); if (m && host.contains(m) && o.click) o.click(K(m.dataset.i)); });
  host._show = (i) => api.show(String(marks()[i]?.dataset.i ?? i), "key");
  api.api = api; api.reset = () => { cur = null; };
  host._mh = api;
  if (o0.id) HOSTS[o0.id] = api;
  return api;
}
/** 시안 캡처용: ?tip=<호스트 id>:<키> 면 그 마크 툴팁을 키보드 열기와 같은 자리에 연다(연동 포함) */
function demoTip() { const t = Q.get("tip"); if (!t) return; const [id, k] = t.split(":"); const h = HOSTS[id]; if (h) h.show(k, "key"); }

/**
 * 시계열 스크럽(틀 D, 상자 없음): HVK.intent(host, "scrub") — 0.5px/ms 이하 80ms 에 시작, 이탈 즉시.
 * 클릭하면 그 날짜 고정(show(i, "pin") → 읽기 줄에 pinChip("pin")), 고정 중 포인터 이동 무시, 다시 클릭 · Esc · 바깥 누름 · ←/→ 해제(03 §4-5 '시계열 고정').
 * idxAt(x) = 포인터 x → 항목 번호, show(i, how) · clear(). 키보드 ←/→ · Home/End · Esc
 */
function scrubHost(host, n, idxAt, show, clear) {
  let cur = -1;
  const api = HVK.intent(host, "scrub", { clickPin: true, at: (x) => idxAt(x), open: (i, how) => { cur = i; show(i, how); }, close: () => { cur = -1; clear(); } });
  host.tabIndex = 0;
  host.addEventListener("keydown", (e) => {
    const k = e.key === "ArrowRight" ? cur + 1 : e.key === "ArrowLeft" ? (cur < 0 ? n - 1 : cur - 1) : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : null;
    if (k != null) { e.preventDefault(); api.show(Math.max(0, Math.min(n - 1, k)), "key"); }
    else if (e.key === "Escape") api.hide("esc");
  });
  host.addEventListener("blur", () => { if (!api.isPinned()) api.hide("blur"); });
  return api;
}

/* ── 카드 상태(02 §3.4 · 03 §5-3): 오류 · 로딩 ── */
function cardErr(card, what, rid) {
  card.classList.add("is-err");
  const e = document.createElement("div"); e.className = "err"; e.setAttribute("role", "alert");
  e.innerHTML = `<b>${what} 불러오기 실패</b><span class="n">서버 응답 503 · 요청 ID req_${rid}</span><button type="button" class="btn-g">다시 시도</button>`;
  e.querySelector("button").onclick = () => { card.classList.remove("is-err"); e.remove(); };
  card.appendChild(e);
}
function shellLoading() {
  $("#asof").innerHTML = '<span class="skel" style="width:64px"></span>'; if ($("#hsub")) $("#hsub").textContent = "";
  $("#fl").innerHTML = '<span class="skel" style="width:72px"></span>';
  $("#fc").innerHTML = ""; $("#agg").innerHTML = '<span class="skel" style="width:96px"></span>';
}
/** 카드 높이 기록(상태 변형 간 높이 같음 확인용, G9) */
const CARD_H = {};

/* ── A/B 비교 토글(시안 전용 · 운영 아님, 결정 끝 — 기본값이 채택안이고 다른 값은 비교 기록용): 오른쪽 아래 패널 하나에 URL 키마다 한 줄. 바꾸면 그 키로 다시 연다(첫 값은 키를 지운다). ?qa · ?shot 에서는 숨긴다 ── */
function abToggle(label, key, items, cur = Q.get(key) || items[0][0]) {
  if (Q.has("qa") || Q.has("shot")) return cur;
  let box = $(".abx");
  if (!box) { box = document.createElement("div"); box.className = "abx"; box.setAttribute("role", "group"); box.setAttribute("aria-label", "시안 비교"); box.innerHTML = "<b>시안 비교 · 결정됨 · 기본값이 채택안</b>"; document.body.appendChild(box); } // 2026-12-17 결정: 각 규격 §8 '결정됨' = 시안 기본값
  const row = document.createElement("div"); row.className = "row";
  row.innerHTML = `<span>${label}</span><div class="pills sm" role="group" aria-label="${label}"></div>`;
  box.appendChild(row);
  pills(row.querySelector(".pills"), items, cur, (k) => { const u = new URL(location.href); if (k === items[0][0]) u.searchParams.delete(key); else u.searchParams.set(key, k); location.href = u.href; });
  return cur;
}
/** defs = [[URL 키, 이름, [[값, 글자], …]], …] */
const abPanel = (defs) => defs.forEach(([k, label, opts]) => abToggle(label, k, opts));

/* ── 자기 검증(?qa) 공통(04 §5.4 · 05 §5.4): 가로 넘침 · 카드 세로 넘침 · 카드 밖 글자 · nowrap 글자 넘침 · (선택) 글리프 · 대비 표본 ── */
const qaRect = (e) => e.getBoundingClientRect();
const qaInside = (a, b, t = 0.5) => a.left >= b.left - t && a.right <= b.right + t && a.top >= b.top - t && a.bottom <= b.bottom + t;
const qaOver = (a, b) => !(a.right <= b.left + 0.5 || b.right <= a.left + 0.5 || a.bottom <= b.top + 0.5 || b.bottom <= a.top + 0.5);
const qaCr = (() => {
  const rgb = (c) => (c.match(/[\d.]+/g) || [0, 0, 0]).map(Number).slice(0, 3);
  const lum = (c) => { const [r, g, b] = rgb(c).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  return (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
})();
/** 대비 표본 [[이름, 선택자, 속성, 최소]] → { line, notes } (카드 면 대비) */
function qaContrast(samp) {
  const bg = getComputedStyle($(".card") || document.body).backgroundColor, notes = [];
  const line = samp.map(([k, sel, prop, min]) => { const e = document.querySelector(sel); if (!e) return `${k} -`; const v = qaCr(getComputedStyle(e)[prop], bg); if (v < min) notes.push(`note 대비 미달 ${k} ${v.toFixed(2)}`); return `${k} ${v.toFixed(2)}`; });
  return { line: "contrast: " + line.join(" · "), notes };
}
/**
 * 공통 검사 한 벌. o = { cards(선택자, 기본 .card), head(첫 줄 덧붙임), glyph(✕✓ · ▲▼ 0건 검사 — 손익 없는 화면) }
 * 반환 q = { out, fail(문장), add(개수), contrast(표본), emit() } — emit 이 RESULT 줄과 <pre id="qa"> 를 쓴다
 */
function qaCore(o = {}) {
  const out = []; let bad = 0;
  const fail = (s) => { bad++; out.push("FAIL " + s.trim()); };
  out.push(`viewport ${innerWidth}x${innerHeight} rail=${app.classList.contains("rail")} theme=${html.dataset.theme} sign=${html.dataset.sign} state=${ST || "-"}${o.head ? " " + o.head : ""} docW=${document.documentElement.scrollWidth} docH=${document.documentElement.scrollHeight}`);
  const grid = $(".grid");   // 색상 시안은 .grid 가 없다
  if (grid) out.push(`main inner=${Math.round(grid.clientWidth)} gap=${getComputedStyle(grid).columnGap}`);
  if (document.documentElement.scrollWidth > innerWidth) fail("가로 넘침");
  document.querySelectorAll(o.cards || ".card").forEach((c) => {
    if (c.hidden || c.closest("[hidden]")) return;
    const r = qaRect(c), cls = [...c.classList].filter((x) => /^c\d/.test(x)).join("");
    out.push(`card ${c.dataset.qa || c.getAttribute("aria-labelledby") || c.id || c.getAttribute("aria-label") || c.className} ${cls} x=${Math.round(r.left)} y=${Math.round(r.top + scrollY)} w=${Math.round(r.width)} h=${Math.round(r.height)}`);
    if (c.scrollHeight > c.clientHeight + 1 && getComputedStyle(c).overflowY !== "auto") fail(`  세로 넘침 ${c.scrollHeight}>${c.clientHeight}`);
    c.querySelectorAll("*").forEach((e) => {
      if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) return;
      if (e.closest(".sr, [hidden], .hv-cue, [data-qa-scroll]")) return;
      const er = qaRect(e); if (!er.width) return;
      if (!qaInside(er, r)) fail(`  카드 밖 '${e.textContent.trim().slice(0, 20)}'`);
      const cs = getComputedStyle(e);
      if (!e.closest("svg") && e.scrollWidth > e.clientWidth + 1 && cs.whiteSpace === "nowrap" && cs.overflow === "visible" && cs.display !== "inline") fail(`  글자 넘침 '${e.textContent.trim().slice(0, 20)}' ${e.scrollWidth}>${e.clientWidth}`);
      else if (cs.textOverflow === "ellipsis" && e.scrollWidth > e.clientWidth + 1) out.push(`  note 말줄임 '${e.textContent.trim().slice(0, 24)}'`);
    });
  });
  if (o.glyph) { // 03 §2 · V6: ✕ ✓ 0건, ▲▼ 는 손익 전용
    const txt = document.querySelector(".main").innerText;
    if (/[✕✓]/.test(txt)) fail("✕/✓ 글리프");
    if (/[▲▼]/.test(txt)) fail("▲▼ (손익 아닌 화면)");
  }
  return {
    out, fail, add(n) { bad += n || 0; },
    contrast(samp) { const c = qaContrast(samp || []); out.push(...c.notes); out.push(c.line); },
    emit() { out.push(`RESULT fail=${bad}`); const pre = document.createElement("pre"); pre.className = "qa-out"; pre.id = "qa"; pre.textContent = out.join("\n"); document.body.appendChild(pre); },
  };
}
