03 이 v2 용 토큰을 확정했습니다(03-color.md §11-8, §12-7, §9). 홈 v2 에 그대로 적용하고 유채색 면적을 재측정해 주세요.
[공통] --tooltip-hero:var(--tooltip-fg); --link-ring:var(--accent); --on-link-ring:var(--on-accent); --scrub-pill-bg:var(--ink); --scrub-pill-fg:var(--surface); --on-div-dim:var(--ink); --side-badge-bad-bg:transparent; --side-badge-bad-fg:var(--q-bad); --side-badge-bad-line:var(--q-bad); --chip-bad-bg:transparent; --chip-bad-fg:var(--q-bad); --chip-bad-line:var(--q-bad);
[라이트] --div-dim-rise-N / --div-dim-fall-N = color-mix(in oklab, var(--rise 또는 --fall) T%, var(--div-zero)), T = 10/20/35/50 (N=1..4), div-zero = sunk
[다크] 같은 식, T = 7/13/25/35, div-zero = hair-strong
[규칙] 상위 5 칸은 기존 --div-rise/fall-N + 이중 테두리(inset 0 0 0 2px var(--div-top-ring), inset 0 0 0 3px var(--div-top-ring-inner)), 나머지 칸은 --div-dim-*-N 과 라벨 --on-div-dim. 실패 배지·칩은 1px 테두리 + ✖ 글리프, 면 투명.
03 추정치: 감쇠 후 유채색 L 약 3.6%, D 약 4.3% — v2 에서 실측해 home-check.md 에 기록(다크 kr 하락 3·4단계가 경계값이라 판정 방식 명시). 참고로 04 §2.10 에 hover 공통 규칙이 반영됐고 비교선 패널 위치는 'home-check.md 의 v2 확정안을 따름'으로 되어 있으니 확정 위치를 home-check.md 에 분명히 적어 주세요.
