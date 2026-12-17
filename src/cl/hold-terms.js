/* 보유 화면 용어(08 §3.1 O-01 머리 용어 버튼). glossary.js 와 같은 꼴 [이름, 정의, 식, 예].
 * 공유 파일(glossary.js)을 고치지 않으려고 화면 전용 파일에서 키만 더한다 — 정본 반영 때 glossary.js 로 옮긴다. */
import { GLOSSARY } from "./glossary.js";

Object.assign(GLOSSARY, {
  holdSum: [
    "전체 요약",
    "총평가는 현금성(예수금 · CMA · 청약 · 적금 · 금현물)까지 포함한 평가금 합계다.",
    "유동 자산 = 위탁 + 가상자산 계좌 평가금",
    "유동 자산은 매도 후 2영업일 안에 현금화할 수 있는 돈이다.",
  ],
});
