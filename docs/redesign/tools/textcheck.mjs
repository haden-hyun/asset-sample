// 13 §8 점검: home.html 의 화면 노출 문자열(문자열 리터럴·마크업 텍스트)에서 금지 패턴을 찾는다. ?qa 출력·코드 주석 제외
import { readFileSync } from "node:fs";
const src = readFileSync(process.argv[2] || new URL("../assets/home.html", import.meta.url), "utf8").replace(/\r\n/g, "\n") // CRLF 면 // 주석 제거 정규식이 줄 끝에 닿지 못한다
  .replace(/<!--[\s\S]*?-->/g, "").replace(/\/\*[\s\S]*?\*\//g, "").replace(/<style>[\s\S]*?<\/style>/g, "")
  .replace(/const DATA = .*$/m, "") // 픽스처 데이터 제외
  .split("\n").map((l) => l.replace(/(^|[^:"`'\\])\/\/.*$/, "$1")).join("\n");
const qaStart = src.indexOf("function runQA"), qaEnd = src.indexOf("</script>", qaStart);
const body = src.slice(0, qaStart) + src.slice(qaEnd); // 자기 검증 출력 문구 제외
const strs = [...new Set([...body.matchAll(/[가-힣][^<>"`$\n{}\\]*/g)].map((m) => m[0].trim()))];
const RULES = [
  ["질문형 ?", /[가-힣][^?]*\?/],
  ["~세요/~해요/~나요/~니다", /(세요|해요|나요|[가-힣]니다|드려요)/],
  ["내부 식별자", /(\bR[1-3]\b|H-\d|W-R|\bC3\b|F-L|F-C|P-0\d|D-\d)/],
  ["비정본 용어", /(기여 금액|체감|운용 성과|투자금|진한 칸|TOP ?5|내 운용|번 금액|실제 수익률|투자손익)/],
  ["= 정의 표기", /[가-힣]\s*=\s*[가-힣]/],
];
let n = 0;
for (const [name, re] of RULES) { const hit = strs.filter((s) => re.test(s)); n += hit.length; console.log(`${name}: ${hit.length}${hit.length ? "  → " + hit.join(" | ") : ""}`); }
console.log(`문자열 ${strs.length}개 검사 · 위반 ${n}`);
