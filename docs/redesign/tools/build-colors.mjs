// 색상 시안 빌드(관리 › 색상 `/data/colors`, IA v2 신규 · 02 §4.14 · G-21) — 셸은 홈 원본 표식 구간, 토큰 · hover · 공용은 tools/kit(kit.mjs · core · s2),
// 본문은 colors/colors.tpl.html(구현 src/cl/Colors.jsx · colors.css 를 그대로 옮김). 토큰 원문(src/styles/tokens.css)을 DATA.tokens 로 넣는다.
// 실행(어느 폴더에서든): node docs/redesign/tools/build-colors.mjs → docs/redesign/assets/colors.html
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { build, fx, outScopes, ROOT, tokens } from "./kit/kit.mjs";

// 자기 검사: 시안 CSS 본문 = src/cl/colors.css(접두사 .cl-app 만 뺀 것). 다르면 빌드 실패 — 구현을 고치면 시안도 같이 바뀐다
const src = readFileSync(join(ROOT, "src/cl/colors.css"), "utf8").replace(/\r\n/g, "\n").replace(/\.cl-app /g, "").split("\n").filter((l) => !l.startsWith("/* 관리 › 색상")).join("\n").trim();
const tpl = readFileSync(new URL("./colors/colors.tpl.html", import.meta.url), "utf8").replace(/\r\n/g, "\n"); // 줄 끝(CRLF · LF)과 무관하게 비교
if (!tpl.includes(src)) throw new Error("colors/colors.tpl.html 의 CSS 가 src/cl/colors.css 와 다르다 → 템플릿의 색상 본문 CSS 를 다시 옮긴다");
const health = fx("/data-health");
const DATA = { asOf: health.as_of, loadedAt: health.loaded_at, outScopes: outScopes(), tokens: tokens().replace(/\r\n/g, "\n") }; // 윈도 작업 폴더(CRLF)에서도 범위 사본 정규식(\n}\n)이 맞게
const r = build({ out: "colors.html", layer: "s2", tpl: "colors/colors.tpl.html", crumb: "관리", title: "색상", nav: "colors", stateOk: "SHELL_OK",
  hr: '<div class="pills" role="group" aria-label="상승색 미리보기" id="signP"></div><div class="pills" role="group" aria-label="색각 미리보기" id="cvdP"></div>', data: DATA });
console.log("colors.html ok", { kb: r.kb });
