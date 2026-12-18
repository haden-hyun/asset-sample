# 대시보드 재설계 규칙 (docs/redesign)

개인 자산 대시보드의 좌측 패널형 재설계 정본이다. 이 폴더만 읽고 같은 규칙으로 화면을 설계·구현한다. 샘플 레포(asset-sample)에서 확정했고, 운영 대시보드에 같은 규칙과 같은 순서로 적용한다.

- 범위: Web 데스크톱. 모바일은 별도로 설계한다.
- 확정일: 2026-12-15 ~ 2026-12-16. 홈 시안 v2.2 기준.
- 지금 상태·남은 일·시작 절차: **[07-progress.md](07-progress.md)를 먼저 읽는다.**
- **운영 대시보드에 옮기는 사람은 [handoff.md](handoff.md)부터 읽는다**(옮길 파일 · 순서 · 서버 · API · 검증).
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
| — | [handoff.md](handoff.md) | 운영 이관 안내: 옮길 것 · 두는 것, 커밋 단위 · 패치 방법, 서버 경로 · API · 저장 키, 검증 순서, 최근 변경 | **운영 레포에 적용할 때 맨 먼저** |
| 07 | [07-progress.md](07-progress.md) | 진행 상황, 커밋 표, 코드 이관 ①~⑧ 상태와 단계별 남긴 것, 결정 기록 위치, 미결 요약, 다음 세션 시작 절차 | **새 세션을 시작할 때 맨 먼저** |
| 08 | [08-portfolio.md](08-portfolio.md) | 보유 `/portfolio` 시안 규격(요약 · 계좌 × 상품 · 보유 표 · 묶음 · O2a 드로어), 결정됨 §8 · 정본 변경 요청(반영 완료) §9 | 보유를 구현할 때 |
| 09 | [09-flows.md](09-flows.md) | **거래내역으로 흡수됨**(IA v2, 2026-12-17) — 옛 입출금 `/flows` 시안 규격의 기록. 지금 입출금 · 누락 · 재산정은 거래내역 `/trades`의 행(10), `/flows`는 리다이렉트(02 §3.3 #14). 시안 `flows.html`은 지웠다 | 옛 입출금 결정의 근거가 필요할 때만 |
| 10 | [10-trades.md](10-trades.md) | 거래내역 `/trades` 규격(IA v2: 매매 + 입출금 한 표 — KPI 순입금 · 매수 · 매도 · 실현손익, 종류 필, 달 머리 줄, 누락 · 재산정 행, 구분 열 M, 종목 드로어), 결정됨 §8 · 정본 변경 요청(반영 완료) §9 | 거래내역을 구현할 때 |
| 11 | [11-dividend.md](11-dividend.md) | 배당 `/dividend` 시안 규격(KPI · 추이 · 종목 · 지급 내역), 결정됨 · 정본 변경 요청(반영 완료) §8 | 배당을 구현할 때 |
| 12 | [12-concentration.md](12-concentration.md) | 쏠림 `/concentration`(2026-12-18 전 이름 쏠림 점검) 시안 규격(규칙 표 A-02 · 지수 칸 · 상위 10종목 · 비중 분포), 결정됨 · 정본 변경 요청(반영 완료) §8 | 쏠림 화면을 구현할 때 |
| 13 | [13-allocation.md](13-allocation.md) | 목표 `/allocation`(보기) ↔ `/allocation/settings`(편집) 규격 — 메뉴 하나 · 경로 둘 · 헤더 전환 버튼(§1.3), 편집 상태 §10(옛 14), 계획 4화면 공통 §5(시안 파일 · 빌드), 결정됨 §8 · 정본 변경 요청(반영 완료) §9 | 목표 · 계획 화면을 구현할 때 |
| 14 | [14-allocation-settings.md](14-allocation-settings.md) | **안내만**: 목표 설정 규격은 13 §10(편집 상태)으로 합쳐졌다(IA v2). 옛 절 → 새 절 대응표 | 옛 `14 §n` 참조를 찾을 때 |
| 15 | [15-allocation-contrib.md](15-allocation-contrib.md) | 납입 `/allocation/contrib` 시안 규격(A-04 누적 납입 · 계산 결과), 결정됨 §8 · 정본 변경 요청(반영 완료) §9 | 납입을 구현할 때 |
| 16 | [16-allocation-rebal.md](16-allocation-rebal.md) | 리밸런싱 `/allocation/rebal` 시안 규격, 결정됨 §8 · 정본 변경 요청(반영 완료) §9 | 리밸런싱을 구현할 때 |
| 17 | [17-data.md](17-data.md) | 포트폴리오 › 수기 입력 `/manual`(IA v2, 옛 데이터 › `/data`) 시안 규격(계좌 탭 · 입력 폼 · 최근 입력), 결정됨 · 정본 변경 요청(반영 완료) §8 | 수기 입력을 구현할 때 |
| 18 | [18-data-lineage.md](18-data-lineage.md) | 관리 › 데이터 흐름 `/data/lineage`(IA v2 이름, 옛 데이터 › 흐름) 시안 규격(단계 · 노드 그래프 · 실행 표), 결정됨 · 정본 변경 요청(반영 완료) §8 | 데이터 흐름을 구현할 때 |
| notes | [notes/](notes/) | 작업 기록 요약: [research](notes/research.md)(참고 사이트 · 컬러 벤치마크), [verification](notes/verification.md)(검증 · 콜드 스타트 시험 결과), [viz-decisions](notes/viz-decisions.md)(그래프 · hover 대안 기각 근거) | 결정의 배경이 필요할 때. 정본이 아니다 |
| proposals | [proposals/](proposals/) | 사용자 결정을 받기 위한 제안(근거 · 비교 시안 · 측정 도구 · 결정 기록). 결정됨: [hover](proposals/hover/README.md)(D안 → [E 혼합](proposals/hover/click-vs-delay.md)) · [line-fill](proposals/line-fill/README.md)(면 채움) · [depth](proposals/depth/README.md)(입체감 R + DK5) · [dividend-trend](proposals/dividend-trend/README.md)(배당 추이 D-03, 안 A 채택) · [dividend-history](proposals/dividend-history/README.md)(지급 내역 D-06, B + C 채택) · [trade-marks](proposals/trade-marks/README.md)(드로어 매매 띠 C + 표 2 채택 → 2026-12-18 차트는 세로 점선 + 종가 점으로 대체(06 §5.1), 구분 열 [side-column](proposals/trade-marks/side-column.md) M) · [ia-v2](proposals/ia-v2/README.md)(메뉴 재구성 안 B: 거래내역 · 목표 · `/manual` · 관리 › 데이터 흐름 · 색상), 모두 2026-12-17. 2026-12-18: [concentration-place](proposals/concentration-place/README.md)(쏠림 보강 안 C · 리밸런싱 '실행 뒤 쏠림' 줄 · [terms](proposals/concentration-place/terms.md) 문구 정리와 화면 이름 `쏠림`) · [dividend-v3](proposals/dividend-v3/README.md)(배당 추이 계좌별 누적 · 지급 내역 히트맵) · [warn-color](proposals/warn-color/README.md)(주의 ◆ 다크 색 W2 · 배지 외곽선) · [side-column-v2](proposals/side-column-v2/README.md)(매매 구분 칩 T8) · [dividend-v4](proposals/dividend-v4/README.md)(배당 추이 계좌 누적 배당 전용 색 · 음영, 지급 내역 메인 색 4단계 · 증감 칩 · 예상 열 제거) · [lineage-v3](proposals/lineage-v3/README.md)(데이터 흐름 B 묶음 접기 + 상태 우선) · [noun-form](proposals/noun-form/README.md)(유동성 3단 이름 · 기준 통일, 낭독 문구 구조, 주석 문구 정리). 결정된 규칙은 01~06에 옮겼고 정본이 아니다 | 결정의 근거 · 수치가 필요할 때, 새 제안을 만들 때 |

## 자산

| 파일 | 내용 |
|---|---|
| [assets/performance.html](assets/performance.html) | 성과 하이파이 시안(05). `?state=`, `?qa`, 하락 폭 A안 |
| assets/portfolio.html · trades.html | 보유 · 거래내역 시안(08 · 10). 거래내역은 구현(`Trades.jsx`)과 같은 모양 — 매매 + 입출금 한 표, `?kind=` · `?state=gaps`. O2a 종목 드로어 `?item=`(구분 열 M · 매매 세로 점선 + 종가 점 · 표 2 · 너비 조정). 옛 입출금 `flows.html`은 지웠다(IA v2) |
| assets/dividend.html · concentration.html · data.html · data-lineage.html | 배당 · 쏠림 · 수기 입력(`/manual`) · 데이터 흐름 시안(11 · 12 · 17 · 18) |
| assets/colors.html | 관리 › 색상 `/data/colors` 시안(02 §4.14 · G-21, IA v2 신규) — 구현 `Colors.jsx`와 같은 표 · 계산 · CSS, `?sign=global` · `?cvd=` |
| assets/allocation.html · allocation-settings.html · allocation-contrib.html · allocation-rebal.html | 계획 시안(13 · 15 · 16): 목표 보기(`allocation.html`) ↔ 편집(`allocation-settings.html`, 13 §10)은 헤더 버튼 `편집` / `보기`로 오간다 · 납입 · 리밸런싱 |
| [assets/overlays.html](assets/overlays.html) | 오버레이 시안(06): 종목 드로어 · 노드 상세 · 찾기 · 팝오버 O3~O8 · 확인 · 재로그인, `?ovqa` |
| assets/wireframe/ | 13화면(IA v1, 2026-12-16) + 오버레이 3장 회색 와이어 PNG 16장(1440 라이트, `wf-<화면>.png`). IA v2 12화면으로 다시 그리지 않았다 — 배치 기준은 규격 · 시안. 원본 `tools/wireframe/wireframe.html`(칸 · 높이 `?qa`) |
| [assets/home.html](assets/home.html) | 홈 하이파이 시안 v2.2(단일 파일, 브라우저로 연다). 표시 설정에서 테마·상승색, 패널 접힘, hover·키보드, `?state=` 상태 변형 |
| (시안 14장 공통) | 결과 HTML은 손으로 고치지 않는다(`tools/`에서 다시 빌드). 모두 `?theme=` · `?sign=global` · `?rail` · `?state=` · `?qa`, hover는 정본 E(03 §4 · 06 P-tip): 용어 `?` = 클릭 토글팁, 시계열 = hover 스크럽 + 클릭 고정(`고정` 칩), hover 미리보기에 링크 없음. A/B 비교가 있는 화면은 오른쪽 아래 `시안 비교 · 결정됨 · 기본값이 채택안` 패널(2026-12-17 결정, 각 규격 §8 — 다른 값은 비교 기록용). 셸 메뉴는 IA v2 4그룹 12항목 |
| assets/home-1440-first.png · home-1440-dark.png | 1440×900 첫 화면 라이트·다크 |
| [assets/tokens.diff](assets/tokens.diff) | 운영 `src/styles/tokens.css` 적용 diff 원문(03 §1-12) |
| assets/icons/ | 좌측 패널 화면 아이콘 12개(IA v2: 신규 `colors`, 목표 = `allocation-settings` 과녁. 은퇴 `flows` · `allocation`은 옛 시안 기록용으로 남김) + 셸 아이콘 4개(표시 설정·계정·패널 접기·펼치기) SVG |
| [tools/](tools/README.md) | 시안 빌드 `build-<screen>.mjs` 14개(홈 → 성과 → 오버레이 → 나머지 순, IA v2: 입출금 삭제 · 색상 신설), 화면 원본 `tools/<screen>/`, **공용 키트 `tools/kit/`**(조립 `kit.mjs` · `src/cl/tip.js` 사본 `tip.js` · 공용 `core` · 화면 묶음 `hold` · `s2` · `plan`, 토큰은 `src/styles/tokens.css`를 그대로 넣는다), 와이어 원본(wireframe/), 시안·구현 화면 공용 검사(page.mjs: --qa 겹침·넘침, --dom 문구 덤프, --shot, --rect, --theme 다크, --pre 사전 스크립트, --console 콘솔 오류, 임시 프로필 자동 정리), 문구 검사(textcheck.mjs), 대비·토큰 검사(color-audit.mjs), 유채색 면적(chroma-area.mjs). 사용법은 tools/README.md |

## 작업 방식 (확정)

- 코드는 별도 refactor 디렉터리 없이 `redesign` 브랜치(현재 작업 폴더, 별도 워크트리 없음)에서 `src`를 단계별로 고친다. 단계마다 커밋하고, 운영 레포에 같은 순서로 옮긴다(01 §3).
- 새 화면 시안은 04 홈 시안의 구조·검증 방법을 따른다. 만든 뒤 03 §6 시각 검증 절차와 03 §5 문구 체크리스트를 통과시킨다.
- 규칙을 바꾸면 해당 문서를 먼저 고치고 결정 기록 표에 한 줄 남긴 뒤 화면에 반영한다.

## 읽는 순서

1. 07(지금 상태 · 시작 절차) → 이 문서
2. 01 §1 · §2(원칙 · 확정 결정) → 지금 할 일에 맞는 정본: 코드면 01 §3 단계 → 02 · 03 · 04~06, 시안이면 01 §5.1 → 02 §4 그 화면 → 03 → 04 · 05(기준 예시) → `assets/wireframe/`
3. 배경이 필요하면 notes/

## 다음 작업

[07-progress.md](07-progress.md) §5 · §6 '첫 할 일 후보'가 정본이다(2026-12-17 기준: ⑧ 운영 이관 — 서버 라우트 `/manual` · `/data/colors`, 운영 API A1~A14, 실기 확인).
