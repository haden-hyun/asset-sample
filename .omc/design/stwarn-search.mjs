// st-warn 재선정 탐색 (05-review B7) — color-candidates.mjs 와 같은 수식. 조건: 텍스트 AA(surface·canvas·sunk ≥4.5), 흰 글자 ≥4.5(라이트)
// 목표: red(rise)·q-part·q-bad·accent·blue(fall) 와의 정상/적색맹/녹색맹 최소 ΔE00 최대화
const hex=(h)=>{h=h.replace("#","");return [0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255)};
const toHex=r=>"#"+r.map(c=>Math.round(c*255).toString(16).padStart(2,"0")).join("").toUpperCase();
const lin=c=>c<=0.04045?c/12.92:((c+0.055)/1.055)**2.4, unlin=c=>c<=0.0031308?12.92*c:1.055*c**(1/2.4)-0.055;
const lum=r=>{const[a,b,c]=r.map(lin);return .2126*a+.7152*b+.0722*c};
const cr=(a,b)=>{const[x,y]=[lum(a),lum(b)].sort((p,q)=>q-p);return (x+.05)/(y+.05)};
const M={protan:[[.152286,1.052583,-.204868],[.114503,.786281,.099216],[-.003882,-.048116,1.051998]],deutan:[[.367322,.860646,-.227968],[.280085,.672501,.047413],[-.01182,.04294,.968881]],tritan:[[1.255528,-.076749,-.178779],[-.078411,.930809,.147602],[.004733,.691367,.3039]]};
const sim=(r,t)=>!M[t]?r:M[t].map(w=>{const l=r.map(lin);return unlin(Math.min(1,Math.max(0,w[0]*l[0]+w[1]*l[1]+w[2]*l[2])))});
const lab=rgb=>{const[r,g,b]=rgb.map(lin);const x=[(0.4124*r+0.3576*g+0.1805*b)/0.95047,0.2126*r+0.7152*g+0.0722*b,(0.0193*r+0.1192*g+0.9505*b)/1.08883].map(t=>t>216/24389?Math.cbrt(t):(24389/27*t+16)/116);return[116*x[1]-16,500*(x[0]-x[1]),200*(x[1]-x[2])]};
const de=(c1,c2)=>{const[L1,a1,b1]=lab(c1),[L2,a2,b2]=lab(c2),R=Math.PI/180,C1=Math.hypot(a1,b1),C2=Math.hypot(a2,b2),Cb=(C1+C2)/2,G=.5*(1-Math.sqrt(Cb**7/(Cb**7+25**7))),p1=a1*(1+G),p2=a2*(1+G),Cp1=Math.hypot(p1,b1),Cp2=Math.hypot(p2,b2),h=(b,a)=>{const v=Math.atan2(b,a)/R;return v<0?v+360:v},h1=h(b1,p1),h2=h(b2,p2);let dh=h2-h1;if(Cp1*Cp2===0)dh=0;else if(dh>180)dh-=360;else if(dh<-180)dh+=360;const dH=2*Math.sqrt(Cp1*Cp2)*Math.sin(dh/2*R),Lb=(L1+L2)/2,Cpb=(Cp1+Cp2)/2;let hb=h1+h2;if(Cp1*Cp2!==0)hb=Math.abs(h1-h2)>180?(hb+(hb<360?360:-360))/2:hb/2;const T=1-.17*Math.cos((hb-30)*R)+.24*Math.cos(2*hb*R)+.32*Math.cos((3*hb+6)*R)-.2*Math.cos((4*hb-63)*R),SL=1+.015*(Lb-50)**2/Math.sqrt(20+(Lb-50)**2),SC=1+.045*Cpb,SH=1+.015*Cpb*T,RT=-2*Math.sqrt(Cpb**7/(Cpb**7+25**7))*Math.sin(60*Math.exp(-(((hb-275)/25)**2))*R);return Math.sqrt(((L2-L1)/SL)**2+((Cp2-Cp1)/SC)**2+(dH/SH)**2+RT*((Cp2-Cp1)/SC)*(dH/SH))};
console.assert(de(hex("#123456"),hex("#123456"))<1e-9);
const T={L:{bgs:["#FFFFFF","#F2F6F6","#E8EFEF"],on:"#FFFFFF",o:{red:"#C8213A",qpart:"#8C5A00",qbad:"#B8243F",accent:"#0F766E",blue:"#1F5FCC","a-pension":"#7B5FB5"}},
         D:{bgs:["#111B1E","#0A1214","#081012"],on:"#0A1214",o:{red:"#FF6B79",qpart:"#EBB04A",qbad:"#FF7A92",accent:"#2DD4BF",blue:"#6CA5FF","a-pension":"#A88AE6"}}};
const score=(c,m)=>{let min=1e9,arg="";for(const[k,o] of Object.entries(T[m].o))for(const t of ["normal","protan","deutan"]){const d=de(sim(c,t),sim(hex(o),t));if(d<min){min=d;arg=k+"/"+t}}return[min,arg]};
const report=(h,m)=>{const c=hex(h),s=score(c,m),row=Object.entries(T[m].o).map(([k,o])=>`${k} ${["normal","protan","deutan"].map(t=>de(sim(c,t),sim(hex(o),t)).toFixed(1)).join("/")}`).join(" · ");return `${m} ${h} bg ${T[m].bgs.map(b=>cr(c,hex(b)).toFixed(2)).join("/")} on ${cr(c,hex(T[m].on)).toFixed(2)} | min ${s[0].toFixed(1)} (${s[1]}) | ${row}`};
for(const m of ["L","D"]){
  const best=[];for(let r=0;r<256;r+=8)for(let g=0;g<256;g+=8)for(let b=0;b<256;b+=8){const c=[r,g,b].map(v=>v/255);
    if(T[m].bgs.some(x=>cr(c,hex(x))<4.5)||cr(c,hex(T[m].on))<4.5)continue;const s=score(c,m);best.push([s[0],toHex(c),s[1]])}
  best.sort((a,b)=>b[0]-a[0]);console.log(m,"상위:",best.slice(0,6).map(x=>`${x[1]} ${x[0].toFixed(1)} ${x[2]}`).join(" | "));
}
for(const h of ["#B04430","#B4530F"])console.log(report(h,"L"));
for(const h of ["#EE8857"])console.log(report(h,"D"));
// 의미 유지 제약: '경고'로 읽히는 난색(LCh 색상각 25–75°, 채도 ≥ 35)만
const lch=c=>{const[L,a,b]=lab(c);return[L,Math.hypot(a,b),(Math.atan2(b,a)*180/Math.PI+360)%360]};
for(const m of ["L","D"]){
  const best=[];for(let r=0;r<256;r+=4)for(let g=0;g<256;g+=4)for(let b=0;b<256;b+=4){const c=[r,g,b].map(v=>v/255);const[L,C,h]=lch(c);
    if(h<25||h>75||C<35)continue;if(T[m].bgs.some(x=>cr(c,hex(x))<4.5)||cr(c,hex(T[m].on))<4.5)continue;const s=score(c,m);best.push([s[0],toHex(c),s[1],L.toFixed(0),h.toFixed(0)])}
  best.sort((a,b)=>b[0]-a[0]);console.log(m,"난색 상위:",best.slice(0,8).map(x=>`${x[1]} ${x[0].toFixed(1)} ${x[2]} L${x[3]} h${x[4]}`).join(" | "));
}
// 라이트: 너무 어두우면 ink(#0F2328)처럼 읽힌다 → L* 28–40, 채도 ≥ 45 로 다시
{const best=[];for(let r=0;r<256;r+=4)for(let g=0;g<256;g+=4)for(let b=0;b<256;b+=4){const c=[r,g,b].map(v=>v/255);const[L,C,h]=lch(c);
  if(h<25||h>75||C<45||L<28||L>40)continue;if(T.L.bgs.some(x=>cr(c,hex(x))<4.5)||cr(c,hex(T.L.on))<4.5)continue;const s=score(c,"L");best.push([s[0],toHex(c),s[1],L.toFixed(0),C.toFixed(0),h.toFixed(0)])}
 best.sort((a,b)=>b[0]-a[0]);console.log("L 난색 L28–40:",best.slice(0,6).map(x=>`${x[1]} ${x[0].toFixed(1)} ${x[2]} L${x[3]} C${x[4]} h${x[5]}`).join(" | "));}
for(const h of process.argv.slice(2))console.log(report(h.split(":")[1],h.split(":")[0]));
