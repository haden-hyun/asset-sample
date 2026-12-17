// 메뉴(IA) 재구성 제안 시안 빌드 — ia-v2.src.html 에 src/styles/tokens.css 원문(페이지용)과 색상 화면 견본용 범위 사본(.tk · .tk.th-dark · .tk.sg-global)을 넣어 ia-v2.html 한 파일을 만든다.
// 실행: node docs/redesign/proposals/ia-v2/build.mjs   (src 는 읽기만 한다. 결과 HTML 은 손으로 고치지 않는다)
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "../../../..");
const tokens = readFileSync(join(ROOT, "src/styles/tokens.css"), "utf8");

// 범위 사본: 라이트 · 다크 · kr · global 값을 한 페이지에 나란히 그리려고 :root 블록을 클래스 범위로 옮긴다.
// 별칭(var())은 그 요소에서 다시 풀리므로 .tk.th-dark 안의 --side-fg 등도 다크 값이 된다.
let sc = tokens
  .replace(/@media \(prefers-color-scheme: dark\)\{[\s\S]*?\n\}\n/, "")   // OS 다크 블록(페이지 테마 속성이 늘 있으므로 견본에는 필요 없다)
  .replace(/@media \(prefers-reduced-motion[\s\S]*?\n\}\n/, "")
  .replace(':root[data-theme="dark"]{', ".tk.th-dark{")
  .replace(':root,\n:root[data-sign="kr"] {', ".tk{")
  .replace(':root[data-sign="global"] {', ".tk.sg-global{")
  .replaceAll(":root{", ".tk{")
  .replaceAll(":root {", ".tk{");
if (/:root/.test(sc)) throw new Error("범위 사본에 :root 가 남았다 — tokens.css 블록 머리가 바뀌었는지 확인");
for (const k of [".tk.th-dark{", ".tk.sg-global{"]) if (!sc.includes(k)) throw new Error(`범위 사본 누락 ${k}`);

let html = readFileSync(join(HERE, "ia-v2.src.html"), "utf8");
for (const k of ["/*@TOKENS@*/", "/*@TKSCOPE@*/"]) if (!html.includes(k)) throw new Error(`자리표시 없음 ${k}`);
html = html.replace("/*@TOKENS@*/", () => tokens).replace("/*@TKSCOPE@*/", () => sc);
if (/\/\*@[A-Z]+@\*\//.test(html)) throw new Error("자리표시가 남았다");
writeFileSync(join(HERE, "ia-v2.html"), html);
const n = (tokens.match(/--[a-z0-9-]+\s*:/g) || []).length;
console.log(`ia-v2.html ${(html.length / 1024).toFixed(0)} KB · 토큰 선언 ${n}`);
