/* ══ 화면 묶음 plan — 계획 4화면 13 · 14 · 15 · 16 (구 allocation/plan.common.html <script>). 공용(툴팁 4단 · tipShow · 연동 · 용어 버튼 · A/B · ?qa)은 kit/core.js ══ */
const { intent, place } = HVK; // src/cl/tip.js 그대로(HOVER 표 · 시간 판정 · 위치) — 셸이 kit/tip.js 사본으로 넣는다

/* ── 표기 (03 §5-4) ── */
const fT = (v) => (Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)) : (Math.round(v * 10) / 10).toFixed(1)) + "%"; // 목표 비중 30% · 32.5%
const p1 = (v) => (Math.round(v * 10) / 10).toFixed(1) + "%"; // 현재 비중 41.5%
const pp1 = (v) => { const r = Math.round(v * 10) / 10; return (r ? sgn(r) : "") + Math.abs(r).toFixed(1) + "%p"; };
const manS = (v) => (Math.round(v / 1e3) === 0 ? "0" : man1(v)); // 부호 금액(만 소수 1자리), 0이면 부호 없는 0
const manA = (v) => (Math.round(Math.abs(v) / 1e3) === 0 ? "0" : manU(v)); // 부호 없는 금액
const ymdhm = (s) => `${s.slice(2, 4)}.${s.slice(5, 7)}.${s.slice(8, 10)}${s.length > 10 ? " " + s.slice(11, 16) : ""}`;
const CK = '<svg class="ck" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'; // 성공 표시(✓ 글자 대신 SVG, 03 §2-1)
const NOW_T = "14:05"; // [시안] 저장 시각 예시(기준일 + 고정 시각, 캡처가 매번 같게)

/* ── 묶음(02 §3.2): ?scope= → 화면 목록 → 스마트 기본값(범위 밖이 있는 첫 관리 묶음 → 첫 관리 묶음) ── */
const ORDER = DATA.order;
const outOf = (c) => DATA.sc[c].cats.filter((x) => !x.in).length;
const smartScope = () => ORDER.find((c) => outOf(c)) || ORDER[0];
let SCOPE = ORDER.includes(Q.get("scope")) ? Q.get("scope") : smartScope();
const S = () => DATA.sc[SCOPE];
/** 헤더 묶음 칸(H-R1). guard() 가 거짓이면 바꾸지 않는다(목표 설정 X-09) */
function scopePills(on, guard) {
  const host = $("#scopeP");
  if (!host) return;
  host.innerHTML = ORDER.map((c) => `<button type="button" data-k="${c}" aria-pressed="${c === SCOPE}">${DATA.sc[c].n}</button>`).join("");
  host.onclick = async (e) => {
    const b = e.target.closest("button");
    if (!b || b.dataset.k === SCOPE) return;
    if (guard && !(await guard())) return;
    SCOPE = b.dataset.k;
    host.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x === b));
    const u = new URL(location.href); u.searchParams.set("scope", SCOPE); history.replaceState(null, "", u);
    on(SCOPE);
  };
}
/* ── 목표(13 §1.3): 관리 묶음 카드 5장 · 목표 없음 줄 · 헤더 부제 · 보기 ↔ 편집 전환 버튼 — 보기 · 편집 시안 공용 ── */
const ev = (s) => s.total + s.cash; // 묶음 평가 = 비중 분모 + 대기 현금(현행 Status ev 와 같다)
/** 카드 5장 = 묶음 선택(두 상태 모두, 헤더 묶음 칸 없음). guard() 가 거짓이면 바꾸지 않는다(편집 X-09) */
function goalCards(on, guard) {
  $("#scs").innerHTML = ORDER.map((c) => {
    const s = DATA.sc[c], o = outOf(c);
    return `<button type="button" class="sc-card" data-k="${c}" aria-pressed="${c === SCOPE}" aria-label="${s.n} ${won(ev(s))}원, ${o ? `범위 밖 ${o}` : "범위 안"}, 카테고리 ${s.cats.length}">
      <span class="sc-top"><b>${s.n}</b><span class="sc-st${o ? " o" : ""}">${o ? `<span class="g" aria-hidden="true">◆</span> 범위 밖 ${o}` : `<span class="g okg" aria-hidden="true">●</span> 범위 안`}</span></span>
      <span class="sc-v">${manU(ev(s)).replace("만", "")}<span class="u">만</span></span>
      <span class="sc-s">카테고리 ${s.cats.length}${s.cash ? ` · 대기 현금 ${manU(s.cash)}` : ""}</span></button>`;
  }).join("");
  $("#scs").onclick = async (e) => {
    const b = e.target.closest(".sc-card"); if (!b || b.dataset.k === SCOPE) return;
    if (guard && !(await guard())) return;
    SCOPE = b.dataset.k;
    $("#scs").querySelectorAll(".sc-card").forEach((x) => x.setAttribute("aria-pressed", x === b));
    const u = new URL(location.href); u.searchParams.set("scope", SCOPE); history.replaceState(null, "", u);
    goalSwitchHref(); on(SCOPE);
  };
}

function drawFree() {
  const f = DATA.free;
  if (!f.length) { $("#free").hidden = true; return; }
  $("#free").innerHTML = `목표 없음 ${f.length} · ${f.map((x) => `${x.n} <b>${manU(x.total)}</b>`).join(" · ")} · 합계 <b>${manU(f.reduce((a, x) => a + x.total, 0))}</b>`;
}

/** 헤더 부제 A-12 `묶음 n · 범위 밖 n`(편집이면 꼬리 `편집 중`) + 헤더 오른쪽 전환 버튼 하나(보기 `편집` ↔ 편집 `보기`, 최소 폭 64). 하위 탭 · 세그먼트가 아니다 */
function goalHead(edit, guard) {
  const outTotal = ORDER.filter((c) => outOf(c)).length;
  $("#asof").insertAdjacentHTML("afterend", `<span class="hsub" id="hsub">· 묶음 ${ORDER.length} · 범위 밖 ${outTotal}${edit ? " · 편집 중" : ""}</span>`);
  const hr = $(".hr");
  if (!hr) return;
  hr.innerHTML = `<a class="btn gh mode-sw" id="modeSw" data-edit="${edit ? 1 : 0}">${edit ? "보기" : "편집"}</a>`;
  goalSwitchHref();
  if (guard) $("#modeSw").addEventListener("click", async (e) => { if (!(await guard())) e.preventDefault(); });
}
/** 전환 버튼 · 3.2 CTA `목표 편집`이 선택 묶음을 넘긴다(?scope=). 시안끼리 실제로 옮겨 간다(assets/allocation.html ↔ allocation-settings.html) */
function goalSwitchHref() {
  const sw = $("#modeSw"); if (!sw) return;
  const keep = new URLSearchParams(); keep.set("scope", SCOPE); for (const k of ["theme", "sign", "rail"]) if (Q.has(k)) keep.set(k, Q.get(k));
  sw.href = `${sw.dataset.edit === "1" ? "allocation.html" : "allocation-settings.html"}?${keep}`.replace(/=(?=&|$)/g, "");
  const cta = $("#goSet"); if (cta) cta.onclick = () => { location.href = `allocation-settings.html?${keep}`.replace(/=(?=&|$)/g, ""); };
}
/** 허용 범위(band_rule 5/25): 목표의 25%와 5%p 중 작은 값 */
const bandOf = (tgt) => Math.min(5, tgt * 0.25);

/** 밴드 막대(03 §4-3): 허용 범위 띠 · 목표 눈금 · 지금 ◆(범위 밖) 또는 ● */
const tBand = (cur, tg, bd) => { const top = Math.max(cur, tg + bd, 1) * 1.25, F = (v) => Math.max(0, Math.min(100, (v / top) * 100)); const o = Math.abs(cur - tg) > bd + 1e-9; return `<span class="t-band"><span class="bg"></span><span class="ok" style="left:${F(tg - bd)}%;width:${F(tg + bd) - F(tg - bd)}%"></span><span class="tg" style="left:${F(tg)}%"></span><span class="cur g" style="left:${F(cur)}%;${o ? "" : "color:var(--tooltip-fg)"}">${o ? "◆" : "●"}</span></span>`; };
/** 미니 덤벨: 편차 축(0 = 목표), 허용 띠, ● 지금 → ○ 이후 */
const tDb = (now, after, bd) => { const D = Math.max(Math.abs(now), Math.abs(after), bd) * 1.2 || 1, X = (v) => ((v + D) / (2 * D)) * 100; const a = Math.min(X(now), X(after)), b = Math.max(X(now), X(after)); return `<span class="t-db"><i class="tr"></i><i class="bd" style="left:${X(-bd)}%;width:${X(bd) - X(-bd)}%"></i><i class="t0" style="left:50%"></i><i class="ln" style="left:${a}%;width:${b - a}%"></i><i class="nw" style="left:${X(now)}%"></i><i class="af" style="left:${X(after)}%"></i></span>`; };

/**
 * 행 마크 호스트(hover D): 포인터 = intent("mark") 머무름 200ms · 이웃 즉시 · 100ms 유예, 키보드 = 포커스 0ms · ←/→ · Home/End · Esc.
 * o = { rows: () => 행 요소 배열, tip(i) → html, wide, mode(기본 "below" — 다른 카드를 가리지 않게 마크 아래), anchor(행) → 자리 요소, say(i), link(i), unlink() }
 */
function markRows(host, o) {
  host.tabIndex = 0; host.setAttribute("aria-describedby", "tip");
  let ki = -1;
  const rowAt = (x, y) => { const el = document.elementFromPoint(x, y)?.closest("[data-i]"); return el && host.contains(el) ? +el.dataset.i : null; };
  const api = intent(host, "mark", {
    group: host,
    at: (x, y) => rowAt(x, y),
    open(i) { const r = o.rows()[i]; if (!r) return; r.classList.add("hl"); tipShow(o.tip(i), (o.anchor ? o.anchor(r) : r).getBoundingClientRect(), o.mode || "below", o.wide); if (o.say) live.textContent = o.say(i); },
    close() { o.rows().forEach((r) => r.classList.remove("hl")); tipHide(); unlinkAll(); o.unlink && o.unlink(); },
    link(i) { o.link && o.link(i); },
    unlink() { unlinkAll(); o.unlink && o.unlink(); },
  });
  const go = (i) => { const n = o.rows().length; if (!n) return; ki = (i + n) % n; o.rows().forEach((r) => r.classList.remove("hl")); api.show(ki, "key"); };
  host.onkeydown = (e) => {
    if (e.target !== host) return; // 호스트 안 입력칸(스테퍼)의 화살표는 그 칸이 쓴다
    const n = o.rows().length;
    if (["ArrowRight", "ArrowDown"].includes(e.key)) { go(ki + 1); e.preventDefault(); }
    else if (["ArrowLeft", "ArrowUp"].includes(e.key)) { go(ki - 1); e.preventDefault(); }
    else if (e.key === "Home" || e.key === "End") { e.preventDefault(); go(e.key === "Home" ? 0 : n - 1); }
    else if (e.key === "Escape") api.hide("esc");
  };
  host.onfocus = (e) => { if (e && e.target && e.target !== host) return; if (host.matches(":focus-visible") || Q.get("focus")) go(Math.max(ki, 0)); };
  host.onblur = (e) => { if (e && e.target && e.target !== host) return; api.hide("blur"); };
  return api;
}
const GLOSS = {
  band: ["허용 범위", "목표 비중에서 벗어나도 되는 폭. 목표의 25%와 5%p 중 작은 값이다(5/25). 벗어나면 범위 밖이다."],
  cash: ["대기 현금", "계좌에 남은 RP · 예수금. 목표 비중 계산에서 빠지고 납입 · 리밸런싱 금액에 쓸 수 있다."],
};
function bindInfo(root = document) { root.querySelectorAll(".it[data-gl]").forEach((b) => { const [t, d] = GLOSS[b.dataset.gl]; bindTerm(b, t, d); }); } // 용어 버튼 = 클릭 토글팁(06 P-tip)
const info = (k) => termBtn(GLOSS[k][0], ` data-gl="${k}"`);

/* ── 계산 결과 부품(A-05 납입 · A-06 리밸런싱) ── */
/** p = 계산 응답(plans[scope][key]), sc = 묶음 상세 → 행 모델 */
function resultModel(p, sc) {
  const T2 = p.total + p.buy + p.sell; // 매매 뒤 묶음 평가(매도는 음수)
  return sc.cats.map((c, i) => {
    const x = p.cats.find((y) => y.id === c.id) || { a: 0, prods: [] };
    const after = T2 ? ((c.amt + x.a) / T2) * 100 : 0;
    const now = c.cur - c.tgt, aft = after - c.tgt;
    return { i, n: c.n, tgt: c.tgt, cur: c.cur, amt: c.amt, band: c.band, a: x.a, after, now, aft, outNow: !c.in, outAfter: Math.abs(aft) > c.band + 1e-9, prods: x.prods };
  });
}
const niceD = (v) => [1, 2, 3, 5, 8, 10, 15, 20, 30, 50, 100].find((s) => s >= v) || 100;
/**
 * 그리기. host = .rs 자리. o = { mode:"C"|"R", hA(높이 식 A = 종목 접힘), saveMsg, onSave, tax, title }
 * 반환 { rows } — hover 등록은 호출한 쪽이 markRows 로 한다
 */
function drawResult(host, p, sc, o) {
  const M2 = resultModel(p, sc);
  const ab = M2.map((r) => Math.abs(r.a)), mxB = Math.max(0, ...M2.map((r) => r.a)), mxS = Math.max(0, ...M2.map((r) => -r.a));
  const D = niceD(Math.max(...M2.map((r) => Math.max(Math.abs(r.now), Math.abs(r.aft), r.band))) * 1.1);
  host.innerHTML = `
    <div class="rs-g host" id="rsG" role="img" aria-label="${esc(o.aria)}">
      <div class="rs-h" aria-hidden="true"><span>카테고리</span><span class="rs-ha"></span><span class="rs-hd"></span></div>
      ${M2.map((r) => `<div class="rs-r${r.outNow ? " o" : ""}" data-i="${r.i}"><span class="rs-n">${r.outNow ? '<span class="g" aria-hidden="true">◆</span>' : ""}<span style="overflow:hidden;text-overflow:ellipsis">${esc(r.n)}</span></span><span class="rs-a"></span><span class="rs-d"></span></div>`).join("")}
    </div>
    <div class="rs-sum" id="rsSum"></div>
    <table class="tbl rs-t" id="rsT"></table>
    ${o.tax ? `<div class="rs-tax"><span class="tag">세금</span><p>${o.tax}</p></div>` : ""}
    <div class="rs-save"><span class="sv-msg" id="rsMsg" role="status"></span><button type="button" class="btn ac" id="rsSave">계획 저장</button></div>`;
  // 금액 발산(왼쪽 매도 · 오른쪽 매수, 0축 위치 = 매도·매수 최대 비율). 라벨 칸 64 를 끝에 둔다
  const colA = host.querySelector(".rs-r .rs-a"), WA = colA.getBoundingClientRect().width, LW = 64;
  const hasS = mxS > 0, hasB = mxB > 0, U = Math.max(10, WA - LW * ((hasS ? 1 : 0) + (hasB ? 1 : 0) || 1)), den = mxS + mxB || 1;
  const zx = (hasS ? LW : 0) + U * (mxS / den);
  host.querySelector(".rs-ha").innerHTML = `${hasS ? `<span class="ax" style="left:0">매도</span>` : ""}<span class="ax" style="left:${zx}px;transform:translateX(${hasS && hasB ? "-50%" : hasS ? "-100%" : "0"})">${hasS && hasB ? "0" : hasB ? "0 · 매수 →" : "← 매도 · 0"}</span>${hasB && hasS ? `<span class="ax" style="right:0">매수</span>` : ""}`;
  host.querySelectorAll(".rs-r").forEach((row, k) => {
    const r = M2[k], el = row.querySelector(".rs-a"), w = (Math.abs(r.a) / den) * U, z0 = Math.round(Math.abs(r.a) / 1e3) === 0;
    let h = `<i class="z" style="left:${zx - 0.5}px"></i>`;
    if (z0) h += `<span class="lb z0" style="left:${zx + 5}px">0</span>`;
    else if (r.a > 0) h += `<i class="bar b" style="left:${zx}px;width:${Math.max(2, w)}px"></i><span class="lb" style="left:${zx + Math.max(2, w) + 4}px">매수 ${manU(r.a)}</span>`;
    else h += `<i class="bar s" style="left:${zx - Math.max(2, w)}px;width:${Math.max(2, w)}px"></i><span class="lb" style="right:${WA - (zx - Math.max(2, w) - 4)}px">매도 ${manU(r.a)}</span>`;
    el.innerHTML = h;
    // 편차 덤벨(0 = 목표, 허용 띠, ● 지금 → ○ 이후, 범위 밖 ◆ + 점선 간격)
    const d = row.querySelector(".rs-d"), WD = d.getBoundingClientRect().width, X = (v) => ((Math.max(-D, Math.min(D, v)) + D) / (2 * D)) * WD;
    const a = Math.min(X(r.now), X(r.aft)), b = Math.max(X(r.now), X(r.aft)), same = Math.abs(r.now - r.aft) < 0.05;
    let g = `<i class="tr"></i><i class="bd" style="left:${X(-r.band)}px;width:${X(r.band) - X(-r.band)}px"></i><i class="t0" style="left:${X(0)}px"></i>`;
    if (r.outNow) { const edge = r.now > 0 ? X(r.band) : X(-r.band); g += `<i class="gp" style="left:${Math.min(edge, X(r.now))}px;width:${Math.abs(X(r.now) - edge)}px"></i>`; }
    if (!same) g += `<i class="ln" style="left:${a}px;width:${b - a}px"></i>`;
    g += r.outNow ? `<i class="nw o g" style="left:${X(r.now)}px" aria-hidden="true">◆</i>` : `<i class="nw" style="left:${X(r.now)}px"></i>`;
    g += `<i class="af${same ? " same" : ""}" style="left:${X(r.aft)}px"></i>`;
    d.innerHTML = g;
  });
  const hd = host.querySelector(".rs-hd"), WD0 = host.querySelector(".rs-r .rs-d").getBoundingClientRect().width;
  hd.innerHTML = `<span class="ax" style="left:0">${M}${D}%p</span><span class="ax" style="left:${WD0 / 2}px;transform:translateX(-50%)">목표</span><span class="ax" style="right:0">+${D}%p</span>`;
  // 합계 줄
  host.querySelector("#rsSum").innerHTML = `<span>매수 합계 <b>${manA(p.buy)}</b></span><span>매도 합계 <b>${manA(p.sell)}</b></span>${p.ext > 0 ? `<span>필요한 입금 <b>${manA(p.ext)}</b></span>` : ""}${o.mode === "R" ? `<span>범위 밖 <b>${p.breach}</b></span>` : ""}<span style="margin-left:auto">● 지금 · ○ 이후 · 띠 허용 범위</span>`;
  // 표: 카테고리 · 현재 · 매매 · 이후 · 목표 · 종목
  const T = host.querySelector("#rsT");
  const prodRow = (q) => { const [nm, side, amt, qty, unit, frac, held, cap, left] = q; const per = qty ? Math.abs(amt / qty) : 0; const qs = frac ? Math.abs(qty).toFixed(4).replace(/0+$/, "").replace(/\.$/, "") : nf.format(Math.abs(qty));
    const act = side === "HOLD" || !qty ? `<span class="mu">1주 미만</span>` : `${side === "SELL" ? "매도" : "매수"} ${qs}주`;
    return `<tr class="sub-r"><td colspan="2"><span class="pn">${esc(nm)}${cap ? '<span class="tg">보유 한도</span>' : ""}</span></td><td class="tx">${act}</td><td>${per ? "1주 " + manU(per) : ""}</td><td>${Math.abs(left) >= 1e3 ? "남는 금액 " + manU(left) : ""}</td><td>${qty ? manU(amt) : ""}</td></tr>`; };
  const body = M2.map((r) => {
    const tr = Math.round(Math.abs(r.a) / 1e3) === 0 ? `<td class="mu">0</td>` : `<td>${r.a > 0 ? "매수" : "매도"} ${manU(r.a)}</td>`;
    const np = r.prods.length;
    const btn = o.hA ? (np ? `<button type="button" class="xb" aria-expanded="false" data-x="${r.i}">종목 ${np}${chevD}</button>` : `<span class="mu" style="font-size:12px">—</span>`) : `<span class="mu" style="font-size:12px;font-family:var(--f-ui)">종목 ${np}</span>`;
    const sub = r.prods.map(prodRow).join("");
    return `<tbody data-c="${r.i}"><tr data-i="${r.i}"><td>${r.outNow ? '<span class="g warn" aria-label="범위 밖">◆</span> ' : ""}${esc(r.n)}</td><td>${p1(r.cur)}</td>${tr}<td>${r.outAfter ? '<span class="g warn" aria-label="범위 밖">◆</span> ' : ""}${p1(r.after)}</td><td class="mu">${fT(r.tgt)}</td><td>${btn}</td></tr></tbody><tbody class="subs" data-s="${r.i}"${o.hA ? " hidden" : ""}>${sub}</tbody>`;
  }).join("");
  T.innerHTML = `<colgroup><col><col style="width:13%"><col style="width:20%"><col style="width:15%"><col style="width:11%"><col style="width:14%"></colgroup><thead><tr><th>카테고리</th><th>현재</th><th>매매</th><th>이후</th><th>목표</th><th>종목</th></tr></thead>${body}`;
  // 종목 펼침: 행 버튼 .xb + (카드 머리에 #rsAll 이 있으면) 모두 펼치기/접기. 납입만 #rsAll 을 둔다
  const card = host.closest(".card"), all = card.querySelector("#rsAll"), xs = [...T.querySelectorAll(".xb")];
  const setX = (b, op) => { b.setAttribute("aria-expanded", op); T.querySelector(`[data-s="${b.dataset.x}"]`).hidden = !op; };
  const sync = () => {
    card.classList.toggle("grown", xs.some((b) => b.getAttribute("aria-expanded") === "true"));
    if (!all) return;
    const on = xs.length > 0 && xs.every((b) => b.getAttribute("aria-expanded") === "true");
    all.hidden = !xs.length; all.setAttribute("aria-expanded", on); all.textContent = on ? "종목 모두 접기" : "종목 모두 펼치기";
  };
  T.onclick = (e) => { const b = e.target.closest(".xb"); if (!b) return; setX(b, b.getAttribute("aria-expanded") !== "true"); sync(); };
  if (all) all.onclick = () => { const op = all.getAttribute("aria-expanded") !== "true"; xs.forEach((b) => setX(b, op)); sync(); };
  sync();
  host.querySelector("#rsMsg").innerHTML = o.saveMsg;
  host.querySelector("#rsSave").onclick = o.onSave;
  return { M2 };
}
/** 결과 행 툴팁(틀 B 300 고정, 03 §4-8 A-05 · A-06) */
function resultTip(r, mode) {
  const act = Math.round(Math.abs(r.a) / 1e3) === 0 ? "매매 없음" : `${r.a > 0 ? "매수" : "매도"} ${manU(r.a)}원`;
  const chip = r.outNow ? "◆ 범위 밖" : "● 범위 안";
  const tail = r.outAfter ? `<span class="g warn" aria-hidden="true">◆</span> 이후에도 범위 밖이다. 허용 ±${fT(r.band).replace("%", "%p")}.` : `<span class="g okg" aria-hidden="true">●</span> 이후 범위 안이다. 허용 ±${fT(r.band).replace("%", "%p")}.`;
  return tH(esc(r.n), chip) + tV(act, "", "") + tR("편차", tDb(r.now, r.aft, r.band), `${pp1(r.now).replace("%p", "")} → ${pp1(r.aft)}`) + tR("비중", "", `${p1(r.cur)} → ${p1(r.after)}`) + tR("금액", "", `${manU(r.amt)} → ${manU(r.amt + r.a)}`) + tN(tail);
}
const resultSay = (r) => `${r.n}, ${Math.round(Math.abs(r.a) / 1e3) === 0 ? "매매 없음" : `${r.a > 0 ? "매수" : "매도"} ${won(r.a)}원`}, 비중 ${p1(r.cur)}에서 ${p1(r.after)}로, 목표 ${fT(r.tgt)}, 이후 ${r.outAfter ? "범위 밖" : "범위 안"}`;
/** 결과 부품 hover 등록 — 그래프 행 ↔ 같은 표 행 동시 강조(03 §4-8 '같은 행 금액 막대 · 덤벨 동시 강조') */
function bindResult(M2) {
  const g = $("#rsG"), T = $("#rsT");
  markRows(g, {
    rows: () => [...g.querySelectorAll(".rs-r")],
    tip: (i) => resultTip(M2[i]), wide: true, anchor: (r) => r.querySelector(".rs-d"), say: (i) => resultSay(M2[i]),
    link: (i) => { g.classList.add("hv-dim"); g.querySelector(`.rs-r[data-i="${i}"]`)?.classList.add("hv-me"); T.querySelector(`tr[data-i="${i}"]`)?.classList.add("hl"); },
    unlink: () => { g.classList.remove("hv-dim"); g.querySelectorAll(".hv-me").forEach((e) => e.classList.remove("hv-me")); T.querySelectorAll("tr.hl").forEach((e) => e.classList.remove("hl")); },
  });
}

/* ── 지난 계획(A-07): 최근 20 ── */
function drawHist(host, rows, fresh) {
  if (!rows.length) { host.innerHTML = `<div class="empty"><b>저장한 계획 없음</b><span>계획을 저장하면 맨 위에 쌓인다.</span><button type="button" class="btn-g" id="toPlan">배분 계산으로</button></div>`; host.querySelector("#toPlan").onclick = () => { const t = $("#plan") || $("#opt"); t.scrollIntoView({ block: "start" }); t.querySelector("input")?.focus({ preventScroll: true }); }; return; }
  host.innerHTML = `<table class="tbl"><colgroup><col style="width:22%"><col style="width:14%"><col><col><col><col style="width:12%"></colgroup><thead><tr><th>저장 시각</th><th>방식</th><th>넣은 금액</th><th>매수</th><th>매도</th><th>범위 밖</th></tr></thead><tbody>${rows.slice(0, 20).map((r, i) => `<tr class="${fresh && i === 0 ? "new" : ""}"><td class="tx">${ymdhm(r.d)}</td><td class="tx" style="font-family:var(--f-ui)">${r.mode === "REBALANCE" ? "리밸런싱" : "납입"}</td><td>${manA(r.inp)}</td><td>${manA(r.buy)}</td><td>${manA(r.sell)}</td><td>${r.mode === "REBALANCE" ? r.breach : "—"}</td></tr>`).join("")}</tbody></table>`;
}

/* ── 계산 화면 공용(납입 2.2 · 리밸런싱 1.2 + 지난 계획) ── */
const HA = Q.get("h") !== "b";   // [시안] 높이 식 A(종목 접힘 · 카테고리 수로 높이 고정, 기본) · B(종목 모두 펼침 · 가변)
const FITA = Q.get("fit") !== "b"; // [시안] 입력 카드 높이 A(결과 카드 행 높이에 맞춤, 기본) · B(내용 높이)
const HIST = JSON.parse(JSON.stringify(DATA.hist)); // 저장 성공 시 맨 위에 새 행(02 §3.4)
let PSAVE = "idle", PCUR = null;  // idle · saving · saved · fail
/** 결과 카드 높이 식 A(01 §4.2 #29 제안): 위 16 + 머리 24 + 8 + 그래프 26(n+1) + 합계 줄 30 + 표 12 + 28(n+1) + 표 선 3 [+ 세금 줄 30 + 실행 뒤 쏠림 줄 44] + 저장 줄 44 + 아래 16
 *  = 153 + 54(n+1) [+ 74]. n = 카테고리 수(2 → 315 · 4 → 423 · 6 → 531 · 8 → 639, 리밸런싱 +74 — 16 §3.3) */
const planH = (n, mode) => 153 + 54 * (n + 1) + (mode === "R" ? 30 + 44 : 0);
function saveMsg(o) {
  return PSAVE === "saving" ? "<b>저장 중</b>"
    : PSAVE === "saved" ? `${CK}<b>저장됨</b> · ${md(DATA.asOf)} ${NOW_T} · 지난 계획 맨 위`
    : PSAVE === "fail" ? '<b>저장 실패</b> · 서버 응답 503 · 요청 ID req_2b7d91'
    : `${md(DATA.asOf)} 종가 기준 계산 · 저장 전`;
}
function syncSave() {
  const m = $("#rsMsg"), b = $("#rsSave"); if (!m) return;
  m.innerHTML = saveMsg(); m.classList.toggle("bad", PSAVE === "fail");
  b.disabled = PSAVE === "saving" || PSAVE === "saved";
  b.textContent = PSAVE === "saving" ? "저장 중" : PSAVE === "saved" ? "저장됨" : PSAVE === "fail" ? "다시 시도" : "계획 저장";
}
/** o = { mode:"C"|"R", key, sub, tax, inp(넣은 금액) } */
function drawPlan(o) {
  PCUR = o;
  const card = $("#resCard"), host = $("#rs"), p = DATA.plans[SCOPE][o.key], n = S().cats.length;
  $("#resSub").textContent = o.sub;
  card.classList.remove("grown"); $("#rsAll")?.setAttribute("hidden", "");
  card.style.height = HA ? planH(n, o.mode) + "px" : "";
  if (!p) { host.innerHTML = `<div class="rs-empty" style="height:${planH(n, o.mode) - 64}px"><b>배분 결과 없음</b><span>금액을 넣고 계산하면 카테고리별 매매 금액이 나온다.</span></div>`; return; }
  const aria = `${S().n} ${o.mode === "C" ? "납입 배분" : "리밸런싱"} 결과, 카테고리 ${n}개, 매수 합계 ${won(p.buy)}원, 매도 합계 ${won(p.sell)}원. 화살표로 카테고리를 읽는다`;
  const r = drawResult(host, p, S(), { mode: o.mode, hA: HA, tax: o.tax, aria, saveMsg: "", onSave: () => savePlan(o, p) });
  bindResult(r.M2); syncSave();
  if (!p.trig && o.mode === "R") $("#rsSum").insertAdjacentHTML("afterbegin", '<span><span class="g okg" aria-hidden="true">●</span> 모두 범위 안 · 목표로 되돌릴 때의 계산</span>');
}
function savePlan(o, p) {
  if (PSAVE === "saving" || PSAVE === "saved") return;
  PSAVE = "saving"; syncSave();
  setTimeout(() => {
    PSAVE = ST === "fail" ? "fail" : "saved"; syncSave();
    if (PSAVE === "saved") { HIST[SCOPE].unshift({ d: `${DATA.asOf}T${NOW_T}:00`, mode: o.mode === "C" ? "CONTRIBUTE" : "REBALANCE", inp: o.inp, buy: p.buy, sell: p.sell, breach: p.breach }); drawHistCard(true); live.textContent = "계획 저장됨, 지난 계획 맨 위에 새 행"; }
    $("#rsSave").focus({ preventScroll: true });
  }, 600);
}
function drawHistCard(fresh) { $("#hsSub").textContent = `${S().n} · 최근 20`; drawHist($("#hs"), HIST[SCOPE], fresh); }
const toKey = (s) => +String(s).replace(/[^\d]/g, "") || 0;
const AMTS = (pref) => Object.keys(DATA.plans[SCOPE]).filter((k) => k.startsWith(pref)).map((k) => +k.slice(pref.length)).sort((a, b) => a - b);

/* ── 이탈 확인 O7(X-09, 06 §5.5): 첫 초점 = 머무르기, Esc = 머무르기, 뒤 inert ── */
function confirmLeave() {
  return new Promise((res) => {
    const op = document.activeElement;
    const sc = document.createElement("div"); sc.className = "ov-scrim"; sc.setAttribute("aria-hidden", "true");
    const el = document.createElement("div"); el.className = "ov-m"; el.setAttribute("role", "alertdialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-labelledby", "lvT"); el.setAttribute("aria-describedby", "lvD");
    el.innerHTML = `<h2 id="lvT">저장 안 한 변경</h2><p id="lvD">이동하면 바꾼 목표 비중이 사라진다.</p><div class="ov-btns"><button type="button" class="btn gh" data-a="0">머무르기</button><button type="button" class="btn" data-a="1">이동</button></div>`;
    $("#app").inert = true; document.body.append(sc, el); tipHide();
    dispatchEvent(new Event("cl:overlay"));
    const done = (v) => { el.remove(); sc.remove(); $("#app").inert = false; op?.focus?.({ preventScroll: true }); res(v); };
    el.onclick = (e) => { const a = e.target.closest("[data-a]"); if (a) done(a.dataset.a === "1"); };
    sc.onclick = () => done(false);
    el.onkeydown = (e) => { if (e.key === "Escape") { e.preventDefault(); done(false); } if (e.key === "Tab") { const b = [...el.querySelectorAll("button")]; const i = b.indexOf(document.activeElement); e.preventDefault(); b[(i + (e.shiftKey ? -1 : 1) + b.length) % b.length].focus(); } };
    el.querySelector('[data-a="0"]').focus();
  });
}

/* ── 공용 상태 블록 = core cardErr · shellLoading ── */
const errBlock = cardErr;
function loadingShell() { $("#grid").classList.add("is-loading"); shellLoading(); }

/* ── 셸 시작(성과 시안과 같은 순서) ── */
function bootShell() {
  setTheme(Q.get("theme") || "system");
  if (Q.get("sign")) setSign(Q.get("sign"));
  drawNav(); applyRail(); drawFoot();
  $("#asof").textContent = `${md(DATA.asOf)} 종가`;
  pills($("#thP"), [["system", "기기"], ["light", "라이트"], ["dark", "다크"]], themePref, setTheme);
  pills($("#sgP"), [["kr", "▲ 빨강"], ["global", "▲ 초록"]], html.dataset.sign, setSign);
  let rz; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { applyRail(); drawAll(); }, 120); });
}
function afterBoot() {
  if (Q.has("qa")) runQA();
  if (Q.get("focus")) { const h = $("#" + Q.get("focus")); if (h) { h.focus({ preventScroll: true }); if (tipEl.hidden && h.onfocus) h.onfocus(); for (let i = 1; i < (+Q.get("k") || 1); i++) h.onkeydown({ key: "ArrowRight", preventDefault() {} }); } }
}

/* ── 자기 검증(?qa) = core qaCore + 계획 부품(결과 · 트랙 · 결과 카드 높이) ── */
function runQA(extra) {
  const q = qaCore({ cards: ".card, .sc-card, .free", head: `scope=${SCOPE}` }), out = q.out, Rc = qaRect, inside = qaInside, over = qaOver;
  let bad = 0;
  // 결과 부품: 금액 라벨이 금액 칸 안 · 덤벨 표식이 편차 칸 안 · 축 글자끼리 안 겹침
  document.querySelectorAll(".rs-r").forEach((row) => {
    const a = Rc(row.querySelector(".rs-a")), d = Rc(row.querySelector(".rs-d"));
    row.querySelectorAll(".rs-a .lb, .rs-a .bar").forEach((l) => { if (!inside(Rc(l), a, 1)) { bad++; out.push(`FAIL 금액 라벨 칸 밖 '${l.textContent}' row ${row.dataset.i}`); } });
    row.querySelectorAll(".rs-d i").forEach((l) => { if (!inside(Rc(l), d, 7)) { bad++; out.push(`FAIL 덤벨 칸 밖 row ${row.dataset.i}`); } });
  });
  document.querySelectorAll(".rs-h").forEach((h) => { const ax = [...h.querySelectorAll(".ax")].map(Rc); ax.forEach((a, i) => ax.slice(i + 1).forEach((b) => { if (over(a, b)) { bad++; out.push("FAIL 결과 머리 축 글자 겹침"); } })); });
  // 트랙: 표식이 트랙 안
  document.querySelectorAll(".tk").forEach((t) => { const tr = Rc(t); t.querySelectorAll("i").forEach((m) => { if (!inside(Rc(m), tr, 8)) { bad++; out.push("FAIL 트랙 표식 밖"); } }); });
  // 결과 카드 높이 식 A: 고정 높이 = 내용 높이(스켈레톤 = 최종 높이, 02 §2.8)
  const rc = $("#resCard");
  if (rc && typeof HA !== "undefined" && HA && $("#rsT") && !rc.classList.contains("grown")) { const fixed = rc.getBoundingClientRect().height; rc.style.height = "auto"; rc.style.alignSelf = "start"; const nat = rc.getBoundingClientRect().height; rc.style.height = fixed + "px"; rc.style.alignSelf = ""; out.push(`result height A fixed=${Math.round(fixed)} natural=${Math.round(nat)} n=${S().cats.length}`); if (Math.abs(fixed - nat) > 1) { bad++; out.push("FAIL 결과 높이 식 ≠ 내용 높이"); } }
  q.add(bad);
  if (extra) q.add(extra(out, { Rc, inside, over }));
  // 대비 표본(렌더 computed color, 카드 면 대비)
  const samp = [["보조 글자", ".ch .sub", "color", 4.5], ["범위 밖 글자", ".warn-t", "color", 4.5], ["금액 라벨", ".rs-a .lb", "color", 4.5], ["매수 막대", ".rs-a .bar.b", "backgroundColor", 3], ["매도 막대", ".rs-a .bar.s", "backgroundColor", 3], ["0축", ".rs-a .z", "backgroundColor", 3], ["목표선", ".rs-d .t0", "backgroundColor", 3], ["지금 ●", ".rs-d .nw:not(.o)", "backgroundColor", 3], ["이후 ○", ".rs-d .af", "borderTopColor", 3], ["트랙 목표 눈금", ".tk .tg", "backgroundColor", 3], ["트랙 지금 ●", ".tk .now", "backgroundColor", 3], ["트랙 ◆", ".tk .out", "color", 3], ["축 글자", ".tkax", "color", 4.5], ["표 머리", ".tbl th", "color", 4.5]];
  q.contrast(samp);
  q.emit();
}
