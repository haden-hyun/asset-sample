// 07-color-bench 보완 B1(accent-fill)·B2(c2 vs q-part) 재검증 — 03-color.md §5-7, §7-4. 수식은 viz-check.mjs 와 같다.
const hex=h=>{h=h.replace("#","");return [0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255)};
const lin=c=>c<=0.04045?c/12.92:((c+0.055)/1.055)**2.4, unlin=c=>c<=0.0031308?12.92*c:1.055*c**(1/2.4)-0.055;
const lum=r=>{const[a,b,c]=r.map(lin);return .2126*a+.7152*b+.0722*c};
const cr=(a,b)=>{const[x,y]=[lum(hex(a)),lum(hex(b))].sort((p,q)=>q-p);return (x+.05)/(y+.05)};
const M={protan:[[.152286,1.052583,-.204868],[.114503,.786281,.099216],[-.003882,-.048116,1.051998]],deutan:[[.367322,.860646,-.227968],[.280085,.672501,.047413],[-.01182,.04294,.968881]],tritan:[[1.255528,-.076749,-.178779],[-.078411,.930809,.147602],[.004733,.691367,.3039]]};
const sim=(r,t)=>!M[t]?r:M[t].map(w=>{const l=r.map(lin);return unlin(Math.min(1,Math.max(0,w[0]*l[0]+w[1]*l[1]+w[2]*l[2])))});
const lab=rgb=>{const[r,g,b]=rgb.map(lin);const x=[(0.4124*r+0.3576*g+0.1805*b)/0.95047,0.2126*r+0.7152*g+0.0722*b,(0.0193*r+0.1192*g+0.9505*b)/1.08883].map(t=>t>216/24389?Math.cbrt(t):(24389/27*t+16)/116);return[116*x[1]-16,500*(x[0]-x[1]),200*(x[1]-x[2])]};
const de=(c1,c2)=>{const[L1,a1,b1]=lab(c1),[L2,a2,b2]=lab(c2),R=Math.PI/180,C1=Math.hypot(a1,b1),C2=Math.hypot(a2,b2),Cb=(C1+C2)/2,G=.5*(1-Math.sqrt(Cb**7/(Cb**7+25**7))),p1=a1*(1+G),p2=a2*(1+G),Cp1=Math.hypot(p1,b1),Cp2=Math.hypot(p2,b2),h=(b,a)=>{const v=Math.atan2(b,a)/R;return v<0?v+360:v},h1=h(b1,p1),h2=h(b2,p2);let dh=h2-h1;if(Cp1*Cp2===0)dh=0;else if(dh>180)dh-=360;else if(dh<-180)dh+=360;const dH=2*Math.sqrt(Cp1*Cp2)*Math.sin(dh/2*R),Lb=(L1+L2)/2,Cpb=(Cp1+Cp2)/2;let hb=h1+h2;if(Cp1*Cp2!==0)hb=Math.abs(h1-h2)>180?(hb+(hb<360?360:-360))/2:hb/2;const T=1-.17*Math.cos((hb-30)*R)+.24*Math.cos(2*hb*R)+.32*Math.cos((3*hb+6)*R)-.2*Math.cos((4*hb-63)*R),SL=1+.015*(Lb-50)**2/Math.sqrt(20+(Lb-50)**2),SC=1+.045*Cpb,SH=1+.015*Cpb*T,RT=-2*Math.sqrt(Cpb**7/(Cpb**7+25**7))*Math.sin(60*Math.exp(-(((hb-275)/25)**2))*R);return Math.sqrt(((L2-L1)/SL)**2+((Cp2-Cp1)/SC)**2+(dH/SH)**2+RT*((Cp2-Cp1)/SC)*(dH/SH))};
console.assert(Math.abs(cr("#FFFFFF","#000000")-21)<1e-9);
const f=n=>n.toFixed(2),f1=n=>n.toFixed(1),dd=(a,b)=>["normal","protan","deutan","tritan"].map(t=>f1(de(sim(hex(a),t),sim(hex(b),t)))).join(" / ");
const T={L:{accent:"#0F766E",fill:"#0F766E",on:"#FFFFFF",surface:"#FFFFFF",canvas:"#F2F6F6",s2:"#FFFFFF",wash:"#E3F3F0",c2:"#96620F",qpart:"#8C5A00"},
         D:{accent:"#2DD4BF",fill:"#1FB5A3",on:"#04201D",surface:"#111B1E",canvas:"#0A1214",s2:"#18262A",wash:"#0F2A28",c2:"#E3A84A",qpart:"#EBB04A"}};
const o=["## B1. --accent-fill (큰 채움 면 전용)","| 테마 | accent-fill | 대 surface | 대 canvas | 대 surface-2 | on-accent 글자 | (비교) accent 대 surface | (비교) on-accent / accent | fill vs accent ΔE |","|---|---|---|---|---|---|---|---|---|"];
for(const m of ["L","D"]){const t=T[m];o.push(`| ${m} | ${t.fill} | ${f(cr(t.fill,t.surface))} | ${f(cr(t.fill,t.canvas))} | ${f(cr(t.fill,t.s2))} | ${f(cr(t.on,t.fill))} | ${f(cr(t.accent,t.surface))} | ${f(cr(t.on,t.accent))} | ${f1(de(hex(t.fill),hex(t.accent)))} |`)}
o.push("","## B2. c2(USD) vs q-part","| 테마 | c2 | q-part | ΔE 정상 / 적 / 녹 / 청 | c2 대 surface | q-part 대 surface |","|---|---|---|---|---|---|");
for(const m of ["L","D"]){const t=T[m];o.push(`| ${m} | ${t.c2} | ${t.qpart} | ${dd(t.c2,t.qpart)} | ${f(cr(t.c2,t.surface))} | ${f(cr(t.qpart,t.surface))} |`)}
console.log(o.join("\n"));
