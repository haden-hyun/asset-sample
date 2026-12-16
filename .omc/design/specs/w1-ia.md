# Task: 현 대시보드 현황 파악 + 기능 정의 + 기능별 트리구조(IA) 설계

## 공통 맥락
- 레포: C:\Users\BV-HYUNHAEJUN\orca\asset-sample (개인 자산 포트폴리오 대시보드, React+Vite). README.md 먼저 읽을 것.
- 화면: src/cl/*.jsx (Shell.jsx=셸/헤더/내비, Home·Performance·Holdings(/portfolio)·Trades·Allocation·Dividend·Data·Lineage·Search·PriceDrawer 등), 스타일: src/styles/tokens.css, src/cl/*.css, 테마: src/lib/theme.jsx.
- 목적: 대시보드 디자인 재설계의 "앞단계"(기능 정의/IA, 와이어프레임, 컬러맵)를 확정하는 것. 최종 비주얼 디자인은 이후 단계.
- 제약: Web(데스크톱)만 고려. 모바일 무시. 문구/카피는 고려하지 말 것(디자인·구조 위주). 사용자는 "좌측 패널(사이드바) 내비게이션"을 선호(현재는 상단 헤더 내비).
- 소스 코드는 절대 수정하지 말 것. 산출물은 지정된 마크다운 파일 하나만 작성.
- 결과는 근거(파일:라인, 참고 URL)를 반드시 붙일 것. 추측은 추측이라고 표시.

## 할 일
1. 현황 감사: 라우트(App.jsx), 셸(Shell.jsx: 헤더·신뢰배지·표시설정·검색·드로어), 각 화면이 제공하는 기능/위젯/필터/인터랙션/데이터 원천(src/lib/queries.js, api)을 전수 목록화. 각 항목 근거로 파일:라인.
2. 문제점: 중복 기능, 깊이/위치가 어색한 기능, 전역 vs 화면 전용 기능 혼재, 좌측 패널 전환 시 걸리는 점.
3. 기능 정의서: 기능 ID, 기능명, 분류(전역/화면/보조), 사용자 목적, 사용 빈도 추정(높/중/낮), 우선순위(P0~P2), 현재 위치 → 제안 위치.
4. 제안 IA 트리: 좌측 패널 기준 1depth(주 메뉴 그룹)·2depth(하위 화면/탭)·3depth(화면 내 섹션/위젯) 트리. 전역 요소(헤더 영역, 좌측 패널 하단, footer 영역)에 붙을 기능도 트리에 포함. 대안 1개와 비교 후 추천안과 근거.
5. 현재 기능은 빠짐없이 매핑(삭제 제안 시 사유 명시).

## 산출물
C:\Users\BV-HYUNHAEJUN\orca\asset-sample\.omc\design\01-ia.md (현황표 → 문제점 → 기능정의표 → IA 트리(코드블록 트리) → 대안 비교 → 추천)
완료 시 worker_done 에 파일 경로와 핵심 요약 10줄 이내.
