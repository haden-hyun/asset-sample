/* ══ 화면 묶음 s2 — 배당 11 · 쏠림 점검 12 · 수기 입력 17 · 흐름 18 (구 kit-s2/runtime.js). 공용(툴팁 4단 · 마크 호스트 · 상태 · A/B · ?qa)은 kit/core.js ══ */
const MARK = { on: "hv-me", dim: "host", num: false }; // core markHost: 마크 표시 .hv-me · 형제 흐림 = 호스트 .hv-dimmed · 키 문자열
const man1u = (v) => { const a = Math.abs(v); return a >= 1e8 ? (a / 1e8).toFixed(1) + "억" : a >= 1e4 ? (a / 1e4).toFixed(1) + "만" : nf.format(Math.round(a)); }; // 툴팁 핵심 값: 만 단위 소수 1자리(부호 없음). 1만 미만은 원 단위 숫자(뒤에 "원"을 붙인다)
/** 칸 · 보조 글자 금액(부호 없음): 1억 · 1.2억 · 8,400만 · 3,036원(1만 미만) — 03 §5-4 */
const manK = (v) => { const a = Math.abs(v); if (a >= 1e8) return (Math.round(a / 1e7) / 10).toString().replace(/\.0$/, "") + "억"; if (a >= 1e4) return nf.format(Math.round(a / 1e3) / 10) + "만"; return nf.format(Math.round(a)) + "원"; };
/** 용어 버튼(06 P-tip 클릭 토글팁) — 문안은 평서문 ~다(03 §5-3). 묶인 요소를 돌려준다 */
const infoBtn = (name, text) => termEl(name, text);
/** ?qa = core qaCore + 글리프 검사(✕✓ 0 · ▲▼ 손익 전용 — 이 4화면에는 손익 수치가 없다). extra(out) 는 화면별 실패 수를 돌려준다 */
function qaRun(extra) {
  const q = qaCore({ glyph: true });
  if (extra) q.add(extra(q.out));
  q.emit();
}
