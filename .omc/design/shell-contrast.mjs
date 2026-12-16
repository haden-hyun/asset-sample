// 확정 프레임(패널 240/56 · 헤더 56 · footer 32) 컴포넌트 토큰 대비 — 03-color.md §6. rgba 는 바로 아래 면에 합성해서 잰다.
const hex=h=>{h=h.replace("#","");return [0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255)};
const lin=c=>c<=0.04045?c/12.92:((c+0.055)/1.055)**2.4, lum=r=>{const[a,b,c]=r.map(lin);return .2126*a+.7152*b+.0722*c};
const cr=(a,b)=>{const[x,y]=[lum(a),lum(b)].sort((p,q)=>q-p);return (x+.05)/(y+.05)};
const P=(v,bg)=>{if(v.startsWith("#"))return hex(v);const[r,g,b,a]=v.match(/\(([^)]+)\)/)[1].split(",").map(Number);return [r,g,b].map((c,i)=>c/255*a+bg[i]*(1-a))};
console.assert(Math.abs(cr([1,1,1],[0,0,0])-21)<1e-9);
const TH={
 L:{canvas:"#F2F6F6",surface:"#FFFFFF",sunk:"#E8EFEF",s2:"#FFFFFF",hair:"#DCE5E4","hair-strong":"#C1CFCD",ink:"#0F2328",body:"#2F4449",muted:"#56696E",faint:"#7A8D90",accent:"#0F766E","accent-wash":"#E3F3F0","on-accent":"#FFFFFF","ink-wash":"rgba(15,35,40,.06)",
    "q-ok":"#2A7330","q-part":"#8C5A00","q-bad":"#B8243F","st-warn":"#8A3208","q-part-wash":"rgba(140,90,0,.09)","q-bad-wash":"rgba(184,36,63,.09)","st-warn-wash":"rgba(138,50,8,.08)","on-q-bad":"#FFFFFF","on-st-warn":"#FFFFFF"},
 D:{canvas:"#0A1214",surface:"#111B1E",sunk:"#081012",s2:"#18262A",hair:"#1F2E31","hair-strong":"#2E4245",ink:"#E6F0EF",body:"#BFD0CE",muted:"#8EA3A3",faint:"#64787B",accent:"#2DD4BF","accent-wash":"#0F2A28","on-accent":"#04201D","ink-wash":"rgba(230,240,239,.07)",
    "q-ok":"#6CD27A","q-part":"#EBB04A","q-bad":"#FF7A92","st-warn":"#EE8857","q-part-wash":"rgba(235,176,74,.10)","q-bad-wash":"rgba(255,122,146,.10)","st-warn-wash":"rgba(238,136,87,.12)","on-q-bad":"#0A1214","on-st-warn":"#0A1214"}};
// [영역, 토큰, 전경, 배경(면 위 합성 순서: 바닥면 → 위 면), 기준]
const ROWS=[
 ["패널","--side-line(hair) vs canvas","hair","surface","면구분",["canvas"]],
 ["패널 P1","--side-brand-fg","ink","surface","4.5"],
 ["패널 P1","[샘플] --tag-sample-fg / -bg","body","sunk","4.5"],
 ["패널 P2","--side-find-fg / --side-find-bg","muted","sunk","4.5"],
 ["패널 P2","--side-find-bg vs side-bg (입력형 버튼 면)","sunk","surface","면구분"],
 ["패널 P3","--side-group-label","muted","surface","4.5"],
 ["패널 P3","--side-fg (2depth)","muted","surface","4.5"],
 ["패널 P3","--side-fg-hover / --side-item-hover","ink","ink-wash","4.5",["surface"]],
 ["패널 P3","--side-fg-active / --side-item-active","accent","accent-wash","4.5"],
 ["패널 P3","--side-indicator 3px / side-item-active","accent","accent-wash","3.0"],
 ["패널 P3","--side-badge-warn-fg / -bg (목표 대비 범위 밖 n)","on-st-warn","st-warn","4.5"],
 ["패널 P3","--side-badge-warn-bg vs side-bg","st-warn","surface","3.0"],
 ["패널 P3","--side-badge-warn-bg vs side-item-active","st-warn","accent-wash","3.0"],
 ["패널 P3","--side-badge-bad-fg(q-bad) / side-bg — 외곽선형(§12-7)","q-bad","surface","4.5"],
 ["패널 P3","--side-badge-bad-line 1px vs side-bg","q-bad","surface","3.0"],
 ["패널 P3","--side-badge-bad-fg / side-item-active(활성 항목 위 글자)","q-bad","accent-wash","4.5"],
 ["레일 56","--side-badge-dot-warn vs side-bg","st-warn","surface","3.0"],
 ["레일 56","--side-badge-dot-bad vs side-bg","q-bad","surface","3.0"],
 ["레일 56","--rail-icon","muted","surface","3.0"],
 ["레일 56","--rail-icon-active / side-item-active","accent","accent-wash","3.0"],
 ["레일 56","--tooltip-fg / --tooltip-bg (레일 이름·.cl-tip 공용)","tooltip-fg","tooltip-bg","4.5"],
 ["툴팁","--tooltip-label (muted) / --tooltip-bg","muted","tooltip-bg","4.5"],
 ["툴팁","--tooltip-note (body) / --tooltip-bg","body","tooltip-bg","4.5"],
 ["헤더","--head-line(hair) vs canvas","hair","surface","면구분",["canvas"]],
 ["헤더","--head-crumb (그룹 경로)","muted","surface","4.5"],
 ["헤더","--head-title","ink","surface","4.5"],
 ["헤더","--head-asof (MM/DD 종가)","body","surface","4.5"],
 ["헤더","--head-sub (화면 부제)","muted","surface","4.5"],
 ["헤더","--skeleton (기준일 로딩) vs head-bg","sunk","surface","면구분"],
 ["footer","--foot-line(hair) vs canvas","hair","surface","면구분",["canvas"]],
 ["footer F-L","--foot-fg-strong (주의 n·정상)","ink","surface","4.5"],
 ["footer F-L","--foot-dot-ok ●","q-ok","surface","3.0"],
 ["footer F-L","--foot-dot-part ◐","q-part","surface","3.0"],
 ["footer F-L","--foot-dot-bad ✖","q-bad","surface","3.0"],
 ["footer F-C","--chip-neutral-fg / -bg (휴장·갱신 중)","body","sunk","4.5"],
 ["footer F-C","--chip-part-fg / -bg (재산정 n·환율 지연·배당 지연)","q-part","q-part-wash","4.5",["surface"]],
 ["footer F-R","--foot-fg (집계 시각)","muted","surface","4.5"],
 ["footer F-R","--chip-bad-fg / foot-bg — 외곽선형(§12-7, '확인 실패 hh:mm' [제안])","q-bad","surface","4.5"],
 ["footer F-R","--chip-bad-line 1px vs foot-bg","q-bad","surface","3.0"],
 ["호버(§11-8)","--on-link-ring / --link-ring(이유 칩)","on-accent","accent","4.5"],
 ["호버(§11-8)","--scrub-pill-fg / --scrub-pill-bg(알약)","surface","ink","4.5"],
 ["호버(§11-8)","--tooltip-hero / --tooltip-bg(20px 값)","ink","s2","4.5"],
 ["footer F-R","[샘플] --tag-sample-fg / -bg","body","sunk","4.5"],
];
for(const m of ["L","D"]){TH[m]["tooltip-bg"]=TH[m].s2;TH[m]["tooltip-fg"]=TH[m].ink;}
const out=["| 영역 | 토큰(전경 / 배경) | 라이트 | 다크 | 기준 | 판정 |","|---|---|---|---|---|---|"];
for(const [area,name,fg,bg,need,under=["surface"]] of ROWS){
  const v=m=>{const T=TH[m];let base=hex(T[under[0]]);const b=P(T[bg],base);return need==="면구분"?cr(P(T[fg],b),base):cr(P(T[fg],b),b)};
  const [l,d]=[v("L"),v("D")];const ok=need==="면구분"?"선(장식)":(Math.min(l,d)>=+need?"통과":"**미달**");
  out.push(`| ${area} | ${name} | ${l.toFixed(2)} | ${d.toFixed(2)} | ${need} | ${ok} |`);
}
console.log(out.join("\n"));
