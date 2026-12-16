// 06 §3.4 근거: 1개월 픽스처(b6bd5eb25fadea12.json)로 A·B'·B'' 트리맵 라벨 가능 칸 수와 분할 비율을 잰다.
// 실행: node .omc/design/treemap-split-measure.mjs  (레포 루트 또는 이 폴더에서)
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
const here = dirname(fileURLToPath(import.meta.url));
const rows = JSON.parse(readFileSync(join(here, "../../public-sample/fixtures/b6bd5eb25fadea12.json"), "utf8")).rows;

// viz-proposals.html 의 squarify 와 같은 코드
function squarify(values, W, H) {
  const total = values.reduce((a, b) => a + b, 0), scale = W * H / total;
  const items = values.map((v, i) => ({ i, a: v * scale })).sort((p, q) => q.a - p.a);
  const out = new Array(values.length);
  let x = 0, y = 0, w = W, h = H, row = [];
  const worst = (r, len) => { if (!r.length) return Infinity; const s = r.reduce((a, o) => a + o.a, 0), mx = Math.max(...r.map((o) => o.a)), mn = Math.min(...r.map((o) => o.a)); return Math.max(len * len * mx / (s * s), s * s / (len * len * mn)); };
  const place = (r) => { const s = r.reduce((a, o) => a + o.a, 0);
    if (w >= h) { const cw = s / h; let yy = y; r.forEach((o) => { const hh = o.a / cw; out[o.i] = { x, y: yy, w: cw, h: hh }; yy += hh; }); x += cw; w -= cw; }
    else { const rh = s / w; let xx = x; r.forEach((o) => { const ww = o.a / rh; out[o.i] = { x: xx, y, w: ww, h: rh }; xx += ww; }); y += rh; h -= rh; } };
  let k = 0;
  while (k < items.length) { const len = Math.min(w, h), o = items[k]; if (worst(row.concat(o), len) <= worst(row, len)) { row.push(o); k++; } else { place(row); row = []; } }
  if (row.length) place(row);
  return out;
}
// 라벨 단계(06 §3.3 + 03 §11-1). 2px 간격을 빼고 잰다
const GAP = 2;
const count = (rects) => { const c = { full: 0, pct: 0, glyph: 0, none: 0 };
  rects.forEach((r) => { const w = r.w - GAP, h = r.h - GAP;
    if (w >= 76 && h >= 34) c.full++; else if (w >= 44 && h >= 22) c.pct++; else if (w >= 16 && h >= 14) c.glyph++; else c.none++; }); return c; };
const add = (a, b) => ({ full: a.full + b.full, pct: a.pct + b.pct, glyph: a.glyph + b.glyph, none: a.none + b.none });

// 분할 비율 규칙. 반환 = 상승 몫(0~1). 한쪽 0개면 그쪽은 빈 띠(EMPTY px)
const EMPTY = 28, MIN = 0.25;
const rules = {
  "고정 50:50": (u, d) => 0.5,
  "합계 비례": (u, d) => u / (u + d),
  "최소폭 보장 비례(25~75%)": (u, d) => Math.min(1 - MIN, Math.max(MIN, u / (u + d))),
};
const BOX = { W: 409, H: 260 }, HEAD = 16, SEP = 8;
function split(list, sizeOf, rule, orient) {
  const up = list.filter((r) => r.change_pct >= 0.05), dn = list.filter((r) => r.change_pct <= -0.05);
  const su = up.reduce((a, r) => a + sizeOf(r), 0), sd = dn.reduce((a, r) => a + sizeOf(r), 0);
  const L = orient === "좌우" ? BOX.W - SEP : BOX.H - SEP - 2 * HEAD; // 나눌 길이
  let lu, ld;
  if (!up.length) { lu = EMPTY; ld = L - EMPTY; } else if (!dn.length) { ld = EMPTY; lu = L - EMPTY; }
  else { const f = rule(su, sd); lu = L * f; ld = L - lu; }
  const dims = (l) => (orient === "좌우" ? [l, BOX.H - HEAD] : [BOX.W, l]);
  let c = { full: 0, pct: 0, glyph: 0, none: 0 };
  if (up.length) c = add(c, count(squarify(up.map(sizeOf), ...dims(lu))));
  if (dn.length) c = add(c, count(squarify(dn.map(sizeOf), ...dims(ld))));
  const [wu, hu] = dims(lu), [wd, hd] = dims(ld);
  // 공통 스케일 여부: 원/px² 가 두 맵에서 같은가
  const kU = up.length ? su / (wu * hu) : null, kD = dn.length ? sd / (wd * hd) : null;
  const common = kU && kD ? Math.abs(kU / kD - 1) < 0.01 : null;
  return { nUp: up.length, nDn: dn.length, share: lu / L, c, common, su, sd };
}
const ev = (r) => r.eval_krw, ab = (r) => Math.abs(r.change_krw);
const fmt = (c) => `${c.full} / ${c.pct} / ${c.glyph} / ${c.none}`;
const lines = [];
lines.push("# 트리맵 분리안 실측 (1개월 픽스처 b6bd5eb25fadea12.json, 27종목: 상승 10 · 하락 17 · 0 근처 0)", "",
  `- 상자: c8–12 1440 펼침 ${BOX.W}×${BOX.H}. 분리안은 맵마다 머리 ${HEAD}px, 맵 사이 ${SEP}px. 칸 간격 ${GAP}px를 빼고 잰다.`,
  "- 칸 수 = 이름+% (76×34↑) / %만 (44×22↑) / ▲▼만 (16×14↑) / 라벨 없음", "");
lines.push("| 안 | 면적 | 배치 | 분할 규칙 | 상승 몫 | 이름+% / %만 / ▲▼만 / 없음 | 두 맵 공통 스케일 |", "|---|---|---|---|---|---|---|");
lines.push(`| A 단일 발산 | 평가액 | — | — | — | ${fmt(count(squarify(rows.map(ev), BOX.W, BOX.H)))} | (한 맵) |`);
for (const [nm, sz] of [["B′ 분리", ab], ["B″ 분리", ev]])
  for (const o of ["좌우", "위아래"])
    for (const [rn, rf] of Object.entries(rules)) {
      const r = split(rows, sz, rf, o);
      lines.push(`| ${nm} | ${sz === ab ? "\\|기여금액\\|" : "평가액"} | ${o} | ${rn} | ${(r.share * 100).toFixed(0)}% | ${fmt(r.c)} | ${r.common == null ? "—" : r.common ? "예" : "아니오"} |`);
    }
// 비대칭 가상 시나리오: 실제 평가액·기여금액 크기는 그대로, 부호만 바꿔 25:2, 27:0
const flip = (keepDown) => rows.map((r, i) => { const neg = keepDown.includes(i); const s = neg ? -1 : 1;
  return { ...r, change_pct: s * Math.abs(r.change_pct || 0.1), change_krw: s * Math.abs(r.change_krw) }; });
const byWeight = rows.map((r, i) => i).sort((a, b) => rows[a].eval_krw - rows[b].eval_krw);
const scen = { "25:2(하락 = 비중 최소 2종목)": flip(byWeight.slice(0, 2)), "27:0(전부 상승)": flip([]) };
lines.push("", "## 비대칭 시나리오(부호만 바꾼 가상, B′·위아래)", "", "| 시나리오 | 분할 규칙 | 상승 몫 | 이름+% / %만 / ▲▼만 / 없음 |", "|---|---|---|---|");
for (const [sn, data] of Object.entries(scen))
  for (const [rn, rf] of Object.entries(rules)) { const r = split(data, ab, rf, "위아래"); lines.push(`| ${sn} | ${rn} | ${(r.share * 100).toFixed(0)}% | ${fmt(r.c)} |`); }
const su = rows.filter((r) => r.change_krw > 0).reduce((a, r) => a + r.change_krw, 0), sd = rows.filter((r) => r.change_krw < 0).reduce((a, r) => a + r.change_krw, 0);
lines.push("", `- 실제 합계: 상승 기여 +${Math.round(su).toLocaleString("ko-KR")}원, 하락 기여 ${Math.round(sd).toLocaleString("ko-KR")}원, 순 ${Math.round(su + sd).toLocaleString("ko-KR")}원.`);
// 자기 점검: 넓이 보존
const t = squarify(rows.map(ab), 409, 120); const area = t.reduce((a, q) => a + q.w * q.h, 0);
console.assert(Math.abs(area - 409 * 120) < 1, "area"); lines.push(`- 자기 점검: squarify 넓이 보존 ${Math.abs(area - 409 * 120) < 1 ? "통과" : "실패"}.`);
writeFileSync(join(here, "treemap-split-measure.out.md"), lines.join("\n") + "\n");
console.log(lines.join("\n"));
