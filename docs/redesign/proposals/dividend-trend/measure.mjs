// 유채색 면적(03 §1-8) — 안마다 배당 화면 첫 화면(1440×900)에서 '배당 추이' 카드 자리만 그 안으로 바꿨을 때의 비율을 낸다.
// 방법: ① assets/dividend.html 첫 화면 캡처에서 #trCard 영역 밖 유채색 표본 수(나머지 화면) ② 시안 dividend-trend.html?opt=X 의 카드(같은 749×300) 영역 유채색 표본 수
//       → (① + ②) ÷ 전체 표본. 판정 기준 · 표본 간격은 tools/chroma-area.mjs 그대로(HSV 채도 > 0.45 · 명도 > 0.3, 2px).
// 사용: BROWSER=<chrome> node docs/redesign/proposals/dividend-trend/measure.mjs
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { readPng } from "../../tools/chroma-area.mjs";
const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "../../../.."), TMP = mkdtempSync(join(tmpdir(), "dt-"));
const page = (url, sel, png) => { const o = execFileSync("node", [join(ROOT, "docs/redesign/tools/page.mjs"), url, "--size", "1440x900", "--wait", "1500", "--shot", png, "--rect", sel], { encoding: "utf8" }); return o.match(/rect (\S+)/)[1].split(",").map(Number); };
function count(png, rect) { // rect 안 · 밖 유채색 표본 수(2px 간격)
  const { w, h, bpp, px } = readPng(png); let all = 0, inC = 0, outC = 0, inA = 0;
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { const i = (y * w + x) * bpp, r = px[i], g = px[i + 1], b = px[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), c = (mx ? (mx - mn) / mx : 0) > 0.45 && mx / 255 > 0.3; const inside = x >= rect[0] && x < rect[2] && y >= rect[1] && y < rect[3]; all++; if (inside) { inA++; if (c) inC++; } else if (c) outC++; }
  return { all, inC, outC, inA };
}
const rows = [];
for (const [theme, sign] of [["light", "kr"], ["dark", "kr"], ["dark", "global"]]) {
  const q = `${theme === "dark" ? "&theme=dark" : ""}${sign === "global" ? "&sign=global" : ""}`;
  const bp = join(TMP, `base-${theme}-${sign}.png`), br = page(join(ROOT, `docs/redesign/assets/dividend.html?x${q}`), "#trCard", bp), B = count(bp, br);
  for (const o of ["0", "a", "b", "c", "d", "e"]) {
    const p = join(TMP, `o${o}-${theme}-${sign}.png`), r = page(join(HERE, `dividend-trend.html?opt=${o}${q}`), `#tr${o}`, p), C = count(p, r);
    rows.push({ theme, sign, opt: o, card: (C.inC / C.inA * 100).toFixed(2), screen: ((B.outC + C.inC) / B.all * 100).toFixed(2) });
  }
  rows.push({ theme, sign, opt: "(현 시안 dividend.html)", card: (B.inC / B.inA * 100).toFixed(2), screen: ((B.outC + B.inC) / B.all * 100).toFixed(2) });
}
console.log("| 테마 | 상승색 | 안 | 카드 안 % | 배당 첫 화면 % |\n|---|---|---|---|---|");
rows.forEach((r) => console.log(`| ${r.theme} | ${r.sign} | ${r.opt} | ${r.card} | ${r.screen} |`));
