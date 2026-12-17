# 대시보드 재설계 규칙 (docs/redesign)

개인 자산 대시보드의 좌측 패널형 재설계 정본이다. 이 폴더만 읽고 같은 규칙으로 화면을 설계·구현한다. 샘플 레포(asset-sample)에서 확정했고, 운영 대시보드에 같은 규칙과 같은 순서로 적용한다.

- 범위: Web 데스크톱. 모바일은 별도로 설계한다.
- 확정일: 2026-12-15 ~ 2026-12-16. 홈 시안 v2.2 기준.
- 지금 상태·남은 일·시작 절차: **[07-progress.md](07-progress.md)를 먼저 읽는다.**
- 근거·이력: `.omc/design/`(작업 폴더, 측정 스크립트·시안 이력·검수 보고서). 다시 볼 가치가 있는 것은 `notes/`에 요약했다. 이 폴더와 다르면 이 폴더가 정본이다.

## 문서

| 번호 | 문서 | 내용 | 먼저 읽을 때 |
|---|---|---|---|
| 01 | [01-direction.md](01-direction.md) | 재설계 목표·원칙, 확정 결정 요약, 코드 이관 단계(①토큰 → ②셸 → ③라우트 → ④공통 부품 → ⑤홈 → ⑥나머지 화면 → ⑦문구 → ⑧운영 이관), 운영 전 확인 사항·미결, 다른 세션 작업 절차 | 처음 합류할 때, 코드 작업을 시작할 때 |
| 02 | [02-ia-frame.md](02-ia-frame.md) | 기능 87개 정의, 4그룹 12화면 IA(IA v2 안 B: 개요 · 포트폴리오 · 계획 · 관리), 전역 프레임(패널·헤더·footer·그리드), 기간·묶음·URL·상태 규칙, 화면별 프레임, 수익률 지표(R1·R2·R3·D) | 화면을 새로 설계하거나 기능을 추가할 때 |
| 03 | [03-visual-text.md](03-visual-text.md) | 컬러 토큰, 글리프, 그래프 판정·규격, hover, 문구(글자 규칙), 시각 검증 절차 | 시안을 만들거나 화면 스타일·문구를 고칠 때 |
| 04 | [04-home.md](04-home.md) | 홈 화면 확정 규격(배치 실측, 카드별 데이터·표현·토큰·문구·hover·상태), 시안 파일, 구현 대응표 | 홈을 구현하거나 다른 화면 시안의 기준 예시로 쓸 때 |
| 05 | [05-performance.md](05-performance.md) | 성과 화면 확정 규격(KPI 3칸, 수익률 · 묶음별 · 요인 · 종목 기여 · 하락 폭), 시안, 구현 대응표 | 성과를 구현하거나 KPI · 시계열 카드 시안을 만들 때 |
| 06 | [06-overlays.md](06-overlays.md) | 팝업(오버레이) 분류 D · M · P · T, 층 · URL · 초점 규칙, 기능 정의(X-08 · X-09), 드로어 · 찾기 · 팝오버 · 모달 와이어, 시안 | 드로어 · 모달 · 팝오버를 만들거나 클릭 동작을 정할 때 |
| 07 | [07-progress.md](07-progress.md) | 진행 상황, 커밋 표, 코드 이관 ①~⑧ 상태와 단계별 남긴 것, 결정 기록 위치, 미결 요약, 다음 세션 시작 절차 | **새 세션을 시작할 때 맨 먼저** |
| 08 | [08-portfolio.md](08-portfolio.md) | 보유 `/portfolio` 시안 규격(요약 · 계좌 × 상품 · 보유 표 · 묶음 · O2a 드로어), 결정됨 §8 · 정본 변경 요청(반영 완료) §9 | 보유를 구현할 때 |
| 09 | [09-flows.md](09-flows.md) | (IA v2: 거래내역 `/trades`의 입금 · 출금 · 누락 · 재산정 행, 옛 `/flows`는 리다이렉트 — 02 §4.4) 입출금 시안 규격(월별 막대 · 기록 · 누락 · 재산정), 결정됨 §8 · 정본 변경 요청(반영 완료) §9 | 입출금을 구현할 때 |
| 10 | [10-trades.md](10-trades.md) | (IA v2: 거래내역 `/trades` — 02 §4.4) 매매 시안 규격(KPI · 내역 표 · 종목 드로어), 결정됨 §8 · 정본 변경 요청(반영 완료) §9 | 매매를 구현할 때 |
| 11 | [11-dividend.md](11-dividend.md) | 배당 `/dividend` 시안 규격(KPI · 추이 · 종목 · 지급 내역), 결정됨 · 정본 변경 요청(반영 완료) §8 | 배당을 구현할 때 |
| 12 | [12-concentration.md](12-concentration.md) | 쏠림 점검 `/concentration` 시안 규격(규칙 표 A-02), 결정됨 · 정본 변경 요청(반영 완료) §8 | 쏠림 점검을 구현할 때 |
| 13 | [13-allocation.md](13-allocation.md) | (IA v2: 목표 보기 — 02 §4.8) 목표 대비 `/allocation` 시안 규격 + 계획 4화면 공통(§5 시안 파일 · 빌드), 결정됨 §8 · 정본 변경 요청(반영 완료) §9 | 계획 화면을 구현할 때 |
| 14 | [14-allocation-settings.md](14-allocation-settings.md) | (IA v2: 목표 편집 — 02 §4.8) 목표 설정 `/allocation/settings` 시안 규격, 결정됨 §8 · 정본 변경 요청(반영 완료) §9 | 목표 설정을 구현할 때 |
| 15 | [15-allocation-contrib.md](15-allocation-contrib.md) | 납입 `/allocation/contrib` 시안 규격(A-04 누적 납입 · 계산 결과), 결정됨 §8 · 정본 변경 요청(반영 완료) §9 | 납입을 구현할 때 |
| 16 | [16-allocation-rebal.md](16-allocation-rebal.md) | 리밸런싱 `/allocation/rebal` 시안 규격, 결정됨 §8 · 정본 변경 요청(반영 완료) §9 | 리밸런싱을 구현할 때 |
| 17 | [17-data.md](17-data.md) | 수기 입력 `/manual`(IA v2, 옛 `/data`) 시안 규격(계좌 탭 · 입력 폼 · 최근 입력), 결정됨 · 정본 변경 요청(반영 완료) §8 | 수기 입력을 구현할 때 |
| 18 | [18-data-lineage.md](18-data-lineage.md) | 데이터 흐름 `/data/lineage`(IA v2 이름) 시안 규격(단계 · 노드 그래프 · 실행 표), 결정됨 · 정본 변경 요청(반영 완료) §8 | 흐름을 구현할 때 |
| notes | [notes/](notes/) | 작업 기록 요약: [research](notes/research.md)(참고 사이트 · 컬러 벤치마크), [verification](notes/verification.md)(검증 · 콜드 스타트 시험 결과), [viz-decisions](notes/viz-decisions.md)(그래프 · hover 대안 기각 근거) | 결정의 배경이 필요할 때. 정본이 아니다 |
| proposals | [proposals/](proposals/) | 사용자 결정을 받기 위한 제안(근거 · 비교 시안 · 측정 도구 · 결정 기록). 결정됨: [hover](proposals/hover/README.md)(D안 → [E 혼합](proposals/hover/click-vs-delay.md)) · [line-fill](proposals/line-fill/README.md)(면 채움) · [depth](proposals/depth/README.md)(입체감 R + DK5) · [dividend-trend](proposals/dividend-trend/README.md)(배당 추이 D-03, 안 A 채택) · [dividend-history](proposals/dividend-history/README.md)(지급 내역 D-06, B + C 채택) · [trade-marks](proposals/trade-marks/README.md)(드로어 매매 띠 C + 표 2 채택, 구분 열 [side-column](proposals/trade-marks/side-column.md) M) · [ia-v2](proposals/ia-v2/README.md)(메뉴 재구성 안 B: 거래내역 · 목표 · `/manual` · 관리 › 데이터 흐름 · 색상), 모두 2026-12-17. 결정된 규칙은 01~06에 옮겼고 정본이 아니다 | 결정의 근거 · 수치가 필요할 때, 새 제안을 만들 때 |

## 자산

| 파일 | 내용 |
|---|---|
| [assets/performance.html](assets/performance.html) | 성과 하이파이 시안(05). `?state=`, `?qa`, 하락 폭 A안 |
| assets/portfolio.html · flows.html · trades.html | 보유 · 입출금 · 매매 시안(08 · 09 · 10). O2a 종목 드로어 `?item=` |
| assets/dividend.html · concentration.html · data.html · data-lineage.html | 배당 · 쏠림 점검 · 수기 입력 · 흐름 시안(11 · 12 · 17 · 18) |
| assets/allocation.html · allocation-settings.html · allocation-contrib.html · allocation-rebal.html | 계획 4화면 시안(13 · 14 · 15 · 16) |
| [assets/overlays.html](assets/overlays.html) | 오버레이 시안(06): 종목 드로어 · 노드 상세 · 찾기 · 팝오버 O3~O8 · 확인 · 재로그인, `?ovqa` |
| assets/wireframe/ | 13화면 + 오버레이 3장 회색 와이어 PNG 16장(1440 라이트, `wf-<화면>.png`). 원본 `tools/wireframe/wireframe.html`(칸 · 높이 `?qa`) |
| [assets/home.html](assets/home.html) | 홈 하이파이 시안 v2.2(단일 파일, 브라우저로 연다). 표시 설정에서 테마·상승색, 패널 접힘, hover·키보드, `?state=` 상태 변형 |
| (시안 14장 공통) | 결과 HTML은 손으로 고치지 않는다(`tools/`에서 다시 빌드). 모두 `?theme=` · `?sign=global` · `?rail` · `?state=` · `?qa`, hover는 정본 E(03 §4 · 06 P-tip): 용어 `?` = 클릭 토글팁, 시계열 = hover 스크럽 + 클릭 고정(`고정` 칩), hover 미리보기에 링크 없음. A/B 비교가 있는 화면은 오른쪽 아래 `시안 비교 · 결정 대기` 패널(2026-12-17 결정됨 — 결정 내용은 각 규격 §8, 패널은 시안 갱신 때 정리) |
| assets/home-1440-first.png · home-1440-dark.png | 1440×900 첫 화면 라이트·다크 |
| [assets/tokens.diff](assets/tokens.diff) | 운영 `src/styles/tokens.css` 적용 diff 원문(03 §1-12) |
| assets/icons/ | 좌측 패널 화면 아이콘 12개(IA v2 신규 `colors`, 은퇴 `flows` · `allocation`은 옛 시안용으로 남김) + 셸 아이콘 4개(표시 설정·계정·패널 접기·펼치기) SVG |
| [tools/](tools/README.md) | 시안 빌드 `build-<screen>.mjs` 14개(홈 → 성과 → 오버레이 → 나머지 순), 화면 원본 `tools/<screen>/`, **공용 키트 `tools/kit/`**(조립 `kit.mjs` · `src/cl/tip.js` 사본 `tip.js` · 공용 `core` · 화면 묶음 `hold` · `s2` · `plan`, 토큰은 `src/styles/tokens.css`를 그대로 넣는다), 와이어 원본(wireframe/), 시안·구현 화면 공용 검사(page.mjs: --qa 겹침·넘침, --dom 문구 덤프, --shot, --rect), 문구 검사(textcheck.mjs), 대비·토큰 검사(color-audit.mjs), 유채색 면적(chroma-area.mjs). 사용법은 tools/README.md |

## 작업 방식 (확정)

- 코드는 별도 refactor 디렉터리 없이 `redesign` 브랜치(현재 작업 폴더, 별도 워크트리 없음)에서 `src`를 단계별로 고친다. 단계마다 커밋하고, 운영 레포에 같은 순서로 옮긴다(01 §3).
- 새 화면 시안은 04 홈 시안의 구조·검증 방법을 따른다. 만든 뒤 03 §6 시각 검증 절차와 03 §5 문구 체크리스트를 통과시킨다.
- 규칙을 바꾸면 해당 문서를 먼저 고치고 결정 기록 표에 한 줄 남긴 뒤 화면에 반영한다.

## 읽는 순서

1. 07(지금 상태 · 시작 절차) → 이 문서
2. 01 §1 · §2(원칙 · 확정 결정) → 지금 할 일에 맞는 정본: 코드면 01 §3 단계 → 02 · 03 · 04~06, 시안이면 01 §5.1 → 02 §4 그 화면 → 03 → 04 · 05(기준 예시) → `assets/wireframe/`
3. 배경이 필요하면 notes/

## 다음 작업

1. ① 후속: `--hair-strong` 상향(F2)을 `src/styles/tokens.css`와 시안 토큰 사본에 반영(01 §3.3)
2. `redesign` 브랜치에서 01 §3 ④ 공통 부품 → ⑤ 홈 → ⑥ 성과(시안 확정됨)
3. 성과 외 화면 시안(추천 순서: 보유 → 계획 4화면 → 나머지)
4. 운영 적용 전 확인 사항(01 §4) 해소
