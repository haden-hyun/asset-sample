// 입체감 시안 그리기 — build-depth.mjs 가 depth.html 에 인라인한다. 외부 의존 없음.
// 데이터는 시안 전용 고정값(합성). 화면 구조·색은 03 §1-6 · §3-3 규격을 줄여 옮겼다.
(function () {
  const OPTS = [
    { k: "A", t: "A · 현행 기준(평면)", d: "정본 03 그대로. 카드는 1px hair 테두리만, 그림자 없음. 막대·트리맵·선은 단색 평면. 떠 있는 면(툴팁)만 --shadow-pop." },
    { k: "B", t: "B · 카드 elevation만", d: "카드에 기존 토큰 --shadow-card(라이트 2겹 잉크 그림자, 다크 윗변 1px 하이라이트 + 검정 그림자)를 켠다. 데이터 마크는 A와 같다." },
    { k: "C", t: "C · B + 선 glow · 면 광택", d: "B에 더해 수익률 주선에 같은 색 3px glow, 막대·트리맵 칸·띠에 기존 --gloss 세로 그라데이션(위 → 60% 지점 투명)." },
    { k: "D", t: "D · B + 막대 윗변 하이라이트 · trough · 트리맵 inset", d: "B에 더해 굵기 8px 이상 막대에 윗변 1px 흰 하이라이트, 띠·트랙에 기존 --trough 오목 그림자, 트리맵 칸에 위 1px 밝게 · 아래 1px 어둡게 inset." },
    { k: "R", t: "R · 권장안(데이터 마크 평면 + 라이트 카드 접지 그림자 + 트랙 trough)", d: "데이터 마크(선·막대·트리맵·도넛)는 A와 같이 평면이다. 카드는 라이트에서만 아주 옅은 접지 그림자(--p-card-ground, 실측 대비 1.04), 다크는 그림자 없이 기존 tonal 면. 값이 없는 바탕 트랙(경고 기준 띠)에만 기존 --trough 오목 그림자." },
    { k: "X", t: "X · 반례: 3D 인코딩(원근 · 돌출)", d: "막대를 사선 투영으로 돌출하고 도넛을 기울였다. 같은 데이터인데 값 읽기가 틀어진다. 어떤 화면에도 쓰지 않는다." },
    { k: "DK1a", light: "R", h: "다크 모드 보완 · 카드 깊이 후보(DK). 왼쪽은 모두 라이트 R, 오른쪽 다크만 바뀐다. 데이터 마크는 모두 평면", t: "DK1a · 카드 면 한 단계 밝게(표면 밝기 단계)", d: "다크 --surface(카드 · 크롬) #111B1E → #142024(surface ↔ surface-2 oklab 중간). Material 다크 elevation · Apple elevated 배경과 같은 방식. 카드 위 글자 · 마크 대비가 함께 내려간다." },
    { k: "DK1b", light: "R", t: "DK1b · 바탕 한 단계 어둡게(카드 면 그대로)", d: "다크 --canvas #0A1214 → #060B0D. 카드 면 · 데이터 색은 바뀌지 않고 카드와 바탕의 명도 차만 커진다. Apple 'base는 더 어둡게, elevated는 더 밝게'의 base 쪽." },
    { k: "DK2", light: "R", t: "DK2 · 카드 윗변 1px 안쪽 하이라이트", d: "다크 카드에 inset 0 1px 0 rgba(255,255,255,.05). 위에서 빛이 닿는 모서리처럼 보인다. 카드 안쪽 여백 14px 안이라 데이터와 겹치지 않는다." },
    { k: "DK3", light: "R", t: "DK3 · 카드 테두리 대비 상향", d: "다크 --card-line을 --hair #1F2E31 → #2A3C40으로. 깊이라기보다 경계가 또렷해진다. 표 · 구분선의 --hair는 그대로 둔다." },
    { k: "DK4", light: "R", t: "DK4 · 큰 블러 어두운 그림자", d: "다크 카드에 0 2px 4px rgba(0,0,0,.5), 0 12px 28px −6px rgba(0,0,0,.85). 바탕이 이미 검정에 가까워 효과를 재 본다." },
    { k: "DK5", light: "R", t: "DK5 · 조합(DK1b + DK2) — 다크 권장 후보", d: "바탕 한 단계 어둡게(#060B0D) + 카드 윗변 하이라이트 .05. 카드 면 · 데이터 색 · 테두리는 현행 그대로다." },
  ];

  // ---- 데이터 (합성, 고정) ----
  let seed = 20261216; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  const LINE = []; { let v = 0; for (let i = 0; i < 120; i++) { v += (rnd() - 0.47) * 0.55; if (i === 40) v -= 2.2; LINE.push(+v.toFixed(2)); } }
  const FLOWS = [[320, -40], [180, 0], [260, -120], [90, -30], [400, -60], [150, -210], [220, -20], [310, -90], [120, 0], [280, -150], [200, -40], [350, -70]];
  const DV = [["가격", 412], ["환", -96], ["배당", 38], ["기타", 0]];
  const DONUT = [["국내 주식", 42, "--c1"], ["해외 주식", 31, "--c4"], ["채권", 15, "--c6"], ["현금성", 12, "--c5"]];
  // 트리맵: 미리 배치한 칸(%) — [x, y, w, h, 단계, 이름, 금액, %, 상위5]
  const TM_UP = [[0, 0, 58, 62, 4, "삼성전자", "+42만", "+6.1%", 1], [58, 0, 42, 62, 2, "기아", "+18만", "+2.4%", 1], [0, 62, 34, 38, 3, "", "", "+4.8%"], [34, 62, 33, 38, 1, "", "", "+1.1%"], [67, 62, 33, 38, 2, "", "", "+2.0%"]];
  const TM_DN = [[0, 0, 100, 48, 3, "카카오", "−21만", "−5.2%", 1], [0, 48, 55, 52, 1, "LG", "−8만", "−0.9%"], [55, 48, 45, 52, 4, "", "", "−7.7%"]];

  const css = (el, k) => getComputedStyle(el).getPropertyValue(k).trim();
  let uid = 0;

  function dvRows() {
    const max = Math.max(...DV.map((r) => Math.abs(r[1]))), neg = Math.max(0, ...DV.map((r) => -r[1])), pos = Math.max(0, ...DV.map((r) => r[1]));
    const z = (neg / (neg + pos)) * 100;
    return DV.map(([l, v]) => {
      const w = (Math.abs(v) / (neg + pos)) * 100, left = v >= 0 ? z : z - w;
      const cls = v > 0 ? "rise" : v < 0 ? "fall" : "";
      const bar = v === 0 ? `<i style="left:calc(${z}% - 1px);width:2px;background:var(--hair-strong)"></i>` : `<i style="left:${left}%;width:${w}%;background:var(${v > 0 ? "--bar-rise" : "--bar-fall"})"></i>`;
      return `<span class="lab">${l}</span><span class="tr" style="--z:${z}%">${bar}</span><span class="val num ${cls}">${v > 0 ? "▲ +" : v < 0 ? "▼ −" : ""}${Math.abs(v)}만</span>`;
    }).join("");
  }

  function lineSvg(W, H) {
    const id = ++uid, pad = { l: 34, r: 8, t: 8, b: 16 }, iw = W - pad.l - pad.r, ih = H - pad.t - pad.b;
    const mn = Math.min(...LINE, 0), mx = Math.max(...LINE, 0), x = (i) => pad.l + (i / (LINE.length - 1)) * iw, y = (v) => pad.t + ((mx - v) / (mx - mn)) * ih;
    const d = LINE.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");
    const area = `${d}L${x(LINE.length - 1)},${y(0)}L${x(0)},${y(0)}Z`;
    const y0 = y(0), ticks = [mn, 0, mx].map((v) => Math.round(v));
    const ex = LINE.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v * 0.82 + 0.3).toFixed(1)}`).join("");
    return `<svg width="${W}" height="${H}" aria-hidden="true">
      <defs><clipPath id="up${id}"><rect x="0" y="0" width="${W}" height="${y0}"/></clipPath><clipPath id="dn${id}"><rect x="0" y="${y0}" width="${W}" height="${H}"/></clipPath></defs>
      ${ticks.map((t) => `<text x="${pad.l - 6}" y="${y(t) + 3}" text-anchor="end">${t > 0 ? "+" : t < 0 ? "−" : ""}${Math.abs(t)}%</text>`).join("")}
      <path d="${area}" clip-path="url(#up${id})" style="fill:color-mix(in srgb,var(--rise) 12%,transparent)"/>
      <path d="${area}" clip-path="url(#dn${id})" style="fill:color-mix(in srgb,var(--fall) 12%,transparent)"/>
      <line x1="${pad.l}" x2="${W - pad.r}" y1="${y0}" y2="${y0}" style="stroke:var(--hair-strong)" />
      <path d="${ex}" fill="none" style="stroke:var(--muted);stroke-width:1.25;stroke-dasharray:6 3"/>
      <g class="ln-main" style="--glowc:var(--rise)"><path d="${d}" clip-path="url(#up${id})" fill="none" style="stroke:var(--rise);stroke-width:1.75"/></g>
      <g class="ln-main" style="--glowc:var(--fall)"><path d="${d}" clip-path="url(#dn${id})" fill="none" style="stroke:var(--fall);stroke-width:1.75"/></g>
      <line x1="${x(96)}" x2="${x(96)}" y1="${pad.t}" y2="${pad.t + ih}" style="stroke:var(--ink);stroke-width:1" />
      <circle cx="${x(96)}" cy="${y(LINE[96])}" r="3.5" style="fill:var(--ink);stroke:var(--surface);stroke-width:2"/>
    </svg>`;
  }

  function flowSvg(W, H, panel) {
    const id = ++uid, pad = { l: 4, r: 4, t: 6, b: 14 }, n = FLOWS.length, bw = (W - pad.l - pad.r) / n, mx = 420, mn = -220, ih = H - pad.t - pad.b;
    const y = (v) => pad.t + ((mx - v) / (mx - mn)) * ih, y0 = y(0), w = Math.round(bw * 0.56);
    const hl = (x0, top, ww) => `<rect class="hl" x="${x0}" y="${top}" width="${ww}" height="1" style="fill:rgba(255,255,255,var(--p-hl-a,.22))"/>`;
    let s = `<svg width="${W}" height="${H}" aria-hidden="true"><defs><linearGradient id="g${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:#fff;stop-opacity:var(--p-gloss-a)"/><stop offset=".6" style="stop-color:#fff;stop-opacity:0"/></linearGradient></defs>`;
    FLOWS.forEach(([a, b], i) => {
      const x0 = Math.round(pad.l + i * bw + (bw - w) / 2), net = a + b;
      s += `<rect x="${x0}" y="${y(a)}" width="${w}" height="${y0 - y(a)}" rx="1.5" style="fill:var(--flow-in)"/>`;
      s += `<rect class="gl" x="${x0}" y="${y(a)}" width="${w}" height="${y0 - y(a)}" rx="1.5" fill="url(#g${id})"/>` + hl(x0, y(a), w);
      if (b) s += `<rect x="${x0}" y="${y0}" width="${w}" height="${y(b) - y0}" rx="1.5" style="fill:var(--flow-out)"/><rect class="gl" x="${x0}" y="${y0}" width="${w}" height="${y(b) - y0}" fill="url(#g${id})"/>`;
      s += `<circle cx="${x0 + w / 2}" cy="${y(net)}" r="2.6" style="fill:var(--flow-net);stroke:var(--flow-net-ring);stroke-width:1.5"/>`;
      if (i % 3 === 0) s += `<text x="${x0 + w / 2}" y="${H - 2}" text-anchor="middle">${i + 1}월</text>`;
    });
    s += `<line x1="0" x2="${W}" y1="${y0}" y2="${y0}" style="stroke:var(--hair-strong)"/></svg>`;
    return s;
  }

  function donutSvg(S) {
    const id = ++uid, r = S / 2 - 9, c = 2 * Math.PI * r, tot = DONUT.reduce((a, b) => a + b[1], 0);
    let off = 0, s = `<svg width="${S}" height="${S}" aria-hidden="true"><defs><linearGradient id="dg${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:#fff;stop-opacity:var(--p-gloss-a)"/><stop offset=".6" style="stop-color:#fff;stop-opacity:0"/></linearGradient></defs><g transform="rotate(-90 ${S / 2} ${S / 2})">`;
    DONUT.forEach(([, v, tok]) => { const L = (v / tot) * c; s += `<circle cx="${S / 2}" cy="${S / 2}" r="${r}" fill="none" style="stroke:var(${tok});stroke-width:14" stroke-dasharray="${L - 2} ${c - L + 2}" stroke-dashoffset="${-off}"/>`; off += L; });
    s += `</g><circle class="gl" cx="${S / 2}" cy="${S / 2}" r="${r}" fill="none" stroke="url(#dg${id})" stroke-width="14"/>`;
    s += `<text x="${S / 2}" y="${S / 2 + 4}" text-anchor="middle" style="fill:var(--ink);font-size:12px;font-weight:650">42%</text></svg>`;
    return s;
  }

  function tmMap(cells, dir) {
    return cells.map(([x, y, w, h, lv, nm, amt, pct, top]) => {
      const fg = `var(--on-div-${lv})`;
      const body = top ? `<b>${nm}</b>${amt}<br>${pct}` : nm ? `<b>${nm}</b>${pct}` : pct;
      return `<div class="c${top ? " top" : ""}" style="left:calc(${x}% + 1px);top:calc(${y}% + 1px);width:calc(${w}% - 2px);height:calc(${h}% - 2px);background:var(--div-${dir}-${lv});color:${fg}">${body}</div>`;
    }).join("");
  }

  function panelHtml() {
    return `<div class="grid">
      <section class="card kpi"><h3>총자산 <small>1개월</small></h3>
        <div class="big num">1억 2,431만</div><div class="num rise" style="font-size:12px;font-weight:600">▲ +5,120만 · +4.30%</div>
        <div class="eq num">증감 = 입금 4,766만 + 시장 354만</div><div class="dv num">${dvRows()}</div></section>
      <section class="card ln"><h3>수익률 <small>최근 26.10.23 · 총자산 ▲ +3.12% · 재산정 제외 +2.86%</small></h3><div class="lnbox"></div>
        <div class="tip" style="right:24px;top:42px"><div class="tl">26.09.18 · 총자산</div><div class="tv num rise">▲ +2.41%</div><div class="tl">재산정 제외 +2.18%</div></div></section>
      <div class="row2">
        <section class="card fl"><h3>월별 입출금 <small>입금 · 출금</small></h3><div class="flbox"></div></section>
        <section class="card tmc"><h3>등락 <small>1개월 · 범위 ±10%</small></h3>
          <div class="tm"><div><div class="mh"><span class="rise">▲</span> 상승 5</div><div class="map">${tmMap(TM_UP, "rise")}</div></div>
          <div><div class="mh"><span class="fall">▼</span> 하락 3</div><div class="map">${tmMap(TM_DN, "fall")}</div></div></div></section>
        <section class="card dn"><h3>자산 구성 <small>국내 주식 비중</small></h3>
          <div style="display:flex;gap:12px;align-items:center"><div class="dnbox"></div>
          <div style="font-size:11px;line-height:18px;white-space:nowrap">${DONUT.map(([n, v, t]) => `<div><i style="display:inline-block;width:8px;height:8px;border-radius:2px;background:var(${t});margin-right:6px"></i>${n} <span class="num" style="color:var(--ink)">${v}%</span></div>`).join("")}</div></div>
          <div class="bandrow" style="margin-top:8px"><span>종목 쏠림</span><span class="num" style="color:var(--ink)">◐ 82%</span></div>
          <div class="band"><span class="ok" style="width:60%"></span><span class="pt" style="width:22%"></span><span class="wn" style="width:18%"></span><i class="bandv" style="width:68%"></i><i class="bandl" style="left:82%"></i></div>
        </section>
      </div></div>`;
  }

  // ---- 반례 X: 사선 투영 막대 + 기울인 도넛 ----
  function x3dHtml() {
    const W = 300, H = 150, dx = 7, dy = -5, n = 6, vals = FLOWS.slice(0, n).map((f) => f[0]), mx = 420, bw = 28, gap = 16, base = H - 20;
    let s = `<svg width="${W}" height="${H}" aria-hidden="true">`;
    // 바닥 격자(원근 바닥면)
    s += `<polygon points="10,${base} ${10 + n * (bw + gap)},${base} ${10 + n * (bw + gap) + dx * 3},${base + dy * 3} ${10 + dx * 3},${base + dy * 3}" style="fill:var(--sunk)"/>`;
    vals.forEach((v, i) => {
      const x0 = 18 + i * (bw + gap), h = (v / mx) * (H - 40), top = base - h;
      s += `<polygon points="${x0 + bw},${base} ${x0 + bw + dx},${base + dy} ${x0 + bw + dx},${top + dy} ${x0 + bw},${top}" style="fill:color-mix(in oklab,var(--accent) 70%,#000)"/>`;
      s += `<polygon points="${x0},${top} ${x0 + dx},${top + dy} ${x0 + bw + dx},${top + dy} ${x0 + bw},${top}" style="fill:color-mix(in oklab,var(--accent) 60%,#fff)"/>`;
      s += `<rect x="${x0}" y="${top}" width="${bw}" height="${h}" style="fill:var(--accent)"/>`;
      s += `<text x="${x0 + bw / 2}" y="${H - 4}" text-anchor="middle">${i + 1}월</text>`;
    });
    s += `<line x1="10" x2="${W - 10}" y1="${base - (300 / mx) * (H - 40) + dy}" y2="${base - (300 / mx) * (H - 40) + dy}" style="stroke:var(--q-bad);stroke-dasharray:3 2"/>`;
    s += `<text x="12" y="${base - (300 / mx) * (H - 40) + dy - 4}" style="fill:var(--q-bad)">300 눈금(뒷면 기준)</text></svg>`;
    // 기울인 도넛(타원 + 옆면) — 앞쪽 조각이 커 보인다
    const cx = 110, cy = 62, rx = 90, ry = 38, th = 14, tot = DONUT.reduce((a, b) => a + b[1], 0);
    let a0 = -Math.PI / 2 + 0.9, p = `<svg width="230" height="130" aria-hidden="true">`;
    const pt = (a, k = 1, yo = 0) => `${(cx + Math.cos(a) * rx * k).toFixed(1)},${(cy + Math.sin(a) * ry * k + yo).toFixed(1)}`;
    const segs = DONUT.map(([, v, t]) => { const a1 = a0 + (v / tot) * 2 * Math.PI, r = [a0, a1, t]; a0 = a1; return r; });
    segs.forEach(([s0, s1, t]) => { let side = ""; for (let a = s0; a <= s1 + 1e-6; a += 0.05) side += pt(Math.min(a, s1)) + " "; for (let a = s1; a >= s0 - 1e-6; a -= 0.05) side += pt(Math.max(a, s0), 1, th) + " "; p += `<polygon points="${side}" style="fill:color-mix(in oklab,var(${t}) 70%,#000)"/>`; });
    segs.forEach(([s0, s1, t]) => { let top = ""; for (let a = s0; a <= s1 + 1e-6; a += 0.05) top += pt(Math.min(a, s1)) + " "; for (let a = s1; a >= s0 - 1e-6; a -= 0.05) top += pt(Math.max(a, s0), 0.55) + " "; p += `<polygon points="${top}" style="fill:var(${t});stroke:var(--surface);stroke-width:1"/>`; });
    p += `</svg>`;
    return `<div class="grid x3d" style="grid-template-columns:1fr 1fr"><section class="card"><h3>월별 입금 <small>사선 돌출</small></h3>${s}<div class="note">막대 윗면이 뒤로 밀려 앞면 높이와 뒷면 눈금 중 어느 쪽을 읽을지 모호하다(Zacks 외 1998, Fischer 2000).</div></section>
      <section class="card"><h3>자산 구성 <small>기울인 도넛</small></h3>${p}<div class="note">같은 42 · 31 · 15 · 12%인데 앞쪽 조각(옆면이 보이는 쪽)이 크게 보인다. 각도가 투영으로 찌그러진다(Siegrist 1996).</div></section></div>`;
  }

  // ---- 조립 ----
  const root = document.querySelector(".page");
  OPTS.forEach((o) => {
    const sec = document.createElement("section"); sec.className = "opt"; sec.id = "opt-" + o.k;
    if (o.h) { const hh = document.createElement("h2"); hh.className = "grp"; hh.textContent = o.h; root.appendChild(hh); }
    sec.innerHTML = `<h2>${o.t}</h2><p>${o.d}</p><div class="pair">${["light", "dark"].map((th) => { const k = th === "light" && o.light ? o.light : o.k; return `<div class="panel o-${k}" data-theme="${th}" data-sign="kr" data-opt="${k}"><div class="cap">${k} · ${th === "light" ? "라이트" : "다크"}</div>${o.k === "X" ? x3dHtml() : panelHtml()}</div>`; }).join("")}</div>`;
    root.appendChild(sec);
  });
  document.querySelectorAll(".panel").forEach((p) => {
    const lb = p.querySelector(".lnbox"); if (!lb) return;
    lb.innerHTML = lineSvg(lb.clientWidth, 152);
    const fb = p.querySelector(".flbox"); fb.innerHTML = flowSvg(fb.clientWidth, 150, p);
    p.querySelector(".dnbox").innerHTML = donutSvg(84);
  });
  // ?only=A,B&theme=dark → 측정용 필터
  const q = new URLSearchParams(location.search);
  if (q.get("only")) { const keep = q.get("only").split(","); document.querySelectorAll(".opt").forEach((s) => { if (!keep.includes(s.id.slice(4))) s.remove(); }); document.querySelectorAll(".grp").forEach((g) => g.remove()); }
  document.documentElement.dataset.ready = "1";
})();
