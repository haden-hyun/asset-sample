// 제안 · 배당 v4 시안 — 막대 팔레트 · 입체감 · 지급 내역 색 비교. build.mjs 가 v4.src.html 에 넣는다.
// URL: ?pal=cur|p1|p2|p3 · ?depth=flat|grad|round|both|gloss · ?hm=n|a|b|c · ?void=0|20|25|35|50 · ?scope= · ?tax=post
// ?ramp=acc|s|div(메인 색 · 상승 차분 · 트리맵) — 지급 내역은 받은 12개월만(예상 열 없음, 11 §8 #17)
//      ?theme=dark · ?sign=global · ?w=<카드 폭> · ?shot(조작 띠 숨김) · ?only=trend|hist · ?tip=hm:<행>:<달>
const Q = new URLSearchParams(location.search);
const S = {
  pal: Q.get("pal") || "p1", depth: Q.get("depth") || "both", hm: Q.get("hm") || "c", void: Q.get("void") ?? "25",
  ramp: Q.get("ramp") || "acc", scope: Q.get("scope") || "all", tax: Q.get("tax") || "pre", theme: Q.get("theme") || "light", sign: Q.get("sign") || "kr",
};
const root = document.documentElement;
root.dataset.theme = S.theme; root.dataset.sign = S.sign;
root.style.setProperty("--void-op", String(+S.void / 100));
if (Q.get("w")) root.style.setProperty("--cw", Q.get("w") + "px");
if (Q.has("shot")) document.body.classList.add("shot");
const ACC = [["ISA", "ISA"], ["BROKERAGE", "위탁"], ["PENSION_SAVINGS", "연금저축"], ["RETIREMENT", "퇴직연금"]];
const nf = new Intl.NumberFormat("ko-KR");
const manK = (v) => (Math.abs(v) >= 1e4 ? `${nf.format(Math.round(v / 1e3) / 10)}만` : `${nf.format(Math.round(v))}원`);
const man1u = (v) => (v >= 1e4 ? `${(v / 1e4).toFixed(1)}만원` : `${nf.format(Math.round(v))}원`);
const cellK = (v) => (v < 1000 ? `${nf.format(Math.round(v))}원` : v >= 1e6 ? `${Math.round(v / 1e4)}만` : `${(v / 1e4).toFixed(1)}만`);
const mlab = (m) => `${m.slice(2, 4)}년 ${+m.slice(5, 7)}월`;
const mhead = (m, i) => (i === 0 || m.endsWith("-01") ? `${m.slice(2, 4)}.${m.slice(5, 7)}` : `${+m.slice(5, 7)}월`);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const setQ = (k, v) => { const u = new URLSearchParams(location.search); if (v == null) u.delete(k); else u.set(k, v); location.search = u.toString(); };
const addM = (m, k) => { const [y, mo] = m.split("-").map(Number), t = y * 12 + mo - 1 + k; return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, "0")}`; };
const V = DATA.V[`${S.scope}.${S.tax}`];
const taxL = S.tax === "post" ? "세후" : "세전";
document.body.classList.add(`pal-${S.pal}`);

/* ── 조작 띠 ── */
(function ctl() {
  const grp = (label, key, items, cur) => `<span class="g"><b>${label}</b>${items.map(([v, l]) => `<button aria-pressed="${String(cur) === String(v)}" data-k="${key}" data-v="${v}">${l}</button>`).join("")}</span>`;
  const el = document.getElementById("ctl");
  el.innerHTML = [
    grp("막대 색", "pal", Object.entries(DATA.PAL).map(([k, n]) => [k, n.replace(/^안 /, "")]), S.pal),
    grp("입체", "depth", [["flat", "평면"], ["grad", "바탕 쪽 음영"], ["round", "둥근 윗변 · 틈"], ["both", "음영 + 둥근"], ["gloss", "광택(기각 참고)"]], S.depth),
    grp("지급 내역", "hm", [["n", "현행 무채"], ["a", "(a) 단색 4단계"], ["b", "(b) 증감 색"], ["c", "(c) 단색 + 증감 칩"]], S.hm),
    S.hm !== "n" ? grp("램프", "ramp", [["acc", "메인 색(청록)"], ["s", "상승 차분"], ["div", "상승 트리맵"]], S.ramp) : "",
    grp("빈 칸 빗금", "void", [["0", "없음"], ["20", "20%"], ["25", "25%"], ["35", "35%"], ["50", "50%"]], S.void),
    grp("범위", "scope", [["all", "전체"], ["ISA", "ISA"], ["BROKERAGE", "위탁"], ["PENSION_SAVINGS", "연금저축"]], S.scope),
    grp("테마", "theme", [["light", "라이트"], ["dark", "다크"]], S.theme),
    grp("상승색", "sign", [["kr", "kr 빨강"], ["global", "global 초록"]], S.sign),
  ].join("");
  el.onclick = (e) => { const b = e.target.closest("button"); if (b) setQ(b.dataset.k, b.dataset.v); };
})();

/* ── 툴팁 ── */
const tipEl = document.getElementById("tip");
function showTip(html, rect) {
  tipEl.innerHTML = html; tipEl.hidden = false;
  const w = tipEl.offsetWidth, h = tipEl.offsetHeight;
  let x = rect.right + 8; if (x + w > innerWidth - 8) x = rect.left - 8 - w;
  let y = rect.top; if (y + h > innerHeight - 8) y = innerHeight - 8 - h;
  tipEl.style.left = Math.max(8, x) + "px"; tipEl.style.top = Math.max(8, y) + "px";
}
const hideTip = () => { tipEl.hidden = true; };
const T = {
  head: (t, chip) => `<div class="th"><span>${esc(t)}</span>${chip ? `<span class="chip">${esc(chip)}</span>` : ""}</div>`,
  hero: (v, side) => `<div class="hero num">${v}${side ? `<small>${esc(side)}</small>` : ""}</div>`,
  row: (k, v, sw) => `<div class="r"><span>${sw ? `<i class="sw" style="background:${sw}"></i>` : ""}${esc(k)}</span><span class="num">${v}</span></div>`,
  note: (t) => `<div class="note">${esc(t)}</div>`,
};

/* ── 1. 막대(받음 12 + 예상 3, 전체면 계좌별 누적) ── */
function drawTrend() {
  const el = document.getElementById("trend");
  const tr = V.trend, stack = S.scope === "all" ? ACC.map((a, i) => [...a, `var(--b${i})`]).filter(([k]) => tr.some((b) => (b.by[k] || 0) + (b.pby?.[k] || 0) > 0)) : null;
  const lgd = (stack ? stack.map(([, n, c]) => `<span><i class="sw" style="background:${c}"></i>${n}</span>`).join("") : `<span><i class="sw" style="background:var(--accent-fill)"></i>받음</span>`)
    + `<span><i class="sw sw-expn"></i>예상(옅은 면)</span><span><i class="sw sw-gh"></i>1년 전 같은 달</span>`;
  const dl = { flat: "평면", grad: "바탕 쪽 음영", round: "둥근 윗변 · 틈", both: "음영 + 둥근", gloss: "광택(기각 참고)" }[S.depth];
  el.innerHTML = `<div class="ch"><h2>배당 추이</h2><span class="sub num">${tr[0].m.slice(2, 4)}.${tr[0].m.slice(5)}–${tr.at(-1).m.slice(2, 4)}.${tr.at(-1).m.slice(5)} · ${taxL}</span><span class="tag-v">${esc(DATA.PAL[S.pal])} · ${dl}</span><span class="lgd">${lgd}</span></div><div id="plot"></div>`;
  const host = el.querySelector("#plot"), W = host.clientWidth, H = 200, L = 44, TT = 22, B = 20, PH = H - TT - B, n = tr.length;
  const val = (b) => b.tot + (b.pend || 0);
  const ghost = (b) => (b.kind === "projected" ? tr.find((x) => x.m === addM(b.m, -12))?.tot ?? null : null);
  const max = Math.max(1, ...tr.map(val), ...tr.map((b) => ghost(b) || 0));
  const step = [1, 2, 2.5, 5].map((m) => m * 10 ** Math.floor(Math.log10(max / 3))).find((s) => s >= max / 3) || 10 ** Math.ceil(Math.log10(max / 3));
  let top = Math.ceil(max / step) * step; if (max > top * (1 - 16 / PH)) top = max / (1 - 16 / PH);
  const y = (v) => TT + PH - (v / top) * PH, band = (W - L) / n, bw = Math.min(28, band * 0.56);
  const ci = tr.findIndex((b) => b.kind === "current");
  const dark = S.theme === "dark", grad = S.depth === "grad" || S.depth === "both", round = S.depth === "round" || S.depth === "both", gloss = S.depth === "gloss";
  const GAP = round ? 2 : 1, RAD = 3;
  // 바탕 쪽 음영: 라이트 = 위 0 → 아래 ink 14%(바닥이 어두워짐), 다크 = 위 ink 12% → 아래 0(윗면이 빛을 받음). 두 경우 모두 값 가장자리(윗변) 대비는 그대로이거나 오른다
  let g = `<defs><linearGradient id="shade" x1="0" y1="0" x2="0" y2="1">${dark ? `<stop offset="0" stop-color="var(--ink)" stop-opacity=".12"/><stop offset="1" stop-color="var(--ink)" stop-opacity="0"/>` : `<stop offset="0" stop-color="var(--ink)" stop-opacity="0"/><stop offset="1" stop-color="var(--ink)" stop-opacity=".14"/>`}</linearGradient>
    <linearGradient id="gloss" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="var(--surface)" stop-opacity=".26"/><stop offset=".5" stop-color="var(--surface)" stop-opacity=".26"/><stop offset=".5" stop-color="var(--surface)" stop-opacity="0"/></linearGradient></defs>`;
  for (let v = 0; v <= top + 0.5; v += step) g += `<line class="${v ? "gl" : "g0"}" x1="${L}" x2="${W}" y1="${y(v)}" y2="${y(v)}"/><text class="ax" x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${v ? manK(v) : "0"}</text>`;
  const dx = L + band * (ci + 1);
  g += `<line class="sep" x1="${dx}" x2="${dx}" y1="${TT - 16}" y2="${TT + PH}"/><text class="ax" x="${dx - 6}" y="${TT - 8}" text-anchor="end">받음</text><text class="ax" x="${dx + 6}" y="${TT - 8}">예상</text>`;
  const iR = tr.reduce((a, b, i) => (b.kind !== "projected" && val(b) > val(tr[a]) ? i : a), 0);
  const iP = tr.reduce((a, b, i) => (b.kind === "projected" && (a < 0 || val(b) > val(tr[a])) ? i : a), -1);
  // 윗모서리만 둥근 사각형(값 = 평평한 윗변 높이 그대로, 모서리는 막대 안쪽으로 깎임)
  const rr = (x, yt, w, h, r) => (r && h > r ? `M${x},${yt + h}V${yt + r}Q${x},${yt} ${x + r},${yt}H${x + w - r}Q${x + w},${yt} ${x + w},${yt + r}V${yt + h}Z` : `M${x},${yt}h${w}v${h}h${-w}Z`);
  tr.forEach((b, i) => {
    const X = L + band * i + (band - bw) / 2, proj = b.kind === "projected";
    let s = `<g class="col" data-i="${i}"><rect class="hit" x="${L + band * i}" y="${TT - 2}" width="${band}" height="${PH + 2}"/>`;
    const segs = [];
    if (stack) {
      stack.forEach(([k, , c]) => { const v = b.by[k] || 0; if (v > 0) segs.push({ v, fill: proj ? `color-mix(in srgb,${c} 28%,var(--surface))` : c, exp: proj }); });
      if (b.pby) stack.forEach(([k, , c]) => { const v = b.pby[k] || 0; if (v > 0) segs.push({ v, fill: `color-mix(in srgb,${c} 28%,var(--surface))`, exp: true }); });
    } else {
      if (b.tot > 0) segs.push({ v: b.tot, fill: proj ? "var(--series-expected)" : "var(--accent-fill)", exp: proj });
      if (!proj && b.pend > 0) segs.push({ v: b.pend, fill: "var(--series-expected)", exp: true });
    }
    let base = y(0), recvTop = null;
    segs.forEach((sg, j) => {
      const h = (sg.v / top) * PH, yt = base - h, last = j === segs.length - 1;
      const hh = Math.max(1, h - (j ? GAP : 0));
      s += `<path d="${rr(X, yt, bw, hh, round && last ? RAD : 0)}" style="fill:${sg.fill}"/>`;
      if (!sg.exp) recvTop = yt;
      base = yt;
    });
    // 음영 · 광택은 받은 조각에만(예상 옅은 면은 평면 유지 — 받음/예상 구분을 흐리지 않게)
    if (recvTop != null && (grad || gloss)) {
      const lastRecv = segs.filter((x) => !x.exp).length === segs.length;
      s += `<path d="${rr(X, recvTop, bw, y(0) - recvTop, round && lastRecv ? RAD : 0)}" fill="url(#${gloss ? "gloss" : "shade"})"/>`;
      if (gloss) s += `<rect x="${X}" y="${recvTop}" width="${bw}" height="1" style="fill:var(--surface);opacity:.22"/>`;
    }
    const expV = proj ? b.tot : b.pend || 0;
    if (expV > 0) {
      const yt = y(proj ? b.tot : val(b)), hb = (expV / top) * PH;
      s += `<path d="${rr(X + 0.625, yt + 0.625, bw - 1.25, hb - 1.25, round ? RAD - 0.5 : 0)}" fill="none" style="stroke:var(--body);stroke-width:1.25"/>`;
    }
    const gv = ghost(b);
    if (gv) s += `<line class="gh" x1="${X - 3}" x2="${X + bw + 3}" y1="${y(gv)}" y2="${y(gv)}"/>`;
    if (i === iR || i === iP) s += `<text class="${i === iR ? "vl" : "vlm"}" x="${X + bw / 2}" y="${Math.min(y(val(b)), gv ? y(gv) : 1e9) - 6}" text-anchor="middle">${manK(val(b))}</text>`;
    const mo = +b.m.slice(5, 7);
    if (band >= 34 || mo % 2 === 1) s += `<text class="ax" x="${X + bw / 2}" y="${H - 4}" text-anchor="middle">${mo === 1 ? `${b.m.slice(2, 4)}년 1월` : `${mo}월`}</text>`;
    g += s + "</g>";
  });
  host.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="배당 추이 ${taxL}, 받음 12개월과 예상 3개월${stack ? ", 계좌별 쌓기" : ""}">${g}</svg>`;
  const tipOf = (i) => {
    const b = tr[i], proj = b.kind === "projected", v = val(b);
    let h = T.head(mlab(b.m), proj ? `예상 · ${taxL}` : taxL) + T.hero(v ? man1u(v) : "0원", proj ? "예상" : "받음");
    if (stack) stack.forEach(([k, nm, c]) => { const a = (b.by[k] || 0) + (b.pby?.[k] || 0); if (a > 0) h += T.row(nm, `${manK(a)} · ${Math.round((a / v) * 100)}%`, c); });
    return h;
  };
  host.onmousemove = (e) => { const gi = e.target.closest?.(".col"); host.querySelectorAll(".col.on").forEach((x) => x.classList.remove("on")); if (!gi) return hideTip(); gi.classList.add("on"); showTip(tipOf(+gi.dataset.i), gi.getBoundingClientRect()); };
  host.onmouseleave = () => { hideTip(); host.querySelectorAll(".col.on").forEach((x) => x.classList.remove("on")); };
}

/* ── 2. 지급 내역 ── */
function rowsOf() {
  let rows = V.rows.map((r) => ({ ...r })).sort((a, b) => b.tot - a.tot);
  if (rows.length > 8) {
    const rest = rows.slice(7);
    rows = rows.slice(0, 7);
    const cells = V.months.map((_, k) => [rest.reduce((a, r) => a + (r.cells[k][0] || 0), 0), null, null, 1, null, null]);
    rows.push({ rest: true, n: `그 외 ${rest.length}종목`, members: rest, tot: rest.reduce((a, r) => a + r.tot, 0), cells, trp: null, held: true });
  }
  return rows;
}
const stepOf = (v) => { const q = V.q; return v <= q[0] ? 1 : v <= q[1] ? 2 : v <= q[2] ? 3 : 4; };
const sfx = () => (S.ramp === "div" ? "" : "-s");
/** 칸 면 클래스: n = 무채, a · c = 단색 4단계(메인 색 또는 상승색), b = 증감 방향 색상(상승 · 하락 · 무채) × 금액 단계 */
const mono = () => (S.ramp === "acc" ? "acc" : "rise" + sfx());
const rampOf = (dir) => (S.hm === "n" ? "n" : S.hm === "b" ? (dir === 1 ? "rise" : dir === -1 ? "fall" : "neu") + sfx() : mono());
function cell(r, ri, k) {
  const id = `data-c="${ri}:${k}"`;
  const [v, rate, dir, held] = r.cells[k];
  if (!v) return `<td><span class="c${held ? " void" : ""}${held && S.void === "0" ? " dot" : ""}" ${id}></span></td>`;
  let mark = "";
  if (S.hm === "c" && dir) mark = `<i class="dir ${dir > 0 ? "up" : "dn"}" aria-label="${dir > 0 ? "인상" : "인하"}">${dir > 0 ? "↑" : "↓"}</i>`;
  else if (dir === 1) mark = "↑"; else if (dir === -1 && S.hm !== "n") mark = "↓";
  const rt = rate == null ? "" : `${mark}${rate.toFixed(1)}%`;
  return `<td><span class="c hm-${rampOf(dir)} s${stepOf(v)}" ${id}><span class="a num">${cellK(v)}</span><span class="r num">${rt}</span></span></td>`;
}
function drawHist() {
  const el = document.getElementById("hist");
  const rows = rowsOf(), months = V.months; // 받은 12개월만(예상 열 없음)
  const totMax = Math.max(1, ...rows.filter((r) => !r.rest).map((r) => r.tot));
  const hl = { n: "현행 무채 4단계", a: "(a) 단색 4단계", b: "(b) 증감 색", c: "(c) 단색 + 증감 칩" }[S.hm] + (S.hm === "n" || S.hm === "b" ? "" : { acc: " · 메인 색", s: " · 상승 차분", div: " · 상승 트리맵" }[S.ramp]);
  const head = `<div class="ch"><h2>지급 내역</h2><span class="sub num">${mhead(V.months[0], 0)}–${V.months.at(-1).slice(2, 4)}.${V.months.at(-1).slice(5)} 받음 · ${taxL}</span><span class="tag-v">${hl} · 빈 칸 ${S.void === "0" ? "점" : `빗금 ${S.void}%`}</span></div>`;
  const colg = `<colgroup><col style="width:150px">${months.map(() => "<col>").join("")}<col style="width:104px"></colgroup>`;
  const th = `<thead><tr><th class="nm" scope="col">종목</th>${months.map((m, k) => `<th scope="col" class="num">${mhead(m, k)}</th>`).join("")}<th class="tot" scope="col">12개월 합계</th></tr></thead>`;
  const tb = rows.map((r, ri) => `<tr class="${r.rest ? "rest" : ""}"><th class="nm" scope="row" title="${esc(r.n)}">${esc(r.n.replace(/^VANGUARD /, ""))}${r.cur && r.cur !== "KRW" ? `<span class="tag">${r.cur}</span>` : ""}</th>${months.map((m, k) => cell(r, ri, k)).join("")}
    <td class="tot"><div class="db"><span class="bx">${r.rest ? "" : `<i style="width:${Math.max(2, (r.tot / totMax) * 40)}px"></i>`}<span class="a num">${manK(r.tot)}</span></span>${r.trp == null ? "" : `<span class="r num">${r.trp.toFixed(2)}%</span>`}</div></td></tr>`).join("");
  el.innerHTML = head + `<table class="hm">${colg}${th}<tbody>${tb}</tbody></table>` + legend();
  const tipOf = (ri, k) => {
    const r = rows[ri], m = months[k];
    const [v, rate, dir, held, dps, adir] = r.cells[k];
    if (!v) return T.head(r.n, mlab(m)) + T.hero(held ? "지급 없음" : "보유 안 함");
    const dl = (d) => (d === 1 ? "↑ 인상" : d === -1 ? "↓ 인하" : d === 0 ? "같음" : "기간 안 첫 지급");
    return T.head(r.n, mlab(m)) + T.hero(man1u(v), taxL) + T.row("배당률(연환산)", rate == null ? "—" : `${rate.toFixed(2)}%`)
      + (r.rest ? "" : T.row("주당 배당 · 직전 대비", `${dps == null ? "—" : r.cur !== "KRW" ? `$${dps.toFixed(2)}` : `${nf.format(dps)}원`} · ${dl(dir)}`) + T.row("금액 · 직전 대비", dl(adir)));
  };
  el.onmousemove = (e) => { const c = e.target.closest?.("[data-c]"); if (!c) return hideTip(); const [ri, k] = c.dataset.c.split(":").map(Number); showTip(tipOf(ri, k), c.getBoundingClientRect()); };
  el.onmouseleave = hideTip;
  const tq = Q.get("tip"); if (tq?.startsWith("hm:")) { const [, ri, k] = tq.split(":"); const c = el.querySelector(`[data-c="${ri}:${k}"]`); if (c) { c.classList.add("kb"); showTip(tipOf(+ri, +k), c.getBoundingClientRect()); } }
}
function legend() {
  const q = V.q, lab = [`~${cellK(q[0])}`, `~${cellK(q[1])}`, `~${cellK(q[2])}`, `${cellK(q[2])} 넘음`];
  const ramp = (r) => `<span class="ramp">${[1, 2, 3, 4].map((i) => `<i class="hm-${r} s${i}"></i>`).join("")}</span>`;
  const up = S.sign === "kr" ? "빨강" : "초록";
  let scale;
  if (S.hm === "b") scale = `<span>인상 ${ramp("rise" + sfx())}</span><span>인하 ${ramp("fall" + sfx())}</span><span>같음 · 첫 지급 ${ramp("neu" + sfx())}</span><span class="num">진하기 = 금액 ${lab.join(" · ")}</span>`;
  else scale = `<span>지급 금액 ${ramp(S.hm === "n" ? "n" : mono())}</span><span class="num">${lab.join(" · ")}</span>`;
  const dirL = S.hm === "c" ? `<span><i class="dir up">↑</i><i class="dir dn">↓</i> 주당 배당 직전 대비</span>` : S.hm === "b" ? "" : `<span>↑ 분배금 인상</span>`;
  return `<div class="hlg">${scale}${dirL}<span>${S.void === "0" ? "·" : `<i class="sw sw-void"></i>`} 지급 없음</span><span>빈 칸 보유 안 함</span>${S.hm !== "n" && (S.hm === "b" || S.ramp !== "acc") ? `<span>상승색 ${up}(표시 설정)</span>` : ""}</div>`;
}

/* ── 자체 검사 — 칸 글자 넘침 · 카드 가로 넘침 ── */
function qa() {
  let over = 0;
  document.querySelectorAll(".hm .c .a,.hm .c .r").forEach((x) => { if (x.offsetParent && x.scrollWidth > x.clientWidth + 1) over++; });
  const cardOver = [...document.querySelectorAll(".card")].filter((c) => c.scrollWidth > c.clientWidth + 1).length;
  const cw = document.querySelector(".hm tbody td:nth-child(2)")?.getBoundingClientRect().width || 0;
  const res = `QA pal=${S.pal} depth=${S.depth} hm=${S.hm} cellW=${cw.toFixed(1)} overflowText=${over} cardOverflowX=${cardOver}`;
  document.getElementById("qa").textContent = res;
  document.body.dataset.qa = res;
  console.log(res);
}
const only = Q.get("only");
if (only !== "hist") drawTrend(); else document.getElementById("trend").remove();
if (only !== "trend") drawHist(); else document.getElementById("hist").remove();
qa();
