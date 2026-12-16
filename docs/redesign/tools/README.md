# tools · 시각 검증 도구와 홈 시안 원본

| 항목 | 내용 |
|---|---|
| 이 폴더로 할 수 있는 것 | 홈 시안(`../assets/home.html`)을 다시 빌드한다. 시안과 **구현 화면(dev·preview URL)** 모두에 배치 QA·캡처·글자 규칙 검사·유채색 면적을 돌린다. 토큰 대비 감사를 돌린다 |
| 전제 | Node.js 24(레포 `.nvmrc`). 의존성 없음(표준 라이브러리만). QA·캡처는 headless Edge 또는 Chrome. 모든 명령은 **어느 폴더에서 실행해도** 레포 기준 경로를 스스로 찾는다 |
| 관련 문서 | 04 §5(시안 빌드·QA 판정 기준), 03 §1-8(유채색 3%)·§1-11(대비)·§1-12(운영 토큰 적용·검증), 01 §3(단계별 검증) |

## 파일

| 파일 | 하는 일 | 읽는 것 | 쓰는 것 |
|---|---|---|---|
| `build-home.mjs` | 홈 시안 빌드. 픽스처 값 인라인 + hover 조각 결합 + 자기 검사 4종 | `public-sample/fixtures/`, `home/home.tpl.html`, `home/hover.v2.html` | `../assets/home.html` |
| `home/home.tpl.html` | 시안 원본(셸·카드 마크업, CSS 토큰, 그리기, 상태 변형, `?qa`) | — | — |
| `home/hover.v2.html` | 시안 hover 조각(툴팁 4틀, 연동, 키보드) | — | — |
| `build-performance.mjs` | 성과 시안 빌드. 셸(토큰·패널·헤더·footer·툴팁 CSS)은 `home/` 원본의 표식 구간을 잘라 넣고 성과 본문·픽스처 값을 합친다. 자기 검사 6종 | `public-sample/fixtures/`, `home/home.tpl.html`, `home/hover.v2.html`, `performance/perf.tpl.html` | `../assets/performance.html` |
| `performance/perf.tpl.html` | 성과 시안 원본(본문 마크업·CSS·그리기·hover·`?state=`·`?qa`). 규격은 `../05-performance.md` | — | — |
| `build-overlays.mjs` | 오버레이 시안 빌드. 홈 시안(`../assets/home.html`) 위에 오버레이 조각과 픽스처 값을 얹는다. 홈 빌드 다음에 돌린다 | `../assets/home.html`, `overlays/overlays.frag.html`, `public-sample/fixtures/` | `../assets/overlays.html` |
| `overlays/overlays.frag.html` | 오버레이 시안 원본(CSS · 팝오버 마크업 · 스크립트, `?ovqa`). 규격은 `../06-overlays.md` | — | — |
| `wireframe/wireframe.html` | 13화면 + 오버레이 3장(D 드로어 · M 찾기 · P 표시 설정) 회색 와이어. 셸 02 §2, 칸 · 높이 02 §4 · 04 · 05 · 06. `#<화면>` 또는 `?s=<화면>`, `?qa` = 칸 · 높이 자체 검사(`RESULT fail=n`), `?shot` = 개발 버튼 숨김. 캡처: `page.mjs "…/wireframe.html?s=<화면>&shot" --full --shot ../assets/wireframe/wf-<화면>.png` | — | `../assets/wireframe/wf-*.png`(page.mjs로) |
| `qa.sh` | 시안 `?qa` 결과 출력, 또는 뷰포트 크기 캡처 | `../assets/home.html` | 표준 출력 / PNG |
| `page.mjs` | 아무 URL·HTML 파일을 headless 브라우저(CDP)로 열어 QA 프로브·렌더 DOM 덤프·캡처·영역 좌표를 뽑는다 | URL 또는 파일 경로 | 표준 출력 / HTML / PNG |
| `qa-probe.js` | `page.mjs --qa`가 페이지에 넣는 배치 검사(가로 넘침, 카드 세로 넘침, 카드 밖 글자, nowrap 글자 넘침) | — | — |
| `textcheck.mjs` | 화면 문자열 글자 규칙 검사(03 §5) | `../assets/home.html` 또는 인자 경로 | 표준 출력 |
| `chroma-area.mjs` | 유채색 면적 비율(HSV 채도 > 0.45 · 명도 > 0.3, 2px 샘플) | PNG | 표준 출력(JSON) |
| `color-audit.mjs` | 토큰 대비비(WCAG)·색각이상 구분·라이트/다크 동등성·미사용/미정의 토큰 | `src/styles/tokens.css`(또는 `--tokens`), `src/` | 표준 출력(Markdown) |

- 시안을 고칠 때는 `home/`의 원본을 고치고 `build-home.mjs`로 다시 만든다. `../assets/home.html`을 손으로 고치지 않는다. 성과 시안은 `performance/perf.tpl.html`을 고치고 `build-performance.mjs`로 만든다. 홈 셸을 고치면 성과도 다시 빌드한다.
- 성과 시안 QA는 `qa.sh`(홈 전용) 대신 `page.mjs "docs/redesign/assets/performance.html?qa&<쿼리>" --dom out.html` 후 `<pre class="qa-out">`의 `RESULT fail=n`을 읽는다(05 §5.4).

## 사용법

### 1. 시안 빌드

```sh
node docs/redesign/tools/build-home.mjs
# home.html ok { checks: 6, outScopes: 2, other: -94638, weekly: 61, mine: 31 }
```

자기 검사(하나라도 어긋나면 빌드 실패): ① 증감 = 입금 + 시장(1원 이내) ② 가격 + 환 + 배당 + 기타 = 시장 ③ 템플릿 자리표시 2개 존재 ④ 주석 누출(본문에 `-->` 잔여) 없음.

### 2. 배치 QA

```sh
sh docs/redesign/tools/qa.sh 1440 900 ""            # 1440 펼침
sh docs/redesign/tools/qa.sh 1280 900 "theme=dark"  # 1280 자동 레일 + 다크
sh docs/redesign/tools/qa.sh 1440 900 "state=tm-clamp"
```

- 인자 = 뷰포트 폭·높이(창 크기 보정 +24 × +92는 스크립트가 더한다)와 URL 쿼리(04 §5.3).
- 출력 끝 줄 `RESULT fail=0`이 통과다. 판정 항목은 04 §5.4.
- 브라우저 경로는 환경 변수 `BROWSER`로 바꾼다. 기본값은 Windows Edge(`/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe`)다. 예: `BROWSER="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" sh …`.
- Windows는 Git Bash에서 실행한다(`cygpath`로 파일 URL을 만든다).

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

- 브라우저는 `BROWSER` 환경 변수(기본 Windows Edge). 임시 프로필로 띄우고 끝나면 지운다.
- 프로브는 시안 `?qa`의 **화면 공통 항목만** 본다. 트리맵 라벨 모드·스파크 눈금·112 열 같은 부품 내부 검사는 시안 `?qa`에만 있다. 부품을 구현하면 그 검사를 `qa-probe.js`에 옮긴다.
- 확인 기록(2026-12-16, 현행 `src` 홈, `vite --mode sample`): `RESULT fail=2`(InfoTip `?` 글자 넘침 2), textcheck 위반 7(`투자손익`·`등락 TOP 5`·`내 운용`·`~니다` 등 ⑦ 문구 정리 대상), chroma 전체 1.00%. 도구가 구현 화면에서 동작함을 확인한 값이며, 구현 판정은 ⑤ 이후에 한다.

## 원천

`.omc/design/visual/`(build-home·qa·textcheck·home.tpl·hover.v2), `.omc/design/`(color-audit·chroma-area)에서 2026-12-16 옮겼다. 바꾼 점: 경로를 이 폴더 기준으로 고침, `qa.sh` 창 크기 보정 자동화·`BROWSER` 변수, `color-audit.mjs --tokens`, `chroma-area.mjs` `excluded` 출력. 2차(같은 날): `page.mjs`·`qa-probe.js` 추가, `textcheck.mjs` 종결 어미 규칙을 `~니다` 전체로 넓힘.
