// 제안 · 배당 지급 내역 — 안 0(현행 11 시안 A) · A(히트맵 정비) · B(종목 스트립) · C(월별 표). build.mjs 가 dh.src.html 에 넣는다.
// hover 시간 판정은 src/cl/tip.js 의 intent 하나(HVS.intent, 03 §4-5), 위치는 HVS.place 하나(03 §4-4).
"use strict";
const $ = (s, r = document) => r.querySelector(s);
const Q = new URLSearchParams(location.search);
const S = {
  opt: ["now", "a", "b", "c"].includes(Q.get("opt")) ? Q.get("opt") : "b",
  dates: Q.get("dates") === "a" ? "a" : "b",
  scope: DATA.scopes.includes(Q.get("scope")) ? Q.get("scope") : "all",
  tax: Q.get("tax") === "post" ? "post" : "pre",
  mx: Q.get("mx") === "ytd" ? "ytd" : "ttm",
  cur: ["KRW", "USD"].includes(Q.get("cur")) ? Q.get("cur") : "all",
  sort: ["tot", "next", "name"].includes(Q.get("sort")) ? Q.get("sort") : "tot",
  all: Q.has("all"),
  theme: Q.get("theme") === "dark" ? "dark" : "light",
  sign: Q.get("sign") === "global" ? "global" : "kr",
  state: Q.get("state") || "",
};
const DEF = { opt: "b", dates: "b", scope: "all", tax: "pre", mx: "ttm", cur: "all", sort: "tot", theme: "light", sign: "kr" };
function syncUrl() {
  const u = new URL(location.href), p = u.searchParams;
  for (const k of Object.keys(DEF)) { if (S[k] === DEF[k]) p.delete(k); else p.set(k, S[k]); }
  if (S.all) p.set("all", ""); else p.delete("all");
  history.replaceState(null, "", u.pathname + (p.toString() ? "?" + p.toString().replace(/=(&|$)/g, "$1") : ""));
}

/* ── 표기(03 §5-4) ── */
const won = (v) => `${Math.round(v).toLocaleString("ko-KR")}원`;
const manK = (v) => (v >= 1e8 ? `${(v / 1e8).toFixed(1).replace(/\.0$/, "")}억` : v >= 1e4 ? `${(v / 1e4).toFixed(1).replace(/\.0$/, "")}만` : `${Math.round(v).toLocaleString("ko-KR")}원`);
const cellK = (v) => (v >= 1000 ? `${(v / 1e4).toFixed(1)}만` : `${Math.round(v)}원`);
const tipW = (v) => (v >= 1e4 ? `${(v / 1e4).toFixed(1)}만원` : `${Math.round(v).toLocaleString("ko-KR")}원`);
const mlab = (ym) => `${ym.slice(2, 4)}년 ${+ym.slice(5, 7)}월`;
const mhead = (ym, i) => (i === 0 || ym.endsWith("-01") ? `${ym.slice(2, 4)}.${ym.slice(5, 7)}` : `${+ym.slice(5, 7)}월`);
const md = (iso) => `${iso.slice(5, 7)}/${iso.slice(8, 10)}`;
const mspan = (a, b) => `${a.slice(2, 4)}.${a.slice(5, 7)}–${b.slice(2, 4)}.${b.slice(5, 7)}`;
const FREQ = { 12: "월", 4: "분기", 2: "반기", 1: "연" };
const freq = (p) => FREQ[p] || "불규칙";
const SCN = { ISA: "ISA", BROKERAGE: "위탁", PENSION_SAVINGS: "연금저축", RETIREMENT: "퇴직연금" };
const taxL = () => (S.tax === "post" ? "세후" : "세전");
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const short = (n) => n.replace(/^VANGUARD /, "");
const dpsF = (r, v) => (v == null ? "—" : r.cur !== "KRW" ? `$${v.toFixed(2)}` : `${v.toLocaleString("ko-KR")}원`);
const curTag = (r) => (r.cur !== "KRW" ? `<span class="tag">${r.cur}</span>` : "");

/* ── 보기 모형: 과거 n개월(12개월/올해) + 앞으로 3개월 ── */
function view(tax = S.tax) {
  const v = DATA.V[`${S.scope}.${tax}`];
  const k0 = S.mx === "ytd" ? v.months.indexOf(v.ytd[0]) : 0;
  const pm = v.months.slice(k0), fm = v.fut, months = pm.concat(fm), nP = pm.length;
  let rows = v.rows.map((r) => {
    const cells = r.cells.slice(k0);
    const tot = cells.reduce((a, c) => a + c[0], 0);
    const ni = r.fut.findIndex(Boolean);
    return { ...r, cells, tot, ni, nx: ni < 0 ? null : r.fut[ni] };
  }).filter((r) => r.tot > 0 || r.fut.some(Boolean));
  if (S.cur === "KRW") rows = rows.filter((r) => r.cur === "KRW");
  if (S.cur === "USD") rows = rows.filter((r) => r.cur !== "KRW");
  const cmp = {
    tot: (a, b) => b.tot - a.tot,
    next: (a, b) => (a.ni < 0) - (b.ni < 0) || a.ni - b.ni || (S.dates === "a" ? (a.nx?.[3] || "").localeCompare(b.nx?.[3] || "") : 0) || (b.nx?.[0] || 0) - (a.nx?.[0] || 0),
    name: (a, b) => a.n.localeCompare(b.n, "ko"),
  }[S.opt === "now" ? "tot" : S.sort];
  rows.sort(cmp);
  return { v, pm, fm, months, nP, rows, k0 };
}
/** 칸 값: 과거 = [amt, up, held, dps, rate, ex, pay], 앞으로 = [amt, 'a'|'e', ex, pay] | null */
const cellAt = (r, k, nP) => (k < nP ? r.cells[k] : r.fut[k - nP]);
const amtAt = (r, k, nP) => { const c = cellAt(r, k, nP); return c ? c[0] || 0 : 0; };

/* ── 툴팁(.cl-tip 4단, 03 §4-2) ── */
const tipEl = document.createElement("div");
tipEl.className = "cl-tip cl-tip-f"; tipEl.setAttribute("role", "tooltip"); tipEl.id = "dhTip"; tipEl.hidden = true;
document.body.appendChild(tipEl);
function tipShow(html, rect, mode = "beside") {
  tipEl.innerHTML = html; tipEl.hidden = false;
  const p = HVS.place({ width: tipEl.offsetWidth, height: tipEl.offsetHeight }, rect, mode);
  tipEl.style.left = `${p.left}px`; tipEl.style.top = `${p.top}px`;
}
function tipHide() { tipEl.hidden = true; }
const tH = (name, chip) => `<div class="t-h"><span>${esc(name)}</span>${chip ? `<span class="t-chip">${esc(chip)}</span>` : ""}</div>`;
const tHero = (v, side) => `<div class="t-hero"><b>${v}</b>${side ? `<span>${esc(side)}</span>` : ""}</div>`;
const tRow = (k, v) => `<div class="t-row"><span>${esc(k)}</span><span></span><span class="n">${v}</span></div>`;
const tN = (s) => `<div class="t-n">${s}</div>`;

/* ── 연동(03 §4-6): 추이 달 ↔ 내역 열. 툴팁이 250ms 머문 뒤(HOVER.mark.link) ── */
function ring(card, chip) {
  card.classList.add("linked");
  const c = document.createElement("span"); c.className = "lchip"; c.textContent = chip; card.appendChild(c);
}
function unring() {
  document.querySelectorAll(".card.linked").forEach((c) => c.classList.remove("linked"));
  document.querySelectorAll(".lchip").forEach((c) => c.remove());
  document.querySelectorAll(".mo-link").forEach((e) => e.classList.remove("mo-link"));
  document.querySelectorAll(".st-ov.mo-link").forEach((e) => e.remove());
  document.querySelectorAll(".tr-plot .lk").forEach((e) => e.remove());
}
const live = (s) => { $("#live").textContent = s; };

/* ── 마크 호스트: intent(mark) + 키보드(G2) ── */
const HOSTS = [];
function markHost(host, o) {
  // o = { keyAt(x,y) · rectOf(key) · tip(key) · say(key) · mark(key) · unmark() · link(key) · grid:[rows, cols] · keyOf(r,c) · rcOf(key) · click(key) }
  let pos = null;
  const api = HVS.intent(host, "mark", {
    group: host,
    at: (x, y) => o.keyAt(x, y),
    open: (key) => { const html = o.tip(key); if (!html) { tipHide(); return; } o.mark(key); tipShow(html, o.rectOf(key), o.mode || "beside"); },
    close: () => { tipHide(); o.unmark(); },
    link: (key) => o.link && o.link(key),
    unlink: () => unring(),
  });
  host.addEventListener("keydown", (e) => {
    const [R, C] = o.grid();
    if (!R || !C) return;
    let [r, c] = pos ? o.rcOf(pos) : [0, 0];
    const k = e.key;
    if (k === "ArrowRight") c = Math.min(C - 1, c + (pos ? 1 : 0));
    else if (k === "ArrowLeft") c = Math.max(0, c - (pos ? 1 : 0));
    else if (k === "ArrowDown" && R > 1) r = Math.min(R - 1, r + (pos ? 1 : 0));
    else if (k === "ArrowUp" && R > 1) r = Math.max(0, r - (pos ? 1 : 0));
    else if (k === "Home") c = 0;
    else if (k === "End") c = C - 1;
    else if (k === "Enter" && pos && o.click) { o.click(pos); return; }
    else return;
    e.preventDefault();
    pos = o.keyOf(r, c);
    api.show(pos, "key");
    live(o.say(pos));
  });
  host.addEventListener("blur", () => { pos = null; api.hide("blur"); });
  if (o.click) host.addEventListener("click", (e) => { const k = o.keyAt(e.clientX, e.clientY); if (k != null) o.click(k); });
  HOSTS.push({ host, api, o });
  return api;
}
function toast(name) {
  let t = $("#toast");
  if (!t) { t = document.createElement("div"); t.id = "toast"; t.className = "cl-tip cl-tip-f cl-tip-nm"; t.setAttribute("role", "status"); document.body.appendChild(t); }
  t.textContent = `종목 상세 · ${name} (드로어는 이 시안에서 생략)`;
  t.hidden = false; t.style.left = "24px"; t.style.top = `${innerHeight - 90}px`;
  clearTimeout(t._t); t._t = setTimeout(() => (t.hidden = true), 1800);
}

/* ── 공통 칸 툴팁(안 0 · A · B) ── */
function cellTip(r, k, M) {
  const { nP, months } = M, ym = months[k], c = cellAt(r, k, nP);
  const usd = r.cur !== "KRW";
  if (r.rest) {
    const list = r.members.map((m) => [m, amtAt(m, k, nP)]).filter((x) => x[1]).sort((a, b) => b[1] - a[1]);
    const v = list.reduce((a, x) => a + x[1], 0);
    return tH(`그 외 ${r.members.length}종목`, mlab(ym)) + tHero(v ? tipW(v) : "지급 없음", v ? (k < nP ? taxL() : "예상") : "")
      + list.slice(0, 3).map(([m, a]) => tRow(short(m.n), tipW(a))).join("") + (list.length > 3 ? tN(`외 ${list.length - 3}종목`) : "");
  }
  if (k >= nP) {
    if (!c) return tH(r.n, mlab(ym)) + tHero(r.held ? "예상 없음" : "보유 안 함") + tN(r.held ? "작년 같은 달 지급이 없고 공시도 없다." : "지금 보유하지 않는 종목이다.");
    const ly = r.cells[k - nP] ? r.cells[k - nP][0] : 0; // 작년 같은 달(12개월 보기에서만 같은 자리)
    return tH(r.n, `${mlab(ym)} · ${c[1] === "a" ? "공시" : "추정"}`) + tHero(tipW(c[0]), `${taxL()} · 예상`)
      + (S.dates === "a" ? tRow("락일 · 지급일", `${md(c[2])} · ${md(c[3])}`) : tRow("지급", `${+ym.slice(5, 7)}월 중`))
      + (S.mx === "ttm" && ly ? tRow("작년 같은 달", tipW(ly)) : "")
      + tRow("계좌", esc(r.sc.map((s) => SCN[s]).join(" · ") || "—"))
      + tN(`${c[1] === "a" ? "공시된 주당 배당 × 지금 보유 수량이다." : "작년 같은 달 주당 배당 × 지금 보유 수량이다."}${usd ? " 원화 환산은 오늘 환율이다." : ""} <kbd>Enter</kbd> 종목 상세`);
  }
  if (!c[0]) return tH(r.n, mlab(ym)) + tHero(c[2] ? "지급 없음" : "보유 안 함") + (c[2] && r.ppy ? tN(`${freq(r.ppy)} 지급 종목이다.`) : "");
  let prev = 0, pd = null; for (let j = k - 1; j >= 0; j--) if (r.cells[j][0]) { prev = r.cells[j][0]; pd = r.cells[j][3]; break; }
  const how = c[1] ? "↑ 인상" : pd != null && c[3] != null ? (c[3] < pd ? "주당 감소" : "주당 같음") : "";
  return tH(r.n, mlab(ym)) + tHero(tipW(c[0]), taxL())
    + (prev ? tRow("직전 지급", `${tipW(prev)}${how ? ` · ${how}` : ""}`) : tRow("직전 지급", "기간 안 첫 지급"))
    + tRow("배당률 · 주당", `${c[4] != null ? `${c[4].toFixed(2)}%` : "—"} · ${dpsF(r, c[3])}`)
    + (S.dates === "a" ? tRow("락일 · 지급일", `${md(c[5])} · ${md(c[6])}`) : "")
    + tN(`배당률은 매입가 대비 연환산(세전)이다.${usd ? " 외화 배당은 지급일 환율 원화 환산이다." : ""} <kbd>Enter</kbd> 종목 상세`);
}
function cellSay(r, k, M) {
  const { nP, months } = M, c = cellAt(r, k, nP), nm = r.rest ? `그 외 ${r.members.length}종목` : r.n;
  if (r.rest) { const v = r.members.reduce((a, m) => a + amtAt(m, k, nP), 0); return `${nm} ${mlab(months[k])} ${v ? won(v) : "지급 없음"}`; }
  if (k >= nP) return c ? `${nm} ${mlab(months[k])} 예상 ${won(c[0])}, ${c[1] === "a" ? "공시" : "추정"}${S.dates === "a" ? `, 지급일 ${md(c[3])}` : ""}` : `${nm} ${mlab(months[k])} 예상 없음`;
  return c[0] ? `${nm} ${mlab(months[k])} ${won(c[0])}${c[1] ? ", 분배금 인상" : ""}${S.dates === "a" ? `, 지급일 ${md(c[6])}` : ""}` : `${nm} ${mlab(months[k])} ${c[2] ? "지급 없음" : "보유 안 함"}`;
}
/** 상위 7 + 그 외(G7). 전 종목 보기면 그대로 */
function topRest(rows, n = 7) {
  if (S.all || rows.length <= n + 1) return rows;
  const top = rows.slice(0, n), rest = rows.slice(n);
  const tot = rest.reduce((a, r) => a + r.tot, 0);
  return [...top, { rest: true, n: `그 외 ${rest.length}종목`, members: rest, tot, cur: "KRW", sc: [], cells: [], fut: [] }];
}
function allBtn(M) {
  if (M.rows.length <= 8) return "";
  return `<button type="button" class="lnk-t" id="hmAll">${S.all ? "상위 7종목만" : `전 종목 ${M.rows.length}`}</button>`;
}
function wireAll() { const b = $("#hmAll"); if (b) b.onclick = () => { S.all = !S.all; syncUrl(); drawHist(); }; }

/* ── 추이(연동 확인용 축약: 받음 12 + 예상 3) ── */
let trApi = null;
function drawTrend() {
  const T = DATA.TR[`${S.scope}.${S.tax}`], plot = $("#trPlot");
  $("#trSub").textContent = `${mspan(T[0][0], T.at(-1)[0])} · ${taxL()} · 연동 확인용 축약`;
  const W = plot.clientWidth, H = 128, L = 40, top = 8, bot = 18, ph = H - top - bot, n = T.length, bw = (W - L) / n;
  const mx = Math.max(...T.map((t) => t[1]), 1), step = [1e4, 2e4, 2.5e4, 5e4, 1e5, 2e5].find((s) => mx / s <= 3) || 5e5, ymax = Math.ceil(mx / step) * step;
  const y = (v) => top + ph - (v / ymax) * ph;
  let s = `<svg width="${W}" height="${H}" aria-hidden="true">`;
  for (let v = 0; v <= ymax + 1; v += step) s += `<text class="ax" x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${v ? manK(v) : "0"}</text>${v ? `<line x1="${L}" x2="${W}" y1="${y(v)}" y2="${y(v)}" style="stroke:var(--hair);stroke-dasharray:2 3"/>` : ""}`;
  T.forEach((t, i) => {
    const x = L + i * bw + bw * 0.19, w = Math.min(22, bw * 0.62), h = Math.max(t[1] ? 2 : 0, (t[1] / ymax) * ph);
    if (t[2] === 2) s += `<rect class="p" x="${x}" y="${y(0) - h}" width="${w}" height="${h}"/><rect class="pl" x="${x + 0.5}" y="${y(0) - h + 0.5}" width="${w - 1}" height="${Math.max(0, h - 1)}"/>`;
    else s += `<rect class="b" x="${x}" y="${y(0) - h}" width="${w}" height="${h}"/>`;
    if (i % 2 === 0 || t[0].endsWith("-01")) s += `<text class="ax" x="${x + w / 2}" y="${H - 4}" text-anchor="middle">${t[0].endsWith("-01") || i === 0 ? `${t[0].slice(2, 4)}.${t[0].slice(5, 7)}` : `${+t[0].slice(5, 7)}월`}</text>`;
  });
  const bi = T.findIndex((t) => t[2] === 2);
  if (bi > 0) s += `<line class="bnd" x1="${L + bi * bw}" x2="${L + bi * bw}" y1="${top - 4}" y2="${y(0)}"/>`;
  s += `<line class="zero" x1="${L}" x2="${W}" y1="${y(0)}" y2="${y(0)}"/></svg>`;
  plot.innerHTML = s;
  plot.setAttribute("aria-label", `배당 추이 ${taxL()}, 받음 12개월 ${won(T.filter((t) => t[2] !== 2).reduce((a, t) => a + t[1], 0))}. 화살표로 달마다 읽는다.`);
  const geo = (i) => { const r = plot.getBoundingClientRect(), x = L + i * bw + bw * 0.19, w = Math.min(22, bw * 0.62), h = Math.max(2, (T[i][1] / ymax) * ph); return { left: r.left + x, right: r.left + x + w, top: r.top + y(0) - h, bottom: r.top + y(0), width: w, height: h }; };
  const svg = plot.querySelector("svg");
  const mark = (i) => { unmarkT(); const g = geo(i), r = plot.getBoundingClientRect(); svg.insertAdjacentHTML("beforeend", `<rect class="hv" x="${g.left - r.left - 1}" y="${g.top - r.top - 1}" width="${g.width + 2}" height="${g.height + 2}"/>`); };
  const unmarkT = () => svg.querySelectorAll(".hv").forEach((e) => e.remove());
  const say = (i) => `${mlab(T[i][0])} ${T[i][2] === 2 ? "예상" : "받음"} ${won(T[i][1])}`;
  if (trApi) trApi.destroy?.();
  trApi = markHost(plot, {
    mode: "above",
    keyAt: (x) => { const r = plot.getBoundingClientRect(), i = Math.floor((x - r.left - L) / bw); return i >= 0 && i < n ? String(i) : null; },
    rectOf: (k) => geo(+k), mark: (k) => mark(+k), unmark: unmarkT,
    tip: (k) => {
      const t = T[+k], M = view(), ci = M.months.indexOf(t[0]);
      const payers = ci < 0 ? null : M.rows.filter((r) => amtAt(r, ci, M.nP)).length;
      return tH(mlab(t[0]), taxL()) + tHero(tipW(t[1]), t[2] === 2 ? "예상" : t[2] === 1 ? "이번 달" : "받음")
        + tRow("지급 종목", payers == null ? "—" : `${payers}`) + (ci < 0 ? tN("지급 내역 기간 밖의 달이다.") : "");
    },
    say: (k) => say(+k), grid: () => [1, n], keyOf: (r, c) => String(c), rcOf: (k) => [0, +k],
    link: (k) => { if (linkCol(T[+k][0])) ring($("#hmCard"), "같은 달 지급 내역"); },
  });
}
/** 지급 내역의 그 달 열 강조 — 안마다 hook. 기간 밖이면 false */
let linkCol = () => false;
/** 내역 열 머리 → 추이 그 달 막대 링(역방향 연동) */
function linkTrend(ym) {
  const T = DATA.TR[`${S.scope}.${S.tax}`], i = T.findIndex((t) => t[0] === ym), plot = $("#trPlot"), svg = plot.querySelector("svg");
  if (i < 0 || !svg) return;
  const r = plot.getBoundingClientRect(), rect = svg.querySelectorAll("rect.b, rect.p")[i];
  if (!rect) return;
  const b = rect.getBBox();
  svg.insertAdjacentHTML("beforeend", `<rect class="lk" x="${b.x - 2}" y="${b.y - 2}" width="${b.width + 4}" height="${b.height + 4}"/>`);
  ring($("#trCard"), "같은 달 합계");
}
function monthHeadTip(k, M) {
  const ym = M.months[k], fut = k >= M.nP;
  const list = M.rows.map((r) => [r, amtAt(r, k, M.nP)]).filter((x) => x[1]).sort((a, b) => b[1] - a[1]);
  const v = list.reduce((a, x) => a + x[1], 0);
  return tH(mlab(ym), fut ? "예상" : taxL()) + tHero(v ? tipW(v) : "지급 없음", S.cur === "all" ? (fut ? "예상 합계" : "월 합계") : (S.cur === "KRW" ? "원화 종목 합" : "외화 종목 합"))
    + tRow("지급 종목", `${list.length}`) + (list[0] ? tRow("가장 큰 지급", `${esc(short(list[0][0].n))} ${manK(list[0][1])}`) : "")
    + (fut ? tN("예상 합계는 종목별 공시·추정의 합이라 추이 카드의 예상과 다를 수 있다.") : "");
}

/* ════════ 안 0 · A : 표(matrix) ════════ */
function drawMatrix(M, plus) {
  const months = plus ? M.months : M.pm, nC = months.length, nP = M.nP;
  const shown = topRest(M.rows);
  const all = M.rows;
  // 단계: 안 A = 받은 칸 전체의 4분위(무채색 4단계), 안 0 = 최대 대비 선형 4–16%(현행)
  const vals = all.flatMap((r) => r.cells.map((c) => c[0]).filter(Boolean)).sort((a, b) => a - b);
  const q = (p) => vals[Math.min(vals.length - 1, Math.floor(p * vals.length))] || 0;
  const nice = (v) => (v >= 1e4 ? Math.round(v / 1e3) * 1e3 : Math.round(v / 100) * 100);
  const B = [nice(q(0.25)), nice(q(0.5)), nice(q(0.75))];
  const step = (v) => (v <= B[0] ? 1 : v <= B[1] ? 2 : v <= B[2] ? 3 : 4);
  const vmax = vals.at(-1) || 1;
  const totMax = Math.max(...all.map((r) => r.tot), 1);
  const sortBtn = (key, label) => `<button type="button" class="sbtn" data-sort="${key}"${S.sort === key ? ' aria-sort="descending"' : ""}>${label}</button>`;
  let h = `<table class="hm" id="hm" tabindex="0" aria-describedby="hmCap"><caption class="sr" id="hmCap">종목별 월별 배당금(원), ${taxL()}${plus ? ", 오른쪽 3개월은 예상" : ""}. 화살표로 칸마다 읽는다.</caption>
    <colgroup><col style="width:${plus ? 150 : 136}px">${months.map(() => "<col>").join("")}<col style="width:${plus ? 116 : 72}px"></colgroup>
    <thead><tr><th class="rn" scope="col">${plus ? sortBtn("name", "종목") : "종목"}</th>${months.map((m, k) => `<th scope="col" data-col="${k}" class="${k >= nP ? "fut" : ""}${k === nP ? " b0" : ""}">${mhead(m, k)}</th>`).join("")}<th scope="col">${plus ? sortBtn("tot", M.k0 ? "올해 합계" : "12개월 합계") : "합계"}</th></tr></thead><tbody>`;
  shown.forEach((r, ri) => {
    h += `<tr data-row="${ri}" class="${r.rest ? "rest" : ""}"><th class="rn" scope="row">${r.rest ? esc(r.n) : `<span>${esc(short(r.n))}</span>${plus ? `<span class="cur">${curTag(r)}</span>` : ""}`}</th>`;
    months.forEach((m, k) => {
      const b0 = k === nP ? " b0" : "";
      if (r.rest) { const v = r.members.reduce((a, x) => a + amtAt(x, k, nP), 0); h += `<td data-k="${ri * 100 + k}" class="${k >= nP ? "fv" : ""}${b0}">${v ? (plus ? cellK(v) : manK(v)) : "·"}</td>`; return; }
      const c = cellAt(r, k, nP);
      if (k >= nP) { h += c ? `<td data-k="${ri * 100 + k}" class="fv hatch ex-${c[1]}${b0}"><span class="fvt">${cellK(c[0])}</span></td>` : `<td data-k="${ri * 100 + k}" class="${r.held ? "e" : "nh"}${b0}">${r.held ? "·" : ""}</td>`; return; }
      if (!c[0]) { h += `<td data-k="${ri * 100 + k}" class="${c[2] ? "e" : "nh"}">${c[2] ? "·" : ""}</td>`; return; }
      const bg = plus ? ` s${step(c[0])}` : "";
      const st = plus ? "" : ` style="background:color-mix(in srgb,var(--ink) ${(4 + 12 * (c[0] / vmax)).toFixed(1)}%,transparent)"`;
      h += `<td data-k="${ri * 100 + k}" class="v${bg}"${st}>${c[1] ? '<span class="up" aria-hidden="true">↑</span>' : ""}${plus ? cellK(c[0]) : manK(c[0])}</td>`;
    });
    h += plus ? `<td class="dbt"><span class="dbar"><span class="tr">${r.rest ? "" : `<i style="width:${Math.max(2, (r.tot / totMax) * 100)}%"></i>`}</span><b class="num">${manK(r.tot)}</b></span></td>` : `<td class="tot">${manK(r.tot)}</td>`;
    h += "</tr>";
  });
  if (!plus) {
    const tots = months.map((_, k) => all.reduce((a, r) => a + amtAt(r, k, nP), 0));
    h += `<tr class="sum"><th class="rn" scope="row">월 합계</th>${tots.map((v) => `<td>${v ? manK(v) : ""}</td>`).join("")}<td class="tot">${manK(tots.reduce((a, b) => a + b, 0))}</td></tr>`;
  }
  h += "</tbody></table>";
  const body = $("#hmBody");
  body.innerHTML = `<div class="hm-w">${h}</div>`;
  body.querySelectorAll(".sbtn").forEach((b) => (b.onclick = () => { S.sort = b.dataset.sort; syncUrl(); drawHist(); }));
  // 범례(§3-5): 견본 + 명사
  const stepLg = `<span>지급 금액<span class="steps">${[1, 2, 3, 4].map((i) => `<i class="s${i}"></i>`).join("")}</span><span class="num">${B.map(manK).join(" · ")}</span></span>`;
  $("#hmLg").innerHTML = plus
    ? `${stepLg}<span><i class="sw hatch ex-a"></i>공시 예상</span><span><i class="sw hatch ex-e"></i>추정 예상</span><span><span class="upg">↑</span>분배금 인상</span><span>· 지급 없음</span><span>빈 칸 보유 안 함</span><span class="r">${allBtn(M)}</span>`
    : `<span><i class="sw" style="background:linear-gradient(90deg,color-mix(in srgb,var(--ink) 4%,transparent),color-mix(in srgb,var(--ink) 16%,transparent))"></i>지급 금액</span><span><span class="upg">↑</span>분배금 인상</span><span>· 지급 없음</span><span class="r">${allBtn(M)}</span>`;
  $("#hmLg").setAttribute("aria-hidden", "false");
  wireAll();
  const tbl = $("#hm"), MM = { ...M, months, nP };
  const td = (k) => tbl.querySelector(`td[data-k="${k}"]`);
  const nR = shown.length;
  markHost(tbl, {
    keyAt: (x, y) => { const e = document.elementFromPoint(x, y)?.closest?.("td[data-k]"); return e && tbl.contains(e) ? e.dataset.k : null; },
    rectOf: (k) => td(k).getBoundingClientRect(),
    tip: (k) => cellTip(shown[Math.floor(k / 100)], k % 100, MM),
    say: (k) => cellSay(shown[Math.floor(k / 100)], k % 100, MM),
    mark: (k) => { tbl.querySelectorAll(".hv-me").forEach((e) => e.classList.remove("hv-me")); td(k)?.classList.add("hv-me"); },
    unmark: () => tbl.querySelectorAll(".hv-me").forEach((e) => e.classList.remove("hv-me")),
    link: (k) => { const ri = Math.floor(k / 100), c = k % 100; tbl.querySelectorAll(`tr[data-row="${ri}"] th, thead th[data-col="${c}"]`).forEach((e) => e.classList.add("xh")); },
    grid: () => [nR, nC], keyOf: (r, c) => String(r * 100 + c), rcOf: (k) => [Math.floor(k / 100), k % 100],
    click: (k) => { const r = shown[Math.floor(k / 100)]; if (!r.rest) toast(r.n); },
  });
  // 열 머리 → 월 합계 툴팁 + 추이 막대 링(월 합계 줄을 지운 안 A 에서 그 값이 남는 자리, G1)
  const thead = tbl.querySelector("thead");
  markHost(thead, {
    mode: "above",
    keyAt: (x, y) => { const e = document.elementFromPoint(x, y)?.closest?.("th[data-col]"); return e && thead.contains(e) ? e.dataset.col : null; },
    rectOf: (k) => thead.querySelector(`th[data-col="${k}"]`).getBoundingClientRect(),
    tip: (k) => monthHeadTip(+k, MM), say: (k) => mlab(months[+k]),
    mark: (k) => thead.querySelector(`th[data-col="${k}"]`).classList.add("xh"), unmark: () => thead.querySelectorAll(".xh").forEach((e) => e.classList.remove("xh")),
    link: (k) => linkTrend(months[+k]), grid: () => [0, 0], keyOf: () => null, rcOf: () => [0, 0],
  });
  linkCol = (ym) => { const k = months.indexOf(ym); if (k < 0) return false; tbl.querySelectorAll("td[data-k]").forEach((e) => { if (+e.dataset.k % 100 === k) e.classList.add("mo-link"); }); tbl.querySelector(`thead th[data-col="${k}"]`)?.classList.add("mo-link"); return true; };
}

/* ════════ 안 B : 종목 행 + 월 스트립 + 합계 데이터 막대 ════════ */
function drawStrip(M) {
  const { months, nP } = M, nC = months.length;
  const shown = topRest(M.rows);
  const card = $("#hmCard"), W = card.clientWidth - 32;
  const C = { nm: 168, fq: 40, tot: 150, yc: 52, nx: 140, gap: 10 };
  const sw0 = W - C.nm - C.fq - C.tot - C.yc - C.nx - C.gap * 5;
  const sw = sw0 / nC, x0 = C.nm + C.fq + C.gap * 2; // 스트립 왼쪽(행 기준)
  const RH = 24, BASE = 21, BMAX = 11, bw = Math.min(8, Math.max(5, sw * 0.24));
  const totMax = Math.max(...M.rows.map((r) => r.tot), 1);
  const dim = (ym) => new Date(+ym.slice(0, 4), +ym.slice(5, 7), 0).getDate();
  const bx = (k, iso) => { // 날짜 있음(A): 달 칸 안 날짜 위치 · 없음(B): 칸 가운데
    if (S.dates === "a" && iso) { const d = +iso.slice(8, 10), n = dim(months[k]); return k * sw + 3 + ((d - 1) / (n - 1)) * (sw - 6 - bw); }
    return k * sw + (sw - bw) / 2;
  };
  const sortBtn = (key, label, right) => `<button type="button" class="sbtn${right ? " rt" : ""}" data-sort="${key}"${S.sort === key ? ' aria-sort="descending"' : ""}>${label}</button>`;
  const every = sw < 30 ? 2 : 1;
  let h = `<div class="st" style="--st-cols:${C.nm}px ${C.fq}px ${sw0}px ${C.tot}px ${C.yc}px ${C.nx}px">`;
  h += `<div class="st-h" aria-hidden="true"><span>${sortBtn("name", "종목")}</span><span>주기</span><span class="st-mo" id="stMo">${months.map((m, k) => (k % every === 0 || k === nP) ? `<span data-col="${k}" style="left:${k * sw + sw / 2}px">${mhead(m, k)}</span>` : "").join("")}</span><span class="rt">${sortBtn("tot", M.k0 ? "올해 합계" : "12개월 합계")}</span><span class="rt">배당률</span><span class="rt">${sortBtn("next", "다음 지급")}</span></div>`;
  h += `<div class="st-body" id="stBody" tabindex="0" role="group" aria-label="종목별 월 지급 스트립. 화살표로 칸마다 읽는다.">`;
  shown.forEach((r, ri) => {
    const amts = months.map((_, k) => (r.rest ? r.members.reduce((a, m) => a + amtAt(m, k, nP), 0) : amtAt(r, k, nP)));
    const rmax = Math.max(...amts, 1);
    let svg = `<svg width="${sw0}" height="${RH}" aria-hidden="true">`;
    // 보유 기간 트랙(보유 중인 달만 선) — 끊긴 곳 = 보유 안 함
    let seg = null; const segs = [];
    months.forEach((_, k) => { const held = r.rest ? true : k < nP ? !!r.cells[k][2] : r.held; if (held) { if (!seg) seg = [k, k]; else seg[1] = k; } else if (seg) { segs.push(seg); seg = null; } });
    if (seg) segs.push(seg);
    segs.forEach(([a, b]) => (svg += `<line class="trk" x1="${a * sw + 2}" x2="${(b + 1) * sw - 2}" y1="${BASE + 0.5}" y2="${BASE + 0.5}"/>`));
    months.forEach((_, k) => {
      const a = amts[k]; if (!a) return;
      const hgt = Math.max(2, (a / rmax) * BMAX);
      const c = r.rest ? null : cellAt(r, k, nP);
      const iso = c ? (k < nP ? c[6] : c[3]) : null;
      const x = bx(k, r.rest ? null : iso);
      if (k >= nP) svg += `<rect class="fut ${r.rest ? "fut-e" : `fut-${c[1]}`}" x="${x + 0.5}" y="${BASE - hgt + 0.5}" width="${bw - 1}" height="${Math.max(1, hgt - 1)}"/>`;
      else svg += `<rect class="bar" x="${x}" y="${BASE - hgt}" width="${bw}" height="${hgt}"/>`;
      if (c && k < nP && c[1]) svg += `<text class="upt" x="${x + bw / 2}" y="${BASE - hgt - 2}" text-anchor="middle">↑</text>`;
    });
    svg += "</svg>";
    const nx = r.rest ? "" : r.nx ? `${S.dates === "a" ? md(r.nx[3]) : `${+M.fm[r.ni].slice(5, 7)}월`} · ${manK(r.nx[0])}${r.nx[1] === "e" ? ' <span class="tag">추정</span>' : ""}` : "—";
    h += `<div class="st-r${r.rest ? " rest" : ""}" data-row="${ri}"><span class="nm"><span>${esc(r.rest ? r.n : short(r.n))}</span>${r.rest ? "" : curTag(r)}</span><span class="fq">${r.rest ? "" : freq(r.ppy)}</span><span class="sv">${svg}</span>`
      + `<span class="dbar"><span class="tr">${r.rest ? "" : `<i style="width:${Math.max(2, (r.tot / totMax) * 100)}%"></i>`}</span><b class="num">${manK(r.tot)}</b></span>`
      + `<span class="rt">${r.rest || r.yc == null ? "—" : `${r.yc.toFixed(2)}%`}</span><span class="rt nx">${nx}</span></div>`;
  });
  h += "</div></div>";
  // 스크린리더 대체 표(G3) — 같은 값, 원 단위
  h += `<div class="sr"><table><caption>종목별 월별 배당금(원), ${taxL()}, 마지막 3개월은 예상</caption><thead><tr><th>종목</th>${months.map((m) => `<th>${mlab(m)}</th>`).join("")}<th>합계</th></tr></thead><tbody>${shown.map((r) => `<tr><th>${esc(r.n)}</th>${months.map((_, k) => { const a = r.rest ? r.members.reduce((s, m) => s + amtAt(m, k, nP), 0) : amtAt(r, k, nP); return `<td>${a ? won(a) + (k >= nP ? " 예상" : "") : "없음"}</td>`; }).join("")}<td>${won(r.tot)}</td></tr>`).join("")}</tbody></table></div>`;
  const body = $("#hmBody"); body.innerHTML = h;
  body.querySelectorAll(".sbtn").forEach((b) => (b.onclick = () => { S.sort = b.dataset.sort; syncUrl(); drawHist(); }));
  const sb = $("#stBody"), st = body.querySelector(".st");
  // 경계 · 오늘 표시
  const ov = (cls, left, lbl) => { const d = document.createElement("div"); d.className = `st-ov ${cls}`; d.style.left = `${x0 + left}px`; d.setAttribute("aria-hidden", "true"); st.appendChild(d); d.style.top = "20px"; if (lbl) { const s = document.createElement("span"); s.className = "st-lbl"; s.textContent = lbl; s.style.left = `${x0 + left}px`; st.appendChild(s); } };
  if (S.dates === "a") { const k = nP - 1, d = +DATA.asOf.slice(8, 10), n = dim(months[k]); ov("today", k * sw + 3 + ((d - 1) / (n - 1)) * (sw - 6 - bw) + bw / 2); }
  else ov("bnd", nP * sw);
  // 범례
  $("#hmLg").innerHTML = `<span><i class="sw" style="background:var(--series-primary);width:7px"></i>받음</span><span><svg width="16" height="10" aria-hidden="true"><line x1="0" x2="16" y1="9.5" y2="9.5" class="trk" style="stroke:var(--hair-strong)"/></svg>보유 기간</span><span><i class="sw hatch ex-a" style="width:7px"></i>공시 예상</span><span><i class="sw hatch ex-e" style="width:7px"></i>추정 예상</span><span><span class="upg">↑</span>분배금 인상</span>`
    + (S.dates === "a" ? `<span><i class="sw" style="width:0;height:12px;border-left:1px dashed var(--muted);border-radius:0"></i>오늘 ${md(DATA.asOf)}</span>` : `<span><i class="sw" style="width:0;height:12px;border-left:1px dashed var(--hair-strong);border-radius:0"></i>받음 · 예상 경계</span>`)
    + `<span>막대 높이는 행마다 최대 지급 기준</span><span class="r">${allBtn(M)}</span>`;
  $("#hmLg").setAttribute("aria-hidden", "false");
  wireAll();
  const svgX = () => sb.querySelector(".st-r .sv svg")?.getBoundingClientRect().left ?? 0;
  let hv = null;
  const slotRect = (k) => { const ri = Math.floor(k / 100), c = k % 100, row = sb.querySelector(`.st-r[data-row="${ri}"]`), rr = row.getBoundingClientRect(), L = svgX(); return { left: L + c * sw, right: L + (c + 1) * sw, top: rr.top, bottom: rr.bottom, width: sw, height: rr.height }; };
  const MM = M;
  markHost(sb, {
    keyAt: (x, y) => { const row = document.elementFromPoint(x, y)?.closest?.(".st-r"); if (!row || !sb.contains(row)) return null; const c = Math.floor((x - svgX()) / sw); return c >= 0 && c < nC ? String(+row.dataset.row * 100 + c) : null; },
    rectOf: (k) => slotRect(+k),
    tip: (k) => cellTip(shown[Math.floor(k / 100)], k % 100, MM),
    say: (k) => cellSay(shown[Math.floor(k / 100)], k % 100, MM),
    mark: (k) => { hv?.remove(); sb.querySelectorAll(".hv-row").forEach((e) => e.classList.remove("hv-row")); const ri = Math.floor(k / 100), row = sb.querySelector(`.st-r[data-row="${ri}"]`); row.classList.add("hv-row"); const r = slotRect(+k), br = sb.getBoundingClientRect(); hv = document.createElement("div"); hv.className = "st-ov"; hv.style.cssText = `left:${r.left - br.left}px;top:${r.top - br.top + sb.scrollTop}px;width:${sw}px;height:${RH}px;outline:2px solid var(--ink);outline-offset:-2px;border-radius:3px;bottom:auto`; sb.appendChild(hv); },
    unmark: () => { hv?.remove(); hv = null; sb.querySelectorAll(".hv-row").forEach((e) => e.classList.remove("hv-row")); },
    grid: () => [shown.length, nC], keyOf: (r, c) => String(r * 100 + c), rcOf: (k) => [Math.floor(k / 100), k % 100],
    click: (k) => { const r = shown[Math.floor(k / 100)]; if (!r.rest) toast(r.n); },
  });
  const mo = $("#stMo");
  markHost(mo, {
    mode: "above",
    keyAt: (x) => { const c = Math.floor((x - mo.getBoundingClientRect().left) / sw); return c >= 0 && c < nC ? String(c) : null; },
    rectOf: (k) => { const r = mo.getBoundingClientRect(); return { left: r.left + k * sw, right: r.left + (+k + 1) * sw, top: r.top, bottom: r.bottom, width: sw, height: r.height }; },
    tip: (k) => monthHeadTip(+k, MM), say: (k) => mlab(months[+k]),
    mark: (k) => mo.querySelector(`[data-col="${k}"]`)?.classList.add("mo-link"), unmark: () => mo.querySelectorAll(".mo-link").forEach((e) => e.classList.remove("mo-link")),
    link: (k) => linkTrend(months[+k]), grid: () => [0, 0], keyOf: () => null, rcOf: () => [0, 0],
  });
  linkCol = (ym) => {
    const k = months.indexOf(ym); if (k < 0) return false;
    const d = document.createElement("div"); d.className = "st-ov mo-link"; d.style.cssText = `left:${x0 + k * sw}px;width:${sw}px;top:0;z-index:-1`; st.style.zIndex = 0; st.insertBefore(d, st.firstChild);
    mo.querySelector(`[data-col="${k}"]`)?.classList.add("mo-link");
    return true;
  };
}

/* ════════ 안 C : 월별 그룹 표(건 단위, 접기) ════════ */
const OPEN = new Set();
const NUMCOL = new Set(["주당", "세전", "세후"]);
function drawLedger(M) {
  const other = view(S.tax === "pre" ? "post" : "pre");
  const oRow = new Map(other.rows.map((r) => [r.c, r]));
  const { months, nP } = M;
  if (!OPEN.size) { OPEN.add(months[nP]); OPEN.add(months[nP - 1]); }
  const da = S.dates === "a";
  const items = (k) => M.rows.map((r) => {
    const c = cellAt(r, k, nP); if (!c || !c[0]) return null;
    const o = oRow.get(r.c), oc = o ? cellAt(o, k, nP) : null, ov = oc ? oc[0] || 0 : c[0];
    const pre = S.tax === "pre" ? c[0] : ov, post = S.tax === "pre" ? ov : c[0];
    return { r, c, pre, post, pay: k < nP ? c[6] : c[3], ex: k < nP ? c[5] : c[2], fut: k >= nP };
  }).filter(Boolean).sort((a, b) => (da ? a.pay.localeCompare(b.pay) : 0) || b.pre - a.pre);
  const cols = da ? [["지급일", 58], ["락일", 58], ["종목", 0], ["계좌", 120], ["주당", 76], ["세전", 84], ["세후", 84], ["상태", 92]] : [["종목", 0], ["계좌", 140], ["주당", 84], ["세전", 92], ["세후", 92], ["상태", 100]];
  const nCol = cols.length;
  const chev = '<svg class="cv" viewBox="0 0 10 10" aria-hidden="true"><path d="M3 1.5 6.5 5 3 8.5" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';
  let h = `<div class="lgd" id="lgd"><table class="lt"><caption class="sr">월별 배당 지급 건(원), 세전과 세후</caption><colgroup>${cols.map(([, w]) => `<col${w ? ` style="width:${w}px"` : ""}>`).join("")}</colgroup><thead><tr>${cols.map(([n]) => `<th scope="col" class="${NUMCOL.has(n) ? "n" : ""}">${n}</th>`).join("")}</tr></thead><tbody>`;
  const group = (k) => {
    const ym = months[k], list = items(k), on = OPEN.has(ym);
    const v = list.reduce((a, x) => a + (S.tax === "pre" ? x.pre : x.post), 0);
    const sm = list.length ? `${list.length}건 · 최대 ${short(list.slice().sort((a, b) => b.pre - a.pre)[0].r.n)}` : "지급 없음";
    let g = `<tr class="gh"><td colspan="${nCol}"><button type="button" class="grp" data-m="${ym}" aria-expanded="${on}"${list.length ? "" : " disabled"}>${chev}<span class="mo">${mlab(ym)}${k === nP - 1 ? " · 이번 달" : ""}</span><span class="sm">${esc(sm)}</span><span class="v">${v ? `${manK(v)} ${taxL()}` : ""}</span></button></td></tr>`;
    if (on) list.forEach((x) => {
      const st = x.fut ? `<span class="st-tag"><i class="sw hatch ex-${x.c[1]}"></i>${x.c[1] === "a" ? "공시" : "추정"}</span>` : x.c[1] ? '<span class="st-tag"><span class="upg">↑</span>받음 · 인상</span>' : "받음";
      const dps = x.fut ? "—" : dpsF(x.r, x.c[3]);
      const cells = da ? [md(x.pay), md(x.ex)] : [];
      g += `<tr class="row${x.fut ? " rowx" : ""}">${cells.map((t) => `<td class="num mu">${t}</td>`).join("")}<td>${esc(x.r.n)} ${curTag(x.r)}</td><td class="mu">${esc(x.r.sc.map((s) => SCN[s]).join(" · ") || "—")}</td><td class="n">${dps}</td><td class="n">${won(x.pre)}</td><td class="n">${won(x.post)}</td><td>${st}</td></tr>`;
    });
    return g;
  };
  h += `<tr class="sec"><td colspan="${nCol}">예정 · 앞으로 ${M.fm.length}개월</td></tr>`;
  for (let k = nP; k < months.length; k++) h += group(k);
  h += `<tr class="sec"><td colspan="${nCol}">받음 · ${mspan(M.pm[0], M.pm.at(-1))}</td></tr>`;
  for (let k = nP - 1; k >= 0; k--) h += group(k);
  h += "</tbody></table></div>";
  const body = $("#hmBody"); body.innerHTML = h;
  body.querySelectorAll(".grp").forEach((b) => (b.onclick = () => { const m = b.dataset.m; if (OPEN.has(m)) OPEN.delete(m); else OPEN.add(m); drawHist(); $(`.grp[data-m="${m}"]`)?.focus(); }));
  $("#hmLg").innerHTML = `<span><i class="sw hatch ex-a"></i>공시</span><span><i class="sw hatch ex-e"></i>추정</span><span><span class="upg">↑</span>분배금 인상</span><span>세전 · 세후 함께</span>${da ? "<span>날짜 순</span>" : "<span>금액 순</span>"}<span class="r"><button type="button" class="lnk-t" id="lgAll">${OPEN.size >= months.length ? "모두 접기" : "모두 펼치기"}</button></span>`;
  $("#hmLg").setAttribute("aria-hidden", "false");
  $("#lgAll").onclick = () => { if (OPEN.size >= months.length) OPEN.clear(); else months.forEach((m) => OPEN.add(m)); drawHist(); };
  linkCol = (ym) => { const b = $(`.grp[data-m="${ym}"]`); if (!b) return false; b.classList.add("mo-link"); return true; };
}

/* ════════ 그리기 · 조작 ════════ */
function destroyHosts() { while (HOSTS.length) { const h = HOSTS.pop(); h.api.destroy(); } trApi = null; tipHide(); unring(); }
function drawHist() {
  for (let i = HOSTS.length - 1; i >= 0; i--) if (HOSTS[i].host.closest("#hmCard")) { HOSTS[i].api.destroy(); HOSTS.splice(i, 1); }
  tipHide(); unring();
  const M = view();
  $("#hmCard").classList.toggle("h300", S.opt !== "c" && !(S.all && M.rows.length > 8));
  $("#hmSub").textContent = S.opt === "now" ? `${mspan(M.pm[0], M.pm.at(-1))} · ${taxL()} · 매입가 대비 배당률은 툴팁`
    : S.opt === "c" ? `${mspan(M.pm[0], M.fm.at(-1))} · 건 단위 · ${S.dates === "a" ? "지급일 순" : "날짜 없음, 금액 순"}`
    : `${mspan(M.pm[0], M.pm.at(-1))} 받음 · ${mspan(M.fm[0], M.fm.at(-1))} 예상 · ${taxL()}`;
  pills($("#curP"), [["all", "전체"], ["KRW", "원화"], ["USD", "외화"]], S.cur, (k) => { S.cur = k; syncUrl(); drawHist(); });
  pills($("#mxP"), [["ttm", "12개월"], ["ytd", "올해"]], S.mx, (k) => { S.mx = k; syncUrl(); drawHist(); });
  $("#curP").hidden = S.opt === "now";
  if (S.state === "loading") { $("#hmBody").innerHTML = `<div style="margin-top:8px;display:grid;gap:6px">${Array.from({ length: 8 }, () => '<div class="skel" style="height:20px"></div>').join("")}</div>`; $("#hmLg").innerHTML = ""; return; }
  if (S.state === "error") { $("#hmBody").innerHTML = '<div class="err"><span class="x" aria-hidden="true">✖&#xFE0E;</span>지급 내역 불러오기 실패 · 요청 ID 9a03c7<button type="button">다시 시도</button></div>'; $("#hmLg").innerHTML = ""; return; }
  if (S.state === "empty" || !M.rows.length) { $("#hmBody").innerHTML = `<div class="empty"><b>${S.cur === "USD" ? "외화 배당 없음" : "받은 배당 없음"}</b><span>${S.cur === "USD" ? "이 묶음에는 외화 배당 종목이 없다." : "증권사 배당 내역 적재가 켜지면 다음 날부터 나타난다."}</span></div>`; $("#hmLg").innerHTML = ""; return; }
  if (S.opt === "now") drawMatrix(M, false);
  else if (S.opt === "a") drawMatrix(M, true);
  else if (S.opt === "b") drawStrip(M);
  else drawLedger(M);
  drawNote();
}
const NOTES = {
  now: `<h2>안 0 · 현행(11 시안 A)</h2><p>상위 7 + 그 외 + 월 합계, 12개월 받음만. 칸 바탕은 최대 대비 선형 농도(잉크 4–16%). 앞으로의 지급 · 통화 · 세후 · 주기는 이 카드에 없다. 월 합계 줄은 배당 추이의 막대와 같은 값이다.</p>`,
  a: `<h2>안 A · 히트맵 정비</h2><p>현행 표 모양을 지키고 고친다. ① 농도를 선형 → 4분위 4단계(경계 숫자를 범례에) ② 오른쪽에 예상 3개월 빗금 칸(공시 실선 · 추정 점선) ③ 월 합계 줄을 빼고 합계 열을 데이터 막대로 ④ 통화 태그 · 통화 거르기 · 머리 정렬. 월 합계는 열 머리에 머물면 툴팁으로 남고, 추이 막대가 함께 강조된다.</p>`,
  b: `<h2>안 B · 종목 스트립(권장)</h2><p>행 하나가 종목 하나. 가운데 스트립은 달마다 작은 막대(행마다 최대 지급 기준 높이), 선은 보유 기간, 빗금은 예상. 꾸준함 · 지급 주기 · 인상 · 매도가 모양으로 읽히고, 종목 간 크기는 오른쪽 공통 축 데이터 막대가 맡는다. 다음 지급 · 배당률 · 통화가 한 줄에 있다. 락일·지급일이 오면 막대가 달 칸 안의 날짜 자리로 옮겨 가고 오늘 선이 생긴다.</p>`,
  c: `<h2>안 C · 월별 표(건 단위)</h2><p>이력 조회 · 감사용 표. 예정 3개월이 위, 받은 달이 아래로 최근 순. 달마다 접고 펴며, 건마다 계좌 · 주당 · 세전 · 세후 · 상태를 원 단위로 쓴다. 락일·지급일이 오면 날짜 열 두 개가 생기고 날짜 순으로 바뀐다. 표 자체가 정밀값이라 툴팁이 없다.</p>`,
};
function drawNote() { $("#optNote").innerHTML = NOTES[S.opt]; $("#roleHint").textContent = S.opt === "c" ? "추이 막대에 머물면 그 달 묶음 머리가 강조된다." : "추이 막대에 머물면 지급 내역의 같은 달 열이 강조되고, 내역 달 머리에 머물면 추이 막대가 강조된다."; }
function pills(el, items, val, on) {
  el.innerHTML = items.map(([k, l]) => `<button type="button" data-k="${k}" aria-pressed="${k === val}">${l}</button>`).join("");
  el.querySelectorAll("button").forEach((b) => (b.onclick = () => on(b.dataset.k)));
}
function drawCmp() {
  pills($("#optP"), [["now", "0 현행"], ["a", "A 히트맵 정비"], ["b", "B 종목 스트립"], ["c", "C 월별 표"]], S.opt, (k) => { S.opt = k; syncUrl(); drawAll(); });
  pills($("#dtP"), [["a", "A 있음"], ["b", "B 없음"]], S.dates, (k) => { S.dates = k; syncUrl(); drawAll(); });
  pills($("#scP"), DATA.scopes.map((s) => [s, s === "all" ? "전체" : SCN[s]]), S.scope, (k) => { S.scope = k; OPEN.clear(); syncUrl(); drawAll(); });
  pills($("#taxP"), [["pre", "세전"], ["post", "세후"]], S.tax, (k) => { S.tax = k; syncUrl(); drawAll(); });
  pills($("#thP"), [["light", "라이트"], ["dark", "다크"]], S.theme, (k) => { S.theme = k; syncUrl(); applyTheme(); drawAll(); });
  pills($("#sgP"), [["kr", "kr"], ["global", "global"]], S.sign, (k) => { S.sign = k; syncUrl(); applyTheme(); drawAll(); });
}
function applyTheme() { document.documentElement.dataset.theme = S.theme; document.documentElement.dataset.sign = S.sign; }
function drawAll() { destroyHosts(); drawCmp(); drawTrend(); drawHist(); }
applyTheme();
drawAll();
let rT = 0;
addEventListener("resize", () => { clearTimeout(rT); rT = setTimeout(drawAll, 120); });

/* ── ?tip=hm:<키> | tr:<달> — 캡처용(키보드 경로와 같은 show) ── */
const tipQ = Q.get("tip");
if (tipQ) setTimeout(() => {
  const [h, k] = tipQ.split(":");
  const H = h === "tr" ? HOSTS.find((x) => x.host.id === "trPlot") : HOSTS.find((x) => x.host.id === "hm" || x.host.id === "stBody");
  if (H) { H.host.focus(); H.api.show(k, "key"); H.o.link?.(k); }
}, 300);

/* ── ?qa: 고정 높이 · 칸 넘침 · 달 라벨 겹침 · ▲▼ 0 · 손익색 0 ── */
if (Q.has("qa")) setTimeout(function runQA() {
  const out = [], R = (e) => e.getBoundingClientRect();
  let bad = 0;
  const hc = $("#hmCard"), hh = Math.round(R(hc).height);
  out.push(`opt=${S.opt} dates=${S.dates} scope=${S.scope} tax=${S.tax} mx=${S.mx} cur=${S.cur} all=${S.all} ${innerWidth}x${innerHeight} theme=${S.theme}`);
  [["trCard", 190], ["roleCard", 190], ...(S.opt === "c" || (S.all && view().rows.length > 8) ? [] : [["hmCard", 300]])].forEach(([id, h]) => { const v = Math.round(R($("#" + id)).height); if (v !== h) { bad++; out.push(`FAIL 높이 ${id} ${v} ≠ ${h}`); } });
  document.querySelectorAll("#hm td, #hm th").forEach((c) => { if (c.scrollWidth > c.clientWidth + 1 && !c.querySelector(".dbar")) { bad++; out.push(`FAIL 칸 넘침 '${c.textContent}' ${c.scrollWidth}>${c.clientWidth}`); } });
  const mo = [...document.querySelectorAll("#stMo span")].map(R);
  for (let i = 1; i < mo.length; i++) if (mo[i].left < mo[i - 1].right + 2) { bad++; out.push(`FAIL 달 라벨 겹침 ${i}`); }
  document.querySelectorAll(".st-r .nx").forEach((e) => { if (e.scrollWidth > e.clientWidth + 1) { bad++; out.push(`FAIL 다음 지급 넘침 '${e.textContent}'`); } });
  const lg = $("#hmLg"); if (lg.scrollWidth > lg.clientWidth + 1) { bad++; out.push(`FAIL 범례 넘침 ${lg.scrollWidth}>${lg.clientWidth}`); }
  const txt = $("#stage").innerText; if (/[▲▼]/.test(txt)) { bad++; out.push("FAIL ▲▼ 사용"); }
  const css = [...document.querySelectorAll("#hmCard *")].some((e) => /var\(--(rise|fall)\)/.test(e.getAttribute("style") || ""));
  if (css) { bad++; out.push("FAIL 손익색 사용"); }
  out.push(`rows=${document.querySelectorAll("#hm tbody tr, .st-r, .lt tr.row").length} cellW=${Math.round(R(document.querySelector("#hm td[data-k]") || document.body).width)}`);
  out.push(`RESULT fail=${bad}`);
  const pre = document.createElement("pre"); pre.className = "qa-out"; pre.textContent = out.join("\n"); $("#stage").appendChild(pre);
}, 400);
