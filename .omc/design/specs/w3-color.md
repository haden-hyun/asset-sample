# Task: 현재 컬러맵 감사 + 적절성 평가 + 유지 기반 컬러맵 설계안

## 공통 맥락
- 레포: C:\Users\BV-HYUNHAEJUN\orca\asset-sample (개인 자산 포트폴리오 대시보드, React+Vite). README.md 먼저 읽을 것.
- 화면: src/cl/*.jsx (Shell.jsx=셸/헤더/내비, Home·Performance·Holdings(/portfolio)·Trades·Allocation·Dividend·Data·Lineage·Search·PriceDrawer 등), 스타일: src/styles/tokens.css, src/cl/*.css, 테마: src/lib/theme.jsx.
- 목적: 대시보드 디자인 재설계의 "앞단계"(기능 정의/IA, 와이어프레임, 컬러맵)를 확정하는 것. 최종 비주얼 디자인은 이후 단계.
- 제약: Web(데스크톱)만 고려. 모바일 무시. 문구/카피는 고려하지 말 것(디자인·구조 위주). 사용자는 "좌측 패널(사이드바) 내비게이션"을 선호(현재는 상단 헤더 내비).
- 소스 코드는 절대 수정하지 말 것. 산출물은 지정된 마크다운 파일 하나만 작성.
- 결과는 근거(파일:라인, 참고 URL)를 반드시 붙일 것. 추측은 추측이라고 표시.

## 할 일
1. 현 컬러 토큰 전수 추출: src/styles/tokens.css, src/lib/theme.jsx(라이트/다크/테마 전환), src/cl/*.css 의 하드코딩 색, 차트 색(src/cl/charts.js, perf-chart.js, contrib-chart.js, Donut.jsx). 토큰명→값(라이트/다크)→용도→사용처(파일:라인) 표.
2. 적절성 평가(정량+정성):
   - WCAG 대비비 계산(텍스트/배경, 보조텍스트, 상승/하락 색, 차트 시리즈 대 배경). 실제로 계산 스크립트(node 등)를 돌려 수치로 제시. 스크립트는 .omc/design/ 아래에만 둘 것.
   - 의미색 일관성: 한국 관례(상승=빨강, 하락=파랑) 준수 여부, 경고/정보/성공과 상승/하락 색 충돌 여부.
   - 차트 범주색 구분성(색각이상 시뮬레이션 관점 포함), 다크모드 동등성, 토큰 계층(primitive→semantic→component) 정리 상태, 하드코딩 누수.
   - 금융 대시보드로서의 적합성(정보 밀도, 장시간 열람 피로, 강조색 남용 여부).
3. 평가표: 항목, 현재 상태, 점수(1~5), 근거, 개선안.
4. 설계안: 현 컬러 아이덴티티는 최대한 유지하면서 좌측 패널/헤더/푸터/카드 표면층(surface elevation) 토큰을 포함한 정리된 토큰 맵(primitive/semantic/component) 제안. 변경은 최소화하고 바뀌는 토큰만 diff 형식으로 명시.

## 산출물
C:\Users\BV-HYUNHAEJUN\orca\asset-sample\.omc\design\03-color.md
완료 시 worker_done 에 파일 경로와 핵심 요약 10줄 이내.
