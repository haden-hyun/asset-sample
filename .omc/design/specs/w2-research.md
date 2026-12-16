# Task: 레퍼런스 리서치 — awwwards 트레이딩/자산관리 대시보드

## 공통 맥락
- 레포: C:\Users\BV-HYUNHAEJUN\orca\asset-sample (개인 자산 포트폴리오 대시보드, React+Vite). README.md 먼저 읽을 것.
- 화면: src/cl/*.jsx (Shell.jsx=셸/헤더/내비, Home·Performance·Holdings(/portfolio)·Trades·Allocation·Dividend·Data·Lineage·Search·PriceDrawer 등), 스타일: src/styles/tokens.css, src/cl/*.css, 테마: src/lib/theme.jsx.
- 목적: 대시보드 디자인 재설계의 "앞단계"(기능 정의/IA, 와이어프레임, 컬러맵)를 확정하는 것. 최종 비주얼 디자인은 이후 단계.
- 제약: Web(데스크톱)만 고려. 모바일 무시. 문구/카피는 고려하지 말 것(디자인·구조 위주). 사용자는 "좌측 패널(사이드바) 내비게이션"을 선호(현재는 상단 헤더 내비).
- 소스 코드는 절대 수정하지 말 것. 산출물은 지정된 마크다운 파일 하나만 작성.
- 결과는 근거(파일:라인, 참고 URL)를 반드시 붙일 것. 추측은 추측이라고 표시.

## 할 일
1. https://www.awwwards.com/inspiration/desktop-algorithmic-trading-dashboard 를 분석(레이아웃 구조, 좌측 패널, 헤더/푸터, 정보 밀도, 차트 스타일, 컬러/다크모드, 타이포).
2. awwwards.com 내 자산관리/wealth/portfolio/finance/fintech/investment dashboard 관련 inspiration·sites 를 추가로 6~10개 찾기 (예: awwwards.com/inspiration/... , awwwards.com/websites/... 검색 페이지). 접근 불가 시 웹검색으로 awwwards 내 URL을 찾고, 그래도 안 되면 Dribbble/Behance 대체 표기하되 awwwards 우선.
3. 각 레퍼런스: URL, 스크린샷/설명 요약, 레이아웃 골격(좌측 패널 폭/구성, 헤더 높이/요소, 푸터 유무/요소, 그리드 컬럼), 우리 대시보드에 차용할 점/피해야 할 점.
4. 종합: 좌측 패널형 자산 대시보드의 공통 패턴(패널 구성 요소, 접힘/아이콘 레일, 계좌 스위처 위치, 헤더의 글로벌 KPI/검색/기간선택, 상태바형 footer(데이터 신선도·동기화·시장상태) 등)을 표로 정리하고, 우리 서비스(개인 자산, 데이터 신뢰/기준일 표시 중요)에 적합한 패턴 추천과 근거.
5. 브라우저가 필요하면 orca 내장 브라우저나 WebFetch/WebSearch 사용. 리서치용으로 레포 코드는 현황 이해 정도로만 훑을 것.

## 산출물
C:\Users\BV-HYUNHAEJUN\orca\asset-sample\.omc\design\02-research.md
완료 시 worker_done 에 파일 경로와 핵심 요약 10줄 이내.
