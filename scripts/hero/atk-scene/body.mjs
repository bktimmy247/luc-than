// shared by the attacks a hero fights with his own body: run cycles, hops, slashes, painted hit effects
import * as H from './h.mjs';import {art,pic} from './art.mjs';
export {H,art,pic};
const {plate,clamp,lerp,sm,seg,outC,inC,key,rnd,GY,HX,PX,AN,PAL,stamp,light,flecks,star}=H;
const WARP=[[0,0],[1050,760],[1400,1010],[2150,1500]];export const B={beats:[[1050,.5]],warp:WARP,calm:300};
export const shade=(c,x,y,a,r=1)=>{if(a>0)stamp(c,'shade',()=>plate(480,330,240,165,.25,g=>{g.scale(1,.68);const q=g.createRadialGradient(0,0,10,0,0,238);q.addColorStop(0,'rgba(6,6,14,.95)');q.addColorStop(.5,'rgba(6,6,14,.62)');q.addColorStop(1,'rgba(6,6,14,0)');g.fillStyle=q;g.fillRect(-240,-243,480,486)}),x,y,{k:r,a})};
export const raw=(c,T,at,x,y,k,rot,a=1,kx=1)=>{if(a<=.004)return;c.save();c.translate(x,y);c.rotate(rot);c.scale(k*kx,k);c.globalAlpha*=a;c.imageSmoothingQuality='high';c.drawImage(T.im,-at[0],-at[1]);c.restore()};
export const runs=(a,b,L,st=62)=>{const o=[];for(let i=0,t=a;t<b;i++,t+=st)o.push([t,'r'+L[i%L.length]]);return o};export const R1=[6,7,8,9,10,11,12,13,14,15];
export const hop=(t,a,b,h)=>-h*Math.sin(Math.PI*seg(t,a,b));
// slash along an arc round (cx,cy): a0 -> a1, growing with u, torn away with e
export const arcs=(c,cx,cy,rx,ry,a0,a1,h,P,o={})=>{const L=o.life||330;if(h<0||h>L)return;const g=outC(clamp((h+18)/(o.grow||80))),e=seg(h,L*.3,L);H.cut(c,v=>{const a=lerp(a0,lerp(a0,a1,g),v);return [cx+rx*Math.cos(a),cy+ry*Math.sin(a)]},v=>(o.w||15)*Math.pow(Math.sin(Math.PI*clamp(v*.94+.03)),.8)*(.5+.6*v)+.3,P,{seed:o.seed||3,er:e,tear:.3,n:54})};
export const boom=(c,x,y,h,P,o={})=>{if(h<0)return;const k=o.k||1;light(c,x,y,160*k,o.rgb||'255,236,190',.6*(1-seg(h,10,220)));if(h<230)star(c,x,y,100*k*outC((h+30)/110),P,{g:outC((h+30)/110),e:sm(seg(h,30,220)),seed:o.seed||4,n:Math.round(16*k),aim:o.aim??0});flecks(c,h,Math.round(30*k),P,{x,y,wx:16,wy:18,v:(o.v||820)*k,a0:o.a0??-1.4,a1:o.a1??.6,g:o.g??900,life:480,seed:(o.seed||4)+2,w:4.4})};
// painted effect born where the blow lands: pops, turns with the swing, thins out
export const fx=(c,n,T,x,y,h,o={})=>{const L=o.life||300;if(!T||h<0||h>L)return;const g=outC((h+16)/(o.grow||80)),e=seg(h,L*(o.hold??.35),L),k=o.k||.6;stamp(c,n,pic(T,null,k,[T.w*(o.ax??.5),T.h*(o.ay??.5)],1),x,y,{rot:lerp(o.r0??o.rot??0,o.r1??o.rot??0,g),k:lerp(o.from??.55,1,g)*(1+.10*e),kx:o.kx??1,ky:(o.ky??1)*(1-(o.sink||0)*e),a:(o.a??1)*(1-sm(e)),id:o.id||1})};
export const hits=(...L)=>t=>{let dx=0,rot=0,sx=1,sy=1;for(const [T,d,r,q] of L){const h=t-T;if(h>0){const e=Math.exp(-h/90)*Math.min(1,h/14);dx+=d*e;rot+=r*e;sy-=q*e;sx+=q*.6*e}}return {dx,rot,sx,sy}};
export const add=(a,b)=>({dx:a.dx+(b.dx||0),dy:(a.dy||0)+(b.dy||0),rot:a.rot+(b.rot||0),sx:a.sx*(b.sx??1),sy:a.sy*(b.sy??1)});
export const EAR=PAL('#16100a #40301c #7c6040 #b89868 #ecd8b0'),ROCK=PAL('#181410 #3c342c #6c6054 #a89880 #e8dcc4');
export const steps=(c,x0,dx,n,t0,dt,o={})=>{for(let i=0;i<n;i++)H.dust(c,x0+dx*i,GY+7,o.t-t0-dt*i,EAR,{seed:i+3,r:o.r||44,life:320,n:3,big:o.big||20})};
export const flip=(v,m=.45)=>Math.abs(v)<m?m*Math.sign(v||1):v;
