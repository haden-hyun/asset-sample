# 07 · 진행 상황과 인수인계 (2026-12-17 기준)

다른 세션이 이 폴더만 읽고 이어서 작업하기 위한 문서다. 규칙의 정본은 01~06이다. 이 문서는 상태 · 남은 일 · 시작 절차만 적고 규칙을 다시 쓰지 않는다.

## 1. 현재 상태

정본 01~06과 시안 3종(홈 · 성과 · 오버레이), 13화면 와이어가 확정됐다. 코드는 `redesign` 브랜치에서 01 §3의 ① 토큰 · ② 셸 · ③ 라우트 · ④ 공통 부품 · ⑤ 홈까지 끝났고, ⑥은 성과가 끝났다. 2026-12-16에 사용자 결정 3건(hover D안 · 꺾은선 면 채움 · 입체감 R + DK5)을 코드와 정본에 반영했고, 이어서 hover E 혼합(클릭 · 시간 지연 분리, U-1~U-6 A)을 반영했다(미커밋, §2.2). 근거 · 측정은 `proposals/`에 있다. 홈 · 성과 외 11화면(보유 · 입출금 · 매매 · 배당 · 쏠림 점검 · 계획 4 · 수기 입력 · 흐름) 시안과 규격 08~18이 나왔고(01 §5.1 '시안 선행'), 2026-12-17 시안 공용 키트를 `tools/kit/` 하나로 합쳐 14장 모두 hover E로 다시 빌드했다. **2026-12-17 사용자가 규격 08~18 '결정 필요'와 제안 3건(trade-marks · dividend-trend · dividend-history)을 모두 권장안으로 결정했고**, 결정과 규격의 '정본 변경 요청'을 01 · 02 · 03 · 06에 반영했다(§4). **⑥ 11화면 구현이 진행 중이다**(구현 작업자 여럿이 `src`를 화면별로 나눠 고친다). 배당 · 드로어 시안(`assets/dividend.html` · `overlays.html`)은 결정 전 모양이고, 갱신은 구현 뒤 별도 작업이다. ⑦ 문구 · ⑧ 운영 이관이 남았다. push는 하지 않았다(`origin/redesign` = `ede95f8`).

## 2. 커밋

### 2.1 2026-12-16 (`git log origin/redesign..HEAD`, 오래된 순)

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
| (미커밋, 이 정리) | ④ hover 후속 · docs | 아래 §2.2 |

### 2.2 미커밋 — hover 후속 · 정본 문구 정리 (다음 커밋 대상)

`src`와 `docs`를 다른 커밋으로 나눈다(01 §3.1).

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

### 2.3 그 전 (`git log main..ede95f8`)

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
| ③ 라우트 | **완료** `602a27d` | 리다이렉트는 `tab`만 버린다. 찾기 섹션 항목은 `성과 › 원인(#causes)` 하나 → 02 §3.5 해시 표대로 늘린다. `/flows` 카드 안 기간은 URL `p`를 처음만 읽는다 → 입출금 시안에서 헤더 기간으로 해소(09 §9, ⑥ 입출금 구현 때 반영) |
| ④ 공통 부품 | **완료** A `8466655` · `30145cf`, B `56e31c8` · `c0789e1` · `352109a`, O6 `9102cf9`, hover `b3ff505` · `a266cd3` · 이 정리 · E 혼합(미커밋) | `overlay.jsx` `useOverlay` · `Modal` · `ConfirmModal`, `session.jsx`(O6 모달 안 로그인, D4), `save.jsx`(X-09), `Treemap.jsx`, `bars.jsx`(`EqLine` · `ZeroRows` · `LimitBars` · `DevRows`), `tip.js` · `tip.jsx` · `tip.css`(hover D: `HOVER` 표 · `intent` · `place` · `floatTip` · `Tip` · `useIntent` · `useMarkHost` · `useDataTips` · `hvLink`). **남은 것**: 이탈 가드가 뒤로 가기(popstate)와 찾기 결과 `navigate()`는 막지 못한다(BrowserRouter라 `useBlocker` 불가). 찾기 폭 640 · 15vh 등 O1 규격 · 문구는 ⑦. hover 실제 마우스 · 트랙패드 · Windows 고배율 체감은 미확인(합성 궤적 CDP만) |
| ⑤ 홈 | **완료** `6e635e0` · hover 후속(미커밋) | 04 §6 대응표 전 행. H-02 · H-04 · H-05 · H-06 · H-07 · H-08 · H-10 hover가 03 §4-5 시간 규칙을 따른다. 올해 픽스처 키 4개는 원 저장소 작업(01 §3.7, §4.2 #25). 연동 중 아직 없는 것: H-07 타일 틀 B 상자(범위 막대 · 내 투자 대비, 투자 수익률 집계 전이라 미구현) · H-09 배당 막대 상자 |
| ⑥ 나머지 화면 | **성과 완료** `28eb3dd` · hover 후속. **시안 14장 완료**(홈 · 성과 · 오버레이 + 보유 · 입출금 · 매매 · 배당 · 쏠림 점검 · 계획 4 · 수기 입력 · 흐름, 규격 08~18). 2026-12-17 공용 키트 `tools/kit/` 하나로 통합 · hover E 반영 · 14장 재빌드(미커밋) | 성과 연동 중 아직 없는 것: P-02f 플롯 ↔ P-03f 행 링, P-03f 선택 행 → P-02f, 종목 기여 행 → 요인 '가격' 행, 요인 '가격' → 종목 기여 카드, ② 하락 폭 칸 상자(틀 A) · ③ 칸 덤벨(틀 B). **나머지 11화면 구현 진행 중**(2026-12-17~). 결정은 끝났다: 각 규격 §8 '결정됨'(08~18), 제안 3건 채택(trade-marks · dividend-trend · dividend-history). 정본 변경 요청(08 · 09 · 10 · 13 · 14 · 15 · 16 §9, 11 · 12 · 17 · 18 §8)은 02 · 03 · 06 · 01에 반영 완료. 구현 기준: 화면 규격 08~18 + 정본. **배당 D-03 · D-06과 O2a 매매 띠는 기존 시안과 다르다** — 시각 기준은 제안 시안(`proposals/dividend-trend` `?opt=a` · `dividend-history` `?opt=b` · `trade-marks` `?c=C&t=2`)이고, `assets/dividend.html` · `overlays.html` 갱신은 구현 뒤. 남은 미결: 목표 대비 카테고리 9개 이상(01 §4.2 #33), 배당 API(01 §4.1 A14). 시안 빌드 · QA는 tools/README |
| ⑦ 문구 | 남음 | 03 §5, glossary, 기호 교체(01 §3.9). O1 찾기 규격 · 문구 |
| ⑧ 운영 이관 | 남음 | 01 §3.10 체크표 전 행 |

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
| 입체감 남은 곳 | `--shadow-card` 사용처(`lineage.css` 카드 4종 · `standalone.css` 카드 · `cl.css` `.cl-pseg` 선택 칸), `index.html` `theme-color` 다크 #0A1214 → #060B0D 여부 | proposals/depth §11-5 |
| 실제 Tab 순서 · 스크린리더 | 홈 · 성과 · 오버레이 낭독은 합성 이벤트로만 확인. NVDA · VoiceOver 미실행 | 01 §4.2 #24 · #32 |
| 이탈 가드 범위 | 뒤로 가기 · 찾기 결과 `navigate()`는 막지 못한다 | 01 §3.6 저장 슬롯 · 이탈 확인 |
| Safari · Firefox | ✖ · `color-mix(in oklab)` · `stop-opacity:var()` 렌더, 면 채움 · 다크 #060B0D 실제 모니터 지각 | 01 §4.2 #17, line-fill §9, depth §10-9 |
| 유채색 3% 재측정 | 면 채움 · 입체감 적용 뒤 홈 · 성과 재측정 안 함(`tools/chroma-area.mjs`). 측정법이 회색 글자 AA(`--disable-lcd-text`)로 바뀌었다(03 §1-8) — 화면 구현마다 다시 잰다. 배당 D-03 다크 여유 0.04%p | 01 §4.2 #18, line-fill §9 |
| 시안 O3 문구 · `--hair-strong` 캡처 | 시안 원본이 정본 문구와 다르고, 캡처는 옛 토큰 값이다 | 04 §7 #13 · #14 |
| 흐름 그래프 QA | `page.mjs --qa` `/data/lineage` fail=17(HEAD와 같음): 5단계 열 · `탭 경로`가 카드 밖으로 넘친다 | 이번 작업 전부터 |
| `title` 남은 곳 | 잘린 이름(K42) · 14일 칸(K46) · 유동성 설명(K47)은 아직 네이티브 `title`. 흐름 노드 이름은 말줄임될 때 `aria-label` · L-05에만 전체 이름 | proposals/hover/click-vs-delay §1.4 · §10 |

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
npm run test:redirects                          # 커밋 전 통과 → redirects ok · 17 cases · 13 routes
npm run dev:sample                              # 샘플 화면(라이트 · 다크 · 1280 · 1440 · 1920)
node docs/redesign/tools/color-audit.mjs        # 토큰 대비 · 색각(03 §1-12)
node docs/redesign/tools/page.mjs "<URL>" --qa  # 배치 QA(겹침 · 넘침), 사용법 tools/README.md
node docs/redesign/tools/textcheck.mjs <dom 파일>  # 화면 문자열 글자 규칙
```

- hover 변경 뒤에는 실제 마우스 이벤트(CDP `Input.dispatchMouseEvent`)로 '지나가기 상자 0 · 읽기 성공'을 잰다. 궤적 · 판정 방법은 `proposals/hover/measure-home.mjs`(시안용)와 proposals/hover §10 실측 절을 따른다. 스크립트 `focus()`만으로 키보드를 판정하지 않는다(03 §6-1).
- 다크 QA: `page.mjs`에는 테마 옵션이 없다. 새 문서 전에 `localStorage["hja.display"] = {"theme":"dark"}`를 넣는 사본(`Page.addScriptToEvaluateOnNewDocument`)으로 찍는다.
- 리눅스 headless: `BROWSER`에 `--no-sandbox`를 붙인 래퍼 스크립트를 준다.
- 시안 다시 만들기: `node docs/redesign/tools/build-home.mjs`, `build-performance.mjs`, `build-overlays.mjs`(홈 다음). 결과 HTML은 손으로 고치지 않는다.

**작업 기록 `.omc/design/`**

- `.omc/design/`은 작업 기록이다(정본 아님). 텍스트(md · html · mjs · js)만 커밋하고 스크린샷(`*.png`, `shots/` · `visual/` · `_art/` · `w21/`)과 `.omc/state` · `sessions` · `tmp`는 커밋하지 않는다(`.gitignore`). 캡처가 필요하면 `docs/redesign/tools/`(`page.mjs --shot`, 시안 빌드)로 다시 만든다.

**다른 컴퓨터(mac)에서 이어갈 때**

- Node: `.nvmrc`의 24를 쓴다(`nvm use`). 도구는 표준 라이브러리만 쓴다.
- 브라우저: `page.mjs` · `qa.sh`는 기본값이 Windows Edge 경로다. mac에서는 `BROWSER` 환경 변수를 준다. 예 `BROWSER="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" node docs/redesign/tools/page.mjs …`. 글꼴 · 렌더 차이로 `?qa` 수치가 1~2px 다를 수 있다.
- 줄바꿈: 저장소 안은 전부 LF다(`.gitattributes` `* text=auto`). 윈도는 `core.autocrlf=true`라 작업 폴더만 CRLF다.
- ✖ · `color-mix(in oklab)` · `stop-opacity:var()` 렌더와 Safari 확인(01 §4.2 #17)은 mac에서 하기 좋다.

**첫 할 일 후보**: ⑥ 11화면 구현 이어서(규격 08~18 §7 구현 대응표 + 정본) → 구현 뒤 배당 · 드로어 시안 갱신(`tools/dividend/` · `tools/overlays/`, 결정된 D-03 · D-06 · 매매 띠) → 화면마다 유채색 회색 AA 재측정 → ⑦ 문구.
