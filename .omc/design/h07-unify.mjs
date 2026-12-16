// H-07 타일 배치 단일화 실측: node .omc/design/h07-unify.mjs → h07-unify.out.md (Edge headless, 라이트·다크)
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join } from "node:path";
const here = dirname(fileURLToPath(import.meta.url));
const edge = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const url = pathToFileURL(join(here, "h07-unify.html")).href;
const grab = (q) => { const dom = execFileSync(edge, ["--headless", "--disable-gpu", "--virtual-time-budget=8000", "--window-size=1000,2000", "--dump-dom", url + q], { encoding: "utf8", maxBuffer: 1 << 26 });
  const m = dom.match(/<pre id="out">([\s\S]*?)<\/pre>/); return m ? m[1].replace(/&amp;/g, "&").replace(/&gt;/g, ">").replace(/&lt;/g, "<").trim() : "측정 실패"; };
const light = grab(""), dark = grab("?dark");
const body = ["# H-07 타일 배치 단일화 실측", "", "조건: 1440 펼침 타일 235px(안쪽 213), 1개월 픽스처(`spark-grid-data.js`), Pretendard·IBM Plex Sans 웹폰트, 종가 17px/600 · 변동 12px 한 줄 · 이름 12px, 라벨 9px/500. 카드 높이 = 머리 46 + 타일 2줄 + 간격 10.", "", "## 라이트", "", light, "", "## 다크", "", dark.split("\n").slice(2).join("\n") ? dark : dark, ""].join("\n");
writeFileSync(join(here, "h07-unify.out.md"), body);
console.log(body);
