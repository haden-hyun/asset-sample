// artifact-src.html 에 wireframe.html, viz-proposals.html 을 iframe srcdoc 로 인라인해 단일 파일을 만든다.
import fs from "node:fs";
const [src, out] = process.argv.slice(2);
const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
let h = fs.readFileSync(src, "utf8");
h = h.replace("__WF__", () => esc(fs.readFileSync("wireframe.html", "utf8")));
h = h.replace("__VIZ__", () => esc(fs.readFileSync("viz-proposals.html", "utf8")));
if (h.includes("__WF__") || h.includes("__VIZ__")) throw new Error("placeholder left");
fs.writeFileSync(out, h);
console.log(out, (h.length / 1024).toFixed(1) + " KB");
