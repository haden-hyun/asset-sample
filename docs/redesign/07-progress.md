# 07 · 진행 상황과 인수인계 (2026-12-16 기준)

다른 세션이 이 폴더만 읽고 이어서 작업하기 위한 문서다. 규칙의 정본은 01~06이다. 이 문서는 상태 · 남은 일 · 시작 절차만 적고 규칙을 다시 쓰지 않는다.

## 1. 현재 상태

정본 문서 01~06과 시안 3종(홈 · 성과 · 오버레이), 13화면 와이어가 확정됐다. 코드는 `redesign` 브랜치에서 01 §3의 ①토큰 · ②셸 · ③라우트까지 끝났고 ④ 공통 부품부터 남았다. 문서 수정 요청(구현 · 팝업 · 성과 · 와이어 대조에서 나온 47건)은 2026-12-16 일괄 반영했다(45 반영 · 2 미결). 홈 외 11화면(보유 · 입출금 · 매매 · 배당 · 쏠림 점검 · 계획 4 · 수기 입력 · 흐름)은 와이어 수준이라 ⑥에서 화면마다 시안을 먼저 만든다(01 §3.1 '시안 선행'). push는 하지 않았다.

## 2. 커밋 (`git log main..redesign`)

| 커밋 | 한 일 |
|---|---|
| `fb07990` | `docs/redesign` 정본 첫 판: 00 색인, 01 방향 · 이관 계획, 02 기능 84 · IA · 프레임, 03 시각 · 문구, 04 홈 규격, 홈 시안 v2.2, 토큰 diff, 아이콘, tools |
| `99f4596` | 콜드 스타트 시험(설계 과정을 모르는 작업자가 문서만으로 구현 · 설계) 결과로 정본 보완(셸 치수, 검증 도구 이전, KPI 규격 등) |
| `f5777ea` | 00 색인의 아이콘 수 · 작업 방식 표기 정정 |
| `737755d` | 01 브랜치 작업 방식(별도 워크트리 없음) 표기 정정 |
| `820375a` | ① 토큰: `tokens.diff`를 `src/styles/tokens.css`에 적용 |
| `83d6c83` | ② 셸: 좌측 패널 · 레일 · 헤더 · footer 상태바 · 표시 설정(O3) · 데이터 상태(O4) |
| `602a27d` | ③ 라우트: 13경로, 옛 주소 리다이렉트(`src/cl/routes.js`, `scripts/check-redirects.mjs`), 내부 링크 19곳, 해시 훅, 찾기 색인 |
| `dbceac4` | 06 팝업(오버레이) 정의 · 와이어 · 시안(`assets/overlays.html`) |
| `2fe8843` | 05 성과 시안 · 규격(`assets/performance.html`), 하락 폭 A/B 비교 |
| `302d99c` | 05 하락 폭 A 확정 + 낙폭 기간, 저점 라벨 위치 규칙 |
| `82a0575` | 13화면 + 오버레이 3 와이어(`tools/wireframe/wireframe.html`, `assets/wireframe/wf-*.png` 16장) |
| `41e8181` | 문서 수정 일괄 반영(F1~F4, 구현 ①②③ · 팝업 · 성과 · 와이어 요청 → 00~04, `tokens.diff`) |
| `df8a1a3` | 인수인계: 07 진행, `notes/` 요약 3편, 00 색인 갱신 |
| (그다음 커밋) | `.omc/design` 작업 기록 텍스트 커밋, `.gitignore` · `.gitattributes`, 이 절차의 mac 항목 |
| `ede95f8` | 작업 기록의 로컬 절대경로를 저장소 기준 경로로 정리 |
| `53108c0` | ① 후속: `--hair-strong` 상향 · 다크 `--div-zero` 고정(F2)을 `src/styles/tokens.css`에 반영 |
| `2967305` | docs: 시안 토큰 사본에 F2 반영 후 시안 3종 재생성 |
| `249abde` | ② 후속: 레일 접근성 이름, O4 적재 누락 행, 팝오버 초점(`usePop`), Esc 층(`useLayer`) |
| (이 정리 커밋) | 팝오버를 트리거 바로 뒤 DOM에 렌더(Shift+Tab → 트리거) · 열린 팝오버 위치를 resize · 레일/펼침 전환 때 다시 계산(`useAnchorPos`), 죽은 `density` 코드 제거(`theme.jsx` · `tokens.css`), `npm run test:redirects` 추가 |

## 3. 코드 이관 진행 (01 §3 기준)

| 단계 | 상태 | 남긴 것 · 다음 단계가 알아야 할 것 |
|---|---|---|
| ① 토큰 | 완료 `820375a` | 대비 감사 수치가 01 §3.3 기대값과 같다. **후속 완료** `53108c0` · `2967305`: `--hair-strong` 상향 · 다크 `--div-zero` 고정(F2)을 `src`와 시안 사본에 반영했다 |
| ② 셸 | 완료 `83d6c83` · 후속 `249abde` · 정리 · 후속 D1~D3(미커밋) | 화면 안 머리가 남아 **제목이 헤더와 본문에 두 번** 보인다(⑤ · ⑥에서 지움). 760 이하는 하단 탭 6번째 `더보기` → 아래 시트(찾기 · 탭에 없는 화면 · 표시 설정 · 데이터 상태 요약 · 로그아웃, `overlay.jsx` `useOverlay("M")`)로 패널 · footer 기능에 닿는다(사용자 결정 D1, 01 §3.4 · §6). 계정 팝오버는 160(정본 O5 220). 후속에서 레일 접근성 이름 · O4 적재 누락 행 · 팝오버 초점 · Esc 층을 고쳤고, 정리에서 팝오버를 트리거 바로 뒤 DOM에 두고 열린 채 resize · 레일 전환에도 위치를 따라가게 했다. F-C에 `◐ 누락 MM/DD` 칩(D2, 누르면 O4 `적재` 행), '7일 안' = 기준일 포함 7일 · 날짜 앞 10자 UTC 비교(D3, 02 §2.6)를 넣었다. 칩 목록은 `chipsOf` 한 곳에서 footer와 시트가 같이 쓴다. 운영 `recent_gaps[].date` 실제 형식은 ⑧에서 대조한다. 배지 hover 상태 카드와 F-C 칩 hover 카드는 ④ 공통 Tip 때 한다. 오른쪽 드로어 슬롯 `ItemDrawer`는 ④ A 통합에서 본문(`main`) 다음 · footer 앞으로 옮겼다(06 §8 X-01 셸). O4 물가 행 · F-R 폴링 실패 표시는 그리지 않는다. 아이콘은 `Shell.jsx` `ICON`에 옮겨 적었다. 테마 기본값은 라이트 |
| ③ 라우트 | 완료 `602a27d` | 리다이렉트는 `tab`만 버린다(02 §3.3). 찾기 섹션 항목은 `성과 › 원인(#causes)` 하나만 넣었다 → 02 §3.5 해시 표대로 늘린다. `/flows` 카드 안 기간은 URL `p`를 처음만 읽는다(⑥에서 헤더 기간으로) |
| ④ 공통 부품 | 진행 · A 완료 `8466655` · A 통합(미커밋) · B `56e31c8` | **A** `8466655`: `overlay.jsx` `useOverlay(kind)`(D 1 · M 1 슬롯, Esc 최상위, M만 가둠 · `inert` · 스크롤 잠금, 초점 복귀, 열 때 window `cl:overlay`) · `Modal` · `ConfirmModal`(O7), 종목 · 노드 드로어 오른쪽 480 비모달, 세션 중 401 → O6(`session.jsx`), `save.jsx` `useSaveSlot` · `useLeaveGuard`(X-09). **A 통합**: `ItemDrawer`를 `main` 다음 · footer 앞 DOM으로, 셸 P 팝오버 · 레일 오버레이가 `cl:overlay`(D · M 열림)를 듣고 닫힌다(`Shell.jsx` `useOverlayClose`), 찾기(O1)를 `useOverlay("M")`로(body 포털 · 뒤 `inert` · ⌘K 토글 · Esc · 최근 기록 · 초점 복귀 유지, 다른 모달이 떠 있으면 ⌘K로 열지 않음), 목표 설정에 X-09 연결(링크 · 새로고침은 훅, 묶음 바꾸기 · 하위 탭 버튼은 `confirmLeave`), 안 쓰는 CSS(`holdings.css` `.hd-scrim` · 가운데 카드 `@media` · `hd-pop`/`hd-fade`, `data.css` `.cl-me-dlg-bg` · `.cl-me-dlg` · `-btns`) 삭제. 헤드리스 CDP로 드로어 + P · ⌘K 찾기 · 목표 설정 이탈 확인 · 더보기 시트 37항목 확인. **남은 것**: 이탈 가드가 뒤로 가기(popstate)와 찾기 결과 `navigate()` 이동은 막지 못한다(BrowserRouter라 `useBlocker` 불가). **결정 대기**: 저장 중 401 → 다시 로그인하면 로그인 화면으로 나가 입력값이 사라진다(O6 모달 안 인라인 로그인으로 할지). 찾기 폭 640 · 15vh 등 O1 규격 · 문구는 ⑦. **hover D안**(사용자 결정 2026-12-16, 03 §4-5): 1단계 `b3ff505` — `tip.js`(`HOVER` 표 · 시간 함수 `intent` · 위치 함수 `place` · `floatTip`) · `tip.jsx`(`useIntent` · `Tip` · 4단 조각 · `hvLink`), InfoTip 450/200, 레일 이름 300/150, 패널 배지 카드 · footer 칩 카드 · H-02 요약줄 카드. 2단계(미커밋) — 데이터 마크 상자(트리맵 칸 · `ZeroRows` · `DevRows` · 배당 월 막대)와 형제 흐림 · 연동(`onActive`)을 `intent("mark")`로(연동 · 흐림 250ms 뒤), 시계열(`drawTrend2` · `lineChart` · `retChart` · `ddChart` · H-06 · 시세 드로어)은 상자 없이 `intent("scrub")`(드로어 상자 · 추이 상자 제거, 매매 이벤트는 리드아웃 줄로), 맵 머리 · 보조 줄 UI 카드, 터치 = 첫 탭 고정(그 탭의 드로어 열기는 삼킴) · 다시 탭 = 해제 + 동작, 네이티브 `title` 6곳 중 5곳 교체(O-02 · O-05 가운데 값 · A-01 · `GoalBars` · D-06; `drawContrib`은 title이 없고 키보드 스크럽은 남음), 03 §4 반영. CSS는 `tip.css`(입체감 작업과 겹치지 않게). **남은 것**: 01 §3.6 · 04 §3 · 05 §3의 '0ms' 문구(proposals/hover §8), 홈 H-10 목표 행 · H-07 타일 → 비교선 강조는 아직 0ms(`Home.jsx` · `HomeMarket.jsx`), 성과 ① 칸 · P-03f 행 · P-05f 종목 기여 · H-08 매매 행의 상자 내용(지금은 `ZeroRows` 기본 상자: 이름 · 값 · 변동 크기 중 몫), 실제 마우스 · 트랙패드 체감. 그 밖에 화면 연결. 정본 01 §3.6 · 06 §8 |
| ⑤ 홈 | 남음 | 04 §6 구현 대응표. 기간 `직접` = O8 팝오버. 올해 픽스처 키 4개는 원 저장소 작업(01 §3.7) |
| ⑥ 나머지 화면 | 남음 | 성과는 시안 · 규격 확정(05) → 바로 구현 가능. 나머지 11화면은 시안부터(01 §5.1) |
| ⑦ 문구 | 남음 | 03 §5, glossary, 기호 교체(01 §3.9) |
| ⑧ 운영 이관 | 남음 | 01 §3.10 체크표 전 행 |

## 4. 결정 기록 (위치만)

규칙을 바꾼 결정은 각 문서의 결정 기록 절에 있다. 여기에 다시 쓰지 않는다.

- 사용자 결정 F1~F4(2026-12-16: 하락 폭 A안 + 낙폭 기간, `--hair-strong` 상향, 요인 식 줄 `시장`, 드로어 · 모달 분류): [01 §6](01-direction.md#6-결정-기록)
- 사용자 결정 D1~D3(2026-12-16: 760 이하 `더보기` 시트, F-C 적재 누락 칩, '7일 안' = 기준일 포함 7일): [01 §6](01-direction.md#6-결정-기록), [02 §6](02-ia-frame.md#6-결정-기록)
- 재설계 방향 · 이관 순서: [01 §6](01-direction.md#6-결정-기록)
- IA · 셸 · 기간 · 묶음 · 높이 · 수익률 · 오버레이 분류 · 해시: [02 §6](02-ia-frame.md#6-결정-기록)
- 색 · 글리프 · 그래프 · hover · 문구: [03 결정 기록](03-visual-text.md#결정-기록)
- 홈: [04 §8](04-home.md#8-결정-기록), 성과: [05 §8.1](05-performance.md#81-이-시안에서-확정한-값-성과-시안에서-확정-항목-포함), 오버레이: [06 §10](06-overlays.md#10-결정-기록)
- 정본에 들어가지 않은 대안 비교와 기각 근거: [notes/viz-decisions.md](notes/viz-decisions.md)

## 5. 미결 · 위험 (요약, 정본은 01 §4)

| 항목 | 현재 | 정본 |
|---|---|---|
| 재산정 제외 수익률 기준 불일치 | 성과 시안에서 제외 선 끝 라벨 +7.43%(가격 기준 `daily_return_pct` 곱)와 재산정 띠 +8.28%(총수익 `twr_total_ex_events_pct`)가 같은 화면에서 어긋난다. 하락 폭도 가격 기준 `nav_index`다. 그때까지 `가격 기준` 표기 | 01 §4.1 A12 · A13, §4.2 #26 |
| 운영 API 확인 | movers · 기여 합계 정의(A1), `scope_code=INVESTED` 집계(A2), `twr_total_pct` 현금성 포함(A3), 락일 기준 기타(A5), 세션 중 401(A7), 409 · 403 · 멱등 키(A8), 청약 · 적금 이자(A9), 운영 `tokens.css` · `color-mix` · ✖ 렌더(A10), 트리맵 범위 P(A11) | 01 §4.1 |
| 높이 미정 카드 27개 | 와이어 대조 66카드 중 확정 32 · 근사 5 · 식 2 · 미정 27. 그래프 · 고정 목록은 02에 `[와이어]` 임시 고정값. 보유 3행 해시, 계획 결과 높이 식은 미결 | 01 §4.2 #28 · #29 · #30 |
| 실제 Tab 순서 · 스크린리더 | 홈 · 성과 · 오버레이 모두 합성 이벤트로만 확인. NVDA · VoiceOver 미실행 | 01 §4.2 #24 · #32 |
| CPI · INVESTED 집계 대기 | CPI 수집 전 실질 줄 · 물가선 · O4 물가 행을 그리지 않는다. INVESTED 전 투자 수익률 칸 · 투자자산 행 · 투자 선 · H-07 `내 투자`는 `집계 준비 중` | 01 §4.1 A2 · A4, 02 §5.5 |
| 760 이하 표시 설정 · 계정 | 결정됨(D1, 2026-12-16) · 구현함. 하단 탭 구성은 모바일 설계 때 다시 정한다 | 01 §4.2 #27, §6 D1 |
| 적재 누락 칩 · '7일 안' 경계 | 결정됨(D2 · D3, 2026-12-16) · 구현함. 운영 `recent_gaps` 날짜 형식 대조는 ⑧ | 02 §2.6, 01 §6 D2 · D3 |
| 시안 O3 문구 · `--hair-strong` 캡처 | 시안 원본이 정본 문구와 다르고, 캡처는 옛 토큰 값이다 | 04 §7 #13 · #14 |

## 6. 다음 세션 시작 절차

**읽는 순서**

1. 이 문서(07) → [00-README](00-README.md)
2. 코드 작업이면 01 §3(지금 단계) · §3.10 해당 행 · §4 → 그 단계 정본(02 · 03 · 04 · 05 · 06 중)
3. 새 화면 시안이면 01 §5.1 절차 → 02 §4 그 화면 → 03 → 04(기준 예시) · 05(KPI · 차트 예시) → 와이어 `assets/wireframe/wf-<화면>.png`
4. 배경이 필요하면 `notes/`(리서치 · 검증 · 그래프 대안). 정본과 다르면 정본이 맞다

**브랜치 · 커밋 규칙**

- `git status --short --branch`로 `redesign`인지 확인한다. 별도 워크트리 없이 이 폴더에서 작업한다.
- 단계 하나 = 커밋 하나, 메시지에 단계 번호(①~⑧). 문서 · 도구 수정은 `src`와 다른 커밋(01 §3.1).
- push는 사용자가 요청할 때만 한다.

**빌드 · 검증 명령** (Node 24, `.nvmrc`)

```bash
npm ci
npm run build && npm run build:sample          # 커밋 전 둘 다 통과
npm run dev:sample                              # 샘플 화면(라이트 · 다크 · 1280 · 1440 · 1920)
npm run test:redirects                          # (= node scripts/check-redirects.mjs) → redirects ok · 17 cases · 13 routes
node docs/redesign/tools/color-audit.mjs        # 토큰 대비 · 색각(03 §1-12)
node docs/redesign/tools/page.mjs "<URL>" --qa  # 배치 QA(겹침 · 넘침), 사용법 tools/README.md
node docs/redesign/tools/textcheck.mjs <dom 파일>  # 화면 문자열 글자 규칙
```

- 시안 다시 만들기: `node docs/redesign/tools/build-home.mjs`, `build-performance.mjs`, `build-overlays.mjs`(홈 다음). 결과 HTML은 손으로 고치지 않는다.

**작업 기록 `.omc/design/`**

- `.omc/design/`은 작업 기록이다(정본 아님). 텍스트(md · html · mjs · js)만 커밋하고 스크린샷(`*.png`, `shots/` · `visual/` · `_art/` · `w21/`)과 `.omc/state` · `sessions` · `tmp`는 커밋하지 않는다(`.gitignore`). 캡처가 필요하면 `docs/redesign/tools/`(`page.mjs --shot`, 시안 빌드)로 다시 만든다.

**다른 컴퓨터(mac)에서 이어갈 때**

- Node: `.nvmrc`의 24를 쓴다(`nvm use`). 도구는 표준 라이브러리만 쓴다.
- 브라우저: `page.mjs` · `qa.sh`는 기본값이 Windows Edge 경로다. mac에서는 `BROWSER` 환경 변수를 준다. 예 `BROWSER="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" node docs/redesign/tools/page.mjs …` 또는 Edge `/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge`. 글꼴 · 렌더 차이로 `?qa` 수치가 1~2px 다를 수 있다.
- 줄바꿈: 저장소 안은 전부 LF다(`.gitattributes` `* text=auto`, 2026-12-16 재정규화 변경 0건). mac은 그대로 LF로 받는다. 윈도는 `core.autocrlf=true`라 작업 폴더만 CRLF다.
- ✖ · `color-mix(in oklab)` 렌더와 Safari 확인(01 §4.2 #17)은 mac에서 하기 좋다.

**첫 할 일 후보**: ④ 공통 부품. 01 §4.2 #27은 D1로 종결됐다.
