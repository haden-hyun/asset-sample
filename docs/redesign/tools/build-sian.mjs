// 시안 전체를 단일 HTML 하나로 묶는다(색인 + 화면별 시안을 iframe srcdoc 로). claude.ai 아티팩트 · 공유용.
// 사용: node docs/redesign/tools/build-sian.mjs [출력 경로]   (기본 저장소 최상위 sian.html)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = process.argv[2] || path.resolve(ROOT, "../../sian.html");

/** [그룹, [[이름, 설명(명사구), 파일(docs/redesign 기준), 오른쪽 꼬리]]] */
const GROUPS = [
  ["개요 · 포트폴리오", [
    ["홈", "점검 띠 · 자산 추이 · 시장 타일", "assets/home.html", "/"],
    ["보유", "트리맵 · 표 · 종목 드로어(매매 세로 점선 · 너비 조정 · 구분 칩 T8)", "assets/portfolio.html", "/portfolio"],
    ["성과", "KPI 3칸 · 재산정 띠 · 수익률 · 요인 · 종목 기여 · 하락 폭", "assets/performance.html", "/performance"],
    ["거래내역", "입출금 · 매매 한 표, 종류 필 6개 · 구분 칩 T8", "assets/trades.html", "/trades"],
    ["배당", "계좌별 누적 막대(예상 3개월) · 지급 내역 메인 색 4단계 · 증감 칩 · 빈 칸 빗금", "assets/dividend.html", "/dividend"],
    ["쏠림", "규칙 6 · 지수 칸 4 · 상위 10 · 비중 분포 · 조치 링크", "assets/concentration.html", "/concentration"],
    ["수기 입력", "입력 폼 · 확인 창 · 입력 내역", "assets/data.html", "/manual"],
  ]],
  ["계획", [
    ["목표 · 보기", "목표 대비 · 헤더 '편집' 전환", "assets/allocation.html", "/allocation"],
    ["목표 · 편집", "비중 스테퍼 · 합계 · 저장 · 이탈 확인", "assets/allocation-settings.html", "/allocation/settings"],
    ["납입", "배분 결과 · 종목 모두 펼치기", "assets/allocation-contrib.html", "/allocation/contrib"],
    ["리밸런싱", "배분 결과 · 실행 뒤 쏠림 줄", "assets/allocation-rebal.html", "/allocation/rebal"],
  ]],
  ["관리", [
    ["데이터 흐름", "묶음 접기 · 실패 칸 자동 펼침 · 단계별 상태", "assets/data-lineage.html", "/data/lineage"],
    ["색상", "토큰 · 대비 · 상승색 · 색각 미리보기", "assets/colors.html", "/data/colors"],
    ["팝업 · 드로어 · 찾기", "P · D · M 오버레이, 용어 ? 클릭 토글팁", "assets/overlays.html", "공통"],
  ]],
  ["채택 제안 (비교 시안)", [
    ["쏠림 위치 · 보강", "안 0 · A · B · C 비교", "proposals/concentration-place/concentration-place.html", "C"],
    ["배당 v4", "막대 색 · 입체 · 지급 내역 램프 비교", "proposals/dividend-v4/dividend-v4.html", "P1 · 메인 색"],
    ["배당 v3", "계좌별 누적 · 히트맵 정비 비교", "proposals/dividend-v3/dividend-v3.html", "안 1 · (b)"],
    ["데이터 흐름 v3", "현행 · 직교 묶음선 · 묶음 접기 · 상태 행렬", "proposals/lineage-v3/lineage-v3.html", "B"],
    ["주의 ◆ 색", "다크 값 · 배지 형 비교", "proposals/warn-color/compare.html", "W2"],
    ["구분 칩 v2", "배경 채움 없는 안 비교", "proposals/side-column-v2/compare.html", "T8"],
    ["메뉴 재구성 IA v2", "안 A · B · C 비교", "proposals/ia-v2/ia-v2.html", "안 B"],
    ["드로어 구분 열", "15안 비교, 회색조 · 색각 토글", "proposals/trade-marks/side-column.html", "M → T8"],
    ["매수 · 매도 차트 표식", "A~D 비교", "proposals/trade-marks/trade-marks.html", "C 매매 띠(2026-12-18 세로 점선 + 종가 점으로 대체)"],
    ["배당 추이", "현행 · A~E 비교", "proposals/dividend-trend/dividend-trend.html", "A"],
    ["배당 지급 내역", "현행 · 히트맵 · 스트립 · 월별 표 비교", "proposals/dividend-history/dividend-history.html", "→ v4"],
    ["hover 클릭 · 지연 분리", "현행 · A~E 토글, 같은 궤적 측정", "proposals/hover/hover.html", "E"],
    ["꺾은선 면 채움", "세로 그라데이션 · 기준선 분리 · 면 없음", "proposals/line-fill/line-fill.html", "차트별"],
    ["입체감", "데이터 평면, 카드만 라이트 그림자 · 다크 윗변 빛", "proposals/depth/depth.html", "R + DK5"],
  ]],
];

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const docs = {};
let rows = "";
for (const [g, items] of GROUPS) {
  rows += `<h2>${esc(g)}</h2><div class="list">`;
  for (const [name, desc, file, tail] of items) {
    docs[file] = fs.readFileSync(path.join(ROOT, file), "utf8");
    rows += `<button data-f="${file}"><span><b>${esc(name)}</b> →<i>${esc(desc)}</i></span><code>${esc(tail)}</code></button>`;
  }
  rows += "</div>";
}
// </script 가 문자열 안에서 스크립트를 닫지 않게
const data = JSON.stringify(docs).replace(/<\/(script)/gi, "<\\/$1").replace(/<!--/g, "<\\!--");

const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>자산 대시보드 재설계 시안</title><style>
:root{color-scheme:dark}*{box-sizing:border-box}body{margin:0;background:#060B0D;color:#DDE6E8;font:14px/1.5 system-ui,"Pretendard","Malgun Gothic",sans-serif}
#idx{max-width:720px;margin:0 auto;padding:40px 20px 60px}.meta{font:12px ui-monospace,monospace;color:#8FA3A8}
h1{font-size:26px;margin:6px 0 8px}p{color:#B4C3C6;margin:0 0 24px}h2{font-size:13px;color:#8FA3A8;margin:26px 0 8px;font-weight:600}
.list{border:1px solid #1E2B2F;border-radius:10px;overflow:hidden;background:#0C1416}
.list button{all:unset;box-sizing:border-box;display:flex;justify-content:space-between;align-items:center;gap:16px;width:100%;padding:12px 16px;border-top:1px solid #1E2B2F;cursor:pointer}
.list button:first-child{border-top:0}.list button:hover,.list button:focus-visible{background:#132024}
b{color:#F2F7F8}span{color:#2EC4A9}i{display:block;font-style:normal;color:#8FA3A8;font-size:12px}code{font:12px ui-monospace,monospace;color:#8FA3A8;white-space:nowrap}
#view{display:none;position:fixed;inset:0;background:#fff}#view iframe{border:0;width:100%;height:100%}
#back{position:fixed;left:50%;transform:translateX(-50%);bottom:6px;z-index:2;padding:6px 12px;border-radius:16px;border:1px solid #1E2B2F;background:#0C1416;color:#DDE6E8;cursor:pointer;font:12px system-ui,sans-serif}
.foot{margin-top:28px;font-size:12px;color:#8FA3A8}
</style></head><body>
<div id="idx"><div class="meta">redesign 브랜치 · IA v2 · ${new Date().toISOString().slice(0, 10)}</div>
<h1>자산 대시보드 재설계 시안</h1>
<p>메뉴 4그룹 12항목 구성의 확정 시안 · 채택 제안 비교 시안. 화면 오른쪽 아래 토글로 라이트 · 다크와 상태 변형 전환.</p>
${rows}
<div class="foot">원본: 저장소 docs/redesign/assets/ · docs/redesign/proposals/*/ 의 HTML. 앱: npm run dev:sample.</div></div>
<div id="view"><button id="back">← 목록</button><iframe title="시안"></iframe></div>
<script>const D=${data};
const view=document.getElementById("view"),fr=view.querySelector("iframe");
document.querySelectorAll("[data-f]").forEach(b=>b.onclick=()=>{fr.srcdoc=D[b.dataset.f];view.style.display="block";location.hash=b.dataset.f});
document.getElementById("back").onclick=()=>{view.style.display="none";fr.srcdoc="";history.replaceState(null,"",location.pathname)};
const h=decodeURIComponent(location.hash.slice(1));if(D[h])document.querySelector('[data-f="'+h+'"]').click();
</script></body></html>`;

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, html);
console.log(OUT, `${(html.length / 1024 / 1024).toFixed(2)} MB · 시안 ${Object.keys(docs).length}장`);
