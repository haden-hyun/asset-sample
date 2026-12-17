# tools · 시안 빌드 · 공용 키트 · 시각 검증 도구

| 항목 | 내용 |
|---|---|
| 이 폴더로 할 수 있는 것 | 화면 시안 14장(`../assets/<screen>.html`, IA v2 12화면 + 목표 편집 + 오버레이)을 원본에서 다시 빌드한다. 시안과 **구현 화면(dev·preview URL)** 모두에 배치 QA·캡처·글자 규칙 검사·유채색 면적을 돌린다. 토큰 대비 감사를 돌린다 |
| 전제 | Node.js 24(레포 `.nvmrc`). 의존성 없음(표준 라이브러리만). QA·캡처는 headless Edge 또는 Chrome. 모든 명령은 **어느 폴더에서 실행해도** 레포 기준 경로를 스스로 찾는다 |
| 관련 문서 | 01 §5.1(새 화면 시안 절차), 04 §5(시안 빌드·QA 판정 기준), 03 §1-8(유채색 3%)·§1-11(대비)·§1-12(운영 토큰)·§4(hover E), 06 P-tip, 08~18 각 §6(시안 파일 · QA) |

## 파일

### 시안 빌드 — `build-<screen>.mjs` 14개 (IA v2 12화면 + 오버레이 + 목표 편집. 옛 입출금 `build-flows.mjs` · `flows/` · `assets/flows.html`은 거래내역으로 흡수돼 2026-12-17 지웠다)

| 빌드 | 원본(`tools/<screen>/`) | 키트 묶음 | 산출 | 규격 |
|---|---|---|---|---|
| `build-home.mjs` | `home/home.tpl.html`(셸 · 카드 · 그리기 · `?qa`) + `home/hover.v2.html`(툴팁 4틀 · 연동 · 스크럽 · 클릭 고정) | 셸 원본 자신(`kit.mjs` fillHome · check) | `home.html` | 04 |
| `build-performance.mjs` | `performance/perf.tpl.html` | 셸(`kit.mjs` shell) | `performance.html` | 05 |
| `build-overlays.mjs` | `overlays/overlays.frag.html`(`?ovqa`). **홈 시안 위에 얹는다 → 홈 다음에 돌린다** | 홈 시안 | `overlays.html` | 06 |
| `build-portfolio.mjs` · `build-trades.mjs` | `portfolio/` · `trades/` | `hold` | `portfolio.html` · `trades.html`(IA v2 거래내역 = 매매 + 입출금 한 표, 구현 `Trades.jsx`와 같은 모양) | 08 · 10 |
| `build-dividend.mjs` · `build-concentration.mjs` · `build-data.mjs` · `build-data-lineage.mjs` | `dividend/` · `concentration/` · `data/` · `data-lineage/` | `s2` | `dividend.html` · `concentration.html` · `data.html`(수기 입력 `/manual`) · `data-lineage.html`(데이터 흐름) | 11 · 12 · 17 · 18 |
| `build-colors.mjs` | `colors/`(구현 `src/cl/Colors.jsx` · `colors.css`를 옮김 — CSS가 `colors.css`와 다르면 빌드 실패, 토큰 원문을 `DATA.tokens`로 넣고 화면이 범위 사본을 만든다) | `s2` | `colors.html`(관리 › 색상 `/data/colors`, `?sign=global` · `?cvd=p\|d\|t\|g`) | 02 §4.14 · G-21 |
| `build-allocation.mjs` · `build-allocation-settings.mjs` · `build-allocation-contrib.mjs` · `build-allocation-rebal.mjs` | `allocation/` · `allocation-settings/` · `allocation-contrib/` · `allocation-rebal/` | `plan`(데이터 · 자기 검사 `kit/plan.mjs`) | `allocation*.html` 4장. `allocation.html`(목표 · 보기) ↔ `allocation-settings.html`(목표 · 편집)은 헤더 전환 버튼 `편집` / `보기`로 서로 옮겨 간다(`?scope=` 유지) | 13(§10 = 옛 14) · 15 · 16 |

- 시안을 고칠 때는 `tools/<screen>/` 원본이나 `kit/`를 고치고 다시 빌드한다. `../assets/*.html`을 손으로 고치지 않는다.
- **홈 셸(`home/home.tpl.html` 표식 구간) · `home/hover.v2.html` · `kit/`을 고치면 14장 모두 다시 빌드한다**(셸 · 툴팁 CSS · hover를 모두 거기서 잘라 쓴다).
- 빌드는 자기 검사가 하나라도 어긋나면 멈춘다: 화면별 데이터 검사(각 빌드 머리 주석 · 규격 §6) + 공통(자리표시 · 주석 누출 · DATA 한 줄 · 화면 CSS 색 하드코딩 · `kit/tip.js` = `src/cl/tip.js` · 용어 hover(`term`) 잔여 없음).

### 공용 키트 — `kit/`

| 파일 | 하는 일 |
|---|---|
| `kit.mjs` | 조립 한 곳: 픽스처(`fx` · `get` · `has`), 홈 원본 표식 구간 자르기(`shell()` = 셸 CSS · 툴팁 CSS · 패널 · 헤더 · footer · 셸 스크립트), 토큰(`src/styles/tokens.css`를 그대로 넣는다, 사본 없음), hover 사본 대조(`hvk()`), 시안 한 장 조립(`build()`), 산출 검사(`check()`), 패널 배지 원천(`outScopes`), O2a 드로어 데이터(`drawerData`). 직접 실행 = `tip.js` 대조, `--sync-tip` = 사본 다시 만들기 |
| `tip.js` | `src/cl/tip.js` 사본(import 한 줄 · `export`만 뺌). 셸 스크립트의 `/*__HVK__*/` 자리에 IIFE `HVK`({ HOVER, intent, place, placeIn, floatTip })로 들어간다. **다르면 빌드 실패** → `node docs/redesign/tools/kit/kit.mjs --sync-tip` 뒤 14장 다시 빌드 |
| `core.js` · `core.css` | 화면 시안 공용: 툴팁 4단(`tH` · `tV` · `tR` · `tM` · `tN` · `tBA`), `tipShow`(위치 = `HVK.place` 하나), 연동(`link` · `unlinkAll` · `unlink`), UI 툴팁(`uiTip`, ui 300/150 · 링크 없음), 용어 버튼(`termBtn` · `bindTerm` · `termEl` = 셸 `toggleTip`), 데이터 마크 호스트(`markHost`, mark 200ms · 키보드 G2), 시계열 스크럽(`scrubHost`, 80ms + 클릭 고정), 카드 상태(`cardErr` · `shellLoading`), A/B 비교 패널(`abToggle` · `abPanel`), `?qa` 공통(`qaCore` · `qaContrast`) |
| `hold.js` · `hold.css` | 보유 · 거래내역: KPI 칸 118(`kpiCell` · `GL` · `infoBtn`), 한 줄 막대 · 표 · 구분 칩(`sidec`, 매도 = 잉크 칩 side-column L), O2a 종목 드로어(면 D, 시세 스크럽 + 클릭 고정, 매매 띠 C + 표 2 구분 열 맨 왼쪽 — 구현 `PriceDrawer.jsx`와 같은 칸), `qaCommon` |
| `s2.js` · `s2.css` | 배당 · 쏠림 점검 · 수기 입력 · 데이터 흐름 · 색상: KPI 118 · 띠 40 · 한 줄 막대 48 · 표 · 모달, `infoBtn(이름, 뜻)`, `qaRun`(글리프 검사 포함) |
| `plan.mjs` · `plan.js` · `plan.css` | 계획 4화면: 데이터 적재 · 자기 검사 · `buildPlan`, 목표 보기 · 편집 공용(`goalCards` 카드 5장 · `drawFree` 목표 없음 줄 · `goalHead` 부제 + 전환 버튼), 묶음 칸 · 행 마크(`markRows`) · 목표 트랙 · 계산 결과 부품 · 지난 계획 · 이탈 확인 O7, `runQA` |

셸(홈 원본)에 있어 모든 시안이 같이 쓰는 것: 패널 · 레일 · 헤더 · footer · O3 · O4, 툴팁 한 벌(`#tip`), `HV`(시안 코드의 `reg(el, kind, h)` 등록을 `HVK.intent`로 옮기는 얇은 어댑터 — `?demo=` · `?measure=` 합성 이벤트는 판정 없이 바로 연다), `toggleTip`(용어 `?` 클릭 토글팁, 06 P-tip), `pinChip(how)`(시계열 `고정` 칩).

hover 규칙(03 §4 · 06 P-tip, hover E): 시간 · 위치 판정은 `src/cl/tip.js` 하나. 용어 `?`는 hover · 포커스로 열지 않고 클릭 · Enter · Space로 열고 다시 누름 · Esc · 바깥 누름 · Tab 이탈로 닫는다. 시계열(홈 H-06 · H-07 비교선, 성과 P-02f · P-04f, 드로어 시세, 납입 A-04)은 hover 스크럽 + 클릭 고정(`clickPin`, 읽기 줄 `고정` 칩, ←/→ · Esc · 바깥 누름 · 다시 클릭 해제). hover 미리보기(UI 툴팁 · 배지 카드 포함) 안에는 링크 · 버튼을 두지 않는다. 태그 설명 · 실패 사유 · 입력 오류는 상시 표시.

### 검사 도구

| 파일 | 하는 일 | 읽는 것 | 쓰는 것 |
|---|---|---|---|
| `wireframe/wireframe.html` | 13화면(IA v1, 2026-12-16 — IA v2 12화면으로 다시 그리지 않았다. 배치 기준은 각 규격 · 시안) + 오버레이 3장(D 드로어 · M 찾기 · P 표시 설정) 회색 와이어. 셸 02 §2, 칸 · 높이 02 §4 · 04 · 05 · 06. `#<화면>` 또는 `?s=<화면>`, `?qa` = 칸 · 높이 자체 검사(`RESULT fail=n`), `?shot` = 개발 버튼 숨김. 캡처: `page.mjs "…/wireframe.html?s=<화면>&shot" --full --shot ../assets/wireframe/wf-<화면>.png` | — | `../assets/wireframe/wf-*.png`(page.mjs로) |
| `qa.sh` | 홈 시안 `?qa` 결과 출력, 또는 뷰포트 크기 캡처 | `../assets/home.html` | 표준 출력 / PNG |
| `page.mjs` | 아무 URL·HTML 파일을 headless 브라우저(CDP)로 열어 QA 프로브·렌더 DOM 덤프·캡처·영역 좌표를 뽑는다 | URL 또는 파일 경로 | 표준 출력 / HTML / PNG |
| `qa-probe.js` | `page.mjs --qa`가 페이지에 넣는 배치 검사(가로 넘침, 카드 세로 넘침, 카드 밖 글자, nowrap 글자 넘침) | — | — |
| `textcheck.mjs` | 화면 문자열 글자 규칙 검사(03 §5) | `../assets/home.html` 또는 인자 경로 | 표준 출력 |
| `chroma-area.mjs` | 유채색 면적 비율(HSV 채도 > 0.45 · 명도 > 0.3, 2px 샘플) | PNG | 표준 출력(JSON) |
| `color-audit.mjs` | 토큰 대비비(WCAG)·색각이상 구분·라이트/다크 동등성·미사용/미정의 토큰 | `src/styles/tokens.css`(또는 `--tokens`), `src/` | 표준 출력(Markdown) |
| `../proposals/hover/measure-home.mjs` | 홈 시안에 실제 마우스 궤적(CDP)을 지나가게 해 툴팁 · 연동 · 흐림 · 스크럽이 몇 번 반응하는지 잰다(지나가기 = 0이 통과) | `../assets/home.html` | 표준 출력 |

## 사용법

### 1. 시안 빌드

```sh
# 순서: 홈 → 성과 → 오버레이(홈 시안 위에 얹는다) → 나머지
for s in home performance overlays portfolio trades dividend concentration data data-lineage \
         allocation allocation-settings allocation-contrib allocation-rebal colors; do
  node docs/redesign/tools/build-$s.mjs
done
# home.html ok { checks: 6, outScopes: 2, other: -94638, weekly: 61, mine: 31 } …

node docs/redesign/tools/kit/kit.mjs              # kit/tip.js = src/cl/tip.js 확인
node docs/redesign/tools/kit/kit.mjs --sync-tip   # src/cl/tip.js 가 바뀐 뒤: 사본 다시 만들기 → 14장 다시 빌드
```

홈 자기 검사: ① 증감 = 입금 + 시장(1원 이내) ② 가격 + 환 + 배당 + 기타 = 시장 ③ 템플릿 자리표시 ④ 주석 누출 없음. 다른 화면은 각 빌드 머리 주석과 규격 §6.

### 2. 배치 QA (시안 14장 공통)

```sh
# 시안 자체 ?qa(화면별 부품 검사 포함) + page.mjs 공통 프로브를 한 번에
node docs/redesign/tools/page.mjs "docs/redesign/assets/<screen>.html?qa&theme=dark" --size 1440x900 --wait 2500 \
  --qa --cards .card --dom out/<screen>.html
grep -o "RESULT fail=[0-9]*" out/<screen>.html   # 시안 ?qa 결과(<pre id="qa">). 프로브 결과는 표준 출력 끝 줄
```

- 두 값 모두 `RESULT fail=0`이 통과다. 폭 1280 · 1366×768 · 1440 · 1920, `?theme=light|dark`, `?sign=global`, `?rail`, 각 화면 `?state=`(규격 §4 · 각 템플릿 머리 주석)을 조합한다. 오버레이는 `?ovqa`(키보드 · 층 · URL 자기 검사, `OVQA fail=0`)도 돌린다.
- 다크: 시안은 `?theme=dark`, 구현 화면은 `page.mjs --theme dark`(새 문서 전에 `localStorage["hja.display"].theme`을 넣고 `prefers-color-scheme`도 같은 값으로 흉내 낸다 — 시안의 기본 `기기` 설정도 따라간다). 둘 다 줘도 된다.
- 홈 전용 `qa.sh`도 그대로 쓴다: `sh docs/redesign/tools/qa.sh 1440 900 ""`, `sh docs/redesign/tools/qa.sh 1280 900 "theme=dark"`, `sh docs/redesign/tools/qa.sh 1440 900 "state=tm-clamp"`(인자 = 뷰포트 폭·높이, 창 보정 +24 × +92는 스크립트가 더한다, 04 §5.3 · §5.4).
- 브라우저 경로는 환경 변수 `BROWSER`로 바꾼다. 기본값은 Windows Edge(`/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe`)다. 예: `BROWSER="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" node …`. 리눅스 headless는 `BROWSER_ARGS="--no-sandbox"`로 인자를 더한다(래퍼 스크립트 불필요, `page.mjs`만. `qa.sh`는 래퍼).
- Windows는 Git Bash에서 실행한다(`qa.sh`는 `cygpath`로 파일 URL을 만든다).

### 2-1. hover 실측 (hover를 고친 뒤)

```sh
BROWSER=<chrome> node docs/redesign/proposals/hover/measure-home.mjs            # 홈 시안: 지나가기 궤적 6개 → 합계 0 0 0 0 이 통과
BROWSER=<chrome> node docs/redesign/proposals/hover/measure-home.mjs http://localhost:5173/   # 구현 화면
```

- 판정은 실제 마우스 이벤트(CDP `Input.dispatchMouseEvent`)로만 한다. 스크립트 `focus()` · 합성 `MouseEvent`로 키보드 · hover를 판정하지 않는다(03 §6-1). 읽기 성공(머무름 뒤 상자, 스크럽, 클릭 고정 · 해제, 용어 `?` 클릭 · Enter · Space · Esc · 바깥 · Tab 이탈)도 같은 방식으로 확인한다.
- `?demo=<키>`(홈 · 04 §5.3)는 캡처용 합성 이벤트라 판정 없이 바로 연다.

### 3. 캡처

```sh
sh docs/redesign/tools/qa.sh 1440 900 "" out/home-1440-first.png
sh docs/redesign/tools/qa.sh 1440 900 "demo=zb&k=1" out/home-hover-zb-fx.png   # hover 합성 캡처
```

- 넷째 인자가 있으면 캡처한다(창 = 뷰포트). 출력 폴더는 미리 만든다.
- hover 데모 키는 04 §5.3 `?demo=` 목록이다.

### 4. 글자 검사

```sh
node docs/redesign/tools/textcheck.mjs              # 기본: ../assets/home.html
node docs/redesign/tools/textcheck.mjs path/to.html
```

- 검사: 질문형 `?` · `~세요/~해요/~나요/~니다` · 내부 식별자(`R1`, `H-07` 등) · 비정본 용어 · `=` 정의 표기. 끝 줄 `위반 0`이 통과다.
- 코드 주석·`<style>`·픽스처 데이터·`?qa` 출력 문구는 검사하지 않는다.

### 5. 유채색 면적

```sh
node docs/redesign/tools/chroma-area.mjs out/home-1440-first.png 949,302,1408,622
# {"total":6.40,"region":42.42,"share":74.95,"excluded":1.81}
```

- 둘째 인자 = 뺄 사각형(1440 기준 좌표, 다른 폭 캡처는 비율로 환산). 홈은 트리맵 카드 `949,302,1408,622`(1440 펼침)다.
- 판정은 `excluded`(트리맵 제외) ≤ 3%다(03 §1-8). 첫 화면과 전체 페이지, 라이트·다크·다크 + global을 잰다.

### 6. 토큰 대비 감사

```sh
node docs/redesign/tools/color-audit.mjs                          # 현재 src/styles/tokens.css
node docs/redesign/tools/color-audit.mjs --tokens <운영 tokens.css>  # 운영 파일을 직접 지정
node docs/redesign/tools/color-audit.mjs --proposal               # 현행 파일에 운영 diff의 바뀌는 값을 덮어써 계산
```

- 운영 diff(`../assets/tokens.diff`)를 적용한 파일을 현재값 모드로 돌리면 03 §1-11 대비표 값과 같아야 한다. 적용 전 파일은 `--proposal`로 같은 값을 미리 본다.
- 출력 절: 텍스트·전경색 대비, 색각이상 구분, 다크 동등성, 정의됐지만 참조가 없는 토큰, 참조됐지만 정의가 없는 토큰.

### 7. 구현 화면에 돌리기 (dev·preview URL)

```sh
npm run dev:sample                       # 다른 터미널. 기본 http://localhost:5173/
node docs/redesign/tools/page.mjs http://localhost:5173/ --size 1440x900 --wait 3000 \
  --qa --dom out/home.html --shot out/home.png --rect "<트리맵 카드 선택자>"
node docs/redesign/tools/textcheck.mjs out/home.html
node docs/redesign/tools/chroma-area.mjs out/home.png <rect 출력 값>
```

| 옵션 | 뜻 |
|---|---|
| `<url\|파일>` | `http://…` 또는 HTML 경로(쿼리 붙여도 된다). 시안도 `page.mjs docs/redesign/assets/home.html --qa --cards .card`로 같은 프로브를 돌릴 수 있다 |
| `--size WxH` | 뷰포트(기본 `1440x900`). 창 보정 없이 정확한 뷰포트다 |
| `--wait ms` | 로드 뒤 대기(기본 1500). API·차트가 그려질 시간 |
| `--qa` · `--cards "<선택자>"` | QA 프로브 실행. 카드 선택자 기본 `.card, .cl-panel`(새 셸 카드 클래스가 정해지면 넘긴다). 끝 줄 `RESULT fail=0`이 통과 |
| `--dom <파일>` | 렌더된 DOM(`outerHTML`)을 저장한다. `textcheck.mjs <파일>`에 넣는다(aria-label·title 등 속성 글자도 검사된다) |
| `--shot <파일>` · `--full` | 뷰포트 캡처, `--full`이면 문서 전체 높이 |
| `--rect "<선택자>"` | 요소의 문서 좌표 `x0,y0,x1,y1`를 출력한다. 1440 캡처면 그대로 `chroma-area.mjs`의 제외 사각형으로 쓴다(다른 폭은 1440 기준으로 환산) |
| `--theme light\|dark` | 새 문서 전에 앱 표시 설정(`localStorage["hja.display"]`)의 `theme`을 넣고 `prefers-color-scheme`을 같은 값으로 흉내 낸다. 구현 화면 다크 QA는 이것 하나로 된다(옛 사본 · 래퍼 불필요) |
| `--pre <js 파일\|식>` | 새 문서마다 페이지 스크립트보다 먼저 실행할 JS(`Page.addScriptToEvaluateOnNewDocument`). 파일 경로면 내용, 아니면 식 그대로. 저장값 · 플래그 심기, 시간 고정 등 |
| `--console` | 콘솔 `error` · 잡히지 않은 예외 · 브라우저 로그 오류를 끝에 `console errors n`과 한 줄씩 낸다(경고는 세지 않는다). 콘솔 오류 0 확인용 |

- 브라우저는 `BROWSER` 환경 변수(기본 Windows Edge), 추가 인자는 `BROWSER_ARGS`. 임시 프로필(`<tmp>/cdp-*`)로 띄우고 **정상 · 오류 · Ctrl+C(SIGINT · SIGTERM) 종료 모두** 브라우저 프로세스 묶음을 끝낸 뒤 지운다. 브라우저 자체 임시 파일도 그 안(TMPDIR)에 둔다. CDP 응답이 30초 안에 없으면 실패로 끝낸다(멈춘 채 브라우저를 남기지 않는다). 예전 실행이 남긴 폴더는 `rm -rf /tmp/cdp-*`(리눅스 · mac)로 지운다.
- 프로브는 시안 `?qa`의 **화면 공통 항목만** 본다. 트리맵 라벨 모드·스파크 눈금·112 열 같은 부품 내부 검사는 시안 `?qa`에만 있다. 부품을 구현하면 그 검사를 `qa-probe.js`에 옮긴다.
- 확인 기록(2026-12-16, 현행 `src` 홈, `vite --mode sample`): `RESULT fail=2`(InfoTip `?` 글자 넘침 2), textcheck 위반 7(`투자손익`·`등락 TOP 5`·`내 운용`·`~니다` 등 ⑦ 문구 정리 대상), chroma 전체 1.00%. 도구가 구현 화면에서 동작함을 확인한 값이며, 구현 판정은 ⑤ 이후에 한다.

## 원천

`.omc/design/visual/`(build-home·qa·textcheck·home.tpl·hover.v2), `.omc/design/`(color-audit·chroma-area)에서 2026-12-16 옮겼다. 바꾼 점: 경로를 이 폴더 기준으로 고침, `qa.sh` 창 크기 보정 자동화·`BROWSER` 변수, `color-audit.mjs --tokens`, `chroma-area.mjs` `excluded` 출력. 2차(같은 날): `page.mjs`·`qa-probe.js` 추가, `textcheck.mjs` 종결 어미 규칙을 `~니다` 전체로 넓힘.

2026-12-17(IA v2 마무리): `page.mjs`에 `--theme` · `--pre` · `--console`, 임시 프로필 정리(오류 · 신호 종료 포함 · 프로세스 그룹) · 응답 시간 제한. 시안 셸 메뉴를 IA v2 4그룹 12항목으로, 거래내역 시안을 구현대로, 목표 보기 ↔ 편집, 드로어 구분 열 M · 매매 띠, 색상 시안 신설, 입출금 시안 삭제.

2026-12-17: 화면 시안 공용 조각 세 벌(`screen-kit/` · `kit-s2/` · `allocation/plan-build.mjs` · `plan.common.html` · 토큰 사본 2개)을 `kit/` 하나로 합쳤다. 홈 셸의 손 사본 hover 엔진을 `src/cl/tip.js` 사본(`kit/tip.js`) 위 어댑터로 바꾸고, hover E(용어 `?` 클릭 토글팁 · 시계열 클릭 고정 · 미리보기 링크 없음 · H-02 요약줄 카드 없음 · 태그 설명 상시)를 14장에 반영했다.
