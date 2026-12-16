# Task: 콜드 스타트 구현 시험 — docs/redesign 만으로 화면 개발이 가능한가

## 목적
다른 에이전트가 docs/redesign 문서만 읽고 화면을 개발할 수 있는지 실제로 시험한다. 당신은 이 프로젝트의 설계 과정을 전혀 모르는 개발자 역할이다.

## 규칙 (엄격)
- 읽어도 되는 것: C:\Users\BV-HYUNHAEJUN\orca\asset-sample\docs\redesign\ 아래 전부(이 경로는 원본 작업 폴더의 미커밋 파일이니 절대 경로로 읽는다), 당신 워크트리의 src/·public-sample/·package.json 등 코드.
- 읽으면 안 되는 것: .omc/ 아래 전부(설계 원천·시안 이력). 문서가 .omc 를 가리켜도 열지 말고 '원천 의존'으로 기록한다.
- 코드는 이 워크트리(새 child worktree)에서만 수정한다. 원본 작업 폴더 수정 금지. 커밋하지 않는다(필요하면 로컬 커밋은 허용, push 금지).

## 할 일
1. docs/redesign/00-README.md 의 안내대로 읽고, 01 §3 이관 계획의 ① 토큰, ② 셸, ⑤ 홈 중 총자산 카드(H-03 + H-04) 와 분리 트리맵(H-05)을 실제로 구현한다. ③ 라우트는 셸 내비가 동작하는 최소한(새 경로 + 옛 주소 리다이렉트 몇 개)만.
2. `npm ci` 후 `npm run build:sample` 이 통과해야 하고, `npm run preview:sample`(또는 dev:sample)로 띄워 headless 브라우저로 1440×900 스크린샷을 찍어 docs/redesign/assets/home-1440-first.png 와 비교한다. 또 docs/redesign/tools/ 의 검증 도구(qa·textcheck·color-audit·chroma-area)를 README 대로 실제로 돌려 쓸 수 있는지 확인하고 결과를 기록한다.
3. 작업 내내 '갭 로그'를 남긴다: 문서만으로 결정할 수 없어 추측한 곳, 문서끼리 모순된 곳, 문서가 .omc 원천에 의존해 의미가 빈 곳, 코드 근거(파일:라인)가 틀린 곳, 값이 빠진 곳(색·크기·간격·데이터 필드·API), 시안(assets/home.html)을 봐야만 알 수 있었던 곳. 각 항목: 위치(문서 § ), 무엇이 부족했나, 내가 한 추측, 심각도(차단/큼/작음).
4. 결과 판정: '문서만으로 개발 가능 / 보완 필요 / 불가' 와 근거, 보완해야 할 문서 수정 목록(문서·절·추가할 내용).

## 산출물
- 워크트리 안의 구현 코드(커밋 안 해도 됨)와 스크린샷.
- 갭 로그 보고서: C:\Users\BV-HYUNHAEJUN\orca\asset-sample\.omc\design\17-dryrun-impl-2.md (이 파일 쓰기만 예외로 허용)
완료 시 worker_done 에 판정, 갭 수(차단/큼/작음), 핵심 갭 10줄 이내, 스크린샷 경로.
