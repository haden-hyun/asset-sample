# Task: 팝업(오버레이) 기능 정의 + 와이어프레임 설계

## 맥락
- 레포: C:\Users\BV-HYUNHAEJUN\orca\asset-sample (브랜치 redesign). 정본 docs/redesign/ 00~04(+ 작성 중인 05-performance). 사용자 요청: "기존에 개별 항목을 클릭하면 팝업이 나왔다. 팝업 기능 정의 및 와이어프레임 설계도 고려해."
- 현행 코드의 팝업류를 근거로 삼는다: src/cl/PriceDrawer.jsx(ItemDrawer, ?item=&ip= 종목 시세 드로어), Lineage.jsx 노드 상세(?node=), Search.jsx 찾기 팔레트, parts.jsx InfoTip(용어 툴팁·좁은 폭 시트), Shell.jsx ⋯ 팝오버·신뢰 상세, Data.jsx 확인 창, Allocation 저장 확인 등. 전수 조사해 '무엇을 클릭하면 무엇이 열리는가'를 표로.
- 설계 문서의 오버레이 규칙: 02 §2(오버레이 O1~O4, 오른쪽 슬롯 480), 03 §4(hover 틀·1.4.13), 04 홈의 클릭 동작(종목 → X-01 드로어 등). hover 와 클릭 팝업의 역할 구분을 명확히 해야 한다(hover = 미리보기, 클릭 = 깊이 보기·행동).
- 같은 폴더에서 다른 워커들이 src/(구현, 커밋함)와 docs/redesign/tools/performance·05-performance.md(성과 시안)를 작업 중이다. 그 파일들은 건드리지 말 것. 자기 산출물도 커밋하지 않는다(코디네이터가 커밋).

## 할 일
1. 현황: 클릭으로 열리는 모든 팝업·드로어·모달·팝오버·시트 목록(트리거, 열리는 것, 내용, URL 상태, 닫기, 포커스 처리, 파일:라인).
2. 분류 체계 정의: 오른쪽 드로어(상세 보기) / 중앙 모달(확인·입력·찾기) / 팝오버(설정·짧은 상세) / 툴팁(hover, 03 §4 소관)의 용도·크기·위치·겹침 규칙. 한 번에 하나, 교체 규칙, 스택 금지 여부, URL 딥링크 규칙, 뒤로 가기 동작, 포커스 트랩·복귀, Esc, 바깥 클릭, 스크롤 잠금, 1280~1920·레일 상태에서 위치.
3. 기능 정의: 팝업 기능 ID(기존 X-01·L-05·O1~O4 재사용, 신규는 02 §1.5 규칙으로) 표 — 트리거(어느 화면 어느 요소), 목적, 내용 섹션, 행동(버튼), 데이터(API·필드, fixtures 확인), 우선순위. 홈·성과 등 화면 요소에서 클릭 시 어디로 가는지(팝업 vs 화면 이동) 매핑표.
4. 와이어프레임: 팝업 종류별 ASCII 와이어 + 종목 시세 드로어(X-01)는 섹션 배치·높이·스크롤 영역까지 상세(시세 차트·기간·보유·매매·배당 등 현행 내용 재배치), 노드 상세, 찾기 팔레트, 표시 설정, 신뢰 상세, 확인 모달. 문구는 03 §5 규칙.
5. 시각 시안: docs/redesign/tools/overlays/(원본) → docs/redesign/assets/overlays.html. 홈 시안 위에서 클릭하면 실제로 열리는 형태(홈 시안 구조 재사용, 토큰 03), 라이트·다크, 키보드(Tab·Esc·포커스 복귀) 동작. docs/redesign/tools/page.mjs 로 겹침·문구 검사.
6. 문서: docs/redesign/06-overlays.md (04-home.md 구성 참고: 규칙 → 분류 → 기능 정의표 → 와이어 → 상호작용·접근성 → 시안 파일 → 구현 대응표(파일:라인) → 결정 기록 → 출처). 02·03·04 와 달라지는 값은 결정 기록과 worker_done 수정 요청 목록으로(직접 수정 금지).

## 산출물
docs/redesign/06-overlays.md, docs/redesign/tools/overlays/, docs/redesign/assets/overlays.html, 스크린샷(.omc/design/visual/overlays/).
완료 시 worker_done 에 팝업 목록·분류 요약, 기능 ID 목록, 검증 결과, 02·03·04 수정 요청.
