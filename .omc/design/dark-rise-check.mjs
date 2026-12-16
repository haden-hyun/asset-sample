// 03 §12 다크 모드 상승색 검토 — kr(빨강↑·파랑↓) vs global(초록↑·빨강↓) vs kr 조정 후보. 수식은 viz-check.mjs 와 같다.
const hex=h=>{h=h.replace("#","");return [0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255)};
const lin=c=>c<=0.04045?c/12.92:((c+0.055)/1.055)**2.4, unlin=c=>c<=0.0031308?12.92*c:1.055*c**(1/2.4)-0.055;
const lum=r=>{const[a,b,c]=r.map(lin);return .2126*a+.7152*b+.0722*c};
const cr=(a,b)=>{const[x,y]=[lum(hex(a)),lum(hex(b))].sort((p,q)=>q-p);return (x+.05)/(y+.05)};
const M={protan:[[.152286,1.052583,-.204868],[.114503,.786281,.099216],[-.003882,-.048116,1.051998]],deutan:[[.367322,.860646,-.227968],[.280085,.672501,.047413],[-.01182,.04294,.968881]],tritan:[[1.255528,-.076749,-.178779],[-.078411,.930809,.147602],[.004733,.691367,.3039]]};
const sim=(r,t)=>!M[t]?r:M[t].map(w=>{const l=r.map(lin);return unlin(Math.min(1,Math.max(0,w[0]*l[0]+w[1]*l[1]+w[2]*l[2])))});
const lab=rgb=>{const[r,g,b]=rgb.map(lin);const x=[(0.4124*r+0.3576*g+0.1805*b)/0.95047,0.2126*r+0.7152*g+0.0722*b,(0.0193*r+0.1192*g+0.9505*b)/1.08883].map(t=>t>216/24389?Math.cbrt(t):(24389/27*t+16)/116);return[116*x[1]-16,500*(x[0]-x[1]),200*(x[1]-x[2])]};
const de=(c1,c2)=>{const[L1,a1,b1]=lab(c1),[L2,a2,b2]=lab(c2),R=Math.PI/180,C1=Math.hypot(a1,b1),C2=Math.hypot(a2,b2),Cb=(C1+C2)/2,G=.5*(1-Math.sqrt(Cb**7/(Cb**7+25**7))),p1=a1*(1+G),p2=a2*(1+G),Cp1=Math.hypot(p1,b1),Cp2=Math.hypot(p2,b2),h=(b,a)=>{const v=Math.atan2(b,a)/R;return v<0?v+360:v},h1=h(b1,p1),h2=h(b2,p2);let dh=h2-h1;if(Cp1*Cp2===0)dh=0;else if(dh>180)dh-=360;else if(dh<-180)dh+=360;const dH=2*Math.sqrt(Cp1*Cp2)*Math.sin(dh/2*R),Lb=(L1+L2)/2,Cpb=(Cp1+Cp2)/2;let hb=h1+h2;if(Cp1*Cp2!==0)hb=Math.abs(h1-h2)>180?(hb+(hb<360?360:-360))/2:hb/2;const T=1-.17*Math.cos((hb-30)*R)+.24*Math.cos(2*hb*R)+.32*Math.cos((3*hb+6)*R)-.2*Math.cos((4*hb-63)*R),SL=1+.015*(Lb-50)**2/Math.sqrt(20+(Lb-50)**2),SC=1+.045*Cpb,SH=1+.015*Cpb*T,RT=-2*Math.sqrt(Cpb**7/(Cpb**7+25**7))*Math.sin(60*Math.exp(-(((hb-275)/25)**2))*R);return Math.sqrt(((L2-L1)/SL)**2+((Cp2-Cp1)/SC)**2+(dH/SH)**2+RT*((Cp2-Cp1)/SC)*(dH/SH))};
const okl=h=>{const[r,g,b]=hex(h).map(lin);const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);const L=.2104542553*l+.793617785*m-.0040720468*s,a=1.9779984951*l-2.428592205*m+.4505937099*s,B=.0259040371*l+.7827717662*m-.808675766*s;return[L,Math.hypot(a,B),(Math.atan2(B,a)*180/Math.PI+360)%360]};
console.assert(Math.abs(cr("#FFFFFF","#000000")-21)<1e-9&&de(hex("#123456"),hex("#123456"))<1e-9);
const f=n=>n.toFixed(2),f1=n=>n.toFixed(1),dd=(a,b)=>["normal","protan","deutan","tritan"].map(t=>f1(de(sim(hex(a),t),sim(hex(b),t)))).join(" / ");
const D={canvas:"#0A1214",surface:"#111B1E",red:"#FF6B79",blue:"#6CA5FF",green:"#6CD27A",qbad:"#FF7A92",qok:"#6CD27A",stwarn:"#EE8857",qpart:"#EBB04A",accent:"#2DD4BF"};
const L={surface:"#FFFFFF",red:"#C8213A",blue:"#1F5FCC",green:"#2A7330",qbad:"#B8243F",qok:"#2A7330",stwarn:"#8A3208"};
const o=[];const P=s=>o.push(s);
P("## 1. 글자 대비 (다크 canvas / surface, 라이트 surface 참고)");P("| 색 | 다크 canvas | 다크 surface | OKLCH L / C / h |");P("|---|---|---|---|");
for(const [n,c] of [["kr 상승 red",D.red],["kr 하락 blue",D.blue],["global 상승 green",D.green],["global 하락 red",D.red]])P(`| ${n} ${c} | ${f(cr(c,D.canvas))} | ${f(cr(c,D.surface))} | ${okl(c).map((v,i)=>i==2?v.toFixed(0):v.toFixed(3)).join(" / ")} |`);
for(const [n,c] of [["(라이트) red",L.red],["(라이트) blue",L.blue],["(라이트) green",L.green]])P(`| ${n} ${c} | — | ${f(cr(c,L.surface))} (흰 바탕) | ${okl(c).map((v,i)=>i==2?v.toFixed(0):v.toFixed(3)).join(" / ")} |`);
P("\n## 2. 상승 vs 하락 구분 ΔE00 (정상 / 적색맹 / 녹색맹 / 청색맹)");P("| 모드 | 쌍 | ΔE |");P("|---|---|---|");
P(`| 다크 kr | red vs blue | ${dd(D.red,D.blue)} |`);P(`| 다크 global | green vs red | ${dd(D.green,D.red)} |`);
P(`| 라이트 kr | red vs blue | ${dd(L.red,L.blue)} |`);P(`| 라이트 global | green vs red | ${dd(L.green,L.red)} |`);
P("\n## 3. 손익색 vs 상태색 (다크)");P("| 쌍 | ΔE 정상/적/녹/청 | 의미 |");P("|---|---|---|");
for(const [n,a,b,m] of [["kr 상승 red ↔ q-bad",D.red,D.qbad,"상승이 실패와 붙음"],["kr 상승 red ↔ st-warn",D.red,D.stwarn,"상승이 경고와 붙음"],["kr 하락 blue ↔ accent",D.blue,D.accent,"하락 ↔ 강조"],["global 하락 red ↔ q-bad",D.red,D.qbad,"하락이 실패와 붙음(의미 방향은 같음)"],["global 상승 green ↔ q-ok",D.green,D.qok,"상승 = 정상 같은 값(03 §10 #4)"],["global 상승 green ↔ accent",D.green,D.accent,"상승 ↔ 강조(청록)"]])P(`| ${n} | ${dd(a,b)} | ${m} |`);
// 4. 조정 후보 (③): 다크 red 를 q-bad 와 떼고(색상각을 주황 쪽 소폭·채도 하향) st-warn 과도 떨어지게. 대비 ≥ 4.5(surface)
P("\n## 4. ③ kr 유지 + 다크 빨강 조정 후보");P("| 후보 | 대 surface | OKLCH L/C/h | vs q-bad | vs st-warn | vs blue(하락) | vs accent |");P("|---|---|---|---|---|---|---|");
for(const c of ["#FF6B79","#F2666E","#F06A64","#E86872","#FF7070","#F4645F","#EB5F6A"])P(`| ${c} | ${f(cr(c,D.surface))} | ${okl(c).map((v,i)=>i==2?v.toFixed(0):v.toFixed(3)).join(" / ")} | ${dd(c,D.qbad)} | ${dd(c,D.stwarn)} | ${dd(c,D.blue)} | ${dd(c,D.accent)} |`);
console.log(o.join("\n"));
// 5. 후보를 트리맵 단계(다크 20·38·72·100%, 0 = hair-strong)에 넣었을 때 라벨·인접 단계·상위5 링
{const toOk=rgb=>{const[r,g,b]=rgb.map(lin);const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);return[.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s]};
 const fromOk=([Lx,a,b])=>{const l=(Lx+.3963377774*a+.2158037573*b)**3,m=(Lx-.1055613458*a-.0638541728*b)**3,s=(Lx-.0894841775*a-1.291485548*b)**3;return[4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s].map(c=>unlin(Math.min(1,Math.max(0,c))))};
 const toH=r=>"#"+r.map(c=>Math.round(c*255).toString(16).padStart(2,"0")).join("").toUpperCase();
 const mix=(A,t,B)=>{const a=toOk(hex(A)),b=toOk(hex(B));return toH(fromOk(a.map((v,i)=>v*t+b[i]*(1-t))))};
 const rows=["\n## 5. 후보의 트리맵 단계(다크) — 라벨(on-div: 1–2 ink, 3–4 #0A1214) · 인접 단계 최소 ΔE(정상·적·녹)","| 상승색 | 단계 1·2·3·4 색 | 라벨 대비 1·2·3·4 | 인접 단계 최소 ΔE |","|---|---|---|---|"];
 for(const c of ["#FF6B79","#EB5F6A"]){const st=[20,38,72,100].map(t=>mix(c,t/100,"#2E4245")),lab_=st.map((s,i)=>cr(i<2?"#E6F0EF":"#0A1214",s));let adj=1e9,prev="#2E4245";for(const s of st){adj=Math.min(adj,...["normal","protan","deutan"].map(t=>de(sim(hex(prev),t),sim(hex(s),t))));prev=s}
  rows.push(`| ${c} | ${st.join(" · ")} | ${lab_.map(f).join(" · ")} | ${f1(adj)} |`)}
 console.log(rows.join("\n"));}
