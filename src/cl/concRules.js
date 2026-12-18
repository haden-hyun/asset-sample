/* 쏠림 규칙 이름 · 값 표기 — 쏠림 화면(Concentration.jsx)과 홈 점검 띠(Home.jsx)가 같이 쓴다. 컴포넌트 파일 밖에 두어 Fast Refresh 를 지킨다 */
/** 규칙 id → [이름, 이유(null = 값으로 만든다)] — 평서문 ~다(12 §3 이유 문안) */
export const RULE = {
  UNMANAGED_ASSETS: ["목표 밖 자산", "목적자금·유동성처럼 일부러 뺀 자산을 포함한다. 목표가 없으면 리밸런싱에서 빠진다."],
  TOP5_CONCENTRATION: ["상위 5종목", "상위 5종목이 클수록 나머지 종목의 분산 효과가 작아진다."],
  SINGLE_POSITION: ["최대 종목", null],
  EFFECTIVE_N: ["실질 종목 수", null],
  SINGLE_ACCOUNT: ["최대 계좌", "한 계좌에 몰리면 금융사 장애·세제 변화에 한꺼번에 묶인다."],
  FX_EXPOSURE: ["외화 비중", "환율이 1% 움직이면 이 비중의 1%만큼 총자산이 함께 움직인다."],
};
export const le = (r) => r.id === "EFFECTIVE_N"; // '이하이면 나쁨'
export const op = (r) => (le(r) ? "≤" : "≥");
/** %는 소수 1자리까지(정수면 생략), 실질 종목 수는 소수 1자리 */
export const fv = (r, v) => (v == null ? "—" : r.unit === "%" ? `${+(+v).toFixed(1)}%` : (+v).toFixed(1));
/** 홈 점검 띠 쏠림 항목 — 이 화면과 같은 규칙 이름 · `현재 / 경고 기준` 형식(서버 label은 이름이 다르다) */
export const ruleLine = (r) => ({ name: RULE[r.id]?.[0] || r.label, measure: `${fv(r, r.value)} / 경고 기준 ${op(r)}${fv(r, r.threshold?.warn)}` });
