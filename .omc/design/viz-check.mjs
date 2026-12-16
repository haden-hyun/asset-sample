// 06-viz 신규 차트 색 검증 — 03-color.md §11. 라이트/다크 × kr/global 4조합.
// color-mix(in oklab, A t%, B) 를 그대로 재현해 대비비(WCAG)·CIEDE2000·색각이상(Machado 2009 sev 1.0)을 잰다.
const hex=h=>{h=h.replace("#","");return [0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255)};
const toHex=r=>"#"+r.map(c=>Math.round(Math.min(1,Math.max(0,c))*255).toString(16).padStart(2,"0")).join("").toUpperCase();
const lin=c=>c<=0.04045?c/12.92:((c+0.055)/1.055)**2.4, unlin=c=>c<=0.0031308?12.92*c:1.055*c**(1/2.4)-0.055;
const lum=r=>{const[a,b,c]=r.map(lin);return .2126*a+.7152*b+.0722*c};
const cr=(a,b)=>{const[x,y]=[lum(a),lum(b)].sort((p,q)=>q-p);return (x+.05)/(y+.05)};
const M={protan:[[.152286,1.052583,-.204868],[.114503,.786281,.099216],[-.003882,-.048116,1.051998]],deutan:[[.367322,.860646,-.227968],[.280085,.672501,.047413],[-.01182,.04294,.968881]]};
const sim=(r,t)=>!M[t]?r:M[t].map(w=>{const l=r.map(lin);return unlin(Math.min(1,Math.max(0,w[0]*l[0]+w[1]*l[1]+w[2]*l[2])))});
const lab=rgb=>{const[r,g,b]=rgb.map(lin);const x=[(0.4124*r+0.3576*g+0.1805*b)/0.95047,0.2126*r+0.7152*g+0.0722*b,(0.0193*r+0.1192*g+0.9505*b)/1.08883].map(t=>t>216/24389?Math.cbrt(t):(24389/27*t+16)/116);return[116*x[1]-16,500*(x[0]-x[1]),200*(x[1]-x[2])]};
const de=(c1,c2)=>{const[L1,a1,b1]=lab(c1),[L2,a2,b2]=lab(c2),R=Math.PI/180,C1=Math.hypot(a1,b1),C2=Math.hypot(a2,b2),Cb=(C1+C2)/2,G=.5*(1-Math.sqrt(Cb**7/(Cb**7+25**7))),p1=a1*(1+G),p2=a2*(1+G),Cp1=Math.hypot(p1,b1),Cp2=Math.hypot(p2,b2),h=(b,a)=>{const v=Math.atan2(b,a)/R;return v<0?v+360:v},h1=h(b1,p1),h2=h(b2,p2);let dh=h2-h1;if(Cp1*Cp2===0)dh=0;else if(dh>180)dh-=360;else if(dh<-180)dh+=360;const dH=2*Math.sqrt(Cp1*Cp2)*Math.sin(dh/2*R),Lb=(L1+L2)/2,Cpb=(Cp1+Cp2)/2;let hb=h1+h2;if(Cp1*Cp2!==0)hb=Math.abs(h1-h2)>180?(hb+(hb<360?360:-360))/2:hb/2;const T=1-.17*Math.cos((hb-30)*R)+.24*Math.cos(2*hb*R)+.32*Math.cos((3*hb+6)*R)-.2*Math.cos((4*hb-63)*R),SL=1+.015*(Lb-50)**2/Math.sqrt(20+(Lb-50)**2),SC=1+.045*Cpb,SH=1+.015*Cpb*T,RT=-2*Math.sqrt(Cpb**7/(Cpb**7+25**7))*Math.sin(60*Math.exp(-(((hb-275)/25)**2))*R);return Math.sqrt(((L2-L1)/SL)**2+((Cp2-Cp1)/SC)**2+(dH/SH)**2+RT*((Cp2-Cp1)/SC)*(dH/SH))};
// sRGB ↔ OKLab (Björn Ottosson) — CSS color-mix(in oklab) 와 같은 보간
const toOk=rgb=>{const[r,g,b]=rgb.map(lin);const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);return[.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s]};
const fromOk=([L,a,b])=>{const l=(L+.3963377774*a+.2158037573*b)**3,m=(L-.1055613458*a-.0638541728*b)**3,s=(L-.0894841775*a-1.291485548*b)**3;return[4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s].map(c=>unlin(Math.min(1,Math.max(0,c))))};
const mix=(A,t,B)=>{const a=toOk(A),b=toOk(B);return fromOk(a.map((v,i)=>v*t+b[i]*(1-t)))};
const over=(c,a,bg)=>c.map((v,i)=>v*a+bg[i]*(1-a));
console.assert(Math.abs(cr([1,1,1],[0,0,0])-21)<1e-9&&de(hex("#123456"),toHex(mix(hex("#123456"),1,hex("#FFFFFF"))).length?hex("#123456"):0)<0.5,"self-check");
console.assert(toHex(mix(hex("#C8213A"),1,hex("#FFFFFF")))==="#C8213A","oklab roundtrip");

const BASE={L:{surface:"#FFFFFF",sunk:"#E8EFEF",hair:"#DCE5E4","hair-strong":"#C1CFCD",ink:"#0F2328",body:"#2F4449",muted:"#56696E",accent:"#0F766E","accent-wash":"#E3F3F0","series-deposit":"#4C9E91",red:"#C8213A",blue:"#1F5FCC",green:"#2A7330","q-part":"#8C5A00","st-warn":"#8A3208",white:"#FFFFFF","s2":"#FFFFFF"},
            D:{surface:"#111B1E",sunk:"#081012",hair:"#1F2E31","hair-strong":"#2E4245",ink:"#E6F0EF",body:"#BFD0CE",muted:"#8EA3A3",accent:"#2DD4BF","accent-wash":"#0F2A28","series-deposit":"#2A7A70",red:"#FF6B79",blue:"#6CA5FF",green:"#6CD27A","q-part":"#EBB04A","st-warn":"#EE8857",white:"#0A1214","s2":"#18262A"}};
const STEPS_OF=th=>(process.env["STEPS_"+th]||process.env.STEPS||(th==="L"?"20,40,70,100":"20,38,72,100")).split(",").map(Number); const STEPS=STEPS_OF("L");
const ZERO={L:process.env.ZL||"sunk",D:process.env.ZD||"hair-strong"};
const f=n=>n.toFixed(2), f1=n=>n.toFixed(1);
const out=[];const P=s=>out.push(s);
const minCVD=(a,b)=>Math.min(...["normal","protan","deutan"].map(t=>de(sim(a,t),sim(b,t))));
const triple=(a,b)=>["normal","protan","deutan"].map(t=>f1(de(sim(a,t),sim(b,t)))).join(" / ");

P(`## 1. 트리맵 등락률 발산 스케일 — 단계 t = L ${STEPS_OF("L").join("·")}% · D ${STEPS_OF("D").join("·")}%, 0 = L:${ZERO.L} · D:${ZERO.D}`);
P("| 테마·모드 | 쪽 | 단계 t | 색(hex) | 대 surface | 잉크 글자 | on 글자(흰/짙은) | 권장 글자 | 이전 단계와 ΔE 정상/적/녹 |");
P("|---|---|---|---|---|---|---|---|---|");
const summary=[];
for(const th of ["L","D"])for(const mode of ["kr","global"]){
  const T=BASE[th],rise=hex(mode==="kr"?T.red:T.green),fall=hex(mode==="kr"?T.blue:T.red),zero=hex(T[ZERO[th]]),S=hex(T.surface),ink=hex(T.ink),on=hex(T.white);
  const sides={rise:[zero],fall:[zero]};
  for(const [side,C] of [["rise",rise],["fall",fall]]){let prev=zero;
    for(const t of STEPS_OF(th)){const c=mix(C,t/100,zero);sides[side].push(c);const ci=cr(ink,c),co=cr(on,c);
      P(`| ${th}·${mode} | ${side} | ${t} | ${toHex(c)} | ${f(cr(c,S))} | ${f(ci)} | ${f(co)} | ${ci>=co?"잉크":"on"} ${f(Math.max(ci,co))} | ${triple(prev,c)} |`);prev=c}}
  // 같은 단계 상승 vs 하락 (색각이상)
  const pair=STEPS_OF(th).map((t,i)=>f1(minCVD(sides.rise[i+1],sides.fall[i+1]))).join(" · ");
  const lowLabel=Math.min(...[...sides.rise.slice(1),...sides.fall.slice(1)].map(c=>Math.max(cr(ink,c),cr(on,c))));
  const adj=Math.min(...["rise","fall"].flatMap(s=>sides[s].slice(1).map((c,i)=>minCVD(sides[s][i],c))));
  summary.push(`| ${th}·${mode} | ${f1(de(zero,S))} | ${pair} | ${f1(adj)} | ${f(lowLabel)} |`);
}
P("\n| 테마·모드 | 0색 vs surface ΔE | 같은 단계 상승 vs 하락 최소 ΔE(정상·적·녹 중 최소), 단계별 | 인접 단계 최소 ΔE(색각 3종 중 최소) | 라벨 글자 최저 대비 |");
P("|---|---|---|---|---|");summary.forEach(P);

P("\n## 2. (폐기·이력) 워터폴 — 입금(series-deposit) vs 시장 몫(rise/fall), 합계 외곽선(ink). --wf-* 는 03 §9 에서 삭제됨");
P("| 테마·모드 | 입금 대 surface | rise 대 surface | fall 대 surface | 입금 vs rise ΔE 정상/적/녹 | 입금 vs fall | rise vs fall | 합계 외곽선 ink 대 surface | 연결선 hair-strong 대 surface |");
P("|---|---|---|---|---|---|---|---|---|");
for(const th of ["L","D"])for(const mode of ["kr","global"]){const T=BASE[th],S=hex(T.surface),dep=hex(T["series-deposit"]),rise=hex(mode==="kr"?T.red:T.green),fall=hex(mode==="kr"?T.blue:T.red);
  P(`| ${th}·${mode} | ${f(cr(dep,S))} | ${f(cr(rise,S))} | ${f(cr(fall,S))} | ${triple(dep,rise)} | ${triple(dep,fall)} | ${triple(rise,fall)} | ${f(cr(hex(T.ink),S))} | ${f(cr(hex(T["hair-strong"]),S))} |`)}

const BAND_A=+(process.env.BAND_A||.18), BAND_W=+(process.env.BAND_W||.40);
P(`\n## 3. A-02 경고 기준 대비 % 막대 구간 띠(불릿 폐기, 띠 토큰 유지) — 정상 sunk · 주의 q-part ${BAND_A*100}% · 경고 st-warn ${BAND_W*100}% (surface 위 합성), 현재 값 막대 ink`);
P("| 테마 | 띠 | 색 | 대 surface ΔE | ink 막대 대비 | 이웃 띠와 ΔE 정상/적/녹 |");P("|---|---|---|---|---|---|");
for(const th of ["L","D"]){const T=BASE[th],S=hex(T.surface),ok=hex(T.sunk),part=over(hex(T["q-part"]),BAND_A,S),warn=over(hex(T["st-warn"]),BAND_W,S);
  const old=[over(hex(T["q-part"]),th==="L"?.09:.10,S),over(hex(T["st-warn"]),th==="L"?.08:.12,S)];
  for(const [n,c,prev] of [["정상",ok,null],["주의",part,ok],["경고",warn,part]])P(`| ${th} | ${n} | ${toHex(c)} | ${f1(de(c,S))} | ${f(cr(hex(T.ink),c))} | ${prev?triple(prev,c):"—"} |`);
  P(`| ${th} | (참고) 06 원안 wash 주의↔경고 | ${toHex(old[0])}/${toHex(old[1])} | ${f1(de(old[0],S))}/${f1(de(old[1],S))} | | ${triple(old[0],old[1])} |`)}

P("\n## 4. 덤벨 — 현재 ●(ink) · 이후 ○(accent 링) · 허용 띠 · 트랙(sunk)");
P("| 테마 | 허용 띠 후보 | 색 | 띠 vs 트랙 ΔE | 띠 vs surface ΔE | ink 점 대비(띠 위) | accent 링 대비(띠 위) | ink vs accent ΔE 정상/적/녹 |");P("|---|---|---|---|---|---|---|---|");
for(const th of ["L","D"]){const T=BASE[th],S=hex(T.surface),track=hex(T.sunk),ink=hex(T.ink),acc=hex(T.accent);
  for(const [n,c] of [["accent-wash",hex(T["accent-wash"])],["accent 18%",over(acc,.18,S)],["accent 24%",over(acc,.24,S)]])
    P(`| ${th} | ${n} | ${toHex(c)} | ${f1(de(c,track))} | ${f1(de(c,S))} | ${f(cr(ink,c))} | ${f(cr(acc,c))} | ${triple(ink,acc)} |`)}

P("\n## 5. 월별 입출금 막대 — 입금 accent · 출금 faint · 순 금액 점 ink(2px surface 링)");
P("| 테마 | 입금 대 surface | 출금 대 surface | 입금 vs 출금 ΔE 정상/적/녹 | 순 점 ink 대 입금 | 순 점 ink 대 출금 |");P("|---|---|---|---|---|---|");
for(const th of ["L","D"]){const T=BASE[th],S=hex(T.surface),a=hex(T.accent),m=hex(th==="L"?"#7A8D90":"#64787B"),i=hex(T.ink);P(`| ${th} | ${f(cr(a,S))} | ${f(cr(m,S))} | ${triple(a,m)} | ${f(cr(i,a))} | ${f(cr(i,m))} |`)}

P("\n## 6. 툴팁 한 벌(--tooltip-*: .cl-tip 데이터 툴팁 + 레일 이름 툴팁) — 면 = surface-2(다크 #18262A)");
P("| 테마 | 제목 ink | 라벨 muted | 값 ink | 주석 body | 면 vs surface ΔE |");P("|---|---|---|---|---|---|");
for(const th of ["L","D"]){const T=BASE[th],b=hex(T.s2);P(`| ${th} | ${f(cr(hex(T.ink),b))} | ${f(cr(hex(T.muted),b))} | ${f(cr(hex(T.ink),b))} | ${f(cr(hex(T.body),b))} | ${f1(de(b,hex(T.surface)))} |`)}
console.log(out.join("\n"));
// 월별 출금 후보(입금 accent 와 명도 차로 분리) — 03 §11-5
if(process.env.FLOW){P("\n## 5b. 출금 후보");P("| 테마 | 후보 | 대 surface | vs 입금 accent ΔE 정상/적/녹 |");P("|---|---|---|---|");
 for(const th of ["L","D"]){const T=BASE[th],S=hex(T.surface),a=hex(T.accent);for(const c of process.env["FLOW_"+th].split(","))P(`| ${th} | ${c} | ${f(cr(hex(c),S))} | ${triple(a,hex(c))} |`)}
 console.log(out.slice(out.findIndex(l=>l.includes("5b."))).join("\n"));}
// 7. 06 의 나머지 소규모 매핑
{const rows=["\n## 7. 기타 매핑 — H-07 비교선 · H-08 매수/매도 · H-09 받음/예정 · D-05 데이터 막대","| 테마 | 항목 | 색 | 대 surface | 비교 대상 ΔE 정상/적/녹 |","|---|---|---|---|---|"];
 for(const th of ["L","D"]){const T=BASE[th],S=hex(T.surface),a=hex(T.accent),m=hex(T.muted),fa=hex(th==="L"?"#7A8D90":"#64787B");
  const exp=over(a,.40,S),bar=over(a,.45,S);
  rows.push(`| ${th} | H-07 내 수익률 accent vs 지수 muted(대시로 구분) | — | ${f(cr(a,S))} / ${f(cr(m,S))} | ${triple(a,m)} |`);
  rows.push(`| ${th} | H-08 매수 accent vs 매도 faint | — | ${f(cr(a,S))} / ${f(cr(fa,S))} | ${triple(a,fa)} |`);
  rows.push(`| ${th} | H-09 예정 = accent 40% 빗금 vs 받음 accent | ${toHex(exp)} | ${f(cr(exp,S))} | ${triple(a,exp)} |`);
  rows.push(`| ${th} | D-05 데이터 막대 accent 45% · 위 숫자 ink | ${toHex(bar)} | ${f(cr(bar,S))} | ink 글자 대비 ${f(cr(hex(T.ink),bar))} |`);}
 console.log(rows.join("\n"));}
// 8. 06-viz §3.5(v3) 넘김분 — 스파크 보조선, H-07 지수선 55%·호버 ink, 쏠림 경고선 ink 점선, 편차 축 0선
{const rows=["\n## 8. 06 §3.5 v3 넘김분 (H-07 스파크는 가로 격자선 --spark-grid + 값 라벨 --spark-grid-label)","| 테마 | 항목 | 색 | 대 surface | 비교 |","|---|---|---|---|---|"];
 for(const th of ["L","D"]){const T=BASE[th],S=hex(T.surface),a=hex(T.accent),ink=hex(T.ink),hs=hex(T["hair-strong"]),fa=hex(th==="L"?"#7A8D90":"#64787B");
  const rest=mix(fa,.55,S); // color-mix(in oklab, faint 55%, surface)
  const warnBand=over(hex(T["st-warn"]),.40,S), partBand=over(hex(T["q-part"]),.18,S);
  // H-07 격자선 최종(03 §11-6a): 데이터 선은 현행 코드 기준 ink 1.25px 실선(home.css:96, holdings.css:52)
  const sunkB=hex(T.sunk),hov=over(ink,th==="L"?.06:.07,S),o4=hex(th==="L"?"#788B8E":"#56696B");
  for(const [nm,c] of [["hair-strong(06 안)",hs],["faint(03 최종)",fa],["04 안",o4]])
    rows.push(`| ${th} | --spark-grid 후보 ${nm} | ${toHex(c)} | ${f(cr(c,S))} | sunk 위 ${f(cr(c,sunkB))} · 호버 면(ink-wash) 위 ${f(cr(c,hov))} · 데이터 선 ink 와 대비 ${f(cr(ink,c))} · ΔE 정상/적/녹 ${triple(ink,c)} |`);
  rows.push(`| ${th} | --spark-grid-label (9px, muted) | ${T.muted} | ${f(cr(hex(T.muted),S))} | 글자 4.5 기준 · 격자선 faint 와 ΔE ${triple(hex(T.muted),fa)} |`);
  rows.push(`| ${th} | (참고) 스파크 끝점 accent·rise·fall·ink 대 faint 격자선 | — | — | ${[a,hex(T.red),hex(T.blue),ink].map(c=>f(cr(c,fa))).join(" / ")} |`);
  rows.push(`| ${th} | --line-index-rest (faint 55% on surface) | ${toHex(rest)} | ${f(cr(rest,S))} | vs line-mine ΔE 정상/적/녹 ${triple(a,rest)} |`);
  rows.push(`| ${th} | --line-index-hover (ink 2px) | ${T.ink} | ${f(cr(ink,S))} | vs line-mine ${triple(a,ink)} · vs rest ${triple(rest,ink)} |`);
  rows.push(`| ${th} | --bullet-limit (ink 1px 점선) | ${T.ink} | ${f(cr(ink,S))} | 경고 띠 위 ${f(cr(ink,warnBand))} · 주의 띠 위 ${f(cr(ink,partBand))} · 정상 띠(sunk) 위 ${f(cr(ink,hex(T.sunk)))} |`);
  rows.push(`| ${th} | --db-target = 편차 축 0선 (ink) | ${T.ink} | ${f(cr(ink,S))} | 허용 띠(accent 18%) 위 ${f(cr(ink,over(a,.18,S)))} |`);}
 console.log(rows.join("\n"));}
// 9. H-05 트리맵 상위 5 칸 테두리(06 §3.5.1a) — 2px ink 가 단계 면 위에서 3:1 인가, 대안 비교
{const rows=["\n## 9. H-05 상위 5 칸 테두리 — ink 2px vs 단계 면, 대안(이중 테두리 = 바깥 ink 2px + 안쪽 surface 1px / on-div 색)","| 테마·모드 | 쪽 | 단계 | 면 | ink vs 면 | ink vs 칸 사이(surface) | 판정(ink 단독) | on-div vs 면 | on-div vs surface | 이중: ink vs 안쪽 surface 선 |","|---|---|---|---|---|---|---|---|---|---|"];
 let fails=[];
 for(const th of ["L","D"])for(const mode of ["kr","global"]){const T=BASE[th],S=hex(T.surface),ink=hex(T.ink),zero=hex(T[ZERO[th]]),on=hex(T.white);
  const rise=hex(mode==="kr"?T.red:T.green),fall=hex(mode==="kr"?T.blue:T.red),st=STEPS_OF(th);
  for(const [side,C] of [["rise",rise],["fall",fall]])st.forEach((t,i)=>{const c=mix(C,t/100,zero),onDiv=(th==="L"?i<3:i<2)?ink:on,ci=cr(ink,c);
    if(ci<3)fails.push(`${th}·${mode} ${side}-${i+1}`);
    rows.push(`| ${th}·${mode} | ${side} | ${i+1} (${t}%) | ${toHex(c)} | ${f(ci)} | ${f(cr(ink,S))} | ${ci>=3?"통과":"**미달**"} | ${f(cr(onDiv,c))} | ${f(cr(onDiv,S))} | ${f(cr(ink,S))} |`)});}
 rows.push(`\n미달: ${fails.join(", ")||"없음"}`);
 console.log(rows.join("\n"));}
// 10. §12-7 상위 5 외 칸 감쇠 — 단계 비율 × K (K: L 0.5 → 10·20·35·50, D 0.35 → 7·13·25·35). 07 §2-3 유채색 판정(S>0.45·V>0.3) 밖으로 내리는지, 라벨·인접 단계 확인
{const hsvS=c=>{const mx=Math.max(...c),mn=Math.min(...c);return[mx?(mx-mn)/mx:0,mx]};
 const rows=["\n## 10. (폐기·이력) §12-7 상위 5 외 칸 감쇠 — D-5·D-6 사용자 결정으로 --div-dim-* 폐기. 참고용","| 테마·모드 | 쪽 | 단계 | 원래 색 (S/V, 유채색?) | 감쇠 색 (S/V, 유채색?) | 감쇠 칸 라벨(ink) 대비 | 원래 vs 감쇠 ΔE |","|---|---|---|---|---|---|---|"];
 const sum=[];
 for(const th of ["L","D"])for(const mode of ["kr","global"]){const T=BASE[th],ink=hex(T.ink),zero=hex(T[ZERO[th]]),rise=hex(mode==="kr"?T.red:T.green),fall=hex(mode==="kr"?T.blue:T.red);let minLab=99,minAdj=99,anyC=false;
  for(const [side,C] of [["rise",rise],["fall",fall]]){let prev=zero;STEPS_OF(th).forEach((t,i)=>{const K={L:.5,D:.35}[th],o=mix(C,t/100,zero),d=mix(C,t/100*K,zero),[s0,v0]=hsvS(o),[s1,v1]=hsvS(d),c0=s0>.45&&v0>.3,c1=s1>.45&&v1>.3,lab=cr(ink,d);if(c1)anyC=true;minLab=Math.min(minLab,lab);minAdj=Math.min(minAdj,minCVD(prev,d));prev=d;
   rows.push(`| ${th}·${mode} | ${side} | ${i+1} | ${toHex(o)} (${f(s0)}/${f(v0)}, ${c0?"예":"아니오"}) | ${toHex(d)} (${f(s1)}/${f(v1)}, ${c1?"**예**":"아니오"}) | ${f(lab)} | ${f1(de(o,d))} |`)})}
  sum.push(`| ${th}·${mode} | ${anyC?"남음":"0"} | ${f(minLab)} | ${f1(minAdj)} |`)}
 rows.push("\n| 테마·모드 | 감쇠 칸 중 유채색 판정 | 감쇠 칸 라벨 최저(ink) | 감쇠 칸 인접 단계 최소 ΔE(색각 3종) |","|---|---|---|---|",...sum);
 console.log(rows.join("\n"));}
