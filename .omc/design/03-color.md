# 03 · 컬러맵 감사 · 적절성 평가 · 유지 기반 설계안 (최종)

- 범위: Web(데스크톱)만. 카피·문구는 다루지 않는다. 소스는 수정하지 않았다.
- 계산 스크립트: `.omc/design/color-audit.mjs` (WCAG 대비비 · Machado 2009 색각이상 시뮬레이션 · CIEDE2000 · 토큰 사용처 검사).
  - 현재값 결과: `.omc/design/color-audit.out.md` (`node .omc/design/color-audit.mjs`)
  - 제안값 결과: `.omc/design/color-audit.proposal.out.md` (`node .omc/design/color-audit.mjs --proposal`)
  - 후보 탐색: `.omc/design/color-candidates.mjs`
  - st-warn 재선정(05 B7): `.omc/design/stwarn-search.mjs` → `stwarn-search.out.md`
  - 확정 프레임 셸 토큰 대비(§6): `.omc/design/shell-contrast.mjs` → `shell-contrast.out.md`
  - 글리프 확인(§7): `.omc/design/glyph-test.html` → `glyph-test@1x.png`, `glyph-test@2x.png`
  - 06-viz 차트 색(§11): `.omc/design/viz-check.mjs` → `viz-check.out.md`
  - 07-color-bench 보완 B1·B2(§5-7, §7-4): `.omc/design/bench-fix-check.mjs` → `bench-fix-check.out.md`
- 개정: 05-review.md 지적(B7·B8·Q1·C3·C4·C5·A1), 사용자 결정(▲▼ 손익 전용), 04-wireframe.md 확정판(3depth 삭제 K10 포함), 06-viz.md 그래프 카드, 07-color-bench.md 보완 B1~B3을 반영한 최종판이다. 반영 표는 §8, 운영 적용 diff는 §9, 미결은 §10, 차트 색은 §11이다.
- 기준: WCAG 2.2 SC 1.4.3 본문 4.5:1 · 큰 글씨 3:1 (https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), SC 1.4.11 비텍스트 3:1 (https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html), SC 1.4.1 색만으로 전달 금지 (https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html).
- 색각이상 시뮬레이션: Machado, Oliveira, Fernandes 2009, severity 1.0 (https://www.inf.ufrgs.br/~oliveira/pubs_files/CVD_Simulation/CVD_Simulation.html). 색차는 CIEDE2000 (Sharma 2005, http://www2.ece.rochester.edu/~gsharma/ciede2000/).
  - 판정 기준(관행값, 추측 포함): ΔE00 < 5는 붙어 있으면 사실상 구분이 안 되고, < 10은 혼동 위험이 있다. 범례·라벨 없이 색만으로 구분할 때 적용한다.

---

## 1. 현 구조 요약

| 항목 | 현재 | 근거 |
|---|---|---|
| 값의 출처 | `src/styles/tokens.css` 한 파일. 주석상 "값의 유일한 출처" | tokens.css:1 |
| 라이트 | `:root{…}` | tokens.css:2-35 |
| 다크 | 같은 값을 **두 블록에 복붙**: OS 다크(`prefers-color-scheme` + `data-theme` 없음), `[data-theme="dark"]` | tokens.css:36-62, 63-87 |
| 테마 전환 | `theme` "light"·"dark"·"system". system이면 `data-theme`을 지워 OS를 따른다. **기본값 light** | theme.jsx:10, 45 |
| 손익 방향 | `data-sign` "kr"(상승=적·하락=청, 기본) / "global"(상승=녹·하락=적). 컴포넌트는 `--rise/--fall`만 쓴다 | tokens.css:108-117, theme.jsx:10, 51, Shell.jsx:180 |
| 밀도 | `data-density="ledger"`가 바꾸는 변수 4개(`--radius-xs/sm --sp-4 --fs-sm --lh-sm`)는 `controls.css`(셸 밖)에서만 쓴다. `cl.css` 대시보드에는 **실제로 아무 변화가 없다**(05 A1). 색과는 무관하다 | tokens.css:120-124, 05-review §A1 |
| 호환 별칭 | `--paper`·`--ink-body`·`--ink-muted` 등 → 위 토큰을 가리킴 | tokens.css:90-106 |
| 차트 | 라이브러리 없이 SVG 문자열 생성. 색은 전부 `var(--token)` 또는 토큰 이름 문자열(`"c1"`, `"a-isa"`)로 넘긴다 | charts.js:271, 282, 374, 380; perf-chart.js:37-38, 51, 72; Holdings.jsx:30-32, 95; Dividend.jsx:17 |
| 셸 | 상단 헤더 `.cl-top`(surface + 하단 hair) + 가로 내비 `.cl-nav`. 활성 = accent 글자 + 2px accent 밑줄. 푸터·사이드바 **없음** | Shell.jsx:227-245, cl.css:28-43 |

---

## 2. 토큰 전수표 (토큰명 → 라이트/다크 → 용도 → 사용처)

참조 수는 `src` 전체의 `var(--x` 등장 횟수(스크립트 집계). 동적 참조(`var(--a-${id})` 등)는 별도로 표기했다.

### 2-1. 중립·표면

| 토큰 | 라이트 | 다크 | 용도 | 대표 사용처 (참조 수) |
|---|---|---|---|---|
| --canvas | #F2F6F6 | #0A1214 | 앱 바탕(레벨 0) | cl.css:4, standalone.css:2 (3) |
| --surface | #FFFFFF | #111B1E | 카드·헤더(레벨 1) | cl.css:28, 65 (76) |
| --sunk | #E8EFEF | #0D1619 | 오목 영역(필 트랙·입력·히트맵 빈칸) | cl.css:61, lineage.css:14 (46) |
| --hero / --hero-line | #FFFFFF / #DCE5E4 | #111B1E / #1F2E31 | 홈 히어로 카드. **값이 surface/hair와 같다** | cl.css:66 (1/1) |
| --hair | #DCE5E4 | #1F2E31 | 기본 구분선·카드 테두리 | cl.css:28, 65, 133 (86) |
| --hair-strong | #C1CFCD | #2E4245 | 표 머리 아랫선·강조 구분 | cl.css:132 (46) |
| --ink | #0F2328 | #E6F0EF | 제목·숫자 | cl.css:11, 133 (195) |
| --body | #2F4449 | #BFD0CE | 본문 | cl.css:4 (47) |
| --muted | #56696E | #8EA3A3 | 보조 텍스트·비활성 내비 | cl.css:38, 60, 132 (172) |
| --faint | #8FA1A3 | #56696B | 비활성·장식 선·"확인 불가" 글리프 | alloc.css:86, 106, 115; holdings.css:155, 174; home.css:16; lineage.css:14, 59; Lineage.jsx:19 (10) |
| --ink-wash | rgba(15,35,40,.06) | rgba(230,240,239,.07) | 호버 면 | (1) |
| 그림자 4종 `--trough --shadow-card --shadow-lift --shadow-pop` | 잉크색 알파 | 검정 알파 + 1px 하이라이트 | 깊이 | tokens.css:28-30, 57-59 (12/9/2/8) |
| `--gloss --seg-edge` | 흰 .26 / 내부 테두리 | 흰 .14 | 버튼·막대 광택 | cl.css:307-308 (8/9) |

### 2-2. 브랜드 강조

| 토큰 | 라이트 | 다크 | 용도 | 대표 사용처 (참조 수) |
|---|---|---|---|---|
| --accent | #0F766E | #2DD4BF | 활성 내비·탭·필·버튼·링크·포커스·입금 선·배당 막대 | cl.css:7, 15, 41-42, 64, 126; charts.js:179-181, 380; Ledger.jsx:123, 130 (**102**) |
| --accent-hover | #0B5F58 | #5EEAD4 | 호버·막대 그라디언트 윗부분 | charts.js:306 (4) |
| --accent-wash | #E3F3F0 | #0F2A28 | 선택 행·칩 면 | (17) |
| --accent-soft | #9FD3CB | #1F5A53 | 포커스 외곽선·링크 밑줄 + **입금액 시리즈(데이터)** | cl.css:53, 160, 174, 283; home.css:44, 66; Home.jsx:184 (10) |
| --on-accent | #FFFFFF | #04201D | accent 위 글자 | cl.css:64, 715 (8) |

### 2-3. 의미색(손익·품질·상태)

| 토큰 | 라이트 | 다크 | 용도 | 대표 사용처 |
|---|---|---|---|---|
| --red / --blue / --green (+ -wash .14/.20) | #C8213A / #1F5FCC / #2A7330 | #FF6B79 / #6CA5FF / #6CD27A | 원시 손익 색. 직접 참조는 설정 미리보기뿐 | tokens.css:7-8; Shell.jsx:180 |
| --rise / --fall (+ -wash) | kr: red / blue · global: green / red | 같음 | 손익 방향(컴포넌트 계약) | perf-chart.js:37-38, 42; trend.css:8-9; PriceDrawer.jsx:190-193; charts.js:107 (30/31) |
| --q-ok | #2A7330 (**= --green**) | #6CD27A (**= --green**) | 데이터 품질 정상 | Lineage.jsx:14, Shell.jsx:149 (4) |
| --q-part (+wash) | #8C5A00 | #EBB04A | 품질 부분·지연·재산정 | cl.css:52, 88, 104, 127-128, 352, 392-393, 415, 550; Ledger.jsx:77, 79; Lineage.jsx:15-16 (17) |
| --q-bad (+wash) | #B8243F | #FF7A92 | 실패 | cl.css:353, 548; Lineage.jsx:17; Shell.jsx:149 (10) |
| --st-warn (+wash, on-) | #B04430 | #EE8857 | 목표 범위 밖·주의 | alloc.css:28, 53, 56-57, 100; cl.css:155, 257, 414 (10) |

### 2-4. 데이터 시각화 범주

| 토큰 | 라이트 | 다크 | 용도 | 사용처 |
|---|---|---|---|---|
| --c1…--c6 | #5E4DB2 #96620F #5A6B78 #94457F #5F7020 #7A6A58 | #A497F0 #E3A84A #9AABB8 #D98BC4 #B5C66A #C4B5A2 | 범용 범주. 실제로는 자산종류 4색(c1·c4·c6·c5)과 통화 2색(c3·c2)으로만 쓰인다 | Holdings.jsx:30-32, 95-97, 337 |
| --on-cat | #FFFFFF | #0A1214 | 도넛 % 라벨 | Holdings.jsx:95 |
| --a-invest·crypto·cash·isa·pension·retire | #3A9EC8 #944E21 #A79139 #0B764D #9D82CC #924666 | #6ECEFA #B46B40 #D7C06A #389469 #CCB1FE #B36383 | 계좌 묶음 | parts.jsx:167(동적), Holdings.jsx:359, 379; Dividend.jsx:17, 52; charts.js:271, 282, 319 |
| --a-pension-credit·pension-non·irp·dc | 별칭/#3B4D8F/별칭/#B879B2 | …/#7288CF/…/#DF9ED9 | 세부 유형 | parts.jsx:13 |
| --on-a-* (10개) | 흰/잉크 | #0A1214 | a-* 위 글자 | **참조 없음(죽은 토큰)** |
| --l-free·cond·lock | #003540 #376C79 #72A8B6 | #9ED5E3 #72A8B6 #3F7582 | 유동성 3단 | Holdings.jsx:360, cl.css:218-221 |
| --on-l-* (3개) | | | | **참조 없음** |
| --g-market·account·dividend (+ -bg), --edge | #33607E #503E64 #71543A / 연한 면 / #7F9291 | #9BC4E1 #A18FB7 #DFBDA0 / 어두운 면 / #5F7779 | 데이터 계보(Lineage) 그룹·연결선 | Lineage.jsx:44-45; lineage.css:65, 71, 73, 172 |

### 2-5. tokens.css 밖에서 정의·하드코딩된 색 (누수)

| 위치 | 값 | 문제 |
|---|---|---|
| cl.css:139-141 | `--row-alt` = ink 3.5%/6% mix, **다크 셀렉터 3벌을 이 파일에서 다시 씀** | 테마 정의가 두 곳으로 갈라짐 |
| cl.css:644-646 | `--accent-area` = accent 14%/20% mix, 같은 3벌 패턴 | 위와 같음 |
| cl.css:384, 668; data.css:31; holdings.css:62 | `rgba(0,0,0,.36)` 스크림 4곳 | 같은 값 4벌, 토큰 없음 |
| cl.css:309, 310, 572 | `rgba(15,35,40,.18~.22)` drop-shadow | 라이트 잉크색 고정. 다크에서도 같은 값 |
| cl.css:192, 307, 311, 373 | `rgba(0,0,0,.06/.18/.2/.3)` | 그림자 값이 흩어짐 |
| charts.js:306 | `stop-color:#fff` 광택 그라디언트 | `--gloss`가 있는데 안 씀 |
| Donut.jsx:88 | `onColor` 기본값 `"#fff"` | 다크 accent 위에 쓰면 1.86:1(아래 §3-2). 현재 유일한 호출부(Holdings.jsx:95)는 `--on-cat`을 넘겨서 **잠재 결함** |
| Dividend.jsx:171 | 히트맵 `color-mix(var(--ink) 4~16%)` 인라인 | 컴포넌트 안에서 색 공식 결정 |
| cl.css:218-221, 313, 317, 570; lineage.css:67-68, 172; trend.css:8-9; alloc.css:105; home.css:96 | `color-mix(… N%)` 비율 산재 | 원시값은 토큰이지만 비율이 하드코딩 |
| cl.css:313, lineage.css:65 | `--c`, `--gb`, `--gk` | 인라인 style로 주입하는 지역 변수(정상). 이름만 규약 밖 |

---

## 3. 정량 평가 (스크립트 결과)

### 3-1. 텍스트 대비 (WCAG AA 4.5 / 큰 글씨 3.0)

| 전경 | L:surface | L:canvas | L:sunk | D:surface | D:canvas | D:sunk | 판정 |
|---|---|---|---|---|---|---|---|
| --ink | 16.26 | 14.94 | 13.96 | 15.07 | 16.29 | 15.77 | AAA |
| --body | 10.27 | 9.44 | 8.82 | 10.95 | 11.83 | 11.46 | AAA |
| --muted | 5.77 | 5.30 | **4.95** | 6.60 | 7.14 | 6.91 | AA (sunk 위는 아슬) |
| --faint | **2.69** | **2.47** | **2.31** | **3.03** | 3.27 | 3.17 | 글자로는 불합격. 비텍스트로도 라이트 불합격 |
| --accent | 5.47 | 5.03 | 4.70 | 9.41 | 10.17 | 9.84 | AA |
| --red / --blue | 5.62 / 5.89 | 5.16 / 5.41 | 4.83 / 5.05 | 6.36 / 7.06 | | | AA |
| --q-part / --q-bad / --st-warn | 5.87 / 6.25 / 5.65 | | | 9.04 / 7.05 / 6.92 | | | AA |

- `--faint`가 글자에 쓰이는 곳: Lineage.jsx:19("확인 불가" 글리프), home.css:16, lineage.css:14, 59. alloc.css:86은 disabled 버튼이라 WCAG 예외다.

### 3-2. 채움 위 글자 (on-*)

모두 4.5 이상이다(최저 라이트 `--on-a-dc` 4.97, 다크 `--on-a-retire` 4.53). 예외는 하나다.
- `#fff`(Donut.jsx:88 기본값) / 다크 `--accent` = **1.86**. 지금은 호출부가 `--on-cat`을 넘겨서 드러나지 않는다.

### 3-3. 비텍스트: 차트 시리즈·경계 대 surface (3:1)

| 토큰 | 라이트 | 다크 | 비고 |
|---|---|---|---|
| --c1…c6 | 5.18~6.60 | 6.89~9.38 | 통과 |
| --a-invest / --a-cash / --a-pension / --a-dc | **3.04 / 3.11 / 3.23 / 3.27** | 8.36~9.90 | 라이트는 겨우 통과 |
| --a-crypto / --a-retire / --a-isa | 6.23 / 6.38 / 5.66 | **4.27 / 4.19 / 4.68** | 다크에서 밝기 순서가 뒤집힘(§3-5) |
| --l-lock | **2.63** | 3.40 | 라이트 불합격 |
| --accent-soft (입금액 막대) | **1.66** | **2.21** | 양쪽 불합격. 데이터 시리즈로 쓰면 안 되는 값 |
| --hair / --hair-strong | 1.28 / 1.61 | 1.25 / 1.65 | 장식 구분선이라 3:1 대상 아님. 카드 경계로는 약함 |
| --edge | 3.27 | 3.67 | 통과 |

### 3-4. 표면층(elevation) 구분

| 쌍 | L 대비 | L ΔE00 | D 대비 | D ΔE00 |
|---|---|---|---|---|
| canvas / surface | 1.09 | 2.78 | 1.08 | 3.18 |
| sunk / surface | 1.17 | 4.86 | 1.05 | **1.80** |
| sunk / canvas | 1.07 | 2.09 | 1.03 | 1.56 |
| accent-wash / surface | 1.14 | 7.94 | 1.15 | 8.69 |

- 다크의 `--sunk`는 surface와 거의 구분되지 않는다(ΔE 1.80, 라이트는 4.86). 필 트랙·입력칸이 다크에서 묻힌다.
- 레벨 2(팝오버·드로어·사이드바용 '떠 있는 면') 토큰이 없다. 지금은 surface에 `--shadow-pop`을 얹어서 처리한다. 다크에서는 그림자가 잘 안 보여 `0 0 0 1px #2E4245` 링으로 보완하고 있다(tokens.css:59).

### 3-5. 색각이상 시뮬레이션: 함께 쓰이는 집합 안의 최소 ΔE00

| 집합 | 모드 | 정상 | 적색맹 | 녹색맹 | 청색맹 | 녹색맹 최악 쌍 |
|---|---|---|---|---|---|---|
| 계좌 a-* 6색 | L | 26.44 | 5.84 | **0.48** | 4.99 | a-invest ~ a-pension |
| 계좌 a-* 6색 | D | 26.50 | 5.16 | **0.40** | 4.69 | a-invest ~ a-pension |
| 배당 스택 4색 (Dividend.jsx:17) | L | 26.44 | 5.84 | **0.48** | 19.28 | a-invest ~ a-pension (**막대에서 인접**) |
| 보유 자산종류 4색 c1·c4·c6·c5 (Holdings.jsx:30) | L | 18.13 | 9.72 | 11.93 | 14.74 | |
| 범주 c1–c6 전체 | L | 11.94 | 1.88 | 2.59 | 8.45 | c3 ~ c4 (단, 6색이 함께 쓰이는 화면은 없다) |
| 손익 red / blue | L | 41.82 | 41.23 | 54.00 | 63.92 | 우수 |
| 상승(red) vs 경고(st-warn)·실패(q-bad) | L | **4.06** | 4.20 | **1.70** | 3.70 | red ~ st-warn |
| 상승 vs 경고·실패 | D | 5.40 | 7.89 | 5.52 | 4.16 | red ~ q-bad |

- tokens.css:15의 주석은 "색각 이상에서도 이웃 구분"이라고 하지만, 배당 '전체' 스택에서 위탁(a-invest)과 연금저축(a-pension)이 바로 붙어 있고 녹색맹 ΔE가 0.48이다. 사실상 같은 색이다. 범례 글자가 있어 1.4.1 위반까지는 아니다(Dividend.jsx:52). 하지만 막대 조각만 보고는 구분할 수 없다.

### 3-6. 다크 동등성 (같은 토큰의 surface 대비비, 라이트 → 다크)

| 토큰 | 라이트 | 다크 | Δ |
|---|---|---|---|
| --accent | 5.47 | 9.41 | **+3.93** |
| --q-part | 5.87 | 9.04 | +3.17 |
| --c3 | 5.51 | 7.41 | +1.90 |
| --ink | 16.26 | 15.07 | −1.19 |
| --a-isa | 5.66 | 4.68 | −0.98 |

- 다크에서 accent가 거의 2배 밝게 튄다. accent를 102곳에서 쓰기 때문에 다크에서 강조색 과다가 더 심해진다.
- 계좌색은 다크에서 밝기 순서가 뒤집힌다. 라이트에서 가장 연한 invest·cash·pension이 다크에서는 가장 밝고, 라이트에서 진한 crypto·isa·retire는 다크에서 가장 어둡다. 의도된 '두 단 교대'는 유지되지만, 같은 계좌의 '무게감'이 테마에 따라 바뀐다.

---

## 4. 평가표

| # | 항목 | 현재 상태 | 점수 | 근거 | 개선안 |
|---|---|---|---|---|---|
| 1 | 본문·제목 텍스트 대비 | ink·body·muted 모두 AA 이상 | **5** | §3-1 | 유지 |
| 2 | 보조·약한 텍스트 | `--faint` 2.31~2.69(라이트), 글자에도 쓰임. muted/sunk 4.95로 아슬 | **2** | §3-1, Lineage.jsx:19, home.css:16 | faint 라이트 #7A8D90(3.48)·다크 #64787B(3.76). 글자는 muted 이상만 쓰고 faint는 비텍스트·disabled로 한정 |
| 3 | 손익 색 관례 | 기본 kr(상승=적·하락=청), global 전환 지원, 컴포넌트는 rise/fall만 참조 | **5** | tokens.css:108-117, theme.jsx:10 | 유지. 관례 근거는 국내 HTS/MTS의 통상 표기(외부 URL 미확인, 일반 관례로 표기) |
| 4 | 손익 vs 상태색 충돌 | 상승 red ↔ st-warn 정상 ΔE 4.06, 녹색맹 1.70. red ↔ q-bad 4.06. global 모드에서는 rise=green=q-ok(값 동일). 1차 제안 #B4530F는 적색맹에서 q-part와 1.51로 새 충돌(05 B7). 실패 표식이 손익과 같은 ▲ | **2** | §3-5, tokens.css:7, 9, 12; Lineage.jsx:17; 05-review §B7 | st-warn을 **#8A3208**로 옮긴다(최소 ΔE 7.4, sunk 7.10). ▲▼는 손익 전용, 실패는 ✖(§7) |
| 5 | 범주색 구분성(CVD) | 자산종류 4색은 양호(최소 8.3). 계좌 6색은 녹색맹 0.48 | **2** | §3-5 | a-pension 라이트 #7B5FB5·다크 #A88AE6 → 녹색맹 최소 9.6/9.4. on-a-pension 라이트는 #FFFFFF로 |
| 6 | 데이터 시리즈 비텍스트 대비 | accent-soft 입금 막대 1.66/2.21, l-lock 2.63 | **2** | §3-3, home.css:44, 66 | `--series-deposit` 신설(라이트 #4C9E91 3.18 / 다크 #2A7A70 3.43). l-lock 라이트 #649AA8(3.12). accent-soft는 포커스·밑줄 전용 |
| 7 | 다크모드 동등성 | 위계는 유지. accent +3.9, sunk가 묻힘(ΔE 1.80), 다크 블록 2벌 복붙 | **3** | §3-4, §3-6, tokens.css:36-87 | 다크 sunk #081012(ΔE 3.70). 다크 블록 중복은 `@media`+`[data-theme=dark]` 셀렉터 병합으로 해소(구현 단계) |
| 8 | 표면층(elevation) 체계 | canvas·surface·sunk 3단 + hero(surface와 같은 값). 레벨 2(떠 있는 면) 없음. 셸 전용 토큰 없음 | **3** | tokens.css:3, 6; cl.css:28, 65-66 | §5의 surface-0/1/2·sunk + side/head/foot/card 컴포넌트 토큰 |
| 9 | 토큰 계층 | primitive와 semantic이 한 층에 섞임(`--red`가 원시이면서 의미). component 층은 `--rise/--fall`, 호환 별칭만 있음. 죽은 토큰 13개(on-a-*·on-l-*) | **3** | tokens.css:7, 19-22, 108-117; 스크립트 "참조 없음" | §5 3층 맵. 죽은 토큰은 지우지 말고 '예약'으로 표시(라벨을 막대 안에 넣는 재설계 때 필요할 수 있음, 추측) |
| 10 | 하드코딩 누수 | hex 3곳(#fff), rgba 13곳, 다크 셀렉터 재정의 2묶음(cl.css) | **3** | §2-5 | `--scrim`, `--drop-*`, `--row-alt`, `--accent-area`를 tokens.css로 옮김. charts.js:306은 `--gloss` 사용 |
| 11 | 강조색 절제 | accent 102회 참조: 내비 활성·탭 활성·필 채움·버튼·링크·입금 선·배당 막대·입출금 점 | **3** | 참조 집계, cl.css:41-42, 64, 126; charts.js:181; Dividend.jsx:53; Ledger.jsx:123 | 사이드바 전환 때 '활성 위치'는 accent-wash 면 + 3px 표시선으로 강도를 낮춤. 데이터 시리즈의 accent는 `--series-*`로 분리(값은 같게 시작) |
| 12 | 장시간 열람 피로 | 저채도 청록 회색 중립(canvas #F2F6F6), 순백·순흑 바탕 회피, 다크도 #0A1214 | **4** | tokens.css:3, 38 | 유지. 다크 accent는 채도가 높음(#2DD4BF). 면적이 큰 곳만 낮추는 안은 07 B1에서 `--accent-fill`(다크 #1FB5A3)로 확정했다(§5-7) |
| 13 | 정보 밀도 대응 | ledger 밀도 스킨, 짝수 행 면(--row-alt), 표 머리선 hair-strong | **4** | tokens.css:120-124; cl.css:132, 139-144 | 유지. hair 1.28:1은 촘촘한 표에서 약함. 표 안에서는 hair-strong 사용을 권장 |
| 14 | 색 외 단서 병행 | 품질은 ●◐▲○— 글리프, 경고는 "모양·글자와 함께만" 규칙 | **4** | Lineage.jsx:14-19, Shell.jsx:149, tokens.css:11 | 유지. 손익도 +/− 부호를 항상 병기하는지 IA 단계에서 확인 필요(미확인) |

**종합**: 평균 3.3/5. 아이덴티티(청록 accent + 청록 회색 중립 + kr 손익)는 잘 잡혀 있다. 감점은 다섯 곳에 몰려 있다: 약한 회색(faint), 계좌 한 색(a-pension), 경고 주황의 위치(st-warn), 입금 시리즈(accent-soft), 다크 sunk.

---

## 5. 설계안: 아이덴티티 유지 + 최소 변경

### 5-1. 원칙
1. **값을 바꾸는 semantic 토큰은 9개**다. 라이트 6개(`faint`·`st-warn`·`st-warn-wash`·`a-pension`·`on-a-pension`·`l-lock`)와 다크 3개(`faint`·`sunk`·`a-pension`)다. 신규 semantic은 `on-q-bad`·`series-deposit`·`surface-2`·`tooltip-*`다. 나머지는 별칭(component) 추가뿐이라 기존 컴포넌트 참조는 깨지지 않는다.
2. 3층으로 나눈다.
   - **primitive**: 지금 hex 값. 이름만 붙이고 값은 그대로 둔다. 파일 분리는 구현 단계로 미룬다.
   - **semantic**: `--canvas --ink --accent --rise --q-*` 등 기존 이름을 유지한다.
   - **component**: 셸(side/rail/head/foot/chip)·카드·차트 시리즈·오버레이. 이번에 신설한다.
3. 확정 프레임: 좌측 패널 240(펼침) / 56(레일), 헤더 56(부제에 기준일 텍스트), footer 상태바 32(04-wireframe.md, 05 Q1=B).

### 5-2. 표면층(elevation) 맵

| 레벨 | 토큰 | 라이트 | 다크 | 쓰임 |
|---|---|---|---|---|
| sunk | --surface-sunk → `--sunk` | #E8EFEF | **#081012** (변경) | 필 트랙·입력·P2 찾기 버튼·중립 칩·[샘플] 태그·스켈레톤 |
| 0 | --surface-0 → `--canvas` | #F2F6F6 | #0A1214 | 본문 작업 영역 바탕 |
| 1 | --surface-1 → `--surface` | #FFFFFF | #111B1E | 카드, 좌측 패널, 헤더, **footer 상태바** |
| 2 | --surface-2 (신규) | #FFFFFF + `--shadow-pop` | **#18262A** | 오른쪽 오버레이 480(종목 드로어 X-01, 노드 상세 L-05)·O1 찾기 모달·O3 표시 설정·O4 신뢰 상세 팝오버, 레일 툴팁(다크) |

- 다크의 레벨 2는 그림자 대신 밝아지는 면으로 높이를 표현한다. Material 3의 tonal elevation 방식이다(https://m3.material.io/styles/elevation/applying-elevation, URL 접속은 확인하지 않음). #18262A는 surface와 ΔE 3.60이고, 그 위 ink 13.39·muted 5.87이다.
- 패널·헤더·footer를 모두 surface-1로 둔다. 그러면 본문(canvas)을 'ㄷ자 크롬'이 감싸는 모양이 된다. 현재 헤더(cl.css:28 surface + hair)의 처리를 그대로 확장한 것이라 아이덴티티 변화가 가장 작다.
- **footer는 1차안의 canvas에서 surface-1로 바꿨다(05 A4).** canvas로 두면 본문과 면이 구분되지 않아(ΔE 0) 기준일이 가장 약한 위계로 밀려난다.
- 1차안 비고 중 "헤더: 기준일·검색", "surface-2: 시트"는 04 확정 전 가정이었다(05 C3). 헤더의 기준일은 부제 텍스트로 남고 검색은 패널 상단(04 K8)으로 갔다. 시트는 오른쪽 오버레이로 대체됐다.

### 5-3. 토큰 맵 (3층) — 04 확정판 대조 후 최종

**Primitive** (값 고정, 이름만 부여. 예시이며 전수 목록은 §2):

```
teal:   --p-teal-900 #0B5F58  --p-teal-700 #0F766E  --p-teal-300 #9FD3CB  --p-teal-50 #E3F3F0   (dark: #5EEAD4 #2DD4BF #1F5A53 #0F2A28)
slate:  --p-slate-950 #0F2328 --p-slate-800 #2F4449 --p-slate-600 #56696E --p-slate-400 #7A8D90* --p-slate-200 #C1CFCD --p-slate-100 #DCE5E4 --p-slate-50 #E8EFEF --p-slate-25 #F2F6F6 --p-white #FFFFFF
red/blue/green, amber(#8C5A00), rust(#8A3208*), crimson(#B8243F), cat(c1–c6), acct(a-*), liq(l-*), lineage(g-*)
* = 이번에 바뀌는 값
```

**Semantic** (기존 이름 유지): `--canvas --surface --sunk --hair --hair-strong --ink --body --muted --faint --accent(-hover/-wash/-soft) --on-accent --rise --fall(-wash) --q-ok --q-part --q-bad --st-warn --c1…c6 --a-* --l-* --g-*`. 신규 semantic은 `--on-q-bad`, `--series-deposit`, `--surface-2`, `--tooltip-*`다.

**Component** — 04-wireframe.md 확정판 슬롯과 1:1 대조했다(셸 대비 실측은 §6).

| 슬롯 (04) | 토큰 | 값 | 쓰임 · 04 근거 |
|---|---|---|---|
| 표면 | --surface-0 / -1 / -2 / -sunk | canvas / surface / (L) surface · (D) #18262A / sunk | §5-2 |
| 패널 공통 | --side-bg / --side-line | surface-1 / hair | 240 펼침·56 레일 공통 면, 오른쪽 경계선 (04 §2.3) |
| P1 브랜드 | --side-brand-fg | ink | 로고·서비스명 |
| P1 [샘플] | --tag-sample-bg / --tag-sample-fg | sunk / body | **조건부 변형**(VITE_SAMPLE). 운영 빌드에서는 렌더하지 않는다. footer F-R 고지 태그와 같은 토큰 (04 §2.8) |
| P2 찾기 | --side-find-bg / --side-find-fg / --side-find-line | sunk / muted / hair-strong | 입력형 버튼 + `⌘K` (04 K8). 레일에서는 아이콘만(rail-icon) |
| P3 그룹 라벨 | --side-group-label | muted | 개요·포트폴리오·계획·데이터 4개. faint는 쓰지 않는다 |
| P3 2depth | --side-fg / --side-fg-hover / --side-item-hover | muted / ink / ink-wash | 13화면(쏠림 점검은 포트폴리오, 계획 4화면) |
| P3 2depth 활성 | --side-fg-active / --side-item-active / --side-indicator | accent / accent-wash / accent | 글자 + 면 + 왼쪽 3px |
| P3 배지 | --side-badge-warn-bg / -fg | st-warn / on-st-warn | **목표 대비** `◆ n`(범위 밖 묶음 수) (04 §2.3, K1b) |
| | --side-badge-bad-bg / -fg / -line | **transparent / q-bad / q-bad** (외곽선형, §12-7) | **흐름** `✖ n`(실패 노드 수) (04 §3 흐름). 빨강 채움 면을 쓰지 않는다 |
| 레일 56 | --side-badge-dot-warn / --side-badge-dot-bad / --side-badge-dot-ring | st-warn / q-bad / side-bg | 숫자 대신 아이콘 우상단 표식(◆/✖ 모양). 04 §2.3이 넘긴 이름 `--side-badge-dot`에 맞췄다(1차안의 `--rail-dot-*` 폐기) |
| 레일 56 | --rail-icon / --rail-icon-active | muted / accent(면 side-item-active) | 아이콘 13개 중 7개는 신규 필요(§10, 04 R5) |
| 툴팁(한 벌) | --tooltip-bg / --tooltip-fg / --tooltip-label / --tooltip-note / --tooltip-line / --tooltip-shadow | surface-2 / ink / muted / body / (L) hair · (D) hair-strong / shadow-pop | 레일 이름 툴팁과 차트 데이터 툴팁 `.cl-tip`(cl.css:93-98, 312)이 **같은 토큰**을 쓴다. 1차안의 라이트 반전(ink 면)은 폐기했다. 현행 `.cl-tip`이 이미 surface + shadow-pop + hair라 그 값을 토큰으로 올린 것이고, 다크만 surface-2로 한 단 떠 보인다 |
| P4·P5 | (P3 2depth 토큰 재사용) | | 표시 설정·계정 행 |
| 헤더 56 | --head-bg / --head-line | surface-1 / hair | 본문 열 위 sticky |
| H-L | --head-crumb / --head-title | muted / ink | 그룹 경로 / 제목 |
| H-L 기준일 | --head-asof | **body** | `MM/DD 종가`, 클릭 없음 (04 K1, 05 Q1=B) |
| H-L 부제 | --head-sub | muted | 화면 고유 요약 1개 (A-12·M-05·L-07 등). 1차안은 head-sub를 기준일에 썼으나 04에서 둘이 분리되어 나눴다 |
| 로딩 | --skeleton | sunk | 헤더 기준일·footer F-L 스켈레톤 (04 §2.9) |
| footer 32 | --foot-bg / --foot-line | surface-1 / hair | 본문 열 폭만 차지 (04 §2.2) |
| F-L | --foot-fg-strong | ink | `정상` / `주의 n`. 유일한 O4 트리거 (04 K13) |
| F-L 상태 점 | --foot-dot-ok / --foot-dot-part / --foot-dot-bad | q-ok ● / q-part ◐ / q-bad ✖ | 1차안 `--chip-ok-fg`를 이것으로 대체 |
| F-C 칩(높이 20) | --chip-neutral-bg / -fg | sunk / body | 휴장 · 갱신 중 |
| | --chip-part-bg / -fg | q-part-wash / q-part | `◐ 재산정 n` · `◐ 환율 지연` · `◐ 배당 지연` |
| F-R | --foot-fg | muted | 집계 시각 |
| F-R [제안] | --chip-bad-bg / -fg / -line | **transparent / q-bad / q-bad** (외곽선형, §12-7) | `✖ 확인 실패 hh:mm` (`/data-health` 폴링 실패, 04 §2.5 [제안]) |
| F-R [샘플] | --tag-sample-* | (위와 같음) | 조건부 고지 태그 |
| 카드 | --card-bg / --card-line / --card-shadow / --card-row-alt | surface-1 / hair / **none** / row-alt | 카드는 hair 테두리로만 나뉜다(§5-6 규칙 1). `--shadow-card`는 기존 화면 호환용으로 남고, 새 카드에는 쓰지 않는다(12-home-review D-7) |
| | --card-hero-bg / --card-hero-line | surface / hair | `--hero*` 대체(값 같음) |
| 차트 | --series-primary / --series-deposit / --series-area / --series-gloss | accent / (L) #4C9E91 · (D) #2A7A70 / accent-area / gloss | |
| 오버레이 | --scrim | rgba(0,0,0,.36) | O1 찾기 모달 640 뒤 |
| | --drop-sm / --drop-md | (L) rgba(15,35,40,.22/.2) · (D) rgba(0,0,0,.5) | |
| 포커스 | --focus-ring / --focus-halo | accent / accent-soft | |
| 큰 채움 면 | --accent-fill | (L) accent · (D) #1FB5A3 | 약 24×24 초과 accent 채움 전용(§5-7, 07 B1). 글자·선·링은 --accent |

**1차·2차안에서 뺀 토큰**(04 확정판에 해당 슬롯이 없다): `--side-badge-bg/-fg`(중립 배지 없음), `--chip-warn-*`(범위 밖은 footer가 아니라 패널 배지·목표 대비 본문에만, 04 K1b), `--chip-ok-fg`(→ `--foot-dot-ok`), `--rail-dot-*`(→ `--side-badge-dot-*`), `--head-fg`(→ `--head-title`), **`--side-anchor-fg/-fg-active/-indicator`(04 K10에서 3depth 삭제)**.

### 5-4. 바뀌는 토큰 diff

§9 '운영 적용 diff' 한 블록으로 통합했다. 이 절의 이전 diff는 폐기한다(이름이 바뀐 토큰이 있어 두 곳에 두면 어긋난다).

### 5-5. 제안값 검증 (`node .omc/design/color-audit.mjs --proposal`, `stwarn-search.mjs`)

| 지표 | 현재 | 1차안 | 확정 |
|---|---|---|---|
| --faint 대 surface (L / D) | 2.69 / 3.03 | 3.48 / 3.76 | 같음 |
| --l-lock 대 surface (L) | 2.63 | 3.12 | 같음 |
| 입금 시리즈 대 surface (L / D) | 1.66 / 2.21 | 3.18 / 3.43 | 같음 |
| 계좌 6색 녹색맹 최소 ΔE (L / D) | 0.48 / 0.40 | 9.61 / 9.41 | 같음 |
| 다크 sunk / surface ΔE | 1.80 | 3.70 | 같음 |
| --st-warn 대 surface / canvas / sunk (L) | 5.65 / 5.19 / 4.85 | 5.02 / 4.61 / **4.31** | **8.27 / 7.59 / 7.10** |
| st-warn ↔ red ΔE 정상/적색맹/녹색맹 (L) | 9.3 / 6.4 / **1.7** | 20.7 / 15.0 / 6.0 | 18.3 / 11.4 / 11.5 |
| st-warn ↔ q-part (L) | 21.8 / 8.1 / 4.7 | 13.3 / **1.5** / 5.7 | 17.4 / 10.1 / 7.4 |
| st-warn ↔ q-bad (L) | 11.0 / 10.5 / 4.2 | 22.9 / 18.8 / 10.0 | 18.5 / 14.3 / 9.7 |
| st-warn ↔ q-part (D, 값 유지 #EE8857) | 19.4 / 11.1 / 6.8 | — | 같음 |
| 상승 vs 경고·실패 최소 ΔE 녹색맹 (L) | 1.70 (red~st-warn) | 4.45 (red~q-bad) | 4.45 (red~q-bad, st-warn은 더 이상 최악 쌍이 아님) |

**st-warn 선정 과정** (stwarn-search.mjs):
- 색상 제약 없이 탐색하면 #000028 같은 남색이 최적으로 나온다. 경고로 읽히지 않으므로 기각했다.
- 경고 의미를 지키려고 LCh 색상각 25–75°, 채도 ≥ 45로 묶었다. 그 안에서 red·q-part·q-bad 세 색은 L* 43~45로 명도가 거의 같다. 적색맹·녹색맹에서는 이 난색들이 명도 차이로만 갈린다. 그래서 **sunk AA(4.5)를 지키면서 이 셋과 다 떨어지려면 더 어두워지는 방향밖에 없다.**
- L* 28 #782804는 모든 쌍에서 ΔE ≥ 11.9다. 하지만 갈색에 가까워 '경고'로 읽히는 힘이 약하다(주관 판단).
- L* 33 **#8A3208**은 최소 7.4(q-part, 녹색맹)이고 오렌지 기운이 남는다. 이 값을 택했다. 10 미만으로 남는 쌍(q-part·q-bad 녹색맹 7.4·9.7)은 §7 글리프 규칙으로 보완한다.
- 다크 #EE8857은 q-part 적색맹 11.1로 05가 지적한 충돌이 없다. 그래서 유지한다(녹색맹 6.8은 글리프로 보완).

남은 위험:
- **상승 red와 실패 q-bad**(정상 ΔE 4.06)는 바꾸지 않았다. 손익 색은 불변이라는 조건 때문이다. ✖ 글리프(§7)로 실패를 손익 ▲와 모양부터 갈라 막는다.
- 계좌 6색 청색맹 최소 ΔE 4.99/4.69(a-isa~a-retire)는 그대로다. 청색맹은 드물다(일반 통계 약 0.01%, 출처 미첨부).
- global 모드(상승=녹)에서는 `--rise`와 `--q-ok`가 같은 값이 된다. 2단계 과제로 둔다.

### 5-6. 셸 색 규칙 (와이어프레임에 넘기는 제약)
1. 크롬(패널·헤더·footer)은 surface-1, 작업 영역은 surface-0, 카드는 surface-1 + hair 테두리다. **카드에 그림자를 쓰지 않는다**(`--card-shadow: none`). 떠 있는 면(툴팁·팝오버·오버레이)만 `--shadow-pop`을 쓴다. 크롬은 hair 선으로만 본문과 나뉜다.
2. 패널 2depth 활성은 accent 글자 + accent-wash 면 + 왼쪽 3px 선이다. 패널에는 3depth가 없다(04 K10). 채운 accent 버튼은 페이지당 1개(주 행동)로 제한한다.
3. **(최종)** 패널 안에서 색은 두 가지만 허용한다.
   - 활성 위치를 나타내는 accent.
   - 상태 배지 2종: 목표 대비 = st-warn `◆ n`, 흐름 = q-bad `✖ n`. 반드시 숫자와 모양을 함께 쓴다.
   - q-part(주의·지연)는 패널에 두지 않고 footer로 보낸다. 손익 색(rise/fall)과 ▲▼는 패널에 쓰지 않는다.
   - 레일에서는 숫자 대신 표식(◆/✖)만 쓰고 툴팁으로 이름과 숫자를 보충한다.
   - [샘플] 태그는 중립색(sunk/body)으로만 쓴다. 운영에서는 슬롯이 사라진다.
4. footer는 surface-1 면을 쓴다. F-L의 `정상`·`주의 n`은 ink이고, 상태 점은 ●/◐/✖이다. F-C 칩은 wash 면 + 의미색 글자 + 글리프다. F-R 집계 시각은 muted다.
   - **F-L의 O4 열림 표시는 ▲ 글자가 아니라 SVG 셰브런 아이콘으로 그린다.** ▲는 손익 전용이다.
5. 상태의 층별 역할(04 K1b): 전역 = footer, 할 일 = 홈 점검 띠, 고칠 위치 = 패널 배지, 국소 = 카드 품질 표식. 강조 강도는 패널 배지(채움) > footer 칩(wash) > 카드 표식(글리프만) 순이다.
6. **유채색 면적 상한 (07 B3)**: 화면당 유채색 픽셀(강조 + 손익 + 상태)은 **약 3% 이하**로 둔다. 채운 accent 버튼은 페이지당 1개다(규칙 2).
   - 측정 방법은 07-color-bench.md §2-3을 따른다. 화면 캡처(1440폭)를 2px 간격으로 샘플링하고, HSV 채도 > 0.45이면서 명도 > 0.3인 픽셀의 비율을 잰다.
   - 기준값: 현 목업은 라이트 1.98%, 다크 2.69%다. 레퍼런스 실사용은 1.1~3.4%다(07 §2-3).
   - 비주얼 QA 체크 항목으로 쓴다. 3%를 넘는 화면은 다음 순서로 줄인다.
     1. 큰 accent 채움 면을 wash나 외곽선으로 바꾼다.
     2. 상태 칩을 글리프 단독으로 바꾼다.
     3. 차트 면은 손익 의미 쪽에만 남긴다.
   - **측정 제외(사용자 결정, 2026-12-16)**: 색 자체가 데이터를 인코딩하는 그래프는 측정 대상에서 뺀다. H-05 등락 트리맵이 해당하고, 앞으로 O-03 '지도'처럼 칸 색이 값인 그래프도 같다.
     - 측정법: 해당 그래프 **카드 사각형 전체**(머리·범례 포함)를 샘플링에서 뺀다. 분모와 분자 모두에서 뺀다. 나머지 화면에 같은 판정식(채도 > 0.45 · 명도 > 0.3, 2px 간격)을 적용한다.
     - 판정 기준 3%는 '제외 후' 수치에 건다. 제외 전 수치는 참고로 함께 적는다.
     - 손익 막대(H-04 4행·P-03f 발산 막대), 선, 배지·칩은 제외하지 않는다. 색이 값의 방향만 나타내고 크기는 길이·위치·숫자가 전달하기 때문이다.
     - 제외된 그래프는 자체 규칙을 따른다. 트리맵은 모든 칸을 등락률 단계색(`--div-rise/fall-1…4`)으로 같은 규칙으로 칠하고, 상위 5는 이중 테두리와 세 줄 표기로만 구분한다(§11-1, 사용자 결정 D-5·D-6).

### 5-7. 큰 채움 면 전용 `--accent-fill` (07 B1)

다크 accent #2DD4BF는 surface 대비 9.41로 라이트(5.47)보다 훨씬 밝게 튄다(§3-6). 07 벤치마크는 이것을 '다크에서만 튀는 강조'로 지적했다. 그래서 **큰 채움 면에만** 한 단 낮춘 청록을 쓴다. 글자·선·링·활성 표시선·포커스 링은 계속 `--accent`를 쓴다.

| 항목 | 라이트 | 다크 | 근거 |
|---|---|---|---|
| `--accent-fill` | `var(--accent)` = #0F766E (현 accent 값 확인, tokens.css:5) | **#1FB5A3** | 07 B1 |
| 대 surface / canvas / surface-2 | 5.47 / 5.03 / 5.47 | 6.83 / 7.39 / 6.07 | `bench-fix-check.out.md` |
| 위 글자 `--on-accent` | #FFFFFF 5.47 | #04201D **6.67** (accent 위 9.18) | AA 유지 |
| accent와 ΔE | 0 | 8.0 | 같은 색상, 한 단 어둡게 |

쓰임 규칙:
- **쓰는 곳**: 면적이 약 24×24px보다 큰 accent 채움이다. 주 버튼 1개(`.cl-btn`), 눌린 필(`.cl-pills button[aria-pressed=true]`, cl.css:64), 매수 칩(`.cl-side-buy`, cl.css:715)이 해당한다. accent 채움 막대도 해당한다. `--series-primary` 막대 중 굵기가 12px 이상인 것, 예를 들어 배당 받음 막대와 H-09 받음 막대다.
- **쓰지 않는 곳**: 글자, 1~3px 선, 링, 2depth 활성 표시선(`--side-indicator`), 포커스 링, 차트 선(`--line-mine`), 작은 점·스와치(24px 미만)는 `--accent`를 쓴다. 작은 요소는 밝아야 보이고, 면적이 작아 튀지 않는다.
- 라이트는 값이 같으므로 화면 변화가 없다. 다크에서만 큰 면이 한 단 가라앉는다.
- 토큰 이름의 경계는 '면적'이다. 같은 컴포넌트라도 축소 표시(레일, 좁은 폭)에서 24px 미만이 되면 `--accent`를 쓴다.

---

## 6. 확정 프레임 셸 토큰 대비 (라이트·다크 실측)

`node .omc/design/shell-contrast.mjs` 결과다(`shell-contrast.out.md`). rgba wash는 바로 아래 면(surface)에 합성해서 쟀다. 글자는 4.5, 표식·선은 3.0을 기준으로 했다. 값은 §9 diff가 적용된 상태다. '면구분' 행은 장식 경계라 3:1 대상이 아니고 참고값이다.

| 영역 | 토큰(전경 / 배경) | 라이트 | 다크 | 기준 | 판정 |
|---|---|---|---|---|---|
| 패널 | --side-line(hair) vs canvas | 1.18 | 1.35 | 면구분 | 선(장식) |
| 패널 P1 | --side-brand-fg | 16.26 | 15.07 | 4.5 | 통과 |
| 패널 P1 | [샘플] --tag-sample-fg / -bg | 8.82 | 12.01 | 4.5 | 통과 |
| 패널 P2 | --side-find-fg / --side-find-bg | 4.95 | 7.24 | 4.5 | 통과 |
| 패널 P2 | --side-find-bg vs side-bg (입력형 버튼 면) | 1.17 | 1.10 | 면구분 | 선(장식) |
| 패널 P3 | --side-group-label | 5.77 | 6.60 | 4.5 | 통과 |
| 패널 P3 | --side-fg (2depth) | 5.77 | 6.60 | 4.5 | 통과 |
| 패널 P3 | --side-fg-hover / --side-item-hover | 14.47 | 12.65 | 4.5 | 통과 |
| 패널 P3 | --side-fg-active / --side-item-active | 4.78 | 8.16 | 4.5 | 통과 |
| 패널 P3 | --side-indicator 3px / side-item-active | 4.78 | 8.16 | 3.0 | 통과 |
| 패널 P3 | --side-badge-warn-fg / -bg (목표 대비 범위 밖 n) | 8.27 | 7.48 | 4.5 | 통과 |
| 패널 P3 | --side-badge-warn-bg vs side-bg | 8.27 | 6.92 | 3.0 | 통과 |
| 패널 P3 | --side-badge-warn-bg vs side-item-active | 7.22 | 6.00 | 3.0 | 통과 |
| 패널 P3 | --side-badge-bad-fg(q-bad) / side-bg — 외곽선형(§12-7) | 6.25 | 7.05 | 4.5 | 통과 |
| 패널 P3 | --side-badge-bad-line 1px vs side-bg | 6.25 | 7.05 | 3.0 | 통과 |
| 패널 P3 | --side-badge-bad-fg / side-item-active(활성 항목 위 글자) | 5.46 | 6.11 | 4.5 | 통과 |
| 레일 56 | --side-badge-dot-warn vs side-bg | 8.27 | 6.92 | 3.0 | 통과 |
| 레일 56 | --side-badge-dot-bad vs side-bg | 6.25 | 7.05 | 3.0 | 통과 |
| 레일 56 | --rail-icon | 5.77 | 6.60 | 3.0 | 통과 |
| 레일 56 | --rail-icon-active / side-item-active | 4.78 | 8.16 | 3.0 | 통과 |
| 레일 56 | --tooltip-fg / --tooltip-bg (레일 이름·.cl-tip 공용) | 16.26 | 13.39 | 4.5 | 통과 |
| 툴팁 | --tooltip-label (muted) / --tooltip-bg | 5.77 | 5.87 | 4.5 | 통과 |
| 툴팁 | --tooltip-note (body) / --tooltip-bg | 10.27 | 9.73 | 4.5 | 통과 |
| 헤더 | --head-line(hair) vs canvas | 1.18 | 1.35 | 면구분 | 선(장식) |
| 헤더 | --head-crumb (그룹 경로) | 5.77 | 6.60 | 4.5 | 통과 |
| 헤더 | --head-title | 16.26 | 15.07 | 4.5 | 통과 |
| 헤더 | --head-asof (MM/DD 종가) | 10.27 | 10.95 | 4.5 | 통과 |
| 헤더 | --head-sub (화면 부제) | 5.77 | 6.60 | 4.5 | 통과 |
| 헤더 | --skeleton (기준일 로딩) vs head-bg | 1.17 | 1.10 | 면구분 | 선(장식) |
| footer | --foot-line(hair) vs canvas | 1.18 | 1.35 | 면구분 | 선(장식) |
| footer F-L | --foot-fg-strong (주의 n·정상) | 16.26 | 15.07 | 4.5 | 통과 |
| footer F-L | --foot-dot-ok ● | 5.84 | 9.29 | 3.0 | 통과 |
| footer F-L | --foot-dot-part ◐ | 5.87 | 9.04 | 3.0 | 통과 |
| footer F-L | --foot-dot-bad ✖ | 6.25 | 7.05 | 3.0 | 통과 |
| footer F-C | --chip-neutral-fg / -bg (휴장·갱신 중) | 8.82 | 12.01 | 4.5 | 통과 |
| footer F-C | --chip-part-fg / -bg (재산정 n·환율 지연·배당 지연) | 5.18 | 7.53 | 4.5 | 통과 |
| footer F-R | --foot-fg (집계 시각) | 5.77 | 6.60 | 4.5 | 통과 |
| footer F-R | --chip-bad-fg / foot-bg — 외곽선형(§12-7, '확인 실패 hh:mm' [제안]) | 6.25 | 7.05 | 4.5 | 통과 |
| footer F-R | --chip-bad-line 1px vs foot-bg | 6.25 | 7.05 | 3.0 | 통과 |
| 호버(§11-8) | --on-link-ring / --link-ring(이유 칩) | 5.47 | 9.18 | 4.5 | 통과 |
| 호버(§11-8) | --scrub-pill-fg / --scrub-pill-bg(알약) | 16.26 | 15.07 | 4.5 | 통과 |
| 호버(§11-8) | --tooltip-hero / --tooltip-bg(20px 값) | 16.26 | 13.39 | 4.5 | 통과 |
| footer F-R | [샘플] --tag-sample-fg / -bg | 8.82 | 12.01 | 4.5 | 통과 |

- 3:1·4.5 기준 행은 라이트·다크 모두 통과했다.
  - 가장 낮은 값은 라이트 활성 항목 글자(accent on accent-wash) 4.78이다. 활성 굵기 600 이상을 유지하면 여유가 생긴다(현재 cl.css:41은 620).
  - 다음은 P2 찾기 글자(muted on sunk) 4.95다.
- P2 입력형 버튼 면(sunk)과 패널 면의 대비는 1.17/1.10이라 면만으로는 버튼으로 보이지 않는다. 그래서 `--side-find-line`(hair-strong) 테두리를 함께 쓴다.

---

## 7. 글리프 규칙 (최종) — 색만으로 구분하지 않기, WCAG 1.4.1

**사용자 결정: ▲▼는 손익 상승·하락 전용이다.** 다른 의미는 ▲ 계열과 모양이 겹치지 않게 다시 정했다.

### 7-1. 글리프 표

| 의미 | 색 토큰 | 글리프 (코드포인트) | Pretendard | IBM Plex Sans | 쓰는 곳 |
|---|---|---|---|---|---|
| 손익 상승 | rise | ▲ U+25B2 | ✔ | ✗ (Pretendard로 대체) | 수치 앞. +부호 병기 |
| 손익 하락 | fall | ▼ U+25BC | ✔ | ✗ | 수치 앞. −부호 병기 |
| 실패·이상 | q-bad | **✖ U+2716** + U+FE0E | ✔ | ✗ | 흐름 배지·레일 표식·footer 점·계보·품질 '이상' |
| 범위 밖(목표) | st-warn | ◆ U+25C6 | ✔ | ✗ | 목표 대비 배지·레일 표식·목표 대비 본문 |
| 주의·지연·재산정 | q-part | ◐ U+25D0 | ✔ | ✗ | footer 점·칩, 카드 품질 표식, 계보 |
| 정상 | q-ok | ● U+25CF | ✔ | ✗ | footer 점, 계보 |
| 수동 | muted | ○ U+25CB | ✔ | ✗ | 계보 |
| 확인 불가 | faint | — U+2014 | ✔ | ✔ | 계보 |
| 분배금 인상 | **ink(손익색 아님)** | **↑ U+2191** | ✔ | ✔ | 배당 히트맵 칸·범례 (Dividend.jsx:172, 298의 ▲ 대체) |

- **▲▼ 색 규칙 (12-home-review D-8)**: 손익 ▲▼는 **어디서나 그 숫자와 같은 `--rise`/`--fall` 색**이다. 표 셀, 스크럽 범례(자산 추이 읽기 값 줄의 `손익 ▲ +67.5만`), 툴팁, 타일, 맵 머리(`▲ 상승 n`) 모두 같다.
  - 글리프만 잉크로 두고 숫자만 칠하거나, 그 반대로 하지 않는다. 글리프와 부호와 색이 한 묶음이다.
  - 예외: 환율 타일은 ▲▼를 쓰지 않고 잉크 + 부호만 쓴다(06 §3.4.2-5). 환율 오름은 손익이 아니기 때문이다.
  - 예외: 맵 머리 글자는 ink이고(§11-1), ▲▼만 손익색이다.
  - '▲▼ + 부호를 모든 수치 슬롯에 붙일지'(어느 칸에 붙이는가)는 §10 #10 미결 그대로다. 이 규칙은 붙인 경우의 '색'만 정한다.
- 폰트 지원은 실제 배포 CSS의 `unicode-range`로 확인했다.
  - Pretendard는 `index.html:7`이 부르는 `pretendardvariable-dynamic-subset.min.css`(v1.3.9)를 봤다.
  - IBM Plex Sans는 `index.html:10`이 부르는 Google Fonts CSS2를 봤다.
  - **✕ U+2715는 두 폰트 모두에 없다.** 그래서 OS 기호 폰트로 대체되어 가늘고 흐리게 나온다(`glyph-test@1x.png` 3행). 그래서 ✖ U+2716(Pretendard 포함)을 택했다.
  - 현재 `Data.jsx:16`의 ✕와 ✓(U+2713, 역시 미포함)도 같은 대체 문제가 있다.
- IBM Plex Sans에는 도형 글리프가 하나도 없다. 숫자 스택(`--f-num`, tokens.css:31)에서도 글자 단위 대체로 Pretendard가 그리기 때문에 결과는 같다(`glyph-test` 3번째 표에서 확인). 그래도 글리프 span은 `--f-ui`로 고정하는 편이 안전하다.
- ✖(U+2716)는 이모지 표현이 있는 문자다. `U+FE0E`(텍스트 표현 선택자) 또는 `font-variant-emoji: text`를 반드시 붙인다. 붙이지 않으면 일부 OS에서 컬러 이모지로 그려질 수 있다(추측: Windows Chromium에서는 텍스트로 나왔다. macOS·iOS는 미확인).

### 7-2. 작은 크기(9~11px) 구분 확인

`glyph-test.html`을 Edge headless로 1x·2x 캡처했다(`glyph-test@1x.png`, `glyph-test@2x.png`, 라이트·다크·숫자 스택 3벌).

| 쌍 | 9px | 10px | 11px | 판정 |
|---|---|---|---|---|
| ▲ vs ◆ | 구분됨(꼭짓점 위 / 마름모) | 구분 | 구분 | 통과 |
| ▲ vs ✖ | 구분(면 / 선) | 구분 | 구분 | 통과 |
| ◐ vs ● | 1x에서 반쪽이 뭉개짐 | 구분 | 구분 | **10px 이상** |
| ● vs ○ | 구분 | 구분 | 구분 | 통과 |
| ✖ vs × (U+00D7, 계산식 '월 × n') | × 쪽이 훨씬 작다 | 구분 | 구분 | 통과(×는 본문 계산식에만 쓴다) |
| ↑ vs ▲ | 구분(선 화살표 / 채운 삼각) | 구분 | 구분 | 통과. 단 ↑는 획이 가늘어 9px에서 약하다 |

규칙:
- 상태 글리프는 **최소 10px**이다. ◐가 들어가는 칩·표식은 11px을 권장한다. footer 칩(높이 20)은 11px 글자를 전제로 한다.
- 분배금 인상 ↑는 히트맵 칸(`div.css:18` `.75em`)에서 9px대로 작아진다. `.85em` 이상, 굵기 600을 권장한다.
- 손익 ▲▼는 숫자와 같은 크기의 .85em(현행 cl.css:589와 같은 비율)을 쓴다.

### 7-3. 코드 이관 목록 (운영 적용 시 바꿀 글자, 토큰 아님)

| 위치 | 현재 | 변경 |
|---|---|---|
| Shell.jsx:149 | 데이터 상태 bad = ▲ | ✖ |
| Home.jsx:396 (주석), 433 | 품질 '이상' ▲ | ✖ |
| charts.js:212 | 툴팁 품질 이상 ▲ | ✖ |
| Lineage.jsx:17, 35, 280, 400 | 실패 ▲ | ✖ |
| Data.jsx:16 | failed ✕, success ✓ | ✖. ✓는 대체 폰트 문제가 있으니 ● 또는 SVG 체크로(미결) |
| Dividend.jsx:172, 298 | 분배금 인상 ▲ | ↑ (색 ink 유지, sr-only 문구 유지) |
| 신규 | — | 목표 대비 배지·범위 밖 표식 ◆ |
| 유지 | Home.jsx:59, 376, Shell.jsx:182(상승색 미리보기) | ▲▼ 손익 — 그대로 |

- 남는 겹침: 보유 차트의 매매 표식(holdings.css:157 ● 매수 · ○ 재산정)이 상태 ●정상·○수동과 모양이 같다. 차트 안 표식과 상태 슬롯은 위치가 달라서 유지한다(낮은 위험, §10).

### 7-4. q-part는 링·글리프로만 그린다 (07 B2)

범주색 c2(USD)와 상태색 q-part가 거의 같은 색이다. 기존 §3-5 집합에 이 쌍이 없어서 놓쳤던 것을 07 벤치마크가 찾았다.

| 테마 | c2 | q-part | ΔE 정상 / 적 / 녹 / 청 |
|---|---|---|---|
| L | #96620F | #8C5A00 | **3.2 / 3.1 / 3.3 / 3.2** |
| D | #E3A84A | #EBB04A | **2.4 / 2.4 / 2.2 / 2.1** |

(`bench-fix-check.out.md`. 정상 시각에서도 5 미만이라 붙여 놓으면 구분할 수 없다.)

**규칙**:
1. **q-part는 채움 면으로 쓰지 않는다.** ◐ 글리프, 2px 링(stroke), 글자색, wash 면(칩 `--chip-part-bg`, A-02 구간 띠 `--band-part`처럼 18% 이하 연한 면)만 허용한다. c2는 채움 면(도넛 조각·막대)으로 쓰이므로 '채움 vs 링·글리프'라는 모양 차이로 갈린다.
2. **c2를 쓰는 통화 도넛·막대는 범례 글자를 항상 붙인다.** 현행 `Mix`/`Donut` 범례(Holdings.jsx:97)가 이미 이렇게 한다.
3. 두 규칙을 지키면 값은 바꾸지 않는다. 비주얼 QA에서 오독이 확인되면 그때 c2를 올리브·황록 쪽으로 옮긴다. 후보는 아직 계산하지 않았다(§10).

**동시 노출 사례 (보유 화면 `/portfolio`)**:

| 위치 | c2 쓰임 | q-part 쓰임 | 같은 시야? | 현재 모양 |
|---|---|---|---|---|
| 보유 › 자산 구성 도넛 '통화'(O-05) | USD 조각 채움 `var(--c2)` (Holdings.jsx:32 `CURC`, 95-97, 399) | — | — | 채움 + 범례 |
| 종목 드로어 X-01(보유 행 클릭, 오른쪽 오버레이) | — | 가격 차트의 재산정 표식. `.hd-qring` 2px 링 + `.hd-qlb` 글자(PriceDrawer.jsx:229-230, 369, holdings.css:88-89) | **예.** 1440 펼침에서 오버레이(480)가 열려도 왼쪽 도넛 카드가 보이는 배치다(04 §2.2 오른쪽 오버레이 슬롯, 추정: 카드 위치에 따라 다름) | 링 + 글자 → 규칙 1 준수 |
| footer F-C '◐ 재산정 n' 칩(신규 셸) | — | 칩 글자 + wash 면 | 예. 모든 화면에 상시 | wash + 글리프 → 규칙 1 준수 |
| 차트 툴팁 '◐ 데이터 일부 누락'(charts.js:212) | — | 글자색 `.cl-q-part-t` | 아니오(보유 화면 차트 툴팁에서만) | 글자 → 준수 |

- 현행 코드에는 q-part를 채움 면으로 쓰는 곳이 없다. 이 규칙은 앞으로의 화면 구현(06의 A-02 구간 띠, footer 칩)이 지킬 제약이다.

---

## 8. 리뷰·결정 반영 표

| 출처 | 지적·결정 | 반영 | 위치 |
|---|---|---|---|
| 05 B7 | st-warn 1차안 #B4530F가 적색맹에서 q-part와 ΔE 1.51, sunk 4.31 | **반영.** #8A3208. 최소 ΔE 7.4, sunk 7.10. 글리프 병기 | §5-5, §7 |
| 05 B8 | 패널 배지 토큰 없음, 규칙 3 충돌 | **반영.** 배지 2종 + 레일 표식 + `--on-q-bad`. 규칙 3 최종 | §5-3, §5-6-3 |
| 05 A4 / Q1=B | 기준일 위계 | **반영.** 헤더 `--head-asof`=body, footer surface-1 + F-L ink | §5-2, §5-3, §6 |
| 05 C3 | head 비고·surface-2 '시트'가 04 이전 가정 | **반영.** 헤더 슬롯을 crumb/title/asof/sub로 04와 맞춤. surface-2 쓰임은 O1·O3·O4·오른쪽 오버레이·툴팁 | §5-2, §5-3 |
| 05 C4 | 3depth·툴팁 토큰 | **반영 후 정리.** 3depth는 04 K10에서 삭제되어 `--side-anchor-*`를 폐기했다. 툴팁은 레일·`.cl-tip` 공용 `--tooltip-*` 한 벌 | §5-3, §6, §9 |
| 05 C5 | 경고 3중 노출 | **반영(색 측면).** 04 K1b 층별 역할 + 강조 강도 순서 | §5-6-5 |
| 05 A1 | 밀도 설명 착시 | **반영.** §1 정정 | §1 |
| 사용자 결정 | ▲▼ 손익 전용 | **반영.** 실패 ✖, 범위 밖 ◆, 분배금 인상 ↑. F-L 열림 표시는 셰브런 아이콘 | §7, §5-6-4 |
| 04 확정 | 패널 240/56, 그룹 4·2depth 13, 쏠림 점검 → 포트폴리오, 계획 4화면 | **대조 완료.** 색은 화면 소속과 무관해 그룹·2depth 토큰은 공통이다. 배지는 목표 대비·흐름 2곳만 | §5-3 |
| 04 확정 | 헤더 부제 기준일, footer 32 칩 | **반영.** head-asof/sub 분리. 칩은 neutral·part·bad 3종(warn 칩 폐기) | §5-3, §6 |
| 04 §2.8 | [샘플] 조건부 변형 | **반영.** `--tag-sample-*` 한 쌍을 P1·F-R이 공유한다. 운영 diff에는 넣되 운영 빌드는 슬롯을 렌더하지 않는다 | §5-3, §9 |
| 04 R5 / 05 C7 | 레일 아이콘 7개 신규 | **기록.** 비주얼 단계 과제 | §10 |
| 04 K10 | 패널 3depth 삭제 | **반영.** `--side-anchor-*` 3개를 §5-3·§6·§9에서 삭제 | §5-3, §9 |
| 06-viz | 신규 그래프 카드(트리맵·워터폴·발산 막대·불릿·월별 막대·덤벨, 워터폴·불릿은 이후 폐기) 색 매핑 | **반영.** viz 토큰 정의 + 라이트·다크 × kr·global 검증 | §11, §9 |
| 07 B1 | 다크 큰 채움 면이 튄다 | **반영.** `--accent-fill`(L = accent, D = #1FB5A3) 신설 + 쓰임 규칙 + §9 | §5-7, §9 |
| 07 B2 | c2(USD) ↔ q-part ΔE 3.2 / 2.4 | **반영.** q-part 링·글리프 전용 규칙, 통화 범례 필수, 보유 화면 동시 노출 사례 기록. 값 변경 없음 | §7-4 |
| 07 B3 | 유채색 면적 상한 | **반영.** 화면당 약 3% 이하 + 측정법 + 초과 시 줄이는 순서 | §5-6-6 |
| 06-viz §3.2a | 트리맵을 상승·하락 분리안(B′)으로 변경 | **반영.** 맵마다 한 방향 4단계, 0 근처는 맵 밖 주석 | §11-1 |
| 06-viz §3.5 (v3) | 03 넘김 표 4건 + H-04 확인 | **반영.** §11-1 작은 칸 ▲▼ 규칙 삭제, `--spark-grid`·`--spark-grid-label`(가로 격자선, 정정 — 처음의 세로 `--spark-guide`는 철회)·`--line-index-rest/-hover`·`--bullet-limit` 신설, §11-4 축 = 경고 기준 대비 %, §11-5 0선 = `--db-target`, 금액 막대 = `--trade-buy/sell` 재사용, H-04 4행 = `--bar-rise/fall` 재사용 | §11-1, 11-3~11-6, §9 |
| H-07 정정 (사용자) | 스파크 보조선은 y값용 **가로선**이다(세로 25·50·75% 철회) | **반영.** `--spark-guide` 철회 → `--spark-grid` + `--spark-grid-label`(muted 9px). 배치는 06 D안(왼쪽 112 + 스파크 93×56, 라벨 오른쪽, 겹침 0)으로 확정 | §11-6a, §9 |
| 06 ↔ 04 격자선 대비 판정 충돌 | 06: hair-strong, 1.4.11 비대상 / 04: #788B8E, 1.4.11 대상, 점선 | **03 최종 결정: 1.4.11 대상, `--spark-grid` = `--faint` 1px 점선**(3.48/3.76, 호버 면 3.09/3.16). 근거는 사용자 의도(가로선으로 y값 추측)다. 데이터 선이 현행 코드에서 ink 1.25 실선이라 위계도 유지된다. 이전 03의 비대상 근거는 철회 | §11-6a, §9 |
| 06 §3.5.1a | H-05 상위 5 칸 2px ink 테두리 | **반영(대안).** ink 단독은 4단계(라이트·다크)·다크 global 3단계에서 3:1 미달. on-div 색은 칸 사이 간격과 1.0이라 기각. **이중 테두리(바깥 ink 2px + 안쪽 surface 1px)** 채택, `--div-top-ring`·`--div-top-ring-inner` 신설 | §11-1, §9 |
| 11-hover · §12 보완 | 호버 별칭 5개, 트리맵 감쇠, 실패 표시 외곽선형 | **확정.** §11-8(대비 5.47/9.18 · 16.26/15.07), `--side-badge-bad-*`·`--chip-bad-*` 외곽선형. 트리맵 감쇠(K L 0.5 · D 0.35)는 **이후 폐기**(D-5·D-6) | §11-8, §12-7, §9 |
| 사용자 결정 D-5·D-6 (12-16) | 트리맵 색 = 등락률 단계만, 상위 5는 테두리·세 줄 표기로만 | **반영.** 모든 칸 `--div-rise/fall-1…4` 같은 규칙, `--div-dim-*`·`--on-div-dim` 9개 폐기(§9 diff 삭제, 신규 토큰 127개), 다크 빨강 면적 증가는 측정 예외로 허용 | §11-1, §12-7, §5-6-6, §9 |
| 12-home-review D-7·8·9·11 | 카드 그림자, ▲ 색, 토큰 구조 정본, 지수 쉼 선 대비 | **반영.** `--card-shadow: none`(§5-3·§5-6-1·§9), ▲▼ = 숫자와 같은 rise/fall(§7-1), 구조 정본 = §9 diff(시안 `:root:not(...)`는 시안 전용), 지수선 55% 유지 + 1.4.11 예외 근거(70%도 2.29/2.42 미달). D-5·D-6은 사용자 결정 대기라 미반영 | §5-3, §5-6, §7-1, §9, §11-6, §10 #20 |
| 사용자 결정 (12-16) | 유채색 3% 원칙에서 색이 데이터인 그래프(H-05 트리맵, 향후 O-03 지도)는 측정 제외 | **반영.** §5-6-6 측정법(카드 사각형을 분모·분자에서 제외), §12-7 v2 판정(트리맵 제외 L 1.72% · 다크 kr 2.43% → 통과), `--div-dim-fall-4` 추가 감쇠 안 함, §10 #18 갱신 | §5-6-6, §12-7, §10 |
| 사용자 질문 | 다크 모드 상승 초록 적합성 | **검토(§12).** 결론: ① 현행 유지(kr 기본, 설정, 모드 무관) + ④ 다크 경고 인상 보완. ② 모드 연동 global은 녹색맹 5.2·의미 반전으로 비추천. ③ 다크 빨강 조정은 보류 | §12 |
| 06-viz P1 | 공통 툴팁 `.cl-tip` | **반영.** `--tooltip-*` 한 벌로 통합(레일 툴팁 라이트 반전 폐기) | §5-3, §11-6 |

---

## 9. 운영 적용 diff

전제:
- README의 "src/ 화면(React) — 원본 대시보드와 같다"에 따라 운영 `src/styles/tokens.css`가 이 레포와 같다고 가정한다. **운영 파일과 대조하지는 않았다.**
- 적용 전에 운영 파일에서 아래 `-` 줄이 그대로 있는지 확인한다. 다르면 `-` 줄의 이유를 먼저 확인한다.
- 다크는 같은 값을 두 블록(OS 다크 `@media`, `[data-theme="dark"]`, tokens.css:36-62·63-87)에 똑같이 넣는다.
- **구조 정본은 이 diff다(12-home-review D-9).** 테마 공통 기본값은 `:root`에 두고, 다크 값은 두 다크 블록이 특이도(0,2,0 / 0,3,0 > 0,1,0)로 덮는다. 블록 순서와 무관하다. 시안(`visual/home.html:109`)의 `:root:not([data-theme="dark"])` 기본값 처리는 OS 다크 블록을 생략한 시안 전용 간이 처리라 정본이 아니다. 운영에 옮기지 않는다.
- 기존 토큰 이름은 하나도 지우지 않는다. 컴포넌트 CSS가 새 토큰을 쓰도록 바꾸는 것은 화면 구현 작업에서 한다. 이 diff만 적용하면 값이 바뀌는 9개 토큰만 화면에 반영된다.

```diff
--- a/src/styles/tokens.css
+++ b/src/styles/tokens.css
@@ :root{  /* 라이트 */
-  --ink:#0F2328; --body:#2F4449; --muted:#56696E; --faint:#8FA1A3;
+  --ink:#0F2328; --body:#2F4449; --muted:#56696E; --faint:#7A8D90;            /* 2.69 → 3.48 */
-  --st-warn:#B04430; --st-warn-wash:rgba(176,68,48,.07); --on-st-warn:#FFFFFF;
+  --st-warn:#8A3208; --st-warn-wash:rgba(138,50,8,.08); --on-st-warn:#FFFFFF; /* CVD 최소 ΔE 1.70 → 7.4, sunk 7.10, on 8.27 */
+  --on-q-bad:#FFFFFF;                                                          /* 6.25 */
-  --a-invest:#3A9EC8; --a-crypto:#944E21; --a-cash:#A79139; --a-isa:#0B764D; --a-pension:#9D82CC; --a-retire:#924666;
+  --a-invest:#3A9EC8; --a-crypto:#944E21; --a-cash:#A79139; --a-isa:#0B764D; --a-pension:#7B5FB5; --a-retire:#924666; /* 녹색맹 0.48 → 9.6 */
-  --on-a-invest:#0F2328; --on-a-crypto:#FFFFFF; --on-a-isa:#FFFFFF; --on-a-cash:#0F2328; --on-a-pension:#0F2328; --on-a-retire:#FFFFFF;
+  --on-a-invest:#0F2328; --on-a-crypto:#FFFFFF; --on-a-isa:#FFFFFF; --on-a-cash:#0F2328; --on-a-pension:#FFFFFF; --on-a-retire:#FFFFFF;
-  --l-free:#003540; --l-cond:#376C79; --l-lock:#72A8B6; --on-l-free:#FFFFFF; --on-l-cond:#FFFFFF; --on-l-lock:#0F2328;
+  --l-free:#003540; --l-cond:#376C79; --l-lock:#649AA8; --on-l-free:#FFFFFF; --on-l-cond:#FFFFFF; --on-l-lock:#0F2328; /* 2.63 → 3.12 */
+  /* 표면층 · 시리즈 · 오버레이 (신규) */
+  --surface-0:var(--canvas); --surface-1:var(--surface); --surface-2:var(--surface); --surface-sunk:var(--sunk);
+  --series-deposit:#4C9E91;
+  /* 트리맵 등락 발산 스케일 — 손익색(kr/global)을 따라 바뀐다. 단계 = |등락률|/기간 범위 P 의 1/4씩, P 초과는 4단계 포화 */
+  --div-zero:var(--sunk);
+  --div-rise-1:color-mix(in oklab,var(--rise) 20%,var(--div-zero)); --div-rise-2:color-mix(in oklab,var(--rise) 40%,var(--div-zero)); --div-rise-3:color-mix(in oklab,var(--rise) 70%,var(--div-zero));
+  --div-fall-1:color-mix(in oklab,var(--fall) 20%,var(--div-zero)); --div-fall-2:color-mix(in oklab,var(--fall) 40%,var(--div-zero)); --div-fall-3:color-mix(in oklab,var(--fall) 70%,var(--div-zero));
+  --on-div-1:var(--ink); --on-div-2:var(--ink); --on-div-3:var(--ink); --on-div-4:#FFFFFF;   /* 라벨 최저 4.82 */
+  --scrim:rgba(0,0,0,.36);
+  --drop-sm:drop-shadow(0 1px 1.5px rgba(15,35,40,.22)); --drop-md:drop-shadow(0 2px 4px rgba(15,35,40,.2));
+  --row-alt:color-mix(in srgb,var(--ink) 3.5%,var(--surface));
+  --accent-area:color-mix(in srgb,var(--accent) 14%,transparent);
 }
@@ :root:not([data-theme="light"]):not([data-theme="dark"]){ … }  와  :root[data-theme="dark"]{ … }  /* 다크 — 두 블록 모두 */
-    --canvas:#0A1214; --surface:#111B1E; --sunk:#0D1619; --hair:#1F2E31; --hair-strong:#2E4245;
+    --canvas:#0A1214; --surface:#111B1E; --sunk:#081012; --hair:#1F2E31; --hair-strong:#2E4245; /* sunk ΔE 1.80 → 3.70 */
-    --ink:#E6F0EF; --body:#BFD0CE; --muted:#8EA3A3; --faint:#56696B;
+    --ink:#E6F0EF; --body:#BFD0CE; --muted:#8EA3A3; --faint:#64787B;           /* 3.03 → 3.76 */
+    --on-q-bad:#0A1214;                                                         /* 7.62 */
+    --accent-fill:#1FB5A3;                                                      /* 큰 채움 면 전용(07 B1): 대 surface 6.83, on-accent 6.67 */
-    --a-invest:#6ECEFA; --a-crypto:#B46B40; --a-cash:#D7C06A; --a-isa:#389469; --a-pension:#CCB1FE; --a-retire:#B36383;
+    --a-invest:#6ECEFA; --a-crypto:#B46B40; --a-cash:#D7C06A; --a-isa:#389469; --a-pension:#A88AE6; --a-retire:#B36383; /* 0.40 → 9.4 */
+    --surface-2:#18262A;
+    --series-deposit:#2A7A70;
+    --tooltip-line:var(--hair-strong);
+    --div-zero:var(--hair-strong);                                             /* 0색 vs surface ΔE 12.4 (sunk 는 3.7로 묻힘) */
+    --div-rise-1:color-mix(in oklab,var(--rise) 20%,var(--div-zero)); --div-rise-2:color-mix(in oklab,var(--rise) 38%,var(--div-zero)); --div-rise-3:color-mix(in oklab,var(--rise) 72%,var(--div-zero));
+    --div-fall-1:color-mix(in oklab,var(--fall) 20%,var(--div-zero)); --div-fall-2:color-mix(in oklab,var(--fall) 38%,var(--div-zero)); --div-fall-3:color-mix(in oklab,var(--fall) 72%,var(--div-zero));
+    --on-div-1:var(--ink); --on-div-2:var(--ink); --on-div-3:#0A1214; --on-div-4:#0A1214;     /* 라벨 최저 4.54 */
+    --drop-sm:drop-shadow(0 1px 1.5px rgba(0,0,0,.5)); --drop-md:drop-shadow(0 2px 4px rgba(0,0,0,.5));
+    --row-alt:color-mix(in srgb,var(--ink) 6%,var(--surface));
+    --accent-area:color-mix(in srgb,var(--accent) 20%,transparent);
@@ 파일 끝(손익 색 블록 다음)에 추가 — component 별칭, 테마 공통
+/* 셸·카드·차트 component 토큰 — 값은 위 semantic 별칭뿐. 근거 .omc/design/03-color.md §5-3, §6 */
+:root{
+  --side-bg:var(--surface-1); --side-line:var(--hair); --side-brand-fg:var(--ink);
+  --side-find-bg:var(--sunk); --side-find-fg:var(--muted); --side-find-line:var(--hair-strong);
+  --side-group-label:var(--muted);
+  --side-fg:var(--muted); --side-fg-hover:var(--ink); --side-item-hover:var(--ink-wash);
+  --side-fg-active:var(--accent); --side-item-active:var(--accent-wash); --side-indicator:var(--accent);
+  --side-badge-warn-bg:var(--st-warn); --side-badge-warn-fg:var(--on-st-warn);
+  --side-badge-bad-bg:transparent; --side-badge-bad-fg:var(--q-bad); --side-badge-bad-line:var(--q-bad);   /* §12-7 외곽선형: 빨강 면 대신 ✖ + 1px 테두리. 글자 6.25/7.05 */
+  --side-badge-dot-warn:var(--st-warn); --side-badge-dot-bad:var(--q-bad); --side-badge-dot-ring:var(--side-bg);
+  --rail-icon:var(--muted); --rail-icon-active:var(--accent);
+  --head-bg:var(--surface-1); --head-line:var(--hair);
+  --head-crumb:var(--muted); --head-title:var(--ink); --head-asof:var(--body); --head-sub:var(--muted);
+  --skeleton:var(--sunk);
+  --foot-bg:var(--surface-1); --foot-line:var(--hair); --foot-fg-strong:var(--ink); --foot-fg:var(--muted);
+  --foot-dot-ok:var(--q-ok); --foot-dot-part:var(--q-part); --foot-dot-bad:var(--q-bad);
+  --chip-neutral-bg:var(--sunk); --chip-neutral-fg:var(--body);
+  --chip-part-bg:var(--q-part-wash); --chip-part-fg:var(--q-part);
+  --chip-bad-bg:transparent; --chip-bad-fg:var(--q-bad); --chip-bad-line:var(--q-bad);   /* §12-7 외곽선형 */
+  --tag-sample-bg:var(--sunk); --tag-sample-fg:var(--body);   /* [샘플] 조건부 — 운영 빌드는 슬롯 미렌더 */
+  --card-bg:var(--surface-1); --card-line:var(--hair); --card-shadow:none; --card-row-alt:var(--row-alt);   /* 카드 그림자 금지(§5-6-1). --shadow-card 는 기존 화면 호환용으로만 남김 */
+  --card-hero-bg:var(--hero); --card-hero-line:var(--hero-line);
+  --series-primary:var(--accent); --series-area:var(--accent-area); --series-gloss:var(--gloss);
+  --focus-ring:var(--accent); --focus-halo:var(--accent-soft);
+  /* 호버 카드(11-hover.md, §11-8) — 별칭만 */
+  --tooltip-hero:var(--tooltip-fg); --link-ring:var(--accent); --on-link-ring:var(--on-accent);
+  --scrub-pill-bg:var(--ink); --scrub-pill-fg:var(--surface);
+  --accent-fill:var(--accent);   /* 큰 채움 면(약 24×24 초과) 전용. 다크는 위 다크 블록에서 #1FB5A3. 글자·선·링은 --accent */
+  /* 툴팁 한 벌 — 레일 이름 툴팁 + 차트 데이터 툴팁(.cl-tip). 다크 line 만 위 다크 블록에서 hair-strong */
+  --tooltip-bg:var(--surface-2); --tooltip-fg:var(--ink); --tooltip-label:var(--muted); --tooltip-note:var(--body);
+  --tooltip-line:var(--hair); --tooltip-shadow:var(--shadow-pop);
+}
+/* 차트(06-viz) component 토큰 — 근거 03-color.md §11. 손익 의미가 아닌 값(입금·출금·매수·매도·배당)에는 rise/fall 금지 */
+:root{
+  --div-rise-4:var(--rise); --div-fall-4:var(--fall); --div-gap:var(--surface); --div-other-line:var(--hair-strong);
+  --div-top-ring:var(--ink); --div-top-ring-inner:var(--surface);   /* H-05 상위 5 칸: inset 0 0 0 2px ring, inset 0 0 0 3px inner. ink 단독은 4단계 면 위 1.62~2.89 미달 → 이중 테두리로 16.26/15.07 */
+  --bar-rise:var(--rise); --bar-fall:var(--fall); --ref-line:var(--muted);
+  --band-ok:var(--sunk); --band-part:color-mix(in srgb,var(--q-part) 18%,var(--surface)); --band-warn:color-mix(in srgb,var(--st-warn) 40%,var(--surface)); --bullet-value:var(--ink);   /* 이름만 남음: A-02 경고 기준 대비 % 막대의 현재 값(불릿 폐기) */
+  --db-track:var(--sunk); --db-band:color-mix(in srgb,var(--accent) 18%,var(--surface)); --db-now:var(--ink); --db-after:var(--accent); --db-link:var(--muted); --db-target:var(--ink); --db-out:var(--st-warn);
+  --flow-in:var(--accent); --flow-out:var(--faint); --flow-net:var(--ink); --flow-net-ring:var(--surface);
+  --line-mine:var(--accent); --line-index:var(--faint);
+  --line-index-rest:color-mix(in oklab,var(--line-index) 55%,var(--surface)); --line-index-hover:var(--ink);   /* H-07 v3: 기본 연하게(보조선 1.88), 호버·포커스 ink 2px */
+  --spark-grid:var(--faint);               /* H-07 스파크 가로 격자선, 1px 점선. y값 가늠용 읽기 보조 → 1.4.11 대상, 3.48/3.76. 데이터 선(ink 1.25 실선)과 대비 4.68/4.00 */
+  --spark-grid-label:var(--muted);         /* 격자선 값 라벨 9px, 5.77/6.60 */
+  --bullet-limit:var(--ink);          /* A-02 v3: 경고 기준 100% 선, 1px 점선 */
+  --trade-buy:var(--accent); --trade-sell:var(--faint);
+  --series-expected:color-mix(in srgb,var(--accent) 40%,transparent); --series-expected-line:var(--accent);
+  --databar:color-mix(in srgb,var(--accent) 45%,var(--surface));
+}
```

적용 후 확인:
- `color-mix(in oklab, …)`는 Chrome 111·Safari 16.2·Firefox 113 이상이 필요하다(현행 cl.css가 이미 `color-mix(in srgb)`를 쓰므로 새 요구는 oklab 보간뿐이다. 지원 범위는 MDN 기준, 운영 브라우저 범위는 미확인).
- `node .omc/design/color-audit.mjs`(현재값 모드)를 운영 tokens.css에 대고 돌린다. 그러면 §5-5 '확정' 열과 같은 수치가 나와야 한다. 이 스크립트는 레포 루트의 `src/styles/tokens.css`를 읽는다.
- 다크 두 블록의 값이 같은지 diff로 확인한다.
- `cl.css:139-141`, `644-646`의 `--row-alt`·`--accent-area` 재정의는 위 토큰과 값이 같다. 화면 구현 때 지워도 결과가 같다. 지우지 않아도 cl.css 쪽이 `.cl-app` 범위에서 이기므로 값은 같다.

---

## 10. 미결

10-final-verify-2.md §4 통합표(08 §7 갱신판)와 대조한 결과다.
- 열린 항목 16건(#1, #3–10, #12, #15–20)은 모두 10 §4에 같은 성격으로 있다.
  - #1 → 통합 #1, #3 → #11, #4 → #12, #5 → #15, #6 → #2, #7 → #14, #8 → #5, #9 → #4, #10 → #3, #12 → #7, #15 → #18, #16 → #6, #17 → #13, #18 → #16, #19 → #17, **#20 → #52**.
- #11은 종결(조건부)이고 통합 #9(W3 보류)에 재개 조건이 걸려 있다.
- #2·#13·#14는 종결됐다(통합 #43).

| # | 항목 | 성격 | 다음 단계 |
|---|---|---|---|
| 1 | 레일 아이콘 13개 중 **7개 신규**(입출금·쏠림 점검·목표 설정·납입·리밸런싱·수기 입력·흐름). 기존 6개는 `Shell.jsx:14-21`, 목표 대비는 '배분' 아이콘 재사용 | 비주얼 | 비주얼 단계 (04 R5, 05 C7) |
| 2 | ~~04 §2.2·§2.5 F-L의 `▲` 표기 → 셰브런 아이콘~~ → **종결**(04 반영 확인). 04-wireframe.md에는 F-L의 ▲가 0건이고 `[셰브런]`으로 적혀 있다(04 §2.2 프레임, 결정 10 "상세 열기는 글리프가 아닌 아이콘", K14) | 종결 | — (08 M6, 통합표 #43) |
| 3 | 상승 red ↔ 실패 q-bad 색차(정상 4.06)는 그대로다. 모양(▲ vs ✖)으로만 분리한다 | 잔여 위험 | 손익 색 불변 조건 유지 시 종결 |
| 4 | global 모드(상승=녹)에서 rise = q-ok 같은 값 | 2단계 | q-ok 독립값 분리 |
| 5 | ✖(U+2716)의 이모지 렌더 여부를 macOS·iOS Safari에서 확인하지 않았다 | 검증 | 비주얼 QA |
| 6 | `Data.jsx:16`의 ✓(U+2713)는 두 폰트에 없다. 대체 글리프 또는 SVG | 결정 필요 | 화면 구현 |
| 7 | 매매 차트 표식 ●(매수)·○(재산정)과 상태 ●·○가 같은 모양이다 | 낮은 위험 | 유지(위치로 구분) |
| 8 | 운영 tokens.css가 샘플과 같은지 대조하지 않았다 | 적용 전제 | 운영 적용 직전 확인 |
| 9 | 다크 scrim .36 → .5 상향 여부 | 비주얼 | 비주얼 단계 |
| 10 | 손익을 ▲▼ + 부호로 함께 쓰는 현행 규칙(Home.jsx:59)을 모든 수치 슬롯에 적용할지 | IA·구현 | 화면 구현 |
| 11 | ~~global 모드 트리맵 녹색맹 충돌~~ → **해소**(06 분리안 B′: 방향을 위치가 전달). 단일 발산 맵을 쓰는 O-03 지도(P2 선택)를 채택하면 다시 열린다 | 종결(조건부) | O-03 지도 채택 시 재검토 |
| 12 | 트리맵 기간별 범위 P(±5~40%)는 06의 추정값이다. 단계 색은 P에 종속된다 | 데이터 | 운영 분포로 재확인(06 소관) |
| 13 | ~~06-viz R4의 실패 글리프 ✕~~ → **종결**(06 반영 확인). 06-viz.md의 ✕는 X1 해소 설명 1곳뿐이다. 실패 = ✖︎(U+2716 + U+FE0E)로 정리됐다(06 X1) | 종결 | — (08 M6, 통합표 #43) |
| 14 | ~~06 H-07 지수선·H-08 매도·A-09 출금의 `--muted`~~ → **종결**(06 반영 확인). 06-viz.md가 `--line-index`·`--trade-sell`·`--flow-out` = **faint**로 고쳤다(03 §11-6 인용) | 종결 | — (08 M6, 통합표 #43) |
| 15 | H-09 예정(accent 40% 빗금)·D-05 데이터 막대(accent 45%)는 면 대비가 1.8~2.9로 3:1 미만이다. 값은 숫자가 전달하므로 장식으로 분류했고, 예정 칸은 accent 1px 외곽선(`--series-expected-line`)을 붙인다 | 규칙 | 화면 구현 |
| 16 | `color-mix(in oklab)` 운영 브라우저 지원 범위 | 적용 전제 | 운영 적용 직전 확인 |
| 17 | c2(USD) ↔ q-part ΔE 3.2/2.4. 지금은 규칙(§7-4)으로만 막는다. 오독이 확인되면 c2를 옮길 후보를 계산해야 한다 | 잔여 위험 | 비주얼 QA |
| 18 | 유채색 3% 상한을 **트리맵 제외** 기준으로 측정한다(§5-6-6). 홈은 시안 v2에서 통과했다(L 1.72% · 다크 kr 2.43%, visual/home-check.md §E). 나머지 12개 화면은 재지 않았다 | 검증(홈 완료) | 비주얼 QA(나머지 화면) |
| 19 | `--accent-fill` 적용 대상(눌린 필·매수 칩·12px 이상 막대)의 크기 경계 24×24는 07의 제안값이다 | 규칙 | 화면 구현 |
| 20 | H-07 지수선 rest(faint 55%)는 대 surface 1.88 / 1.94로 3:1 미만이다. **55% 유지·1.4.11 예외로 확정**(70% = 2.29 / 2.42도 미달, §11-6 근거). 값은 타일 숫자·hover 리드아웃·aria가 전달하므로 보조선으로 분류했다(#15와 같은 성격) | 규칙 | 화면 구현 |

---

## 11. 차트 색 매핑 (06-viz 신규 그래프 카드)

검증: `node .omc/design/viz-check.mjs` → `viz-check.out.md`. 라이트·다크 × kr(상승=빨강)·global(상승=초록) 4조합을 계산했다. `color-mix(in oklab)`는 OKLab 변환식으로 재현했고, 왕복 self-check(`#C8213A` 100% → 같은 값)를 통과했다. 판정 기준은 문서 머리와 같다(글자 4.5, 표식 3.0, ΔE00 5 미만은 혼동, 10 미만은 주의).

**공통 원칙(06 R5와 일치)**: `--rise`/`--fall`은 등락률·수익률·평가손익·시장 몫(가격·환·배당·기타 요인)에만 쓴다. 입금·출금·매수·매도·받은 배당은 accent·series-deposit·faint·ink를 쓴다. 손익 쪽 색은 모두 `var(--rise)`/`var(--fall)`을 거치므로 kr/global 전환이 자동으로 따라간다.

### 11-1. 트리맵 등락률 색 — 상승·하락 분리 맵 (H-05)

06-viz §3.2a가 단일 발산 트리맵(A)을 **상승·하락 분리안 B′**로 바꿨다. 왼쪽은 상승 맵, 오른쪽은 하락 맵이다. 넓이는 |기여금액|이고, 분할은 합계 비례를 25~75%로 자른 값이다. 색 토큰은 그대로 두고 **쓰는 방식만** 바뀐다.

| 항목 | 규칙 (B′) | 토큰 |
|---|---|---|
| 색 방향 | **맵마다 한 방향 4단계만** 쓴다. 상승 맵 = `--div-rise-1…4`, 하락 맵 = `--div-fall-1…4`. 한 맵 안에 두 색상이 섞이지 않는다 | `--div-rise-*`, `--div-fall-*` |
| 단계 경계 | \|등락률\| / P (P = 06 §3.3 기간별 범위) ≤ 25% → 1, ≤ 50% → 2, ≤ 75% → 3, 그 이상 → 4 | |
| 범위 밖 | P를 넘으면 4단계(= `--rise`/`--fall` 원색)로 **포화**한다. 라벨·툴팁은 실제 값. ◆는 쓰지 않는다 | `--div-*-4` |
| 0 근처 | \|등락률\| < 0.05%는 **두 맵에서 뺀다**. 카드 아래 '변동 없음 n종목' 주석(muted)으로 남긴다(06 §3.2a). `--div-zero`는 칸 색으로 쓰지 않고, 단계 색을 섞는 바탕값으로만 남는다 | `--div-zero`(보간 바탕) |
| 보간 비율 | 라이트 20·40·70·100%, 다크 20·38·72·100% (`color-mix(in oklab, var(--rise) t%, var(--div-zero))`) | 테마별 |
| 맵 머리 | '상승'·'하락' 머리 글자는 ink다. 손익색으로 칠하지 않는다. 방향은 위치와 머리 글자, ▲▼가 전달한다. `확대 표시` 태그(최소폭 보정이 걸린 쪽)는 `--chip-neutral-*`를 쓴다 | `--chip-neutral-*` |
| 빈 맵 | 한쪽이 0개면 28px 빈 상태 띠('하락 종목 없음')다. 면은 `--sunk`, 글자는 muted | |
| 칸 사이 · 맵 사이 | 칸 사이 2px `--div-gap`. 두 맵 사이는 8px 이상의 빈 간격이고 선은 없다 | `--div-gap` |
| 색의 뜻 (사용자 결정 D-5·D-6, 12-16) | **칸 색은 등락률 단계만 뜻한다.** 상위 5를 포함한 모든 칸을 같은 단계 규칙(`--div-rise/fall-1…4`, 라벨 `--on-div-1…4`)으로 칠한다. 상위 5 여부는 색으로 표시하지 않고 **이중 테두리 + 세 줄 표기**(이름 · 금액 · 부호 %)로만 구분한다. 범례는 단계 4칸 + '테두리 = 영향 상위 5' 한 줄이다. 이전 판의 '나머지 칸 감쇠색'(`--div-dim-*`, `--on-div-dim`)은 **폐기**했다. 상위 5 단계 2(#E5A6A4)가 비상위 감쇠 4(#E29392)와 겹치는 문제(12-home-review D-5)가 이것으로 사라진다 | `--div-rise/fall-1…4`, `--on-div-1…4` |
| 상위 5 칸 테두리 (06 §3.5.1a) | **이중 테두리**: 바깥 2px `--div-top-ring`(ink) + 그 안쪽 1px `--div-top-ring-inner`(surface). 구현은 `box-shadow: inset 0 0 0 2px var(--div-top-ring), inset 0 0 0 3px var(--div-top-ring-inner)`이다. ink 단독 2px은 9개 단계·모드 조합에서 3:1 미달이라 쓰지 않는다(아래). 라벨 크기 문턱(76×34 · 44×22)은 테두리 안쪽(가로세로 −6px)으로 판정한다(추정: 06 실측 기준과 맞는지 06에서 확인) | `--div-top-ring`, `--div-top-ring-inner` |
| 그 외 n | 각 맵 안에서 채움 없음 + 1px 점선 `--div-other-line` + 라벨 | `--div-other-line` |
| 라벨 글자 | 단계별 `--on-div-N`. 라이트는 1–3 ink, 4 흰색. 다크는 1–2 ink, 3–4 #0A1214 | `--on-div-1…4` |
| 라벨 단계 (06 §3.5.1, v3) | 칸(간격 제외) 76×34 이상 → 이름 + 부호 %, 44×22 이상 → 부호 %, 그보다 작으면 **글자 없음**. 1차안의 "16×14 이상이면 ▲/▼만" 규칙은 **삭제**했다. 상승 맵 칸은 모두 상승이라 같은 정보를 반복할 뿐이다. 방향은 맵 위치와 맵 머리(`▲ 상승 n` · `▼ 하락 n`)가 전달하고(R4), 글자 없는 칸의 값은 툴팁·키보드·스크린리더 대체 표가 전달한다(R1). 토큰 변화는 없다 | `--on-div-*` |

검증 요약(`viz-check.out.md` §1. 값은 분리안에서도 같다):

| 테마·모드 | 인접 단계 최소 ΔE (색각 3종) | 라벨 글자 최저 대비 | (참고) 같은 단계 상승 vs 하락 최소 ΔE, 단계 1·2·3·4 |
|---|---|---|---|
| L·kr | 7.8 | 4.84 | 13.3 · 22.8 · 33.2 · 41.2 |
| L·global | 7.8 | 4.82 | 1.5 · 2.9 · 5.2 · 7.7 |
| D·kr | 5.1 | 4.82 | 9.6 · 16.9 · 28.2 · 34.4 |
| D·global | 5.1 | 4.54 | 1.3 · 2.6 · 4.5 · 5.2 |

- 분리안에서 의미가 있는 지표는 **맵 안 인접 단계 구분**(5.1 이상)과 **라벨 대비**(4.54 이상)다. 둘 다 4조합에서 기준을 넘는다.
- 단일 발산 맵(A)일 때 문제였던 'global 모드 녹색맹에서 같은 단계 상승·하락이 붙는 문제'(오른쪽 참고 열, ΔE 1.3~7.7)는 **구조적으로 해소**된다. 두 색이 한 맵에서 이웃하지 않고, 방향은 위치가 전달한다(§10-11 종결).
- 단계 비율은 라벨 4.5:1을 4조합 모두에서 지키도록 탐색한 값이다. 06 원안의 균등 25·50·75%는 4.29~4.45로 미달했다.
- **상위 5 칸 테두리 대비** (`viz-check.out.md` §9). 06 §3.5.1a의 '2px --ink 테두리'를 4단계 면 위에서 쟀다.
  - ink 단독은 **9개 조합에서 3:1 미달**이다. 라이트 4단계 2.76~2.89(kr·global 상승·하락 모두), 다크 4단계 1.62~2.37, 다크 global 상승 3단계 2.51.
  - 다크 3단계 kr도 3.12 / 3.38로 간신히 통과한다.
  - 대안 ① **on-div 색 테두리**는 면 위에서 4.54~10.04로 통과한다. 하지만 라이트 4단계(흰색)와 다크 3–4단계(#0A1214)에서 칸 사이 간격(surface)과 1.00 / 1.08이 된다. 테두리가 간격과 섞여 '칸 테두리'로 보이지 않으므로 기각한다.
  - 대안 ② **이중 테두리(바깥 ink 2px + 안쪽 surface 1px)를 채택**한다. ink 링의 양쪽이 항상 surface(바깥은 2px `--div-gap`, 안쪽은 1px 링)라서, 단계 면과 상관없이 **16.26 / 15.07**이 된다(4 조합 × 8단계 모두). 안쪽 surface 1px은 면과 링을 떼어 '선택된 칸'으로 읽히게 하는 역할도 한다.
  - 표시 의미는 선(모양)이 전달하고, 상위 5 여부는 툴팁·키보드 순서·'영향 상위' 줄이 함께 전달한다(06 §3.5.1a).
- 1단계 면은 surface 대비 1.5~2.4로 낮다. 값은 넓이·라벨·툴팁이 전달하고 칸 사이 2px 간격이 경계를 만든다. 그래서 면 대비는 3:1 대상에서 뺐다.
- O-03 '지도' 토글(06 §5 W3, P2 선택)이 넓이 = 평가액인 단일 발산 맵을 쓴다면 같은 토큰으로 그릴 수 있다. 다만 그때는 global 녹색맹 문제가 다시 생긴다. 이 경우 `--div-zero` 칸(0 근처)을 되살리고, 작은 칸의 방향 표기(▲/▼)를 새로 정해야 한다. v3에서 분리 맵용 규칙은 삭제됐다.

### 11-2. (폐기) 워터폴 토큰

H-04는 §11-3 4행 발산 막대, P-05f는 현행 `ZeroBar`다. 아래 표와 대비 수치는 **이력**이다. `--wf-*` 5개는 사용처가 0건이라 §9 운영 diff에서 뺐다(10 C1·C2).

| 요소 | 토큰 | 값 |
|---|---|---|
| 입금(손익 아님) | `--wf-deposit` | series-deposit |
| 시장 몫 + (가격·환·배당·기타) | `--wf-up` | rise |
| 시장 몫 − | `--wf-down` | fall |
| 합계(증감 합계·투자손익) | `--wf-total-line` | ink 1.5px 외곽선, 채움 없음 |
| 막대 사이 연결선 | `--wf-connector` | hair-strong 점선(장식) |

| 테마·모드 | 입금 대 surface | rise | fall | 입금 vs rise ΔE 정상/적/녹 | 입금 vs fall | rise vs fall | 합계선 |
|---|---|---|---|---|---|---|---|
| L·kr | 3.18 | 5.62 | 5.89 | 59.3 / 28.7 / 25.9 | 38.2 / 33.2 / 28.6 | 41.8 / 41.2 / 54.0 | 16.26 |
| L·global | 3.18 | 5.84 | 5.62 | 23.8 / 24.8 / 26.8 | 59.3 / 28.7 / 25.9 | 65.1 / 13.2 / **7.7** | 16.26 |
| D·kr | 3.43 | 6.36 | 7.06 | 57.5 / 10.1 / 30.7 | 35.2 / 31.9 / 28.7 | 42.4 / 34.4 / 46.1 | 15.07 |
| D·global | 3.43 | 9.29 | 6.36 | 32.0 / 32.3 / 35.1 | 57.5 / 10.1 / 30.7 | 70.3 / 22.9 / **5.2** | 15.07 |

- global 모드에서도 입금(청록)은 상승(초록)과 ΔE ≥ 23.8로 떨어진다. 같은 녹색 계열이지만 혼동되지 않는다.
- global 녹색맹 rise vs fall 5.2~7.7은 위치(누적 방향)와 부호 라벨로 보완한다.

### 11-3. 발산 막대 (P-03f 묶음별 수익률 · H-04 시장 몫 4행 · P-05f 요인)

**H-04 기간 증감(06 §3.5.2, v3 결론 A)**: 시장 몫은 가격·환·배당·기타 4행 소형 발산 막대로 그린다. 색은 **`--bar-rise`/`--bar-fall` 재사용을 확인했다.** 방향은 손익색과 0축 좌우가 함께 전달하고 항목은 행 라벨이 전달하므로 범주색(`--c1~c4`)은 쓰지 않는다. 0축은 `--hair-strong`이고, 0 항목은 2px `--hair-strong` 눈금 + '0' 글자다. 새 토큰은 없다. 대비는 워터폴의 rise/fall 값(§11-2: L 5.62/5.89, D 6.36/7.06)과 같다. P-05f 원인 · 요인 행 목록도 같은 모양·토큰을 쓴다.


`--bar-rise`(rise) / `--bar-fall`(fall), '전체' 기준선은 `--ref-line`(muted 점선, 대 surface 5.77/6.60). 값은 `--rise`/`--fall`이다.

### 11-4. 경고 기준 대비 % 막대 구간 띠 (A-02)

토큰 이름 `--bullet-value`·`--bullet-limit`은 그대로 둔다. 불릿 차트는 폐기됐지만 이름만 남은 것이다(바꾸면 §9 diff와 구현 이름을 함께 바꿔야 해서 유지).

**축 정의 변경(06 §3.5.4, v3)**: 행별 독립 스케일을 버리고 6행 공통 **'경고 기준 대비 %'** 축을 쓴다. '이상이면 나쁨'은 현재 ÷ 경고 기준이고, '이하이면 나쁨'은 경고 기준 ÷ 현재다. 행은 경고에 가까운 순으로 정렬한다.
- 경고 기준(100%) 위치에 `--bullet-limit`(ink 1px 점선)을 세로로 긋는다.
- 주의선은 같은 식으로 행마다 위치가 정해지고 `--band-part`/`--band-warn` 띠 경계로 보인다. 별도 선 토큰은 없다.
- 구간 띠 토큰(`--band-*`)과 값은 그대로다.


| 띠 | 토큰 | 값 | L 색 | D 색 | ink 막대 대비 L / D | 이웃 띠 ΔE 정상/적/녹 L · D |
|---|---|---|---|---|---|---|
| 정상 | `--band-ok` | sunk | #E8EFEF | #081012 | 13.96 / 16.53 | — |
| 주의 | `--band-part` | q-part 18% on surface | #EAE1D1 | #383626 | 12.57 / 10.50 | 9.4/8.4/9.2 · 15.6/15.4/16.1 |
| 경고 | `--band-warn` | st-warn 40% on surface | #D0AD9C | #694735 | 7.86 / 7.09 | 15.9/12.3/11.3 · 18.4/7.5/10.3 |
| 현재 값 | `--bullet-value` | ink 막대 | | | | |
| 경고선(100%) | `--bullet-limit` | ink 1px 점선 | | | 경고 띠 위 7.86 / 7.09 · 정상 띠 위 13.96 / 16.53 | |

- 06 원안(`--q-part-wash`·`--st-warn-wash` 그대로)은 주의↔경고가 정상 시각에서도 ΔE 3.1(L)로 거의 같다. 녹색맹은 1.6이었다. 그래서 **명도 사다리**(정상 < 주의 < 경고 순으로 진해짐)를 만들었다. 띠 순서(왼→오)와 판정 글리프(● ◐ ◆)가 함께 의미를 전달한다.
- 06의 '경고 ◆ 매핑 [추정]'은 03 §7과 일치하므로 확정한다(범위 밖 = ◆).

### 11-5. 덤벨 (A-05·A-06 결과)

**v3 변경(06 §3.5.5)**: 결과 카드는 **금액 발산 막대(왼쪽) + 목표 편차 덤벨(오른쪽)**이다.
- 편차 축은 모든 행의 목표를 0으로 맞춘다. 그래서 `--db-target`(ink)은 행마다 같은 x에 놓이는 **0선**이 된다.
- 금액 막대는 매수 `--trade-buy`(accent, 오른쪽), 매도 `--trade-sell`(faint, 왼쪽)을 **재사용**한다(§11-6, 녹색맹 ΔE 14.0/22.5). 손익색은 쓰지 않는다.
- 덤벨 토큰 이름과 값은 그대로이고, 새 토큰은 없다.


| 요소 | 토큰 | 값 |
|---|---|---|
| 트랙 | `--db-track` | sunk |
| 허용 띠 | `--db-band` | accent 18% on surface (L #D4E6E5 · D #163C3B) |
| 현재 ● | `--db-now` | ink 채움 |
| 이후 ○ | `--db-after` | accent 2px 링 |
| 연결·화살표 | `--db-link` | muted |
| 목표 = 편차 축 0선 | `--db-target` | ink (허용 띠 위 12.61 / 10.33) |
| 범위 밖 | `--db-out` | st-warn ◆ + 점선 간격(현 트랙 규칙) |

| 테마 | 띠 vs 트랙 ΔE | ink 점(띠 위) | accent 링(띠 위) | ink vs accent ΔE 정상/적/녹 |
|---|---|---|---|---|
| L | 5.3 | 12.61 | 4.24 | 28.9 / 26.5 / 23.3 |
| D | 16.7 | 10.33 | 6.45 | 24.2 / 10.1 / 13.4 |

- `accent-wash`를 띠로 쓰면 라이트에서 트랙과 ΔE 4.2라 띠가 보이지 않는다. 24%는 링 대비가 3.88로 떨어진다. 그래서 18%를 택했다.
- 현재(●채움) vs 이후(○링)는 모양으로도 갈린다.

### 11-6. 월별 입출금 막대 (A-09)와 기타 매핑

| 요소 | 토큰 | 값 | 근거 |
|---|---|---|---|
| 입금(0 위) | `--flow-in` | accent | L 5.47 · D 9.41 |
| 출금(0 아래) | `--flow-out` | **faint** | 06 원안 muted는 녹색맹에서 accent와 ΔE **0.3**이다. faint는 14.0(L) / 22.5(D)이고 대 surface 3.48 / 3.76이다 |
| 순 금액 점 | `--flow-net` + `--flow-net-ring` | ink + 2px surface 링 | 점이 막대 위에 놓이면 ink vs accent 2.97(L) / 1.60(D)라 링이 필요하다 |
| H-07 내 투자(R2) / 지수 | `--line-mine` / `--line-index-rest` → 호버·포커스 `--line-index-hover` | accent 굵은 선 + 직접 라벨 / **faint 55%**(oklab, surface와 섞음) 가는 대시 → **ink 2px** + 끝 라벨 | v3(06 §3.5.3). 기본 상태는 '**내 투자** vs 시장 무리'다. 지수선 rest는 대 surface 1.88 / 1.94로 3:1 미만인 **보조선**이다. **55% 유지, 1.4.11 예외**(12-home-review D-11, 06 §3.5.3 d안과 같다): 70%로 올려도 2.29 / 2.42로 여전히 미달이고, 3:1을 넘기려면 85~100%(faint 원색)가 필요하다. 그러면 '내 투자 vs 시장 무리'의 위계와 호버 강조 대비가 사라진다. 지수 값은 시장 타일 숫자, 비교선 hover 리드아웃(카드 안 순위표), 키보드 이동, aria/sr 대체 표가 전달한다. 선이 안 보여도 잃는 정보가 없다. 지수 값은 타일 숫자·날짜 툴팁(5개 값)·호버 강조가 전달한다(R1). hover ink 16.26 / 15.07, line-mine과 녹색맹 ΔE 23.3 / 13.4. 타일 이름 옆 선 견본도 같은 토큰을 쓴다 |
| H-07 타일 스파크 가로 격자선 | `--spark-grid` / `--spark-grid-label` | **faint** 1px 점선 / **muted** 9px 값 라벨(오른쪽 28px 칸, D안) | 읽기 보조, **1.4.11 대상**. 선은 3.48 / 3.76, 라벨은 5.77 / 6.60. 데이터 선은 ink 1.25 실선. 규격·판정은 아래 §11-6a |
| H-08 매수 / 매도 | `--trade-buy` / `--trade-sell` | accent / **faint** | 같은 이유 |
| H-09 받음 / 예정 | `--series-primary` / `--series-expected` + `--series-expected-line` | accent / accent 40% 빗금 + accent 1px 외곽선 | 예정 면 1.82(L)는 외곽선으로 3:1 확보 |
| D-05 데이터 막대 | `--databar` | accent 45% on surface | 면 1.97 / 2.91. 숫자가 값을 전달하고(ink 글자 대비 8.24 / 5.18) 막대는 보조 |

### 11-6a. H-07 스파크 가로 격자선 + 값 라벨 (정정)

**정정**: 이전 판의 `--spark-guide`(기간 25·50·75% 날짜의 **세로** 보조선, 장식)는 **철회**한다. 사용자가 요청한 것은 y값을 가늠하는 **가로선**이었다. 세로선은 그리지 않는다. 토큰 이름은 06-viz.md 확정판에 맞춰 `--spark-grid`(선)와 `--spark-grid-label`(라벨)로 한다.

**규격 — 배치는 06 확정 D안** (실측: 06 §3.5.3 단일 실측 `h07-unify.mjs` → `h07-unify.html` → `h07-unify.out.md`, `h07-unify.png`. 1440 펼침 타일 235px, 1개월 픽스처, Pretendard·IBM Plex Sans 웹폰트, 라이트·다크. 03은 색만 정하고 배치·눈금은 06을 따른다)

| 항목 | 규칙 (D안) |
|---|---|
| 타일 열 | **왼쪽 112px 고정 열**(이름·종가 17px·변동 12px) + 오른쪽 스파크 |
| 스파크 크기 | **93×56** = 플롯 **65** + 오른쪽 라벨 칸 **28**. 타일 높이 77, 카드 210(≤ 230) |
| 라벨 위치 | **오른쪽**(플롯 오른쪽 28px 칸). 라벨 기준선은 위 12px · 아래 H−4px 안쪽(라벨 글자 상자 13px) |
| 눈금 값 | nice-number **1·2·2.5·5 × 10ⁿ**. 기간 범위 안에 **2~3개**이고 라벨 기준선 간격 **≥ 14px**인 가장 작은 간격을 쓴다. 없으면 **도메인을 가까운 눈금까지 넓혀** 2~3개를 만든다 |
| 1개월 눈금 | 코스피 3,400 / 3,500 / 3,600 · 코스닥 900 / 950 · 원/달러 1,340 / 1,360 / 1,380 · **S&P 500 6,650 / 6,700 / 6,750**(14.9px, 확장 없음) · 나스닥 23,000 / 24,000 · 원/100엔 940 / 960 |
| 라벨 글자 | 9px, 굵기 500, `--f-num`(IBM Plex Sans) 탭 숫자, 천 단위 쉼표. 간격이 1 미만일 때만 소수 |
| 실측 판정 (D, 6타일 × 라이트·다크) | 라벨끼리 겹침 **0** · 라벨 vs 이름·종가·변동 **0** · 라벨 잘림 **0** · 변동 글자 플롯 침범 **0** · 스파크 타일 밖 **0** · 최소 눈금 간 14.9px · 최소 플롯 폭 65 |

**이전 03 배치(96×40, 라벨 왼쪽)의 정정**:
- 이전 판은 "라벨을 오른쪽에 두면 나스닥 종가 '22,418.90'과 2~3건 겹친다"며 왼쪽 라벨을 택했다. 그 겹침은 **왼쪽 열이 1fr로 늘어난 배치**에서만 생긴다. 이때 종가 열과 스파크 칸이 맞붙기 때문이다.
- **112px 고정 열**에서는 오른쪽 라벨이 종가·변동 열과 물리적으로 떨어져 겹침이 **0건**이다(h07-unify D).
- 반대로 03 배치(C안: 1fr · 96×40 · 왼쪽 라벨)는 같은 조건에서 라벨끼리 겹침 8건, 스파크가 타일 밖으로 넘침 6건이었다. 그래서 철회한다.
- 이전 03 실측 산출물(`spark-grid-measure.*`)은 서체 조건과 타일 구조가 달라 D안 수치와 어긋나므로 삭제했다. 데이터 파일 `spark-grid-data.js`는 h07-unify가 쓰므로 남긴다.

**대비 판정 — 최종: 1.4.11 대상, `--spark-grid` = `faint` 1px 점선** (`viz-check.out.md` §8, 화면 확인 `h07-unify.png`)

06과 04의 판정이 엇갈려서 두 근거를 비교했다.

| 쟁점 | 06 안 (hair-strong 1.61, 1.4.11 비대상) | 04 안 (#788B8E 3.57, 1.4.11 대상, 1px 점선) | 03 판정 |
|---|---|---|---|
| 선이 필요한가 | 값은 라벨·종가·툴팁이 전달하므로 선 없이도 정보 손실이 없다 | 사용자가 **가로선으로 y값을 가늠**하려고 요청했다 | **04 쪽.** 라벨은 '선의 높이 값'만 알려 준다. 데이터 점이 그 높이의 위·아래 어디에 있는지는 **선을 따라 눈으로 이어야** 읽힌다. 그래서 이 선은 사용자가 요청한 과업(y값 추측)을 이해하는 데 필요한 그래픽 객체이고, WCAG 1.4.11 대상이다(https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html). 종가·툴팁은 끝값·한 점 값이라 '기간 중 어느 높이였나'를 대신하지 못한다 |
| 데이터 선과의 위계 | 격자선을 faint로 올리면 데이터 선(faint)과 같은 색이 된다 | 데이터 선은 진한 1.5px 실선 | **03 이전 근거 철회.** 현행 코드의 스파크 데이터 선은 faint가 아니라 **`--ink` 1.25px 실선**이다(home.css:96 `.cl-hm-spark-line`, holdings.css:52 `.hd-spark-line`). 06 스케치의 faint 선을 기준으로 삼은 것이 잘못이었다. 데이터 선이 ink면 3:1 격자선이 들어가도 위계(데이터 > 격자)가 유지된다 |
| 값 | hair-strong | 라이트 #788B8E, 다크 #56696B | **기존 `--faint` 재사용**(새 hex 없음). 아래 표 |

| 후보 (격자선) | 대 surface L / D | sunk 위 L / D | 호버 면(ink-wash) 위 L / D | 데이터 선 ink와 대비 L / D | 판정 |
|---|---|---|---|---|---|
| hair-strong (06) | 1.61 / 1.65 | 1.38 / 1.81 | 1.43 / 1.39 | 10.12 / 9.12 | 3:1 미달 |
| #788B8E / #56696B (04) | 3.57 / **3.03** | 3.06 / 3.32 | 3.18 / **2.54** | 4.56 / 4.98 | 다크 호버에서 미달. 다크 값은 이번 개정 전의 faint(#56696B)다 |
| **`--faint` #7A8D90 / #64787B (03 최종)** | **3.48 / 3.76** | 2.98 / 4.13 | **3.09 / 3.16** | 4.68 / 4.00 | 타일 면(surface)·호버 면 모두 3:1 통과 |

- 최종: `--spark-grid: var(--faint)`. 라이트는 04 값과 ΔE 1 미만으로 사실상 같은 색이다. 다크는 03 §9에서 올린 faint(#64787B)를 그대로 쓰므로 04 다크값의 호버 미달(2.54)도 함께 해소된다.
- 조건: 타일 배경은 surface다. 호버·선택 표시에 **sunk 면을 쓰지 않는다.** 라이트 faint는 sunk 위에서 2.98로 3:1 미만이다. 호버는 ink-wash(3.09)나 테두리로 한다.
- 라벨: `--spark-grid-label` = muted 9px(5.77 / 6.60, 글자 4.5 통과). 라벨과 격자선은 ΔE ≈ 14로 갈린다.

**데이터 선과 구분이 유지되는가 — 유지된다** (캡처 `h07-unify.png`, D안 6타일 × 라이트·다크)

| 구분 단서 | 격자선 | 데이터 선 | 차이 |
|---|---|---|---|
| 명도 | faint (3.48 / 3.76) | ink (16.26 / 15.07) | 둘 사이 대비 **4.68 / 4.00**, ΔE 정상/적/녹 ≈ 37 / 34(색각이상에서도 같음. 명도 차라서다) |
| 선 모양 | **1px 점선**(2 2) | **1.25px 실선**(round join) | 모양이 다르다. 데이터 선이 격자선과 같은 높이로 평행하게 지나가도 점선 사이로 실선이 보인다 |
| 형태 | 수평 직선 + 왼쪽 값 라벨 | 꺾은선 + 끝점 표식 | 가로 직선과 꺾은선은 형태로 갈린다 |

- 세 단서(명도·선 모양·형태)가 겹으로 작동하므로 색만으로 구분하지 않는다(1.4.1).
- 끝점 표식(rise·fall·accent)과 격자선은 대비 1.57~2.50으로 가깝다. 하지만 끝점은 r 2.5 채움 원이고 격자선은 1px 점선이라 모양으로 갈린다. 끝점은 늘 데이터 선 끝에 있어 위치로도 읽힌다.
- 이전 판에서 기각 근거로 쓴 'faint는 데이터 선과 같은 색', 'muted면 선이 데이터보다 진해짐'은 06 스케치(데이터 선 = faint)를 전제로 한 것이었다. 현행 코드 기준(데이터 선 = ink)으로는 성립하지 않아 **철회**한다.

### 11-7. 툴팁 한 벌 (`.cl-tip` 포함)

- 현행 `.cl-tip`은 surface 면 + shadow-pop + hair 테두리다(cl.css:93, 312). 제목 ink, 라벨 muted, 값 ink, 주석 body를 쓴다(cl.css:94-98). 별도 토큰은 없다.
- 1차안의 레일 툴팁(라이트 ink 반전)과 모양이 달라 정합이 깨졌었다. 그래서 **`--tooltip-*` 한 벌**로 합쳤다. `.cl-tip`의 현행 값을 토큰으로 올렸으므로 라이트 화면 변화는 없다.

| 테마 | 면 | 제목·값 ink | 라벨 muted | 주석 body | 면 vs surface ΔE |
|---|---|---|---|---|---|
| L | #FFFFFF (surface-2 = surface, 그림자로 띄움) | 16.26 | 5.77 | 10.27 | 0.0 |
| D | #18262A (surface-2) | 13.39 | 5.87 | 9.73 | 3.6 |

- 다크에서는 현행 surface(#111B1E)보다 한 단 밝은 면으로 바뀐다. 차트 위에 뜬 툴팁이 카드 면과 구분된다.
- 레일 이름 툴팁도 같은 토큰을 쓴다(§6 '툴팁' 행).


### 11-8. 호버 카드 별칭 (11-hover.md 넘김)

11-hover.md §3(표현 틀)의 신규 이름 5개를 별칭으로 확정한다. 새 색은 없다.

| 토큰 | 값 | 쓰임 | 대비 L / D (`shell-contrast.out.md`) |
|---|---|---|---|
| `--tooltip-hero` | `var(--tooltip-fg)`(ink) | 툴팁 ② 핵심 20px 값. 손익 값이면 `--rise`/`--fall`이 덮는다 | ink / tooltip-bg 16.26 / 13.39 |
| `--link-ring` | `var(--accent)` | 연동 강조 테두리(다른 카드의 같은 항목), 이유 칩 면 | (테두리) 대 surface 5.47 / 9.41 |
| `--on-link-ring` | `var(--on-accent)` | 이유 칩 글자 | **on-accent / accent 5.47 / 9.18** — 통과 |
| `--scrub-pill-bg` | `var(--ink)` | 스크럽형 x 날짜·y 값 알약 면 | — |
| `--scrub-pill-fg` | `var(--surface)` | 알약 글자 | **surface / ink 16.26 / 15.07** — 통과 |

- 이유 칩은 작은 면(높이 18 안팎)이라 `--accent-fill`(§5-7, 24×24 초과 면 전용) 대상이 아니다. 그래서 `--accent`를 쓴다.
- 다크 알약은 밝은 면(ink #E6F0EF)에 어두운 글자다. 다크 화면에서 가장 밝은 면이 되지만, 크기가 작고 스크럽 중에만 보인다.

---

## 12. 다크 모드 상승색 검토 — "다크에서는 상승 초록이 더 맞아 보인다"

질문: 다크 모드에서 상승을 초록으로 바꾸는 것이 객관적으로 적합한가.
계산: `node .omc/design/dark-rise-check.mjs` → `dark-rise-check.out.md`(수식은 viz-check.mjs와 같다).
시각: `visual/home-1440-dark.png`(다크 kr), `visual/home-1440-global-dark.png`(다크 global).

### 12-1. 관례 — 상승색은 '테마'가 아니라 '시장 지역'을 따른다

| 서비스 | 다크 모드 상승 / 하락 | 근거 | 확인 수준 |
|---|---|---|---|
| 토스증권 웹 | **빨강 / 파랑**(다크 C 0.21 / 0.18) | 07 §1: `[data-theme=dark]` CSS 블록 직접 파싱(2026-12-15 수집) | 확인 |
| 업비트 | 기본 빨강 양봉 / 파랑 음봉. 화면 모드(데이/다크) 전환은 있다 | 차트 설명 글 https://inblog.ai/coinmrk/upbitchart , 화면 모드: https://www.blockmedia.co.kr/archives/99082 (2019) | 기본색은 2차 출처. **다크에서 색이 바뀌는지는 확인 불가** |
| 키움 영웅문 | 다크모드 스킨이 있고 색약모드 항목이 있다. 배색은 사용자 설정 | https://download.kiwoom.com/hero4_help_new/qa03.htm , https://wikidocs.net/252045 | **다크 기본 상승색은 확인 불가**(국내 HTS 관례상 빨강, 추정) |
| 삼성증권 mPOP | — | 공개 문서를 찾지 못함 | **확인 불가** |
| TradingView | 초록 / 빨강(테마와 무관) | 07 §1(라이브러리 기본값 `#089981`/`#F23645`, hex는 미확인) | 색 계열 확인, hex 미확인 |
| Robinhood | 초록 / 주황빨강(다크 지향) | 07 §1(제3자 값) | 제3자 |

- 조사한 범위에서 **테마에 따라 상승 의미 색을 바꾸는 서비스는 없었다.** 국내는 다크에서도 빨강↑이고(토스 확인), 해외는 라이트에서도 초록↑이다.
- '다크 = 초록'이라는 인상은 해외 트레이딩 터미널(TradingView·Bloomberg·Robinhood)이 다크 중심이라서 생긴 **연상**이다. 다크라서 초록이 맞는 것은 아니다(추정: 노출 경험에 따른 학습 효과).

### 12-2. 지각 — 수치

| 지표 | 다크 kr (빨강↑ #FF6B79 · 파랑↓ #6CA5FF) | 다크 global (초록↑ #6CD27A · 빨강↓ #FF6B79) |
|---|---|---|
| 글자 대비(canvas / surface) | ↑ 6.88 / 6.36 · ↓ 7.63 / 7.06 | ↑ **10.04 / 9.29** · ↓ 6.88 / 6.36 |
| 상승 vs 하락 ΔE 정상 / 적색맹 / **녹색맹** / 청색맹 | 42.4 / 34.4 / **46.1** / 74.4 | 70.3 / 22.9 / **5.2** / 65.9 |
| 트리맵 4단계 같은 단계 상승 vs 하락(§11-1, 녹색맹 포함 최소) | 9.6 · 16.9 · 28.2 · 34.4 | **1.3 · 2.6 · 4.5 · 5.2** |
| 트리맵 라벨 최저 / 인접 단계 최소 ΔE | 4.82 / 5.1 | 4.54 / 5.1 |
| OKLCH 밝기 L(상승) | 0.714 | 0.781(더 밝다) |

- 두 모드 모두 AA를 넘는다. **'초록이 더 잘 보인다'는 인상의 정체는 명도다.** 초록 L 0.781은 빨강 L 0.714보다 밝아 다크 바탕에서 대비가 1.5배(9.29 vs 6.36)다.
- 결정적 차이는 **색각이상**이다. 다크 global의 상승·하락은 녹색맹에서 ΔE **5.2**로 붙는다. 다크 kr은 46.1이다. 국내 남성의 약 6%가 적록 색각이상이다(일반 통계, 출처 미첨부). 그런 사용자에게 global은 방향을 부호·▲▼에만 의존하게 만든다.
- 트리맵은 상승·하락 분리안(§11-1)이라 위치가 방향을 전달한다. 그래서 global의 약점이 구조로 가려진다. 하지만 H-04 4행 발산 막대, 발산 막대, 표 숫자색에서는 그대로 드러난다.

### 12-3. 정서 — "다크에서 빨강이 경고처럼 읽힌다"

| 쌍 (다크) | ΔE 정상 / 적 / 녹 / 청 | 해석 |
|---|---|---|
| kr 상승 red ↔ 실패 q-bad #FF7A92 | 5.4 / 7.9 / 5.5 / 4.3 | 상승이 실패색과 가깝다 |
| kr 상승 red ↔ 경고 st-warn #EE8857 | 18.8 / 14.3 / 7.1 / 6.3 | 충분히 떨어져 있다 |
| global 하락 red ↔ 실패 q-bad | 5.4 / 7.9 / 5.5 / 4.3 | **같은 충돌이 하락 쪽으로 옮겨 갈 뿐**이다(의미 방향은 맞는다) |
| global 상승 green ↔ 정상 q-ok | **0 / 0 / 0 / 0** | 상승 = 정상, **같은 값**(§10 #4) |
| global 상승 green ↔ 강조 accent #2DD4BF | 17.5 / 18.2 / 24.3 / **4.9** | 청색맹에서 상승과 강조(활성 필·링크·내 투자 선)가 붙는다 |

- '빨강 = 위험' 연상은 실재한다(추정: 문화권 공통 신호색). 하지만 국내 사용자에게 시세판의 빨강은 학습된 '오름'이다. 실패와의 근접(ΔE 5.4)은 모드를 바꿔도 없어지지 않고 상승에서 하락으로 옮겨 갈 뿐이다. 이 충돌은 이미 글리프 규칙(✖ 실패 vs ▲ 상승, §7)이 막는다.
- 우리 다크 빨강은 이미 토스 다크보다 채도가 낮다(C 0.18 vs 0.21, 07 §1). 다크에서 '튄다'는 인상은 채도보다 **면적**의 영향이 크다. 시안의 트리맵 상승 맵이 화면 오른쪽 위에서 가장 큰 유채색 면이다.

### 12-4. 일관성 — 모드마다 상승색이 바뀌면

- 테마가 '시스템'이면 OS 설정을 따른다(theme.jsx:45). OS를 일몰 자동 전환으로 두면 저녁에 다크로 바뀐다. 그러면 **같은 날 같은 화면에서 상승 색이 빨강에서 초록으로 바뀐다.** 숫자 색만 보고 읽는 습관(국내 사용자의 주된 읽기 방식)에서는 오독 위험이 가장 큰 변화다.
- 라이트로 찍은 캡처와 다크로 본 화면의 색 의미가 반대가 된다. 공유·기록 맥락에서도 혼동이 생긴다.
- 사용자가 이미 상승색 설정(O3 '상승색', kr/global)을 갖고 있다. 모드 연동은 이 설정을 '테마에 따라 덮어쓰는 숨은 규칙'이 된다.
- 조사한 범위에 이런 서비스는 없다(§12-1). 즉 학습 비용을 줄여 줄 선례가 없다.

### 12-5. 시안 시각 평가 (스크린샷 직접 확인)

| 관찰 | 다크 kr | 다크 global |
|---|---|---|
| 첫인상 | 오른쪽 위 트리맵 상승 맵의 빨강 면이 가장 강하다. 패널 `✕ 1` 배지·footer `✕ 실패 1` 칩과 같은 분홍 계열이라 **화면 전체가 '경고가 많다'고 느껴진다** | 초록 면이 차분해 보인다. 다크 터미널 인상과 맞는다 |
| 손익 vs 상태 | 상승(빨강)과 실패 배지가 같은 계열이다 | 하락(빨강)과 실패 배지가 같은 계열이다. 패널의 `◆ 2`(주황)와는 둘 다 구분된다 |
| 강조색과 | 하락 파랑과 청록 강조(1개월 필·내 투자 선)가 잘 갈린다 | 상승 초록과 청록 강조가 **한 무리로 보인다**(총자산 수익률 `▲ +0.19%`와 '1개월' 필이 같은 녹청 계열) |
| 숫자 판독 | 빨강·파랑 숫자 모두 잘 읽힌다 | 초록 숫자가 더 밝아 눈에 먼저 들어온다 |

- 사용자가 '초록이 적합해 보인다'고 느낀 데는 실제 근거가 있다. 다크 kr 시안에서 **빨강 면적이 크고 실패 배지와 같은 계열**이라 화면이 경고 일색으로 읽히기 때문이다. 다만 이 문제는 '상승 = 초록'으로만 풀 수 있는 것이 아니다.

### 12-6. 선택지 비교와 추천

| 선택지 | 장점 | 단점 | 판정 |
|---|---|---|---|
| **① 현행: 사용자 설정 kr/global, 모드 무관 (기본 kr)** | 관례(국내 다크도 빨강↑)와 일치한다. 녹색맹 구분 46.1. 모드를 바꿔도 의미가 바뀌지 않는다. 초록 선호 사용자는 O3에서 global을 고른다 | 다크에서 빨강 면이 실패색과 같은 계열이라 '경고 일색' 인상(§12-5) | **추천** |
| ② 다크 기본만 global | 다크 인상이 차분하다. 해외 터미널과 비슷하다 | 녹색맹 ΔE 5.2. 상승 = q-ok 같은 값. 상승 ↔ 강조 청색맹 4.9. **시스템 테마에서 하루에 의미가 뒤집힌다.** 선례 없음 | 비추천 |
| ③ kr 유지 + 다크 빨강 조정 | 실패색과 떨어뜨릴 수 있다. 후보 #EB5F6A는 q-bad와 ΔE 5.4 → 9.0(녹색맹 5.5 → 8.5), st-warn 18.8 유지, 글자 5.32 | 트리맵 3단계 라벨이 4.79 → **4.19로 미달**해 §11-1 단계 비율을 다시 맞춰야 한다. 명도가 내려가 다크 상승 숫자 존재감이 약해진다 | 보류(②의 대안으로는 유효, 단독 이득은 작음) |
| ④ 손익색은 그대로, 다크 '경고 일색' 인상만 줄임 | 원인(면적·실패 배지와 같은 계열)을 직접 다룬다. 관례·색각·일관성을 모두 지킨다 | 손익색 문제를 '해결'하지는 않는다 | **①과 함께 추천** |

**결론: ① 현행 유지(기본 kr, 사용자 설정, 모드 무관) + ④ 보완.** 다크에서 상승 초록이 '적합해 보이는' 이유는 초록의 명도와 해외 터미널 연상이다. 판독성·관례 근거는 아니다. 모드 연동 global(②)은 녹색맹 구분(46.1 → 5.2)과 의미 일관성을 잃고, 선례도 없다.

④ 보완안(토큰 값 변경 없음, 비주얼 단계 규칙):
1. 유채색 3% 상한(§5-6-6)을 다크 홈에서 먼저 잰다. → **완료**(§12-7): 트리맵 제외 측정으로 판정하고, 다크 kr 2.43%로 통과했다.
2. 다크 실패 표시(`✕` 배지·칩)를 손익 빨강과 '면 vs 글리프'로 가른다. 실패는 wash 면 + ✖ 글리프, 손익은 숫자색이다(§7-4와 같은 원리).
3. 그래도 다크 빨강이 '실패처럼' 읽힌다는 피드백이 남으면 ③을 진행한다. 그때 §11-1 다크 단계 비율을 다시 탐색한다(#EB5F6A 기준 3단계 라벨 4.19 → 4.5 확보).
4. 초록을 원하는 사용자를 위해 O3 '상승색' 설정의 노출을 유지한다. 다크에서 global을 쓰면 위 §12-3 위험(q-ok 같은 값)이 남는다는 점은 §10 #4로 계속 추적한다.

### 12-7. ④ 보완 확정 값 — 트리맵 측정 예외 · 실패 표시 외곽선형

**v1 측정·추정(이력)** (`chroma-area.mjs`·`chroma-project.mjs` → `chroma-area.out.md`, 07 §2-3 기준: HSV 채도 > 0.45 · 명도 > 0.3, 2px 간격):

| 시안 | 화면 유채색 | 트리맵 몫 | 상위 5 칸 안 | 상위 5 외 트리맵 | 상위 5 외 감쇠 후 추정 |
|---|---|---|---|---|---|
| 라이트 kr (`home-1440-first.png`) | 6.27% | 76% | 2.07 | 2.68 | **≈ 3.6%** |
| 다크 kr (`home-1440-dark.png`) | 7.33% | 70% | 2.13 | 3.02 | **≈ 4.3%** |
| 다크 global (`home-1440-global-dark.png`) | 7.04% | 69% | 2.15 | 2.72 | **≈ 4.3%** |

- 다크 홈이 3% 상한을 넘는 주원인은 **트리맵(유채색의 70~76%)**이다(§12-5 관찰을 수치로 확인).
- 상위 5 칸 좌표는 시안 눈대중(±3px)이고, 감쇠 후 수치는 '상위 5 외 칸이 유채색 판정 밖으로 내려간다'는 가정의 추정이다. v2 시안으로 다시 잰다.

**v2 실측과 판정 (사용자 결정: 데이터 인코딩 그래프는 측정에서 제외, §5-6-6)** — `visual/home-check.md` §E, `chroma.ps1`. 트리맵 카드 사각형 (949,302)–(1408,622)을 뺐다.

| 캡처 | v1 | v2 (전체) | **v2 트리맵 제외** | 판정(≤ 약 3%) |
|---|---|---|---|---|
| 라이트 첫 화면 | 6.27% | 3.67% | **1.72%** | 통과 |
| 다크 첫 화면(kr) | 7.33% | 5.92% | **2.43%** | 통과 |
| 라이트 전체 페이지 | 5.68% | 3.63% | **2.14%** | 통과 |
| 다크 전체 페이지 | 6.62% | 5.51% | **2.81%** | 통과 |
| 다크 + global | 7.04% | 4.38% | **2.43%** | 통과 |

- **판정: 홈은 3% 원칙을 지킨다.** 트리맵 밖 유채색(강조·손익 숫자·막대·배지)이 1.7~2.8%다.
- 트리맵 자체는 측정에서 빠진다. 위 v2 수치는 감쇠가 있던 시안 기준이지만 트리맵 카드를 뺀 값이라, 감쇠 폐기(아래) 후에도 그대로 유효하다.
- 트리맵이 화면 유채색에서 차지하는 몫(v2 다크 kr 5.92 − 2.43 = 약 3.5%p)은 참고 수치로만 기록한다. 감쇠 폐기로 이 몫은 늘어난다. 특히 다크 빨강 면적이 커지는데, **측정 예외라 허용한다**(사용자 결정).

**트리맵 감쇠 폐기 (사용자 결정 D-5·D-6, 2026-12-16)**:
- 결정: 칸 색은 등락률 단계만 뜻한다. 모든 칸(상위 5 포함)을 `--div-rise/fall-1…4`로 같은 규칙으로 칠한다. 상위 5는 이중 테두리(`--div-top-ring` + `--div-top-ring-inner`)와 세 줄 표기로만 구분한다(§11-1).
- 폐기 토큰: `--div-dim-rise-1…4`, `--div-dim-fall-1…4`(라이트 비율 10/20/35/50, 다크 7/13/25/35), `--on-div-dim`. §9 diff에서 삭제했다(신규 토큰 136 → 127).
- 폐기 이유:
  - 감쇠 칸과 상위 5 칸의 색이 겹쳐 '색 = 등락률'이라는 읽기가 깨졌다. 라이트 상위 5 단계 2 #E5A6A4가 비상위 감쇠 4 #E29392보다 연했다. 다크도 #7E5659와 #785558이 사실상 같은 색이었다(12-home-review D-5).
  - 다크 감쇠 칸은 hair-strong 바탕 보간이라 탁해 보였다(#785558·#426382, D-6).
  - 감쇠의 목적이던 3% 상한은 트리맵 측정 예외(§5-6-6)로 해소됐다.
- 남는 검증: 라벨 대비는 §11-1 단계표(라이트 최저 4.82, 다크 4.54)와 같고, 상위 5 이중 테두리 대비는 16.26 / 15.07이다(§11-1, `viz-check.out.md` §9). 감쇠 검증 절(§10)은 이력으로만 남는다.

**실패 표시 외곽선형**: 패널 `✖ n` 배지와 footer 실패 칩은 빨강 면 대신 **글리프 + 1px 테두리**로 그린다. 손익 빨강(숫자·면)과 '면 vs 선'으로 갈리고, 다크의 '경고 일색' 인상을 줄인다.

| 토큰 | 이전 | 확정 | 대비 L / D |
|---|---|---|---|
| `--side-badge-bad-bg` | q-bad(채움) | **transparent** | — |
| `--side-badge-bad-fg` | on-q-bad | **q-bad** | 대 side-bg 6.25 / 7.05, 활성 항목 위 5.46 / 6.11 |
| `--side-badge-bad-line`(신규) | — | **q-bad** 1px | 대 side-bg 6.25 / 7.05 |
| `--chip-bad-bg` | q-bad-wash | **transparent** | — |
| `--chip-bad-fg` | q-bad | q-bad | 대 foot-bg 6.25 / 7.05 |
| `--chip-bad-line`(신규) | — | **q-bad** 1px | 6.25 / 7.05 |

- `--on-q-bad`는 쓰임이 없어진다. 지우지 않고 예약으로 둔다(채움 배지가 다시 필요할 때).
- 범위 밖 배지(`--side-badge-warn-*`, st-warn 채움 ◆)는 그대로다. 주황이라 손익 빨강과 ΔE 18.8 이상 떨어져 있다.
