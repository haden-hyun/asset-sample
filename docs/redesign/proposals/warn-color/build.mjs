// 범위 밖 · 경고 색 시안 빌드 — compare.src.html 에 src/styles/tokens.css 원문을 넣어 compare.html 을 만든다.
// 실행: node docs/redesign/proposals/warn-color/build.mjs   (src 는 읽기만. 결과 HTML 은 손으로 고치지 않는다)
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url));
const tokens = readFileSync(join(HERE, "../../../../src/styles/tokens.css"), "utf8");
const html = readFileSync(join(HERE, "compare.src.html"), "utf8").replace("/*@TOKENS@*/", () => tokens);
if (html.includes("@TOKENS@")) throw new Error("자리표시 남음");
writeFileSync(join(HERE, "compare.html"), html);
console.log(`compare.html ${(html.length / 1024).toFixed(0)} KB`);
