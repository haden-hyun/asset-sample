/* 배당 추이 재기획 시안 — 안 0(현행 11 시안) · A · B · C · D · E. README.md §4 · §5 와 같은 순서.
   데이터 = /dividends 픽스처 monthly 24개(받음 11 + 이번 달 1 + 예상 12). ?ext 는 그 앞 12개월을 합성한다(API 확장 가정, README §7 #2).
   hover = src/cl/tip.js(HVS.intent): 막대 · 칸 = "mark"(머무름 200ms · 이웃 즉시 · 키보드 즉시), 선 = "scrub"(80ms · 클릭 고정 · 고정 칩). */
const Q = new URLSearchParams(location.search);
const $ = (s, r = document) => r.querySelector(s);
const nf = new Intl.NumberFormat("ko-KR");
const MINUS = "−";
const OPTS = [
  ["0", "0 현행", "11 시안 그대로: 묶음별 쌓기 + 예상 빗금, 24개월"],
  ["a", "A 막대 정돈", "24개월 막대: 받음 단색 · 예상 외곽선 · 1년 전 같은 달 눈금 · 요약 줄"],
  ["b", "B 누적 비교", "11월부터 쌓은 금액: 지난 12개월 받음 vs 다음 12개월 예상, 차이 띠"],
  ["c", "C 12개월 합 + 막대", "위 12개월 합 선(배당 성장) · 아래 월 막대(계절성), 2단"],
  ["d", "D 연도 × 월", "행은 연도, 열은 1–12월, 칸 농도는 금액, 끝 열은 연 합계"],
  ["e", "E 묶음 쌓기 개선", "A 에 받음 막대만 묶음별 쌓기, 범례에 묶음 합"],
];
const SCOPES = [["all", "전체"], ["ISA", "ISA"], ["BROKERAGE", "위탁"], ["PENSION_SAVINGS", "연금저축"]];
const STACK = [["ISA", "ISA", "a-isa"], ["BROKERAGE", "위탁", "a-invest"], ["PENSION_SAVINGS", "연금저축", "a-pension"], ["RETIREMENT", "퇴직연금", "a-retire"]];
const S = {
  opt: OPTS.some(([k]) => k === Q.get("opt")) ? Q.get("opt") : "a",
  all: Q.has("all"),
  theme: Q.get("theme") === "dark" ? "dark" : "light",
  sign: Q.get("sign") === "global" ? "global" : "kr",
  scope: SCOPES.some(([k]) => k === Q.get("scope")) ? Q.get("scope") : "all",
  tax: Q.get("tax") === "post" ? "post" : "pre",
  ext: Q.has("ext"),
};

/* ── 표기(03 §5-4) ── */
const manK = (v) => { const a = Math.abs(v); if (a >= 1e8) return (Math.round(a / 1e7) / 10).toString().replace(/\.0$/, "") + "억"; if (a >= 1e4) return nf.format(Math.round(a / 1e3) / 10) + "만"; return nf.format(Math.round(a)) + "원"; };
const man1u = (v) => (Math.abs(v) >= 1e4 ? (Math.abs(v) / 1e4).toFixed(1) + "만원" : nf.format(Math.round(Math.abs(v))) + "원");
const wonU = (v) => nf.format(Math.round(v)) + "원";
const sgn = (v, s) => (v > 0 ? "+" : v < 0 ? MINUS : "") + s;
const pctS = (a, b) => (b ? sgn(a - b, Math.abs(((a - b) / b) * 100).toFixed(1) + "%") : "—");
const mlab = (m) => `${m.slice(2, 4)}년 ${+m.slice(5, 7)}월`;
const mspan = (a, b) => `${a.slice(2, 4)}.${a.slice(5, 7)}–${b.slice(2, 4)}.${b.slice(5, 7)}`;
const taxL = () => (S.tax === "post" ? "세후" : "세전");
const addM = (m, n) => { const d = new Date(+m.slice(0, 4), +m.slice(5, 7) - 1 + n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; };

/* ── 데이터 ── */
function base() { return DATA[`${S.scope}.${S.tax}`]; }
/** 합성 12개월(24.11–25.10) = 1년 뒤 같은 달 받음 × 0.80 × 달마다 ±8%(결정적). 0 은 0. ?ext 에서만 쓴다 */
function synth(ms) {
  return ms.slice(0, 12).map((x, i) => {
    const f = 0.8 * (1 + 0.08 * Math.sin(i * 1.7 + 0.4));
    const by = Object.fromEntries(Object.entries(x.by).map(([k, v]) => [k, Math.round(v * f)]));
    return { m: addM(x.m, -12), k: "received", t: Object.values(by).reduce((a, v) => a + v, 0), by, pend: 0, syn: 1 };
  });
}
/** { win: 24개월 창(25.11–27.10), all: 합성 포함 전체, byM: 달 → 레코드 } */
function series() {
  const ms = base().monthly.map((x) => ({ ...x }));
  const all = S.ext ? [...synth(ms), ...ms] : ms;
  return { win: ms, all, byM: Object.fromEntries(all.map((x) => [x.m, x])) };
}
const val = (x) => (x ? x.t + (x.pend || 0) : 0);
const isProj = (x) => x.k === "projected";
/** 요약 줄 값(모든 안 공통): 올해 받음 · 올해 예상 · 다음 12개월 예상 */
function summary(sr) {
  const yr = base().asOf.slice(0, 4), ms = sr.win;
  const recvY = ms.filter((x) => x.m.startsWith(yr) && !isProj(x)), projY = ms.filter((x) => x.m.startsWith(yr) && isProj(x));
  const rY = recvY.reduce((a, x) => a + x.t, 0), pY = projY.reduce((a, x) => a + x.t + x.pend, 0) + recvY.reduce((a, x) => a + x.pend, 0);
  const last = recvY.at(-1)?.m, firstP = projY[0]?.m, lastP = projY.at(-1)?.m;
  const ttm = ms.filter((x) => !isProj(x)).reduce((a, x) => a + x.t, 0), ntm = ms.filter(isProj).reduce((a, x) => a + x.t, 0);
  const prevY = String(+yr - 1), prevRecs = sr.all.filter((x) => x.m.startsWith(prevY));
  const prev = prevRecs.length === 12 ? prevRecs.reduce((a, x) => a + x.t, 0) : null;
  return { yr, rY, pY, last, firstP, lastP, ttm, ntm, prev, prevN: prevRecs.length };
}

/* ── 툴바 ── */
const html = document.documentElement;
function pills(el, items, cur, on) {
  el.innerHTML = items.map(([k, l]) => `<button type="button" data-k="${k}" aria-pressed="${k === cur}">${l}</button>`).join("");
  el.onclick = (e) => { const b = e.target.closest("button"); if (!b) return; on(b.dataset.k); pills(el, items, b.dataset.k, on); syncUrl(); };
}
function syncUrl() {
  const u = new URLSearchParams();
  if (S.opt !== "a") u.set("opt", S.opt); if (S.all) u.set("all", ""); if (S.theme === "dark") u.set("theme", "dark"); if (S.sign === "global") u.set("sign", "global");
  if (S.scope !== "all") u.set("scope", S.scope); if (S.tax === "post") u.set("tax", "post"); if (S.ext) u.set("ext", ""); if (Q.has("qa")) u.set("qa", ""); if (Q.get("w")) u.set("w", Q.get("w"));
  history.replaceState(null, "", "?" + u.toString().replace(/=(&|$)/g, "$1"));
}
function applyEnv() { html.dataset.theme = S.theme; html.dataset.sign = S.sign; $("#synTag").hidden = !S.ext; }
pills($("#pOpt"), OPTS.map(([k, l]) => [k, l]), S.opt, (k) => { S.opt = k; render(); });
pills($("#pAll"), [["one", "한 안"], ["all", "전부"]], S.all ? "all" : "one", (k) => { S.all = k === "all"; render(); });
pills($("#pTheme"), [["light", "라이트"], ["dark", "다크"]], S.theme, (k) => { S.theme = k; applyEnv(); render(); });
pills($("#pSign"), [["kr", "kr"], ["global", "global"]], S.sign, (k) => { S.sign = k; applyEnv(); });
pills($("#pScope"), SCOPES, S.scope, (k) => { S.scope = k; render(); });
pills($("#pTax"), [["pre", "세전"], ["post", "세후"]], S.tax, (k) => { S.tax = k; render(); });
pills($("#pExt"), [["api", "현재 API"], ["ext", "받음 24개월 가정"]], S.ext ? "ext" : "api", (k) => { S.ext = k === "ext"; applyEnv(); render(); });

/* ── 툴팁 한 벌(4단, 03 §4-2) — 위치는 tip.js place() ── */
const tipEl = document.createElement("div");
tipEl.className = "cl-tip cl-tip-f"; tipEl.setAttribute("role", "tooltip"); tipEl.id = "dtTip"; tipEl.hidden = true;
document.body.appendChild(tipEl);
const tH = (t, chip) => `<div class="t-h"><span>${t}</span>${chip ? `<span class="t-chip">${chip}</span>` : ""}</div>`;
const tV = (main, side) => `<div class="t-hero"><b>${main}</b>${side ? `<span>${side}</span>` : ""}</div>`;
const tR = (k, v, viz = "") => `<div class="t-row"><span>${k}</span>${viz || "<span></span>"}<span class="n">${v}</span></div>`;
const tN = (n) => `<div class="t-n">${n}</div>`;
const tM = (f) => `<span class="t-m"><i style="width:${Math.max(2, Math.min(100, f * 100)).toFixed(1)}%;background:var(--accent-fill)"></i></span>`;
function tipShow(h, rect, mode = "above") {
  tipEl.innerHTML = h; tipEl.hidden = false;
  const p = HVS.place({ width: tipEl.offsetWidth, height: tipEl.offsetHeight }, rect, mode);
  tipEl.style.left = p.left + "px"; tipEl.style.top = p.top + "px";
}
const tipOff = () => { tipEl.hidden = true; };

/** 달 하나의 툴팁(틀 C, 막대 위 고정): ① 달 + 세금 ② 금액 + 종류 ③ 1년 전 같은 달 · 묶음 · 종목(최대 3행) ④ 주석 */
function monthTip(sr, x) {
  const kind = isProj(x) ? "예상" : x.k === "current" ? "이번 달" : "받음", v = val(x);
  const pm = sr.byM[addM(x.m, -12)];
  let h = tH(mlab(x.m), taxL()) + tV(v ? man1u(v) : "0원", kind);
  h += pm ? `<div class="t-row"><span>1년 전</span><span></span><span class="n">${manK(val(pm))} → ${manK(v)} · ${pctS(v, val(pm))}</span></div>` : tR("1년 전", "기록 없음");
  if (S.scope === "all") h += tR("묶음", STACK.filter(([k]) => x.by[k]).map(([k, l]) => `${l} ${manK(x.by[k])}`).join(" · ") || "—");
  const tp = base().top[x.m];
  if (tp && !x.syn) h += tR("종목", tp.top.length ? `${tp.top.slice(0, 1).map(([n, a]) => `${n.length > 12 ? n.slice(0, 11) + "…" : n} ${manK(a)}`).join("")}${tp.n > 1 ? ` 외 ${tp.n - 1}` : ""}` : "—");
  return h + tN(x.syn ? "받음 24개월 가정의 합성 값이다." : isProj(x) ? "예상은 지금 보유 수량 × 작년 같은 달 주당 배당이다. 1년 전과의 차이는 보유 수량 변화다." : x.k === "current" ? `이번 달은 받은 몫${x.pend ? `과 남은 예정 ${manK(x.pend)}` : ""}을 함께 그린다.` : "받은 날 기준이다.");
}

/* ── 공통: 축 눈금 ── */
function niceTop(max, n = 3) {
  const raw = Math.max(1, max) / n, p = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * p).find((s) => s >= raw);
  return { step, top: Math.ceil(max / step) * step || step };
}
function yAxis(L, W, y, step, top) {
  let s = "";
  for (let v = 0; v <= top + 0.5; v += step) s += `<line class="${v ? "gl" : "g0"}" x1="${L}" x2="${W}" y1="${y(v)}" y2="${y(v)}"/><text class="ax" x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${v ? manK(v) : "0"}</text>`;
  return s;
}
const xLab = (m, every) => { const mo = +m.slice(5, 7); return mo === 1 ? `${m.slice(2, 4)}년 1월` : mo % every === 1 % every ? `${mo}월` : ""; };
/** 위쪽 둥근 막대(반경 2, 높이 < 4 면 사각) */
function barPath(x, y, w, h) {
  const r = Math.min(2, h / 2, w / 2), b = y + h;
  return `M${x},${b}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${b}Z`;
}

/* ══ 카드 뼈대 ══ */
function cardHTML(id, o) {
  return `<section class="card h300 c1-8" id="${id}" data-qa="배당 추이" aria-labelledby="${id}H">
    <div class="ch"><h2 id="${id}H">배당 추이</h2><span class="sub" id="${id}Sub"></span><span class="lgd" id="${id}Lg" aria-hidden="true"></span></div>
    ${o === "0" ? "" : `<div class="sum" id="${id}Sum"></div>`}
    <div class="plot${o === "0" ? " tall" : ""}" id="${id}P" tabindex="0" role="group"></div>
    <p class="sr" aria-live="polite" id="${id}Live"></p>
    <div class="sr"><table id="${id}T"></table></div>
  </section>`;
}
function sumHTML(sr, s) {
  const pr = s.prev != null ? `${String(s.yr - 1).slice(2)}년 ${manK(s.prev)} 대비 <em>${pctS(s.rY + s.pY, s.prev)}</em>` : `${+s.last.slice(5, 7) + 1}–12월 예상 ${manK(s.pY)} 포함`;
  return `<div class="f"><span class="k">올해 받음</span><span class="v"><b>${manK(s.rY)}</b><span>1–${+s.last.slice(5, 7)}월</span></span></div>`
    + `<div class="f"><span class="k">올해 예상</span><span class="v"><b>${manK(s.rY + s.pY)}</b><span>${pr}</span></span></div>`
    + `<div class="f"><span class="k">다음 12개월 예상</span><span class="v"><b>${manK(s.ntm)}</b><span>지난 12개월 ${manK(s.ttm)} 대비 <em>${pctS(s.ntm, s.ttm)}</em></span></span></div>`;
}
/** 스크린리더 표(G3): 달 · 금액 · 종류 · 1년 전 */
function srTable(id, sr) {
  $(`#${id}T`).innerHTML = `<caption>배당 추이 월별 금액(원), ${taxL()}</caption><thead><tr><th scope="col">달</th><th scope="col">금액</th><th scope="col">구분</th><th scope="col">1년 전 같은 달</th></tr></thead><tbody>`
    + sr.win.map((x) => { const pm = sr.byM[addM(x.m, -12)]; return `<tr><th scope="row">${mlab(x.m)}</th><td>${wonU(val(x))}</td><td>${isProj(x) ? "예상" : x.k === "current" ? "이번 달" : "받음"}</td><td>${pm ? wonU(val(pm)) : "기록 없음"}</td></tr>`; }).join("") + "</tbody>";
}

/* ══ 막대형(안 0 · A · E · C 아래 띠) ══ */
function drawBars(host, sr, o, box) {
  const W = host.clientWidth, H = box?.h ?? host.clientHeight, top0 = box?.y ?? 0;
  const ms = sr.win, n = ms.length;
  const stack = (o === "0" || o === "e") && S.scope === "all" ? STACK.filter(([k]) => ms.some((x) => x.by[k] > 0)) : null;
  const L = 44, T = top0 + (o === "c" ? 6 : 18), B = 20, ph = top0 + H - T - B;
  const ghost = o === "a" || o === "e";
  const vals = ms.map(val), gv = ghost ? ms.map((x) => val(sr.byM[addM(x.m, -12)])) : [];
  const max = Math.max(...vals, ...gv);
  let { step, top } = niceTop(max, o === "c" ? 2 : 3);
  if (o !== "0" && o !== "c" && max > top * (1 - 16 / ph)) top = max / (1 - 16 / ph); // 최댓값 라벨 자리
  const y = (v) => T + ph - (v / top) * ph, band = (W - L) / n;
  const bw = o === "0" ? Math.min(22, band * 0.62) : Math.min(22, band * 0.64), cx = (i) => L + band * i + band / 2;
  let s = yAxis(L, W, y, step, top);
  if (o === "0") s = s.replace(/class="gl"/g, 'class="gl" style="stroke-dasharray:2 3"');
  const ci = ms.findIndex((x) => x.k === "current"), dx = L + band * (ci + 1);
  s += `<line class="sep" x1="${dx}" x2="${dx}" y1="${T - (o === "c" ? 4 : 14)}" y2="${T + ph}"/>`;
  if (o !== "c") s += `<text class="ax-u" x="${dx - 6}" y="${T - 6}" text-anchor="end">받음</text><text class="ax-u" x="${dx + 6}" y="${T - 6}">예상</text>`;
  const iR = vals.reduce((a, v, i) => (!isProj(ms[i]) && v > vals[a] ? i : a), 0), iP = vals.reduce((a, v, i) => (isProj(ms[i]) && (!isProj(ms[a]) || v > vals[a]) ? i : a), 12);
  ms.forEach((x, i) => {
    const bx = cx(i) - bw / 2, proj = isProj(x);
    let g = `<g class="col" data-i="${i}"><rect class="hit" x="${L + band * i}" y="${T - 2}" width="${band}" height="${ph + 2}"/>`;
    if (o === "0") { // 현행: 묶음 쌓기 + 예상 빗금(11 §3.2)
      if (proj) g += x.t ? `<rect x="${bx}" y="${y(x.t)}" width="${bw}" height="${Math.max(2, y(0) - y(x.t))}" fill="url(#hx${host.id})" style="stroke:var(--series-expected-line);stroke-width:1"/>` : "";
      else {
        let b0 = 0;
        (stack ? stack.map(([k, , c]) => [x.by[k] || 0, `var(--${c})`]) : [[x.t, "var(--accent-fill)"]]).forEach(([v, c]) => { if (!v) return; g += `<rect x="${bx}" y="${y(b0 + v)}" width="${bw}" height="${Math.max(2, y(b0) - y(b0 + v))}" style="fill:${c};stroke:var(--surface);stroke-width:${stack ? 0.75 : 0}"/>`; b0 += v; });
        if (x.pend) g += `<rect x="${bx}" y="${y(b0 + x.pend)}" width="${bw}" height="${y(b0) - y(b0 + x.pend)}" fill="url(#hx${host.id})" style="stroke:var(--series-expected-line)"/>`;
      }
    } else if (proj) {
      if (x.t) { const hh = Math.max(2, y(0) - y(x.t)); g += `<path class="pj" d="${barPath(bx + 0.625, y(x.t) + 0.625, bw - 1.25, hh - 0.625)}"/>`; }
    } else {
      let b0 = 0;
      const parts = stack ? stack.map(([k, , c]) => [x.by[k] || 0, c]).filter(([v]) => v) : [[x.t, null]];
      parts.forEach(([v, c], j) => {
        const hh = Math.max(2, y(b0) - y(b0 + v)), yy = y(b0) - hh, last = j === parts.length - 1 && !x.pend;
        g += last ? `<path class="rv" d="${barPath(bx, yy, bw, hh)}"${c ? ` style="fill:var(--${c})"` : ""}/>` : `<rect class="rv" x="${bx}" y="${yy}" width="${bw}" height="${hh}"${c ? ` style="fill:var(--${c})"` : ""}/>`;
        if (stack && j) g += `<line x1="${bx}" x2="${bx + bw}" y1="${y(b0)}" y2="${y(b0)}" style="stroke:var(--surface);stroke-width:1"/>`;
        b0 += v;
      });
      if (x.pend) g += `<path class="pj" d="${barPath(bx + 0.625, y(b0 + x.pend) + 0.625, bw - 1.25, y(b0) - y(b0 + x.pend))}"/>`;
    }
    if (ghost && gv[i]) g += `<line class="gh" x1="${bx - 3}" x2="${bx + bw + 3}" y1="${y(gv[i])}" y2="${y(gv[i])}"/>`;
    if (o !== "0" && o !== "c" && (i === iR || i === iP) && vals[i]) g += `<text class="${i === iR ? "vl" : "vl-m"}" x="${cx(i)}" y="${Math.min(y(vals[i]), ghost && gv[i] ? y(gv[i]) : 1e9) - 6}" text-anchor="middle">${manK(vals[i])}</text>`;
    const lb = xLab(x.m, band < 22 ? 3 : 2);
    if (lb) g += `<text class="ax" x="${cx(i)}" y="${top0 + H - 4}" text-anchor="middle">${lb}</text>`;
    s += g + "</g>";
  });
  const defs = o === "0" ? `<defs><pattern id="hx${host.id}" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" style="fill:var(--surface)"/><line x1="0" y1="0" x2="0" y2="5" style="stroke:var(--series-expected);stroke-width:4"/></pattern></defs>` : "";
  return { svg: defs + s, colRect: (i) => ({ x: L + band * i, w: band, top: Math.min(y(vals[i]), ghost && gv[i] ? y(gv[i]) : 1e9, T + ph - 2), cx: cx(i) }), at: (px) => { const i = Math.floor((px - L) / band); return i >= 0 && i < n ? i : null; }, L, band, stack };
}

/* ══ 안 B: 누적 비교(11월부터) ══ */
function drawCum(host, sr) {
  const W = host.clientWidth, H = host.clientHeight, L = 44, R = 104, T = 12, B = 20, ph = H - T - B;
  const ms = sr.win, rec = ms.slice(0, 12), pro = ms.slice(12, 24), pre = S.ext ? rec.map((x) => sr.byM[addM(x.m, -12)]) : null;
  const cum = (a) => { let t = 0; return a.map((x) => (t += x ? x.t : 0)); };
  const cR = cum(rec), cP = cum(pro), cX = pre ? cum(pre) : null;
  const max = Math.max(cR[11], cP[11], cX ? cX[11] : 0), { step, top } = niceTop(max, 3);
  const y = (v) => T + ph - (v / top) * ph, sw = (W - L - R) / 12, cx = (i) => L + sw * i + sw / 2;
  const step2 = (c) => `M${L},${y(0)}` + c.map((v, i) => `H${cx(i)}V${y(v)}`).join("") + `H${L + sw * 12}`;
  const back = (c) => `H${L + sw * 12}` + c.map((v, i) => [i, v]).reverse().map(([i, v]) => `V${y(v)}H${cx(i)}`).join("") + `V${y(0)}H${L}Z`;
  let s = yAxis(L, L + sw * 12, y, step, top);
  // 차이 띠: 다음 12개월 선과 지난 12개월 선 사이(장식 — 값은 선 · 끝 라벨 · 요약 줄이 전달, README §8 정본 변경 초안 #3)
  s += `<path class="gap" d="${step2(cP)}${back(cR).replace(/^H[^V]*/, "")}"/>`;
  if (cX) s += `<path class="l-x" d="${step2(cX)}"/>`;
  s += `<path class="l-r" d="${step2(cR)}"/><path class="l-p" d="${step2(cP)}"/>`;
  rec.forEach((x, i) => { s += `<text class="ax" x="${cx(i)}" y="${H - 4}" text-anchor="middle">${+x.m.slice(5, 7)}월</text>`; });
  // 끝 라벨(이름 + 값). 겹치면 벌린다
  const ends = [["다음 12개월", cP[11], "dot"], ["지난 12개월", cR[11], "dot"], ...(cX ? [["그 전 12개월", cX[11], "dot-x"]] : [])].map(([n, v, c]) => ({ n, v, c, y: y(v) })).sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 28) ends[i].y = ends[i - 1].y + 28;
  const xe = L + sw * 12;
  ends.forEach((e) => { s += `<circle class="${e.c}" cx="${xe}" cy="${y(e.v)}" r="3.5"/><text class="el-n" x="${xe + 10}" y="${e.y - 2}">${e.n}</text><text class="el-v" x="${xe + 10}" y="${e.y + 12}">${manK(e.v)}</text>`; });
  return { svg: s, at: (px) => { const i = Math.floor((px - L) / sw); return i >= 0 && i < 12 ? i : null; }, cx, y, cR, cP, cX, rec, pro, sw, L, T, ph, H };
}

/* ══ 안 C: 12개월 합 선(위) + 월 막대(아래) ══ */
function drawTtm(host, sr) {
  const W = host.clientWidth, H = host.clientHeight, L = 44, n = sr.win.length, band = (W - L) / n, cx = (i) => L + band * i + band / 2;
  const T = 14, PH = 52; // 위 띠: 12개월 합(축 없음, 시작 · 끝 라벨)
  const ttm = sr.win.map((x) => { const span = Array.from({ length: 12 }, (_, j) => sr.byM[addM(x.m, -j)]); return span.every(Boolean) ? { v: span.reduce((a, r) => a + r.t + (r.k === "current" ? 0 : 0), 0), proj: span.some(isProj) } : null; });
  const ok = ttm.map((t, i) => (t ? i : -1)).filter((i) => i >= 0);
  const vs = ok.map((i) => ttm[i].v), lo = Math.min(...vs), hi = Math.max(...vs), pad = (hi - lo) * 0.15 || hi * 0.05;
  const yt = (v) => T + PH - ((v - (lo - pad)) / (hi - lo + 2 * pad)) * PH;
  let s = `<text class="ax-u" x="${L}" y="${T - 2}">12개월 합</text>`;
  const solid = ok.filter((i) => !ttm[i].proj), dash = ok.filter((i) => ttm[i].proj);
  const path = (idx) => idx.map((i, j) => `${j ? "L" : "M"}${cx(i)},${yt(ttm[i].v)}`).join("");
  if (solid.length > 1) s += `<path class="l-r" d="${path(solid)}"/>`;
  if (dash.length) s += `<path class="l-p" d="${path([solid.at(-1) ?? dash[0], ...dash])}"/>`;
  const f = ok[0], l = ok.at(-1);
  s += `<circle class="dot" cx="${cx(f)}" cy="${yt(ttm[f].v)}" r="3"/><circle class="dot" cx="${cx(l)}" cy="${yt(ttm[l].v)}" r="3"/>`;
  s += `<text class="vl" x="${cx(f) - 8}" y="${yt(ttm[f].v) + 4}" text-anchor="end">${manK(ttm[f].v)}</text><text class="vl" x="${cx(l)}" y="${yt(ttm[l].v) - 8}" text-anchor="end">${manK(ttm[l].v)}</text>`;
  if (!S.ext) s += `<text class="ax-u" x="${L}" y="${T + PH - 4}">${mlab(sr.win[f].m)}부터</text>`;
  const bars = drawBars(host, sr, "c", { y: T + PH + 14, h: H - (T + PH + 14) });
  return { svg: s + bars.svg, at: bars.at, ttm, yt, cx, bars, T, H };
}

/* ══ 안 D: 연도 × 월 ══ */
function drawGrid(host, sr) {
  const W = host.clientWidth, L = 44, R = 96, HD = 18, RH = 45, G = 6, cw = (W - L - R) / 12;
  const yr0 = +sr.win[0].m.slice(0, 4), years = [yr0, yr0 + 1, yr0 + 2];
  const recs = sr.all, max = Math.max(...recs.filter((x) => !isProj(x)).map(val));
  let s = "";
  for (let k = 0; k < 12; k++) s += `<text class="ax" x="${L + cw * k + cw / 2}" y="12" text-anchor="middle">${k + 1}월</text>`;
  const cells = [];
  years.forEach((yv, r) => {
    const y0 = HD + r * (RH + G);
    s += `<text class="yr" x="0" y="${y0 + RH / 2 + 4}">${String(yv).slice(2)}년</text>`;
    let tot = 0, tp = 0, cnt = 0;
    for (let k = 0; k < 12; k++) {
      const m = `${yv}-${String(k + 1).padStart(2, "0")}`, x = sr.byM[m], x0 = L + cw * k + 1.5, w = cw - 3, key = r * 100 + k;
      cells.push({ key, m, x, rect: { x: x0, y: y0, w, h: RH } });
      let g = `<g class="col" data-i="${key}"><rect class="hit" x="${x0}" y="${y0}" width="${w}" height="${RH}" rx="4"/>`;
      if (!x) g += `<text class="cell-e" x="${x0 + w / 2}" y="${y0 + RH / 2 + 4}" text-anchor="middle">·</text>`;
      else if (isProj(x)) { g += `<rect class="cp" x="${x0 + 0.5}" y="${y0 + 0.5}" width="${w - 1}" height="${RH - 1}" rx="4"/><text class="cell-p" x="${x0 + w / 2}" y="${y0 + RH / 2 + 4}" text-anchor="middle">${x.t ? manK(x.t) : "·"}</text>`; tp += x.t; cnt++; }
      else {
        const v = val(x);
        g += `<rect x="${x0}" y="${y0}" width="${w}" height="${RH}" rx="4" style="fill:color-mix(in srgb,var(--ink) ${(v ? 5 + 17 * (v / max) : 0).toFixed(1)}%,transparent)"/>`;
        g += `<text class="cell-t" x="${x0 + w / 2}" y="${y0 + RH / 2 + 4}" text-anchor="middle">${v ? manK(v) : "·"}</text>`;
        if (x.k === "current") g += `<rect class="cnow" x="${x0 + 6}" y="${y0 + RH - 4}" width="${w - 12}" height="2" rx="1"/>`;
        tot += x.t; cnt++;
      }
      s += g + "</g>";
    }
    const tx = L + cw * 12 + 12;
    s += `<text class="tot-v" x="${tx}" y="${y0 + 19}">${cnt ? manK(tot + tp) : "—"}</text><text class="tot-s" x="${tx}" y="${y0 + 35}">${cnt === 0 ? "기록 없음" : tp && tot ? "예상 포함" : tp ? "예상" : cnt < 12 ? `${cnt}개월` : "받음"}</text>`;
  });
  return { svg: s, cells, at: null, cw, L };
}

/* ══ 카드 하나 그리기 + hover 등록 ══ */
const hosts = [];
function drawCard(id, o) {
  const sr = series(), s = summary(sr), host = $(`#${id}P`);
  const ms = sr.win;
  $(`#${id}Sub`).textContent = o === "b" ? `11월부터 누적 · ${taxL()}` : o === "d" ? `${String(ms[0].m).slice(2, 4)}–${ms.at(-1).m.slice(2, 4)}년 · ${taxL()}` : `${mspan(ms[0].m, ms.at(-1).m)} · ${taxL()}`;
  const lg = $(`#${id}Lg`);
  const stackLg = (withSum) => STACK.filter(([k]) => ms.some((x) => x.by[k] > 0)).map(([k, l, c]) => `<span><i style="background:var(--${c})"></i>${l}${withSum ? ` ${manK(ms.filter((x) => !isProj(x)).reduce((a, x) => a + (x.by[k] || 0), 0))}` : ""}</span>`).join("");
  const rvL = `<span><i class="rv"></i>받음</span><span><i class="pj"></i>예상</span>`;
  lg.innerHTML = o === "0" ? (S.scope === "all" ? stackLg(false) : `<span><i class="rv"></i>받음</span>`) + `<span><i class="hx"></i>예상</span>`
    : o === "a" ? rvL + `<span><i class="gh"></i>1년 전 같은 달</span>`
    : o === "e" ? (S.scope === "all" ? stackLg(true) : `<span><i class="rv"></i>받음</span>`) + `<span><i class="pj"></i>예상</span><span><i class="gh"></i>1년 전</span>`
    : o === "b" ? `<span><i class="ln"></i>지난 12개월</span><span><i class="ld"></i>다음 12개월</span>${S.ext ? '<span><i class="lx"></i>그 전 12개월</span>' : ""}`
    : o === "c" ? `<span><i class="ln"></i>12개월 합</span><span><i class="ld"></i>예상 포함</span>` + rvL
    : `<span><i class="ht"></i>받음 금액</span><span><i class="hp"></i>예상</span>`;
  const sum = $(`#${id}Sum`);
  const sumDef = () => { if (sum) sum.innerHTML = sumHTML(sr, s); };
  sumDef();
  if (o === "0") { // 현행 범례 줄의 합계는 머리 범례 끝에
    lg.insertAdjacentHTML("beforeend", `<span style="color:var(--body)">받음 12개월 <b style="color:var(--ink);font:600 12px var(--f-num)">${manK(s.ttm)}</b> · 예상 12개월 <b style="color:var(--ink);font:600 12px var(--f-num)">${manK(s.ntm)}</b></span>`);
  }
  const W = host.clientWidth, H = host.clientHeight;
  const g = o === "b" ? drawCum(host, sr) : o === "c" ? drawTtm(host, sr) : o === "d" ? drawGrid(host, sr) : drawBars(host, sr, o);
  host.innerHTML = `<svg width="${W}" height="${H}" aria-hidden="true">${g.svg}<g class="ov"></g></svg>`;
  srTable(id, sr);
  host.setAttribute("aria-label", `배당 추이 ${taxL()}. 올해 받음 ${wonU(s.rY)}, 올해 예상 ${wonU(s.rY + s.pY)}, 다음 12개월 예상 ${wonU(s.ntm)}, 지난 12개월 받음 ${wonU(s.ttm)}. 화살표로 ${o === "d" ? "칸" : "달"}마다 읽는다.`);
  const live = $(`#${id}Live`), ov = host.querySelector(".ov"), hr = () => host.getBoundingClientRect();
  const local = (cx) => cx - hr().left;
  let cur = null, api;
  const mark = (k) => { host.querySelectorAll(".col.hv-me").forEach((e) => e.classList.remove("hv-me")); if (k != null) host.querySelector(`.col[data-i="${k}"]`)?.classList.add("hv-me"); };

  if (o === "b" || o === "c") { // 시계열 = 스크럽(틀 D) + 클릭 고정
    const n = o === "b" ? 12 : ms.length;
    const show = (i, how) => {
      cur = i; const r = hr();
      if (o === "b") {
        const x = g.cx(i), a = g.rec[i], b = g.pro[i];
        let d = `<line class="xh" x1="${x}" x2="${x}" y1="${g.T}" y2="${g.T + g.ph}"/><circle class="dot" cx="${x}" cy="${g.y(g.cR[i])}" r="4"/><circle class="dot" cx="${x}" cy="${g.y(g.cP[i])}" r="4"/>`;
        if (g.cX) d += `<circle class="dot-x" cx="${x}" cy="${g.y(g.cX[i])}" r="3.5"/>`;
        d += pill(x, g.H - 18, `${+a.m.slice(5, 7)}월까지`);
        ov.innerHTML = d;
        if (sum) sum.innerHTML = `<div class="f"><span class="k">${+a.m.slice(5, 7)}월까지 누적${how === "pin" ? '<span class="cl-pin">고정</span>' : ""}</span><span class="v"><b>${i + 1}개월</b><span>11월–${+a.m.slice(5, 7)}월</span></span></div>`
          + `<div class="f"><span class="k">지난 12개월 · ${mspan(g.rec[0].m, a.m)}</span><span class="v"><b>${manK(g.cR[i])}</b><span>그 달 ${manK(val(a))}</span></span></div>`
          + `<div class="f"><span class="k">다음 12개월 · ${mspan(g.pro[0].m, b.m)}</span><span class="v"><b>${manK(g.cP[i])}</b><span>차이 <em>${sgn(g.cP[i] - g.cR[i], manK(Math.abs(g.cP[i] - g.cR[i])))} · ${pctS(g.cP[i], g.cR[i])}</em></span></span></div>`;
        live.textContent = `${+a.m.slice(5, 7)}월까지 누적, 지난 12개월 ${wonU(g.cR[i])}, 다음 12개월 ${wonU(g.cP[i])}`;
      } else {
        const x = g.cx(i), m = ms[i], t = g.ttm[i], cr = g.bars.colRect(i);
        let d = `<line class="xh" x1="${x}" x2="${x}" y1="${g.T}" y2="${g.H - 20}"/>`;
        if (t) d += `<circle class="dot" cx="${x}" cy="${g.yt(t.v)}" r="4"/>`;
        d += `<rect class="hl" x="${cr.x + 1}" y="${cr.top - 2}" width="${cr.w - 2}" height="${g.H - 20 - cr.top + 2}" rx="3"/>`;
        ov.innerHTML = d;
        if (sum) sum.innerHTML = `<div class="f"><span class="k">${isProj(m) ? "예상" : m.k === "current" ? "이번 달" : "받음"}${how === "pin" ? '<span class="cl-pin">고정</span>' : ""}</span><span class="v"><b>${mlab(m.m)}</b></span></div>`
          + `<div class="f"><span class="k">그 달</span><span class="v"><b>${manK(val(m))}</b><span>1년 전 ${sr.byM[addM(m.m, -12)] ? manK(val(sr.byM[addM(m.m, -12)])) : "기록 없음"}</span></span></div>`
          + `<div class="f"><span class="k">12개월 합 · ${mspan(addM(m.m, -11), m.m)}</span><span class="v"><b>${t ? manK(t.v) : "—"}</b><span>${t ? (t.proj ? "예상 포함" : "받음") : "받음 12개월 전"}</span></span></div>`;
        live.textContent = `${mlab(m.m)} ${isProj(m) ? "예상" : "받음"} ${wonU(val(m))}${t ? `, 12개월 합 ${wonU(t.v)}` : ""}`;
      }
    };
    const off = () => { cur = null; ov.innerHTML = ""; sumDef(); };
    api = HVS.intent(host, "scrub", { at: (x) => g.at(local(x)), open: (k, how) => show(k, how === "pin" || api?.isPinned?.() ? "pin" : how), close: off, clickPin: true });
    keyNav(host, n, () => cur, (i) => api.show(i, "key"), () => api.hide("esc"));
    // 터치: 누른 채 끌기 = 스크럽(떼면 최근 값)
    host.addEventListener("pointerdown", (e) => { if (e.pointerType !== "touch") return; const mv = (ev) => { const k = g.at(local(ev.clientX)); if (k != null) show(k, "move"); }; mv(e); host.setPointerCapture(e.pointerId); host.onpointermove = mv; host.onpointerup = host.onpointercancel = () => { host.onpointermove = null; off(); }; });
  } else { // 막대 · 칸 = 데이터 마크(틀 C, 머무름 200ms, 위 고정)
    const isD = o === "d";
    const anchor = (k) => { const r = hr(); if (isD) { const c = g.cells.find((c) => c.key === k).rect; return { left: r.left + c.x, right: r.left + c.x + c.w, top: r.top + c.y, bottom: r.top + c.y + c.h, width: c.w, height: c.h }; } const c = g.colRect(k); return { left: r.left + c.x, right: r.left + c.x + c.w, top: r.top + c.top, bottom: r.top + c.top + 10, width: c.w, height: 10 }; };
    const recOf = (k) => (isD ? g.cells.find((c) => c.key === k).x : ms[k]);
    const keys = isD ? g.cells.map((c) => c.key) : ms.map((_, i) => i);
    const show = (k) => {
      cur = k; mark(k);
      const x = recOf(k);
      if (!x) { const c = g.cells.find((c) => c.key === k); tipShow(tH(mlab(c.m), taxL()) + tV("기록 없음") + tN(c.m > ms.at(-1).m ? "예상은 다음 12개월까지다." : "배당 기록이 시작되기 전 달이다."), anchor(k), "above"); live.textContent = `${mlab(c.m)} 기록 없음`; return; }
      tipShow(monthTip(sr, x), anchor(k), "above");
      live.textContent = `${mlab(x.m)} ${isProj(x) ? "예상" : "받음"} ${wonU(val(x))}`;
    };
    const atD = (cx, cy) => { const r = hr(), px = cx - r.left, py = cy - r.top; const c = g.cells.find((c) => px >= c.rect.x && px < c.rect.x + c.rect.w && py >= c.rect.y && py < c.rect.y + c.rect.h); return c ? c.key : null; };
    api = HVS.intent(host, "mark", { group: host, at: isD ? atD : (x) => g.at(local(x)), open: (k) => show(k), close: () => { cur = null; mark(null); tipOff(); } });
    keyNav(host, keys.length, () => (cur == null ? null : keys.indexOf(cur)), (i) => api.show(keys[i], "key"), () => api.hide("esc"), isD ? 12 : 0);
  }
  hosts.push({ id, host, api, show: (k) => api.show(k, "key") });
}
function pill(x, y, t) { const w = t.length * 7 + 14; return `<g class="pill"><rect x="${x - w / 2}" y="${y}" width="${w}" height="18" rx="4"/><text x="${x}" y="${y + 13}" text-anchor="middle">${t}</text></g>`; }
/** 키보드(G2): ←/→ 이동 · Home/End · (격자) ↑/↓ 행 · Esc. 포커스만으로 첫 항목이 열린다(03 §4-7) */
function keyNav(host, n, cur, go, esc, cols = 0) {
  host.addEventListener("focus", () => { if (host.matches(":focus-visible") && cur() == null) go(n - 1); });
  host.addEventListener("blur", () => esc());
  host.addEventListener("keydown", (e) => {
    const c = cur() ?? n - 1;
    const to = { ArrowRight: c + 1, ArrowLeft: c - 1, Home: 0, End: n - 1, ArrowDown: cols ? c + cols : null, ArrowUp: cols ? c - cols : null }[e.key];
    if (e.key === "Escape") { esc(); return; }
    if (to == null) return;
    e.preventDefault(); go(Math.max(0, Math.min(n - 1, to)));
  });
}

/* ══ 화면 ══ */
function sideCard() { return `<section class="card h300 c9-12" data-qa="지급 예정"><div class="ch"><h2>지급 예정</h2><span class="sub">자리 표시</span></div><div class="ghost-rows" aria-hidden="true">${"<i></i>".repeat(7)}</div></section>`; }
function noteCard(o) {
  const N = {
    "0": [["답", "월별 금액 · 묶음 몫(툴팁)"], ["약점", "올해 합계 없음 · 비교 없음 · 빗금 질감 · 색 3개"]],
    a: [["답", "올해 받음 · 올해 예상 · 다음 12개월 · 월별 금액 · 1년 전 같은 달"], ["약점", "성장은 눈금과 요약 줄로만"]],
    b: [["답", "같은 시점까지 쌓인 금액 비교 · 12개월 차이 · 계절 계단"], ["약점", "달 하나 금액은 계단 높이로만"]],
    c: [["답", "12개월 합 흐름(배당 성장) · 월별 금액"], ["약점", "현재 API 로는 위 선이 오른쪽 절반만"]],
    d: [["답", "연도별 같은 달 · 연 합계 · 계절성"], ["약점", "크기 비교가 농도라 덜 정확 · 지급 내역 히트맵과 겉모습이 겹침"]],
    e: [["답", "A + 묶음 몫"], ["약점", "색 3개 · 다크 유채색 여유 작음"]],
  }[o];
  return `<section class="card c9-12 note" style="align-self:start" data-qa="안 설명"><h3>${OPTS.find(([k]) => k === o)[1]}</h3><ul>${N.map(([k, v]) => `<li><b>${k}</b> ${v}</li>`).join("")}</ul><p class="sub" style="color:var(--muted);font-size:12px;margin:0">${OPTS.find(([k]) => k === o)[2]}</p></section>`;
}
function render() {
  tipOff(); hosts.forEach((h) => h.api?.destroy?.()); hosts.length = 0;
  const list = S.all ? OPTS.map(([k]) => k) : [S.opt];
  $("#stage").innerHTML = list.map((o) => `<div class="row">${S.all ? `<div class="opt-h"><b>${OPTS.find(([k]) => k === o)[1]}</b>${OPTS.find(([k]) => k === o)[2]}</div>` : ""}${cardHTML("tr" + o, o)}${S.all ? noteCard(o) : sideCard()}</div>`).join("");
  list.forEach((o) => drawCard("tr" + o, o));
  if (Q.get("tip") != null && hosts[0]) hosts[0].show(+Q.get("tip"));
}
applyEnv();
// ?w=<카드 폭>: 11 §2 뷰포트 표의 추이 폭(1280 레일 765 · 1366 823 · 1440 749 · 1440 레일 872 · 1920 1005)으로 본문 폭을 맞춘다
if (+Q.get("w") > 400) { const c = (+Q.get("w") - 7 * 24) / 8; $("#stage").style.width = `${12 * c + 11 * 24}px`; }
(document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { render(); if (Q.has("qa")) runQA(); });
let rz; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(render, 120); });

/* ══ 자기 검사(?qa): 카드 높이 300(G9) · 글자 카드 안 · x 라벨 겹침 · 손익색 · ▲▼ 0 · 대비 실측 ══ */
function lum(c) { const m = c.match(/[\d.]+/g).map(Number); const [r, g, b] = m.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }
function ratio(a, b) { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
function resolveColor(css) { const d = document.createElement("div"); d.style.color = css; document.body.appendChild(d); const c = getComputedStyle(d).color; d.remove(); return c; }
function runQA() {
  const out = [], bg = resolveColor("var(--surface)");
  let bad = 0;
  const rise = resolveColor("var(--rise)"), fall = resolveColor("var(--fall)");
  document.querySelectorAll(".card[data-qa='배당 추이']").forEach((card) => {
    const id = card.id, r = card.getBoundingClientRect();
    if (Math.round(r.height) !== 300) { bad++; out.push(`FAIL ${id} 높이 ${r.height}`); }
    const texts = [...card.querySelectorAll("svg text")].filter((t) => t.textContent.trim());
    texts.forEach((t) => { const b = t.getBoundingClientRect(); if (b.left < r.left + 1 || b.right > r.right - 1 || b.top < r.top || b.bottom > r.bottom) { bad++; out.push(`FAIL ${id} 글자 카드 밖 '${t.textContent}'`); } });
    const xs = texts.filter((t) => t.getAttribute("text-anchor") === "middle" && t.classList.contains("ax")).map((t) => t.getBoundingClientRect()).sort((a, b) => a.left - b.left);
    xs.forEach((a, i) => { const b = xs[i + 1]; if (b && Math.abs(a.top - b.top) < 4 && a.right > b.left - 2) { bad++; out.push(`FAIL ${id} x 라벨 겹침`); } });
    [...card.querySelectorAll("*")].forEach((e) => { const cs = getComputedStyle(e); for (const p of ["color", "fill", "stroke", "backgroundColor"]) { const v = cs[p]; if (v && (v === rise || v === fall)) { bad++; out.push(`FAIL ${id} 손익색 ${p} ${e.tagName}.${e.getAttribute("class")}`); return; } } });
    if (/[▲▼]/.test(card.textContent)) { bad++; out.push(`FAIL ${id} ▲▼`); }
    // 요약 줄 넘침
    card.querySelectorAll(".sum .v span, .lgd").forEach((e) => { if (e.scrollWidth > e.clientWidth + 1) { bad++; out.push(`FAIL ${id} 넘침 '${e.textContent.slice(0, 20)}'`); } });
    const lg = card.querySelector(".lgd"), sub = card.querySelector(".sub"); if (lg && sub && lg.getBoundingClientRect().left < sub.getBoundingClientRect().right + 8) { bad++; out.push(`FAIL ${id} 범례가 머리 보조와 겹침`); }
    // 대비(글자 4.5 · 비텍스트 3)
    const pairs = [["축 글자", ".ax", "fill", 4.5], ["요약 값", ".sum .v b", "color", 4.5], ["요약 꼬리", ".sum .v span", "color", 4.5], ["요약 라벨", ".sum .k", "color", 4.5], ["범례", ".lgd", "color", 4.5], ["받음 막대", ".rv", "fill", 3], ["예상 외곽선", ".pj", "stroke", 3], ["1년 전 눈금", ".gh", "stroke", 3], ["누적 선", ".l-r", "stroke", 3], ["예상 점선", ".l-p", "stroke", 3], ["그 전 점선", ".l-x", "stroke", 3], ["0선", ".g0", "stroke", 3], ["칸 값", ".cell-t", "fill", 4.5], ["예상 칸 값", ".cell-p", "fill", 4.5], ["예상 칸 테두리", ".cp", "stroke", 3]];
    const line = [];
    pairs.forEach(([n, sel, p, min]) => { const e = card.querySelector(sel); if (!e) return; const c = getComputedStyle(e)[p]; if (!/rgb/.test(c)) return; const v = ratio(c, bg); line.push(`${n} ${v.toFixed(2)}`); if (v < min) { bad++; out.push(`FAIL ${id} 대비 ${n} ${v.toFixed(2)} < ${min}`); } });
    out.push(`${id} 대비: ${line.join(" · ")}`);
  });
  out.push(`RESULT fail=${bad}`);
  const pre = document.createElement("pre"); pre.className = "qa-out"; pre.textContent = out.join("\n"); document.body.appendChild(pre);
  console.log(out.join("\n"));
}
