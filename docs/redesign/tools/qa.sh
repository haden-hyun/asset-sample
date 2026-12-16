#!/bin/sh
# 홈 시안 QA·캡처(headless Edge 또는 Chrome). 어느 폴더에서든 실행한다.
#   QA:   sh docs/redesign/tools/qa.sh <뷰포트 폭> <뷰포트 높이> "<쿼리>"          → ?qa 결과(<pre class="qa-out">) 출력
#   캡처: sh docs/redesign/tools/qa.sh <뷰포트 폭> <뷰포트 높이> "<쿼리>" <png 경로>  → 창 = 뷰포트 크기로 스크린샷
# --dump-dom 은 창이 뷰포트보다 24×92 크다(Windows Edge 실측). QA 는 이 값을 스스로 더한다.
# 브라우저 경로: 환경 변수 BROWSER(없으면 Windows Edge 기본 위치).
B="${BROWSER:-/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe}"
HERE="$(cd "$(dirname "$0")" && pwd)"
F="$HERE/../assets/home.html"
if command -v cygpath >/dev/null 2>&1; then U="file:///$(cygpath -m "$F")"; else U="file://$(cd "$(dirname "$F")" && pwd)/home.html"; fi
W=$1; H=$2
if [ -n "$4" ]; then
  O="$4"; if command -v cygpath >/dev/null 2>&1; then O="$(cygpath -m "$O")"; fi
  "$B" --headless=new --disable-gpu --hide-scrollbars --window-size=$W,$H --virtual-time-budget=8000 --screenshot="$O" "$U?$3" >/dev/null 2>&1
else
  "$B" --headless=new --disable-gpu --hide-scrollbars --window-size=$((W + 24)),$((H + 92)) --virtual-time-budget=8000 --dump-dom "$U?qa&$3" 2>/dev/null | sed -n '/<pre class="qa-out"/,/<\/pre>/p'
fi
