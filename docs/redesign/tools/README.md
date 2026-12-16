# tools · 시각 검증 도구와 홈 시안 원본

| 항목 | 내용 |
|---|---|
| 이 폴더로 할 수 있는 것 | 홈 시안(`../assets/home.html`)을 다시 빌드한다. 배치 QA(`?qa`)·캡처·글자 규칙 검사·유채색 면적·토큰 대비 감사를 돌린다 |
| 전제 | Node.js 24(레포 `.nvmrc`). 의존성 없음(표준 라이브러리만). QA·캡처는 headless Edge 또는 Chrome. 모든 명령은 **어느 폴더에서 실행해도** 레포 기준 경로를 스스로 찾는다 |
| 관련 문서 | 04 §5(시안 빌드·QA 판정 기준), 03 §1-8(유채색 3%)·§1-11(대비)·§1-12(운영 토큰 적용·검증), 01 §3(단계별 검증) |

## 파일

| 파일 | 하는 일 | 읽는 것 | 쓰는 것 |
|---|---|---|---|
| `build-home.mjs` | 홈 시안 빌드. 픽스처 값 인라인 + hover 조각 결합 + 자기 검사 4종 | `public-sample/fixtures/`, `home/home.tpl.html`, `home/hover.v2.html` | `../assets/home.html` |
| `home/home.tpl.html` | 시안 원본(셸·카드 마크업, CSS 토큰, 그리기, 상태 변형, `?qa`) | — | — |
| `home/hover.v2.html` | 시안 hover 조각(툴팁 4틀, 연동, 키보드) | — | — |
| `qa.sh` | `?qa` 결과 출력, 또는 뷰포트 크기 캡처 | `../assets/home.html` | 표준 출력 / PNG |
| `textcheck.mjs` | 화면 문자열 글자 규칙 검사(03 §5) | `../assets/home.html` 또는 인자 경로 | 표준 출력 |
| `chroma-area.mjs` | 유채색 면적 비율(HSV 채도 > 0.45 · 명도 > 0.3, 2px 샘플) | PNG | 표준 출력(JSON) |
| `color-audit.mjs` | 토큰 대비비(WCAG)·색각이상 구분·라이트/다크 동등성·미사용/미정의 토큰 | `src/styles/tokens.css`(또는 `--tokens`), `src/` | 표준 출력(Markdown) |

- 시안을 고칠 때는 `home/`의 원본을 고치고 `build-home.mjs`로 다시 만든다. `../assets/home.html`을 손으로 고치지 않는다.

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

- 검사: 질문형 `?` · `~세요/~해요/~나요/~습니다/~합니다` · 내부 식별자(`R1`, `H-07` 등) · 비정본 용어 · `=` 정의 표기. 끝 줄 `위반 0`이 통과다.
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

## 원천

`.omc/design/visual/`(build-home·qa·textcheck·home.tpl·hover.v2), `.omc/design/`(color-audit·chroma-area)에서 2026-12-16 옮겼다. 바꾼 점: 경로를 이 폴더 기준으로 고침, `qa.sh` 창 크기 보정 자동화·`BROWSER` 변수, `color-audit.mjs --tokens`, `chroma-area.mjs` `excluded` 출력.
