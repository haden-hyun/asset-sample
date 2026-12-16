// H-05 상위 5 라벨 수용 실측: node .omc/design/h05-top5.mjs → h05-top5.out.md (Edge headless, 웹폰트)
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join } from "node:path";
const here = dirname(fileURLToPath(import.meta.url));
const dom = execFileSync("C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", ["--headless", "--disable-gpu", "--virtual-time-budget=10000", "--dump-dom", pathToFileURL(join(here, "h05-top5.html")).href], { encoding: "utf8", maxBuffer: 1 << 26 });
const m = dom.match(/<pre id="out">([\s\S]*?)<\/pre>/);
const body = "# H-05 상위 5 라벨 수용 실측 (분리 트리맵 409×260, |기여금액| 상위 5 합산)\n\n" + (m ? m[1].replace(/&amp;/g, "&").replace(/&gt;/g, ">").replace(/&lt;/g, "<") : "측정 실패") + "\n";
writeFileSync(join(here, "h05-top5.out.md"), body); console.log(body);
