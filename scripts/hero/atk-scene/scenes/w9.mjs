// five more drawings set in motion as short basic attacks: chain serpent, demon flower, iron rooster, bagua gear, ghost hand
import * as H from '../h.mjs';import {art,limb,track,pic,pose} from '../art.mjs';
const {clamp,lerp,sm,seg,outC,inC,key,rnd,n3,GY,HX,PX,AN,PAL,TN,stamp,light,flecks,dust,cracks,chunks,base2,plate,tongue,TAU}=H;
const [CH,UP,JA,L1,L2,L3,PA,PB,PC,PD,PE,SM,VR,VL,DI,GA,AR,BU,F1,F2,F3,RI,DS,SP,SW,PM,FI,FM,FR,FP,FT,FS]=await Promise.all(['tx-chain','tx-up','tx-jaw','tx-l1','tx-l2','tx-l3','tl-a','tl-b','tl-c','tl-d','tl-e','tl-stem','tl-vr','tl-vl','tl-dirt','tp-ga','tp-arc','tp-burst','tp-f1','tp-f2','tp-f3','th-ring','th-disc','th-spark','th-swirl','tt-palm','tt-fi','tt-fm','tt-fr','tt-fp','tt-ft','tt-fist'].map(art));
const shade=(c,x,y,a,r=1)=>{if(a>0)stamp(c,'shade',()=>plate(480,330,240,165,.25,g=>{g.scale(1,.68);const q=g.createRadialGradient(0,0,10,0,0,238);q.addColorStop(0,'rgba(6,6,14,.95)');q.addColorStop(.5,'rgba(6,6,14,.62)');q.addColorStop(1,'rgba(6,6,14,0)');g.fillStyle=q;g.fillRect(-240,-243,480,486)}),x,y,{k:r,a})};
const WARP=[[0,0],[1050,760],[1400,1010],[2150,1500]],B={beats:[[1050,.5]],warp:WARP,calm:300};
const fray=(er,u,q,dir=1)=>{if(er>0){const n=n3(q.x*.05,q.y*.05,3)*.5+n3(q.x*.16,q.y*.16,7)*.5;q.a*=clamp((n+.62*(dir>0?u:1-u)-er*1.5+.35)*7)}};
// a picture drawn into the same painted frame as the body it sits on, so the two never drift apart
const raw=(c,T,at,x,y,k,rot,a=1)=>{if(a<=.004)return;c.save();c.translate(x,y);c.rotate(rot);c.scale(k,k);c.globalAlpha*=a;c.imageSmoothingQuality='high';c.drawImage(T.im,-at[0],-at[1]);c.restore()};
const mixP=(A,B,u)=>A.map((p,i)=>[lerp(p[0],B[i][0],u),lerp(p[1],B[i][1],u)]),R2=(x,y,a)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];
const STEEL=PAL('#04161e #0e5a74 #38b8e0 #b4f0ff #ffffff'),VENOM=PAL('#081804 #2c6c0c #78d020 #d4ff80 #ffffff'),FIRE=PAL('#2c0402 #b01c06 #ff6a14 #ffd060 #ffffff'),SPARK=PAL('#2a1004 #a04c10 #ffa040 #ffe4a0 #ffffff'),EAR=PAL('#16100a #40301c #7c6040 #b89868 #ecd8b0'),ROCK=PAL('#0c0a08 #3a3228 #766650 #b8a484 #f4e8c8');
// ---- chain serpent ----
const cS=[[62,65],[88,110],[120,150],[168,175],[215,181],[265,173],[298,152]],chain=limb(CH,cS,[34,34],[34,34],{n:110}),CK=.40,HK=.47;
const cA=[[HX+52,GY-96],[HX+92,GY-34],[HX+156,GY-34],[HX+168,GY-104],[HX+118,GY-150],[HX+158,GY-196]],cB=[[HX+52,GY-96],[HX+120,GY-46],[lerp(HX,PX,.45),GY-104],[lerp(HX,PX,.62),GY-60],[PX-136,GY-74],[PX-90,GY-112]];
// ---- flower ----
const sS=[[120,390],[125,350],[130,290],[120,230],[70,190],[45,145],[60,110],[95,75],[130,15]],stem=limb(SM,sS,[62,52,44,46,44,38,36,34,24],[56,50,50,44,42,38,38,34,24],{n:44}),FK=.40,BX=PX-104;
const PT={a:[PA,[254,151]],b:[PB,[98,258]],c:[PC,[20,148]],d:[PD,[30,4]],e:[PE,[135,232]]};
// ---- rooster ----
const gS=[[20,250],[150,270],[300,305],[450,330],[580,390],[680,435],[772,482]],coq=limb(GA,gS,[200,225,235,255,310,240,50],[220,225,205,150,95,70,30],{n:56}),GK=.225;
// ---- gear ----
const wheel=(c,T,x,y,k,rot,a=1)=>{if(a<=.004)return;c.save();c.translate(x,y);c.transform(.76,.07,.07,1,0,0);c.rotate(rot);c.scale(k,k);c.globalAlpha*=a;c.imageSmoothingQuality='high';c.drawImage(T.im,-320,-320);c.restore()};
// ---- ghost hand ----
const HD=.255,FK2=.262,RX=PX-150,GHOST=PAL('#040824 #143a9c #3c90ff #b8e4ff #ffffff'),FL_P=PAL('#050a2c #1440b0 #34a0ff #a8e8ff #ffffff');
const FG={i:[FI,[[600,305],[690,283],[755,248],[820,215],[880,195],[955,187]],[34,34,32,36,22,10]],m:[FM,[[610,362],[710,358],[795,347],[885,335],[945,338],[996,360]],[36,34,34,36,22,10]],r:[FR,[[610,435],[710,455],[785,472],[855,487],[920,498],[966,533]],[36,34,36,34,24,10]],p:[FP,[[580,490],[645,540],[690,570],[735,605],[775,635],[814,648]],[36,34,36,36,22,10]],t:[FT,[[425,262],[480,212],[540,172],[580,138],[615,116],[655,110]],[50,48,42,32,18,10]]},FL={};for(const k in FG)FL[k]=limb(FG[k][0],FG[k][1],FG[k][2],FG[k][2],{n:26});
export default {
'tt-thu':base2('thiet-thi-ma-quan',{...B,title:'Quỷ Thủ Bóp Nát',
 frames:[[0,'b0'],[90,'b2'],[190,'b4'],[290,'b5'],[400,'b6'],[520,'b7'],[640,'b9'],[820,'b11'],[840,'b13'],[925,'b4'],[1300,'b3'],[1500,'b2'],[1800,'b0']],
 pos:t=>({x:key(t,90,0,300,-10,'o',835,-16,940,18,'I',1300,14,1600,0,'s'),y:-5*Math.sin(Math.PI*seg(t,860,950))}),
 vic:t=>({dx:key(t,1040,0,1060,-10,'I',1300,-6,1480,8,'o',1800,0,'s')+(t>1050&&t<1320?2.4*Math.sin(t*.19):0),dy:key(t,1046,0,1170,-30,'o',1310,-34,1440,0,'I'),sx:key(t,1036,1,1058,.70,'I',1130,.80,1200,.68,'I',1290,.78,1360,1.04,1460,1),sy:key(t,1036,1,1058,1.10,'I',1130,1.03,1200,1.12,'I',1290,1.04,1360,.98,1440,.9,1520,1),rot:key(t,1046,0,1100,-.07,1300,.05,1460,0)}),
 // the hand grows out of a rift beside the foe, leans back open, claps shut around it
 q(t){const up=key(t,540,0,760,1.06,'o',820,1),lean=key(t,750,0,850,1,'s',940,0,'I'),sl=sm(seg(t,850,975)),curl=key(t,560,.9,760,.05,'o',920,-.16,'s',935,-.12,'l',1015,1,'s'),rot=lerp(-1.42,-.06,sl)-.20*lean+.03*Math.sin(t*.012)*(1-sl);
  return {up,sl,curl,rot,x:lerp(RX+4,PX-102,sl)-8*lean,y:lerp(GY+70-116*up,GY-96,sl)}},
 fist(t){const sq=key(t,1050,1.16,1090,1,'o',1140,1.03,1200,.95,'I',1290,1.01),j=t<1310?1.8*Math.sin(t*.19):0;return {k:sq,x:PX+2+j,y:GY-96+key(t,1046,0,1170,-26,'o',1310,-30),a:1-sm(seg(t,1310,1440))}},
 finger(c,q,n,w0,cv){const [T,sp,wd]=FG[n],K=HD,W=p=>{const d=R2((p[0]-350)*K,(p[1]-385)*K,q.rot);return [q.x+d[0],q.y+d[1]]},tr=track(sp),A=[W(sp[0])],m=22;
  for(let i=0;i<m;i++){const a=tr.at(tr.len*i/m),b=tr.at(tr.len*(i+1)/m),u=(i+.5)/m,th=q.rot+q.curl*cv*sm(u*1.5)+w0*q.curl*.3,d=R2((b[0]-a[0])*K,(b[1]-a[1])*K,th),l=A[i];A.push([l[0]+d[0],l[1]+d[1]])}
  const L=track(A);FL[n].draw(c,u=>L.at(L.len*u),K*(q.g??1),(u,v,z)=>{z.a*=q.a??1})},
 under({c,t}){AN('T');shade(c,PX-60,GY-80,.38*sm(seg(t,560,960))*(1-seg(t,1250,1520)));const g=sm(seg(t,430,620))*(1-seg(t,1250,1480));if(g>0){light(c,RX,GY+4,150,'80,150,255',.6*g,.32);stamp(c,'rift',()=>plate(200,70,100,35,1,k=>{const r=k.createRadialGradient(0,0,4,0,0,92);r.addColorStop(0,'rgba(210,240,255,1)');r.addColorStop(.35,'rgba(60,130,255,.95)');r.addColorStop(.7,'rgba(24,30,120,.8)');r.addColorStop(1,'rgba(10,10,40,0)');k.scale(1,.32);k.fillStyle=r;k.fillRect(-100,-100,200,200)}),RX,GY+6,{k:.55*g*(1+.05*Math.sin(t*.03)),a:g})}
  AN('C');const e=sm(seg(t,230,420))*(1-sm(seg(t,640,820)));if(e>0)light(c,HX+10,GY-150,90,'110,170,255',.6*e)},
 open(c,t,front){const q=this.q(t);if(t<540||t>=1032)return;q.a=sm(seg(t,540,600));q.g=1;
  if(!front){if(q.up>.05)for(let i=0;i<4;i++){const e=R2(-62,(i-1.5)*9,q.rot),w=[q.x+e[0],q.y+e[1]];if(w[1]>GY)continue;tongue(c,u=>[lerp(RX+(i-1.5)*9,w[0],u)+10*Math.sin(u*5-t*.018+i*2)*u*(1-u)*3,lerp(GY+8,w[1],u)],u=>20*(1-.35*u),FL_P,{seed:i,t,n:16,rag:.5,a:.9*q.a})}
   raw(c,PM,[350,215],q.x,q.y,HD,q.rot,q.a);for(const [n,w,cv] of[['p',-.6,-1.35],['r',-.3,-1.25],['m',.1,1.0]])this.finger(c,q,n,w,cv)}
  else{this.finger(c,q,'i',.6,1.7);this.finger(c,q,'t',.5,1.5)}},
 back({c,t}){AN('X');AN('T');this.open(c,t,0);if(t>=1032&&t<1400){const f=this.fist(Math.max(t,1050));for(let i=0;i<4;i++)tongue(c,u=>[lerp(RX+(i-1.5)*9,f.x-138,u)+10*Math.sin(u*5-t*.018+i*2)*u*(1-u)*3,lerp(GY+8,f.y+(i-1.5)*13,Math.pow(u,.8))],u=>17*(1-.3*u)*(1-.8*seg(t,1310,1400)),FL_P,{seed:i,t,n:16,rag:.5,a:.85*f.a})}},
 over({c,t}){AN('T');if(t>500&&t<860){const h=t-520;flecks(c,h,22,GHOST,{x:RX,y:GY,wx:34,wy:6,v:520,a0:-2.2,a1:-.9,g:700,life:420,seed:4,w:4})}
  this.open(c,t,1);const h=t-1050;
  if(t>=1032&&t<1445){const f=this.fist(Math.max(t,1050));raw(c,FS,[668,258],f.x,f.y,FK2*f.k,-.05+.05*Math.sin(t*.04),f.a)}
  if(h>=0){light(c,PX+6,GY-100,165,'150,215,255',.5*(1-seg(h,10,230)));light(c,PX+10,GY-108,120,'150,215,255',.35*Math.max(0,1-Math.abs(h-155)/70));flecks(c,h,36,GHOST,{x:PX+8,y:GY-104,wx:40,wy:44,v:820,a0:-3.0,a1:.1,g:1000,life:540,seed:5,w:4.4});flecks(c,h-150,22,GHOST,{x:PX+8,y:GY-118,wx:40,wy:40,v:620,a0:-3.0,a1:.1,g:1000,life:460,seed:8,w:4});
flecks(c,h-262,34,GHOST,{x:PX-10,y:GY-126,wx:80,wy:36,v:300,a0:-2.4,a1:-.7,g:-260,life:480,seed:12,w:5});
   const e=t-1440;if(e>=0){AN('T+');dust(c,PX,GY+5,e,EAR,{seed:8,r:100,life:460,n:5,big:28})}}}}),

'tx-xa':base2('toa-lien-tu-nu',{...B,title:'Xích Xà Táp',
 frames:[[0,'b0'],[90,'b2'],[190,'b3'],[290,'b4'],[420,'b3'],[640,'b4'],[800,'b1',{cut:{x1:268}}],[1250,'b13'],[1650,'b14'],[2000,'b0']],
 pos:t=>({x:key(t,90,0,300,-14,'o',640,-10,760,-18,'s',900,16,'I',1050,22,1300,8,1600,0),y:-5*Math.sin(Math.PI*seg(t,780,960))}),
 vic:t=>({dx:key(t,1046,0,1100,16,'o',1190,-20,'s',1290,18,'s',1390,-8,'s',1600,0,'s'),rot:key(t,1046,0,1100,.12,'o',1190,-.12,1290,.10,1390,-.04,1600,0),dy:-10*Math.sin(Math.PI*seg(t,1100,1400)),sx:key(t,1040,1,1060,.88,1160,1.03,1280,1),sy:key(t,1040,1,1060,1.05,1160,.98,1280,1)}),
 q(t){const back=key(t,560,0,760,1,'s',830,1,1000,0),e=inC(seg(t,800,1050)),P=mixP(cA,cB,clamp(e)),w=(1-e)*7;P.forEach((p,i)=>{if(i){p[1]+=w*Math.sin(t*.010+i*1.3);p[0]+=w*.7*Math.cos(t*.008+i*1.7);p[0]-=back*(6+7*i)*(1-e)}});
  const sh=t>1050?Math.sin((t-1050)*.031)*Math.exp(-(t-1050)/200):0;P[5][0]+=16*sh+key(t,1050,0,1080,7,1200,0);P[5][1]+=8*sh;P[4][1]+=26*sh;P[3][1]-=26*sh;
  return {P,e,rot:lerp(-.16+.05*Math.sin(t*.01),.02,e)-.34*back*(1-e)+.16*sh,open:key(t,420,-.5,620,-.42,740,.05,'o',940,.12,1035,.10,1056,-.48,'I',1400,-.44)}},
 under({c,t}){AN('T');shade(c,PX-40,GY-80,.38*sm(seg(t,700,1000))*(1-seg(t,1200,1500)));if(t>1000)light(c,PX,GY,150,'120,220,255',.4*seg(t,1000,1050)*(1-seg(t,1150,1600)),.3);
  AN('C');const g=sm(seg(t,220,460))*(1-sm(seg(t,820,1050)));if(g>0)light(c,HX+110,GY+2,120,'90,210,255',.55*g,.32)},
 over({c,t}){AN('X');if(t>200&&t<1480){const q=this.q(t),gr=clamp(key(t,200,.02,560,1,'s')),er=seg(t,1230,1470),T=track(q.P),Ln=T.len,per=chain.len*CK,vis=Ln*gr;
   // links keep their size while the body stretches: the clean arc is laid back and forth, joints meet inside a link
   chain.draw(c,u=>T.at(u*vis),u=>CK*(.72+.36*u),(u,v,z)=>{const f=1+.25*Math.max(0,Math.sin(u*9-t*.02));z.g=Math.min(255,z.g*f);z.b=Math.min(255,z.b*f);z.a*=clamp(u*14);fray(er,u,z,-1)},{map:u=>{const s=(vis*(1-u)/per)%2;return s<1?s:2-s}});
   if(er<1){const p=T.at(vis),a=(1-sm(er*1.5))*sm(seg(t,380,480)),k=HK*key(t,380,.45,560,1.06,'b',640,1),r=q.rot+(gr<1?-.5*(1-gr):0),h=R2(64*k,2*k,r),nx=p[0],ny=p[1];
    raw(c,JA,[30,14],nx+h[0],ny+h[1],k,r+q.open,a);
    raw(c,UP,[34,93],nx,ny,k,r-.10*Math.max(0,q.open),a)}}
  AN('T');const h=t-1050;if(h>=0){light(c,PX-24,GY-104,165,'150,232,255',.5*(1-seg(h,10,240)));flecks(c,h,34,STEEL,{x:PX-20,y:GY-104,wx:36,wy:36,v:840,a0:-2.7,a1:.5,g:1100,life:540,seed:5,w:4.2});
   for(let i=0;i<9;i++){const T=h/1000,a=lerp(-2.6,-.3,rnd(i,11)),v=240+240*rnd(i,12),n=[['lk1',L1],['lk2',L2],['lk3',L3]][i%3];let x=PX-30+Math.cos(a)*v*T,y=GY-104+Math.sin(a)*v*T*1.2+950*T*T;const fl=GY+2+16*rnd(i,14),land=y>fl;if(land)y=fl;stamp(c,n[0],pic(n[1],null,.30,[n[1].w/2,n[1].h/2],.95),x,y,{k:.7+.45*rnd(i,15),rot:rnd(i,16)*6+(land?0:T*10),ky:land?.6:1,a:sm(h/25)*(1-seg(h,480,780)),id:i})}}}}),
'tl-hoa':base2('tieu-linh',{...B,title:'Hoa Yêu Đớp Mồi',
 frames:[[0,'b0'],[100,'b4'],[200,'u4'],[310,'u5'],[420,'u6'],[760,'u7'],[1050,'u8'],[1420,'b5'],[1700,'b17'],[2000,'b0']],
 pos:t=>({x:key(t,100,0,260,-8,'o',330,6,'I',900,4,1050,8,1500,0),y:key(t,200,0,270,-9,'o',330,0,'I')}),
 vic:t=>({dx:key(t,1040,0,1062,-18,'I',1140,-10,1230,-20,1320,-8,1480,16,'o',1700,0,'s'),dy:key(t,1050,0,1130,-16,'o',1200,-6,1280,-16,'o',1400,0,'I'),sx:key(t,1040,1,1062,.86,'I',1130,.96,1210,.88,1300,1),sy:key(t,1040,1,1062,1.06,1130,1,1210,1.05,1300,1),rot:key(t,1050,0,1120,-.09,1220,.06,1320,-.05,1480,.05,1650,0)}),
 q(t){const up=key(t,590,0,800,1.08,'o',860,1),down=sm(seg(t,1330,1560)),lun=inC(seg(t,940,1050)),rec=key(t,840,0,940,1,'s',1040,0,'I'),chew=t>1050?Math.sin((t-1050)*.036)*Math.exp(-(t-1050)/240):0,g=clamp(up*(1-down),0,1.1);
  const hx=lerp(BX-26,PX-66,lun)-20*rec-6*chew-20*down,hy=GY+26-(lerp(176,146,lun)+16*rec)*g+6*chew;
  const op=key(t,700,0,900,1,'o',960,1.12,1030,1,1052,-.18,'I',1130,.10,1200,-.14,1290,.06,1400,.45,1500,.2),bud=1-sm(seg(t,700,880));
  return {g,hx,hy,op,bud,k:key(t,600,.25,800,.9,'o',900,1.02,1000,1.05,1056,1.12,'I',1150,1.0,1340,.98,1560,.35),rot:key(t,860,0,930,-.16,'s',1010,.34,1052,.12,'I')+.05*Math.sin(t*.01)+.07*chew,down}},
 petal(c,q,n,r,id){const [T,p]=PT[n],[x,y]=[q.hx,q.hy];stamp(c,'p'+n+'v',pic(T,null,FK,p,.95),x,y,{k:q.k,rot:q.rot+r,a:1-sm(seg(q.down,.55,1)),id})},
 under({c,t}){AN('T');shade(c,PX-40,GY-60,.38*sm(seg(t,560,900))*(1-seg(t,1250,1550)));if(t>560)light(c,BX+30,GY,150,'140,255,80',.5*sm(seg(t,560,760))*(1-seg(t,1300,1600)),.3);
  AN('C');const g=sm(seg(t,290,380))*(1-seg(t,560,800));if(g>0)light(c,HX+62,GY+2,100,'150,255,90',.7*g,.32)},
 back({c,t}){AN('T');if(t>580&&t<1580){const q=this.q(t),k=.50,A=[[BX,GY+26],[BX+16,GY-6],[BX+8,GY-44*q.g],[lerp(BX,q.hx,.35)-22,lerp(GY,q.hy,.62)],[q.hx-22,q.hy+34],[q.hx-4,q.hy+6]],T=track(A);
   for(const [n,T2,x,s,at,t0] of[['vr',VR,BX+20,.36,[4,246],640],['vl',VL,BX-8,.34,[238,182],690]]){const a=key(t,t0,0,t0+170,1.06,'o',t0+230,1)*(1-q.down);if(a>.02)stamp(c,n+'v',pic(T2,null,s,at,.9),x,GY+8,{k:.25+.75*a,rot:(n==='vr'?.5:-.5)*(1-a)+.05*Math.sin(t*.012),a:clamp(a*3)})}
   stem.draw(c,u=>T.at(T.len*u),u=>k*lerp(.62,.52,u)*clamp(q.g*1.6),(u,v,z)=>{const f=1+.28*Math.max(0,Math.sin(u*7-t*.022));z.g=Math.min(255,z.g*f);if(z.y>GYc(c))z.a*=clamp(1-(z.y-GYc(c))/8)});
   this.petal(c,q,'e',.25-.3*q.bud+.2*Math.max(0,-q.op),1);this.petal(c,q,'a',lerp(-.05,.30,clamp(1-q.op))+.95*q.bud,1);this.petal(c,q,'b',lerp(.62,-.10,clamp(q.op,-.3,1.2))+.22*q.bud,1)}},
 over({c,t}){AN('X');if(t>330&&t<700)for(let i=0;i<9;i++){const t0=335+i*30,h=t-t0,x=lerp(HX+70,BX,(i+.5)/9);if(h>0&&h<330){stamp(c,'clod'+i%4,H.chunkP(ROCK,2,i%4),x+(rnd(i,2)-.5)*10,GY+6-34*Math.sin(Math.PI*clamp(h/330)),{k:.20+.12*rnd(i,3),rot:h*.012*(i%2?1:-1),a:1-seg(h,220,330),id:i});light(c,x,GY+4,34,'150,255,90',.6*(1-h/330),.4)}}
  AN('T');if(t>585&&t<1150){const h=t-585;stamp(c,'dirt',pic(DI,null,.27,[340,232],.9),BX+6,GY+12,{k:key(h,0,.3,90,.95,'o',500,1.05),ky:key(h,0,.3,90,1.1,'o',500,.8,'I'),a:1-sm(seg(h,170,500)),id:1});chunks(c,'rk',BX,GY-2,h,ROCK,{n:7,v:330,big:.24,life:560,seed:3,wx:50,g:1500})}
  if(t>580&&t<1580){const q=this.q(t);light(c,q.hx+26,q.hy,120*q.k,'200,255,120',.55*clamp(q.op)*(1-q.down));this.petal(c,q,'d',lerp(-.12,.50,clamp(q.op,-.4,1.2))-1.75*q.bud,1);this.petal(c,q,'c',lerp(.10,-.46,clamp(q.op,-.4,1.2))-.75*q.bud,1);
   if(t>880&&t<1040)for(let i=0;i<4;i++){const h=t-880-i*22;if(h>0)light(c,q.hx+60+i*14,q.hy+20+h*.35,9,'190,255,90',.9)}}
  const h=t-1050;if(h>=0){light(c,PX-10,GY-110,165,'190,255,110',.7*(1-seg(h,10,240)));flecks(c,h,36,VENOM,{x:PX-4,y:GY-116,wx:44,wy:40,v:700,a0:-2.8,a1:.4,g:1300,life:560,seed:6,w:5});flecks(c,h-160,18,VENOM,{x:PX-4,y:GY-110,wx:40,wy:30,v:460,a0:-2.6,a1:0,g:1300,life:460,seed:9,w:4.4});}
  const e=t-1500;if(e>0){AN('T+');dust(c,BX,GY+6,e,EAR,{seed:4,r:90,life:460,n:5,big:30})}}}),
'tp-coq':base2('thiet-phien-ke-nu',{...B,title:'Kim Kê Đá Cựa',
 frames:[[0,'b0'],[80,'b2'],[170,'b3'],[260,'b4'],[370,'b5'],[520,'b7'],[590,'b8'],[690,'b9'],[1220,'b14'],[1500,'b16'],[1750,'b17'],[2000,'b0']],
 pos:t=>({x:key(t,80,0,300,-16,'o',500,-18,620,18,'I',1050,12,1400,0,'s'),y:-7*Math.sin(Math.PI*seg(t,500,660))}),
 vic:t=>({dx:key(t,1046,0,1180,46,'o',1450,50,1950,0,'s'),dy:-30*Math.sin(Math.PI*seg(t,1052,1300)),rot:key(t,1046,0,1120,.30,'o',1380,.08,1600,0),sx:key(t,1040,1,1062,.82,1160,1.05,1300,1),sy:key(t,1040,1,1062,1.08,1160,.97,1300,1)}),
 q(t){const u=seg(t,590,1050),e=u<.55?.42*sm(u/.55):.42+.58*Math.pow((u-.55)/.45,1.7),h=t-1050,b=h>0?outC(h/260):0,tipx=lerp(HX+172,PX-20,e)-44*b,tipy=lerp(GY-96,GY-104,e)-128*Math.sin(Math.PI*Math.pow(u,.85))*(1-.25*u)-66*b,tuck=key(t,590,.5,800,1,'s',900,1,1040,0,'I');
  return {k:GK*key(t,590,.30,740,1.05,'b',800,1),o:{x:tipx-16*tuck,y:tipy,k:GK*key(t,590,.30,740,1.05,'b',800,1),st:1+.09*(1-tuck)*(h<0?1:0),at:.97,rot:key(t,590,-.5,760,-.62,'s',900,-.46,1050,-.04,'I',1080,.02,1300,-.55,'o'),flex:v=>v>.6?tuck*(v-.6)*1.5:(.6-v)*(-.55*tuck+.25*Math.sin(t*.017-v*5)+.5*b)}}},
 under({c,t}){AN('T');shade(c,PX-50,GY-80,.40*sm(seg(t,640,980))*(1-seg(t,1150,1450)));if(t>990)light(c,PX,GY,160,'255,130,50',.45*seg(t,990,1050)*(1-seg(t,1150,1600)),.3)},
 over({c,t}){AN('C');if(t>560&&t<900){const h=t-575;light(c,HX+128,GY-112,110,'255,130,50',.7*(1-seg(h,40,300)));flecks(c,h,20,FIRE,{x:HX+112,y:GY-104,wx:30,wy:40,v:380,a0:-1.6,a1:.9,g:-200,life:340,seed:4,w:4})}
  AN('X');if(t>590&&t<1390){const q=this.q(t),P=pose(gS,q.o),er=seg(t,1120,1385),rev=seg(t,590,730);
   coq.draw(c,u=>P.at(u),q.k,(u,v,z)=>{if(rev<1){const n=n3(z.x*.08,z.y*.08,5);z.a*=clamp((rev*1.6-.25-(1-u)*.5+(.5-n)*.6)*7);const g=(1-rev)*.8;z.r+=(255-z.r)*g;z.g+=(190-z.g)*g;z.b+=(90-z.b)*g}if(u<.5){const f=.9+.3*n3(u*8-t*.014,v*3,2);z.r=Math.min(255,z.r*f);z.g=Math.min(255,z.g*f)}fray(er,u,z,1)});
   const s=P.at(.985);if(t>900&&t<1050)light(c,s[0],s[1],46*seg(t,900,1040)+8,'255,214,120',.9)}
  AN('T');const h=t-1050;if(h>=-12&&h<520){const g=Math.max(0,h);stamp(c,'arcv',pic(AR,[350,210,960,720],.30,[800,490],.95),PX-14,GY-104,{k:key(g,0,.5,60,.92,'o',420,1.06),rot:key(g,0,-.55,90,.02,'o',420,.10),a:1-sm(seg(g,110,400)),id:1});stamp(c,'burst',pic(BU,null,.31,[225,225],.95),PX-14,GY-104,{k:key(g,0,.35,60,1.0,'o',300,1.12),rot:.1,a:1-sm(seg(g,60,280)),id:2})}
  if(h>=0){light(c,PX-14,GY-104,170,'255,196,110',.75*(1-seg(h,10,240)));flecks(c,h,40,FIRE,{x:PX-12,y:GY-104,wx:26,wy:26,v:880,a0:-1.9,a1:1.0,g:900,life:540,seed:3,w:4.4});
   for(let i=0;i<8;i++){const u=h/(760+200*rnd(i,2)),n=[['f1',F1],['f2',F2],['f3',F3]][i%3];if(u>=1||h<40)continue;const d=(rnd(i,3)-.6)*170*outC(u*2),x=PX-56+d+16*Math.sin(h*.009+i*2),y=GY-150-46*rnd(i,4)*outC(u*3)+150*u*u+26*u;stamp(c,n[0]+'v',pic(n[1],null,.24,[n[1].w/2,n[1].h/2],1),x,y,{k:.75+.4*rnd(i,5),rot:rnd(i,6)*6+1.2*Math.sin(h*.008+i),ky:.6+.4*Math.cos(h*.01+i),a:sm((h-40)/50)*(1-seg(u,.6,1)),id:i})}}}}),
'th-luan':base2('thiet-hac-dao-nhan',{...B,title:'Bát Quái Cơ Quan Luân',
 frames:[[0,'b0'],[90,'b13'],[180,'b7'],[270,'b3'],[380,'b7'],[480,'b13'],[580,'b14'],[670,'b9'],[760,'b12'],[1060,'b7'],[1250,'b13'],[1600,'b14'],[2000,'b0']],
 pos:t=>({x:key(t,90,0,300,-12,'o',560,-16,700,16,'I',1050,10,1450,0,'s'),y:key(t,90,0,320,-16,'o',560,-10,720,-3,1050,-8,1500,0)}),
 vic:t=>({dx:key(t,1046,0,1090,10,'o',1330,44,'l',1500,52,'o',1950,0,'s')+(t>1050&&t<1330?3*Math.sin(t*.16):0),dy:-8*Math.sin(Math.PI*seg(t,1330,1480)),rot:key(t,1046,0,1100,.10,1330,.15,1460,.05,1650,0),sx:key(t,1040,1,1060,.88,1330,.92,1420,1.03,1520,1),sy:key(t,1040,1,1060,1.04,1330,1.02,1420,.98,1520,1)}),
 q(t){const u=seg(t,690,1050),e=u*u*(1.5-.5*u),r=key(t,560,0,690,1,'s',760,0),x=lerp(HX+150,PX-92,e)-20*r+(t>1050?key(t,1050,0,1330,40,'l'):0)+(t>1050&&t<1330?2.5*Math.sin(t*.21):0),y=lerp(GY-112,GY-98,e)+4*Math.sin(t*.011)*(1-e)-6*r;const w=key(t,200,0,520,2.2,'o',690,2.6,1050,11,'I',1330,19,'l',1560,20.5,'o');return {x,y,w,e}},
 under({c,t}){AN('T');shade(c,PX-60,GY-80,.38*sm(seg(t,700,1000))*(1-seg(t,1330,1600)));if(t>1000)light(c,PX-20,GY,160,'255,180,90',.5*seg(t,1000,1050)*(1-seg(t,1330,1600)),.3);
  AN('C');const g=sm(seg(t,200,460))*(1-sm(seg(t,690,900)));if(g>0)light(c,HX+150,GY+2,120,'90,240,230',.5*g,.32)},
 over({c,t}){AN('X');if(t>200&&t<1560){const q=this.q(t),K=.262,a=sm(seg(t,200,330)),lock=key(t,200,1.55,440,.94,'I',500,1),dk=key(t,400,.2,540,1.06,'b',600,1),da=sm(seg(t,400,470)),er=seg(t,1330,1560),x=q.x,y=q.y;
   const tr=seg(t,700,900)*(1-seg(t,1330,1450));if(tr>0)stamp(c,'swirl',pic(SW,null,.262,[521,357],.8),x-8,y,{k:1.04+.03*Math.sin(t*.05),rot:-.1+.08*Math.sin(t*.03),a:.85*tr,id:1});
   if(q.e>.05&&er<=0)for(let i=2;i;i--)wheel(c,RI,x,y,K,q.w-.07*i,.30);
   wheel(c,RI,x-34*er*er,y-46*er,K*lock*(1+.25*er),q.w,a*(1-sm(er*1.25)));if(da>0)wheel(c,DS,x+20*er,y+26*er*er,K*dk*(1-.25*er),-q.w*.8,da*(1-sm(er*1.4)));
   const fl=Math.max(1-Math.abs(t-445)/70,(1-Math.abs(t-545)/80)*.9);if(fl>0)light(c,x,y,110,'120,250,240',.75*fl)}
  AN('T');const h=t-1050,q=t>1000?this.q(t):0;if(h>=0){const g=1-seg(h,270,360),sx=q.x-PX+PX+62,sy=GY-94;if(g>0){const f=Math.floor(h/42);stamp(c,'spark',pic(SP,null,.36,[24,310],.95),sx,sy,{k:(h<70?key(h,0,.5,60,1.06,'o'):.74+.30*rnd(f,3)),rot:(rnd(f,5)-.5)*.5-.10,ky:rnd(f,6)>.5?1:-1,a:g*(.75+.25*rnd(f,7)),id:f%4});light(c,sx,sy,120,'255,206,130',(.55+.3*rnd(f,8))*g)}
   for(let i=0;i<5;i++)flecks(c,h-i*62,i?13:26,SPARK,{x:sx-6,y:sy,wx:10,wy:18,v:i?760:900,a0:-1.5,a1:.7,g:1100,life:460,seed:3+i,w:3.6});
   const e=h-280;if(e>=0){light(c,q.x,q.y,130,'130,250,240',.55*(1-seg(e,10,220)));flecks(c,e,22,SPARK,{x:q.x,y:q.y,wx:60,wy:60,v:420,a0:-3,a1:0,g:1200,life:480,seed:8,w:4.6});AN('T+');dust(c,q.x+20,GY+5,e,EAR,{seed:6,r:90,life:460,n:5,big:28})}}}})
};
const GYc=c=>{const m=c.getTransform();return m.d*(GY+6)+m.f};
