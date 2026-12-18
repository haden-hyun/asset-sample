/* ══ 화면 묶음 hold — 보유 08 · 거래내역 10(옛 입출금 09 흡수) (구 screen-kit/kit.html <script>). 공용(툴팁 4단 · 마크 호스트 · 스크럽 · 상태 · A/B · ?qa)은 kit/core.js ══ */
const MARK = { on: "on", dim: "marks", num: true }; // core markHost: 마크 표시 .on · 형제 흐림 마크마다 · 키 숫자
const wonU = (v) => won(v) + "원"; // 부호 없는 원 단위(KPI 큰 숫자 · 표)
const wonD = (v) => (Math.round(v) === 0 ? "0원" : wonS(v)); // 부호 있는 원 단위, 0은 부호 없이
const manZ = (v) => (Math.round(v / 1e3) === 0 ? "0" : man1(v)); // 만 단위 소수 1자리, 0이면 부호 없는 0
const big = (v, signed) => `${signed ? `<span class="g ${dir(v)}" aria-hidden="true">${tri(v)}</span>` : ""}<b class="${signed ? dir(v) : ""}">${signed ? sgn(Math.round(v)) : ""}${won(v)}</b><span class="u">원</span>`;

/* ── KPI 칸(02 §2.8) · 용어 버튼(06 P-tip 클릭 토글팁, core termBtn · bindTerm) ── */
const GL = {}; // 화면 템플릿이 채운다: { 키: [이름, 정의] }
const infoBtn = (k) => termBtn(GL[k][0], ` data-gl="${k}"`);
function bindInfo(root) { root.querySelectorAll(".it[data-gl]").forEach((b) => { const [t, d] = GL[b.dataset.gl]; bindTerm(b, t, d); }); }
function kpiCell(el, { label, tags = [], gl, val, tail = "", aria }) {
  el.innerHTML = `<div class="ch"><span class="kl" id="${el.id}L">${label}</span>${tags.map((t) => `<span class="tag">${t}</span>`).join("")}${gl ? infoBtn(gl) : ""}</div>
    <div class="kv" id="${el.id}V">${val}</div><div class="kt">${tail}</div>`;
  el.setAttribute("role", "group"); el.setAttribute("aria-label", aria);
  bindInfo(el);
  return el.querySelector(".kv");
}


/* ══ O2a 종목 시세 드로어(06 §5.1 · 면 D: 평단 위 --rise · 아래 --fall, 극값 --price-area-op → 평단 0%, 03 §3-6) ══ */
const IP = [["hold", "보유기간"], ["1m", "1개월"], ["3m", "3개월"], ["6m", "6개월"], ["1y", "1년"]];
const IPD = { "1m": 31, "3m": 92, "6m": 183, "1y": 366 };
const unitQ = (at) => (at === "FUND" ? "좌" : at === "CRYPTO" ? "개" : at === "GOLD" ? "g" : "주");
const nf2 = new Intl.NumberFormat("ko-KR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pxf = (v, cur) => (v == null ? "—" : cur === "USD" ? "$" + nf2.format(v) : (v < 1e4 && v % 1 ? nf2.format(v) : nf.format(Math.round(v))) + "원");
const qtyf = (q, at) => (at === "CRYPTO" ? (+q).toFixed(4) : nf.format(Math.round(q))) + unitQ(at);
const xIcon = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
const drawer = document.createElement("section");
drawer.className = "ov-d"; drawer.setAttribute("role", "dialog"); drawer.hidden = true;
$(".col").insertBefore(drawer, $(".foot")); // DOM 순서: 본문 → 드로어 → footer (06 §8 X-01 셸)
let DR = null; // { code, it, p, ip, opener }
function openItem(code, opener) {
  const it = DATA.dr.items[code], p = DATA.dr.pos[code];
  if (!it && !p) return;
  tipOff();
  const ip = new URL(location.href).searchParams.get("ip") || "hold";
  DR = { code, it, p, ip, opener: opener || DR?.opener || null };
  setQ({ item: code });
  drawer.hidden = false; renderItem();
  drawer.querySelector("h2").focus({ preventScroll: true });
}
function closeItem() {
  if (drawer.hidden) return;
  drawer.hidden = true; drawer.innerHTML = ""; setQ({ item: null, ip: null });
  const o = DR?.opener; DR = null;
  if (o && document.contains(o)) o.focus({ preventScroll: true });
}
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !e.defaultPrevented && !drawer.hidden && tipEl.hidden) closeItem(); }); // 차트 고정 해제 · 토글팁이 쓴 Esc 는 건너뛴다(다음 Esc 가 드로어)
$(".main").addEventListener("click", (e) => { if (!drawer.hidden && !e.target.closest("[data-item]")) closeItem(); }); // 바깥 클릭은 본문 안에서만 닫는다(06 §3.1)
drawer.addEventListener("click", (e) => {
  if (e.target.closest(".ov-x")) closeItem();
  const b = e.target.closest("[data-ip]"); if (b) { setQ({ ip: b.dataset.ip === "hold" ? null : b.dataset.ip }); drawChart(b.dataset.ip); }
  if (e.target.closest("a[href='#']")) e.preventDefault();
});
function renderItem() {
  const { code, it, p } = DR, name = (p || it).n, at = (p || it).at, cur = (p || it).cur;
  const s = it?.s || [], now = p?.px ?? s.at(-1)?.[1], avg = p?.avg ?? null;
  const vsAvg = now != null && avg ? ((now - avg) / avg) * 100 : null;
  const sub = [code, (p?.acc || []).join(" + "), it?.src].filter(Boolean).join(" · ");
  const plp = p && p.ev - p.pl ? (p.pl / (p.ev - p.pl)) * 100 : null;
  const dv = it?.dv;
  const dvHtml = at === "FUND" ? `<p class="ov-empty">재투자형 · 분배금은 기준가에 포함</p>` : at === "CRYPTO" ? `<p class="ov-empty">배당 없음 · 가상자산</p>` : !dv || !dv.ttm_dps ? `<p class="ov-empty">분배 이력 없음</p>`
    : `<dl class="ov-kv"><div><dt>주당(최근 12개월)</dt><dd>${pxf(dv.ttm_dps, dv.currency_code)}</dd></div><div><dt>지급</dt><dd>연 ${dv.pays_per_year}회</dd></div><div><dt>예상 연배당</dt><dd>${manU(dv.expected_annual_krw)}원</dd></div><div><dt>시가 배당률</dt><dd>${dv.yield_on_market_pct.toFixed(2)}%</dd></div><div><dt>매입가 대비</dt><dd>${dv.yield_on_cost_pct.toFixed(2)}%</dd></div></dl>`;
  drawer.setAttribute("aria-labelledby", "ovT");
  drawer.innerHTML = `
  <div class="ov-head"><div class="ov-tt"><h2 id="ovT" tabindex="-1" title="${esc(name)}">${esc(name)}</h2><div class="ov-sub">${esc(sub)}</div></div>
    <button type="button" class="ov-x" aria-label="닫기">${xIcon}</button></div>
  <div class="ov-body">
    <div class="ov-sec" aria-label="현재가">
      <div class="ov-val"><span class="bn">${pxf(now, cur)}</span>${vsAvg != null ? `<span>평단 대비 ${delta(vsAvg, pct(vsAvg))}</span>` : ""}</div>
      <div class="ov-val2" id="ovChg"></div>
    </div>
    <div class="ov-sec" aria-label="시세">
      <div class="pills sm" role="group" aria-label="기간" id="ovIp">${IP.map(([k, l]) => `<button type="button" data-ip="${k}" aria-pressed="${k === DR.ip}">${l}</button>`).join("")}</div>
      <div class="ov-ro" id="ovRo" aria-live="polite"></div>
      <div id="ovPlot"></div>
      <div class="ov-lg" id="ovLg"></div>
    </div>
    <div class="ov-sec"><h3>보유</h3>${p ? `<dl class="ov-kv">
      <div><dt>수량</dt><dd>${qtyf(p.q, at)}</dd></div><div><dt>내 평단</dt><dd>${pxf(p.avg, cur)}</dd></div><div><dt>평가금</dt><dd>${manU(p.ev)}원</dd></div>
      <div><dt>평가손익</dt><dd>${delta(p.pl, man1(p.pl))}</dd></div><div><dt>수익률</dt><dd>${plp == null ? "—" : delta(plp, pct(plp))}</dd></div><div><dt>비중</dt><dd>${p.w.toFixed(1)}%</dd></div></dl>` : `<p class="ov-empty">보유 없음</p>`}</div>
    <div class="ov-sec" id="ovTr"></div>
    <div class="ov-sec"><h3>배당<a href="#">배당 ›</a></h3>${dvHtml}</div>
    <p class="ov-note">매수가는 원가 변화를 수량 변화로 나눈 추정값이다.${cur === "USD" ? " 미국 종가는 하루 늦게 반영되는 날이 있다." : ""}</p>
  </div>`;
  drawer.setAttribute("aria-describedby", "ovRo");
  attachResize();
  drawChart(DR.ip);
}
// 너비 조정(06 §5.1, 구현 DrawerResize.jsx와 같은 규칙): 끌기 · ←/→ 16(Shift 64) · Home/End · Enter · 두 번 누름 = 480. 놓을 때 차트를 다시 그린다
const RS = { min: 400, def: 480, key: "hja.drawerW.item", max: () => Math.max(400, Math.min(960, innerWidth - 360)) };
const rsLoad = () => { try { const v = +localStorage.getItem(RS.key); return v > 0 ? v : RS.def; } catch { return RS.def; } };
function attachResize() {
  const cl = (w) => Math.round(Math.min(RS.max(), Math.max(RS.min, w)));
  let w = cl(rsLoad()), drag = null;
  const h = document.createElement("div");
  h.className = "ov-rs"; h.tabIndex = 0; h.title = "끌어서 너비 조정 · 두 번 누르면 기본 너비";
  Object.entries({ role: "separator", "aria-orientation": "vertical", "aria-label": "종목 드로어 너비", "aria-valuemin": RS.min }).forEach(([k, v]) => h.setAttribute(k, v));
  const set = (nw, commit) => { w = cl(nw); drawer.style.width = w + "px"; h.setAttribute("aria-valuenow", w); h.setAttribute("aria-valuemax", RS.max()); h.setAttribute("aria-valuetext", w + "픽셀"); if (commit) { try { localStorage.setItem(RS.key, w); } catch {} drawChart(DR.ip); } };
  h.onpointerdown = (e) => { if (e.button) return; e.preventDefault(); try { h.setPointerCapture(e.pointerId); } catch {} drag = { x: e.clientX, w }; drawer.classList.add("rs-drag"); };
  h.onpointermove = (e) => { if (drag) set(drag.w + drag.x - e.clientX, false); };
  h.onpointerup = h.onpointercancel = () => { if (!drag) return; drag = null; drawer.classList.remove("rs-drag"); set(w, true); };
  h.ondblclick = () => set(RS.def, true);
  h.onkeydown = (e) => { const st = e.shiftKey ? 64 : 16, k = { ArrowLeft: w + st, ArrowRight: w - st, Home: RS.min, End: RS.max(), Enter: RS.def }[e.key]; if (k == null) return; e.preventDefault(); set(k, true); };
  drawer.prepend(h); set(w, false);
}
function drawChart(ip) {
  DR.ip = ip;
  $("#ovIp").querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.ip === ip));
  const { it } = DR, host = $("#ovPlot"), ro = $("#ovRo"), cur = (DR.p || it).cur;
  const all = it?.s || [];
  const emptyP = (t) => { host.innerHTML = `<p class="ov-empty" style="height:200px;display:grid;place-items:center">${t}</p>`; ro.textContent = ""; $("#ovLg").innerHTML = ""; };
  if (!all.length) { emptyP("시세 없음"); $("#ovChg").textContent = ""; return; }
  const endD = all.at(-1)[0], t1 = Date.parse(endD);
  const t0 = ip === "hold" ? Date.parse(it.hf || all[0][0]) : t1 - IPD[ip] * 864e5;
  const pts = all.filter((x) => Date.parse(x[0]) >= t0 && x[1] != null);
  if (pts.length < 2) { emptyP("기간 내 시세 없음"); return; }
  const chg = ((pts.at(-1)[1] - pts[0][1]) / pts[0][1]) * 100;
  $("#ovChg").innerHTML = `${md(endD)} 종가 · ${IP.find(([k]) => k === ip)[1]} 등락 ${delta(chg, pct(chg))}`;
  const W = host.clientWidth || 440, H = 200, m = { l: 46, r: 62, t: 10, b: 28 }; // 가격 플롯 y 10–172 · x 눈금 y 194(06 §5.1, 구현 PriceDrawer.jsx 와 같다)
  const PB = H - m.b;
  const avgNow = DR.p?.avg ?? null;
  const vals = pts.map((x) => x[1]).concat(avgNow != null ? [avgNow] : []);
  let lo = Math.min(...vals), hi = Math.max(...vals); const rg = hi - lo || hi * 0.02 || 1; lo -= rg * 0.1; hi += rg * 0.08;
  const X = (d) => m.l + ((Date.parse(d) - t0) / (t1 - t0 || 1)) * (W - m.l - m.r), Y = (v) => m.t + (1 - (v - lo) / (hi - lo)) * (H - m.t - m.b);
  const fmtA = (v) => (cur === "USD" ? "$" + (v >= 100 ? Math.round(v) : v.toFixed(1)) : v >= 1e8 ? +(v / 1e8).toFixed(2) + "억" : v >= 1e6 ? nf.format(Math.round(v / 1e4)) + "만" : v >= 1e5 ? +(v / 1e4).toFixed(1) + "만" : nf.format(Math.round(v)));
  const raw = (hi - lo) / 3, mag = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].find((x) => x * mag >= raw) * mag;
  const ticks = []; for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) ticks.push(v);
  const held = (x) => x[3] > 0;
  let dPre = "", dHeld = "", pen = 0; const hp = [];
  pts.forEach((x, i) => { const seg = `${X(x[0]).toFixed(1)},${Y(x[1]).toFixed(1)}`; if (held(x)) { hp.push(x); dHeld += (pen === 2 ? "L" : i && !held(pts[i - 1]) ? `M${X(pts[i - 1][0]).toFixed(1)},${Y(pts[i - 1][1]).toFixed(1)}L` : "M") + seg; pen = 2; } else { dPre += (pen === 1 ? "L" : "M") + seg; pen = 1; } });
  const yA = avgNow != null ? Y(avgNow) : null, lastY = Y(pts.at(-1)[1]), up = avgNow == null || pts.at(-1)[1] >= avgNow;
  // 면 D: 보유 구간만, 평단 위 · 아래 클립, 정지점은 보이는 보유 구간 극값 y 와 평단 y(userSpaceOnUse), 기준 쪽 0
  const id = "ovc" + Math.random().toString(36).slice(2, 7);
  const area = (() => {
    if (yA == null || hp.length < 2) return "";
    const first = hp[0], last = hp.at(-1);
    const dA = dHeld.replace(/^M/, "M") + `L${X(last[0]).toFixed(1)},${yA.toFixed(1)}L${X(first[0]).toFixed(1)},${yA.toFixed(1)}Z`;
    const yMax = Y(Math.max(avgNow, ...hp.map((x) => x[1]))), yMin = Y(Math.min(avgNow, ...hp.map((x) => x[1])));
    const g = (k, yFar, c) => Math.abs(yFar - yA) < 1 ? "" : `<linearGradient id="${id}${k}" gradientUnits="userSpaceOnUse" x1="0" y1="${yFar.toFixed(1)}" x2="0" y2="${yA.toFixed(1)}"><stop offset="0" stop-color="var(--${c})" style="stop-opacity:var(--price-area-op)"/><stop offset="1" stop-color="var(--${c})" stop-opacity="0"/></linearGradient>`;
    const gu = g("gu", yMax, "rise"), gd = g("gd", yMin, "fall");
    return `<defs>${gu}${gd}</defs>${gu ? `<path class="ov-area" d="${dA}" fill="url(#${id}gu)" clip-path="url(#${id}u)"/>` : ""}${gd ? `<path class="ov-area" d="${dA}" fill="url(#${id}gd)" clip-path="url(#${id}d)"/>` : ""}`;
  })();
  const evs = (it.ev || []).filter((e) => Date.parse(e.d) >= t0).map((e) => { const q = pts.find((x) => x[0] >= e.d) || pts.at(-1); return { ...e, x: X(q[0]), y: Y(q[1]), amt: Math.abs(e.qty || 0) * (e.px || 0) }; });
  // 매매 시점(06 §5.1): 같은 방향 4px 안은 한 선(가운데 x · 종가 평균), 같은 자리 매수 · 매도는 ±1.5px. 선 = 바닥 PB → 종가 점 아래 3px, 종가 위로는 없음
  const gs = []; evs.forEach((e) => { const g = gs.find((x) => x.side === e.side && Math.abs(x.x - e.x) < 4); if (g) { g.ys.push(e.y); g.xs.push(e.x); g.ds.push(e.d); } else gs.push({ side: e.side, xs: [e.x], ys: [e.y], ds: [e.d] }); });
  gs.forEach((g) => { g.x = (Math.min(...g.xs) + Math.max(...g.xs)) / 2; g.y = g.ys.reduce((a, b) => a + b, 0) / g.ys.length; });
  gs.forEach((g) => { if (g.side !== "sell") { const o = gs.find((h) => h.side === "sell" && Math.abs(h.x - g.x) < 3); if (o) { g.x -= 1.5; o.x += 1.5; } } });
  const sc = (g) => (g.side === "sell" ? "s" : "b");
  const marks = gs.map((g, k) => `<line class="mk ${sc(g)}" data-g="${k}" x1="${g.x.toFixed(1)}" x2="${g.x.toFixed(1)}" y1="${PB}" y2="${Math.min(PB, g.y + 3).toFixed(1)}"/>`).join("");
  const caps = gs.map((g, k) => `<circle class="cap ${sc(g)}" data-g="${k}" cx="${g.x.toFixed(1)}" cy="${g.y.toFixed(1)}" r="3"/>`).join("") + `<circle class="tguide" visibility="hidden" r="5" fill="none" stroke="var(--ink)" stroke-width="1.5"/>`;
  drawTrades(evs, ip, cur);
  const xt = []; const span = t1 - t0;
  for (let t = t0; t <= t1; t += 864e5) { const d = new Date(t + 9 * 36e5).toISOString().slice(0, 10); if (span <= 40 * 864e5 ? new Date(d).getUTCDay() === 1 : d.endsWith("-01") && (span < 200 * 864e5 || +d.slice(5, 7) % 2)) xt.push(d); }
  host.innerHTML = `<svg class="ov-plot" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc((DR.p || it).n)} 일별 종가 ${ymd(pts[0][0])}–${ymd(endD)}, 마지막 ${fmtA(pts.at(-1)[1])}${avgNow != null ? `, 내 평단 ${fmtA(avgNow)}` : ""}">
    ${yA != null ? `<defs><clipPath id="${id}u"><rect x="0" y="0" width="${W}" height="${yA}"/></clipPath><clipPath id="${id}d"><rect x="0" y="${yA}" width="${W}" height="${H}"/></clipPath></defs>` : ""}
    ${ticks.map((v) => `<line x1="${m.l}" x2="${W - m.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--hair)"/><text x="${m.l - 6}" y="${Y(v) + 4}" text-anchor="end">${fmtA(v)}</text>`).join("")}
    ${xt.map((d) => `<text x="${X(d)}" y="${H - 6}" text-anchor="middle">${span <= 40 * 864e5 ? md(d) : +d.slice(5, 7) + "월"}</text>`).join("")}
    ${area}
    ${dPre ? `<path d="${dPre}" fill="none" stroke="var(--faint)" stroke-width="1.5"/>` : ""}
    ${marks}
    ${yA != null ? `<line x1="${m.l}" x2="${W - m.r}" y1="${yA}" y2="${yA}" stroke="var(--ref-line)" stroke-width="1.5" stroke-dasharray="6 4"/>
      <path d="${dHeld}" fill="none" stroke="var(--rise)" stroke-width="2" clip-path="url(#${id}u)"/><path d="${dHeld}" fill="none" stroke="var(--fall)" stroke-width="2" clip-path="url(#${id}d)"/>` : `<path d="${dHeld}" fill="none" stroke="var(--ink)" stroke-width="2"/>`}
    <line x1="${m.l}" x2="${W - m.r}" y1="${PB}" y2="${PB}" stroke="var(--hair-strong)"/>
    ${caps}
    <g><rect x="${W - m.r + 6}" y="${lastY - 9}" width="${m.r - 8}" height="18" rx="9" fill="var(--${up ? "rise" : "fall"})"/><text x="${W - m.r + 6 + (m.r - 8) / 2}" y="${lastY + 4}" text-anchor="middle" style="fill:var(--on-accent);font-weight:600">${fmtA(pts.at(-1)[1])}</text></g>
    ${yA != null && Math.abs(yA - lastY) > 18 ? `<text x="${W - m.r + 8}" y="${yA + 4}">평단</text>` : ""}
    <g id="${id}h" visibility="hidden"><line y1="${m.t}" y2="${PB}" stroke="var(--ink)" stroke-dasharray="3 3"/><circle r="4" fill="var(--ink)" stroke="var(--surface-2)" stroke-width="1.5"/></g>
  </svg>`;
  $("#ovLg").innerHTML = `<span><i></i>종가(평단 위 · 아래)</span>${avgNow != null ? `<span><i class="ref"></i>내 평단</span>` : ""}${dPre ? `<span><i class="pre"></i>보유 전</span>` : ""}${(() => { const hb = evs.some((e) => e.side !== "sell"), hs = evs.some((e) => e.side === "sell"), sw = (c) => `<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><line class="mk ${c}" x1="7" x2="7" y1="0" y2="14"/><circle class="cap ${c}" cx="7" cy="7" r="3"/></svg>`;
    return (hb ? `<span>${sw("b")}매수</span>` : "") + (hs ? `<span>${sw("s")}매도</span>` : ""); })()}${it.unit ? `<span>단위 ${esc(it.unit)}</span>` : ""}`;
  // 스크럽(틀 D, core scrubHost = HVK.intent "scrub" + 클릭 고정): 상자 없이 읽기 줄을 그 날 값으로, 떠나면 기간 끝 값
  const svgEl = host.querySelector("svg"), hv = svgEl.querySelector(`#${id}h`);
  const say = (i, how) => {
    const x = pts[i ?? pts.length - 1], v = held(x) && x[2] ? ((x[1] - x[2]) / x[2]) * 100 : null;
    ro.innerHTML = i == null ? `기간 끝 ${md(endD)} · 종가 <b>${pxf(pts.at(-1)[1], cur)}</b>${avgNow != null ? ` · 내 평단 <b>${pxf(avgNow, cur)}</b>` : ""}`
      : `${ymd(x[0])}${pinChip(how)} · 종가 <b>${pxf(x[1], cur)}</b>${v != null && avgNow != null ? ` · 평단 대비 ${delta(v, pct(v))}` : ""} · ${held(x) ? `보유 <b>${qtyf(x[3], (DR.p || it).at)}</b>` : "보유 전"}${evs.filter((e) => e.d === x[0]).map((e) => ` · <b>${e.side === "sell" ? "매도" : "매수"} ${qtyf(Math.abs(e.qty), (DR.p || it).at)}</b> ${e.px ? pxf(e.px, cur) : ""}`).join("")}`;
    const tg = svgEl.querySelector(".tguide"), on = i == null ? [] : evs.filter((e) => e.d === pts[i][0]);
    svgEl.querySelectorAll(".mk,.cap").forEach((r) => { const hit = on.length > 0 && gs[+r.dataset.g].ds.includes(pts[i][0]); r.classList.toggle("dim", on.length > 0 && !hit); r.classList.toggle("on", hit); });
    document.querySelectorAll("#ovTr tbody tr").forEach((r) => r.classList.toggle("on", on.length > 0 && r.dataset.d === pts[i][0]));
    if (on.length) { const g = gs.find((h) => h.ds.includes(on[0].d)); tg.setAttribute("visibility", "visible"); tg.setAttribute("cx", g.x); tg.setAttribute("cy", g.y); } else tg.setAttribute("visibility", "hidden");
    if (i == null) { hv.setAttribute("visibility", "hidden"); return; }
    hv.setAttribute("visibility", "visible"); hv.querySelector("line").setAttribute("x1", X(x[0])); hv.querySelector("line").setAttribute("x2", X(x[0]));
    hv.querySelector("circle").setAttribute("cx", X(x[0])); hv.querySelector("circle").setAttribute("cy", Y(x[1]));
  };
  const idxAt = (cx) => { const r = svgEl.getBoundingClientRect(), x = ((cx - r.left) / r.width) * W; let b = 0, bd = 1e9; pts.forEach((p, i) => { const d = Math.abs(X(p[0]) - x); if (d < bd) { bd = d; b = i; } }); return b; };
  scrubHost(svgEl, pts.length, idxAt, (i, how) => say(i, how), () => say(null)); // 클릭하면 그 날짜 고정(읽기 줄 '고정' 칩, hover E)
  say(null);
}

/** 매매 최근 5(표 2: 구분 칩 맨 왼쪽 + 날짜 + 부호 수량 + 가격 + 금액, 06 §5.1 · side-column M). 기간 = 드로어 기간 */
function drawTrades(evs, ip, cur) {
  const at = (DR.p || DR.it).at, rows = evs.slice().sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : 0)), nB = rows.filter((e) => e.side !== "sell").length, nS = rows.length - nB;
  const top = rows.slice(0, 5), pn = IP.find(([k]) => k === ip)[1];
  $("#ovTr").innerHTML = `<h3>매매${rows.length ? `<span class="aux">${pn} ${rows.length}건 · 매수 ${nB} · 매도 ${nS}</span>` : ""}<a href="#">거래내역 ›</a></h3>${top.length ? `<table class="ov-tbl"><caption class="sr">최근 매매 ${top.length}건, 매수 ${nB}건, 매도 ${nS}건</caption><colgroup><col style="width:48px"><col style="width:76px"><col><col style="width:104px"><col style="width:76px"></colgroup><thead><tr><th scope="col">구분</th><th scope="col">날짜</th><th scope="col" class="r">수량</th><th scope="col" class="r">가격</th><th scope="col" class="r">금액</th></tr></thead><tbody>${top.map((x) => `<tr data-d="${x.d}"><td><span class="sidec ${x.side === "sell" ? "s" : "b"}">${x.side === "sell" ? "매도" : "매수"}</span></td><td class="n">${ymd(x.d)}</td><td class="r n">${x.side === "sell" ? M : "+"}${qtyf(Math.abs(x.qty), at)}</td><td class="r n">${x.px ? pxf(x.px, cur) + (x.px_kind === "close" ? " *" : "") : "—"}</td><td class="r n">${x.px ? manU(x.amt) : "—"}</td></tr>`).join("")}</tbody></table>${top.some((x) => x.px_kind === "close") ? `<p class="ov-note" style="margin-top:6px">* 그날 종가로 추정한 가격이다.</p>` : ""}` : `<p class="ov-empty">${pn} 매매 없음</p>`}`;
}

/* ── ?qa(04 §5.4 · 05 §5.4와 같은 항목) = core qaCore. extra(out, fail, Rc, inside) 는 화면별 검사 줄, 대비 표본은 window.QA_SAMPLES ── */
function qaCommon(extra) {
  const q = qaCore();
  if (extra) extra(q.out, q.fail, qaRect, qaInside);
  q.contrast(window.QA_SAMPLES || []);
  q.emit();
}
