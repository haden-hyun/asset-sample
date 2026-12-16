# 제안 · hover 개선: 지나가는 손에는 뜨지 않게

상태: **채택 — D안(사용자 결정 2026-12-16)**. 값은 §7.1 그대로다. 정본 **03 §4 · 결정 기록은 반영함**(④ hover 2단계). 01 §3.6 · 04 · 05의 같은 문구는 아직 적용 대기(§8). 구현 진행은 §10.

| 파일 | 내용 |
|---|---|
| `README.md` | 이 문서: 현황 · 근거 · 4안 비교 · 측정 · 권장 수치 · 정본 변경 초안 |
| [`hover.html`](hover.html) | 단일 파일 시안(외부 의존 없음, 토큰 = `src/styles/tokens.css` 사본). 같은 대시보드 조각에 현행 · A · B · C · D를 토글, 라이트 · 다크. `가로지르기 시연` · `읽기 시연` · `모든 안 측정`(약 2분 30초, 같은 궤적을 다섯 안에 흘려 표를 채운다). `?mode=A`, `?theme=dark`, `?bench`(열자마자 측정), `?only=D&set={"fast":0.8}`(D 값 조정 실험) |
| [`measure-home.mjs`](measure-home.mjs) | 홈 시안(`assets/home.html`)에 같은 궤적을 실제 마우스 이벤트(CDP)로 흘려 반응 횟수를 센다 |

## 1. 결론

- **문제의 원인은 정본 03 §4-5의 '데이터 마크 0ms'다.** 홈 첫 화면 대부분이 데이터 마크 호스트(트리맵 · 4행 막대 · 추이 · 타일 · 비교선)라, 커서가 지나가기만 해도 툴팁 · 다른 카드 연동 테두리 · 형제 흐림 · 스크럽이 연달아 켜진다. 홈 시안에서 1440×900 화면을 6번 가로질렀더니 **툴팁 37번, 연동 테두리 10번, 흐림 6번, 스크럽 6번**이 켜졌다(§4).
- **권장: D 종류별 차등 + 시간 함수 1개.** 데이터 마크 상자 툴팁은 **0.2px/ms 이하로 200ms 머물러야** 열고, 한 번 열리면 **같은 호스트 안 이웃은 즉시 전환(warm)**한다. 스크럽은 **0.5px/ms 이하로 80ms**면 시작한다(상자 없음). UI 배지는 지금처럼 **300ms · 150ms 유예**, 용어 툴팁은 **450ms · 200ms 유예**. 연동 테두리 · 흐림은 툴팁이 **250ms 머문 뒤** 붙인다. 키보드 포커스는 모두 **0ms**로 그대로다.
- 같은 궤적 측정(§6)에서 D는 지나가기 6구간 · 멈칫 · 배회에서 **상자 툴팁 0**, 읽기 4목표 **전부 성공**, 멈춘 뒤 뜨기까지 중앙값 **230ms**(NN/g 권고 0.3~0.5초 안쪽), 이웃 칸 전환 **0ms**였다.

## 2. 현황 조사

### 2.1 정본 · 시안이 정한 hover 시간

| 곳 | 규칙 | 값 |
|---|---|---|
| 03 §4-1 #5 | 데이터 마크는 지연 0으로 즉시 갱신. UI 아이콘 · 배지는 300ms 지연 + 150ms 유예. Esc로 닫고 포커스로도 연다 | 0 / 300 · 150 |
| 03 §4-5 시간 규칙 | 데이터 마크(칸 · 막대 · 선) 진입 **0ms**, 이동 즉시, 이탈 즉시 · 형제 흐림 120ms opacity · UI 아이콘 · 배지 · 칩 **300ms**, 이탈 **150ms 유예** · 키보드 0ms(`:focus-visible`) | |
| 03 §4-3 | 크기: 폭 208~300(B 300 고정), 상한 320, 높이 ≈ 200(배지 카드 최대 6행) | |
| 03 §4-4 | 위치: 스크럽(시계열) · 카드 안 리드아웃(H-07) · 요소 옆 고정 · 커서 추종(> 200×120 면, 오프셋 14) | |
| 03 §4-6 | 연동 하이라이트: 다른 카드 2px `--link-ring` + 이유 칩, 같은 카드 형제 흐림 | 지연 규정 없음(= 툴팁과 동시) |
| 03 §4-7 | 데이터 마크 툴팁은 `pointer-events:none`(WCAG 1.4.13 hoverable 예외, 감사 '부분 충족'), UI 툴팁은 hoverable. 터치 = 탭 고정 | |
| 03 §4-8 | 기능별 표: H-02 요약줄 300/150, 펼친 행 0ms · H-05 맵 머리 · 보조 줄 300ms · H-06 · H-07 · P-02f · P-04f 스크럽 '즉시' · 패널 배지 · 레일 · footer 칩 300ms | |
| 04 | §3 H-02 300/150, H-05 맵 머리 300ms, 칸 연동 흐림 .38(120ms). §7 #8 "실제 마우스 이동 중 150ms 유예 · 툴팁 위 이동은 미확인" | |
| 05 | ① 칸 0ms, P-03f 행 0ms, 용어 툴팁 **300ms 진입 · 150ms 유예**(05 §3 표), 스크럽 '즉시' | |
| 06 | §2.1 hover = 미리보기, 클릭 = 상세. T 툴팁 z 50, 시간은 03 §4-5. D · M · P가 열리면 툴팁 · 연동을 닫는다 | |
| 01 §3.6 ④ | `.cl-tip` 사용 계약: 위치 · 시간 계산은 **두 길(문자열 SVG · React `Tip`)이 같은 함수 하나**를 부른다 | |
| 시안 `home.html` · `performance.html` | `DELAY_UI = 300, GRACE = 150`(UI 요소), 데이터 마크는 `mousemove`에서 바로 `tipAt`. 레일 이름 300ms | 정본과 같다 |

### 2.2 현 코드(`redesign` 브랜치 `249abde` 기준, ④ 전. 줄 번호는 이후 커밋에서 바뀔 수 있다)

| 요소 | 코드 | 진입 | 이탈 | 크기 · 모양 | 정본과의 차이 |
|---|---|---|---|---|---|
| 자산 추이 `drawTrend2` | `charts.js:226` `pointermove` → `show` | 0ms | 즉시 | 떠 있는 `.cl-tip`(min 184) + 리드아웃 줄 + 크로스헤어 | 03 §4-1 #3은 시계열에 **상자를 띄우지 않는다**(스크럽). 지금은 상자와 리드아웃을 둘 다 그린다 |
| 월 막대 `divBars` | `charts.js:327` | 0ms | 즉시 | `.cl-tip` | 정본대로 0ms(데이터 마크) |
| `lineChart` | `charts.js:389` | 0ms | 즉시 | `.cl-tip` | 키보드 툴팁 없음(01 §3.6) |
| 수익률 차트 `returnsChart` | `perf-chart.js:85` | 0ms | 즉시 | `.cl-tip` | 상자 있음(05는 스크럽) |
| 용어 툴팁 `InfoTip` | `parts.jsx:219` `onMouseEnter → setOpen(true)` | **0ms** | 즉시(유예 없음) | 290px 고정 폭 본문 4~5줄 | 05 §3 · 03 §4-5는 UI 요소 **300ms · 150ms 유예** |
| 레일 이름 | `Shell.jsx:322` `setTimeout(show, 300)` | 300ms | 즉시 | `.sh-tip` 1줄 | 유예 150ms 없음 |
| 네이티브 `title` | `src/cl` 38곳(`grep -rn "title=" src/cl`, 그래프 외 포함) | 브라우저 기본 | — | OS 툴팁 | 01 §3.6에서 `.cl-tip`으로 교체 예정. 브라우저 지연값은 **미확인** |

실제 확인(`npm run dev:sample`, headless Chromium 1440×900, CDP 마우스 이벤트): InfoTip `?` 2곳은 커서가 닿은 뒤 **8 · 11ms**, 자산 추이 상자 툴팁은 **18ms**에 떴다(측정 왕복 포함 — 사실상 즉시). 현 운영 홈은 아직 ⑤ 이전 화면이라 hover 대상이 적고, 같은 '즉시' 정책이 ⑤에서 트리맵 · 4행 · 비교선 · 타일까지 넓어진다.

### 2.3 왜 '거의 모든 화면'에서 뜨나

1. **면적**: 홈 1440 첫 화면에서 카드 본문의 대부분(H-04 4행, H-05 트리맵 전체, H-06 플롯, H-07 타일 6 + 비교선)이 데이터 마크 호스트다. 빈 여백은 카드 사이 16px뿐이라 어디로 움직여도 호스트를 지난다.
2. **0ms**: 의도와 무관하게 커서가 닿는 순간 연다. 지나가는 손과 읽으려는 손을 구분하지 않는다.
3. **한 번의 hover가 여러 카드를 바꾼다**: 트리맵 칸 하나가 툴팁 + 형제 흐림(.38) + H-04 카드 테두리 · 이유 칩까지 켠다. 지나가는 동안 세 카드가 번갈아 깜빡인다.
4. **InfoTip 0ms**: 290px 본문 상자가 라벨 옆 `?`를 스치기만 해도 뜬다.

## 3. 근거

| 출처 | 내용(인용 · 수치) | 이 제안에 쓴 곳 |
|---|---|---|
| W3C, [Understanding SC 1.4.13 Content on Hover or Focus (WCAG 2.2)](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus) | AA. 세 조건: **Dismissible**(포인터 · 포커스를 옮기지 않고 닫을 수 있다), **Hoverable**("the pointer can be moved over the additional content without the additional content disappearing"), **Persistent**(트리거가 사라지거나 사용자가 닫거나 정보가 무효가 될 때까지 보인다). 지연값은 정하지 않는다 | 지연을 넣어도 1.4.13과 충돌하지 않는다. 자동 사라짐(autopop)은 Persistent 위반이라 쓰지 않는다. Esc 뒤 재열림 억제 |
| W3C, [SCR39 기법](https://www.w3.org/WAI/WCAG22/Techniques/client-side-script/SCR39) | hover · focus 콘텐츠를 hoverable · dismissible · persistent로 만드는 스크립트 기법(정보성) | UI · 용어 툴팁 유예 |
| NN/g, [Timing Guidelines for Exposing Hidden Content](https://www.nngroup.com/articles/timing-exposing-content/) | "Mouse cursor enters target area: display visual feedback within **0.1 seconds**. Wait **0.3–0.5 seconds**. If cursor remains stopped within target area, display corresponding hidden content within 0.1 seconds. Keep displaying … until the cursor has left the triggering target area or the exposed content for longer than **0.5 seconds**." | 진입 피드백(칸 테두리)은 즉시, 내용은 멈춤 판정 뒤. D의 멈춘 뒤 표시 230ms · 이탈 유예 상한 |
| NN/g, [Tooltip Guidelines](https://www.nngroup.com/articles/tooltip-guidelines/) | "Don't use tooltips for information that is vital to task completion." 마우스 hover와 키보드 hover(포커스 유지) 둘 다로 연다 | 지연이 생겨도 카드 숫자가 답이다(정본 P2와 같다). 키보드 0ms 유지 |
| jQuery hoverIntent, [소스 v1.10](https://github.com/briancherne/jquery-hoverIntent/blob/master/jquery.hoverIntent.js) | 기본 `interval: 100`, `sensitivity: 6`. 100ms 폴링 사이 이동이 6px 미만(유클리드)이면 `over`를 부른다(r5 2007 판은 7px). `timeout: 0` | B안 값(0.06px/ms × 100ms). 속도 기반 판정의 선례 |
| Microsoft, [TTM_SETDELAYTIME (Win32)](https://learn.microsoft.com/en-us/windows/win32/controls/ttm-setdelaytime) | TTDT_INITIAL = "amount of time a pointer must remain **stationary** within a tool's bounding rectangle before the tooltip window appears". 기본값은 더블클릭 시간 기준: initial 500ms, autopop 5000ms, **reshow 100ms**(= initial/5) | '멈춰 있어야' 연다(시간이 아니라 정지). warm(이어 보기는 빨리)의 선례 |
| Radix UI Tooltip, [소스](https://github.com/radix-ui/primitives/blob/main/packages/react/tooltip/src/tooltip.tsx) · [문서](https://www.radix-ui.com/primitives/docs/components/tooltip) | `DEFAULT_DELAY_DURATION = 700`, `skipDelayDuration = 300`(툴팁을 닫은 뒤 이 시간 안에 다른 트리거로 가면 지연 없이 연다) | warm 유지 300ms |
| MUI Tooltip, [소스](https://github.com/mui/material-ui/blob/master/packages/mui-material/src/Tooltip/Tooltip.js) | `enterDelay = 100`, `enterNextDelay = 0`, `leaveDelay = 0`, `enterTouchDelay = 700`, `leaveTouchDelay = 1500` | 범위 비교 |
| Fluent UI React v9, [`@fluentui/react-tooltip` 타입 정의](https://cdn.jsdelivr.net/npm/@fluentui/react-tooltip@9.10.1/dist/index.d.ts) | `showDelay` 기본 **250**, `hideDelay` 기본 **250** | 범위 비교 |
| PatternFly, [Tooltip design guidelines](https://www.patternfly.org/components/tooltip/design-guidelines) | "By default, tooltips have a **300ms** entry delay when hovering over an object. Although this is the recommended delay time…" 아이콘이면 0도 허용 | UI 300ms 유지 근거 |
| Floating UI, [`useHover` 소스](https://github.com/floating-ui/floating-ui/blob/master/packages/react/src/hooks/useHover.ts) | `delay`(open/close)와 별도로 `restMs`(포인터가 멈춰 있어야 하는 시간) 옵션, `mouseOnly` | '정지 판정 + 지연'을 한 훅에 둔 선례 |
| B. Kamens, jQuery-menu-aim [소스](https://github.com/kamens/jQuery-menu-aim/blob/master/jquery.menu-aim.js), Smashing Magazine [Better Context Menus With Safe Triangles](https://www.smashingmagazine.com/2023/08/better-context-menus-safe-triangles/) | 궤적이 하위 메뉴 쪽이면 이웃 항목을 켜지 않는다(`DELAY = 300`, `tolerance: 75`, 최근 위치 3개) | 궤적 · 속도로 의도를 읽는 선례. 대시보드는 목표 방향이 없어 속도만 쓴다 |
| Flash & Hogan(1985), "The coordination of arm movements", J. Neurosci. 5(7) | 조준 이동의 최소 저크 궤적(종 모양 속도) | 시뮬레이션 궤적. **링크 · 쪽수는 확인하지 못했다(서지는 기억에 의존, 미확인)** |

**확인하지 못한 수치(미확인)**

- Material Design 3 툴팁 진입 지연(제3자 자료에 500ms라는 언급만 있다. m3.material.io 원문 미확인). M1 문서의 터치 툴팁 1.5초 표시는 M3 값이 아니다.
- Apple HIG(macOS help tag) 지연값: 공개 문서에서 수치를 찾지 못했다.
- 브라우저 네이티브 `title` 툴팁 지연값(Chrome · Edge · Safari): 미확인.
- '우연한 hover' 빈도에 대한 정량 연구(대시보드 대상): 찾지 못했다. 그래서 §6에서 같은 궤적을 다섯 안에 흘려 직접 쟀다.

## 4. 현행 홈 시안 측정(`measure-home.mjs`)

headless Chromium, 1440×900, `assets/home.html`(정본 시안 v2.2), CDP `Input.dispatchMouseEvent`(실제 마우스 이벤트). 시작 · 끝점은 카드 밖 여백. **지나가기만 했다**(멈춤 없음).

| 구간 | 속도 | 시간 | 툴팁 표시 | 연동 테두리 | 흐림 | 스크럽 |
|---|---|---|---|---|---|---|
| 가로(추이 → 등락) | 빠름 | 836ms | 4 | 1 | 1 | 1 |
| 가로 | 느긋 | 1953ms | 6 | 1 | 1 | 1 |
| 세로(등락 열) | 빠름 | 616ms | 5 | 2 | 1 | 1 |
| 세로 | 느긋 | 1220ms | 8 | 2 | 1 | 1 |
| 대각(시장 → 증감) | 빠름 | 940ms | 6 | 2 | 1 | 1 |
| 대각 | 느긋 | 2299ms | 8 | 2 | 1 | 1 |
| **합계** | | | **37** | **10** | **6** | **6** |

툴팁 표시 = 내용이 바뀐 횟수(칸이 바뀌면 1). 6번 지나가는 동안 평균 0.2초마다 다른 상자가 떴다.

## 5. 개선안 4개

공통: 키보드 포커스는 모든 안에서 **0ms**(03 §4-7 '포커스 = hover', `:focus-visible`만). Esc는 닫고, **포인터가 그 요소를 떠날 때까지 다시 열지 않는다**. 진입 피드백(칸 테두리 · 배경)은 0ms(NN/g 0.1초). 터치는 탭 = 고정, 다시 탭 · 바깥 탭 = 해제. 스크롤하면 닫는다.

| | A 체류 지연 | B 속도 의도 | C 클릭 고정 | **D 종류별 차등(권장)** |
|---|---|---|---|---|
| 규칙 | 모든 hover를 진입 300ms 뒤에(시간만). 같은 호스트 이웃 즉시, 떠난 뒤 300ms 안 재진입 즉시(warm) | 100ms 동안 6px 미만(0.06px/ms)이면 연다(hoverIntent 기본값). 고정 지연 없음 | 데이터 마크 상자 · 용어 툴팁은 클릭 · 탭으로만. hover는 칸 테두리만. 시계열 스크럽만 hover 0ms | 한 함수 `intent(kind)`가 종류별 (속도 상한, 머무름 시간, 유예)로 판정. 마크 0.2px/ms · 200ms, 스크럽 0.5px/ms · 80ms, UI 300ms, 용어 450ms. warm 300ms. 연동 · 흐림은 툴팁 250ms 뒤. 열린 마크 툴팁은 0.6px/ms 넘는 이동이면 숨겼다가 같은 호스트에서 느려지면 즉시 다시 |
| 장점 | 가장 단순하다(setTimeout 하나). 업계 기본값과 같은 꼴(PatternFly 300, Fluent 250) | 멈추는 순간 바로 연다. 느린 배회에는 반응하지 않는다 | 우연한 상자 0. 화면이 가장 조용하다 | 지나가기 · 멈칫 · 배회 모두 상자 0, 읽기는 전부 뜬다. 데이터 탐색(이웃 칸 훑기)은 지금처럼 즉시. 가장 무거운 변화(다른 카드 테두리)를 가장 늦게 |
| 단점 | **큰 면에서 샌다**: 추이 플롯(600px)을 느긋하게 가로지르면 300ms가 지나 도중에 켜진다. 멈칫 · 배회에서 상자 5~6(§6). 칸이 큰 트리맵은 진입 후 이동 시간까지 머무름으로 친다 | **100ms 멈칫에 반응**: 다른 카드를 보려고 잠깐 멈춘 손에 상자 5. 트랙패드 손떨림 · 고해상도 마우스에서 6px 기준이 들쭉날쭉(미확인) | **발견성 · 클릭 충돌**: 읽기 4목표 중 1만 성공. 트리맵 칸 · 종목 행은 이미 클릭 = 종목 드로어(06 §2.1)라 '클릭 = 툴팁'과 겹친다. 03 §4-1 '데이터 마크 hover' 원칙을 버린다 | 값이 4종(+warm · 연동 지연)이라 조정점이 많다. 느린 이동(배회)은 스크럽을 켠다(스크럽은 느린 이동이 곧 의도라 구분할 수 없다). 첫 칸은 지금보다 약 0.2초 늦다 |
| 접근성 | 1.4.13 영향 없음. 키보드 0ms | 같음. 떨림이 있는 사용자는 멈춤 판정이 늦어질 수 있다(미확인) | 클릭 고정은 키보드 Enter와 같은 길이라 일관된다. 다만 '미리보기'가 사라진다 | 1.4.13 영향 없음(지연은 허용, 지속 · 닫기 · hoverable 그대로). 키보드 0ms. 터치 고정 그대로 |
| 01 §3.6 ④ '시간 함수 1개' | 맞다(지연 1개) | 맞다(속도 판정 1개) | 맞지 않는다(hover · 클릭 두 경로가 생긴다) | 맞다 — 함수 1개에 종류별 매개변수 표 1개. `charts.js`(문자열 SVG)와 React `Tip`이 같은 함수를 부른다 |

## 6. 같은 궤적 비교(`hover.html` → `모든 안 측정`)

궤적: 최소 저크(위치 = 시작 + 거리 × (10τ³ − 15τ⁴ + 6τ⁵)), 16ms 표본. 빠름 T = 250ms + 거리/2(px/ms), 느긋 T = 거리/0.6. 멈칫 = 추이 · 트리맵 위에서 150ms씩 2번 멈췄다 지나감. 배회 = 0.15~0.3px/ms 구불구불 이동(멈춤 없음). 읽고 빠져나가기 = 트리맵 칸을 700ms 읽은 뒤 다른 칸을 가로질러 카드 밖으로. 읽기 = 트리맵 칸 · 4행 '환' · 시장 타일 · 자산 추이로 감속 이동 후 멈춤.

headless Chromium 1440×1000, 2026-12-16. 현행 · A · B · C는 한 번 실행, D는 세 번 실행했다. D는 매번 같은 값(멈춘 뒤 227~230ms)이었고, 현행은 재실행에서 ±1~2 달랐다(지나가기 상자 36 → 37, 연동 29 → 30).

| 안 | 지나가기 6구간 상자 · 스크럽 · 연동 | 멈칫 150ms ×2 상자 · 스크럽 | 배회 상자 · 스크럽 | 읽고 빠져나가기 추가 상자 | 읽기 성공 / 4 | 멈춘 뒤 뜨기까지(중앙값) | 이웃 칸 전환 |
|---|---|---|---|---|---|---|---|
| 현행 정본 | 36 · 4 · 29 (0.4초 미만 18) | 6 · 1 | 6 · 1 | 6 | 4 | 0ms | 0ms |
| A 체류 지연 | 0 · 1 · 0 | 5 · 1 | 6 · 1 | 5 | 4 | 185ms | 0ms |
| B 속도 의도 | 0 · 0 · 0 | 5 · 1 | 0 · 0 | 5 | 4 | 180ms | 0ms |
| C 클릭 고정 | 0 · 4 · 0 | 0 · 1 | 0 · 1 | 0 | **1** | — | — |
| **D 종류별 차등** | **0 · 0 · 0** | **0** · 1 | **0** · 1 | **1** | **4** | 230ms | 0ms(타일 33ms) |

- '멈춘 뒤 뜨기까지'는 이동이 끝난 순간부터 잰다. 최소 저크 궤적은 끝에서 감속하므로 머무름 판정이 일부 이동 중에 이미 진행된다. A의 300ms 타이머도 진입 시점부터라 멈춘 뒤 185ms가 된다.
- 시안 조각은 홈보다 호스트가 적다(§4의 37과 직접 비교하지 않는다). 수치는 **안끼리 비교**용이다.
- 한계: 합성 궤적이다. 실제 마우스 · 트랙패드 · 손떨림 · 고배율 화면에서의 체감은 확인하지 않았다(§9).

## 7. 권장안 D — 구체 수치

### 7.1 종류별 매개변수(시간 함수 `intent` 하나가 쓰는 표)

| 종류 | 대상 | 열기(의도 판정) | 이웃 전환 | 이탈 유예 | 연동 테두리 · 흐림 | 포인터가 툴팁 위로 |
|---|---|---|---|---|---|---|
| **마크** | 트리맵 칸, H-04 · P-05f 행, 시장 타일, 배당 · 납입 막대, P-03f 행, H-02 펼친 행 | 최근 100ms 속도 **≤ 0.2px/ms가 200ms** 이어짐 | 같은 호스트 안 **0ms**. 단 **> 0.6px/ms**로 움직이는 동안은 숨기고, 다시 느려지면 0ms로 다시 연다 | **100ms**(트리맵 칸 사이 2px 틈 · 행 사이를 지날 때 깜빡임 방지) | 툴팁이 **250ms** 머문 뒤 | 불가(`pointer-events:none`, 03 §4-7 예외 유지) |
| **스크럽** | H-06 · P-02f · P-04f · H-07 비교선(틀 D, 상자 없음) | **≤ 0.5px/ms가 80ms** | 플롯 안에서는 끊김 없이 따라감(0ms) | 0ms(떠나면 최근 값) | 툴팁과 같음(250ms 뒤) | 해당 없음 |
| **UI** | 패널 배지 카드, footer 칩, H-02 요약줄, H-05 맵 머리 · 보조 줄, 레일 이름 | **300ms**(현행 유지, 시간만) | 같은 무리(레일 · footer 칩) 안 **0ms** | **150ms**(현행) | 300ms 뒤 바로 | 가능(hoverable) |
| **용어** | InfoTip `?` | **450ms**(시간만) | — | **200ms** | — | 가능(hoverable) |
| **warm** | 위 전부(스크럽 제외) | 닫힌 뒤 **300ms** 안에 같은 호스트로 돌아오면 판정 없이 즉시 | | | | |
| **키보드** | 전부 | **0ms**(`:focus-visible`), ←/→ · Home/End 즉시, 연동도 즉시 | | blur · Esc | 즉시 | |
| **터치** | 전부 | 탭 = 고정(지연 없음). 다시 탭 · 바깥 탭 = 해제 | | | 고정 즉시 | |

값을 고른 이유

- **마크 200ms + 정지 판정**: NN/g 0.3~0.5초는 '진입부터'의 대기다. 정지 판정을 함께 쓰면 진입 후 감속 시간이 이미 지나 있어, 멈춘 뒤 체감은 230ms가 됐다(§6). 300ms(A)로 시간만 보면 큰 면에서 새고, 100ms(B)는 멈칫에 반응했다. 0.2px/ms는 '읽으려고 칸 안에서 미세하게 움직이는 손'(관찰 속도)을 허용하는 값이다. hoverIntent 0.06px/ms보다 너그럽다.
- **스크럽 80ms · 0.5px/ms**: 스크럽은 상자가 없어 가리는 것이 없다(03 §4-1 #3). 느리게 끄는 동작 자체가 의도라 빠르게 반응해야 한다. 빠르게 가로지르는 손(1px/ms 이상)만 걸러 낸다.
- **이웃 즉시 + 0.6px/ms 숨김**: 탐색 중인 사용자는 지금처럼 0ms로 훑는다. 다 읽고 빠져나가는 손(빠른 이동)이 지나는 칸마다 상자를 남기지 않는다(현행 6 → D 1). 다른 값도 시험했다: 빠져나가기 추가 상자가 0.6px/ms 0~1, 0.8 · 1.0px/ms 1, 1.5px/ms 3이었다.
- **warm 300ms**: Radix `skipDelayDuration` 300과 같다. 트리맵 칸 사이 틈 · 타일 사이 8px를 지날 때 판정을 다시 하지 않는다.
- **연동 250ms 뒤**: 다른 카드의 테두리 · 이유 칩은 한 번의 hover로 바뀌는 면적이 가장 크다(§2.3 #3). 툴팁을 읽기 시작한 뒤에 붙인다.
- **용어 450ms · 200ms 유예**: 290px 본문 상자라 가장 크다. NN/g 범위(0.3~0.5초) 위쪽. 유예 200ms는 NN/g 이탈 0.5초 상한 안쪽이고 툴팁 위로 옮길 시간이다.
- **UI 300/150 유지**: 정본 · 시안 · PatternFly와 같고, 이번 불만의 원인이 아니다.

### 7.2 구현 스케치(01 §3.6 ④와 정합)

```js
// parts.jsx 또는 별도 모듈 — 위치 함수 옆에 둔다. charts.js(문자열 SVG)와 React Tip이 같이 부른다
export const HOVER = {
  mark:  { vmax: 0.2, dwell: 200, grace: 100, fast: 0.6, link: 250 },
  scrub: { vmax: 0.5, dwell: 80,  grace: 0,   link: 250 },
  ui:    { vmax: Infinity, dwell: 300, grace: 150, link: 0 },
  term:  { vmax: Infinity, dwell: 450, grace: 200 },
  warm: 300,
};
// intent(host, kind, { onOpen, onMove, onClose }) → 포인터 표본(최근 100ms 속도)과 16ms 틱으로 판정.
// 키보드 focus-visible · 터치 탭은 판정 없이 onOpen. Esc는 닫고 그 요소를 떠날 때까지 억제.
```

- `hover.html`의 `evaluate()`가 이 판정의 참조 구현이다(약 40줄). 판정은 호스트 단위 상태 1개(열림 · 후보 · warm · 고정 · 억제)만 둔다.
- `charts.js`의 `pointermove → show(i)`는 `intent(host, "mark" | "scrub", { onOpen: show, onMove: show, onClose: hide })`로 바뀐다. 키 처리(`onkeydown`)는 그대로 둔다.
- `prefers-reduced-motion`: 지연은 움직임이 아니라 그대로 둔다. 흐림 120ms 전환만 0(현행 규칙).

## 8. 정본 변경 초안 — 03은 반영함(2단계), 01 · 04 · 05는 적용 대기

**03 §4-1 #5 (위치 · 시간 규칙) 교체**

> 데이터 마크 툴팁은 **포인터가 머무를 때** 연다(머무름 = 최근 100ms 속도 0.2px/ms 이하가 200ms). 한 번 열리면 같은 호스트 안 이웃은 즉시 바뀐다. 시계열 스크럽은 0.5px/ms 이하 80ms에 시작한다. UI 아이콘 · 배지는 300ms 지연 + 150ms 유예, 용어 툴팁은 450ms 지연 + 200ms 유예. 다른 카드 연동은 툴팁이 250ms 머문 뒤 붙인다. 키보드 포커스는 지연 없이 같은 내용을 연다. Esc로 닫는다.

**03 §4-5 시간 규칙 표 교체**

| 대상 | 진입 | 이동 | 이탈 |
|---|---|---|---|
| 진입 피드백(칸 테두리 · 행 배경) | 0ms | 즉시 | 즉시 |
| 데이터 마크 상자 툴팁(틀 A~C) | **머무름 200ms**(최근 100ms 속도 ≤ 0.2px/ms) | 같은 호스트 이웃 **즉시**. 0.6px/ms 넘게 움직이는 동안 숨김, 느려지면 즉시 다시 | **100ms 유예** |
| 시계열 스크럽(틀 D) | **80ms**(속도 ≤ 0.5px/ms) | 즉시 따라감 | 즉시(최근 값) |
| 연동 테두리 · 이유 칩 · 형제 흐림 | 툴팁이 **250ms** 머문 뒤(흐림 전환 120ms, `prefers-reduced-motion`이면 0) | — | 툴팁과 함께 |
| UI 아이콘 · 배지 · 칩 | 300ms | 같은 무리 즉시 | 150ms 유예(툴팁 위로 이동 가능) |
| 용어 툴팁(InfoTip) | **450ms** | — | **200ms 유예**(툴팁 위로 이동 가능) |
| warm | 닫힌 뒤 300ms 안에 같은 호스트로 돌아오면 판정 없이 즉시 | | |
| 키보드 포커스 · 터치 탭 | 0ms(`:focus-visible`) · 탭 고정 | ←/→ 즉시, Home/End | blur · Esc · 다시 탭 |

- 값은 `HOVER` 표 한 곳에 둔다. 위치 · 시간 계산 함수는 하나다(01 §3.6).
- Esc로 닫은 툴팁은 포인터가 그 요소를 떠날 때까지 다시 열지 않는다.

**03 §4-7 표 '머무름(hoverable)' 행 아래에 한 줄 추가**

> | 진입 지연 | UI 300ms · 용어 450ms | 머무름 200ms(속도 판정). 키보드 · 터치는 지연 없음 |

**03 §4-8 기능별 표**: '0ms' · '즉시' 칸을 다음처럼 바꾼다. H-02 펼친 행 `0ms, 행 옆` → `머무름, 행 옆` · H-06 · H-07 · P-02f · P-04f `즉시, 떠나면 …` → `스크럽 80ms, 떠나면 …` · 성과 ① 칸 · P-03f 행 `0ms` → `머무름`. 300ms 행은 그대로.

**04 · 05**: 04 §3 H-02 펼친 행 '0ms', 05 §3 ① 칸 '0ms' · P-03f '0ms'를 같은 말로 바꾼다. 05 §3 용어 툴팁 `300ms 진입 · 150ms 유예` → `450ms 진입 · 200ms 유예`.

**01 §3.6 공통 툴팁 완료 기준에 덧붙임**

> 시간 판정은 `intent(host, kind)` 하나이고 매개변수는 03 §4-5 표 그대로다. InfoTip(`parts.jsx`)과 레일 이름(`Shell.jsx`)도 이 함수를 쓴다(지금 InfoTip 0ms · 레일 유예 없음).

**03 결정 기록에 한 줄**

> | 데이터 마크 hover = 머무름 판정(0.2px/ms · 200ms) + 같은 호스트 이웃 즉시, 연동 250ms 뒤 | 지나가기만 해도 툴팁 · 연동 · 흐림이 연달아 켜진다는 사용자 불만. 홈 시안 6회 통과에 툴팁 37 · 연동 10(proposals/hover) | 0ms 유지, 시간 지연 300ms만(A), hoverIntent 100ms(B), 클릭 고정(C) |

## 9. 남은 것 · 결정 필요

| # | 내용 | 누가 |
|---|---|---|
| 1 | ~~D 채택 여부와 수치~~ → **채택**(2026-12-16, §7.1 값 그대로). 키보드 0ms, 터치 탭 고정 | 결정됨 |
| 2 | 스크럽도 거를지. 지금 D는 느린 배회 · 150ms 멈칫에 스크럽 1회가 켜진다(상자 없음, 카드 안 범례만). 0ms로 두거나(현행) 판정을 더 엄하게(0.3px/ms · 150ms 시험 — 멈칫 1회는 그대로) | 사용자 |
| 3 | 실제 마우스 · 트랙패드 · Windows 고배율에서 체감 확인. 이 측정은 합성 궤적이다(04 §7 #8과 같은 한계) | ④ 구현 뒤 |
| 4 | 현 코드의 정본 불일치 두 건은 D 채택과 무관하게 ④에서 고칠 것: `drawTrend2` · `returnsChart`가 시계열에 상자를 띄운다(03 §4-1 #3 위반), InfoTip이 0ms다(05 §3 · 03 §4-5 위반) | ④ |
| 5 | 홈 시안(`assets/home.html`) · 성과 시안 빌드 원본에 D를 반영할지. 결과 HTML은 손으로 고치지 않으므로 `tools/home/` · `tools/performance/` 원본을 고쳐 다시 빌드해야 한다 | 채택 뒤 |

재현

```bash
# 비교 시안: 브라우저로 docs/redesign/proposals/hover/hover.html 을 연다(토글 · 시연 · '모든 안 측정')
# headless 측정(약 2분 30초): DOM 덤프의 <pre id="bench"> 마지막 줄 RESULT
BROWSER=<chrome> node docs/redesign/tools/page.mjs "docs/redesign/proposals/hover/hover.html?bench" --size 1440x1000 --wait 170000 --dom /tmp/b.html
# 홈 시안 기준선
BROWSER=<chrome> node docs/redesign/proposals/hover/measure-home.mjs
# 리눅스 headless에서 샌드박스 오류가 나면 BROWSER에 `--no-sandbox`를 붙인 래퍼 스크립트를 준다
```

## 10. 결정 기록 · 구현 상태

**결정(2026-12-16, 사용자)**: hover는 D안(종류별 차등 + 시간 함수 1개). 마크 상자 0.2px/ms 이하 200ms · 같은 무리 이웃 즉시(warm 300ms) · 열린 마크는 0.6px/ms 넘는 이동이면 숨겼다가 느려지면 즉시 다시, 스크럽 0.5px/ms 이하 80ms(상자 없음), UI 아이콘 · 배지 · 칩 300ms + 150ms 유예, 용어 450ms + 200ms 유예, 연동 테두리 · 흐림은 툴팁 250ms 뒤, 키보드 포커스 0ms, 터치 탭 고정. 정본 반영 문안은 §8(적용 대기). 03 결정 기록에 넣을 한 줄은 §8 끝 그대로다.

**구현 1단계(④ hover, 미커밋)**

| 곳 | 한 일 |
|---|---|
| `src/cl/tip.js` | `HOVER` 표(§7.1 값) · `intent(el, kind, h)` 시간 함수 1개(`hover.html` `evaluate()` 이식: 최근 100ms 속도, 후보 · 열림 · warm · 고정 · Esc 억제, 16ms 틱은 후보가 있을 때만) · `place(box, anchor, mode)` 위치 함수 1개(beside · below · above · rail · cursor, 가장자리 8 · footer 위 40, 끝에서 반전) · `placeIn` · `floatTip`(문자열 SVG 차트용 바닐라 API). 스크롤이면 닫고(키보드로 연 것은 다시 붙임), `cl:overlay`(D · M 열림)면 닫는다. UI 요소를 누르면 미리보기를 닫고 떠날 때까지 다시 열지 않는다 |
| `src/cl/tip.jsx` | `useIntent(kind, handlers, opts)` · `Tip`(body 포털, `role="tooltip"`, 틀 B 300 고정, hoverable = `data-hv-tip`) · 4단 조각(`TipHead` · `TipHero` · `TipRow` · `TipNote` · `TipAct` · `TipBand`) · 다른 카드 연동 이벤트 `hvLink` / `useHvLink` |
| `src/cl/cl.css` | `.cl-tip.cl-tip-f`(떠 있는 공통 툴팁, `--tooltip-*`) · 4단 조각 규칙 · `.cl-link` / `.cl-cue`(홈 밖 연동). 기존 호스트 안 `.cl-tip`(charts.js)은 그대로 |
| `InfoTip`(`parts.jsx`) | 0ms → `term` 450ms · 200ms 유예 · hoverable, 키보드 0ms, 누름 · 탭 = 고정 토글 |
| 레일 이름(`Shell.jsx`) | `setTimeout(300)`(유예 없음) → `ui` 300 · 150, 같은 무리 즉시, warm |
| 패널 배지 카드 | 신규. 목표 대비 = 묶음별 밴드 막대 + `리밸런싱 계산 ›`(→ H-02 테두리 + `점검 띠의 같은 항목`), 흐름 = 실패 노드 + `흐름 ›`(→ footer 실패 칩 테두리). 펼침 · 레일 모두 |
| footer F-C 칩 카드 | 신규. 재산정(→ P-02f `재산정 날 표식`) · 누락 · 환율 지연(→ H-04 카드 `전일 환율 기준 환 요인` + H-07 환율 타일) · 배당 지연 · 실패(→ 패널 흐름 배지) · 휴장 · 갱신 중 |
| H-02 요약줄(`Home.jsx`) | 신규 카드(틀 C, 접혀 있을 때만, → 패널 목표 대비 배지 테두리) |

실측(`npm run dev:sample`, headless Chromium 1440×900, CDP 실제 마우스, `measure-home.mjs`와 같은 궤적 5구간 × 빠름 · 느긋): `/` · `/performance`에서 지나가기 새 툴팁 **0**(`/performance` 세로 구간 1은 시작점이 `?` 누름 영역 위에 500ms 머문 경우). 읽기 성공: H-02 요약줄 멈춘 뒤 201ms, footer 칩 194ms, 배지 131ms, 용어 `?` 317ms(진입부터 300 · 450ms, 감속 중에 이미 흐름). 키보드 포커스 0~7ms(측정 왕복 포함). 레일: 지나가기 0, 첫 이름 314ms, 이웃 0ms, 떠난 뒤 154ms에 닫힘, warm 재진입 10ms, Esc 뒤 머물러도 다시 안 열림, 배지 카드 위로 옮겨도 유지. `page.mjs --qa` 1280 · 1440 · 1920 fail=0.

**구현 2단계(④ hover, 미커밋)**

| 곳 | 한 일 |
|---|---|
| `tip.js` | 터치: 마크 첫 탭 = 고정 + 그 탭의 `click`을 삼킴(칸 · 행의 드로어가 바로 열리지 않게), 같은 마크 다시 탭 = 해제 + 동작. 용어 툴팁은 버튼 자신의 토글이 맡는다. `tip.css`(형제 흐림 .38 · 행 베일 · 4단 조각 보조) |
| `tip.jsx` | `useMarkHost(attr)`(호스트 하나 + 포인터 아래 마크 번호, 연동은 250ms 뒤 `link`) · `useDataTips(attr, content)`(네이티브 title 대신) |
| 트리맵(`Treemap.jsx`) | 칸 = 틀 A 상자(03 §4-8 H-05: 방향 안 순위 · 금액 · 비중 · 영향 순위 · 주석), 큰 칸은 커서 추종. 형제 흐림 · `onActive` 연동은 250ms 뒤. 맵 머리 · 보조 줄 = UI 카드 |
| `bars.jsx` | `ZeroRows` · `DevRows` 행 = 데이터 마크 상자(기본 내용: 이름 · 값 · 변동 크기 중 몫, `tip(row, i)`로 바꿈), 넓은 행 커서 추종 · 키보드 행 아래. 베일 · `onActive`는 250ms 뒤, 키보드는 즉시 |
| `charts.js` | `drawTrend2` 상자 제거(리드아웃 줄에 그날 입금 · 품질 · 재산정), `lineChart` 상자 제거 + 스크럽 · 포커스 즉시, `divBars` = 마크(`floatTip` 상자, 키보드 Home/End), 모두 `intent` |
| `perf-chart.js` | `bindScrub` → `intent("scrub")`, 터치 누른 채 끌기 |
| `HomeTrend.jsx` · `PriceDrawer.jsx` | 스크럽을 `useIntent("scrub")`로. 시세 드로어 상자(`.hd-tip`) 제거 — 매매 이벤트는 리드아웃 줄로. 포커스 즉시 · Esc |
| title 교체 | O-02 `Holdings.jsx` 조각 · O-05 `Donut.jsx`(가운데 값 교체) · A-01 `Allocation.jsx` 트랙 · `GoalBars` · D-06 `Dividend.jsx` 칸. `drawContrib`에는 title이 없다(키보드 스크럽은 남음) |

실측 2단계(같은 방법): `/` · `/performance` 지나가기 5구간 × 2속도 = 상자 0 · 연동 0 · 흐림 0(1단계 홈 연동 12 → 0), 스크럽은 `/performance` 느긋 가로 1회(D 예상대로). 읽기: 트리맵 칸 209ms · H-04 '환' 199ms · P-05f 행 221ms · H-06 스크럽 37ms · P-02f 스크럽 21ms(멈춘 뒤). 트리맵 상자 → 연동 · 흐림 +231ms, 이웃 칸 즉시. 키보드 트리맵 · 4행 · H-06 · P-02f 1~7ms. 터치(CDP 터치 에뮬레이션): 첫 탭 고정 · 드로어 안 열림, 다시 탭 해제 + 드로어, 다른 칸 탭 전환, 바깥 탭 해제. `/portfolio` 도넛 가운데 값 교체, `/dividend` D-06 칸 상자, `/allocation` A-01 · `/allocation/contrib` 목표 막대 상자. 13경로 콘솔 오류 0.

**2단계 전에 적어 둔 남은 것(처리 결과는 위 표)**: 데이터 마크 상자 툴팁 · 스크럽 · 연동 250ms 지연을 `intent`에 연결(`charts.js` · `perf-chart.js` · `HomeTrend` · `PriceDrawer`, 시계열은 상자 없이 스크럽 — `drawTrend2` · `returnsChart`가 상자와 리드아웃을 둘 다 그리는 문제), 터치 고정, 03 §4 반영(§8), 07 갱신. 같이 정할 것: 지금 홈 데이터 마크 연동(트리맵 칸 · H-04 행 · 목표 행 → 다른 카드 테두리)은 부품 `onActive`로 **0ms** 즉시다(`Treemap.jsx` · `bars.jsx`는 1단계 파일 밖). H-05 맵 머리 · 보조 줄 UI 카드도 `Treemap.jsx` 안이라 2단계. 01 §3.6이 `.cl-tip`으로 바꾸라 한 네이티브 `title` 6곳(O-02 `Holdings.jsx:67-68`, O-05 `Donut.jsx:98`, A-01 `Allocation.jsx:53`, `GoalBars` `parts.jsx:46`, D-06 `Dividend.jsx:193 · 197`, `contrib-chart.js`)은 모두 1단계 허용 파일 밖(또는 `parts.jsx` InfoTip 외 부분)이라 손대지 않았다.

**후속 결정 — E 혼합(2026-12-16, [`click-vs-delay.md`](click-vs-delay.md))**: 사용자가 hover를 '클릭'과 '시간 지연'으로 나누는 E 혼합을 채택했다(U-1~U-6 모두 A). 이 문서의 D안 값(mark · scrub · ui)은 그대로이고, 위 표의 `InfoTip` `term` 450 · 200(hover)과 패널 배지 카드 링크(`리밸런싱 계산 ›` · `흐름 ›`), H-02 요약줄 카드는 E로 대체됐다. 용어 `?` = 클릭 토글팁(06 P-tip), 시계열 = hover 스크럽 + 클릭 고정, 배지 카드 = 링크 없는 미리보기, H-02 요약줄 = hover 없음. 구현 · 검증은 `click-vs-delay.md` §10.
