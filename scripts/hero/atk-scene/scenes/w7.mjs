// the two drawings he chose, set in motion: five claws through armour, and the pair of fish that close into a taiji
import * as H from '../h.mjs';import {art,limb,track,pic} from '../art.mjs';
const {clamp,lerp,sm,seg,outC,inC,key,rnd,n3,GY,HX,PX,AN,PAL,stamp,light,rush,flecks,dust,cracks,F,base2,stage,hitFx,TAU}=H;
const [WH,BU,RW,RB,CO,CL,BR,BC]=await Promise.all(['nd-white','nd-blue','nd-ringw','nd-ringb','nd-core','bh-claw','bh-burst','bh-core'].map(art)),SH=await Promise.all([...'abcdef'].map(k=>art('bh-sh-'+k)));
// ---- Nguyet Diep ----
// a basic attack: everything stays round the target, the room is not darkened, one blow, gone quickly
const K=.415,Q=K/.669,CX=880,CY=430,qs=P=>P.map(p=>[CX+(p[0]-CX)*Q,CY+(p[1]-424)*Q]),S2=p=>[CX+(p[0]-588)*K,CY+(p[1]-468)*K];
const wS=[[290,740],[310,650],[318,560],[300,460],[275,370],[290,270],[350,200],[440,165],[530,185],[600,235],[668,312]],bS=[[960,250],[915,330],[885,400],[900,470],[915,540],[890,620],[820,675],[740,665],[680,620],[640,560],[612,500]];
const wF=limb(WH,wS,[80,80,78,60,54,64,92,92,125,118,50],[80,78,70,62,66,110,150,155,150,100,62],{n:70}),bF=limb(BU,bS,[125,110,60,62,60,62,74,76,66,62,52],[110,120,88,70,72,105,120,125,120,90,62],{n:70});
const HAND=[HX+52,GY-92];
const wT=track([HAND,[600,355],...qs([[640,230],[830,165],[1010,215],[1092,350],[1068,500],[1000,600],[880,650],[750,655]]),...wS.map(S2),...qs([[985,400],[1040,480],[1010,590],[880,640],[740,600],[660,480],[690,320]])]),bT=track([HAND,[600,355],...qs([[690,220],[860,160],[1010,180],[1110,240]]),...bS.map(S2).slice(1),...qs([[880,360],[850,270],[900,190],[1030,170],[1130,270],[1150,430],[1060,560]])]);
// where along each track the head stands when the picture is complete
const near=(T,p)=>{let b=[1e9,0];for(let i=0;i<=2000;i++){const s=T.len*i/2000,q=T.at(s),d=Math.hypot(q[0]-p[0],q[1]-p[1]);if(d<b[0]&&s>T.len*.3)b=[d,s]}return b[1]},wE=near(wT,S2([668,312])),bE=near(bT,S2([612,500]));
const swim=(c,F_,T,head,g,ph,amp,half,al,er)=>{const L0=F_.len*K*g,p=u=>{const s=head-L0*(1-u),a=T.at(s),w=amp*Math.pow(1-u,1.3)*Math.sin(ph-u*5.2)*g;return [a[0]+a[2]*w,a[1]+a[3]*w]};
 F_.draw(c,p,K*g,(u,v,q)=>{const s=head-L0*(1-u);q.a*=al*clamp(s/18);if(half)q.a*=half>0?clamp((q.y-HY)/22+.5):clamp((HY-q.y)/22+.75);if(er>0){const n=n3(q.x*.05,q.y*.05,3)*.5+n3(q.x*.16,q.y*.16,7)*.5;q.a*=clamp((n+.62*u-er*1.5+.35)*7);const h=clamp(er*1.3);q.r+=(255-q.r)*h*.4;q.g+=(255-q.g)*h*.4;q.b+=(255-q.b)*h*.3}})};
let HY=0;const setHY=c=>{const m=c.getTransform();HY=m.d*CY+m.f};
// soft shade on the floor behind the target, in place of a dark room
const shade=(c,x,y,a,r=1)=>{if(a>0)stamp(c,'shade',()=>H.plate(480,330,240,165,.25,g=>{g.scale(1,.68);const q=g.createRadialGradient(0,0,10,0,0,238);q.addColorStop(0,'rgba(6,6,14,.95)');q.addColorStop(.5,'rgba(6,6,14,.62)');q.addColorStop(1,'rgba(6,6,14,0)');g.fillStyle=q;g.fillRect(-240,-243,480,486)}),x,y,{k:r,a})};
const WARP=[[0,0],[1050,760],[1400,1010],[2150,1500]];
const box=(a,b,c,d)=>[a,b,c,d];
const FISHW=PAL('#1a2440 #6c86b8 #cfdcf4 #ffffff #ffffff'),FISHB=PAL('#020a30 #0a38a8 #1c80f4 #8cd0ff #ffffff');
// ---- Bach Ho ----
const G=.50,AX=735,AY=325,FX=PX,FY=GY-98; // picture centre on the foe's chest
const cS=[[[262,112],[420,116],[560,148],[650,203],[728,285]],[[-4,222],[220,226],[450,250],[600,277],[716,312]],[[-4,316],[220,317],[470,319],[600,322],[716,325]],[[-4,404],[220,396],[470,377],[610,357],[716,337]],[[268,520],[420,515],[560,480],[650,430],[726,372]]];
const claw=cS.map((p,i)=>limb(CL,p,i===0?[26,30,40,40,14]:i===4?[24,26,30,32,14]:[40,42,42,34,10],i===0?[22,24,28,30,14]:i===4?[24,30,40,40,14]:[40,42,42,34,10],{n:46}));
const LG=PAL('#3a1000 #c05a08 #ffa820 #ffe880 #ffffff'),EAR=PAL('#16100a #40301c #7c6040 #b89868 #ecd8b0');
const A_={cut:{y1:183}};
export default {
'nd-ca':base2('nguyet-diep',{title:'Âm Dương Song Ngư',echo:1040,beats:[[1050,.5]],warp:WARP,calm:300,
 frames:[[0,'b0'],[90,'b1'],[210,'b2'],[330,'b3'],[430,'b4'],[620,'b3'],[760,'b2'],[900,'b1'],[985,'b3'],[1050,'b4'],[1420,'b3'],[1650,'b16'],[2000,'b0']],
 pos:t=>({x:key(t,90,0,250,-16,'o',400,20,'I',620,14,900,-12,1050,34,'I',1420,28,1800,0,'s'),y:-10*Math.sin(Math.PI*seg(t,560,980))}),
 vic:t=>({dy:key(t,520,0,960,-54,'o',1050,-60,1130,-74,'o',1430,0,'I'),rot:key(t,520,0,960,-.12,1050,-.14,1110,.30,'o',1430,.12,1700,0),dx:key(t,1050,0,1160,40,'o',1500,46,1980,0,'s'),sx:key(t,1036,1,1062,.80,1170,1.08,1320,1),sy:key(t,1036,1,1062,1.12,1170,.95,1320,1)}),
 wh:t=>t<1050?key(t,300,0,1050,wE,'I')*.62+.38*key(t,300,0,1050,wE,'l'):wE+190*outC(seg(t,1050,1560)),bh_:t=>t<1050?key(t,430,0,1050,bE,'I')*.62+.38*key(t,430,0,1050,bE,'l'):bE+190*outC(seg(t,1050,1560)),
 gw:t=>key(t,300,.22,760,.92,'o',1050,1,1400,1.05),gb:t=>key(t,430,.22,820,.92,'o',1050,1,1400,1.05),
 fish(c,t,half){if(t<300||t>1500)return;setHY(c);const er=seg(t,1100,1440),am=key(t,300,8,560,17,940,15,1050,0,1300,10);swim(c,wF,wT,this.wh(t),this.gw(t),t*.021,am,half,sm(seg(t,300,360)),er);if(t>430)swim(c,bF,bT,this.bh_(t),this.gb(t),t*.021+2,am,half,sm(seg(t,430,490)),er)},
 under({c,t}){AN('T');shade(c,CX,CY,.45*sm(seg(t,480,900))*(1-seg(t,1150,1480)));if(t>560){light(c,PX,GY,150,'150,200,255',.35*seg(t,560,1040)*(1-seg(t,1200,1700)),.3)}},
 ring(c,t){const a=sm(seg(t,800,1000))*(1-sm(seg(t,1190,1480)));if(a<=0)return;const r=t<1050?key(t,800,-1.9,1050,0,'o'):.95*outC(seg(t,1050,1500)),k=key(t,800,1.28,1050,1,'I',1480,1.22,'o');stamp(c,'ringW',pic(RW,box(120,0,620,560),K,[588,468],.7),CX,CY,{rot:r,k,a});stamp(c,'ringB',pic(RB,box(440,80,1100,890),K,[588,468],.7),CX,CY,{rot:r,k,a})},
 back({c,t}){AN('X');this.ring(c,t);this.fish(c,t,-1)},
 over({c,t}){AN('C');const x=HAND[0]+(this.pos(t).x||0),y=HAND[1];if(t>100&&t<560){const g=sm(seg(t,110,300)),f=1-sm(seg(t,400,560)),k=.24*g*(1+.25*seg(t,300,520));light(c,x,y,90,'140,200,255',.8*g*f);for(const [n,T,b] of[['ringW',RW,box(120,0,620,560)],['ringB',RB,box(440,80,1100,890)]])stamp(c,n,pic(T,b,K,[588,468],.7),x,y,{rot:-3+t*.013,k,a:g*f,id:9});stamp(c,'core',pic(CO,null,.5,[165,155],1),x,y,{k:.42*g*f+.02,rot:-t*.006,a:g*f,op:'lighter',id:9})}
  if(t>900&&t<1050)light(c,x+10,y,70,'150,210,255',.7*seg(t,960,1040));
  AN('X');this.fish(c,t,1);AN('T');
  const h=t-1050,p=sm(seg(t,900,1050));if(t>900&&h<0){light(c,CX,CY,90*p+20,'190,220,255',.75*p);stamp(c,'core',pic(CO,null,.5,[165,155],1),CX,CY,{k:.5*p+.05,rot:.4-p*.4,a:p,op:'lighter'})}
  if(h>=0){light(c,CX,CY,190,'130,185,255',.7*(1-seg(h,20,300)));light(c,CX,CY,60,'235,245,255',.7*(1-seg(h,0,140)));if(h<420){const k=key(h,0,.6,70,1.0,'o',420,1.25);stamp(c,'core',pic(CO,null,.5,[165,155],1),CX,CY,{k,rot:.5*outC(h/400),a:1-sm(seg(h,60,420)),op:'lighter'});stamp(c,'core',pic(CO,null,.5,[165,155],1),CX,CY,{k:k*.8,rot:1.9+.9*outC(h/400),a:.8*(1-sm(seg(h,30,300))),op:'lighter',id:3})}
   flecks(c,h,30,FISHB,{x:CX,y:CY,wx:50,wy:40,v:720,g:420,life:560,seed:5,w:4.2});flecks(c,h,20,FISHW,{x:CX,y:CY,wx:40,wy:40,v:560,g:260,life:560,seed:9,w:3.8})}}}),
'bh-ca':base2('bach-ho-sat-than',{ret:1430,title:'Ngũ Trảo Xuyên Giáp',beats:[[1050,.5]],warp:WARP,calm:300,
 frames:[[0,'b0'],[80,'b2'],[180,'b3'],[280,'b5'],[470,'b6'],[800,'b8',A_],[960,'b9',A_],[1250,'b8',A_],[1340,'b15'],[1450,'b1'],[1800,'b16'],[2020,'b0']],
 pos:t=>({x:key(t,80,0,460,-46,'o',800,-54,960,PX-HX-240,'I',1050,PX-HX-196,'I',1330,PX-HX-206,1880,0,'s'),y:-(t>1330?52*Math.sin(Math.PI*seg(t,1380,1840)):0),rot:key(t,800,0,880,.05,1050,.08,1330,0),sy:key(t,180,1,460,.93,'o',660,.92,760,1.03,900,1),sx:key(t,180,1,460,1.03,660,1.04,760,.98,900,1)}),
 vic:t=>({dx:key(t,1046,0,1180,56,'o',1500,60,1980,0,'s'),dy:-24*Math.sin(Math.PI*seg(t,1052,1330)),rot:key(t,1046,0,1120,.34,'o',1400,.08,1650,0),sx:key(t,1044,1,1066,.78,1180,1.08,1320,1),sy:key(t,1044,1,1066,1.1,1180,.95,1320,1)}),
 paw(t){const p=this.pos(t);return t<800?[HX+p.x+44,GY-42]:[HX+p.x+84,GY-104]},
 claws(c,t){if(t<470||t>1420)return;const g=key(t,470,.06,680,.42,'o',880,.40,1050,1,'I'),[x0,y0]=this.paw(t),er=seg(t,1080,1400),rt=seg(t,1090,1330),fan=key(t,470,.55,640,1.5,'o',880,1.45,1050,.95,'I');
  for(let i=0;i<5;i++){const b=i-2,dst=cS[i].map(p=>[FX+(p[0]-AX)*G,FY+(p[1]-AY)*G]),tip=dst[4],tipE=[tip[0]+key(t,1050,0,1200,70,'o'),tip[1]+b*key(t,1050,0,1200,-7)],kn=[x0+(2-Math.abs(b))*5,y0+b*8],sag=b*30*fan+(b?0:-3);
   // knuckle -> bowed blade -> tip; while they grow the tip leads and the hooks stay open
   const far=[lerp(kn[0]+124,tipE[0],seg(g,.42,.985)),lerp(kn[1]-18+b*36,tipE[1],seg(g,.42,.985))],E=[lerp(kn[0]+20,far[0],clamp(g/.42)),lerp(kn[1],far[1],clamp(g/.42))],D=Math.hypot(E[0]-kn[0],E[1]-kn[1]);
   const P=[kn,[lerp(kn[0],E[0],.30),lerp(kn[1],E[1],.30)+sag*.72*D/200],[lerp(kn[0],E[0],.62),lerp(kn[1],E[1],.62)+sag*.95*D/200],[lerp(kn[0],E[0],.86),lerp(kn[1],E[1],.86)+sag*.52*D/200],E],T=track(P),sh=t>690&&t<830?0:1;
   const j=t>620&&t<900?1.6*Math.sin(t*.09+i*2):0;
   claw[i].draw(c,u=>{const a=T.at(T.len*u);return [a[0],a[1]+j*u]},u=>G*Math.min(1.05,.55+D/300)*lerp(.34,1,sm(u*1.9))*Math.pow(clamp((1.02-u)/.30),.75),(u,v,q)=>{const n=n3(u*7-t*.011+i*3,v*4+i,2)*.6+n3(u*19-t*.02,v*9,5)*.4;q.a*=clamp((u-rt*1.25)*9+.1+(n-.5)*1.2*(rt>0?1:.35)+(rt>0?0:.55));q.a*=sm(seg(t,470,540)-0)*(er>0?clamp((n+.9-er*1.7)*6):1);const f=.88+.30*n3(u*5-t*.018,i*4,1),w=clamp((q.b-90)/165);q.g*=lerp(.88,.95,w);q.b*=lerp(.50,.74,w);q.r=Math.min(255,q.r*f);q.g=Math.min(255,q.g*f);q.b=Math.min(255,q.b*f)},{n:44,map:u=>.10+.90*u})}},
 under({c,t}){AN('T');shade(c,FX-60,FY,.45*sm(seg(t,470,800))*(1-seg(t,1150,1480)));if(t>990)light(c,PX,GY,170,'255,190,80',.4*seg(t,990,1050)*(1-seg(t,1200,1650)),.3);const h=t-1050;AN('T');if(h>=0)cracks(c,PX+40,GY+6,h,LG,{k:.55,seed:4,n:8,hold:420,end:1000})},
 back({c,t}){const h=t-1050;AN('T');if(t>830&&h<0)light(c,FX-10,FY,80,'255,200,90',.5*seg(t,900,1040));
  if(h>=0&&h<560){const k=key(h,0,.42,70,.94,'o',560,1.10);stamp(c,'burst',pic(BR,null,G,[AX-550,AY],.72),FX+26,FY,{k,a:1-sm(seg(h,150,520)),op:'lighter'})}
  if(h>=0){light(c,FX+40,FY,190,'255,196,96',.6*(1-seg(h,20,330)))}},
 over({c,t}){AN('C');const [x,y]=this.paw(t);if(t>200&&t<800){const g=sm(seg(t,220,520))*(1-seg(t,700,790));light(c,x,y,70,'255,196,80',.75*g);for(let i=0;i<9;i++){const u=((t-200)*.0032+i/9)%1,a=-2.6+i*.62,r=(1-u)*80+6;if(t-200>u*300)H.tongue(c,z=>[x+Math.cos(a+.5*z)*(r+30*z*(1-u)),y+Math.sin(a+.5*z)*(r+30*z*(1-u))*.8],z=>5.5*(1-z)+.4,LG,{seed:i,n:8,a:g*Math.sin(3.14*u),op:'lighter'})}}
  AN('X');if(t>800&&t<990)rush(c,HX-60,GY-100,PX-40,GY-100,9,60,LG,.8*Math.sin(Math.PI*seg(t,800,990)),{seed:3,w:3.4});
  AN('C');if(t>800&&t<1250){AN('C+');dust(c,HX+20,GY+4,t-800,EAR,{seed:3,r:110,life:460,n:5,big:40})}AN('X');this.claws(c,t);AN('T');
  for(const [t0,k0,L0] of[[1050,.9,260]]){const h=t-t0;if(h<0||h>L0)continue;light(c,FX-10,FY,90*k0+30,'255,226,160',.6*(1-h/L0));stamp(c,'bcore',pic(BC,null,G,[175,175],.8),FX-6,FY,{k:k0*key(h,0,.6,60,1,'o',L0,1.12),rot:.12*h/L0+(k0>1?.3:0),a:1-sm(seg(h,40,L0)),op:'lighter',id:t0})}
  const h=t-1050;
  if(h>=0){flecks(c,h,34,LG,{x:FX+30,y:FY,wx:30,wy:60,v:900,a0:-1.1,a1:1.0,g:900,life:560,seed:7,w:4.4});
   // the armour itself: six drawn plates, each with its own throw, tumble and landing
   const at=[[915,140],[925,260],[965,380],[905,478],[985,540],[907,577]];for(let i=0;i<6;i++){const [ax,ay]=at[i],T=h/1000,dx=(ax-AX)*G,dy=(ay-AY)*G,o=outC(h/170),v=[210,280,300,230,250,160][i],vy=[-330,-250,-180,-130,-90,-70][i],fl=GY+[-6,10,22,4,26,14][i];let X=FX+20+dx*(.25+.75*o)+v*T,Y=FY+dy*(.25+.75*o)+vy*T+1500*T*T;const land=Y>fl;if(land)Y=fl;const rr=(rnd(i,4)-.5)*13*T+(land?0:0);
    stamp(c,'sh'+i,pic(SH[i],null,G*1.05,[SH[i].w/2,SH[i].h/2],.85),X,Y,{rot:rr,k:1-.12*T,kx:1,ky:land?.55:Math.max(.35,Math.abs(Math.cos(T*(5+i)))),a:sm(h/25)*(1-seg(h,720,1000)),id:i})}
   AN('T+');dust(c,PX+60,GY+5,h,EAR,{seed:5,r:130,big:36,life:620,n:6});AN('T')}}})};
