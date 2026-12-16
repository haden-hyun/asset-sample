# w22 — 문서 수정 일괄 반영 + 인수인계 정리

현재 checkout, 브랜치 `redesign`(별도 워크트리 없음). 커밋은 이 워커가 단계별로 한다. **push 금지.** `git add <경로>`와 `git commit -F <파일>`을 따로 실행한다(&&·heredoc 금지, 메시지는 파일로). 커밋 메시지 끝에 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. `.omc/`와 `.claude/settings.local.json`은 커밋하지 않는다. `src/`는 고치지 않는다.

## 1단계 — 문서 수정 일괄 반영 (커밋 1개 이상)
입력(모두 읽고 하나도 빠뜨리지 말 것):
- 사용자 결정: `.omc/design/22-docfix-queue.md` F1~F4 (최우선)
- 구현 ①②③ 요청 7건: `.omc/design/19-impl-123.md` §5
- 팝업 요청: `docs/redesign/06-overlays.md` §11
- 성과 요청: `docs/redesign/05-performance.md` §8.2
- 와이어 대조 요청 W21-1~7: `.omc/design/21-wire-all.md`

규칙:
- 대상은 00-README, 01, 02, 03, 04 (05·06은 '요청 반영 완료' 표시만 추가 가능).
- F2: `tokens.css`가 아니라 03의 토큰 정의와 `docs/redesign/assets/tokens.diff`의 `--hair-strong` 값을 라이트·다크 모두 surface 대비 3:1 이상으로 올리고 실측 대비값을 03에 적는다(계산은 `tools/color-audit.mjs` 방식). 실제 `src/styles/tokens.css` 반영은 01 이행 단계에 남은 작업으로 적는다.
- F3: '투자손익' → '시장'을 02 §4.3·§5, 03 문구, 04/05 참조 전부에서 일관되게.
- 정본 간 모순이 생기면 고치기 전에 `.omc/design/23-docfix-log.md`에 적고 더 보수적인 쪽을 택한다. 판단이 사용자 몫이면 '미결'로 01 미결 목록에 넣는다.
- 기능 정의 총수가 바뀌면(06의 X-08·X-09) 02 검산 줄을 고친다.
- 반영 내역 표(요청 ID → 문서·절 → 처리: 반영/기각/미결 + 이유)를 `.omc/design/23-docfix-log.md`에 남긴다.
- 끝나면 `node docs/redesign/tools/textcheck.mjs`를 바뀐 문서에 돌려 위반 0을 확인한다.

## 2단계 — 인수인계 문서 (커밋 1개)
목적: 다른 세션이 `docs/redesign/`만 읽고 이어서 작업할 수 있게 한다.
1. `docs/redesign/07-progress.md` 신규:
   - 현재 상태 한 단락, 단계별 커밋 표(`git log main..redesign --oneline` 전부, 무엇을 했는지 한 줄씩)
   - 코드 이행 ①~⑧ 진행 상황(①②③ 완료, ④ hover 공통 Tip ~ ⑧ 남음; 01 §3 기준), 각 단계의 남긴 것(19-impl-123 §4 요약: 제목 중복, 760 이하 설정 접근, 배지 hover 카드 등)
   - 결정 기록(F1~F4 + 그동안 대화에서 확정된 것: 01·02·03의 결정 기록 절을 가리키는 링크로, 중복 서술 금지)
   - 미결·위험(재산정 제외 수익률 가격 기준 불일치 +7.43 vs +8.28, 운영 API 확인 항목, 높이 미정 27카드, 실제 Tab 순서·스크린리더 미확인, CPI·INVESTED 집계 대기)
   - 다음 세션 시작 절차(읽는 순서, 빌드·검증 명령, 브랜치 규칙)
2. `docs/redesign/notes/` 신규: `.omc/design/`에서 다시 볼 가치가 있는 것만 **요약 재작성**(원문 복사 금지, 각 1~2쪽):
   - `research.md` ← 02-research.md, 07-color-bench.md (참고 사이트·차용/기각 근거)
   - `verification.md` ← 08/10/14 검증, 15~18 콜드스타트 결과, 19-impl-123 §2 검증 수치
   - `viz-decisions.md` ← 06-viz.md·11-hover.md 중 정본(03)에 안 들어간 대안 비교·기각 근거
   - 정본 01~06에 이미 있는 내용은 쓰지 말고 링크만.
3. `00-README.md` 색인에 05·06·07·notes·wireframe 행 추가, 읽는 순서 갱신.
4. 커밋.

## 보고
worker_done 에 커밋 해시들, 요청 처리 수(반영/기각/미결), 남은 미결 목록을 적는다.
