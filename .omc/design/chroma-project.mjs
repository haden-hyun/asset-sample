// 03 §12-7: '상위 5 외 칸 감쇠' 효과 추정 — 트리맵 영역 유채색 중 상위 5 칸 사각형 안의 몫만 남긴다고 보고 화면 유채색 %를 다시 계산한다.
import { readPng, chroma } from "./chroma-area.mjs";
const TM=[968,370,1378,612], TOP5=[[972,374,1063,457],[1069,374,1158,457],[972,462,1050,537],[1170,374,1275,457],[1281,374,1375,457]]; // home-1440 시안 좌표(눈대중, ±3px)
const rows=["| 이미지 | 화면 유채색 % | 트리맵 영역 몫 | 상위 5 칸 안 유채색(화면 %) | 상위 5 외 트리맵 유채색(화면 %) | 감쇠 후 추정 화면 % |","|---|---|---|---|---|---|"];
for(const f of ["home-1440-first","home-1440-dark","home-1440-global-dark"]){const img=readPng(`visual/${f}.png`),all=chroma(img),tm=chroma(img,TM);
 const tmPct=all.total*tm.share/100; let top=0;for(const r of TOP5){const c=chroma(img,r);top+=all.total*c.share/100}
 rows.push(`| ${f} | ${all.total.toFixed(2)} | ${tm.share.toFixed(0)}% | ${top.toFixed(2)} | ${(tmPct-top).toFixed(2)} | **${(all.total-(tmPct-top)).toFixed(2)}** |`)}
console.log(rows.join("\n"));
