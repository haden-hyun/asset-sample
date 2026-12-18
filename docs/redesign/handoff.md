# 운영 이관 handoff — `redesign` 브랜치 → 운영 대시보드 (2026-12-18)

운영 대시보드에 이 브랜치의 재설계를 **디자인 그대로** 옮기는 사람이 맨 먼저 읽는 문서다. 무엇을 옮기고 무엇을 두는지, 어떤 순서로 옮기는지, 서버 · API · 검증에서 확인할 것을 적는다. 규칙의 정본은 01~06과 화면 규격 08~18이다. 이 문서는 그 정본을 다시 쓰지 않고 위치만 가리킨다.

## 0. 한눈에

| 항목 | 값 |
|---|---|
| 원본 | 이 저장소(asset-sample) 브랜치 `redesign` |
| 앱 코드 최종 커밋 | `f3549eb`(2026-12-18, O2a 매매 세로 점선 · 선 굵기 3단계 · 드로어 너비 조정). 그 뒤 커밋은 문서 · 시안뿐이다 |
| 분기점 | `main` = `9a2ade3`(2026-11-26). `main`의 `src`는 그 시점 운영 화면의 사본이다(README) |
| 바뀐 앱 파일 | `src` 73개(추가 31 · 수정 38 · 삭제 4, 이 중 `src/lib/api.sample.js` 1개는 샘플 전용이라 옮길 것은 72개) + `index.html` · `package.json` · `scripts/check-redirects.mjs`(§2) |
| 새 의존성 | 없음(`package.json` `dependencies` 그대로, React 18 · React Router 6 · TanStack Query 5 · Vite 5) |
| 새 API 엔드포인트 | 없음. 쿼리 · 호출 위치만 바뀌었다(§4.1) |
| 서버 라우팅 | 새 경로 SPA fallback 필요(§3) |
| 디자인 기준 | 시안 `sian.html`(저장소 최상위, 시안 28장 한 파일) = 구현과 같은 모양. 화면별 시안 `docs/redesign/assets/*.html` |
| 상태 | 01 §3 ①~⑦ 완료. 남은 것은 ⑧ 운영 이관(01 §3.10 체크표) |

## 1. 읽는 순서

1. 이 문서 → [07-progress.md](07-progress.md) §1 · §3(단계별 남긴 것) · §5(미결)
2. [01-direction.md](01-direction.md) §3.1(작업 방식) · **§3.10(⑧ 운영 이관 체크표)** · **§4.1(API · 데이터 요건 A1~A14)** · §4.2(미결 · 위험)
3. 화면별로 확인할 때: [02](02-ia-frame.md)(IA · 경로 · 리다이렉트 · 높이) · [03](03-visual-text.md)(토큰 · 그래프 · hover · 문구) · [06](06-overlays.md)(드로어 · 모달 · 팝오버) · 규격 04 · 05 · 08~18
4. 눈으로 대조할 때: `sian.html`을 브라우저로 연다(외부 의존 없음). 다시 만들기 `npm run sian`

## 2. 옮길 것 · 두는 것

### 2.1 운영에 옮긴다

| 경로 | 내용 | 비고 |
|---|---|---|
| `src/**` (아래 2.2 제외) | 셸 · 라우트 · 공통 부품 · 12화면 · 오버레이 · 토큰 | 목록: `git diff --name-status 9a2ade3 f3549eb -- src` |
| `src/cl/Ledger.jsx` · `donut.css` · `hold.css` · `trend.css` | **삭제**한다 | 거래내역 · 보유 · 홈으로 흡수 |
| `src/styles/tokens.css` | 토큰 정본 | 옮기기 전에 01 §3.10 T1(운영 파일이 분기점 `9a2ade3`의 `tokens.css`와 같은지 — `docs/redesign/assets/tokens.diff`의 `-` 줄). 같으면 파일을 통째로 바꾼다 |
| `index.html` | 다크 `theme-color` `#0A1214` → `#060B0D` | 한 줄 |
| `package.json` | `scripts.test:redirects` 한 줄 | `scripts.sian`은 옮기지 않는다(시안 도구) |
| `scripts/check-redirects.mjs` | 옛 주소 28사례 리다이렉트 검사(`src/cl/routes.js`를 읽는다) | `npm run test:redirects` |
| `.gitattributes` | 저장소 줄바꿈 LF 고정 | 선택 |
| `.gitignore` | 바뀐 줄은 `.omc` 작업 기록 규칙뿐 | 옮기지 않아도 된다 |

### 2.2 옮기지 않는다 (샘플 · 시안 전용)

| 경로 | 이유 |
|---|---|
| `src/lib/api.sample.js` · `.env.sample` · `public-sample/**` · `scripts/sample/**` | 샘플 픽스처 어댑터 · 가상 데이터. 운영은 실제 `/api` |
| `vite.config.js`의 `sample` 모드 분기 | 이 브랜치에서 바뀌지 않았다. 운영 설정을 그대로 둔다 |
| `docs/redesign/tools/**` · `proposals/**` · `assets/*.html` · `sian.html` | 시안 · 측정 도구. 운영 코드에 넣지 않는다(문서로 같이 두는 것은 자유) |
| `.omc/**` | 작업 기록 |

- `src` 안의 `import.meta.env.VITE_SAMPLE` 분기(`api.js:24` · `Shell.jsx` 태그 2곳 · `AllocSettings.jsx` · `AllocPlan.jsx` · `Data.jsx`의 403 샘플 처리)는 운영 빌드에서 값이 없어 꺼진다. 그대로 옮겨도 되고 지워도 된다.
- **`src/lib/api.js:24`는 `VITE_SAMPLE`일 때 `./api.sample.js`를 동적 import한다.** 이 파일을 운영에 두지 않으면 이 줄을 지운다. 지우지 않으면 `npm run build`가 `Could not resolve "./api.sample.js"`로 실패한다(패치 · cherry-pick 둘 다 이 줄을 가져온다).
- 확인(01 §3.10 #10): 운영 산출물에 `가상 데이터` 0. `샘플`은 남는다 — `Data.jsx` · `AllocPlan.jsx` · `AllocSettings.jsx`의 저장 결과 문구(`샘플 사이트`, 이 상태는 `VITE_SAMPLE` 분기에서만 만들어져 운영에서는 나오지 않는다)와 `Concentration.jsx` · `divFmt.js`의 펀드 이름 꼬리 `(샘플)` 지우기 정규식이다. 운영에서 화면에 나오지 않으므로 그대로 둬도 되고, 지우려면 그 분기째 지운다.

## 3. 옮기는 방법

### 3.1 먼저 할 일

```bash
# 운영 레포의 src 가 분기점(9a2ade3) 이후 따로 바뀌었는지 본다 — 바뀐 곳이 3-way 충돌 후보다
# (이 저장소에서) 분기점 src 를 꺼내 운영 src 와 비교
git archive 9a2ade3 src | tar -x -C /tmp/redesign-base
diff -ru /tmp/redesign-base/src <운영 레포>/src
```

### 3.2 방법 A — 커밋 단위(01 §3.1 원칙, 권장)

01 §3.1은 운영에도 ①~⑦을 같은 순서 · 같은 커밋 단위로 옮기게 한다. 앱 파일을 건드린 커밋 40개를 오래된 순으로 뽑는다.

```bash
git log --reverse --format='%h %s' 9a2ade3..f3549eb -- src index.html package.json scripts/check-redirects.mjs
```

- 운영 레포에 이 저장소를 remote로 붙이고(`git remote add sample <경로>`, `git fetch sample redesign`) 위 순서대로 `git cherry-pick -x <커밋>`. 커밋 메시지의 단계 번호(①~⑦)가 01 §3.10 체크표의 '단계' 열이다.
- 섞인 커밋 2개는 앱 파일만 남긴다: `76e89a7`(`.omc` 작업 기록 + `.gitignore` · `.gitattributes`) → `.gitattributes`만, `6fb794b`(`npm run sian`) → 건너뛴다.
- 문서 · 시안만 바꾼 커밋은 위 명령에 나오지 않는다(옮길 필요 없음).
- 단계 하나를 옮길 때마다 `npm run build`와 해당 ⑧ 행 확인(01 §3.10)을 한다.

### 3.3 방법 B — 한 번에 패치

운영 `src`가 분기점과 같거나 커밋 이력이 필요 없을 때.

```bash
# 이 저장소에서
git diff --binary 9a2ade3 f3549eb -- src index.html scripts/check-redirects.mjs .gitattributes \
  ':(exclude)src/lib/api.sample.js' > redesign-app.patch
# 운영 레포에서
git switch -c redesign
git apply --3way redesign-app.patch
# package.json 은 손으로 scripts.test:redirects 한 줄만 더한다
```

## 4. 서버 · 배포

| 항목 | 할 일 | 확인 |
|---|---|---|
| SPA fallback | 아래 경로 새로고침 → `index.html`. 정적 파일(`/assets/*`)이 먼저 | 경로마다 새로고침 |
| 새 경로(12 + 별칭 1) | `/` · `/portfolio` · `/performance` · `/trades` · `/dividend` · `/concentration` · `/manual` · `/allocation` · `/allocation/settings` · `/allocation/contrib` · `/allocation/rebal` · `/data/lineage` · `/data/colors` | 운영에 없던 것: `/concentration` · `/manual` · `/allocation/*` · `/data/lineage` · `/data/colors` |
| 옛 주소 | `/timeseries` · `/ledger` · `/flows` · `/data` · `?tab=` 들은 **앱이** 최종 주소로 바꾼다(`src/cl/routes.js` `legacyRedirect`, 02 §3.3). 서버는 `index.html`만 주면 된다 | `npm run test:redirects` → `redirects ok · 28 cases · 12 routes + 1 alias` |
| 캐시 | 바뀐 것 없음(`index.html` 재검증, 해시 자산 장기 캐시) | — |
| 정적 폴더 | 운영 `public/`에 작업 도구 상태 폴더(`.omc/` 등)가 섞이지 않았는지 본다. 이 저장소에서는 `public-sample/fixtures/.omc/`가 빌드 산출물로 복사된 적이 있다(2026-12-18 지움) | `find dist -name '.omc'` 0 |

### 4.1 API

- **새 엔드포인트 없음.** 화면은 운영 API의 지금 응답만으로 그려진다. 응답에 없는 값은 정본이 정한 대체 표시(`집계 준비 중` · `—` · `가격 기준` 툴팁 등)로 나온다.
- 쿼리 · 호출 변화(분기점 대비): 종목 드로어 `/positions/{code}/price`는 `period`만 보낸다(`scope_code`를 더 보내지 않는다 — 드로어는 보유 합산 기준). 홈은 `/performance/summary?date_to=…` 단독 호출을 없애고 `date_from`+`date_to` · `preset=all`로 부른다. `/auth/me`는 앱 시작(`auth.jsx`)에 더해 O6 재로그인 모달(`session.jsx`)에서도 부른다.
- 세션: 세션 중 401 → O6 재로그인 모달 → 원래 URL(01 §4.1 A7). 409 · 403 처리 가정은 A8.
- 값의 정의를 운영 데이터로 확인할 것은 01 §4.1 **A1~A14**(기여 합계 정의 · INVESTED 집계 · `twr_total_pct` 범위 · CPI · 락일 기준 기타 · 재산정 제외 기준 · 배당 API 요청 등). 확인 전에도 화면은 동작하고, 확인 결과에 따라 '준비 중' 칸을 켠다.

### 4.2 브라우저 저장 키

| 키 | 저장소 | 새로 생김 | 용도 |
|---|---|---|---|
| `hja.display` | local | 아니오 | 표시 설정(테마 · 상승색) |
| `cl-find-recent` | local | 아니오 | 찾기 최근 항목(옛 URL은 `migrateUrl`로 바꿔 연다) |
| `cl-panel.v1` · `cl-groups.v1` · `cl-scope.v1` | local | 예 | 좌측 패널 접힘 · 그룹 펼침 · 묶음 |
| `cl-lineage-hb.v1` | local | 예 | 데이터 흐름 묶음 펼침 |
| `hja.drawerW.item` | local | 예(2026-12-18) | 종목 드로어 너비(400 ~ min(960, 창 − 360)) |
| `cl.login` | local | 예 | 다른 탭 로그인 신호 |
| `cl.returnTo` | session | 예 | 재로그인 뒤 돌아갈 URL |
| `cl-chart-hint-seen` | local | 삭제됨 | 옛 차트 안내. 남아 있어도 무시된다 |

읽기 실패 · 옛 값은 모두 기본값으로 시작한다(01 §3.10 #5).

## 5. 검증

| 순서 | 명령 · 방법 | 통과 기준 |
|---|---|---|
| 1 | `npm run build` | 오류 0 |
| 2 | `npm run test:redirects` | `28 cases` ok |
| 3 | 01 §3.10 체크표 #1~#29 · T1 · T2 | 행마다 '확인 방법' 실행 |
| 4 | 화면 대조: 운영 화면과 `sian.html`의 같은 화면을 1280 · 1440 · 1920, 라이트 · 다크로 | 배치 · 색 · 문구가 같다(데이터 값만 다름) |
| 5 | `node docs/redesign/tools/page.mjs "<운영 URL>" --qa --console`(겹침 · 넘침 · 콘솔 오류), `--theme dark` | `fail=0`, `console errors 0` |
| 6 | 대비 · 토큰: `node docs/redesign/tools/color-audit.mjs` | 03 §1-12 기대값과 같다 |
| 7 | 실기: NVDA · VoiceOver · Safari · Firefox · 실제 마우스 · 트랙패드(07 §5) | 미실행 항목 — 운영 이관 때 확인 |

`page.mjs`는 브라우저 경로를 `BROWSER`(리눅스 headless는 `BROWSER_ARGS="--no-sandbox"`)로 받는다. 사용법은 [tools/README.md](tools/README.md).

## 6. 최근 변경(2026-12-18) — 운영 담당이 특히 볼 것

| 변경 | 파일 | 정본 |
|---|---|---|
| 종목 드로어 매매 표시: 막대 띠 삭제 → 매매 날 세로 점선(플롯 바닥 → 그 날 종가) + 종가 점, 매수 청록 ● · 매도 호박 ○, 내 평단 회색 가로 파선 | `PriceDrawer.jsx` · `holdings.css` · `tokens.css`(`--trade-buy-mark` · `--trade-sell-mark` 추가. 12-17에 넣은 `--trade-lane-base` · `--trade-guide`는 브랜치 안에서 지웠으므로 분기점 대비로는 추가만 보인다) | 06 §5.1 · §10, 03 토큰 표 · 차트 규격 · 결정 기록 |
| 드로어 차트 선 굵기 3단계: 종가 2 > 평단 1.5(`6 4`) > 매매 1(.85) | `holdings.css` | 같음 |
| 종목 드로어 너비 조정(왼쪽 손잡이, 키보드 · 두 번 누름 = 480, ≤760 숨김) | `DrawerResize.jsx`(신규) · `overlay.css` · `PriceDrawer.jsx` | 06 §5.1 너비 조정 · D 드로어 폭 |
| 쏠림 화면 이름 · 보강, 배당 v4, 데이터 흐름 B, 구분 칩 T8, 주의 ◆ 다크 색 | `b86ba55` | 07 §2.2c · §2.2d, 각 규격 §8 |

## 7. 운영에서 다시 정할 것 · 알려진 한계

정본은 01 §4.2 · 07 §5. 운영 이관 때 바로 부딪히는 것만 적는다.

- 운영 데이터로 다시 잴 값: 자동 레일 기준 1410(#12), 트리맵 범위 P(A11), 목표 카테고리 9개 이상(01 §4.2 #33), 유채색 3% 상한(화면마다 회색 AA로).
- 운영 API 정의 확인 전 표시: 기여 합계 비중 % 금지(A1), 투자자산 '준비 중'(A2), 실질 수익률 · 물가선 없음(A4), 재산정 제외 선 · 하락 폭 `가격 기준` 표기(A12 · A13), 배당 예상 · 날짜 임시 변형(A14).
- 모바일: 760 이하는 임시(더보기 시트 · 전체 폭 드로어 · 헤더 둘째 줄 가로 스크롤). 별도 설계.
- 종목 드로어 차트 높이는 200 고정이라 넓히면 납작해진다(너비에 맞춘 높이는 미정).
