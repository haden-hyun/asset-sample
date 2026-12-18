// 제안 · 데이터 흐름 v3 — 그리기 · 경로 강조 · 안 토글. 배치는 layout.mjs(같은 파일이 위에 들어온다).
const $ = (s) => document.querySelector(s);
const Q = new URLSearchParams(location.search);
let OPT = ["0", "A", "B", "C"].includes(Q.get("opt")) ? Q.get("opt") : "B";
let ST = ["fail", "unknown"].includes(Q.get("state")) ? Q.get("state") : "base";
let OPEN = (Q.get("open") || "").split(",").filter(Boolean);
let SEL = Q.get("sel") || null;
const BAD = "✖︎";
const Q8 = { ok: ["●", "ok", "정상"], late: ["◐", "part", "지연"], up: ["◐", "part", "이전 단계 영향"], bad: [BAD, "bad", "실패"], man: ["○", "man", "수동"], unknown: ["—", "na", "확인 불가"] };
const SO = { bad: 0, late: 1, up: 2, unknown: 3, man: 4, ok: 5 };
const OWNER = [["외부", [0]], ["Airflow", [1]], ["PostgreSQL", [2, 3]], ["대시보드", [4]]];
const SUBS = ["API · 입력", "Airflow 작업", "테이블", "MV · 뷰 · 함수", "대시보드 화면"];
const NAMES = { "0": "0 현행(옛 짜임)", A: "A 직교 묶음선", B: "B 묶음 접기", C: "C 상태 행렬" };
const GL = Object.fromEntries(DATA.base.groups.map((g) => [g.id, g.label]));
const gk = (g) => (GL[g] ? `var(--g-${g})` : "var(--muted)"), gb = (g) => (GL[g] ? `var(--g-${g}-bg)` : "transparent");
let G;
const nameOf = (n) => (n.kind === "screen" || n.kind === "source" ? n.nm : n.role || n.nm);
const glyph = (s) => { const [g, k] = Q8[s] || Q8.unknown; return `<span class="g ${k}" aria-hidden="true">${g}</span>`; };
const summary = (ids) => { // 묶음 상태: 심한 것 둘까지, 다 정상이면 ● n
  const c = {}; ids.forEach((id) => { const s = byId(id).state; c[s] = (c[s] || 0) + 1; });
  const ks = Object.keys(c).sort((a, b) => SO[a] - SO[b]), bad = ks.filter((k) => k !== "ok" && k !== "man");
  return (bad.length ? bad.slice(0, 2) : ks.slice(0, 2)).map((k) => `<span>${glyph(k)} ${c[k]}</span>`).join("");
};
const worst = (ids) => ids.map((id) => byId(id).state).sort((a, b) => SO[a] - SO[b])[0];
let BY = {};
const byId = (id) => BY[id];

function makeG() {
  const v = DATA.VAR[ST] || {};
  G = { ...DATA.base, nodes: DATA.base.nodes.map((n) => (v[n.id] ? { ...n, state: v[n.id][0], reason: v[n.id][1] } : n)) };
  BY = Object.fromEntries(G.nodes.map((n) => [n.id, n]));
}

function bar() {
  const grp = (label, key, items, cur) => `<span class="grp"><b>${label}</b>${items.map(([v, t]) => `<button type="button" data-k="${key}" data-v="${v}" aria-pressed="${v === cur}">${t}</button>`).join("")}</span>`;
  $("#bar").innerHTML = grp("안", "opt", Object.entries(NAMES), OPT) + grp("상태", "state", [["base", "샘플(정상)"], ["fail", "수집 실패"], ["unknown", "Airflow 확인 불가"]], ST)
    + grp("테마", "theme", [["light", "라이트"], ["dark", "다크"]], document.documentElement.dataset.theme || "light");
  $("#bar").onclick = (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.k === "opt") OPT = b.dataset.v; if (b.dataset.k === "state") { ST = b.dataset.v; SEL = null; } if (b.dataset.k === "theme") document.documentElement.dataset.theme = b.dataset.v;
    render();
  };
}

function stageHead(L) {
  const X = L.X, xr = (cs) => [X.TX[cs[0]], X.TX[cs.at(-1)] + X.TW(cs.at(-1)) - X.TX[cs[0]]];
  const own = OWNER.map(([t, cs]) => { const [x, w] = xr(cs); return `<div style="left:${x}px;width:${w}px">${t}<i></i></div>`; }).join("");
  const stg = G.stages.map((s, c) => {
    const col = G.nodes.filter((n) => n.st === c), prob = col.filter((n) => SO[n.state] <= 3 && n.state !== "man"), w = worst(col.map((n) => n.id));
    return `<div class="s" style="left:${X.TX[c]}px;width:${X.TW(c)}px"><span class="s1"><span class="sn">${c + 1}</span>${s}<span class="sc">${col.length}</span>${prob.length ? `<span class="pb">${glyph(w)} ${prob.length}</span>` : ""}</span><span class="s2">${SUBS[c]}</span></div>`
      + (c < 4 ? `<span class="chev" style="left:${X.TX[c] + X.TW(c)}px;width:${X.TX[c + 1] - X.TX[c] - X.TW(c)}px">›</span>` : "");
  }).join("");
  return `<div class="own">${own}</div><div class="stg">${stg}</div>`;
}

function nodeHtml(b) {
  const n = byId(b.id), l2 = n.state === "unknown" ? "확인 불가" : n.kind === "source" ? [n.role, n.info].filter(Boolean).join(" · ") : n.info;
  return `<div class="nd" data-id="${n.id}" data-q="${n.state}" style="left:${b.x}px;top:${b.y}px;width:${b.w}px"><span class="g ${Q8[n.state][1]}">${Q8[n.state][0]}</span><span class="tx"><span class="t">${nameOf(n)}</span><span class="t2">${l2}</span></span></div>`;
}
function groupHtml(b) {
  const st = G.stages[b.c], w = worst(b.ids);
  if (b.k === "gopen") return `<div class="gb open" data-cell="${b.id.slice(5)}" style="left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px;--gk:${gk(b.g)}"><span class="h1">${GL[b.g] || "공통"} ${st}<span class="cnt">${b.ids.length}</span><span class="sm">${summary(b.ids)}</span></span></div>`;
  return `<div class="gb" data-cell="${b.id.slice(5)}" data-q="${w}" style="left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px;--gk:${gk(b.g)}"><span class="h1">${GL[b.g] || "공통"} ${st}<span class="cnt">${b.ids.length}</span><span class="sm">${summary(b.ids)}</span></span><div class="h2">${b.ids.map((id) => nameOf(byId(id))).join(" · ")}</div></div>`;
}

function graph(L) {
  let s = L.laneLabels.map((l) => `<div class="ll" style="top:${l.y}px;height:${l.h}px;color:${gk(l.g)}"><span>${GL[l.g] || "공통"}</span><span>${G.nodes.filter((n) => n.st > 0 && n.st < 4 && n.gr === l.g).length}개</span></div>`).join("");
  s += L.lanes.map((l) => `<div class="lane" style="left:${l.x}px;top:${l.y}px;width:${l.w}px;height:${l.h}px;--gk:${gk(l.g)};--gb:${gb(l.g)}"></div>`).join("");
  const dot = ([x, y]) => `M${x - 2} ${y}a2 2 0 1 0 4 0a2 2 0 1 0 -4 0`;
  s += `<svg width="${1096}" height="${L.H}" aria-hidden="true">` + L.paths.map((p, i) => `<g class="eg${p.same ? " same" : ""}" data-p="${i}"><path class="e${p.ref ? " ref" : ""}" d="${p.d}"${p.w ? ` style="stroke-width:${p.w}"` : ""}/>${p.dots.length ? `<path class="dot" d="${p.dots.map(dot).join("")}"/>` : ""}</g>`).join("") + `<g id="hlg"></g></svg>`;
  s += L.boxes.map((b) => (b.k === "n" ? nodeHtml(b) : groupHtml(b))).join("");
  return `<div class="gw" id="gw" style="height:${L.H}px">${s}</div>`;
}

function legend(L) {
  const lanes = `<div><span class="h">담당</span>${G.groups.map((g) => `<span><i class="sw" style="--gk:${gk(g.id)};--gb:${gb(g.id)}"></i>${g.label}</span>`).join("")}</div>`;
  const st = `<div><span class="h">상태</span><span>${glyph("ok")} 정상</span><span>${glyph("up")} 지연 · 이전 단계 영향</span><span>${glyph("bad")} 실패</span><span>${glyph("man")} 수동</span><span>${glyph("unknown")} 확인 불가</span></div>`;
  const ln = OPT === "C" ? "" : `<div><span class="h">선</span><span>── 수집 · 저장</span><span>┄┄ 참조</span>${OPT === "B" ? "<span>선 굵기 · 묶인 연결 수</span>" : ""}${OPT === "A" ? "<span>줄기 · 한 출발에서 갈라짐</span>" : ""}<span style="color:var(--accent)">── 선택 경로</span></div>`;
  const tip = OPT === "B" ? `<div><span>묶음을 누르면 펼침 · 실패 칸은 자동 펼침</span></div>` : OPT === "C" ? `<div><span>행을 누르면 그 노드의 앞 · 뒤 경로</span></div>` : "";
  return `<div class="lg">${OPT === "C" ? "" : lanes}${st}${ln}${tip}</div>`;
}

function matrix(L) {
  const strip = G.stages.map((s, c) => {
    const col = G.nodes.filter((n) => n.st === c), w = worst(col.map((n) => n.id));
    return `<div class="s" data-q="${w}"><div class="s1">${s}<span class="sub">${col.length}</span></div><div class="s2">${summary(col.map((n) => n.id))}<span>${SUBS[c]}</span></div></div>` + (c < 4 ? `<span class="chev">›</span>` : "");
  }).join("");
  const cols = L.cols.map((id) => byId(id));
  let rows = "", lastSt = -1;
  L.rows.forEach((id, r) => {
    const n = byId(id);
    if (n.st !== lastSt) { lastSt = n.st; const k = L.rows.filter((x) => byId(x).st === n.st).length; rows += `<tr class="grp"><td colspan="${cols.length + 1}">${G.stages[n.st]} ${k}</td></tr>`; }
    rows += `<tr class="row${id === L.pick ? " sel" : ""}" data-id="${id}" data-q="${n.state}"><td class="rh">${glyph(n.state)} <span class="nm">${nameOf(n)}</span><span class="gn" style="--gk:${gk(n.gr)}">${GL[n.gr] || ""}</span><span class="in">${n.state === "unknown" ? "확인 불가" : n.info}</span></td>`
      + L.cells[r].map((v) => `<td>${v ? (n.state === "ok" ? `<span class="cell" title=""></span>` : `<span class="cell g">${glyph(n.state)}</span>`) : ""}</td>`).join("") + "</tr>";
  });
  const head = `<tr><th class="rh">상태 · 이름</th>${cols.map((s) => `<th>${s.nm}${s.state !== "ok" ? glyph(s.state) : ""}</th>`).join("")}</tr>`;
  const me = byId(L.pick), chips = (ids) => ids.map((id) => `<span class="chip${id === L.pick ? " me" : ""}">${glyph(byId(id).state)}${nameOf(byId(id))}</span>`).join("");
  const ps = `<div class="ps"><div class="ph">${nameOf(me)} 경로<span>앞 단계 ${L.path.slice(0, me.st).flat().length} · 뒤 단계 ${L.path.slice(me.st + 1).flat().length} · 영향 화면 ${L.path[4].length}</span></div><div class="cols">${L.path.map((ids, c) => `<div class="col"><div class="k">${G.stages[c]} ${ids.length}</div><div class="chips">${chips(ids)}</div></div>`).join("")}</div></div>`;
  return `<div class="strip">${strip}</div><table class="mx"><thead>${head}</thead><tbody>${rows}</tbody></table>${ps}`;
}

function render() {
  makeG(); bar();
  const L = layout(G, OPT, { open: OPEN, sel: SEL });
  const sub = OPT === "C" ? `수집 · 계산 ${L.rows.length} × 화면 ${L.cols.length} · 칸 표식 · 그 화면 숫자에 들어가는 노드` : `단계 5 · 담당 3 · 노드 ${G.nodes.length} · 연결 ${G.edges.length}${OPT === "B" ? ` · 상자 ${L.boxes.filter((b) => b.k !== "gopen").length}` : ""}`;
  $("#card").innerHTML = `<div class="ch"><h2>전체 흐름</h2><span class="sub">${sub}</span></div>` + (OPT === "C" ? matrix(L) : stageHead(L) + graph(L)) + legend(L);
  $("#card").dataset.opt = OPT;
  bind(L); metricsTable();
  const h = Q.get("hover"); if (h && OPT !== "C") showPath(L, h);
  document.body.dataset.ready = "1";
}

function metricsTable() {
  const hd = ["안", "그림 높이", "보이는 상자", "보이는 선", "경로 때만", "교차", "꺾임", "S곡선", "잉크 px", ST === "fail" ? "실패 표식 y" : ""].filter(Boolean);
  $("#mSub").textContent = `상태: ${{ base: "샘플(정상)", fail: "수집 실패", unknown: "Airflow 확인 불가" }[ST]}`;
  $("#mt").innerHTML = `<tr>${hd.map((h) => `<th>${h}</th>`).join("")}</tr>` + ["0", "A", "B", "C"].map((o) => { const m = DATA.M[`${o}.${ST}`]; return `<tr class="${o === OPT ? "cur" : ""}"><td>${NAMES[o]}</td><td>${m.H}</td><td>${m.boxes}</td><td>${m.lines}</td><td>${m.hidden}</td><td>${m.cross}</td><td>${m.bends}</td><td>${m.sCurves}</td><td>${m.ink}</td>${ST === "fail" ? `<td>${m.badY}</td>` : ""}</tr>`; }).join("");
}

function showPath(L, id) {
  const gw = $("#gw"); if (!gw) return;
  const ids = id.startsWith("cell:") ? L.boxes.find((b) => b.id === id).ids : [id];
  const ns = new Set(), es = new Set();
  ids.forEach((x) => { const p = pathOf(G, x); p.ns.forEach((n) => ns.add(n)); p.es.forEach((e) => es.add(e)); });
  gw.classList.add("path");
  gw.querySelectorAll(".nd").forEach((d) => { d.classList.toggle("on", ns.has(d.dataset.id)); d.classList.toggle("me", ids.includes(d.dataset.id)); });
  gw.querySelectorAll(".gb:not(.open)").forEach((d) => { const b = L.boxes.find((x) => x.id === `cell:${d.dataset.cell}`); d.classList.toggle("on", b.ids.some((x) => ns.has(x))); d.classList.toggle("me", `cell:${d.dataset.cell}` === id); });
  if (L.hl) { // A: 줄기는 흐리고 연결 하나씩 직교선으로
    $("#hlg").innerHTML = [...es].map((e) => `<path class="hl${G.edges[e][2] ? " ref" : ""}" d="${L.hl[e]}"/>`).join("");
  } else gw.querySelectorAll(".eg").forEach((g) => g.classList.toggle("on", L.paths[+g.dataset.p].e.some((e) => es.has(e))));
}
function clearPath() { const gw = $("#gw"); if (!gw) return; gw.classList.remove("path"); gw.querySelectorAll(".on,.me").forEach((e) => e.classList.remove("on", "me")); const h = $("#hlg"); if (h) h.innerHTML = ""; }

function tip(e, html) { const t = $("#tip"); if (!html) { t.hidden = true; return; } t.innerHTML = html; t.hidden = false; t.style.left = `${Math.min(innerWidth - 310, e.clientX + 14)}px`; t.style.top = `${e.clientY + 14}px`; }
function nodeTip(id) {
  const n = byId(id), p = pathOf(G, id), scr = [...p.ns].filter((x) => byId(x).kind === "screen" && x !== id);
  return `<div class="th">${nameOf(n)} · ${G.stages[n.st]}</div><div>${glyph(n.state)} ${Q8[n.state][2]}${n.reason ? ` · ${n.reason}` : ""}</div><div class="r"><span>영향 화면</span><span>${n.kind === "screen" ? "—" : scr.length}</span></div><div class="r"><span>기술 이름</span><span>${n.pre}${DATA.base.nodes.find((x) => x.id === id).nm}</span></div>`;
}

function bind(L) {
  if (OPT === "C") {
    $("#card").querySelectorAll("tr.row").forEach((tr) => { tr.onclick = () => { SEL = tr.dataset.id; render(); }; tr.onmousemove = (e) => tip(e, nodeTip(tr.dataset.id)); tr.onmouseleave = (e) => tip(e); });
    return;
  }
  const gw = $("#gw");
  gw.onmouseover = (e) => { const d = e.target.closest(".nd,.gb:not(.open)"); if (!d) return; showPath(L, d.dataset.id || `cell:${d.dataset.cell}`); };
  gw.onmousemove = (e) => { const d = e.target.closest(".nd,.gb:not(.open)"); tip(e, d ? (d.dataset.id ? nodeTip(d.dataset.id) : `<div class="th">${d.querySelector(".h1").firstChild.textContent.trim()} ${L.boxes.find((b) => b.id === `cell:${d.dataset.cell}`).ids.length}</div><div>누르면 펼침</div>`) : null); };
  gw.onmouseleave = (e) => { clearPath(); tip(e); };
  gw.onmouseout = (e) => { if (!e.relatedTarget || !e.relatedTarget.closest || !e.relatedTarget.closest(".nd,.gb")) clearPath(); };
  gw.onclick = (e) => { const d = e.target.closest(".gb"); if (!d || OPT !== "B") return; const k = d.dataset.cell; OPEN = OPEN.includes(k) ? OPEN.filter((x) => x !== k) : [...OPEN, k]; render(); };
}

if (Q.get("theme")) document.documentElement.dataset.theme = Q.get("theme");
render();
