// shared shorthand for the concept scenes
import * as L from './lib.mjs';import * as V from './paint.mjs';import * as K from './kit.mjs';
export * from './paint.mjs';export * from './kit.mjs';
export const {clamp,lerp,sm,seg,outC,inC,key,rnd,n3,GY,HX,PX}=L;
const {TN,PAL,light,flecks,stamp,tongue,strip,tone,swirl,AN,mix}=V,{dust,night,crown,cracks}=K;
export const D=(c,col,a)=>{if(a<=0)return;if(globalThis.BK)return BK.dark(col,a);c.save();c.setTransform(1,0,0,1,0,0);c.globalAlpha=clamp(a);c.fillStyle=col;c.fillRect(0,0,1280,720);c.restore()};
export const F=(c,col,a)=>{if(a<=0)return;if(globalThis.BK)return BK.flash(col,a);light(c,PX,GY-90,620,[1,3,5].map(i=>parseInt(col.slice(i,i+2),16))+'',a*.8)};
// owner 24/12/2026: once the blow is done he is simply back on his square: no running, no hopping home. ret = concept ms he leaves the foe: a 180 ms glide in his resting pose
// facing the enemy, the way the older dash attacks return; the scene closes as soon as both have settled.
const glideHome=s=>{const R=s.ret,[E,EG]=s.retEnd||[1844,1300],p0=s.pos,v0=s.vic,rest=s.frames.at(-1),q=p0(R),r=Math.atan2(Math.sin(q.rot||0),Math.cos(q.rot||0));
 return {...s,end:E,warp:[...s.warp.slice(0,-1),[E,EG]],frames:[...s.frames.filter(f=>f[0]<R),[R,...rest.slice(1)]],
  pos:t=>{if(t<R)return p0(t);const u=clamp((t-R)/275),e=1-u*u*(3-2*u),m=(a,b)=>b+(a-b)*Math.max(0,1-u*3);return {x:q.x*e,y:q.y*e,rot:r*Math.max(0,1-u*2),sx:m(Math.abs(q.sx??1),1),sy:m(q.sy??1,1)}},
  ...(v0?{vic:t=>v0(t<1380?t:1380+(t-1380)*1.16)}:{})}};
export const base2=(s,o)=>{const q={art:s,real:true,foe:'thiet-thi-ma-quan',bloom:.08,end:2150,warp:[[0,0],[2150,2150]],hits:o.beats.map(b=>[b[0],40+b[1]*70,b[1],.4]),back(){},...o};return o.ret?glideHome(q):q};
export const steel=mix(TN.iron,TN.lmoon,.25),EARTH=PAL('#120e0a #3c3228 #7c6c58 #c4b49c #fffaf0'),WET=PAL('#04121c #1c4058 #4c88a8 #a4d8ec #f0fcff'),GREEN=PAL('#0a140a #283c20 #5c7c44 #a8cc84 #f0ffe0'),PINK=PAL('#180810 #482838 #8c5c74 #dca8bc #fff2f6'),VIO=PAL('#0e0814 #302040 #6c5084 #bca4d0 #fcf4ff');
// night floor + pool of light under the foe
export const stage=(c,t,col,rgb,t0,o={})=>{D(c,col,(o.a||.87)*night(t,110,430,1650,2150));AN('T');light(c,PX,GY,o.r||285,rgb,.5*sm(seg(t,t0,t0+240))*(1-seg(t,1500,2050)),.3)};
export const hitFx=(c,h,P,o={})=>{if(h<0)return;const x=PX+(o.x||0),y=GY-(o.y??100);if(o.flash)F(c,o.flash,.28*(1-seg(h,0,75)));light(c,x,y,o.r||250,o.rgb||'255,250,235',(o.la??.85)*(1-seg(h,10,225)));if(o.dust){AN('T+');dust(c,x,GY+5,h,o.dust,{seed:o.seed||3,r:o.dr||300,dir:o.dir,big:o.big||64,life:o.dl||900});AN('T')}if(o.n!==0)flecks(c,h,o.n||60,o.fp||P,{x,y,wx:o.wx||60,wy:o.wy||0,v:o.v||1200,a0:o.a0??0,a1:o.a1??6.28,g:o.g,life:o.fl||700,seed:o.seed||3,w:o.fw||4.8})};
export const shadowP=()=>V.plate(200,60,100,30,.5,g=>{const r=g.createRadialGradient(0,0,0,0,0,90);r.addColorStop(0,'rgba(0,0,0,.8)');r.addColorStop(1,'rgba(0,0,0,0)');g.scale(1,.3);g.fillStyle=r;g.fillRect(-100,-100,200,200)});
// liquid or fire arms thrown up and falling back
export const spray=(c,h,P,o={})=>{const n=o.n||10,L0=o.life||720;if(h<0||h>L0)return;const x=PX+(o.x||0),y=GY-(o.y||20);for(let i=0;i<n;i++){const a=lerp(o.a0??-2.6,o.a1??-.5,(i+.5*rnd(i,o.seed||1))/n),l=((o.l||160)+(o.l2||170)*rnd(i,3))*outC(h/240),e=seg(h,140,L0);tongue(c,u=>[x+Math.cos(a)*l*u,y+Math.sin(a)*l*u+(o.fall??220)*e*e*u],u=>(o.w||26)*Math.pow(1-u,.5)*Math.pow(clamp(u*5+.2),.5)*(1-.5*e),P,{seed:i,t:h,n:20,rag:.6,a:1-e*e})}};
// a painted band with its own flowing grain
export const flow=(c,path,w,P,t,o={})=>strip(c,path,w,(u,v,q)=>{const n=n3(u*(o.fu||10)-t*(o.sp??.01),v*(o.fv||2.4)+(o.seed||0)*3,1)*.6+n3(u*(o.fu||10)*2.6-t*(o.sp??.01)*1.7,v*(o.fv||2.4)*2.3,2)*.4;q.a=(o.a??1)*clamp((1-Math.abs(v))*(o.edge||2.2))*clamp((n+(o.full??.45)-(o.er||0)*1.5)*4);tone(P,(o.lo??.15)+(o.hi??.8)*n+(o.rim||0)*Math.pow(Math.abs(v),4)+(o.top||0)*Math.max(0,-v),q,.4)},{n:o.n||60,hold:o.hold});
export const cen=(a,b,u)=>[lerp(a[0],b[0],u),lerp(a[1],b[1],u)];
// smooth curve through points
export const curve=P=>s=>{const n=P.length-1,f=clamp(s)*n,i=Math.min(n-1,Math.floor(f)),u=f-i,g=k=>P[Math.max(0,Math.min(n,k))];return P[0].map((_,k)=>{const a=g(i-1)[k],b=g(i)[k],d=g(i+1)[k],e=g(i+2)[k];return .5*(2*b+(d-a)*u+(2*a-5*b+4*d-e)*u*u+(3*b-a-3*d+e)*u*u*u)})};
