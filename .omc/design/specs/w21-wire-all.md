# w21 — 전체 13화면 와이어프레임 갱신 + PNG

## 목표
`.omc/design/wireframe.html`(그레이스케일 와이어, 사선 빗금 자리표시 카드, 카드 머리 = 이름 + 기능 ID + 칸 배지 `c1–5`, 좌측 패널·헤더·footer 상태바 포함)과 같은 형태로 **13화면 전체** 와이어를 최신 정본에 맞춰 다시 그리고, 1440 기준 PNG를 화면마다 만든다. 결과 PNG는 코디네이터가 Claude 문서에 올린다.

## 정본 (이 순서로 우선)
1. `docs/redesign/02-ia-frame.md` §2(셸) · §4.1~4.13(화면별 프레임 ASCII, 칸, 높이) · §1.3 기능 ID
2. `docs/redesign/05-performance.md`(성과 확정값), `docs/redesign/06-overlays.md`(드로어 D 480 · 모달 M · 팝오버 P)
3. `docs/redesign/04-home.md`(홈)

## 할 일
1. `wireframe.html`을 복사해 `docs/redesign/tools/wireframe/wireframe.html`(원본)로 옮기고 최신 정본으로 갱신한다. `.omc/design/wireframe.html`은 건드리지 않는다.
   - 13화면: 홈 / 보유 / 성과 / 입출금 / 매매 / 배당 / 쏠림 점검 / 목표 대비 / 목표 설정 / 납입 / 리밸런싱 / 수기 입력 / 흐름. 화면 전환은 기존 방식(해시나 쿼리) 유지.
   - 카드 높이: 02에 확정 높이가 있으면 그 값(성과 136·40·352·268·252 등, 홈 04 값). 없으면 02의 `h≈` 값, 그것도 없으면 내용에 맞는 합리적 값 + 카드 머리에 `h 미정` 표기.
   - 점선 테두리 = 조건부 요소(점검 띠, 재산정 띠, 적재 차단 안내, 실행 진행 등).
   - 카드 안은 빗금 자리표시 대신 **그래프 형태 스케치**를 회색으로 넣는다(선·발산 막대·트리맵 칸·타일·표 줄 등, 02/06-viz 표현 기준). 값·문구는 넣지 않는다.
   - 하락 폭(P-04f)은 A안(선 + 0선 아래 면 + 고점·최대·회복 표식 + 요약 줄)으로.
   - 오버레이 상태 3장 추가: 종목 드로어 D(홈 위, 폭 480), 찾기 모달 M(640), 팝오버 P(표시 설정).
   - 셸 규격은 02 §2.3~2.6 · §2.9(패널 240 · 헤더 56 · footer 32 · 12칸 · gutter 24 · max 1520).
2. PNG: 1440 × 전체 높이(full page) 라이트, `docs/redesign/assets/wireframe/wf-<screen>.png` (screen = home, holdings, performance, flows, trades, dividend, concentration, allocation, settings, contrib, rebal, data, lineage, ov-drawer, ov-search, ov-popover). `docs/redesign/tools/page.mjs`로 캡처.
3. 자기 검사: 화면마다 02 §4 ASCII 와 카드 수·칸·순서가 일치하는지 표로 대조해 `.omc/design/21-wire-all.md`에 적는다. 불일치·정본 모호점은 '문서 수정 요청'으로 같은 파일에 남긴다(02/04/05/06 직접 수정 금지).
4. `docs/redesign/tools/README.md`에 wireframe 행 추가.

## 금지
- `src/`, 02~06 정본 문서 수정 금지. 커밋 금지(코디네이터가 커밋).
- 문구 규칙(03 §5): 라벨은 명사형, 질문·명령형 금지.

## 보고
worker_done 에 PNG 목록, 대조 결과(일치/불일치 수), 문서 수정 요청 수를 적는다.
