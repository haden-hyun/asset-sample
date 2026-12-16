# 02 · 레퍼런스 리서치: Awwwards 트레이딩·자산관리 대시보드

- 작성일 2026-12-15 · 범위: 데스크톱 웹만, 구조·레이아웃·컬러 위주(카피 제외)
- 방법: awwwards 페이지를 HTML로 받아 원본 이미지(`assets.awwwards.com/...`, 1600×1200 목업)를 직접 열어 판독했다. 
  **px 값은 목업 이미지에서 비율로 잰 추정치**다(실제 CSS는 공개되지 않음). 추정은 `(추정)`으로 표시했다.
- 한계: awwwards에는 "좌측 패널형 개인 자산 대시보드" 자체가 드물다. 핀테크 항목 대부분은 마케팅 랜딩 페이지였다. 그래서 대시보드 UI가 실제로 보이는 항목을 우선했고, 랜딩 페이지는 차용 포인트 한두 개만 적었다(§2 표의 "관련도").

---

## 0. 현재 우리 셸(비교 기준)

| 항목 | 현재 | 근거 |
|---|---|---|
| 내비 | 상단 헤더 가로 내비. 읽는 화면 6개(홈·성과·보유·매매·배분·배당)와 구분선 뒤 '데이터' | `src/cl/Shell.jsx:13-20`, `:30`, `:230` |
| 헤더 | sticky, 높이 56px, 본문 최대 폭 1280px, 좌우 패딩 32px | `src/cl/cl.css:28-29` |
| 헤더 요소 | 브랜드 → 내비 → 검색(Find) → 신뢰 배지(기준일·주의 n) → ⋯(표시 설정·로그아웃) | `Shell.jsx:229-236`, 배지 `:57-69` |
| 신뢰 줄 | 헤더 아래 조건부 줄(min-height 41px). 기준일 종가, 휴장, 재산정, 갱신 중, 환율 지연, 배당 지연. "자세히"를 누르면 상세 dl이 펼쳐진다. 주의가 없으면 줄을 그리지 않는다 | `Shell.jsx:74-123`, `:93-94`, `cl.css:47`, `:55` |
| 본문 | `main` max-width 1280, padding 28/32/48 | `cl.css:58` |
| 테마 | 라이트·다크·기기 설정, 상승 색 선택 | `Shell.jsx:166-185`, `src/styles/tokens.css:3-51` |
| 컬러 | 틸 accent `#0F766E`(다크 `#2DD4BF`), 상승·하락 red/blue/green, 품질 상태 q-ok·q-part·q-bad, 계좌 유형 색 a-* | `tokens.css:5`, `:7`, `:9`, `:16` |

**시사점**: 데이터 신뢰 표시(기준일·주의·원천 상태)가 이미 1급 기능이다. 사이드바로 옮겨도 이 요소들이 **항상 보이는 자리**를 잃으면 안 된다. 지금은 헤더 배지와 조건부 줄로 나뉘어 있다.

---

## 1. 메인 레퍼런스: Algorithmic Trading Dashboard (OnlyGenius)

- URL: https://www.awwwards.com/inspiration/desktop-algorithmic-trading-dashboard
- 사이트: https://www.awwwards.com/sites/algorithmic-trading-dashboard · 제작 ZeeFrames UI UX Design Agency · Honorable Mention(2026-03-30, 검색 결과 스니펫 기준)
- 같은 묶음 요소: Dashboard / Dashboard Layout / Dashboard Screens / Font & Colors Scheme / Mobile
  - 이미지: `.../element/2026/03/69ba4687cd926233617474.png`(desktop), `69ba44e973816642625323.png`(dashboard), `69ba44e94946a211935151.png`(layout), `69ba45016906a585679047.png`(font·colors)

### 1.1 레이아웃 골격

```
┌──────────────┬──────────────────────────────────────────────────────────────┐
│ LOGO     [⇤] │ (breadcrumb: Dashboard › Manage › 상세)        [보조][위험][주]│
│──────────────│ 페이지 제목 H1                                               │
│ ▣ Dashboard  │ 부제 / "Last updated: 24 Apr 2025"                           │
│ ⇅ Incomes    │ [탭: Dashboard | General | Subscriptions | Security | Logs]  │
│ ◎ Clients ■  │ [필터칩 All clients ▾][All status ▾][× Clear]   [Select date]│
│ ◇ Algorithms │ ┌KPI┐┌KPI┐┌KPI┐┌KPI┐   ← 4열 KPI 카드(값+전월 대비)         │
│ …(14개 평면) │ ┌ 차트(영역) ─────┐┌ 차트(막대) ─────┐ ← 2열 차트          │
│              │ ┌ 표(정렬·검색·Date range·페이지네이션) ──────────────────┐  │
│ ─────────    │                                                              │
│ 🎁 Promo     │                                                              │
│ 🔔 Notif (24)│                                                              │
│ 👤 사용자 ▾  │                                                              │
└──────────────┴──────────────────────────────────────────────────────────────┘
```

| 요소 | 관찰 | 근거 이미지 |
|---|---|---|
| 좌측 패널 폭 | 전체 폭의 약 17%. 1440 기준 **약 240px**(추정) | desktop, dashboard |
| 패널 구성 | 상단은 워드마크와 접기 아이콘(⇤). 그 아래 1단 평면 메뉴 14개(그룹 헤더 없음). 하단 고정 영역에 프로모션 항목, 알림(카운트 배지), 사용자 카드(아바타·이름·역할·▾) | dashboard(Billing 화면) |
| 활성 표시 | 채운 파란 pill(`#2563EB` 계열) + 흰 텍스트 | desktop |
| 아이콘 레일 | **접힌 상태 변형이 존재**한다. 아이콘만 남은 약 56px 레일에서 활성 아이콘만 파란 칩으로 표시 | layout(우측 'Nasir Ali' 화면) |
| 글로벌 헤더 | **없음**. 상단 바 대신 각 페이지 머리(H1·부제·우측 액션 버튼)가 그 역할을 한다. 상세 화면에만 breadcrumb | desktop |
| 데이터 신선도 | 페이지 머리 부제에 `Last updated: 24 Apr 2025`, 우측에 `Sync new` 버튼 | dashboard |
| 기간 선택 | 전역이 아니다. **카드마다** `Last 6 months ▾` 드롭다운이 달려 있고, 표에는 `Date range`·`Select date` | desktop, dashboard |
| 푸터 | 없음. 표 하단의 `7 of 104 row(s) showing`과 페이지네이션이 사실상 유일한 하단 정보 | desktop |
| 그리드 | KPI 4열(또는 3열) → 차트 2열 → 전폭 표. 카드 간격 약 16px(추정) | desktop |
| 정보 밀도 | 중상. 본문 약 13px, 카드 라벨 11~12px(추정). 표 행 높이 약 40px(추정) | dashboard |

### 1.2 차트·컬러·타이포

- **다크 전용**이다. 배경 `#18181A`("Racing Green"으로 명명했지만 실제로는 near-black), 단계형 회색 4톤. 주 강조는 `#2563EB`("Blue Orchid")와 4단 블루 램프(font·colors 이미지에서 HEX와 RGB 표기 확인).
- 차트: 그라데이션 채움 영역 차트(파랑 → 투명), 2계열 겹친 영역(파랑·주황), 둥근 막대. **월별 막대를 무지개색(파·초·주·노·분·보)으로 칠한 화면도 있다**. 의미 없는 색 인코딩이다.
- 손익 표기: `+$` 초록, `-$` 빨강. 상태 배지는 Active(초록), Limited(주황), Failed(빨강) 채움 칩.
- 타이포: 단일 산세리프 그로테스크. Inter 또는 Geist 계열로 보이나 확인되지 않았다(추정). 큰 숫자는 굵게 20~24px(추정). 숫자 전용 서체는 없다.

### 1.3 차용 / 회피

| 차용 | 회피 |
|---|---|
| 좌측 패널의 **상단 브랜드와 접기 버튼, 하단 고정 영역(알림·사용자)** 3단 구조 | 메뉴 14개를 그룹 없이 나열한 평면 목록. 우리는 읽기 6개와 다루기 1개라는 구분이 이미 있다(`Shell.jsx:29-30`). 그룹 헤더로 살려야 한다 |
| 펼침(약 240px)과 아이콘 레일(약 56px) 두 상태 | 무지개 막대. 우리 팔레트는 의미 기반(계좌 유형 a-*, 상승·하락, 품질 q-*)이라 충돌한다 |
| 페이지 머리에 `Last updated`와 `Sync`를 두는 신선도 표기 패턴 | 카드마다 따로 기간 드롭다운을 두는 방식. 화면 안 기준 기간이 제각각이 되어 **기준일 일관성**을 해친다 |
| KPI 4열 → 차트 2열 → 전폭 표의 세로 리듬 | 글로벌 헤더가 없어 검색과 기준일이 화면마다 위치를 잃는 구조 |
| 표 하단 "n of N rows"와 페이지네이션 | 다크 전용. 우리는 라이트·다크·시스템 3모드다(`Shell.jsx:166-177`) |

---

## 2. 추가 레퍼런스(awwwards 내 10건)

| # | 이름 | URL | 유형 | 관련도 |
|---|---|---|---|---|
| R1 | Mathical (Honorable Mention) | https://www.awwwards.com/sites/mathical · 요소 https://www.awwwards.com/inspiration/dashboard-mathical | 개인 재무 계획 웹앱(React+Django) | ★★★ |
| R2 | Phöpet: Sidebar Dashboard | https://www.awwwards.com/inspiration/sidebar-dashboard-phopet-ai | SaaS 대시보드(비금융) | ★★☆ (사이드바 구조만) |
| R3 | The Bluejack Group Dashboard | https://www.awwwards.com/sites/the-bluejack-group-dashboard | 고객용 성과 대시보드 | ★★☆ |
| R4 | Hole Money: finance manager | https://www.awwwards.com/sites/hole-money-finance-manager | 개인 가계부(iOS·macOS) | ★★☆ (정보 구조만) |
| R5 | Capital Companion (Nominee 2025-04-21) | https://www.awwwards.com/sites/capital-companion | AI 트레이딩 보조(랜딩) | ★☆☆ |
| R6 | Infinity Signal (Nominee 2026-08-23) | https://www.awwwards.com/sites/infinity-signal | 트레이딩 시그널 대시보드(랜딩) | ★☆☆ |
| R7 | Wealthsimple.com (SOTD 2017-03-10, 7.28) | https://www.awwwards.com/sites/wealthsimple-com | 자산관리(마케팅) | ★☆☆ |
| R8 | Uno Re Risk Investment App | https://www.awwwards.com/inspiration/thumbnail-uno-re-risk-investment-app | 투자·보험 웹앱 | ★☆☆ |
| R9 | Grassfeld AI-Budgeting App (HM 2026-08-05) | https://www.awwwards.com/sites/grassfeld-ai-budgeting-app | 개인 예산(랜딩) | ★☆☆ |
| R10 | Pomelo Dashboard | https://www.awwwards.com/inspiration/dashboard-pomelo | 핀테크 인프라(랜딩) | ☆☆☆ (제외 권장) |

검색 출처: https://www.awwwards.com/inspiration/search?text=dashboard%20finance , `...?text=investment%20dashboard` , `...?text=banking%20dashboard`. 이 검색에서 Astraeus Wealth Tech, KAIB Invest, AI in Banking UX Design도 나왔지만 모두 마케팅 사이트여서 표에서 뺐다.

### R1. Mathical: 좌측 패널 + KPI 스트립 + 투영 차트 (가장 가까운 사례)
- 설명(사이트 meta): "A web app to help young users plan their financial future … simple, elegant data visualization. Built with React + Django."
- 이미지: `.../element/2025/11/6920477b8a4b5317487738.png`
- 골격
  - 좌측 패널: 둥근 모서리의 **떠 있는 패널**, 폭 약 16%(1440 기준 약 230px, 추정). 아이콘과 대문자 라벨로 된 메뉴 5개(Dashboard·Earnings·Spending·Investments·Future plans). 항목 사이 hairline, 활성 항목은 회색 블록. 하단은 비어 있다.
  - 헤더: 가운데 워드마크, 우측 아바타만 있는 얇은 바(약 90px, 추정). 검색 대신 **자연어 질의 바**를 본문 첫 줄 카드로 두었다.
  - 본문 1행: 전략 선택(드롭다운과 Edit) 카드, 질의 카드 2분할.
  - 본문 2행: **KPI 스트립 1줄 7칸**(Net worth·Debt·Savings·Assets·Investments value·Monthly income·Monthly expenses). 일부 칸에 변화율 칩.
  - 본문 3행: 큰 차트 카드를 가로 캐러셀로 배치(Net worth projection 막대, Cashflow distribution treemap 변형, Investments).
  - 푸터 없음.
- 컬러·차트: 검정 바탕에 파스텔 카드(크림·인디고·핑크·라임). 둥근 캡슐 막대는 "실적(채움) 대 목표(옅은 바탕)"를 한 막대에 겹쳐 보여 준다.
- 차용: **순자산 → 부채 → 현금 → 투자 → 월 유입·유출 KPI 스트립 한 줄**(우리 홈 상단 요약에 맞다). 캡슐 막대의 "목표 대비 채움" 표현(목표·리밸런싱 화면).
- 회피: 카드마다 원색을 다르게 칠한 장식 컬러. 차트 캐러셀(가로 스크롤은 데스크톱 비교 분석에 불리). 숫자를 `€536K`로 축약 표기하는 방식(신뢰 서비스에서는 정밀값이 필요하다).

### R2. Phöpet Sidebar Dashboard: 그룹 헤더가 있는 사이드바
- 이미지: `.../element/2024/10/67187292e41ba897109580.jpg`
- 골격: 좌측 패널 폭 약 17%(1440 기준 약 240px, 추정). 배경은 본문보다 한 톤 어둡다. 상단 로고, 그 아래 **섹션 라벨(ACTIONS / YOUR SPACE / ADMIN)과 아이콘 메뉴**. 헤더는 본문 우측 상단의 유틸 칩 3개(토큰 잔량·언어·사용자). 본문은 2열 카드 그리드(좌: 이력 표, 우: 상태 KPI 2칸 + 구독 카드). 푸터 없음.
- 차용: **섹션 라벨로 메뉴를 묶는 방식**. 우리라면 '보기(홈·성과·보유·매매·배분·배당)'와 '관리(데이터·흐름)' 두 그룹. 헤더 우측 "상태 칩" 자리(우리는 기준일 배지).
- 회피: 단색 오렌지 텍스트만으로 위계를 만드는 방식. 대비가 약하다.

### R3. The Bluejack Group Dashboard: 요약 서술 + KPI 4칸, 상단 탭 내비
- 설명(meta): 마케팅 성과 대시보드. AI, 히트맵, 세션 녹화, 이메일 워밍.
- 이미지: `.../element/2026/09/6aaebe41131db451422911.jpg`
- 골격: **상단 가로 탭 내비**(Summary·Email Health·Website·Heatmaps·Recordings·AI Presence), 헤더 높이 약 64px(추정), 활성 탭은 밑줄. 본문 폭이 좁고(약 870px, 추정) 가운데 정렬. 맨 위에 서술형 요약 단락, 그 아래 "Since you were last here …" 변화 한 줄, 다시 그 아래 KPI 4칸(값, 단위, 비교 문구). 라이트 테마, 세리프 본문과 산세리프 숫자.
- 차용: **"지난 방문 이후 변화" 한 줄**. 개인 자산에서 "지난 확인 이후 평가액 ±, 신규 체결 n건" 같은 델타 요약에 맞다. 넉넉한 여백의 KPI 행.
- 회피: 상단 탭 내비. 사용자가 선호하는 좌측 패널과 반대다. 서술형 요약은 카피 영역이라 이번 단계 범위 밖이다.

### R4. Hole Money: 소득원·계좌·지출 그룹 구조
- 설명(meta): "A simple personal finance manager for iPhone, Mac, and iPad … native, minimalist Apple-style design … light and dark themes."
- 이미지: `.../element/2026/10/6adf422a4ebf0566088438.png`(모바일 목업 중심. macOS 앱이 있다고 하나 이미지는 확인하지 못함)
- 구조: 월 단위 머리 → `Income sources`·`Accounts`·`Expenses` 섹션. 각 섹션에 합계가 우측 정렬로 붙고 접을 수 있으며, 안에 아이콘 타일과 금액.
- 차용: **계좌를 '묶음 + 합계'로 접는 패턴**. 우리의 "계좌 11개, 관리 묶음 7개"(`README.md`) 구조를 사이드바 계좌 스위처나 보유 화면 그룹 헤더에 적용할 수 있다.
- 회피: 모바일 하단 탭바(범위 밖).

### R5. Capital Companion: 시세 카드의 기준 시각 표기
- 이미지: `.../element/2025/04/67f133b49455f201384006.png`
- 랜딩 페이지라 레이아웃은 참고할 수 없다. 다만 시세 카드에 **`04/03 08:00 PM ET` 형태로 기준 시각과 시간대를 값 옆에 우측 정렬**했다.
- 차용: 가격·평가액 옆 마이크로 타임스탬프. 우리 PriceDrawer와 보유 표의 "종가 기준일" 셀 표기에 쓸 수 있다.

### R6. Infinity Signal: 티커 스트립 = 상태 바 아이디어
- 설명(meta): "Open-source, hedge fund-grade trading signal dashboard … cyberpunk glassmorphic GUI."
- 이미지: `.../submissions/2026/08/6a792ff23d241178176035.png`, `.../element/2026/08/6a79323f6ca15060068147.png`
- 관찰: 화면 폭 전체에 걸친 **얇은 티커 스트립**(약 40px, 추정). 모노스페이스, ▲·▼ 글리프와 색. 우하단에 고정된 `ASK ⌘K` 플로팅 버튼.
- 차용: 상태 정보를 한 줄 고정 스트립으로 보여 주는 형식. 우리 하단 상태 바(§3)의 형태 근거다. `⌘K` 커맨드 검색 단축키 표기.
- 회피: 네온 그라데이션과 글래스모피즘. 신뢰가 중요한 개인 자산 서비스와 어긋난다.

### R7. Wealthsimple.com: 절제된 2색 브랜드
- 사이트 정보: SOTD 2017-03-10, Design 7.51 / Usability 6.88. 등록 색 `#49c5b6`(틸), `#ECD06F`(머스터드). 태그에 "Navigation Menu", 요소로 "Progressive Disclosure".
- 차용: **틸 1색 accent와 보조 웜톤 1색**이라는 절제. 우리 accent `#0F766E` 틸(`tokens.css:5`)과 방향이 같아 현재 브랜드를 유지할 근거가 된다. 점진적 공개(신뢰 줄의 "자세히" 펼침, `Shell.jsx:111-113`)도 같은 원리다.

### R8. Uno Re Risk Investment App
- 이미지: `.../element/2022/09/632b0207b4706916742640.png`
- 관찰: 상단 pill 헤더(로고·탭 2개·Connect wallet). 본문은 중앙 1열 약 680px(추정). "My Portfolio"와 "Verified Protocols"를 **경계선 위 라벨 칩**으로 구분. 검색과 필터 체크박스, 목록 카드에 연수익률 칩.
- 차용: 거의 없다. 섹션 경계선 위 라벨 칩은 섹션 구분 표현 후보 정도. 회피: 좁은 중앙 1열은 데스크톱 정보 밀도가 낮다.

### R9. Grassfeld AI-Budgeting App
- 이미지: `.../element/2026/07/6a69e88a753ca157296472.png`. 마케팅 랜딩이다.
- 차용: 예산 카드의 **"사용 82% · 남음 18% · 기간 Feb 5 → Mar 5 · Today 마커" 진행 바**. 목표 대비 진척(배당 목표, 목표 비중) 표현 후보.

### R10. Pomelo Dashboard
- 이미지: `.../element/2026/05/69f9e0370341f980131959.png`. 노트북 목업 속 랜딩 히어로뿐이라 대시보드 UI가 없다. **레퍼런스에서 제외하길 권한다.**

> 대체 소스(Dribbble·Behance)는 쓰지 않았다. awwwards만으로 대시보드 UI가 보이는 사례 5건(메인, R1~R4)을 확보했다.

---

## 3. 종합: 좌측 패널형 자산 대시보드의 공통 패턴

### 3.1 패턴 비교표

| 패턴 | OnlyGenius(메인) | Mathical R1 | Phöpet R2 | Bluejack R3 | 기타 | 우리 현재 |
|---|---|---|---|---|---|---|
| 좌측 패널 폭 | 약 240px(추정) | 약 230px, 떠 있는 패널 | 약 240px | 없음(상단 탭) | — | 없음(상단 내비, `cl.css:28`) |
| 메뉴 그룹 헤더 | 없음(14개 평면) | 없음(5개) | **있음**(3그룹) | — | — | 구분선으로 2분할(`Shell.jsx:230`) |
| 접힘 / 아이콘 레일 | **있음**(약 56px 변형) | 없음 | 없음 | — | — | 없음 |
| 계좌·대상 스위처 위치 | 본문 상단 필터 칩(All clients ▾) | 본문 첫 카드(전략 드롭다운) | 헤더 유틸 칩 | — | Hole Money: 섹션 그룹 | 화면별 필터 |
| 사용자·설정 위치 | 패널 하단 사용자 카드 | 헤더 우측 아바타 | 헤더 우측 | 헤더 우측 | — | 헤더 ⋯ 시트(`Shell.jsx:234`) |
| 알림 | 패널 하단, 카운트 배지 | 없음 | 없음 | 없음 | — | 신뢰 배지 "주의 n"(`Shell.jsx:68`) |
| 글로벌 헤더 | 없음(페이지 머리로 대체) | 얇은 바(로고·아바타) | 우측 유틸만 | 탭 헤더 | — | 56px sticky |
| 글로벌 KPI | 페이지별 KPI 4칸 | **KPI 스트립 7칸** | 상태 KPI 2칸 | KPI 4칸 | — | 홈 화면 내부 |
| 검색 | 표 단위 Search | 자연어 질의 카드 | 없음 | 없음 | Infinity: ⌘K | 헤더 Find(`Shell.jsx:232`) |
| 기간 선택 | **카드별** 드롭다운 + 표 Date range | 없음(전략 단위) | 없음 | "last 30 days" 고정 | Grassfeld: 기간 칩 | 화면별 |
| 데이터 신선도 | 페이지 머리 `Last updated` + `Sync new` | 없음 | 없음 | "Since you were last here" | Capital: 값 옆 시각·시간대 | 헤더 배지 + 신뢰 줄(`Shell.jsx:57-123`) |
| 상태바형 푸터 | 없음 | 없음 | 없음 | 없음 | Infinity: 티커 스트립(상단) | 없음 |
| 테마 | 다크 전용 | 다크 바탕 + 파스텔 카드 | 라이트 | 라이트 | Hole Money: 라이트·다크 | 라이트·다크·시스템 |

**관찰 요약**
1. 좌측 패널 폭은 **약 230~240px**로 수렴하고, 접힘 상태는 **약 56px 아이콘 레일**이다(메인만 확인, 나머지는 단일 상태).
2. 사이드바형은 **글로벌 헤더를 얇게 하거나 없애고** 페이지 머리(H1과 우측 액션)로 대신하는 경향이 있다. 그 대가로 신선도와 검색이 화면마다 흩어진다(메인의 약점).
3. **상태바형 푸터는 조사한 awwwards 사례 중 어디에도 없다.** 비슷한 형식은 Infinity Signal의 티커 스트립뿐이다. 즉 업계 관례라기보다 **우리 서비스의 차별점 후보**다(추정: IDE나 터미널형 트레이딩 툴에서는 흔한 패턴이지만 이번 조사 범위 밖).
4. 기간 선택은 "카드별"(메인)과 "고정"(R3)으로 갈린다. **전역 기간 선택은 조사 사례에서 확인되지 않았다.**

### 3.2 우리 서비스에 맞춘 추천 패턴

전제: 개인 1인 사용, 계좌 11개와 묶음 7개, **종가 기준일 기반**(실시간 아님), 데이터 신뢰 표시가 핵심(`README.md`, `Shell.jsx:74-123`).

| # | 추천 | 내용 | 근거 |
|---|---|---|---|
| P1 | **좌측 패널 240px ↔ 아이콘 레일 56px** | 상단은 브랜드와 접기 버튼. 그룹 '보기' 6개, 그룹 '관리'(데이터·흐름). 하단 고정 영역은 표시 설정과 로그아웃. 접힘 상태는 localStorage에 저장 | 메인(레일 변형), R2(그룹 헤더). 현재 NAV 6개와 DATA_NAV 분리(`Shell.jsx:13-20`, `:29`)를 그대로 그룹으로 옮길 수 있다. 아이콘 SVG도 이미 있다(`:14-19`) |
| P2 | **계좌·묶음 스위처는 패널 상단(브랜드 바로 아래)** | "전체 / 묶음 7 / 계좌 11" 드롭다운. 하나를 고르면 모든 화면에 적용된다 | 메인은 본문 필터 칩이라 화면마다 다시 골라야 한다. R4는 묶음과 합계를 접는 구조. 전역 범위 선택은 내비와 같은 층위에 두는 편이 일관된다(추정, 설계 판단) |
| P3 | **얇은 글로벌 헤더(48~56px)는 유지** | 좌: 페이지 제목/breadcrumb. 중: 검색(⌘K). 우: **기준일 배지(항상 표시)**와 기간 선택(성과·매매처럼 기간이 필요한 화면에서만 활성) | 메인처럼 헤더를 없애면 기준일 위치가 흔들린다. 우리 배지는 이미 헤더에 있고(`Shell.jsx:57-69`) 사용자에게 학습되어 있다. ⌘K는 R6 |
| P4 | **기간 선택은 "화면 단위 1개"** | 카드별 드롭다운은 금지. 한 화면의 모든 카드는 같은 기간과 같은 기준일을 쓴다 | 메인의 카드별 기간은 기준 혼재를 부른다(§1.3 회피). 신뢰 서비스에서 "이 숫자는 어느 기간·기준일인가"가 화면 단위로 하나여야 한다 |
| P5 | **하단 상태 바(약 28~32px, 본문 영역 하단 sticky)** | 좌: 기준일 종가와 반영 시각. 중: 원천 상태(국내·미국 시세, 환율, 배당: 정상/멈춤). 우: 집계 갱신 중·재산정 n건·휴장. 누르면 지금의 신뢰 상세(dl)를 위로 펼친다 | 지금의 신뢰 줄은 **주의가 없으면 사라져서**(`Shell.jsx:93-94`) "이상 없음"을 확인할 상설 자리가 없다. 상태 바는 항상 1줄로 존재해 정상 상태도 보여 준다. 형식 근거는 R6 티커 스트립. 사례에 없는 패턴이라 **차별점이면서 검증이 필요한 가설**이다 |
| P6 | **페이지 머리 = H1 + 짧은 델타 한 줄 + 우측 액션** | 예: "지난 확인 이후 ±, 신규 체결 n건"(카피는 다음 단계) | R3의 "Since you were last here", 메인의 `Last updated` |
| P7 | **홈 상단 KPI 스트립 1줄(5~7칸)** | 순자산·평가손익·현금·투자·월 배당 등. 이어서 2열 차트, 그 아래 전폭 표 | R1의 KPI 스트립, 메인의 KPI → 차트 → 표 리듬 |
| P8 | **값 옆 마이크로 타임스탬프** | 가격과 평가액 셀, PriceDrawer에 "MM/DD 종가"를 작게 | R5(`04/03 08:00 PM ET`) |
| P9 | **컬러: 현 틸 accent 유지, 의미 색 체계 유지** | 무지개 범주색과 네온 금지. 활성 내비는 accent-wash 배경과 accent 텍스트(라이트), 다크에서는 채운 칩 | R7(틸 1색 절제), 메인의 무지개 막대 회피. 기존 토큰 `--accent`·`--accent-wash`·`--q-*`·`--a-*`(`tokens.css:5,9,16`) |

### 3.3 권장 와이어 골격(데스크톱 1440 기준, 수치는 출발값)

```
┌────────────┬────────────────────────────────────────────────────────────┐
│ ◼ 내 자산 ⇤│ 성과 › 기간 수익률          [⌘K 검색]   [기간 ▾] [● 10/23 종가]│ 56
│ [전체 ▾]   ├────────────────────────────────────────────────────────────┤
│ 보기       │ H1  · 델타 한 줄                               [액션]       │
│ ⌂ 홈       │ ┌KPI┐┌KPI┐┌KPI┐┌KPI┐┌KPI┐                                    │
│ ↗ 성과 ■   │ ┌ 차트 ───────────────┐┌ 차트 ───────────────┐              │
│ ▦ 보유     │ ┌ 표 ─────────────────────────────────────────┐              │
│ ⇅ 매매     │                                                             │
│ ⚖ 배분     │                                         (본문 max ≈ 1280)    │
│ ◎ 배당     │                                                             │
│ 관리       │                                                             │
│ ⛁ 데이터   │                                                             │
│ ─────      ├────────────────────────────────────────────────────────────┤
│ ⚙ 표시     │ ● 10/23 종가 · 18:40 반영 │ 국내 정상 · 미국 정상 · 환율 지연 2일 │ 재산정 1 ▴│ 30
└────────────┴────────────────────────────────────────────────────────────┘
  240 (접힘 56)
```

### 3.4 다음 단계로 넘길 미결 사항
1. 상태 바(P5)와 헤더 기준일 배지(P3)가 **중복**된다. 배지는 '요약', 상태 바는 '상세'로 역할을 나눌지, 배지를 없앨지 IA 단계(01-ia)에서 결정해야 한다.
2. 계좌 스위처(P2)를 전역으로 둘 때, 현재 화면별 필터와 어떻게 공존할지(덮어쓸지 교집합일지).
3. 기간 선택(P4)이 없는 화면(보유·배분은 시점 스냅샷)에서 헤더 슬롯을 비울지, 기준일만 보여 줄지.
4. 1280px 미만 창(노트북)에서 패널을 자동으로 레일로 바꿀 임계값(추정 후보 1280).

---

### 부록: 확인한 이미지 원본
- OnlyGenius: `https://assets.awwwards.com/awards/element/2026/03/69ba4687cd926233617474.png`, `…/69ba44e973816642625323.png`, `…/69ba44e94946a211935151.png`, `…/69ba45016906a585679047.png`
- Mathical `…/element/2025/11/6920477b8a4b5317487738.png` · Phöpet `…/element/2024/10/67187292e41ba897109580.jpg` · Bluejack `…/element/2026/09/6aaebe41131db451422911.jpg` · Hole Money `…/element/2026/10/6adf422a4ebf0566088438.png` · Capital Companion `…/element/2025/04/67f133b49455f201384006.png` · Infinity Signal `…/element/2026/08/6a79323f6ca15060068147.png` · Uno Re `…/element/2022/09/632b0207b4706916742640.png` · Grassfeld `…/element/2026/07/6a69e88a753ca157296472.png` · Pomelo `…/element/2026/05/69f9e0370341f980131959.png`
