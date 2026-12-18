// [샘플 전용] /risk/xray 픽스처에 '쏠림 경고' 1건이 나오도록 사용자 기준(임계값)을 정한다 — 보유 데이터는 바꾸지 않는다.
// 왜 기준인가: 픽스처는 원 저장소 API 에서 떠 온 565개 응답이라(README '데이터') 보유를 바꾸면 보유 · 성과 · 배당 · 목표 · 리밸런싱 · 홈 수치가 함께 어긋난다.
//   임계값은 사용자 설정이라 다른 화면 수치와 무관하다.
// 가정: 사용자가 '단일 종목 최대 비중'을 흔한 개인 분산 규칙(한 종목 10% 이하)으로 좁혔다 → 경고 10% · 주의 8%.
//   지금 최대 종목 12%(글로벌자산배분 펀드) → 경고. 기존 주의 1건(배분 미관리 자산 16%)은 그대로 → 경고 1 · 주의 1 · 정상 4.
// 판정 · counts 는 값과 임계값으로 다시 계산한다(EFFECTIVE_N 은 작을수록 나쁘다). 다시 돌려도 같은 결과.
// 실행: node scripts/sample/xray-warn.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const FX = join(dirname(fileURLToPath(import.meta.url)), "../../public-sample/fixtures");
const ix = JSON.parse(readFileSync(join(FX, "index.json"), "utf8"));
const file = join(FX, ix["/risk/xray"].f), x = JSON.parse(readFileSync(file, "utf8"));
const SET = { SINGLE_POSITION: { warn: 10, caution: 8 } };
for (const r of x.rules) {
  if (SET[r.id]) r.threshold = SET[r.id];
  const t = r.threshold, low = r.id === "EFFECTIVE_N"; // 유효 종목수만 '이하'가 나쁘다
  r.verdict = (low ? r.value <= t.warn : r.value >= t.warn) ? "warn" : (low ? r.value <= t.caution : r.value >= t.caution) ? "caution" : "pass";
}
x.counts = { warn: 0, caution: 0, pass: 0 };
x.rules.forEach((r) => x.counts[r.verdict]++);
if (x.counts.warn !== 1 || x.counts.caution !== 1) throw new Error(`기대 경고 1 · 주의 1, 실제 ${JSON.stringify(x.counts)}`);
writeFileSync(file, JSON.stringify(x));
console.log(`/risk/xray counts ${JSON.stringify(x.counts)} · ${x.rules.map((r) => `${r.id}=${r.verdict}`).join(" ")}`);
