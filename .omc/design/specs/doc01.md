# Task: docs/redesign/01-direction.md — 리팩토링 방향성과 코드 이관 계획
(공통 조건은 .omc/design/specs/docs-common.md 를 먼저 읽을 것)
## 내용
1. 재설계 목표와 원칙: 좌측 패널형 IA, 한눈에 읽는 그래프 중심, 데이터 신뢰 표시, 절제된 금융 톤, 샘플 → 운영 적용 전제(샘플 전용 요소는 VITE_SAMPLE 조건부), Web 데스크톱 우선(모바일 별도).
2. 확정 결정 요약표(영역별 한 줄): IA·셸·기간·그래프·수익률·컬러·글리프·hover·문구.
3. 코드 이관 계획(사용자 확정: 별도 refactor 디렉터리 없이 git 브랜치/워크트리 'redesign' 에서 src 를 단계별 수정, 단계마다 커밋, 운영 레포에 같은 순서로 이관). 단계: ① 토큰(03 §9 diff → src/styles/tokens.css) ② 셸(Shell.jsx: 좌측 패널·헤더·footer 상태바·레일·표시 설정) ③ 라우트(App.jsx 새 경로·옛 주소 리다이렉트·내부 링크 9곳·Search 색인) ④ 공통 부품(공통 툴팁 .cl-tip, 분리 트리맵, 경고 기준 대비 % 막대, ZeroBar/TargetRows/lineChart 확장, 상태 변형) ⑤ 홈 ⑥ 나머지 화면(성과 → 보유 → …) ⑦ 문구 정리(glossary.js, 13 규칙) ⑧ 운영 이관 체크(04 §7 의 항목 전부를 표로). 각 단계: 대상 파일(현행 코드 파일:라인 근거), 완료 기준, 검증 방법(빌드, 샘플 픽스처 화면 확인, 시각 대조 대상 시안), 위험.
4. 운영 적용 전 확인 사항(API 정의·데이터 요건: movers change_krw 부호, INVESTED 집계, twr_total_pct 범위, CPI 수집, 401 처리, tokens.css 대조 등)과 미결 목록(10-final-verify-2 §4 통합표 중 미결·위험만, 현재 상태로 갱신).
5. 다른 세션 작업 절차: 새 화면 시안을 만들 때·코드를 고칠 때 읽는 순서와 체크리스트.
