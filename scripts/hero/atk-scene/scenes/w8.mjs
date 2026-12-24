// four more drawings set in motion as short basic attacks: coin toad, bone sea wyrm, beetle king, spirit mountain
import * as H from '../h.mjs';import {art,limb,track,pic,pose} from '../art.mjs';
const {clamp,lerp,sm,seg,outC,inC,key,rnd,n3,GY,HX,PX,AN,PAL,TN,stamp,light,flecks,dust,cracks,chunks,base2,plate,tongue,TAU}=H;
const [TO,TB,C1,C2,C3,WY,DR,BE,WI,ST,SW,B1,B2,B3,MO,FA,RI,BC]=await Promise.all(['tb-toad','tb-burst','tb-c1','tb-c2','tb-c3','tc-wyrm','tc-drop','tg-beetle','tg-wing','tg-star','tg-swarm','tg-b1','tg-b2','tg-b3','vt-mount','vt-fall','vt-ring','bh-core'].map(art));
const shade=(c,x,y,a,r=1)=>{if(a>0)stamp(c,'shade',()=>plate(480,330,240,165,.25,g=>{g.scale(1,.68);const q=g.createRadialGradient(0,0,10,0,0,238);q.addColorStop(0,'rgba(6,6,14,.95)');q.addColorStop(.5,'rgba(6,6,14,.62)');q.addColorStop(1,'rgba(6,6,14,0)');g.fillStyle=q;g.fillRect(-240,-243,480,486)}),x,y,{k:r,a})};
const WARP=[[0,0],[1050,760],[1400,1010],[2150,1500]],B={beats:[[1050,.5]],warp:WARP,calm:300};
const fray=(er,u,q,dir=1)=>{if(er>0){const n=n3(q.x*.05,q.y*.05,3)*.5+n3(q.x*.16,q.y*.16,7)*.5;q.a*=clamp((n+.62*(dir>0?u:1-u)-er*1.5+.35)*7)}};
const GOLD=PAL('#3a1000 #c05a08 #ffa820 #ffe880 #ffffff'),SEA=PAL('#021428 #0a4a80 #1e90c8 #84dcf0 #ffffff'),EAR=PAL('#16100a #40301c #7c6040 #b89868 #ecd8b0'),ROCK=PAL('#0c0a08 #3a3228 #766650 #b8a484 #f4e8c8');
// ---- toad ----
const tS=[[40,40],[180,150],[320,265],[470,330],[620,365],[760,420],[870,465],[960,502]],toad=limb(TO,tS,[70,95,110,190,215,180,150,60],[80,100,190,215,290,200,150,60],{n:56}),TK=.31;
const coinS=i=>[['c1',C1],['c2',C2],['c3',C3]][i%3];
const coin=(c,i,x,y,k,rot,flip,a)=>{const [n,T]=coinS(i);stamp(c,n,pic(T,null,.4,[T.w/2,T.h/2],.95),x,y,{k,rot,ky:Math.abs(flip)<.2?.2:flip,a,id:i})};
// ---- wyrm ----
const yS=[[60,760],[160,600],[280,470],[420,360],[560,290],[700,280],[830,320],[960,385]],wyrm=limb(WY,yS,[150,205,235,260,265,225,170,120],[170,230,290,370,400,215,195,150],{n:70}),YK=.285,yp=p=>[868+(p[0]-930)*YK,428+(p[1]-400)*YK];
const yT=track([[HX+34,GY+34],[HX+70,GY+16],[HX+130,GY+30],...yS.map(yp),[930,470],[948,530],[930,600]]);
const yE=(()=>{let b=[1e9,0];const g=yp(yS.at(-1));for(let i=0;i<=1500;i++){const s=yT.len*i/1500,q=yT.at(s),d=Math.hypot(q[0]-g[0],q[1]-g[1]);if(d<b[0])b=[d,s]}return b[1]})();
// ---- beetle ----
const gS=[[430,440],[560,430],[700,405],[850,375],[965,350],[1060,310],[1125,225],[1160,80]],beet=limb(BE,gS,[70,130,190,205,190,80,48,30],[90,115,205,215,190,110,50,32],{n:52}),BK_=.30;
const mL=limb(MO,[[265,8],[265,250],[270,480],[285,705]],[255,265,190,40],[255,265,190,40],{n:30}),MK=.35;
export default {
'tb-coc':base2('toan-ban-thuong-nhan',{...B,title:'Thiềm Thừ Đòi Nợ',
 frames:[[0,'b0'],[90,'b1'],[190,'b2'],[300,'u3'],[430,'u4'],[560,'b3'],[760,'b2'],[930,'b1'],[1300,'b16',{cut:{x1:215}}],[1700,'b17',{cut:{x1:215}}],[2000,'b0']],
 pos:t=>({x:key(t,90,0,280,-10,'o',430,14,'I',640,10,980,-6,1060,8,'I',1500,0),y:-8*Math.sin(Math.PI*seg(t,300,480))}),
 vic:t=>({sy:key(t,1040,1,1060,.62,'I',1170,.70,1290,1.07,'o',1420,1),sx:key(t,1040,1,1060,1.22,'I',1170,1.14,1290,.96,'o',1420,1),dx:key(t,1050,0,1180,26,'o',1500,30,1980,0,'s'),dy:-20*Math.sin(Math.PI*seg(t,1190,1400)),rot:key(t,1040,0,1080,.06,1200,.10,1340,.05,1600,0)}),
 at(t){const u=seg(t,640,1050),e=u*u*(1.6-.6*u);return {x:t<640?HX+128:lerp(HX+128,PX-34,e)+key(t,1050,0,1200,-26,'o'),y:t<640?GY-58+key(t,320,26,470,0,'o',640,9,'s'):GY-58+9*(1-seg(t,640,700))-215*u*(1-u)*1.55-key(t,1050,0,1160,30,'o',1360,12,'I')}},
 pose(t){const crouch=key(t,470,0,620,1,'o',690,0,'I'),air=Math.sin(Math.PI*seg(t,660,1040)),hit=key(t,1035,0,1056,1,'I',1150,0,'o'),grow=key(t,320,.18,480,1.06,'b',560,1);const p=this.at(t);
  return {k:TK*grow,sy:(1-.16*crouch-.10*air-.20*hit)*grow,o:{x:p.x,y:p.y,k:TK*grow*(1+.06*crouch+.17*air+.06*hit),at:.6,rot:key(t,320,-.34,620,-.40,'s',700,-.80,'o',900,-.38,1050,.05,'I',1160,-.16,'o',1400,-.30),flex:u=>crouch*(.30-.6*u)+air*(.32*(u-.5))+hit*(.55*(u-.4))-.12*key(t,1056,0,1160,1,'o')*(u-.4)+.05*Math.sin(t*.02-u*4)*(1-crouch)}}},
 under({c,t}){AN('T');shade(c,PX-6,GY-60,.42*sm(seg(t,700,1000))*(1-seg(t,1150,1480)));if(t>1000)light(c,PX,GY,170,'255,180,60',.45*seg(t,1000,1050)*(1-seg(t,1150,1600)),.3);
  AN('C');if(t>180&&t<760){const g=sm(seg(t,190,420))*(1-sm(seg(t,620,760)));light(c,HX+128,GY+2,120*g+20,'255,176,60',.7*g,.32);stamp(c,'burst',pic(TB,null,.27,[560,200],.85),HX+128,GY,{k:.62*g+.05,ky:.9,rot:0,a:.75*g,id:1})}
  if(t>650&&t<900)dust(c,HX+120,GY+4,t-650,EAR,{seed:4,r:90,life:420,n:5,big:34})},
 back({c,t}){},
 over({c,t}){AN('C');if(t>150&&t<520)for(let i=0;i<9;i++){const u=seg(t,150+i*22,330+i*22);if(u<=0||u>=1)continue;const x=lerp(HX+40,HX+128+(rnd(i,3)-.5)*60,u),y=lerp(GY-96,GY-10,u)-120*u*(1-u)*(1+rnd(i,5));coin(c,i,x,y,.42+.2*rnd(i,6),u*5+i,Math.cos(t*.03+i),1-seg(u,.85,1))}
  AN('X');if(t>320&&t<1420){const q=this.pose(t),P=pose(tS,q.o),er=seg(t,1120,1400);toad.draw(c,u=>P.at(u),u=>q.k*(q.sy/(q.k/TK))*(u<.36?1:1),(u,v,z)=>{z.a*=sm(seg(t,320,400))*(u<.34?key(t,640,.15,760,1,1050,1,1130,0)*clamp(.5+n3(u*9-t*.02,v*3,2)):1);fray(er,u,z,-1);const f=1+.22*seg(t,980,1050)*(1-seg(t,1060,1200));z.r=Math.min(255,z.r*f);z.g=Math.min(255,z.g*f)})}
  AN('T');const h=t-1050;if(h>=0){light(c,PX-10,GY-50,170,'255,196,90',.7*(1-seg(h,10,260)));if(h<520)stamp(c,'burst',pic(TB,null,.27,[560,200],.85),PX-4,GY-2,{k:key(h,0,.55,80,1.02,'o',520,1.2),a:1-sm(seg(h,160,500)),id:2});flecks(c,h,30,GOLD,{x:PX-6,y:GY-40,wx:60,wy:20,v:760,a0:-2.9,a1:-.2,g:1100,life:560,seed:6,w:4});
   for(let i=0;i<13;i++){const T=h/1000,a=lerp(-2.7,-.4,rnd(i,11)),v=230+260*rnd(i,12);let x=PX-20+(rnd(i,13)-.5)*70+Math.cos(a)*v*T,y=GY-46+Math.sin(a)*v*T*1.25+900*T*T;const fl=GY-6+22*rnd(i,14),land=y>fl;if(land)y=fl;coin(c,i,x,y,.40+.32*rnd(i,15),rnd(i,16)*6+(land?0:T*9),land?.42:Math.cos(h*.022+i),sm(h/30)*(1-seg(h,560,860)))}
   AN('T+');dust(c,PX,GY+5,h,EAR,{seed:8,r:120,life:600,n:6,big:34})}}}),
'tc-long':base2('trieu-cot-ba-bong',{...B,title:'Cốt Long Cưỡi Sóng',
 frames:[[0,'b0'],[90,'b1'],[190,'b2'],[300,'b3'],[400,'b4'],[520,'b3'],[700,'b2'],[900,'b13'],[1050,'b14'],[1350,'b16'],[1700,'b17'],[2000,'b0']],
 pos:t=>({x:key(t,90,0,300,-14,'o',430,16,'I',800,8,980,0,1060,14,'I',1500,0),y:-6*Math.sin(Math.PI*seg(t,250,430))}),
 vic:t=>({dx:key(t,1046,0,1170,58,'o',1500,62,1980,0,'s'),dy:-34*Math.sin(Math.PI*seg(t,1052,1340)),rot:key(t,1046,0,1130,.36,'o',1420,.08,1650,0),sx:key(t,1040,1,1062,.80,1170,1.06,1320,1),sy:key(t,1040,1,1062,1.1,1170,.96,1320,1)}),
 head:t=>t<1050?key(t,380,6,1050,yE,'I')*.55+.45*key(t,380,6,1050,yE,'l'):yE+150*outC(seg(t,1050,1480)),
 under({c,t}){AN('T');shade(c,PX-60,GY-80,.42*sm(seg(t,620,960))*(1-seg(t,1150,1480)));if(t>980)light(c,PX,GY,170,'90,200,255',.45*seg(t,980,1050)*(1-seg(t,1150,1600)),.3);
  AN('C');const g=sm(seg(t,230,420))*(1-sm(seg(t,900,1150)));if(g>0){light(c,HX+60,GY+2,110,'90,200,255',.6*g,.32);stamp(c,'poolc',H.poolP(TN.water,4,80),HX+66,GY+8,{k:.45+.55*g,a:.85*g})}},
 over({c,t}){AN('C');if(t>330&&t<640){const h=t-330;H.crown(c,HX+66,GY+8,h,SEA,{h:74,r:44,life:310,seed:3})}
  AN('X');if(t>380&&t<1470){const L0=wyrm.len*YK,hd=this.head(t),er=seg(t,1090,1440),am=key(t,380,9,800,11,1050,0);wyrm.draw(c,u=>{const s=hd-L0*(1-u),a=yT.at(s),w=am*Math.pow(1-u,1.2)*Math.sin(t*.022-u*6);return [a[0]+a[2]*w,a[1]+a[3]*w]},u=>YK*clamp(.35+(hd-L0*(1-u))/150)*(1+.03*Math.sin(t*.03-u*9)),(u,v,q)=>{const s=hd-L0*(1-u);q.a*=clamp((s-2)/16);if(q.y>GYc(c)+0)q.a*=clamp(1-(q.y-GYc(c))/14);if(u<.72){const f=.9+.28*n3(u*7-t*.012,v*3.5,4);q.r=Math.min(255,q.r*f);q.g=Math.min(255,q.g*f);q.b=Math.min(255,q.b*f)}fray(er,u,q,1)})}
  AN('T');const h=t-1050;if(h>=0){light(c,PX-6,GY-92,180,'140,220,255',.7*(1-seg(h,10,260)));if(h<360)stamp(c,'drop',pic(DR,null,.5,[10,190],.9),PX-14,GY-98,{k:key(h,0,.4,90,1.05,'o',360,1.35),a:1-sm(seg(h,120,360)),id:1});
   H.crown(c,PX+6,GY+6,h,SEA,{h:96,r:62,life:420,seed:5});flecks(c,h,42,SEA,{x:PX,y:GY-84,wx:40,wy:50,v:820,a0:-2.6,a1:.5,g:1200,life:580,seed:5,w:4.4});stamp(c,'poolc',H.poolP(TN.water,4,80),PX+4,GY+8,{k:.4+.75*outC(h/200),a:.8*(1-seg(h,420,800)),id:2})}}}),
'tg-bo':base2('trung-co-dong-tu',{...B,title:'Bầy Cổ Tụ Vương',
 frames:[[0,'b0'],[90,'b1'],[190,'b2'],[300,'b3'],[400,'b4'],[540,'b5'],[720,'b6'],[900,'b4'],[1050,'b3'],[1400,'b1'],[2000,'b0']],
 pos:t=>({x:key(t,90,0,300,-14,'o',430,16,'I',760,10,960,-4,1060,12,'I',1500,0),y:-8*Math.sin(Math.PI*seg(t,250,430))}),
 vic:t=>({dy:key(t,1046,0,1230,-104,'o',1270,-106,1470,0,'I'),dx:key(t,1046,0,1470,44,'l',1600,46,1980,0,'s'),rot:key(t,1046,0,1230,.62,'o',1470,.20,1640,0),sy:key(t,1040,1,1060,.84,1150,1.08,1300,1,1470,1,1486,.86,'I',1600,1),sx:key(t,1040,1,1060,1.08,1150,.95,1300,1)}),
 q(t){const form=key(t,520,.55,700,1.04,'b',760,1),pull=key(t,700,0,820,1,'o',900,1),go=seg(t,860,1050),up=key(t,1046,0,1180,1,'o');return {form,o:{x:HX+150-24*pull*(1-go)+(PX-HX-262+24)*go*go+18*up,y:GY-104-10*Math.sin(t*.012)*(1-go)-14*pull*(1-go)+50*go*go-44*up,k:BK_*form*(1+.08*go*(1-up)),at:.45,rot:-.06+.12*pull*(1-go)+.34*go*(1-up)-.42*up,flex:u=>(u-.45)*(.35*pull*(1-go)+.45*go*(1-up)-.75*up)+.02*Math.sin(t*.05+u*5)}}},
 bug(c,i,x,y,k,r,a){const [n,T]=[['bugA',B1],['bugB',B2],['bugC',B3]][i%3];stamp(c,n,pic(T,null,.62,[T.w/2,T.h/2],1),x,y,{k,rot:r,ky:.7+.3*Math.sin(BKT()*.09+i*2),a,id:i})},
 under({c,t}){AN('T');shade(c,PX-60,GY-80,.42*sm(seg(t,620,960))*(1-seg(t,1200,1500)));if(t>980)light(c,PX,GY,150,'255,200,90',.4*seg(t,980,1050)*(1-seg(t,1150,1600)),.3)},
 over({c,t}){TT=t;AN('C');
  for(let i=0;i<26;i++){const t0=210+i*13,u=seg(t,t0,t0+330);if(u<=0||t>760)continue;const e=u*u*(3-2*u),a=i*2.4+t*.009,r=(1-e)*58+(u>=1?26*rnd(i,4):0)+8,x=lerp(HX-34,HX+150,e)+Math.cos(a)*r*1.3,y=lerp(GY-128,GY-104,e)-70*e*(1-e)*2+Math.sin(a)*r;this.bug(c,i,x,y,.75+.5*rnd(i,7),Math.sin(a)*.5,sm(u*6)*(1-sm(seg(t,560,760))))}
  AN('X');if(t>520&&t<1430){const q=this.q(t),P=pose(gS,q.o),er=seg(t,1160,1410),rev=seg(t,520,720),go=seg(t,860,1050);
   if(go>0&&t<1200){const p=P.at(.12);stamp(c,'swarm',pic(SW,null,.24,[600,330],.85),p[0]+18,p[1],{k:.5+.62*go,rot:q.o.rot*.6,a:.95*go*(1-seg(t,1060,1200)),id:1})}
   beet.draw(c,u=>P.at(u),q.o.k,(u,v,z)=>{if(rev<1){const n=n3(z.x*.09,z.y*.09,5);z.a*=clamp((rev*1.5-.25-u*.35+(.5-n)*.7)*7);const g=clamp(1-rev)*.6;z.r+=(255-z.r)*g;z.g+=(225-z.g)*g;z.b+=(120-z.b)*g}fray(er,u,z,1)});
   const hp=P.at(.44),fl=Math.sin(t*.105),ang=q.o.rot+(q.o.flex(.4)||0);if(rev>.5)for(const [dt,al] of[[0,1],[1.6,.45]]){const f=Math.sin(t*.105+dt);stamp(c,'wing',pic(WI,null,BK_,[478,142],1),hp[0]+2,hp[1]-31*q.o.k/BK_,{k:q.o.k/BK_,rot:ang+.10+.22*f,ky:.88+.18*f,a:al*sm(seg(rev,.5,1))*(1-sm(er*1.6)),id:dt?2:1})}}
  AN('T');const h=t-1050;if(h>=0){light(c,PX-14,GY-86,170,'255,214,120',.7*(1-seg(h,10,240)));if(h<300)stamp(c,'gstar',pic(BC,null,.5,[175,175],.9),PX-14,GY-92,{k:key(h,0,.5,70,.95,'o',300,1.1),rot:.3*h/300,a:1-sm(seg(h,60,300)),op:'lighter'});flecks(c,h,34,GOLD,{x:PX-10,y:GY-90,wx:30,wy:40,v:820,a0:-2.4,a1:-.3,g:900,life:540,seed:3,w:4});
   for(let i=0;i<14;i++){const T=h/1000,a=lerp(-3.0,.2,rnd(i,21)),v=140+240*rnd(i,22),o=(1-Math.exp(-T*4))/4*1.6;if(h>110)this.bug(c,i+30,PX-60+Math.cos(a)*v*o*1.6,GY-120+Math.sin(a)*v*o*1.3+Math.sin(h*.02+i)*7,.6+.4*rnd(i,23),a*.3,sm(seg(h,110,190))*(1-seg(h,420,760)))}
   const h2=t-1470;if(h2>=0){AN('T+');dust(c,PX+44,GY+5,h2,EAR,{seed:8,r:100,life:480,n:5,big:30})}}}}),
'vt-nui':base2('van-tuong-son-nhan',{...B,title:'Linh Sơn Giáng Thế',
 frames:[[0,'b0'],[90,'b1'],[200,'u6'],[320,'u8'],[460,'u7'],[700,'u5'],[880,'u4'],[1000,'u13'],[1050,'u12'],[1350,'u16'],[1700,'b16'],[2000,'b0']],
 pos:t=>({x:key(t,90,0,330,-12,'o',800,-8,1040,20,'I',1400,14,1800,0,'s'),y:key(t,200,0,460,-8,'o',900,-10,1040,0,'I')}),
 vic:t=>({sy:key(t,1040,1,1056,.48,'I',1230,.52,1360,1.07,'o',1480,1),sx:key(t,1040,1,1056,1.18,'I',1230,1.14,1360,.95,'o',1480,1),rot:t>780&&t<1040?.012*Math.sin(t*.12):0}),
 y(t){const u=seg(t,800,1050);return GY-26-(t<800?410:410*(1-u*u*u))+key(t,1050,0,1090,8,'o')},
 under({c,t}){AN('T');const g=sm(seg(t,480,1040))*(1-seg(t,1150,1450));shade(c,PX,GY+2,.62*g,.30+.28*g);const h=t-1050;if(h>=0){cracks(c,PX,GY+6,h,GOLD,{k:.7,seed:6,n:9,hold:420,end:1000});light(c,PX,GY,190,'255,200,100',.6*(1-seg(h,60,500)),.3)}
  AN('C');if(t>250&&t<900){const g2=sm(seg(t,260,480))*(1-seg(t,760,900));light(c,HX,GY,110,'255,206,110',.6*g2,.32)}},
 back({c,t}){const h=t-1050;AN('T');if(h>=0&&h<560)stamp(c,'ringv',pic(RI,null,.40,[450,150],.8),PX,GY+2,{k:key(h,0,.35,110,.92,'o',560,1.18),ky:.8,a:1-sm(seg(h,170,540)),id:1})},
 over({c,t}){AN('C');if(t>260&&t<880)for(let i=0;i<10;i++){const u=((t-260)*.0022+i/10)%1,a=i*1.3+t*.004,g=sm(seg(t,260,420))*(1-seg(t,780,880));stamp(c,'peb'+i%5,H.chunkP(ROCK,2,i%5),HX+Math.cos(a)*(60-14*u),GY+8-150*u,{k:.16+.12*rnd(i,3),rot:a,a:g*Math.sin(3.14*u),id:i})}
  AN('T');const h=t-1050;if(t>800&&t<1420){const y=this.y(t),k=key(t,800,.86,900,1),er=seg(t,1170,1400),a=sm(seg(t,800,850)),r=key(t,800,-.10,1050,0)+(h>0?.02*Math.sin(h*.09)*Math.exp(-h/90):0);
   if(h<60)stamp(c,'fallv',pic(FA,null,MK*1.1,[260,240],.8),PX,y-128*k,{k:1,ky:1+1.2*seg(t,860,1050),a:.9*a*(1-seg(h,0,60)),op:'lighter'});
   if(er<=0)stamp(c,'mount',pic(MO,null,MK,[270,700],.9),PX,y,{k,rot:r,a});else mL.draw(c,u=>[PX,y-245+245*u],MK,(u,v,q)=>fray(er,1-u,q,-1))}
  if(h>=0){light(c,PX,GY-26,190,'255,216,130',.75*(1-seg(h,10,260)));flecks(c,h,30,GOLD,{x:PX,y:GY-16,wx:70,wy:10,v:820,a0:-2.9,a1:-.25,g:1200,life:560,seed:4,w:4});chunks(c,'rk',PX,GY-14,h,ROCK,{n:11,v:560,big:.42,life:760,seed:3,wx:110,g:1900});if(h>120)chunks(c,'rk2',PX,GY-140,h-120,ROCK,{n:9,v:240,big:.40,life:640,seed:7,wx:100,g:1700});AN('T+');dust(c,PX,GY+6,h,EAR,{seed:5,r:170,life:700,n:7,big:44})}}})};
let TT=0;const BKT=()=>TT,GYc=c=>{const m=c.getTransform();return m.d*(GY+12)+m.f};
