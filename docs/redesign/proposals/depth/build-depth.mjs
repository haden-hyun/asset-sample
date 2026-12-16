// 입체감 시안 빌드 — depth.src.html + depth.js + src/styles/tokens.css 사본 → depth.html (단일 파일, 외부 의존 없음)
// 사용: node docs/redesign/proposals/depth/build-depth.mjs   (어느 폴더에서든). src 는 읽기만 한다.
// 토큰 사본은 라이트·다크 패널을 한 페이지에 나란히 놓기 위해 선택자만 바꾼다(값은 그대로):
//   :root{…}                    → :root,[data-theme]{…}               (패널마다 다시 선언해 var() 가 패널 기준으로 풀린다)
//   :root[data-theme="dark"]{…} → [data-theme="dark"][data-theme="dark"]{…}  (특이도 0,2,0 — 운영의 :root[data-theme] 와 같은 우선순위)
//   OS 다크 @media 블록은 위 다크 블록과 같은 값이라 뺀다. 상승색 블록은 [data-sign] 패널 속성으로 옮긴다.
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "../../../..");
let tok = readFileSync(join(ROOT, "src/styles/tokens.css"), "utf8");
const before = tok.length;
tok = tok.replace(/@media \(prefers-color-scheme: dark\)\{[\s\S]*?\n  \}\n\}\n/, "/* (OS 다크 블록 생략: 아래 다크 블록과 같은 값) */\n");
if (tok.length === before) throw new Error("OS 다크 블록을 찾지 못함 — tokens.css 구조가 바뀌었다");
tok = tok
  .replace(/:root\[data-theme="dark"\]\{/g, '[data-theme="dark"][data-theme="dark"]{')
  .replace(/:root,\s*\n:root\[data-sign="kr"\]\s*\{/, ':root,[data-theme],[data-sign="kr"]{')
  .replace(/:root\[data-sign="global"\]\s*\{/, '[data-sign="global"][data-sign="global"]{')
  .replace(/:root\s*\{/g, ":root,[data-theme]{");
const src = readFileSync(join(HERE, "depth.src.html"), "utf8");
const js = readFileSync(join(HERE, "depth.js"), "utf8");
const out = src.replace("/*@@TOKENS@@*/", () => "/* 원본: src/styles/tokens.css — 손으로 고치지 않는다. build-depth.mjs 가 다시 만든다 */\n" + tok)
  .replace("<!--@@OPTIONS@@-->", "").replace("/*@@SCRIPT@@*/", () => js);
// 자기 검사: 외부 의존 0, 자리표시자 0
const ext = out.match(/(src|href)=["']https?:|@import|url\(["']?https?:/g);
if (ext) throw new Error("외부 의존 발견: " + ext.join(", "));
if (/@@[A-Z]+@@/.test(out)) throw new Error("자리표시자 남음");
writeFileSync(join(HERE, "depth.html"), out);
console.log(`depth.html ${(out.length / 1024).toFixed(1)} KB · 외부 의존 0`);
