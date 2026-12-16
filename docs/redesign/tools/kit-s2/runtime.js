/* ══ kit-s2 공용 런타임 — 셸 스크립트(HV) · HVS(src/cl/tip.js) 다음에 들어간다 ══ */
tipEl.classList.add("v2");
/* 툴팁 4단(03 §4-2): 머리 · 핵심 값 · 맥락 비교(최대 3행) · 주석 */
const tH = (t, chip) => `<div class="t-h"><span>${t}</span>${chip ? `<span class="t-chip">${chip}</span>` : ""}</div>`;
const tV = (main, side, cls = "") => `<div class="t-hero"><b class="${cls}">${main}</b>${side ? `<span class="${cls}">${side}</span>` : ""}</div>`;
const tR = (k, viz, v, cls = "") => `<div class="t-row ${cls}"><span>${k}</span>${viz || "<span></span>"}<span class="n">${v}</span></div>`;
const tM = (f, color) => `<span class="t-m"><i style="width:${Math.max(2, Math.min(100, f * 100)).toFixed(1)}%;background:${color}"></i></span>`;
const tN = (n) => (n ? `<div class="t-n">${n}</div>` : "");
const tBA = (a, b) => `<div class="t-ba"><span>${a}</span>→<span>${b}</span></div>`;
const man1u = (v) => { const a = Math.abs(v); return a >= 1e8 ? (a / 1e8).toFixed(1) + "억" : a >= 1e4 ? (a / 1e4).toFixed(1) + "만" : nf.format(Math.round(a)); }; // 툴팁 핵심 값: 만 단위 소수 1자리(부호 없음). 1만 미만은 원 단위 숫자(뒤에 "원"을 붙인다)
/** 칸 · 보조 글자 금액(부호 없음): 1억 · 1.2억 · 8,400만 · 3,036원(1만 미만) — 03 §5-4 */
const manK = (v) => { const a = Math.abs(v); if (a >= 1e8) return (Math.round(a / 1e7) / 10).toString().replace(/\.0$/, "") + "억"; if (a >= 1e4) return nf.format(Math.round(a / 1e3) / 10) + "만"; return nf.format(Math.round(a)) + "원"; };
const ymd = (d) => `${d.slice(2, 4)}.${d.slice(5, 7)}.${d.slice(8, 10)}`;

/** 툴팁 한 벌 표시 — 위치는 src/cl/tip.js place() 하나(03 §4-4: 가장자리 8 · footer 위 40) */
let tipHov = false;
function tipShow(html, anchor, mode = "beside", o = {}) {
  tipEl.innerHTML = html; tipEl.hidden = false;
  tipEl.classList.remove("nm");
  tipEl.classList.toggle("w", !!o.wide);
  tipHov = !!o.hoverable; tipEl.classList.toggle("hov", tipHov);
  if (tipHov) tipEl.dataset.hvTip = ""; else delete tipEl.dataset.hvTip;
  const p = HVS.place({ width: tipEl.offsetWidth, height: tipEl.offsetHeight }, anchor, mode);
  tipEl.style.left = p.left + "px"; tipEl.style.top = p.top + "px";
}
function tipOff() { tipEl.hidden = true; tipEl.classList.remove("hov"); delete tipEl.dataset.hvTip; }

/**
 * hover 엔진 하나: 셸에 HV(홈 원본의 hover 시간 함수, src/cl/tip.js 와 같은 HOVER 표 · 판정)가 있으면 그것에 등록하고,
 * 없으면 빌드가 넣은 HVS(src/cl/tip.js 그대로)의 intent() 를 쓴다. 키보드 · 포커스는 각 호스트가 지연 없이 연다(셸 keyNav 와 같은 방식).
 * 반환 api = { show(key, how), hide(reason) }
 */
const SHELL_HV = typeof HV !== "undefined" && HV && typeof HV.reg === "function";
function hvReg(el, kind, h) {
  if (!SHELL_HV) return HVS.intent(el, kind, h);
  HV.reg(el, kind, h);
  let open = null;
  return {
    show(key, how = "key") { HV.close("switch"); if (open != null && open !== key) h.unlink?.(open); open = key; h.open?.(key, how, { x: 0, y: 0 }); h.link?.(key); },
    hide(reason = "blur") { if (open == null) return; const k = open; open = null; h.unlink?.(k); h.close?.(reason); },
  };
}

/* 연동 하이라이트(03 §4-6): 테두리 2px + 이유 칩. 데이터 마크는 툴팁이 250ms 머문 뒤(HV 가 부른다) */
let linked = [];
function linkEl(el, cue) { if (!el) return; el.classList.add("hv-link"); linked.push(el); if (cue) { const c = document.createElement("span"); c.className = "hv-cue"; c.textContent = cue; el.appendChild(c); } }
function unlinkAll() { linked.forEach((e) => { e.classList.remove("hv-link"); e.querySelectorAll(":scope > .hv-cue").forEach((c) => c.remove()); }); linked = []; }

/**
 * 데이터 마크 호스트(틀 A~C 상자). 호스트 안 [data-i] 요소가 마크다. hover = intent("mark"), 키보드 = 화살표 · Home/End · Esc(G2).
 * o = { html(i) → 툴팁 HTML, say(i) → aria-live 문장, mode: "beside"|"below"|"above"|"cursor", wide, link(i) · unlink(i), grid: 열 수(↑/↓ 이동 폭), dim: 형제 흐림 }
 */
const HOSTS = {};
function markHost(host, o) {
  const els = () => [...host.querySelectorAll("[data-i]")];
  const byI = (i) => host.querySelector(`[data-i="${i}"]`);
  let cur = null;
  const vis = (i, on) => { const e = byI(i); if (e) e.classList.toggle("hv-me", on); };
  const api = hvReg(host, "mark", {
    group: host,
    at(x, y) { const e = document.elementFromPoint(x, y)?.closest("[data-i]"); return e && host.contains(e) && !e.closest("[data-noi]") ? e.dataset.i : null; },
    open(i, how, pt) {
      if (cur != null && cur !== i) vis(cur, false);
      cur = i; vis(i, true);
      const e = byI(i); if (!e) return;
      const cursor = o.mode === "cursor" && how === "hover";
      tipShow(o.html(i), cursor ? pt : e.getBoundingClientRect(), cursor ? "cursor" : o.mode === "cursor" ? o.keyMode || "below" : o.mode || "beside", { wide: o.wide });
      if (o.say) live.textContent = o.say(i);
    },
    move(i, pt) { if (o.mode === "cursor") { const p = HVS.place({ width: tipEl.offsetWidth, height: tipEl.offsetHeight }, pt, "cursor"); tipEl.style.left = p.left + "px"; tipEl.style.top = p.top + "px"; } },
    close() { if (cur != null) vis(cur, false); tipOff(); unlinkAll(); if (o.dim) host.classList.remove("hv-dimmed"); },
    link(i) { if (o.dim) host.classList.add("hv-dimmed"); o.link && o.link(i); },
    unlink(i) { if (o.dim) host.classList.remove("hv-dimmed"); unlinkAll(); o.unlink && o.unlink(i); },
  });
  host.tabIndex = 0;
  host.setAttribute("aria-describedby", "tip");
  const keys = () => els().map((e) => e.dataset.i);
  const go = (k) => { const ks = keys(); if (!ks.length) return; const n = ks.length; api.show(ks[((k % n) + n) % n], "key"); };
  const idx = () => keys().indexOf(cur);
  host.addEventListener("keydown", (e) => {
    const step = o.grid || 1, i = Math.max(0, idx());
    const m = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: step, ArrowUp: -step }[e.key];
    if (m != null) { e.preventDefault(); go(cur == null ? 0 : i + m); }
    else if (e.key === "Home" || e.key === "End") { e.preventDefault(); go(e.key === "Home" ? 0 : keys().length - 1); }
    else if (e.key === "Enter" && cur != null && o.enter) { o.enter(cur); }
    else if (e.key === "Escape") { api.hide("esc"); }
  });
  host.addEventListener("focus", () => { if (host.matches(":focus-visible")) go(Math.max(0, idx())); });
  host.addEventListener("blur", () => api.hide("blur"));
  const h = { api, reset() { cur = null; } };
  if (o.id) HOSTS[o.id] = h;
  return h;
}
/** 시안 캡처용: ?tip=<호스트 id>:<키> 면 그 마크 툴팁을 키보드 열기와 같은 자리에 연다(연동 포함) */
function demoTip() { const t = Q.get("tip"); if (!t) return; const [id, k] = t.split(":"); const h = HOSTS[id]; if (h) h.api.show(k, "key"); }
/** UI 요소(배지 · 칩 · 용어 버튼): ui 300/150 · term 450/200, hoverable. 포커스(:focus-visible)는 즉시 */
function uiTip(el, html, kind = "ui", mode = "below", link) {
  const h = {
    focus: true,
    open() { tipShow(typeof html === "function" ? html() : html, el.getBoundingClientRect(), mode, { hoverable: true }); link && link(); },
    close() { tipOff(); unlinkAll(); },
  };
  const api = hvReg(el, kind, h);
  if (SHELL_HV) { // 셸 HV 는 포커스를 다루지 않는다: :focus-visible 이면 즉시, blur · Esc 면 닫는다
    el.addEventListener("focus", () => { if (el.matches(":focus-visible")) api.show(el, "key"); });
    el.addEventListener("blur", () => api.hide("blur"));
    el.addEventListener("keydown", (e) => { if (e.key === "Escape") api.hide("esc"); });
  }
  return api;
}
const infoSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/></svg>';
/** 용어 툴팁 버튼(InfoTip, term 450/200) — 문안은 평서문 ~다(03 §5-3) */
function infoBtn(name, text) {
  const b = document.createElement("button"); b.type = "button"; b.className = "it"; b.setAttribute("aria-label", `${name} 설명`); b.innerHTML = infoSvg;
  uiTip(b, () => tH(name) + `<div class="t-n" style="border:0;margin:0;padding:0">${text}</div>`, "term");
  return b;
}

/* ── 카드 상태(02 §3.4): 오류 · 빈 상태 · 로딩 ── */
function cardErr(card, what, rid) {
  card.classList.add("is-err");
  const e = document.createElement("div"); e.className = "err"; e.setAttribute("role", "alert");
  e.innerHTML = `<b>${what} 불러오기 실패</b><span class="n">서버 응답 503 · 요청 ID req_${rid}</span><button type="button" class="btn-g">다시 시도</button>`;
  e.querySelector("button").onclick = () => { card.classList.remove("is-err"); e.remove(); };
  card.appendChild(e);
}
function shellLoading() {
  $("#asof").innerHTML = '<span class="skel" style="width:64px"></span>'; $("#hsub").textContent = "";
  $("#fl").innerHTML = '<span class="skel" style="width:72px"></span>';
  $("#fc").innerHTML = ""; $("#agg").innerHTML = '<span class="skel" style="width:96px"></span>';
}
/** 카드 높이 기록(상태 변형 간 높이 같음 확인용, G9) */
const CARD_H = {};

/* ── A/B 비교 토글(시안 전용) ── */
function abToggle(label, key, items) {
  let box = $(".ab"); if (!box) { box = document.createElement("div"); box.className = "ab"; document.body.appendChild(box); }
  const cur = Q.get(key) || items[0][0];
  const w = document.createElement("div"); w.style.display = "flex"; w.style.gap = "6px"; w.style.alignItems = "center";
  w.innerHTML = `<span class="ab-l">${label}</span><div class="pills sm" role="group" aria-label="${label} 비교"></div>`;
  box.appendChild(w);
  pills(w.querySelector(".pills"), items, cur, (k) => { const u = new URL(location.href); if (k === items[0][0]) u.searchParams.delete(key); else u.searchParams.set(key, k); location.href = u.href; });
  return cur;
}

/* ── 자기 검증(?qa) 공통: 가로 넘침 · 카드 세로 넘침 · 카드 밖 글자 · nowrap 글자 넘침 · 대비 표본 ── */
const qaRect = (e) => e.getBoundingClientRect();
const qaInside = (a, b, t = 0.5) => a.left >= b.left - t && a.right <= b.right + t && a.top >= b.top - t && a.bottom <= b.bottom + t;
const qaOver = (a, b) => !(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top);
function qaContrast(samp) {
  const rgb = (c) => (c.match(/[\d.]+/g) || [0, 0, 0]).map(Number).slice(0, 3);
  const lum = (c) => { const [r, g, b] = rgb(c).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const bg = getComputedStyle($(".card")).backgroundColor;
  const notes = [];
  const line = samp.map(([k, sel, prop, min]) => { const e = document.querySelector(sel); if (!e) return `${k} -`; const v = cr(getComputedStyle(e)[prop], bg); if (v < min) notes.push(`note 대비 미달 ${k} ${v.toFixed(2)}`); return `${k} ${v.toFixed(2)}`; });
  return { line: "contrast: " + line.join(" · "), notes };
}
function qaRun(extra) {
  const out = [];
  let bad = 0;
  out.push(`viewport ${innerWidth}x${innerHeight} rail=${app.classList.contains("rail")} theme=${html.dataset.theme} sign=${html.dataset.sign} state=${ST || "-"} docW=${document.documentElement.scrollWidth} docH=${document.documentElement.scrollHeight}`);
  out.push(`main inner=${Math.round($(".grid").clientWidth)} gap=${getComputedStyle($(".grid")).columnGap}`);
  if (document.documentElement.scrollWidth > innerWidth) { bad++; out.push("FAIL 가로 넘침"); }
  document.querySelectorAll(".card").forEach((c) => {
    if (c.hidden || c.closest("[hidden]")) return;
    const r = qaRect(c), cls = [...c.classList].filter((x) => /^c\d/.test(x)).join("");
    out.push(`card ${c.dataset.qa || c.id || c.getAttribute("aria-label")} ${cls} x=${Math.round(r.left)} y=${Math.round(r.top + scrollY)} w=${Math.round(r.width)} h=${Math.round(r.height)}`);
    if (c.scrollHeight > c.clientHeight + 1 && getComputedStyle(c).overflowY !== "auto") { bad++; out.push(`  FAIL 세로 넘침 ${c.scrollHeight}>${c.clientHeight}`); }
    c.querySelectorAll("*").forEach((e) => {
      if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) return;
      if (e.closest(".sr") || e.closest("[hidden]") || e.closest(".hv-cue") || e.closest("[data-qa-scroll]")) return;
      const er = qaRect(e); if (!er.width) return;
      if (!qaInside(er, r)) { bad++; out.push(`  FAIL 카드 밖 '${e.textContent.trim().slice(0, 20)}'`); }
      const cs = getComputedStyle(e);
      if (!e.closest("svg") && e.scrollWidth > e.clientWidth + 1 && cs.whiteSpace === "nowrap" && cs.overflow === "visible" && cs.display !== "inline") { bad++; out.push(`  FAIL 글자 넘침 '${e.textContent.trim().slice(0, 20)}' ${e.scrollWidth}>${e.clientWidth}`); }
      else if (cs.textOverflow === "ellipsis" && e.scrollWidth > e.clientWidth + 1) out.push(`  note 말줄임 '${e.textContent.trim().slice(0, 24)}'`);
    });
  });
  // 글리프 규칙(03 §2, V6): ✕ ✓ 0건, ▲▼ 는 손익 전용(이 4화면에는 손익 수치가 없다 → 0건)
  const txt = document.querySelector(".main").innerText;
  if (/[✕✓]/.test(txt)) { bad++; out.push("FAIL ✕/✓ 글리프"); }
  if (/[▲▼]/.test(txt)) { bad++; out.push("FAIL ▲▼ (손익 아닌 화면)"); }
  if (extra) bad += extra(out) || 0;
  out.push(`RESULT fail=${bad}`);
  const pre = document.createElement("pre"); pre.className = "qa-out"; pre.id = "qa"; pre.textContent = out.join("\n");
  document.body.appendChild(pre);
}
