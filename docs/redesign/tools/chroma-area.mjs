// 유채색 면적 측정(07 §2-3 기준: HSV 채도 > 0.45 · 명도 > 0.3, 2px 간격) — 03 §12-7. PNG 를 node:zlib 로 직접 푼다(의존성 없음).
// 사용: node docs/redesign/tools/chroma-area.mjs <png> [x0,y0,x1,y1(1440 기준 영역)]
// 출력: total = 전체 %, region = 영역 안 %, share = 유채색 중 영역 몫 %, excluded = 영역을 뺀 나머지 %(트리맵 제외 판정값)
import { readFileSync } from "node:fs"; import { inflateSync } from "node:zlib";
export function readPng(f){const b=readFileSync(f);let p=8,w,h,ct,bd,idat=[];while(p<b.length){const len=b.readUInt32BE(p),t=b.toString("ascii",p+4,p+8),d=b.subarray(p+8,p+8+len);if(t==="IHDR"){w=d.readUInt32BE(0);h=d.readUInt32BE(4);bd=d[8];ct=d[9];if(d[12])throw new Error("interlaced")}if(t==="IDAT")idat.push(d);p+=12+len}
 if(bd!==8||![2,6].includes(ct))throw new Error("8bit RGB/RGBA only");const bpp=ct===6?4:3,raw=inflateSync(Buffer.concat(idat)),stride=w*bpp,out=Buffer.alloc(h*stride);
 for(let y=0;y<h;y++){const ft=raw[y*(stride+1)],src=raw.subarray(y*(stride+1)+1,(y+1)*(stride+1)),cur=out.subarray(y*stride,(y+1)*stride),prv=y?out.subarray((y-1)*stride,y*stride):null;
  for(let i=0;i<stride;i++){const a=i>=bpp?cur[i-bpp]:0,u=prv?prv[i]:0,c=prv&&i>=bpp?prv[i-bpp]:0;let v=src[i];
   if(ft===1)v+=a;else if(ft===2)v+=u;else if(ft===3)v+=(a+u)>>1;else if(ft===4){const pp=a+u-c,pa=Math.abs(pp-a),pb=Math.abs(pp-u),pc=Math.abs(pp-c);v+=pa<=pb&&pa<=pc?a:pb<=pc?u:c}cur[i]=v&255}}
 return{w,h,bpp,px:out}}
export function chroma(img,rect){const{w,h,bpp,px}=img,sc=w/1440,[x0,y0,x1,y1]=(rect||[0,0,1440,h/sc]).map(v=>v*sc);let all=0,ch=0,rAll=0,rCh=0;
 for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2){const i=(y*w+x)*bpp,r=px[i],g=px[i+1],b=px[i+2],mx=Math.max(r,g,b),mn=Math.min(r,g,b),s=mx?(mx-mn)/mx:0,isC=s>0.45&&mx/255>0.3,inR=x>=x0&&x<x1&&y>=y0&&y<y1;all++;if(isC)ch++;if(inR){rAll++;if(isC)rCh++}}
 return{total:ch/all*100,region:rCh/rAll*100,share:rCh/ch*100,excluded:(ch-rCh)/(all-rAll)*100}}
if(process.argv[2]){const r=chroma(readPng(process.argv[2]),process.argv[3]&&process.argv[3].split(",").map(Number));console.log(JSON.stringify(r))}
