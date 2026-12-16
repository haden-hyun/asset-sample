// H-07 타일 스파크 가로 격자선: nice-number 눈금 + 대비 계산. 실행: node .omc/design/h07-grid-04.mjs
import { readFileSync } from "node:fs";
const idx = JSON.parse(readFileSync("public-sample/fixtures/index.json", "utf8"));
const map = idx.keys || idx;
const key = Object.keys(map).find((k) => k.startsWith("/market/overview?date_from=2026-09-23"));
const d = JSON.parse(readFileSync("public-sample/fixtures/" + map[key].f, "utf8"));
const NICE = [1, 2, 2.5, 5];
const steps = (lo, hi) => { const out = []; for (let e = Math.floor(Math.log10(hi - lo || 1)) - 2; e <= Math.ceil(Math.log10(hi || 1)); e++) for (const n of NICE) out.push(n * 10 ** e); return out.sort((a, b) => a - b); };
// 데이터 범위 안 눈금 2~3개가 되는 가장 작은 nice 간격. 범위가 너무 좁아 2개가 안 되면 범위를 눈금까지 넓힌다
export function ticks(lo, hi) {
  for (const s of steps(lo, hi)) { const a = Math.ceil(lo / s) * s, n = Math.floor(hi / s) - Math.ceil(lo / s) + 1; if (n >= 2 && n <= 3) return { step: s, ticks: Array.from({ length: n }, (_, i) => +(a + i * s).toFixed(6)), domain: [lo, hi], padded: false }; }
  for (const s of steps(lo, hi)) { const a = Math.floor(lo / s) * s, b = Math.ceil(hi / s) * s; const n = Math.round((b - a) / s) + 1; if (n >= 2 && n <= 3) return { step: s, ticks: Array.from({ length: n }, (_, i) => +(a + i * s).toFixed(6)), domain: [a, b], padded: true }; }
}
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const fmt = (v) => v.toLocaleString("en-US", { maximumFractionDigits: 2 });
console.log("| 타일 | 기간 최저 ~ 최고 | 간격 | 가로선 | 범위 확장 |\n|---|---|---|---|---|");
for (const s of [...(d.indices || []), ...(d.fx || [])]) {
  const v = s.series.map((p) => p.close), lo = Math.min(...v), hi = Math.max(...v), t = ticks(lo, hi);
  console.log(`| ${s.name} | ${fmt(lo)} ~ ${fmt(hi)} | ${t.step} | ${t.ticks.map(fmt).join(" / ")} | ${t.padded ? "예" : "아니오"} |`);
}
const T = { light: { surface: "#FFFFFF", sunk: "#E8EFEF", hair: "#DCE5E4", "hair-strong": "#C1CFCD", faint: "#8FA1A3", muted: "#56696E" }, dark: { surface: "#111B1E", sunk: "#0D1619", hair: "#1F2E31", "hair-strong": "#2E4245", faint: "#56696B", muted: "#8EA3A3" } };
console.log("\n| 테마 | 선 후보 | 대 surface | 대 sunk |\n|---|---|---|---|");
for (const [m, t] of Object.entries(T)) for (const c of ["hair", "hair-strong", "faint", "muted"]) console.log(`| ${m} | ${c} ${t[c]} | ${cr(t[c], t.surface).toFixed(2)} | ${cr(t[c], t.sunk).toFixed(2)} |`);
