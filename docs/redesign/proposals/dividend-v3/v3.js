// 제안 · 배당 v3 시안 — 막대(계좌별 누적, 받음 12 + 예상 3) · 지급 내역 히트맵 비교. build.mjs 가 v3.src.html 에 넣는다.
// URL: ?bar=1|2 · ?hm=a|b|c1|c2 · ?scope=all|ISA|BROKERAGE|PENSION_SAVINGS · ?tax=post · ?theme=dark
//      ?norm=all|row · ?scale=step|cont · ?ramp=ink|accent · ?ft(열 합계 줄) · ?sort=tot|freq|name · ?all(전 종목) · ?w=<카드 폭> · ?tip=hm:<행>:<달>|tr:<달>
const Q = new URLSearchParams(location.search);
const S = {
  bar: Q.get("bar") || "1", hm: Q.get("hm") || "b", scope: Q.get("scope") || "all", tax: Q.get("tax") || "pre",
  theme: Q.get("theme") || "light", norm: Q.get("norm") || "all", scale: Q.get("scale") || "step", ramp: Q.get("ramp") || "ink",
  ft: Q.has("ft"), sort: Q.get("sort") || "tot", all: Q.has("all"),
};
if (Q.get("w")) document.documentElement.style.setProperty("--cw", Q.get("w") + "px");
const ACC = [["ISA", "ISA", "a-isa"], ["BROKERAGE", "위탁", "a-invest"], ["PENSION_SAVINGS", "연금저축", "a-pension"], ["RETIREMENT", "퇴직연금", "a-retire"]];
const ACCN = Object.fromEntries(ACC.map(([k, n]) => [k, n]));
const nf = new Intl.NumberFormat("ko-KR");
const manK = (v) => (Math.abs(v) >= 1e4 ? `${nf.format(Math.round(v / 1e3) / 10)}만` : `${nf.format(Math.round(v))}원`);
const man1u = (v) => (v >= 1e4 ? `${(v / 1e4).toFixed(1)}만원` : `${nf.format(Math.round(v))}원`);
/** 좁은 칸 값(03 §5-4 예외): 1천 미만만 원, 나머지 0.1만 단위, 100만 이상 정수 만 */
const cellK = (v) => (v < 1000 ? `${nf.format(Math.round(v))}원` : v >= 1e6 ? `${Math.round(v / 1e4)}만` : `${(v / 1e4).toFixed(1)}만`);
const wonU = (v) => `${nf.format(Math.round(v))}원`;
const mlab = (m) => `${m.slice(2, 4)}년 ${+m.slice(5, 7)}월`;
const mhead = (m, i) => (i === 0 || m.endsWith("-01") ? `${m.slice(2, 4)}.${m.slice(5, 7)}` : `${+m.slice(5, 7)}월`);
const pctS = (a, b) => (b ? `${a >= b ? "+" : "−"}${Math.abs((a - b) / b * 100).toFixed(1)}%` : "—");
const FREQ = { 12: "월", 4: "분기", 2: "반기", 1: "연" };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const setQ = (k, v) => { const u = new URLSearchParams(location.search); if (v == null) u.delete(k); else u.set(k, v); location.search = u.toString(); };
document.documentElement.dataset.theme = S.theme;
const V = DATA.V[`${S.scope}.${S.tax}`];
const taxL = S.tax === "post" ? "세후" : "세전";

/* ── 조작 띠 ── */
function ctl() {
  const grp = (label, key, items, cur) => `<span class="g"><b>${label}</b>${items.map(([v, l]) => `<button aria-pressed="${String(cur) === String(v)}" data-k="${key}" data-v="${v}">${l}</button>`).join("")}</span>`;
  const el = document.getElementById("ctl");
  el.innerHTML = [
    grp("막대", "bar", [["1", "안 1 모두 쌓기"], ["2", "안 2 받음만 쌓기"]], S.bar),
    grp("지급 내역", "hm", [["a", "(a) 옛 구조"], ["b", "(b) 정비 고도화"], ["c1", "(c1) 칸 막대"], ["c2", "(c2) 버블"]], S.hm),
    grp("범위", "scope", [["all", "전체"], ["ISA", "ISA"], ["BROKERAGE", "위탁"], ["PENSION_SAVINGS", "연금저축"]], S.scope),
    grp("세금", "tax", [["pre", "세전"], ["post", "세후"]], S.tax),
    grp("테마", "theme", [["light", "라이트"], ["dark", "다크"]], S.theme),
    S.hm === "b" ? grp("정규화", "norm", [["all", "전체"], ["row", "행마다"]], S.norm) : "",
    S.hm === "b" ? grp("척도", "scale", [["step", "4단계"], ["cont", "연속"]], S.scale) : "",
    S.hm === "b" ? grp("램프", "ramp", [["ink", "무채"], ["accent", "청록"]], S.ramp) : "",
    S.hm !== "a" ? grp("정렬", "sort", [["tot", "합계"], ["freq", "주기"], ["name", "이름"]], S.sort) : "",
    S.hm !== "a" ? grp("열 합계", "ft", [["0", "없음"], ["1", "줄"]], S.ft ? "1" : "0") : "",
    S.hm !== "a" ? grp("행", "all", [["0", "상위 7"], ["1", "전 종목"]], S.all ? "1" : "0") : "",
  ].join("");
  el.onclick = (e) => {
    const b = e.target.closest("button"); if (!b) return;
    const { k, v } = b.dataset;
    if (k === "ft" || k === "all") setQ(k, v === "1" ? "" : null); else setQ(k, v);
  };
}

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

/* ── 1. 막대: 받음 12(이번 달 포함) + 예상 3 ── */
function drawTrend() {
  const el = document.getElementById("trend");
  const tr = V.trend, stack = S.scope === "all" ? ACC.filter(([k]) => tr.some((b) => (b.by[k] || 0) + (b.pby?.[k] || 0) > 0)) : null;
  const yr = DATA.asOf.slice(0, 4);
  const recvY = tr.filter((b) => b.kind !== "projected" && b.m.startsWith(yr)).reduce((a, b) => a + b.tot, 0);
  const fut = tr.filter((b) => b.kind === "projected"), futSum = fut.reduce((a, b) => a + b.tot, 0);
  const ly = fut.map((b) => tr.find((x) => x.m === addM(b.m, -12))), lySum = ly.reduce((a, b) => a + (b ? b.tot : 0), 0);
  const futY = fut.filter((b) => b.m.startsWith(yr)).reduce((a, b) => a + b.tot, 0);
  const lgd = stack
    ? stack.map(([, n, c]) => `<span><i class="sw" style="background:var(--${c})"></i>${n}</span>`).join("") + (S.bar === "1" ? `<span><i class="sw sw-expn"></i>예상(옅은 면)</span>` : `<span><i class="sw sw-exp"></i>예상</span>`)
    : `<span><i class="sw" style="background:var(--accent-fill)"></i>받음</span><span><i class="sw sw-exp"></i>예상</span>`;
  el.innerHTML = `<div class="ch"><h2>배당 추이</h2><span class="sub num">${tr[0].m.slice(2, 4)}.${tr[0].m.slice(5)}–${tr.at(-1).m.slice(2, 4)}.${tr.at(-1).m.slice(5)} · ${taxL}</span>
    <span class="lgd">${lgd}<span><i class="sw sw-gh"></i>1년 전 같은 달</span></span></div>
    <div class="sum">
      <div><span class="k">올해 받음</span><span class="v"><b class="num">${manK(recvY)}</b><span class="num">1–${+DATA.asOf.slice(5, 7)}월</span></span></div>
      <div><span class="k">올해 예상</span><span class="v"><b class="num">${manK(recvY + futY)}</b><span class="num">예상 ${manK(futY)} 포함</span></span></div>
      <div><span class="k">다음 3개월 예상</span><span class="v"><b class="num">${manK(futSum)}</b><span class="num">작년 같은 3개월 ${manK(lySum)} 대비 ${pctS(futSum, lySum)}</span></span></div>
    </div><div id="plot"></div>`;
  const host = el.querySelector("#plot"), W = host.clientWidth, H = 184, L = 44, TT = 18, B = 20, PH = H - TT - B, n = tr.length;
  const val = (b) => b.tot + (b.pend || 0);
  const ghost = (b) => (b.kind === "projected" ? tr.find((x) => x.m === addM(b.m, -12))?.tot ?? null : null);
  const max = Math.max(1, ...tr.map(val), ...tr.map((b) => ghost(b) || 0));
  const step = [1, 2, 2.5, 5].map((m) => m * 10 ** Math.floor(Math.log10(max / 3))).find((s) => s >= max / 3) || 10 ** Math.ceil(Math.log10(max / 3));
  let top = Math.ceil(max / step) * step; if (max > top * (1 - 16 / PH)) top = max / (1 - 16 / PH);
  const y = (v) => TT + PH - (v / top) * PH, band = (W - L) / n, bw = Math.min(28, band * 0.56);
  const ci = tr.findIndex((b) => b.kind === "current");
  let g = "";
  for (let v = 0; v <= top + 0.5; v += step) g += `<line class="${v ? "gl" : "g0"}" x1="${L}" x2="${W}" y1="${y(v)}" y2="${y(v)}"/><text class="ax" x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${v ? manK(v) : "0"}</text>`;
  const dx = L + band * (ci + 1);
  g += `<line class="sep" x1="${dx}" x2="${dx}" y1="${TT - 14}" y2="${TT + PH}"/><text class="axu" x="${dx - 6}" y="${TT - 6}" text-anchor="end">받음</text><text class="axu" x="${dx + 6}" y="${TT - 6}">예상</text>`;
  const iR = tr.reduce((a, b, i) => (b.kind !== "projected" && val(b) > val(tr[a]) ? i : a), 0);
  const iP = tr.reduce((a, b, i) => (b.kind === "projected" && (a < 0 || val(b) > val(tr[a])) ? i : a), -1);
  tr.forEach((b, i) => {
    const X = L + band * i + (band - bw) / 2, proj = b.kind === "projected";
    let s = `<g class="col" data-i="${i}"><rect class="hit" x="${L + band * i}" y="${TT - 2}" width="${band}" height="${PH + 2}"/>`;
    if (stack) {
      // 아래 → 위 ISA · 위탁 · 연금저축 · 퇴직연금, 조각 사이 1px surface 틈(회색조 · 색각 구분 보조)
      let base = y(0);
      const seg = (v, fill, exp) => {
        if (!(v > 0)) return;
        const h = (v / top) * PH, top_ = base - h;
        s += `<rect x="${X}" y="${top_}" width="${bw}" height="${Math.max(1, h - 1)}" style="fill:${fill}"/>`;
        base = top_;
      };
      const expFill = (c) => (S.bar === "1" ? `color-mix(in srgb,var(--${c}) 28%,var(--surface))` : "var(--series-expected)");
      if (proj && S.bar === "2") { seg(b.tot, "var(--series-expected)"); }
      else stack.forEach(([k, , c]) => seg(b.by[k] || 0, proj ? expFill(c) : `var(--${c})`));
      if (b.pby) stack.forEach(([k, , c]) => seg(b.pby[k] || 0, expFill(c)));
      const vb = proj ? b.tot : b.pend || 0, vt = proj ? b.tot : val(b);
      if (vb > 0) {
        const yt = y(vt), hb = (vb / top) * PH;
        s += `<rect x="${X + 0.625}" y="${yt + 0.625}" width="${bw - 1.25}" height="${hb - 1.25}" fill="none" style="stroke:${S.bar === "1" ? "var(--body)" : "var(--series-expected-line)"};stroke-width:1.25"/>`;
      }
    } else {
      const t0 = b.tot, pend = proj ? 0 : b.pend || 0;
      if (proj) s += `<rect x="${X + 0.625}" y="${y(t0) + 0.625}" width="${bw - 1.25}" height="${Math.max(2, y(0) - y(t0)) - 0.625}" style="fill:var(--series-expected);stroke:var(--series-expected-line);stroke-width:1.25"/>`;
      else {
        if (t0 > 0) s += `<rect x="${X}" y="${y(t0)}" width="${bw}" height="${y(0) - y(t0)}" style="fill:var(--accent-fill)"/>`;
        if (pend > 0) s += `<rect x="${X + 0.625}" y="${y(t0 + pend) + 0.625}" width="${bw - 1.25}" height="${y(t0) - y(t0 + pend)}" style="fill:var(--series-expected);stroke:var(--series-expected-line);stroke-width:1.25"/>`;
      }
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
    const b = tr[i], proj = b.kind === "projected", v = val(b), gv = ghost(b);
    let h = T.head(mlab(b.m), proj ? `예상 · ${taxL}` : b.kind === "current" ? `이번 달 · ${taxL}` : taxL) + T.hero(v ? man1u(v) : "0원", proj ? "예상" : b.kind === "current" ? "이번 달" : "받음");
    if (S.scope === "all") ACC.forEach(([k, nm, c]) => { const a = (b.by[k] || 0) + (b.pby?.[k] || 0); if (a > 0) h += T.row(nm, `${manK(a)} · ${Math.round(a / v * 100)}%`, `var(--${c})`); });
    if (b.pend) h += T.row("남은 예정", manK(b.pend));
    if (gv != null) h += T.row("1년 전", `${manK(gv)} → ${manK(v)} · ${pctS(v, gv)}`);
    if (!proj && b.top?.length) h += T.row("가장 큰 지급", `${esc(b.top[0][0].slice(0, 12))} ${manK(b.top[0][1])}${b.top.length > 1 ? ` 외 ${b.top.length - 1}` : ""}`);
    h += T.note(proj ? "예상 = 지금 보유 수량 × 작년 같은 달 주당 배당(계좌별 같은 식). 1년 전과의 차이는 보유 수량 변화다." : "받은 날 기준이다.");
    return h;
  };
  host.onmousemove = (e) => { const gi = e.target.closest?.(".col"); host.querySelectorAll(".col.on").forEach((x) => x.classList.remove("on")); if (!gi) return hideTip(); gi.classList.add("on"); showTip(tipOf(+gi.dataset.i), gi.getBoundingClientRect()); };
  host.onmouseleave = () => { hideTip(); host.querySelectorAll(".col.on").forEach((x) => x.classList.remove("on")); };
  const tq = Q.get("tip"); if (tq?.startsWith("tr:")) { const i = +tq.slice(3), gi = host.querySelector(`.col[data-i="${i}"]`); gi.classList.add("on"); showTip(tipOf(i), gi.getBoundingClientRect()); }
}
function addM(m, k) { const [y, mo] = m.split("-").map(Number), t = y * 12 + mo - 1 + k; return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, "0")}`; }

/* ── 2. 지급 내역 ── */
function rowsOf() {
  const nP = V.months.length;
  let rows = V.rows.map((r) => ({ ...r }));
  const key = { tot: (a, b) => b.tot - a.tot, name: (a, b) => a.n.localeCompare(b.n, "ko"), freq: (a, b) => (b.ppy || 0) - (a.ppy || 0) || b.tot - a.tot }[S.sort];
  rows.sort(key);
  if (!S.all && rows.length > 8 && S.hm !== "a") {
    const rest = rows.slice(7);
    rows = rows.slice(0, 7);
    const cells = V.months.map((_, k) => [rest.reduce((a, r) => a + (r.cells[k][0] || 0), 0), null, 0, 1, null]);
    const fut = V.fut.map((_, j) => { const v = rest.reduce((a, r) => a + (r.fut[j]?.[0] || 0), 0); return v ? [v, "e", null] : null; });
    rows.push({ rest: true, n: `그 외 ${rest.length}종목`, members: rest, tot: rest.reduce((a, r) => a + r.tot, 0), cells, fut, trp: null });
  }
  return { rows, nP };
}
/** 단계 판정 — 전체 정규화 = 받은 칸 4분위 경계(V.q), 행마다 = 그 행 최대 대비 4등분 */
function stepOf(v, r) {
  if (!v) return 0;
  if (S.norm === "row") { const mx = Math.max(...r.cells.map((c) => c[0] || 0)); return Math.min(4, Math.max(1, Math.ceil((v / mx) * 4))); }
  const q = V.q; return v <= q[0] ? 1 : v <= q[1] ? 2 : v <= q[2] ? 3 : 4;
}
function contStyle(v, r) {
  const mx = S.norm === "row" ? Math.max(...r.cells.map((c) => c[0] || 0)) : V.max;
  const st = DATA.steps[S.ramp], p = st.lo + (st.hi - st.lo) * Math.min(1, v / mx);
  const flip = p >= st.flipAt[S.theme];
  return `background:color-mix(in srgb,var(--${S.ramp === "ink" ? "ink" : "accent"}) ${p.toFixed(1)}%,var(--surface));color:var(--${flip ? "on-accent" : "ink"})`;
}
function drawHist() {
  const el = document.getElementById("hist");
  const { rows, nP } = rowsOf(), months = [...V.months, ...V.fut], nC = S.hm === "a" ? nP : months.length;
  const W = el.clientWidth - 32;
  const NM = 150, TOT = S.hm === "a" ? 88 : 104;
  const cw = S.hm === "a" ? 72 : (W - NM - TOT - (nC + 3) * 2) / nC;
  const narrow = S.hm !== "a" && cw < 52;
  const rh = S.hm === "c2" ? 46 : 36;
  const totMax = Math.max(1, ...rows.filter((r) => !r.rest).map((r) => r.tot));
  const head = `<div class="ch"><h2>지급 내역</h2><span class="sub num">${mhead(V.months[0], 0)}–${V.months.at(-1).slice(2, 4)}.${V.months.at(-1).slice(5)} 받음${S.hm === "a" ? "" : ` · ${V.fut[0].slice(2, 4)}.${V.fut[0].slice(5)}–${V.fut.at(-1).slice(2, 4)}.${V.fut.at(-1).slice(5)} 예상`} · ${taxL} · 배당률 = 매입가 대비 연환산</span></div>`;
  let body = "";
  if (S.hm === "a") body = oldTable(nP, NM);
  else {
    const colg = `<colgroup><col style="width:${NM}px">${months.map(() => "<col>").join("")}<col style="width:${TOT}px"></colgroup>`;
    const th = `<thead><tr><th class="nm" scope="col">종목</th>${months.map((m, k) => `<th scope="col" data-mo="${k}" class="num${k >= nP ? " fut" : ""}${k === nP ? " bnd" : ""}">${mhead(m, k)}</th>`).join("")}<th class="tot" scope="col">12개월 합계</th></tr></thead>`;
    const tb = rows.map((r, ri) => {
      const cells = months.map((m, k) => cell(r, ri, k, nP, cw)).join("");
      const bar = r.rest ? "" : `<i style="width:${Math.max(2, (r.tot / totMax) * 40)}px"></i>`;
      return `<tr class="${r.rest ? "rest" : ""}"><th class="nm" scope="row" title="${esc(r.n)}">${esc(r.n.replace(/^VANGUARD /, ""))}${r.cur && r.cur !== "KRW" ? `<span class="tag">${r.cur}</span>` : ""}</th>${cells}
        <td class="tot"><div class="db"><span class="bx">${bar}<span class="a num">${manK(r.tot)}</span></span>${narrow || r.trp == null ? "" : `<span class="r num">${r.trp.toFixed(2)}%</span>`}</div></td></tr>`;
    }).join("");
    const ft = S.ft ? `<tfoot><tr><th class="nm" scope="row">월 합계</th>${months.map((m, k) => { const v = k < nP ? V.totals[k] : rows.reduce((a, r) => a + (r.fut[k - nP]?.[0] || 0), 0); return `<td class="num">${v ? cellK(v) : ""}</td>`; }).join("")}<td class="tot num">${manK(V.grand)}</td></tr></tfoot>` : "";
    body = `<div class="hm-wrap"><table class="hm${narrow ? " narrow" : ""}" style="--rh:${rh}px">${colg}${th}<tbody>${tb}</tbody>${ft}</table></div>${!S.all && V.rows.length > 8 ? `<button class="fold" onclick="setQ('all','')">전 종목 ${V.rows.length}</button>` : ""}`;
  }
  el.innerHTML = head + body + legend(narrow);
  bindHist(el, rows, nP, months);
}
function cell(r, ri, k, nP, cw) {
  const id = `data-c="${ri}:${k}"`;
  if (k >= nP) {
    const f = r.fut[k - nP];
    if (!f) return `<td><span class="c${r.rest || r.held ? " dot" : ""}" ${id}></span></td>`;
    return `<td${k === nP ? ' class="bnd"' : ""}><span class="c exp ${f[1]}" ${id}><span class="a num">${cellK(f[0])}</span><span class="r">${f[1] === "a" ? "공시" : "추정"}</span></span></td>`;
  }
  const [v, rate, up, held] = r.cells[k];
  if (!v) return `<td><span class="c${held ? " dot" : ""}" ${id}></span></td>`;
  const rt = rate == null ? "" : `${up ? "↑" : ""}${rate.toFixed(1)}%`;
  if (S.hm === "c1") {
    const w = Math.max(2, (v / V.max) * (cw - 12));
    return `<td><span class="c cb" ${id}><span class="a num">${cellK(v)}</span><span class="r num">${rt}</span><i class="bb" style="width:${w.toFixed(1)}px"></i></span></td>`;
  }
  if (S.hm === "c2") {
    const d = Math.max(4, Math.sqrt(v / V.max) * 20);
    return `<td><span class="c bu" ${id}><i class="o" style="width:${d.toFixed(1)}px;height:${d.toFixed(1)}px"></i><span class="a num">${cellK(v)}</span></span></td>`;
  }
  const sty = S.scale === "cont" ? contStyle(v, r) : "";
  const st = S.scale === "step" ? ` s${stepOf(v, r)}` : "";
  return `<td><span class="c hm-${S.ramp}${st}" style="${sty}" ${id}><span class="a num">${cellK(v)}</span><span class="r num">${rt}</span></span></td>`;
}
function oldTable(nP, NM) {
  // main 브랜치 src/cl/Dividend.jsx Heatmap 재현: 전 종목, 칸 2줄(원 단위 금액 + 배당률 1자리), 바탕 ink 4–16% 선형, ▲, 연 머리 줄, 월 합계 tfoot, 최소 폭 → 가로 스크롤
  const rows = V.rows.slice().sort((a, b) => b.tot - a.tot), months = V.months;
  const max = Math.max(1, ...rows.flatMap((r) => r.cells.map((c) => c[0] || 0)));
  const years = []; months.forEach((m) => { const y = m.slice(0, 4), l = years.at(-1); if (l && l.y === y) l.n++; else years.push({ y, n: 1 }); });
  const minW = 160 + 88 + months.length * 72 + (months.length + 3) * 3;
  const tb = rows.map((r, ri) => `<tr><th class="nm" scope="row">${esc(r.n.replace(/^VANGUARD /, ""))}</th>${r.cells.map((c, k) => {
    const [v, rate, up] = c;
    if (!v) return `<td><span class="c" data-c="${ri}:${k}"></span></td>`;
    return `<td><span class="c" data-c="${ri}:${k}" style="background:color-mix(in srgb,var(--ink) ${(4 + 12 * (v / max)).toFixed(1)}%,transparent)"><span class="a num">${up ? "▲" : ""}${nf.format(v)}</span><span class="r num">${rate == null ? "" : rate.toFixed(1) + "%"}</span></span></td>`;
  }).join("")}<td class="tot num" style="font-weight:600;color:var(--ink)">${nf.format(r.tot)}</td></tr>`).join("");
  return `<div class="hm-wrap"><table class="hm old" style="min-width:${minW}px;border-spacing:3px"><colgroup><col style="width:160px">${months.map(() => "<col>").join("")}<col style="width:88px"></colgroup>
    <thead>${years.length > 1 ? `<tr class="yr"><td></td>${years.map((g) => `<th colspan="${g.n}">${g.y}</th>`).join("")}<td></td></tr>` : ""}<tr><th class="nm">종목</th>${months.map((m) => `<th>${+m.slice(5, 7)}월</th>`).join("")}<th class="tot">합계</th></tr></thead>
    <tbody>${tb}</tbody><tfoot><tr><th class="nm">월 합계</th>${V.totals.map((v) => `<td class="num">${v ? nf.format(v) : ""}</td>`).join("")}<td class="tot num">${nf.format(V.grand)}</td></tr></tfoot></table></div>`;
}
function legend(narrow) {
  if (S.hm === "a") return `<div class="hlg"><span><i class="sw" style="background:color-mix(in srgb,var(--ink) 16%,transparent)"></i>진할수록 큰 금액</span><span><i class="sw" style="border:1px dashed var(--muted)"></i>예상</span><span>▲ 분배금 인상</span><span>빈 칸 지급 없음</span><span>원 단위 · 가로 스크롤(최소 폭 ${160 + 88 + 12 * 72 + 45}px)</span></div>`;
  const q = V.q, lab = [`~${cellK(q[0])}`, `~${cellK(q[1])}`, `~${cellK(q[2])}`, `${cellK(q[2])} 넘음`];
  let scale = "";
  if (S.hm === "b") {
    scale = S.norm === "row"
      ? `<span>칸 진하기 = 그 종목 최대 대비 <span class="ramp">${[1, 2, 3, 4].map((i) => `<i class="hm-${S.ramp} s${i}"></i>`).join("")}</span> ¼ · ½ · ¾ · 최대</span>`
      : S.scale === "cont" ? `<span>칸 진하기 = 금액(연속, 최대 ${cellK(V.max)})</span>`
        : `<span>지급 금액 <span class="ramp">${[1, 2, 3, 4].map((i) => `<i class="hm-${S.ramp} s${i}" title="${lab[i - 1]}"></i>`).join("")}</span><span class="num">${lab.join(" · ")}</span></span>`;
  } else if (S.hm === "c1") scale = `<span><i class="sw" style="background:var(--series-primary);height:3px"></i>칸 막대 = 금액(공통 축, 최대 ${cellK(V.max)})</span>`;
  else scale = `<span><i class="sw" style="background:var(--series-primary);border-radius:50%;width:10px"></i>원 넓이 = 금액(최대 ${cellK(V.max)})</span>`;
  return `<div class="hlg">${scale}<span><i class="sw sw-exp"></i>예상 · 공시</span><span><i class="sw sw-exp" style="border-style:dashed"></i>예상 · 추정</span><span>↑ 분배금 인상</span><span>· 지급 없음</span>${narrow || S.hm === "c2" ? "<span>배당률은 툴팁</span>" : ""}</div>`;
}
function bindHist(el, rows, nP, months) {
  const tipOf = (ri, k) => {
    const r = S.hm === "a" ? V.rows.slice().sort((a, b) => b.tot - a.tot)[ri] : rows[ri], m = months[k];
    if (r.rest) {
      const list = r.members.map((x) => [x, k < nP ? x.cells[k][0] || 0 : x.fut[k - nP]?.[0] || 0]).filter((x) => x[1]).sort((a, b) => b[1] - a[1]);
      const v = list.reduce((a, x) => a + x[1], 0);
      return T.head(r.n, mlab(m)) + T.hero(v ? man1u(v) : "지급 없음", v ? (k < nP ? taxL : "예상") : "") + list.slice(0, 3).map(([x, a]) => T.row(x.n, man1u(a))).join("") + (list.length > 3 ? T.note(`외 ${list.length - 3}종목`) : "");
    }
    if (k >= nP) {
      const f = r.fut[k - nP];
      if (!f) return T.head(r.n, mlab(m)) + T.hero(r.held ? "예상 없음" : "보유 안 함");
      const ly = r.cells[k - nP]; // ttm 기준 12개월 전 = 작년 같은 달
      return T.head(r.n, `${mlab(m)} · ${f[1] === "a" ? "공시" : "추정"}`) + T.hero(man1u(f[0]), `${taxL} · 예상`) + T.row("지급일", f[2] ? f[2].slice(5).replace("-", "/") : `${+m.slice(5, 7)}월 중`)
        + (ly?.[0] ? T.row("작년 같은 달", `${man1u(ly[0])}${ly[1] != null ? ` · ${ly[1].toFixed(2)}%` : ""}`) : "") + T.row("계좌", (r.sc || []).map((s) => ACCN[s]).join(" · ") || "—")
        + T.note(f[1] === "a" ? "공시된 주당 배당 × 지금 보유 수량이다. 예상 칸 배당률은 주당 배당이 응답에 없어 비운다." : "작년 같은 달 주당 배당 × 지금 보유 수량이다.");
    }
    const [v, rate, up, held, dps] = r.cells[k];
    if (!v) return T.head(r.n, mlab(m)) + T.hero(held ? "지급 없음" : "보유 안 함") + (held && r.ppy ? T.note(`${FREQ[r.ppy] || "불규칙"} 지급 종목이다.`) : "");
    let prev = 0; for (let j = k - 1; j >= 0; j--) if (r.cells[j][0]) { prev = r.cells[j][0]; break; }
    const dpsS = dps == null ? "—" : r.cur && r.cur !== "KRW" ? `$${dps.toFixed(2)}` : `${nf.format(dps)}원`;
    return T.head(r.n, mlab(m)) + T.hero(man1u(v), taxL) + T.row("배당률(연환산)", rate == null ? "—" : `${rate.toFixed(2)}%`) + T.row("주당 · 연 지급", `${dpsS} × ${r.ppy || "?"}회`)
      + T.row("직전 지급", prev ? `${man1u(prev)}${up ? " · ↑ 인상" : ""}` : "기간 안 첫 지급") + T.row("계좌", (r.sc || []).map((s) => ACCN[s]).join(" · ") || "—")
      + T.note("배당률 = 주당 배당 × 연 지급 횟수 ÷ 지금 주당 매입가(세전). 월 배당 종목과 분기 종목을 같은 잣대로 본다.");
  };
  el.onmousemove = (e) => { const c = e.target.closest?.("[data-c]"); if (!c) return hideTip(); const [ri, k] = c.dataset.c.split(":").map(Number); showTip(tipOf(ri, k), c.getBoundingClientRect()); };
  el.onmouseleave = hideTip;
  const tq = Q.get("tip"); if (tq?.startsWith("hm:")) { const [, ri, k] = tq.split(":"); const c = el.querySelector(`[data-c="${ri}:${k}"]`); if (c) { c.classList.add("kb"); showTip(tipOf(+ri, +k), c.getBoundingClientRect()); } }
}

/* ── 자체 검사(?qa 없이 늘) — 칸 글자 넘침 · 대비 미달 단계 ── */
function qa() {
  let over = 0;
  document.querySelectorAll(".hm .c .a,.hm .c .r,.hm .nm").forEach((x) => { if (x.offsetParent && x.scrollWidth > x.clientWidth + 1 && !x.classList.contains("nm")) over++; });
  const cardOver = [...document.querySelectorAll(".card")].filter((c) => c.scrollWidth > c.clientWidth + 1).length;
  const nmCut = [...document.querySelectorAll(".hm tbody .nm")].filter((x) => x.scrollWidth > x.clientWidth + 1).length;
  const cw = document.querySelector(".hm tbody td:nth-child(2)")?.getBoundingClientRect().width || 0;
  const res = `QA hm=${S.hm} bar=${S.bar} cellW=${cw.toFixed(1)} overflowText=${over} cardOverflowX=${cardOver} nameEllipsis=${nmCut}`;
  document.getElementById("qa").textContent = res;
  document.body.dataset.qa = res;
  console.log(res);
}
ctl(); drawTrend(); drawHist(); qa();
addEventListener("resize", () => { drawTrend(); drawHist(); qa(); });
