# 07 · 진행 상황과 인수인계 (2026-12-18 기준, IA v2 마무리 · 사용자 수정보완 6건 · 2차 3건 · 드로어 매매 세로 점선 · 너비 조정 반영, 모두 커밋됨)

다른 세션이 이 폴더만 읽고 이어서 작업하기 위한 문서다. 규칙의 정본은 01~06이다. 이 문서는 상태 · 남은 일 · 시작 절차만 적고 규칙을 다시 쓰지 않는다.

## 1. 현재 상태

정본 01~06과 시안 14장(IA v2 12화면 + 목표 편집 + 오버레이, 규격 08~18), 13화면 와이어(IA v1)가 확정됐다. 코드는 `redesign` 브랜치에서 01 §3의 ① 토큰 · ② 셸 · ③ 라우트 · ④ 공통 부품 · ⑤ 홈 · ⑥ 화면 전부 · ⑦ 문구가 끝났다. 2026-12-17 사용자 결정 **IA v2 안 B**(4그룹 12메뉴: 거래내역 = 매매 + 입출금 한 표, 목표 = 보기 ↔ 편집, 수기 입력 `/manual`, 관리 › 데이터 흐름 · 색상)와 **드로어 구분 열 M**(side-column: 맨 왼쪽 · 매도 테마별 잉크 칩 L), **배당 지급 내역 금액 표**(D-06 본문 = 종목 × 월 금액 표), **홈 hover 조정**(등락 → 요인 연동 칩 제거 · 시장 타일 클릭 토글팁)이 코드(커밋 §2.1)와 정본에 들어갔고, **IA v2 마무리**(앱 문구 잔여 · `순입금` 용어 · `--series-expected` 토큰 · 390 헤더 넘침, 정본 02 · 03 · 06 · 규격 머리, 시안 셸 · 거래내역 · 목표 · 드로어 · 색상 시안, `page.mjs` 옵션 · 정리)는 `fbf6cfd` · `92690cf` · `b0fa1dd`로 커밋했다(§2.2b). 2026-12-18 수정보완(§2.2c · §2.2d)과 종목 드로어 매매 세로 점선 · 선 굵기 3단계 · 너비 조정(§2.2e)도 커밋했다. 남은 것은 ⑧ 운영 이관 — **운영 레포에 옮기는 절차는 [handoff.md](handoff.md)** — 서버 라우트 `/manual` · `/data/colors` 추가(새로고침 → `index.html`), 운영 API 확인(01 §4.1 A1~A14), 실기 확인(스크린리더 · Safari · Firefox · 실제 마우스)이다(§5). 시안은 모두 구현과 같은 모양이다(배당 · 드로어 · 거래내역 · 목표 · 색상 포함). push는 사용자가 요청할 때만 한다(2026-12-18 fetch 시점 `origin/redesign` = `03bfc2d`, 그 뒤 로컬 커밋은 §2.2e).

## 2. 커밋

### 2.1 2026-12-17 (`git log f9ae95c..HEAD`, 오래된 순)

| 커밋 | 단계 | 한 일 |
|---|---|---|
| `845efaa` | ④ hover 후속 | 홈 H-08 · H-10 · 시장 타일 · 성과 전용 상자 · 납입 스크럽(아래 §2.4 표) |
| `3a0f47d` · `579476b` | docs | 입체감 R + DK5 03 반영 · hover 0ms 문구, 시안 3종에 R + DK5 · 면 채움 · hover D, 시안이 `src` `tokens.css`를 직접 읽음 |
| `3fb1c3e` · `cea1df7` · `249c607` | docs | ⑥ 시안 11화면 + 규격 08~18 |
| `1fbde51` · `3972b6f` · `921cdf3` | hover E | 제안(E 혼합) → 구현(용어 `?` 클릭 토글팁 · 시계열 클릭 고정 · 필수 설명 상시 표시) → 정본 반영 |
| `3b73ea8` · `2212c09` · `1a7269f` | docs | 제안 3건(매매 띠 · 배당 추이 · 배당 지급 내역) |
| `599cb9f` · `7064868` | docs | 시안 공용 키트 `tools/kit` 통합 · 14장 hover E 재빌드, 결정 35건 · 규격 '정본 변경 요청'을 01 · 02 · 03 · 06에 반영 |
| `bc66fb8` | ⑥ 입출금 · 매매 | 09 · 10 규격 구현 |
| `b886fad` · `0309560` | ② 셸 후속 | footer 누락 칩 → 입출금 타임라인 연동, 재산정 칩 단서, 배당 지연 칩 → 배당 카드 링 |
| `1b78863` | ⑥ 보유 + 종목 드로어 | 08 규격 · 매매 띠(trade-marks C + 표 2) |
| `e79df38` | ⑥ 배당 · 쏠림 점검 | 11 · 12 규격, 배당 추이 A · 지급 내역 B/C |
| `d3a95b5` | ⑥ 수기 입력 · 흐름 | 17 · 18 규격, 흐름 그래프 넘침 해소 |
| `032a005` | ⑥ 계획 4화면 | 13~16 규격, 쏠림 점검 라우트 연결 |
| `399335d` · `7776c39` | ⑦ 문구 + 공용 정리 · docs | 아래 §2.2(glossary 통합 · 트레이드 토큰 · 죽은 코드 · 날짜 표기), 03 · tokens.diff · 17 문구 · 07 |
| `3243011` · `0737719` · `0052c84` · `8411248` | 홈 hover 조정 · docs | 등락 → 요인 연동 칩 제거, 시장 타일 클릭 토글팁 + 비교선 강조, H-07 끝 라벨 겹침 회피, 성과 종목 기여 → 요인 칩 제거 · 비교선 라벨 밀기 16px, 03 §4 · 04 반영, 홈 · 성과 시안 재빌드 |
| `a2cb510` · `88275af` · `978ce04` | 드로어 구분 열 M | 15안 실측(proposals/trade-marks/side-column) → 구현(맨 왼쪽 · 매도 칩 테마별 잉크 L) → 03 §1-6 · 06 §5.1 · tokens.diff |
| `28f9f4c` · `a848431` | 배당 지급 내역 금액 표 | D-06 본문 = 종목 × 월 금액 표(칸 `0.3만`, 바탕색 없음), 스트립 · 건별은 보조. 11 규격 · 배당 시안 = 앱 |
| `89435d6` | docs | 제안 IA v2(안 A/B/C, 권장 B) |
| `652787b` · `6cae6fd` | IA v2 목표 | 목표 대비 · 목표 설정 → 한 화면 보기 ↔ 편집(헤더 전환 버튼), 13 통합 규격 · 14 안내 문서 |
| `d637006` · `b3c36e5` | IA v2 경로 · 셸 · docs | 4그룹 12메뉴 · 리다이렉트 #14~#16 · 찾기 · 색상 화면, 02 §4.4 · §4.8 · §4.14 · 결정 기록, 00 · 01 · 07, colors 아이콘(아래 §2.2a) |
| `d9c9c5f` · `0fe6e81` | IA v2 거래내역 · docs | 입출금 · 매매를 한 표로(종류 필 · 달 머리 줄 · 누락 · 재산정 행) + 구분 열 M, 10 통합 규격 · 09 흡수 표시 |
| `fbf6cfd` · `92690cf` · `b0fa1dd` | IA v2 마무리 A~E | 아래 §2.2b |
| `b86ba55` · `1ac8b86` | 2026-12-18 사용자 수정보완 6건 | 아래 §2.2c |
| `b86ba55` · `1ac8b86` | 2026-12-18 2차 — 쏠림 이름 · 배당 v4 · 데이터 흐름 B | 아래 §2.2d |
| `5bec88a` ~ `0a6fed8` · 이 커밋 | 2026-12-18 시안 단일 파일 · 드로어 3차 · 운영 이관 안내 | 아래 §2.2e |

### 2.2a IA v2 구현 1: 경로 · 셸 · 찾기 · 리다이렉트 · 색상 화면 · 정본 02 (2026-12-17, 커밋 `d637006` · `b3c36e5`)

사용자 결정(2026-12-17): [proposals/ia-v2](proposals/ia-v2/README.md) 안 B, §13 전부 권장. 이 묶음은 5개 동시 작업 중 1번(경로 · 셸 쪽)이다. 거래내역 본문(`Trades.jsx` · `Ledger.jsx`) · 목표 본문(`Allocation*`) · 드로어 · 토큰은 다른 작업자 몫이다.

| 파일 | 한 일 |
|---|---|
| `src/cl/routes.js` | 4그룹 12화면(`manage` 그룹), 별칭 `ALIASES`(`/allocation/settings` → 목표 활성), `routeOf().to`. 리다이렉트 #6~#8 → `/trades?kind=in,out,q,ev&p=ytd`, 신규 #14 `/flows`(kind 변환 · `p` 없으면 `ytd`) · #15 `?side=` → `kind` · #16 `/data` → `/manual` |
| `src/App.jsx` | `/manual` · `/data/colors` 라우트, `/flows` · `/data` 라우트 삭제(리다이렉트가 먼저 받는다), `FlowsPage` import 삭제 |
| `src/cl/Shell.jsx` | 패널 · 더보기 시트 · 하단 탭 활성 = `routeOf` 별칭(NavLink `end` → Link + `aria-current`), 하단 탭 `거래내역` · `목표`(과녁), 아이콘 `colors` 추가 · `flows` · `allocation` 은퇴, O4 링크 `관리 › 데이터 흐름` · `포트폴리오 › 수기 입력`(`/manual`), 배지 카드 이름 `목표` · `데이터 흐름`. `CHIP_LINK` 키 그대로(받는 쪽 = 거래내역 표 카드 + 행) |
| `src/cl/Search.jsx` | `SCREEN_KEYS` 12화면(거래내역 = 매매 + 입출금 키, 목표 = 목표 대비 · 목표 설정 키, 색상 키), 최근 항목은 `migrateUrl` 뒤 경로 · 별칭으로 색인을 찾고 쿼리가 붙은 새 주소를 지킨다 |
| `src/cl/Colors.jsx` · `colors.css`(신규) | 관리 › 색상(02 §4.14, G-21). `tokens.css?raw` → 범위 사본 `<style>`, 대비비 화면 계산, 상승색 · 색각 미리보기(H-R2) |
| `src/cl/Data.jsx` · `Lineage.jsx` | 머리 주석의 경로 · 이름만 |
| `scripts/check-redirects.mjs` | 28사례(쿼리 순서 · `%2C`는 실제 출력으로 고정), 12경로 + 별칭 1 단언, 별칭 활성 · 2중 이동 없음 |
| `docs/redesign/02` | §12 초안 반영(§0 · §1.1~§1.5 · §2.4 · §2.5 · §2.6 칩 연동 · §3.1 · §3.2 · §3.3 · §4.3 띠 링크 · §4.4 거래내역 · §4.8 목표 · §4.12~§4.14 · §6 결정 5행), 기능 87개(G-21) |
| `docs/redesign/00` · `01 §6` · `assets/icons/colors.svg` | 색인 · 결정 한 줄 · 새 아이콘 |

검증(2026-12-17): `npm run build && npm run build:sample && npm run test:redirects` 통과(`redirects ok · 28 cases · 12 routes + 1 alias`). `vite --mode sample` + Chromium 1223 `page.mjs --qa` 13경로(12 + `/allocation/settings`) × 1280 · 1440 · 1920 × 라이트 · 다크 78회 모두 `RESULT fail=0`. 실제 이동: `/flows` · `/ledger` · `/data` · `?side=` · `?tab=log` 주소창 결과가 표와 같다. CDP 실제 마우스(`Input.dispatchMouseEvent`) 패널 세로 빠름 2회 · 본문 대각 느긋 · footer 가로 — 지나가기 상자 0, 목표 배지 머묾 → 카드 `목표 ◆ 범위 밖 n묶음`. 760: 하단 탭 `홈 · 성과 · 보유 · 거래내역 · 목표 · 더보기`, `/allocation/settings`에서 목표 활성, 시트 `포트폴리오(배당 · 쏠림 점검 · 수기 입력) / 계획(납입 · 리밸런싱) / 관리(데이터 흐름 · 색상)`. textcheck 렌더 DOM(색상 화면 · 더보기 시트 · 찾기) · 소스(Colors · Shell · Search · routes) 위반 0. 콘솔 오류 0. 색상 화면 대비 계산 = 03 값(라이트 ink 16.26 · muted sunk 4.95 · faint 3.48 · hair-strong 3.03, 다크 ink 15.07 · faint 3.76 · hair-strong 3.03).

남은 것(이 묶음 밖): 모두 §2.2b IA v2 마무리에서 처리했다(거래내역 표 `useHvLink("events" · "gap")`은 `d9c9c5f`, 목표 `?scope=` · X-09는 `652787b`). 와이어 13 → 12화면만 다시 그리지 않았다(§5).

### 2.2b IA v2 마무리 A~E (2026-12-17, 커밋 `fbf6cfd` src · `92690cf` · `b0fa1dd` docs)

작업 지시: IA v2 마무리 정리(A 코드 잔여 · B 정본 잔여 · C 시안 · D 도구 · E 이 문서). `src` · `docs` · 도구를 다른 커밋으로 나눈다(01 §3.1).

| 묶음 | 파일 | 한 일 |
|---|---|---|
| A 링크 · 문구 | `src/cl/Performance.jsx` · `Home.jsx` · `PriceDrawer.jsx` · `Trades.jsx` · `parts.jsx` | 재산정 띠 `/flows?… 입출금 ›` → `/trades?kind=ev&p=…[&scope=] 거래내역 ›`, 홈 H-08 머리 `매매` → `거래내역`(`/trades?kind=buy,sell`), 드로어 `매매 ›` → `거래내역 ›`(`?kind=buy,sell`), 거래내역 누락 · 재산정 행 링크 `흐름` → `데이터 흐름`, 주석의 `목표 대비` 배지 → `목표`. `grep`(`/flows` · `입출금 ›` · `매매 ›` · `"/data"`) 남은 곳 0(리다이렉트 표 · 주석 제외) |
| A 용어 | `src/cl/glossary.js` · `Trades.jsx` | `netIn` `순입금`(정의 · 식 `입금 − 출금`), 거래내역 KPI 순입금 칸에 용어 버튼. 03 §5-5 · 10 §3.1 문안 |
| A 토큰 | `src/styles/tokens.css` · `assets/tokens.diff` · `src/cl/div.css` · `home.css` · `tools/dividend/div.tpl.html` | `--series-expected` 옛 `accent 40% transparent`(빗금) → 03 현행 `color-mix(in srgb, accent 12%, surface)`(옅은 면). D-03 · D-06이 직접 쓰던 식을 토큰으로, 홈 H-09 예정 빗금 → 면 + 외곽선(03 E2 삭제) |
| A 390 | `src/cl/shell.css` · `colors.css` | ≤760 헤더: 제목 줄 아래 컨트롤 줄(가로 스크롤, 스크롤바 숨김) — 알약이 제목을 덮거나 화면 밖으로 넘치던 것(색상 · 보유 · 거래내역 공통, 모바일 설계 전 임시). 색상 화면 본문 < 600: 차트 · 셸 토큰 표 두 줄 행, 팔레트 타일 2열, 대비 표 토큰 열 68 |
| B 02 | `02-ia-frame.md` | D-06 금액 표(§1.3 · §1.4 D-07 · §4.6 와이어 · 표 · §6 결정 행), §3.3 URL `open` `-` · `all` · `node` 데이터 흐름, §4.8 목표 전환 = 헤더 버튼 `편집` / `보기`(`편집 끝` 삭제) · X-09 트리거, §6 목표 결정 행 |
| B 03 | `03-visual-text.md` | §1-6 입출금 · 매매 표(거래내역 견본) · `--series-expected` 값 · E2 삭제, §2-1 ↑ 사용처, §3-1 판정 수(D-06 = 현행 유지 쪽), §3-3 H-09 · A-09 행 삭제 · D-06, §3-4 금액 표 부품, §4-6 연동(거래내역 표 카드 · A-09 행 삭제 · D-03 → 금액 표 열), §4-8(거래내역 행 · D-06 칸 · 재산정 띠 `거래내역 ›`), §5-3 빈 상태 `기간 내 거래 없음` · 재산정 띠 링크, **§5-4 D-06 금액 표 `0.3만` 예외**, §5-5 `순입금` · 화면 이름 `거래내역` · `목표` · `데이터 흐름` · `색상` · 그룹 `관리`, 결정 기록 3행 |
| B 06 · 규격 | `06-overlays.md` · `09` · `10` · `11` · `13` · `17` · `18` · `00-README.md` | 06 X-09 트리거(헤더 전환 버튼 `보기` · 카드 5장, 세그먼트 삭제) · 결정 행 · 클릭 매핑 · O4 링크 · 찾기 바로가기 · 드로어 `거래내역 ›`. 10 §9.1 · 11 §8 #9 '반영 완료', 10 §3.1 용어 · §6 시안. 17 · 18 머리 IA v2 경로 · 메뉴. 09 §6 시안 삭제 안내. 13 머리. 00 문서 표(09 흡수 · 10 · 13 · 14 안내 · 17 · 18) · 자산 표(flows 삭제 · colors · 와이어 IA v1 표시) · 다음 작업 → 07 |
| C 셸 | `tools/home/home.tpl.html` · `hover.v2.html` | 시안 패널 IA v2 4그룹 12항목(`colors` 아이콘 추가 · `flows` · `alloc` 은퇴), 배지 카드 `목표` · `데이터 흐름`, H-08 링크 `거래내역`, O4 `관리 › 데이터 흐름` |
| C 거래내역 | `tools/trades/trades.tpl.html` · `build-trades.mjs` | 구현(`d9c9c5f`)대로 다시: KPI 순입금 · 매수 · 매도 · 실현손익, 종류 필(다중 `?kind=`), 달 머리 줄(월 합계 · 접기 `?open=`), 입금 · 출금 · 누락 · 재산정 행, 구분 열 M, 종목별 보기, `?state=gaps`(누락 · 재산정 예시 + footer 칩 연동) |
| C 목표 | `tools/kit/plan.js` · `plan.css` · `plan.mjs` · `allocation/` · `allocation-settings/` · `build-allocation*.mjs` | 보기 ↔ 편집: 제목 `목표` · 패널 `목표` 활성, 헤더 전환 버튼 `편집` / `보기`(두 시안 사이 실제 이동, `?scope=` 유지), 편집 시안도 카드 5장 · 목표 없음 줄(헤더 묶음 세그먼트 삭제, 카드 변경 = X-09), 3.2 CTA `목표 편집`. 1440 편집 r3 = 749×360 · 363×260(y 224, 13 §1.3과 같다) |
| C 드로어 | `tools/kit/hold.js` · `hold.css` · `overlays/overlays.frag.html` | O2a: 선 위 매매 표식 → 매매 띠(y 160, 매수 위 · 매도 아래 막대, 금액 비례) + 범례, 표 2(구분 맨 왼쪽 · 날짜 · 부호 수량 · 가격 · 금액, 드로어 기간 기준), 매도 칩 잉크 L, 스크럽 → 안내선 · 행 강조 · 막대 흐림, ↑/↓ 매매 이동(오버레이 시안), 링크 `거래내역 ›`. 찾기 화면 목록 IA v2 |
| C 기타 | `tools/build-data.mjs` · `build-data-lineage.mjs` · `data/` · `data-lineage/` · `kit/core.js` · 삭제 `tools/flows/` · `build-flows.mjs` · `assets/flows.html` | 수기 입력 시안 경로 · 그룹(포트폴리오 › 수기 입력 `/manual`), 데이터 흐름 이름 · 관리 그룹, 화면 노드 `목표`, A/B 패널 머리 `결정됨 · 기본값이 채택안`. 입출금 시안 삭제(거래내역으로 흡수) |
| C 색상 | 신규 `tools/colors/colors.tpl.html` · `build-colors.mjs` → `assets/colors.html` | 구현 `Colors.jsx`와 같은 표 정의 · 계산(범위 사본 · 캔버스 합성 대비비) · CSS(`colors.css` 사본, 다르면 빌드 실패). 1440 카드 6장 좌표가 앱과 같다 |
| D 도구 | `tools/page.mjs` · `tools/README.md` | `--theme light\|dark`(새 문서 전 `hja.display` + `prefers-color-scheme`) · `--pre <js>` · `--console`(콘솔 오류 수), `BROWSER_ARGS`. 임시 프로필 `/tmp/cdp-*`를 정상 · 오류 · SIGINT · SIGTERM 모두 지움(브라우저 프로세스 그룹 종료 · TMPDIR 안), CDP 응답 30초 제한 · 이벤트 루프 유지(응답 대기 중 node가 끝나 정리를 건너뛰던 것). 남아 있던 `/tmp/cdp-*` 정리 |

검증(2026-12-17, Chromium 1223 headless, `BROWSER_ARGS=--no-sandbox`): `npm run build && npm run build:sample && npm run test:redirects` 통과(`redirects ok · 28 cases · 12 routes + 1 alias`). `vite --mode sample` + `page.mjs --qa --console --theme` 13경로(12 + `/allocation/settings`) × 1280 · 1440 · 1920 × 라이트 · 다크 **78회 모두 `RESULT fail=0` · 콘솔 오류 0**, 그 렌더 DOM 78장 textcheck 위반 0. 소스 textcheck(바뀐 화면 파일 11개) 위반 0. 시안 14장 모두 빌드 ok, `page.mjs --qa --cards ".card, .sc-card, .cm-card"` 1440 × 라이트 · 다크 **28회 fail=0 · 콘솔 오류 0**, 시안 textcheck 14장 위반 0. 거래내역 시안 추가 변형(`?view=product` · `?kind=in,out&scope=ISA` · `?state=empty` · `?state=gaps&p=ytd` · `?open=-` · `?item=`) fail=0. 색상 시안 카드 6장 좌표 = 앱(1440), 대비 ink/canvas 16.26. 목표 편집 시안 r3 749×360 · 363×260(y 224). CDP 실제 마우스(`Input.dispatchMouseEvent`, 최소 저크 빠름 · 느긋): 홈 `measure-home.mjs` 합계 0 0 0 0, `/trades` · `/performance` · `/data/colors` · `/allocation/settings` · 거래내역 시안(`?state=gaps`) 패널 세로 · 본문 세로 · 가로 · 대각 · footer 가로 — **지나가기 상자 0 · 연동 0**. 390: 색상 화면 가로 넘침 0(헤더 컨트롤 줄은 스크롤 안, `.sh-hr` 16–374). 다른 화면 390 본문 넘침(표 · 카드)은 그대로(모바일 설계 전 임시, §5). `page.mjs` 정상 · 오류 · SIGINT · 브라우저 없음 종료 뒤 `/tmp/cdp-*` 0 · 프로세스 0. `color-audit` '정의 없음'은 로컬 변수뿐(변화 없음).

### 2.2c 2026-12-18 사용자 수정보완 6건 (커밋 `b86ba55` src · `1ac8b86` docs)

사용자 수정보완 6건 → 제안 4건(concentration-place · dividend-v3 · warn-color · side-column-v2) + 구현 2건(납입 모두 펼치기 · 데이터 흐름 옛 디자인) → 권장안 일괄 반영(사용자 결정 "권장안대로 반영"). 화면 규격 · 앱 · 시안은 각 작업자가, 공용 정본(00 · 01 · 02 · 03 · 07)은 요청 모음(`.omc/handoffs/canon-requests-2026-12-18.md`)으로 한 번에 반영했다.

| # | 수정보완 | 결정 · 제안 | 앱(`src`) | 정본 |
|---|---|---|---|---|
| ① | 납입 결과 종목 모두 펼치기 | 구현(기본 접힘 유지 + 머리 `종목 모두 펼치기`/`접기`, 납입만) | `AllocPlan.jsx` · `alloc.css` | 15 §3.4 · §8 #5, 02 §2.8, 03 §3-4 |
| ② | 데이터 흐름 옛 디자인 + 로딩 틀(→ §2.2d ③ B 묶음 접기로 대체) | 구현(담당 시스템 · 번호 단계 탭 · 그룹색 타일 · 2줄 노드 40 · 카드 가변, 로딩 = 같은 식 `cl-lineage-h`) | `Lineage.jsx` · `lineage.css` | 18 §2 · §4 · §8 #4, 02 §4.13, 03 §2-1 · §4-8 |
| ③ | 배당 v3(→ §2.2d ② v4로 일부 대체) | [proposals/dividend-v3](proposals/dividend-v3/README.md): D-03 계좌별 누적 15막대(예상 3개월) · 외곽선 `--body`, D-06 히트맵(금액 + 배당률, 무채 4단계, 카드 416), API ① ② 요청 | `DivTrend.jsx` · `DivHistory.jsx` · `div.css` · `glossary.js`, 샘플 `scripts/sample/div-upcoming.mjs` **[시안]** | 11 §3.2 · §3.5 · §8 #10–#16 · §9, 02 §4.6, 03 §1-6 · §2-1 · §3-3 · §3-4 · §4-8 · §5-4 · §5-5 · 결정 기록, 01 §4.1 A14 |
| ④ | 쏠림 점검 C 보강(→ §2.2d ① 이름 `쏠림` · 카드 `비중 분포`) | [proposals/concentration-place](proposals/concentration-place/README.md) 안 C: 지수 칸 4 · 상위 10종목 · 어디에 몰렸나 · 조치 링크, 리밸런싱 결과 끝 '실행 뒤 쏠림' 줄 | `Concentration.jsx` · `conc.css` · `AllocPlan.jsx` | 12 §3 · §8, 16 §3.3 · §8 #4, 02 §4.7 · §4.11, 03 §3-3 |
| ⑤ | 주의 ◆ 다크 색 · 목표 배지 외곽선 | [proposals/warn-color](proposals/warn-color/README.md) W2: `--st-warn` 다크 #EE8857 → #BF7946(색각 최소 ΔE 4.2 → 8.6), 배지 범위 밖 외곽선형 | `tokens.css` · `shell.css` | 04 · 06, 02 §2.9 배지, 03 §1-3 · §1-5 · §1-6 `--band-warn` · 결정 기록 |
| ⑥ | 매매 구분 칩 | [proposals/side-column-v2](proposals/side-column-v2/README.md) T8: 두 테마 한 규칙(매수 옅은 면 + 잉크 글자, 매도 잉크 링), 별칭 `--trade-chip-fg` · `--trade-buy-chip-bg` · `--trade-sell-chip-line` | `tokens.css` · `Trades.jsx` · `trades.css` · `holdings.css` | 08 · 10 · 06 §5.1, 03 §1-4 · §1-6 · 결정 기록 |

그 밖에 `Home.jsx`(홈 점검 쏠림 항목 = 쏠림 화면과 같은 ◆ `쏠림 경고`) · `Colors.jsx`(⑤ 배지 외곽선형 견본), 시안 원본(`tools/<screen>/` · `kit/hold.css` · `plan.css` · `plan.js` · `core.js` `?qa` `.grid` null 가드 · `build-colors.mjs` 토큰 원문 CRLF → LF — 윈도 작업 폴더에서 색상 시안이 `토큰 파일 형식이 바뀌어` 오류로 그려지지 않던 것)과 시안 14장 재빌드. 검증 기록은 이번 반영 보고(작업 보고)에 있다.

### 2.2d 2026-12-18 2차 3건 (사용자 결정 "권장안대로 한 번에 반영한 후 시안 보여줘", 커밋 `b86ba55` src · `1ac8b86` docs)

| # | 항목 | 결정 · 제안 | 앱(`src`) | 정본 |
|---|---|---|---|---|
| ① | 쏠림 이름 · 문구 | [terms](proposals/concentration-place/terms.md): 화면 이름 `쏠림 점검` → `쏠림`(경로 유지, 찾기 별칭), `어디에 몰렸나` → `비중 분포` 등 문구 규칙 위반 정리, 태그 `참고`, 홈 쏠림 항목 = 규칙 이름 + `현재 / 경고 기준`, 용어 `실질 종목 수` | `routes.js` · `Search.jsx` · `Concentration.jsx` · `conc.css` · `Home.jsx` · `AllocPlan.jsx` · `glossary.js` | 12 §8 U-7 · U-8, 04 · 13 · 16, 02 · 03 · 00 · 01 |
| ② | 배당 v4 | [proposals/dividend-v4](proposals/dividend-v4/README.md): D-03 계좌 누적 배당 전용 색 `--div-acc-*` + 바탕 쪽 음영 · r3 · 틈 2px, D-06 받은 12개월만 · 메인 색 4단계 `--hm-acc-*` · 증감 칩(±1%) · 빈 칸 빗금 | `tokens.css` · `DivTrend.jsx` · `DivHistory.jsx` · `div.css` | 11 §8 #17 · #18, 02 §4.6, 03 §1-1 · §1-6 · §1-8 · §2-1 · §3-3 · §3-4 · §4-8, 01 A14 |
| ③ | 데이터 흐름 B | [proposals/lineage-v3](proposals/lineage-v3/README.md): L-03 담당 × 단계 묶음 52, 실패 칸만 자동 펼침, 묶음선 굵기 = 묶인 연결 수, 카드 H + 206(샘플 542), 용어 `전체 흐름`에 lineage 병기 | `Lineage.jsx` · `lineage.css` · `glossary.js` | 18 §8 #5, 02 §2.8 · §4.13, 03 §1-6 · §2-1 · §4-8 · §5-5 |

정본 반영: `.omc/handoffs/canon-req-w1.md` · `-w2.md` · `-w3.md` 요청 전부를 02 · 03 · 00 · 01 · 07에 옮겼다. 같은 날 앞서 넣은 문안 중 뒤집힌 것(배당 무채 4단계 · D-06 예상 3개월 열 · `--hm-1…4` 후보, L-03 옛 디자인 가변식 샘플 1022 · `cl-lineage-h`, `쏠림 점검` 이름)은 최신 결정으로 바꾸고 결정 기록에 '→ 대체'를 달았다. 시안 원본: 배당 `div.tpl.html` 건별 표 `.grp` 규칙을 `.lt .grp`로 좁혔다(셸 메뉴 그룹 라벨 `.grp`에 새어 들어가 배당 시안만 패널 들여쓰기가 틀어졌다). `kit/tip.js` · `src/cl/tip.js` 주석 4줄의 `=` 정의 표기를 문장으로(동작 변경 없음).

검증(2026-12-18): `npm run build` · `npm run test:redirects`(28 cases) 통과. 시안 `build-*.mjs` 14개 자기 검사 통과, 14장 × 1440 라이트 · 다크 28회 시안 `?qa` · page.mjs 프로브 모두 `fail=0`, `--console` 오류 0. overlays `?ovqa` `OVQA fail=0`. textcheck: 렌더 DOM 13장 위반 0(성과 1건은 `?qa` 출력 줄), 원본 HTML의 kit 공통 주석 4건 → 0(화면별 tpl 주석 잔여 1–9건은 코드 주석 — 노출 문자열 아님). 최종 캡처(회색 AA `--disable-lcd-text`, 1440 full-page): `.omc/shots/final/r4-*.png` 8장.

### 2.2e 2026-12-18 종목 드로어 3차 · 시안 단일 파일 · 운영 이관 안내 (커밋됨)

| 커밋 | 묶음 | 한 일 |
|---|---|---|
| `5bec88a` · `6fb794b` · `03bfc2d` | 시안 | 시안 28장 단일 HTML `sian.html`(저장소 최상위, `npm run sian`, `tools/build-sian.mjs`) |
| `f3549eb` | src | O2a: 매매 띠(막대 · 기준선) 삭제 → 매매 날 세로 점선(플롯 바닥 → 그 날 종가) + 종가 점(매수 청록 `--trade-buy-mark` ● · 매도 호박 `--trade-sell-mark` ○), 가격 플롯 y 10–172. 선 굵기 종가 2 > 평단 1.5 `6 4` > 매매 1(.85). 드로어 너비 조정 `DrawerResize.jsx`(400 ~ min(960, 창 − 360), 키보드 · 두 번 누름 = 480, `hja.drawerW.item`, ≤760 숨김). 토큰 `--trade-lane-base` · `--trade-guide` 삭제 |
| `0a6fed8` | docs | 정본 06 §5.1 · §10 · D 드로어 폭, 03 토큰 표 · 차트 규격 · 결정 기록. 시안 원본(`overlays.frag.html` · `kit/hold.js` · `hold.css`)을 구현과 같게, 시안 14장 · `sian.html` 재빌드 |
| (이 커밋) | docs | [handoff.md](handoff.md) 운영 이관 안내 신설, 00 · 01 · 07 · README 갱신. 작업 도구 상태 폴더(`src/.omc` · `src/cl/.omc` · `public-sample/fixtures/.omc` — 샘플 빌드에 복사되던 것)와 옛 빌드 산출물 정리 |

사용자 결정 흐름(2026-12-18): 띠 막대만으로는 꺾은선 시점이 안 읽힘 → 막대 + 수직선(v2) → 띠 폐지 · 세로 점선 + 종가 점 · 색 구분(무늬만으로는 작은 차트에서 안 읽힘) → 평단선을 매매선보다 굵게 · 세로선은 종가까지만 · 드로어 너비 조정(종목 드로어만). 검증: `npm run build` · `build:sample` · `test:redirects` 통과, 앱 KODEX 200 · 엔비디아 × 너비 400 · 480 · 720 · 960 × 라이트 · 다크 캡처 · 콘솔 오류 0, 손잡이 키보드 · 끌기 · 두 번 누름 합성 이벤트 확인(실제 마우스 미확인), 1px 매매선 대비 라이트 3.87 이상 · 다크 5.72 이상, 시안 `?ovqa` · 보유 `?qa` fail=0.

### 2.2 공용 정리(A) · ⑦ 문구(B) (2026-12-17, 커밋 `399335d` · `7776c39`)

A(공용 정리)와 B(문구)를 다른 커밋으로 나눈다. 파일별 목록은 작업 보고에 있다.

| 묶음 | 한 일 |
|---|---|
| A 용어 | 화면 파일에 흩어진 용어 문안을 `glossary.js` 한 곳으로: 보유 `hold-terms.js`(파일 삭제) · 매매 `Trades.jsx` 런타임 주입 · 계획 `alloc-parts.jsx` `GLOSS` · `Term`(로컬 토글팁 삭제 → 공용 `InfoTip`). `InfoTip`은 빈 식 · 예 칸을 그리지 않고 `extra`(받은 배당의 묶음 문장)를 받는다 |
| A 토큰 | `--trade-lane-base` · `--trade-guide`를 `tokens.css` 차트 블록 · `assets/tokens.diff` · 03 §1-6 표에 정식 별칭으로, `holdings.css` `.pd` 로컬 정의 삭제 |
| A 문구 사본 | `ACCOUNT_GROUPS` `tax` · `liq`를 08 시안 문구로(`note` 삭제), `Holdings.jsx` `LIQ_T` · `TAX_T` 삭제. 배분 묶음 `LIQUIDITY` 이름을 `유동성`으로 통일(02 §5.3 · 13 §3.3, `Allocation.jsx` `FREE_NAME` 삭제) — `현금성`은 계좌 묶음(LIQUIDITY + PURPOSE_SAVINGS) 이름, `유동성`은 O-02 단계 축과 목표 없는 배분 묶음 이름이다 |
| A 죽은 코드 | `charts.js` `drawTrend2` · `divBars`(홈 H-09 · 배당 D-03 모두 안 씀) · 안내 키 함수, `bars.jsx` `LimitBars` · `DevRows`(쏠림 · 계획 화면은 자체 부품), `parts.jsx` `GoalBars` · `Tabs` · `ScopeTabs` · `PeriodSeg` · `groupColor` · `Side`, `tip.jsx` `useDataTips`, `format.js` · `divFmt.js` 안 쓰는 함수 9개, `trend.css`(import 0). CSS는 참조 0 클래스 규칙만 지웠다(`cl.css` 약 440규칙 — `.cl-dvh` · `.cl-div-grid` · `.cl-upc` · `.cl-divp` · `.cl-mlist*` · `.cl-mx-*` · `.cl-xr*` · `.cl-top` · `.cl-pseg` 등, `vz.css` LimitBars · DevRows, `tip.css` `.vz-dv-*`). `tip.js`는 `tools/kit/tip.js` 사본 대조 때문에 손대지 않았다(`placeIn` export 미사용). `MobileList`는 이미 없었다. `--shadow-card` 사용처는 0(토큰은 운영 호환용으로 남김) |
| A 날짜 | 공용 `md()`가 `9/28`로 나오던 것을 03 §5-4대로 `09/28`, 연도 날짜 `ymd()` `25.09.28` 추가. `Data.jsx` · `Trades.jsx` · `Ledger.jsx` · `Performance.jsx` · `homeFmt.js` · `divFmt.js` · `alloc-parts.jsx`의 로컬 날짜 함수를 공용으로 |
| B 용어 문안 | 03 §5-5 · 05 §3.1 · 08 · 10 · 11 · 13 · 15 정본 문안: 총자산 수익률(+ 이자 고지 + CPI 미수집 마지막 줄) · 투자 수익률(성과 ② 전체, 용어 버튼 추가) · 하락 폭(성과 ② 묶음, 용어 버튼 추가) · 운용 수익률 · 내 돈 수익률 · 받은 배당(+ 묶음 문장) · 예상 연배당 · 다음 12개월 예상(두 기준 차이 문장) · 시가배당률 · 매입가 대비. 옛 이름 항목(`투자손익` · `가격 수익률` · `세 가지 수익률` · `배당 기여`) 삭제, 옛 이름(`전체 수익률` · `MDD` · `낙폭` 등)은 찾기 검색 키로만 |
| B 문구 | `~니다` · `~어요` 남은 곳(로그인 · 샘플 API 오류 · 오류 경계 · 찾기 빈 결과 · 차트 aria) → 명사구 · `~다`, `확인 중...` → `로그인 중`, 수기 입력 저장 옆 해설형 문장 → `저장 전 확인 창`(17 §3 문구도), 개수 단위어(`n개 카테고리` · `n개 노드` · `결과 n개`) 생략, 드로어 x 눈금 `'26.1월` → `26년 1월`, 드로어 낭독 범위가 해를 넘으면 `YY.MM.DD` |

검증(2026-12-17): 빌드 3종 통과. `vite --mode sample` + Chromium 1223 — `page.mjs` 프로브(qa-probe) 13경로 × 1280 · 1440 · 1920 × 라이트 · 다크, textcheck(13경로 + 용어 토글팁 전부 열기 + 키보드로 연 hover 상자 + 종목 드로어 6종 × 기간 + 찾기 7질의 + 표시 설정 · 계정 · 데이터 상태 + 760 더보기 시트의 렌더 DOM) 위반 0, 소스 문자열 textcheck 위반 0, 콘솔 오류 0(React Router future 경고만), `color-audit` HEAD 대비 차이는 두 매매 별칭이 '정의 없음'에서 빠진 것뿐.

### 2.3 2026-12-16 (오래된 순)

| 커밋 | 단계 | 한 일 |
|---|---|---|
| `53108c0` | ① 후속 | `--hair-strong` 상향 · 다크 `--div-zero` 고정(F2)을 `src/styles/tokens.css`에 |
| `2967305` | docs | 시안 토큰 사본에 F2 반영 후 시안 3종 재생성 |
| `249abde` | ② 후속 | 레일 접근성 이름, O4 적재 누락 행, 팝오버 초점(`usePop`), Esc 층(`useLayer`) |
| `f82965b` | ② 정리 | 팝오버를 트리거 바로 뒤 DOM에, 열린 팝오버 위치 재계산(`useAnchorPos`), `density` 제거, `npm run test:redirects` |
| `8466655` | ④ A | `useOverlay`(D 1 · M 1 슬롯) · 세션 중 401(O6) · 저장 슬롯 · 이탈 확인(X-09) |
| `1163f88` | ② 결정 | 760 이하 `더보기` 시트(D1) · F-C 적재 누락 칩(D2) · '7일 안' 경계(D3) |
| `ddd1d7e` | docs | D1~D3 정본 반영, 07 갱신 |
| `56e31c8` | ④ B | 분리 트리맵 · 막대 부품(`bars.jsx`) · 상태 변형 · `lineChart` 확장(화면 미연결) |
| `30145cf` | ④ A 통합 | 드로어 DOM 순서 · 찾기 `useOverlay` · 목표 설정 이탈 확인 · 안 쓰는 CSS 삭제 |
| `24b7e4a` | docs | 제안 3건(hover 지연 · 꺾은선 면 채움 · 입체감) — 근거 · 시안 · 측정 도구 |
| `c0789e1` | ④ B fix | `EqLine` `signOp`에서 `=` 뒤 첫 항의 마이너스가 빠지던 문제 |
| `28eb3dd` | ⑥ 성과 | 05 규격 구현: KPI 3칸 · 재산정 띠 · P-02f · P-03f · 요인 · 종목 기여 · P-04f |
| `6e635e0` | ⑤ 홈 | 04 §6 대응표 구현: 기간 · O8 · H-06 추이 · H-07 시장 등 |
| `352109a` | ④ 후속 | `ZeroRows` 기준 행 0축 · 기간 순서 · InfoTip `i` 아이콘 |
| `9102cf9` | ④ 후속 | O6 모달 안에서 바로 로그인(D4) |
| `b5cd3fa` | docs | 06 O6 모달 안 로그인 규칙 · 01 결정 기록 D4 |
| `dad7d2b` | docs | 입체감 제안 다크 모드 보완(DK1a~DK5 시안 · 실측 · README §10) |
| `d5cf567` | 면 채움 | 차트별 그라데이션: H-06 B · P-02f/P-04f/O2a D · 스파크 · 비교선 E |
| `a0257dc` | docs | 03 면 채움 규칙(§1-6 · §3-6 · 결정 기록) · `tokens.diff` · line-fill 결정 기록 |
| `b3ff505` | ④ hover 1 | 시간 함수 `intent` 1개 · 위치 함수 `place` · `Tip` · UI 툴팁(InfoTip · 레일 · 배지 · footer 칩 · H-02 요약줄) |
| `21f727b` | docs | hover 제안 결정 기록(D 채택) · 1단계 측정 |
| `51f74b9` | 입체감 | 라이트 R + 다크 DK5: 카드만 깊이, 데이터 마크 · 컨트롤 평면 |
| `c307344` | docs | 입체감 결정 기록 · `tokens.diff` |
| `a266cd3` | ④ hover 2 | 데이터 마크 · 스크럽 · 연동을 `intent()`로, 네이티브 `title` 교체, 터치 고정 |
| `f9ae95c` | docs | 03 §4 hover D 반영 · 07 갱신 · hover 2단계 기록 |
| `845efaa` 등 | ④ hover 후속 · docs | 아래 §2.4 |

### 2.4 2026-12-16~17 hover 후속 · E 혼합 (커밋됨: `845efaa` · `3a0f47d` · `3972b6f` · `921cdf3`)

| 파일 | 한 일 |
|---|---|
| `src/cl/Home.jsx` | 행 hover 공통 `useRows`를 `useMarkHost`로: 행 배경은 진입 즉시, 상자는 머무름 200ms, 형제 흐림 · 연동(H-10 뒤처진 행 → H-02)은 250ms 뒤, 키보드 즉시. H-08 매매 행 틀 A 상자 · H-10 목표 행 틀 C 상자(03 §4-8 문안) 신설 |
| `src/cl/HomeMarket.jsx` | H-07 타일 → 비교선 강조를 `useMarkHost`(연동 250ms 뒤)로. 타일 테두리는 CSS `:hover` 즉시, 키보드 포커스 즉시 |
| `src/cl/Performance.jsx` | ① 칸 틀 C 상자(값 영역 머무름 · 키보드 0ms, 칸 아래) + 요인 카드 링 `총자산 수익률의 금액 분해`. P-03f 행 틀 B 전용 상자(전체 대비 발산 미니 막대 · 평가금 · 주석 · 키 힌트, 준비 중 행 포함). 종목 기여 행 틀 A 전용 상자(방향 안 순위 · 등락률 · 비중 몫 막대 · 기여 순위 · 재산정 주석, 그 외 행) |
| `src/cl/bars.jsx` | `ZeroRows` `tipPlace` · `tipFrame` · `tip`이 기준 · 준비 중 행도 받음. `DevRows` 상자가 그려지지 않던 문제(`{rt.tip}` 누락)와 `LimitBars`의 정의 안 된 `rt.tip` 참조를 고침 |
| `src/cl/contrib-chart.js` | `drawContrib` 월 스크럽(틀 D): 크로스헤어 + 점 + 읽기 줄 `n월 · 누적 · 균등 페이스 · 앞섬/뒤처짐`, `intent("scrub")`, ←/→ · Home/End · Esc, 터치 끌기, aria-live |
| `src/cl/tip.css` | 0 기준 발산 미니 막대 `.t-dv` |
| `docs/redesign/03` | 입체감 결정(R + DK5) 반영: §1-1 #2 · #7, §1-2 레벨 0 다크 #060B0D + 본문 줄, §1-3 `--canvas`, §1-5 `--card-shadow` · `--elev-ground` · `--drop-*` 비고 · `--trough`, §1-6 `--series-gloss` 비고, §1-12 다크 값 목록 · 신규 토큰, §6-2 V1, 결정 기록 한 줄 |
| `docs/redesign/01 · 04 · 05 · 06` | hover D 문구 잔여(proposals/hover §8): 01 §2 hover 행 · §3.6 `.cl-tip` 사용 계약(`intent` · `HOVER` · `place`), 04 H-02 펼친 행 · H-05 연동 · H-07 비교선, 05 ① 칸 · 용어 툴팁 450/200 · P-03f, 06 X-03 |
| `docs/redesign/00-README.md` | `proposals/` 한 줄 소개 |
| `src/cl/tip.js` · `tip.jsx` · `parts.jsx` · `cl.css` · `tip.css` · `vz.css` (E 혼합) | `HOVER.term` 삭제, `intent` `clickPin`(시계열 마우스 클릭 고정 · 고정 중 이동 무시 · Esc · 바깥 · ←/→ 해제), `InfoTip` = 클릭 토글팁(06 P-tip, hover · 포커스로 열지 않음, 라이브 영역), `WrapText`(2줄 + 펼침), `.cl-pin` `고정` 칩 |
| `src/cl/HomeTrend.jsx` · `charts.js` · `HomeMarket.jsx` · `perf-chart.js` · `Performance.jsx` · `contrib-chart.js` · `PriceDrawer.jsx` (E 혼합) | H-06 · H-07 비교선 · P-02f · P-04f · A-04 · 드로어 시세 클릭 고정 + `고정` 칩 |
| `src/cl/Shell.jsx` · `Home.jsx` · `Treemap.jsx` · `Lineage.jsx` · `lineage.css` · `Data.jsx` · `Ledger.jsx` · `Dividend.jsx` · `div.css` · `Holdings.jsx` (E 혼합) | 배지 카드 링크 → 주석, H-02 요약줄 카드 제거(연동은 펼친 동안), 키 힌트 `클릭 · Enter 종목 상세`, 흐름 노드 경로 미리보기 mark + 250ms, 사유 · 오류 셀 상시 표시, 태그 뜻 카드 주석, 중복 `title` 삭제 |
| `docs/redesign/01 · 02 · 03 · 04 · 05 · 06`, `proposals/hover/click-vs-delay.md` · `README.md` (E 혼합) | 03 §4 · 결정 기록, 06 §2.1 · §3.1 P-tip · §4 · §8 · §10, 02 §1.3 · §2.4 · §6, 01 §6 한 줄, 04 · 05 hover 행, 제안 문서 §10 결정 · 구현 · 검증 |

검증(이 정리): `npm run build && npm run build:sample && npm run test:redirects` 통과. `npm run dev:sample` + headless Chromium 1223 1440×900 CDP 실제 마우스(`Input.dispatchMouseEvent`, 최소 저크 궤적): H-10 세로 · 대각 × 빠름 · 느긋, H-08 세로, H-07 타일 가로 · 대각 × 빠름 · 느긋, 성과 KPI 가로 — 지나가기 상자 0 · 흐림 0 · 선 강조 0 · 연동 0. 읽기: H-10 상자 + 흐림 · H-02 연동, H-08 상자, H-07 멈춘 뒤 472ms에 선 강조(머무름 200 + 연동 250), 떠나면 해제, ① 칸 223ms + 요인 링, P-03f 일반 · 전체 · 준비 중 행, 종목 기여 상승 · 하락 · 그 외 행 상자 내용 확인. `/allocation/contrib` 실제 Tab으로 차트 도달 → 마지막 달 읽기, ← · Home 이동, live 문장, Esc 해제, 마우스 느린 스크럽. 콘솔 오류 0. `page.mjs --qa` `/` · `/performance` 1440 라이트 · 다크 4/4 `RESULT fail=0`(다크는 `hja.display`를 새 문서 전에 넣은 scratchpad 사본).

검증(E 혼합, 2026-12-17): 빌드 3종 통과. `vite --mode sample` + Chromium 1223 1440×900 CDP 실제 마우스 · 키보드 — `/` · `/performance` 지나가기 상자 0, H-02 요약줄 머묾 상자 0, 용어 `?` hover 미열림 · 클릭 열림/다시 클릭 · Esc · 바깥 닫힘 · Tab 도달 미열림 · Enter/Space 토글 · Tab 이탈 닫힘, 시계열 6종 클릭 고정 · 이동 무시 · 해제(다시 클릭 · Esc · 바깥 · ←/→), 트리맵 칸 클릭 = 드로어, 배지 카드 링크 0, 흐름 노드 지나가기 흐림 0 · 머묾 515ms 강조, 13경로 콘솔 오류 0, `page.mjs --qa` 1440 라이트 · 다크 7경로 중 6경로 fail=0 · `/data/lineage` 17(HEAD와 같음). 상세 proposals/hover/click-vs-delay §10.

### 2.5 그 전 (`git log main..ede95f8`)

| 커밋 | 한 일 |
|---|---|
| `fb07990` | `docs/redesign` 정본 첫 판: 00 색인, 01 방향 · 이관 계획, 02 기능 · IA · 프레임, 03 시각 · 문구, 04 홈 규격, 홈 시안 v2.2, 토큰 diff, 아이콘, tools |
| `99f4596` · `f5777ea` · `737755d` | 콜드 스타트 시험 결과 보완, 00 · 01 표기 정정 |
| `820375a` | ① 토큰: `tokens.diff`를 `src/styles/tokens.css`에 |
| `83d6c83` | ② 셸: 좌측 패널 · 레일 · 헤더 · footer · 표시 설정(O3) · 데이터 상태(O4) |
| `602a27d` | ③ 라우트: 13경로, 옛 주소 리다이렉트, 내부 링크 19곳, 해시 훅, 찾기 색인 |
| `dbceac4` · `2fe8843` · `302d99c` · `82a0575` | 06 오버레이 · 05 성과 시안 · 하락 폭 A 확정 · 13화면 와이어 |
| `41e8181` · `df8a1a3` · (그다음) · `ede95f8` | 문서 수정 일괄 반영(F1~F4), 인수인계 · `notes/`, `.omc/design` 텍스트 커밋 · 경로 정리 |

## 3. 코드 이관 진행 (01 §3 기준)

| 단계 | 상태 | 남긴 것 · 다음 단계가 알아야 할 것 |
|---|---|---|
| ① 토큰 | **완료** `820375a` · `53108c0` · 면 채움 `d5cf567` · 입체감 `51f74b9` | 대비 감사 수치가 01 §3.3 · 03 §1-12 기대값과 같다. 입체감 뒤 다크 `--canvas` #060B0D(바탕 위 글자 대비 모두 오름, proposals/depth §11-3). `index.html` `theme-color` 다크 #0A1214는 아직 옛 값(아래 §5) |
| ② 셸 | **완료** `83d6c83` · `249abde` · `f82965b` · `1163f88` | 760 이하 `더보기` 시트(D1), F-C 누락 칩(D2), '7일 안'(D3). 칩 목록은 `chipsOf` 한 곳. 운영 `recent_gaps[].date` 형식 대조는 ⑧. 계정 팝오버 160(정본 O5 220, 01 §4.2 #31). O4 물가 행 · F-R 폴링 실패는 그리지 않는다. 테마 기본값 라이트 |
| ③ 라우트 | **완료** `602a27d` · IA v2 `d637006`(12경로 + 별칭 1, 리다이렉트 28사례) | 리다이렉트는 `tab`만 버린다. 찾기 섹션 항목은 `성과 › 원인(#causes)` 하나 → 02 §3.5 해시 표대로 늘린다. `/flows` 카드 안 기간은 URL `p`를 처음만 읽는다 → 입출금 시안에서 헤더 기간으로 해소(09 §9, ⑥ 입출금 구현 때 반영) |
| ④ 공통 부품 | **완료** A `8466655` · `30145cf`, B `56e31c8` · `c0789e1` · `352109a`, O6 `9102cf9`, hover `b3ff505` · `a266cd3` · `845efaa` · E 혼합 `3972b6f` | `overlay.jsx` `useOverlay` · `Modal` · `ConfirmModal`, `session.jsx`(O6 모달 안 로그인, D4), `save.jsx`(X-09), `Treemap.jsx`, `bars.jsx`(`EqLine` · `ZeroRows`, `LimitBars` · `DevRows`는 화면이 자체 부품을 써서 ⑦ 정리 때 삭제), `tip.js` · `tip.jsx` · `tip.css`(hover D: `HOVER` 표 · `intent` · `place` · `floatTip` · `Tip` · `useIntent` · `useMarkHost` · `hvLink`). **남은 것**: 이탈 가드가 뒤로 가기(popstate)와 찾기 결과 `navigate()`는 막지 못한다(BrowserRouter라 `useBlocker` 불가). 찾기 폭 640 · 15vh 등 O1 배치 규격은 미대조(문구는 ⑦에서 정리). hover 실제 마우스 · 트랙패드 · Windows 고배율 체감은 미확인(합성 궤적 CDP만) |
| ⑤ 홈 | **완료** `6e635e0` · hover 후속 `845efaa` | 04 §6 대응표 전 행. H-02 · H-04 · H-05 · H-06 · H-07 · H-08 · H-10 hover가 03 §4-5 시간 규칙을 따른다. 올해 픽스처 키 4개는 원 저장소 작업(01 §3.7, §4.2 #25). 연동 중 아직 없는 것: H-07 타일 틀 B 상자(범위 막대 · 내 투자 대비, 투자 수익률 집계 전이라 미구현) · H-09 배당 막대 상자 |
| ⑥ 나머지 화면 | **완료** 성과 `28eb3dd`, 입출금 · 매매 `bc66fb8`, 보유 + 종목 드로어 `1b78863`, 배당 · 쏠림 점검 `e79df38`, 수기 입력 · 흐름 `d3a95b5`, 계획 4화면 `032a005`(셸 후속 `b886fad` · `0309560`). 시안 14장 · 규격 08~18(`3fb1c3e` · `cea1df7` · `249c607` · `599cb9f` · `7064868`) | 구현 기준은 화면 규격 08~18 + 정본. 배당(`a848431`) · O2a 매매 띠 · 구분 열 M · 거래내역 · 목표 시안은 2026-12-17 구현과 같은 모양으로 갱신했다(§2.2b). 성과 연동 중 아직 없는 것: P-02f 플롯 ↔ P-03f 행 링, P-03f 선택 행 → P-02f, 종목 기여 행 → 요인 '가격' 행, 요인 '가격' → 종목 기여 카드, ② 하락 폭 칸 상자(틀 A) · ③ 칸 덤벨(틀 B). 남은 미결: 목표 대비 카테고리 9개 이상(01 §4.2 #33), 배당 API(01 §4.1 A14). 화면마다 유채색 회색 AA 재측정(§5) |
| ⑦ 문구 | **완료** `399335d` · IA v2 마무리(`fbf6cfd` §2.2b: 화면 이름 `거래내역` · `목표` · `데이터 흐름`, `순입금`) | 03 §5-6 체크리스트: textcheck 렌더 DOM(13경로 + 토글팁 · 키보드 hover 상자 · 드로어 · 찾기 · 팝오버 · 더보기 시트) · 소스 위반 0. `grep "▲\|▼" src`는 손익 표기와 표시 설정 상승색 견본(`▲ 빨강`, 01 §3.9 유지)만. ✖는 모두 U+FE0E. 마우스 hover로만 열리는 상자(배지 카드 · footer 칩 등)는 소스 문자열 검사로만 봤다 |
| ⑧ 운영 이관 | 남음 — 절차 [handoff.md](handoff.md) | 01 §3.10 체크표 전 행(#13 기호 · #26 glossary는 샘플에서 확인 끝, 운영 레포에서 다시 확인). **운영 서버 새 경로**: `/manual` · `/data/colors` 새로고침을 `index.html`로(02 §3.3 끝 줄, 옛 `/flows` · `/data`도 앱이 받아 리다이렉트). 운영 API 요청 A1~A14(01 §4.1, 배당 A14 포함). 실기 확인(NVDA · VoiceOver · Safari · Firefox · 실제 마우스 · 트랙패드) |

## 4. 결정 기록 (위치만)

규칙을 바꾼 결정은 각 문서의 결정 기록 절에 있다. 여기에 다시 쓰지 않는다.

| 결정 | 정본 위치 | 근거 · 측정 |
|---|---|---|
| F1~F4(하락 폭 A안 + 낙폭 기간, `--hair-strong` 상향, 요인 식 줄 `시장`, 드로어 · 모달 분류) | [01 §6](01-direction.md#6-결정-기록) | — |
| D1~D3(760 이하 `더보기` 시트, F-C 적재 누락 칩, '7일 안' = 기준일 포함 7일) | [01 §6](01-direction.md#6-결정-기록), [02 §6](02-ia-frame.md#6-결정-기록) | — |
| D4(O6 모달 안 로그인, 자동 재전송 없음) | [01 §6](01-direction.md#6-결정-기록), [06 §5.5 · §10](06-overlays.md#10-결정-기록) | — |
| hover D안(머무름 판정 · 스크럽 80ms · 용어 450/200 · 연동 250ms 뒤 · 키보드 0ms · 터치 고정) | [03 결정 기록](03-visual-text.md#결정-기록), 03 §4-5 · §4-7 | [proposals/hover](proposals/hover/README.md) §6~§8 · §10 |
| hover E 혼합(용어 `?` 클릭 토글팁 = 06 P-tip · 시계열 클릭 고정 · hover 미리보기에 링크 없음 · H-02 요약줄 카드 제거 · 필수 문장 상시 표시) | [03 결정 기록](03-visual-text.md#결정-기록), [06 §10](06-overlays.md#10-결정-기록), [02 §6](02-ia-frame.md#6-결정-기록), [01 §6](01-direction.md#6-결정-기록) | [proposals/hover/click-vs-delay.md](proposals/hover/click-vs-delay.md) §3 · §5 · §10 |
| 꺾은선 면 채움(H-06 B · P-02f/P-04f/O2a D · 스파크 · 비교선 없음, 숫자 토큰 `--*-area-op`) | [03 결정 기록](03-visual-text.md#결정-기록), 03 §1-6 · §3-6 | [proposals/line-fill](proposals/line-fill/README.md) §10 |
| 입체감(라이트 R 접지 그림자 + 다크 DK5 바탕 #060B0D · 윗변 빛, 데이터 마크 · 컨트롤 평면) | [03 결정 기록](03-visual-text.md#결정-기록), 03 §1-1 #7 · §1-2 · §1-5 | [proposals/depth](proposals/depth/README.md) §11 |
| 화면 시안 08~18 '결정 필요' 일괄(2026-12-17, 권장안 · 시안 기본값) | 각 규격 §8 '결정됨', [01 §6](01-direction.md#6-결정-기록), [02 §6](02-ia-frame.md#6-결정-기록), [03 결정 기록](03-visual-text.md#결정-기록), [06 §10](06-overlays.md#10-결정-기록) | 각 규격 실측(08 §9 표 · 09~18 §6) |
| 종목 드로어 매매 띠 C + 표 2 · 수량 부호 · ↑/↓ 매매 이동 G2(2026-12-17) | [06 §5.1 · §10](06-overlays.md#10-결정-기록), [03 결정 기록](03-visual-text.md#결정-기록) · §3-2 G2, 10 §8.2, [01 §6](01-direction.md#6-결정-기록) | [proposals/trade-marks](proposals/trade-marks/README.md) §6 · §7 |
| 종목 드로어 매매 세로 점선 + 종가 점(띠 대체) · 선 굵기 3단계 · 너비 조정(2026-12-18) | [06 §5.1 · §10](06-overlays.md#10-결정-기록), [03 결정 기록](03-visual-text.md#결정-기록), [01 §6](01-direction.md#6-결정-기록) | 대비 측정(03 토큰 표), 이 문서 §2.2e |
| 배당 추이 안 A · 지급 내역 B + C · 배당 API 요청 · 유채색 측정 회색 AA(2026-12-17) | 11 §3.2 · §3.5 · §8, [03 결정 기록](03-visual-text.md#결정-기록) · §1-8, [02 §6](02-ia-frame.md#6-결정-기록), [01 §4.1 A14 · §6](01-direction.md#6-결정-기록) | [proposals/dividend-trend](proposals/dividend-trend/README.md) §6 · [dividend-history](proposals/dividend-history/README.md) §5 |
| 재설계 방향 · 이관 순서 | [01 §6](01-direction.md#6-결정-기록) | — |
| IA · 셸 · 기간 · 묶음 · 높이 · 수익률 · 오버레이 분류 · 해시 | [02 §6](02-ia-frame.md#6-결정-기록) | — |
| 색 · 글리프 · 그래프 · hover · 문구 | [03 결정 기록](03-visual-text.md#결정-기록) | — |
| 홈 · 성과 · 오버레이 | [04 §8](04-home.md#8-결정-기록), [05 §8.1](05-performance.md#81-이-시안에서-확정한-값-성과-시안에서-확정-항목-포함), [06 §10](06-overlays.md#10-결정-기록) | — |
| 정본에 들어가지 않은 대안 비교와 기각 근거 | — | [notes/viz-decisions.md](notes/viz-decisions.md) |

## 5. 미결 · 위험 (요약, 정본은 01 §4)

| 항목 | 현재 | 정본 · 근거 |
|---|---|---|
| 재산정 제외 수익률 기준 불일치 | 제외 선 끝 라벨(가격 기준 `daily_return_pct` 곱)과 재산정 띠(총수익 `twr_total_ex_events_pct`)가 같은 화면에서 어긋난다. 하락 폭도 가격 기준 `nav_index`. 그때까지 `가격 기준` 표기 | 01 §4.1 A12 · A13, §4.2 #26 |
| 운영 API 확인 | movers · 기여 합계(A1), INVESTED 집계(A2), `twr_total_pct` 현금성(A3), 락일 기준 기타(A5), 세션 중 401(A7), 409 · 403 · 멱등 키(A8), 청약 · 적금 이자(A9), 운영 `tokens.css` · `color-mix` · ✖ 렌더(A10), 트리맵 범위 P(A11) | 01 §4.1 |
| CPI · INVESTED 집계 대기 | CPI 전 실질 줄 · 물가선 · O4 물가 행 없음. INVESTED 전 투자 수익률 칸 · 투자자산 행 · 투자 선 · H-07 `내 투자` · H-07 타일 상자 `집계 준비 중` | 01 §4.1 A2 · A4, 02 §5.5 |
| 높이 미정 카드 | **종결**(2026-12-17): 02 §4 `[와이어]` 값을 시안 실측 식으로 모두 바꿨다. 보유 3행 해시 포기(#28), 계획 결과 높이 안 A(#29) | 01 §4.2 #28 · #29 · #30 |
| 배당 API · 목표 대비 카테고리 9개 이상 | 받음 24개월 · 날짜 · 상태 · 앞 3개월 예상 · 통화 · 계좌 · 세전/세후 · 예상 기준 통일 요청. 카테고리 9개 이상은 운영 최대 수 확인 뒤 | 01 §4.1 A14, §4.2 #33 · #34 |
| hover 실제 입력 체감 | 측정은 모두 합성 궤적(CDP). 실제 마우스 · 트랙패드 · 손떨림 · Windows 고배율 미확인 | proposals/hover §9 #3, 04 §7 #8 |
| 스크럽 거르기 강도 | D는 느린 배회 · 150ms 멈칫에 스크럽 1회가 켜진다(상자 없음). 더 엄하게 할지 | proposals/hover §9 #2 (사용자) |
| 시안에 hover D · E · 면 채움 · 입체감 반영 | **반영**(2026-12-17). 셸이 `src/styles/tokens.css`를 그대로 넣어 면 채움 · 입체감(다크 #060B0D · `--card-shadow`) 값이 같고, hover 시간 · 위치는 `src/cl/tip.js` 사본(`tools/kit/tip.js`, 다르면 빌드 실패) 하나다. 14장 모두 E: 용어 `?` 클릭 토글팁, 시계열 클릭 고정 `고정` 칩, 배지 카드 · 툴팁 링크 없음, H-02 요약줄 카드 없음, 흐름 경로 mark 200 + 250, 태그 설명 상시. 결과 HTML 손수정 없음 | tools/README, proposals/hover/click-vs-delay §10 |
| 입체감 남은 곳 | `--shadow-card` 사용처 0(2026-12-17 ⑦ 정리 때 `.cl-pseg` 등 죽은 규칙과 함께 사라짐, 토큰은 운영 호환용으로 남김). `index.html` `theme-color` 다크 #0A1214 → #060B0D 여부 | proposals/depth §11-5 |
| 실제 Tab 순서 · 스크린리더 | 홈 · 성과 · 오버레이 낭독은 합성 이벤트로만 확인. NVDA · VoiceOver 미실행 | 01 §4.2 #24 · #32 |
| 이탈 가드 범위 | 뒤로 가기 · 찾기 결과 `navigate()`는 막지 못한다 | 01 §3.6 저장 슬롯 · 이탈 확인 |
| Safari · Firefox · 실기 스크린리더 | 미확인. ✖ · `color-mix(in oklab)` · `stop-opacity:var()` 렌더, 면 채움 · 다크 #060B0D 실제 모니터 지각 | 01 §4.2 #17, line-fill §9, depth §10-9 |
| 유채색 3% 재측정 | 면 채움 · 입체감 적용 뒤 홈 · 성과 재측정 안 함(`tools/chroma-area.mjs`). 측정법이 회색 글자 AA(`--disable-lcd-text`)로 바뀌었다(03 §1-8) — 화면 구현마다 다시 잰다. 배당 D-03 다크 여유 0.04%p | 01 §4.2 #18, line-fill §9 |
| 와이어 13화면(IA v1) | `assets/wireframe/` · `tools/wireframe/`는 IA v1(13화면 · 옛 메뉴)이다. 12화면으로 다시 그리지 않았다 — 배치 기준은 규격 08~18 · 시안 | 00 자산 표 |
| 390 폭 임시 모바일 | 헤더 컨트롤을 둘째 줄 가로 스크롤로 넘침만 없앴다(색상 · 보유 · 거래내역 등). 표 · 카드 모바일 배치는 별도 설계 | 01 §6 D1 |
| 시안 O3 문구 · `--hair-strong` 캡처 | 시안 원본이 정본 문구와 다르고, 캡처는 옛 토큰 값이다 | 04 §7 #13 · #14 |
| 흐름 그래프 QA | **종결**: `d3a95b5`에서 넘침 해소. 2026-12-17 qa-probe 13경로 × 1280 · 1440 · 1920 × 라이트 · 다크 78회 모두 fail=0 | — |
| `title` 남은 곳 | 잘린 이름(K42) · 14일 칸(K46) · 유동성 설명(K47)은 아직 네이티브 `title`. 흐름 노드 이름은 말줄임될 때 `aria-label` · L-05에만 전체 이름 | proposals/hover/click-vs-delay §1.4 · §10 |
| 2026-12-18 2차 후속 | ~~① 현금화 3단 이름 둘~~(→ 2026-12-18 noun-form으로 종결: 서버 `liquidity` · `유동 · 준유동 · 장기`) ① 현금화 3단 이름 둘(보유 `유동 · 준유동 · 장기` = 계좌 유형 · 쏠림 `수시 · 제한 · 잠김` = 서버 `liquidity`) — 서버 기준 확인 뒤 통일 ~~② aria-label 조작 안내 명사형은 전 화면 일괄 교체 뒤 적용~~(→ 2026-12-18 noun-form으로 종결: 03 §5-2 낭독 문구 구조, 전 화면 적용) ③ L-04 `영향 화면` 열 화면 이름 칩(lineage-v3 D6 ②) | 03 §5-5 미결 줄 · §5-2, 18 §8 #6 |

종결: 760 이하 표시 설정 · 계정(D1), 적재 누락 칩 · '7일 안'(D2 · D3), 저장 중 401(D4), hover 방식(D안 → E 혼합), 면 채움, 입체감, 화면 시안 08~18 결정 · 제안 3건(2026-12-17), 높이 미정 카드.

## 6. 다음 세션 시작 절차

**읽는 순서**

1. 이 문서(07) → [00-README](00-README.md)
2. 코드 작업이면 01 §3(지금 단계) · §3.10 해당 행 · §4 → 그 단계 정본(02 · 03 · 04 · 05 · 06 중)
3. 새 화면 시안이면 01 §5.1 절차 → 02 §4 그 화면 → 03 → 04(기준 예시) · 05(KPI · 차트 예시) → 와이어 `assets/wireframe/wf-<화면>.png`
4. 결정의 근거 · 수치가 필요하면 `proposals/<주제>/README.md`(hover · line-fill · depth — 각 README 끝 절이 결정 기록 · 구현 상태). 대안 기각 배경은 `notes/`. 정본과 다르면 정본이 맞다
5. 새 제안(사용자 결정이 필요한 시각 · 상호작용 변경)은 `proposals/<주제>/`에 README(결론 · 근거 · 비교 시안 · 측정 · 정본 변경 초안 · 결정 기록)로 만들고, 결정되면 문안을 01~06에 옮긴다

**브랜치 · 커밋 규칙**

- `git status --short --branch`로 `redesign`인지 확인한다. 별도 워크트리 없이 이 폴더에서 작업한다. 미커밋 변경(§2.2)이 있으면 먼저 확인한다.
- 단계 하나 = 커밋 하나, 메시지에 단계 번호(①~⑧). 문서 · 도구 수정은 `src`와 다른 커밋(01 §3.1).
- push는 사용자가 요청할 때만 한다.
- 여러 작업자가 동시에 일할 때는 작업마다 수정 가능 파일을 나눈다(예: 시안 작업자 = `tools/<화면>/` · `assets/<화면>.html` · 새 규격 문서).

**빌드 · 검증 명령** (Node 24, `.nvmrc`)

```bash
npm ci
npm run build && npm run build:sample          # 커밋 전 둘 다 통과
npm run test:redirects                          # 커밋 전 통과 → redirects ok · 28 cases · 12 routes + 1 alias
npm run dev:sample                              # 샘플 화면(라이트 · 다크 · 1280 · 1440 · 1920)
node docs/redesign/tools/color-audit.mjs        # 토큰 대비 · 색각(03 §1-12)
node docs/redesign/tools/page.mjs "<URL>" --qa  # 배치 QA(겹침 · 넘침), 사용법 tools/README.md
node docs/redesign/tools/textcheck.mjs <dom 파일>  # 화면 문자열 글자 규칙
```

- hover 변경 뒤에는 실제 마우스 이벤트(CDP `Input.dispatchMouseEvent`)로 '지나가기 상자 0 · 읽기 성공'을 잰다. 궤적 · 판정 방법은 `proposals/hover/measure-home.mjs`(시안용)와 proposals/hover §10 실측 절을 따른다. 스크립트 `focus()`만으로 키보드를 판정하지 않는다(03 §6-1).
- 다크 QA: `page.mjs … --theme dark`(새 문서 전 `hja.display` + `prefers-color-scheme`). 콘솔 오류는 `--console`, 사전 스크립트는 `--pre`(tools/README §7). 사본을 만들지 않는다.
- 리눅스 headless: `BROWSER_ARGS="--no-sandbox"`(page.mjs). `qa.sh` · `proposals/*/measure*.mjs`는 여전히 래퍼 스크립트. `page.mjs`는 끝날 때 `/tmp/cdp-*`를 지운다(오류 · Ctrl+C 포함).
- 시안 다시 만들기: `build-home.mjs` → `build-performance.mjs` → `build-overlays.mjs`(홈 다음) → 나머지 11개(`portfolio` · `trades` · `dividend` · `concentration` · `data` · `data-lineage` · `allocation*` 4 · `colors`, tools/README §1). 결과 HTML은 손으로 고치지 않는다.

**작업 기록 `.omc/design/`**

- `.omc/design/`은 작업 기록이다(정본 아님). 텍스트(md · html · mjs · js)만 커밋하고 스크린샷(`*.png`, `shots/` · `visual/` · `_art/` · `w21/`)과 `.omc/state` · `sessions` · `tmp`는 커밋하지 않는다(`.gitignore`). 캡처가 필요하면 `docs/redesign/tools/`(`page.mjs --shot`, 시안 빌드)로 다시 만든다.

**다른 컴퓨터(mac)에서 이어갈 때**

- Node: `.nvmrc`의 24를 쓴다(`nvm use`). 도구는 표준 라이브러리만 쓴다.
- 브라우저: `page.mjs` · `qa.sh`는 기본값이 Windows Edge 경로다. mac에서는 `BROWSER` 환경 변수를 준다. 예 `BROWSER="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" node docs/redesign/tools/page.mjs …`. 글꼴 · 렌더 차이로 `?qa` 수치가 1~2px 다를 수 있다.
- 줄바꿈: 저장소 안은 전부 LF다(`.gitattributes` `* text=auto`). 윈도는 `core.autocrlf=true`라 작업 폴더만 CRLF다.
- ✖ · `color-mix(in oklab)` · `stop-opacity:var()` 렌더와 Safari 확인(01 §4.2 #17)은 mac에서 하기 좋다.

**첫 할 일 후보**: ⑧ 운영 이관([handoff.md](handoff.md) 순서: 운영 `src` ↔ 분기점 `9a2ade3` 비교 → 커밋 단위 cherry-pick 또는 패치 → 서버 SPA fallback 새 경로 → 01 §3.10 체크표) · 운영 API 요청(01 §4.1 A1~A14) → 화면마다 유채색 회색 AA 재측정 → 실기 확인(NVDA · VoiceOver · Safari · Firefox · 실제 마우스 · 트랙패드) → 필요하면 와이어 12화면 다시 그리기.
