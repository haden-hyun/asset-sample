# Task: 성과 화면 하이파이 시안 + 규격 문서 05-performance.md

## 맥락
- 레포: C:\Users\BV-HYUNHAEJUN\orca\asset-sample (브랜치 redesign). 정본: docs/redesign/ 00~04 와 tools/README.md. 홈 시안(tools/home/, assets/home.html)과 04-home.md 가 '화면 시안 + 확정 규격'의 기준 예시다. 파일 이름 규칙(01 §5.1): 시안 원본 docs/redesign/tools/performance/, 빌드 결과 docs/redesign/assets/performance.html, 규격 docs/redesign/05-performance.md.
- 같은 폴더에서 다른 워커가 src/ 를 구현·커밋 중이다. src/ 는 읽기만 하고 수정·커밋하지 말 것. 자기 파일도 커밋하지 않는다(코디네이터가 커밋).
- 데이터는 public-sample/fixtures(성과 API 응답). 성과 화면 설계 시험 보고서 .omc/design/16-dryrun-plan.md, 18-dryrun-plan-2.md 의 갭(특히 '성과 시안에서 확정' 항목: P-03f 행 라벨 열·평가금 위치·값 열, P-02f·P-04f 범례·끝 라벨·y축, KPI 칸 실측)을 이 시안에서 확정한다.

## 할 일
1. 홈 시안과 같은 셸·토큰·hover 구조로 성과 화면 시안(1440 기준, 1280·1920·레일·다크·global, ?state= 변형)을 만든다. 배치·높이는 02 §4.3(r1 136 · 띠 40 · r2 352 · r3 268 · r4 252), 지표는 02 §5(R1 총자산 · R2 투자 '집계 준비 중' · R3 내 돈, 묶음 선택 시 운용 수익률·하락 폭), P-02f 수익률 차트(가격 선 정리, 재산정 제외 선, CPI 물가 점선은 미수집이라 숨김), P-03f 8행 발산 막대 + 표로 보기, P-05f 요인·종목 기여(식 줄), P-04f 하락 폭(가격 기준 표기), 재산정 띠. 문구는 03 §5 규칙, hover 는 03 §4 의 성과 틀. 샘플 값은 실제 픽스처.
2. 검증: tools/page.mjs(--qa, --dom→textcheck, --shot, --rect→chroma)로 겹침·넘침 0, 문구 위반 0, 유채색(데이터 인코딩 제외) 3% 이하, 대비 표본 실측. 스크린샷은 .omc/design/visual/perf/ 에.
3. docs/redesign/05-performance.md: 04-home.md 와 같은 구성(목적·첫 화면, 배치 실측, 카드별 규격(데이터·표현·토큰·문구·hover·상태·접근성), 상태 변형, 시안 파일, 구현 대응표(src/cl/Performance.jsx 등 파일:라인), 남은 위험, 결정 기록, 출처). '성과 시안에서 확정'으로 남아 있던 항목을 모두 확정 값으로.
4. 02·03 와 달라진 값이 있으면 05 결정 기록에 쓰고, 02·03 수정 요청 목록을 worker_done 에(직접 수정 금지).

## 산출물
docs/redesign/tools/performance/(원본), docs/redesign/assets/performance.html, docs/redesign/05-performance.md, 스크린샷.
완료 시 worker_done 에 경로, 확정한 값 목록, 검증 결과, 02·03 수정 요청.
