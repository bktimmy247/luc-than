// incense monk, leaf boatman, sea eye child, fishbone swordswoman (owner 24/12/2026): the hero strikes with his own body, or from where he stands
import {H,art,B,shade,raw,runs,hop,boom,fx,hits,add,flip} from '../body.mjs';
const {clamp,lerp,sm,seg,outC,inC,key,rnd,GY,HX,PX,AN,PAL,stamp,light,flecks,base2,star,dust}=H;

const [KHOI,CROWN,RING,SEA,BUI]=await Promise.all(['fx-khoi','fx-crown','fx-ring','fx-seacut','fx-bui'].map(art));
const GOLD=PAL('#2c1200 #8c4c08 #ffb428 #ffec9c #ffffff'),RED=PAL('#240002 #8c0c14 #f03828 #ffa888 #fff4e8'),SEAP=PAL('#04142c #0c4888 #28a4f0 #a8ecff #ffffff'),SMK=PAL('#2c2420 #6c6058 #b8aca0 #ece4d8 #ffffff'),W=[4,5,6,7,8,9,10,11,12,13,14,15];
const splash=(c,x,h,o={})=>fx(c,'cr',CROWN,x,GY+14,h,{k:.5,ay:.95,life:460,hold:.25,from:.35,sink:.5,...o});
const smoke=(c,x,y,h,o={})=>{if(KHOI||BUI)fx(c,'kh',KHOI||BUI,x,y,h,{k:.6,life:460,hold:.25,from:.4,...o});else if(h>=0&&h<460)for(let i=0;i<7;i++){const a=i*.9,u=outC(h/300);light(c,x+Math.cos(a)*60*u,y+Math.sin(a)*44*u-20*u,34,'236,228,214',.5*(1-h/460))}};
const glow=(c,t,rgb)=>{if(t>1000)light(c,PX,GY,150,rgb,.42*seg(t,1000,1050)*(1-seg(t,1250,1600)),.3)};
const heat=(t,a=880)=>.36*sm(seg(t,a-300,a))*(1-seg(t,1300,1520));
const wake=(c,t,T0,T1,x,o={})=>{for(let i=0;i<(o.n||6);i++){const T=lerp(T0,T1,i/(o.n||6));splash(c,HX+x(T)-(o.b||70),t-T,{k:.24+.03*(i%3),ky:.5,life:300,id:i+(o.id||20),a:.9})}};
const whirl=(c,t,x,y,k,a,f)=>{if(a<=0||!RING)return;c.save();c.beginPath();c.rect(x-320,f?y:y-300,640,300);c.clip();c.translate(x,y);c.scale(1,.42/.62);const im=RING;c.rotate(0);raw(c,im,[im.w/2,im.h/2],0,0,k,0,a);c.restore()};
export default {
'huong-hoa-vo-dau-tang':base2('huong-hoa-vo-dau-tang',{...B,title:'Hóa Khói Vỗ Lưng',
 frames:[[0,'b0'],[160,'b4'],[330,'u9'],[620,'u10'],[820,'r7'],[940,'b6'],[1050,'r7'],[1300,'b2'],[1500,'u9'],[1760,'b4'],[2000,'b0']],
 pos:t=>{const out=t>=600&&t<800,back=t>=1640;if(t<600)return {x:0,y:key(t,330,0,600,-14,'s'),rot:0,sx:key(t,470,1,600,.45,'I'),sy:key(t,470,1,600,1.12)};if(out)return {x:0,y:-3000,rot:0,sx:1,sy:1};if(!back)return {x:key(t,800,646,950,664,'o',1050,582,'I',1300,596,'s'),y:0,rot:key(t,800,0,950,.10,'o',1050,-.16,'I',1300,0),sx:-key(t,800,.45,900,1,'o',1540,1,1640,.45,'I'),sy:key(t,800,1.12,900,1,1540,1,1640,1.12)};return {x:0,y:0,rot:0,sx:key(t,1640,.45,1760,1,'o'),sy:key(t,1640,1.1,1760,1)}},
 vic:t=>({dx:key(t,1046,0,1200,-78,'o',1500,-60,1850,0,'s'),dy:0,rot:key(t,1046,0,1120,-.34,'o',1420,0),sx:key(t,1040,1,1062,.80,'I',1200,1),sy:key(t,1040,1,1062,1.05,1200,1)}),
 under({c,t}){AN('T');shade(c,PX+40,GY-90,heat(t));glow(c,t,'255,214,120')},
 over({c,t}){AN('T');smoke(c,HX,GY-90,t-500,{k:.5,ky:1.7,life:400,id:1});for(let i=0;i<5;i++){const T=620+i*36,u=(i+.5)/5;smoke(c,HX+lerp(30,600,u),GY-110-60*Math.sin(Math.PI*u),t-T,{k:.27,ky:1.5,life:280,a:.75,kx:i%2?-1:1,id:3+i})}smoke(c,HX+650,GY-90,t-770,{k:.48,ky:1.7,life:340,id:9});smoke(c,HX+600,GY-90,t-1570,{k:.45,ky:1.6,life:360,id:10});smoke(c,HX,GY-90,t-1620,{k:.45,ky:1.6,life:360,id:11});
  const g=seg(t,900,1040)*(1-seg(t,1050,1080));if(g>0)light(c,PX+118,GY-86,56,'255,220,130',.9*g);boom(c,PX+26,GY-92,t-1050,GOLD,{k:1.0,rgb:'255,226,150',a0:2.7,a1:4.0,v:950})}}),
'bich-diep-thuyen-phu':base2('bich-diep-thuyen-phu',{...B,ret:1420,title:'Chèo Hất Tung',
 frames:[[0,'r0'],[90,'r2'],...runs(180,560,W,66),[560,'b4'],[640,'b5'],[710,'b7'],[780,'b8'],[850,'b9'],[920,'b5'],[985,'b3'],[1050,'u4'],[1330,'u2'],...runs(1500,1960,W,70),[1985,'r0']],
 pos:t=>({x:key(t,120,0,560,300,'s',980,318,'o',1050,340,'I',1330,330,1500,326,1965,0,'s'),y:t<560?-6*Math.abs(Math.sin(t*.009)):key(t,900,0,1000,6,1050,-22,'I',1250,0,'s'),rot:key(t,120,0,200,-.10,540,.04,900,.0,1000,.12,'o',1050,-.20,'I',1300,0),sx:t>1500&&t<1980?-1:1,sy:key(t,900,1,1000,.90,'o',1050,1.06,'I',1250,1)}),
 vic:t=>({dx:key(t,1046,0,1300,40,'o',1560,30,1850,0,'s'),dy:t<1046?0:t<1430?-196*Math.sin(Math.PI*seg(t,1046,1430)):-22*Math.sin(Math.PI*seg(t,1430,1540)),rot:key(t,1046,0,1430,-6.283,'l',1431,0,1560,0),sx:key(t,1426,1,1448,1.16,'o',1560,1),sy:key(t,1040,1,1062,.8,1120,1.08,1200,1,1426,1,1448,.80,'o',1560,1)}),
 under({c,t}){AN('T');shade(c,PX,GY-90,heat(t));const u=seg(t,1080,1160)*(1-seg(t,1400,1430));if(u>0)stamp(c,'sh',H.shadowP,PX+20,GY+10,{k:.7,a:.6*u,id:1});glow(c,t,'120,200,255')},
 over({c,t}){AN('X');wake(c,t,190,540,T=>key(T,120,0,560,300,'s'),{n:4});AN('T');fx(c,'se',SEA,PX-24,GY-92,t-1030,{k:.76,kx:-1,r0:.9,r1:-.1,life:380,grow:90,id:1});splash(c,PX,t-1050,{k:.7,id:2});boom(c,PX-4,GY-60,t-1050,SEAP,{k:1.0,rgb:'200,240,255',a0:-2.1,a1:-.9,v:1050});splash(c,PX+36,t-1430,{k:.36,life:360,id:3})}}),
'hai-nhan-dong-tu':base2('hai-nhan-dong-tu',{...B,title:'Xoáy Nước Nhấn Chìm',
 frames:[[0,'b0'],[180,'b3'],[360,'u7'],[620,'u12'],[1000,'b6'],[1060,'b11'],[1500,'b14'],[1850,'b0']],
 pos:t=>({x:key(t,300,0,1000,4,1050,16,'I',1450,0),y:key(t,300,0,560,-16,'o',960,-20,1050,0,'I'),rot:t<980?.06*Math.sin(clamp((t-360)/620)*6.283)*seg(t,360,460):key(t,980,0,1050,.10,'I',1400,0),sx:1,sy:key(t,1000,1,1050,.95,1250,1)}),
 vic:t=>({dx:key(t,1050,0,1300,34,'o',1560,26,1850,0,'s')+(t>560&&t<1000?14*Math.sin((t-560)*.021):0),dy:t<1050?key(t,560,0,1000,34,'s',1050,40):t<1400?key(t,1050,40,1200,-150,'o',1400,0,'I'):-14*Math.sin(Math.PI*seg(t,1400,1500)),rot:t<1050?.16*Math.sin((t-560)*.021)*seg(t,560,640):key(t,1050,0,1400,6.283,'l',1401,0),sx:t<560||t>1050?1:flip(Math.cos(inC(seg(t,560,1040))*6.283*2.5),.5),sy:t<1050?key(t,560,1,1000,.62,'s',1050,.55):key(t,1050,.55,1110,1.12,'o',1220,1,1396,1,1420,.84,'o',1520,1)}),
 under({c,t}){AN('T');shade(c,PX,GY-70,heat(t,760));const a=sm(seg(t,430,560))*(1-sm(seg(t,1060,1250)));whirl(c,t,PX,GY+6,lerp(.5,1.0,outC(seg(t,430,800)))*(1+.04*Math.sin(t*.03)),a,0);glow(c,t,'120,200,255')},
 over({c,t}){AN('C');const g=sm(seg(t,340,560))*(1-seg(t,1050,1200));if(g>0)light(c,HX+2,GY-130,54+8*Math.sin(t*.03),'150,220,255',.7*g);AN('T');const a=sm(seg(t,430,560))*(1-sm(seg(t,1060,1250)));whirl(c,t,PX,GY+6,lerp(.5,1.0,outC(seg(t,430,800)))*(1+.04*Math.sin(t*.03)),a,1);
  if(t>480&&t<1050)for(let j=0;j<6;j++){const q=t*.012+j*1.047,x=PX+130*Math.cos(q),y=GY+6+40*Math.sin(q);light(c,x,y,9,'230,250,255',.8*a)}splash(c,PX,t-1048,{k:.82,life:480,id:2});boom(c,PX,GY-50,t-1050,SEAP,{k:1.0,rgb:'200,240,255',a0:-2.4,a1:-.7,v:1050});splash(c,PX+30,t-1400,{k:.34,life:340,id:3})}}),
'ngu-cot-kiem-co':base2('ngu-cot-kiem-co',{...B,ret:1420,title:'Bốn Nhịp Đâm Liên Hồi',
 frames:[[0,'r0'],[240,'b4'],[560,'b4'],[660,'b12',{cut:{x1:250}}],[740,'b4'],[790,'b12',{cut:{x1:250}}],[850,'b4'],[895,'b12',{cut:{x1:250}}],[945,'b4'],[1015,'b10'],[1300,'b14'],[1500,'r5'],[1960,'b0']],
 pos:t=>({x:key(t,200,0,420,-22,'o',640,286,'I',670,306,'o',745,262,'s',800,312,'I',855,270,'s',905,318,'I',985,232,'o',1050,352,'I',1330,316,'o',1500,300,1950,0,'s'),y:t<640?-10*Math.sin(seg(t,420,640)*3.14):0,rot:key(t,200,0,420,-.12,'o',640,.06,985,-.14,'o',1050,.10,'I',1300,0),sx:t<640?key(t,200,1,420,.92,560,1.12,640,.96):key(t,985,1,1020,.90,1050,1.16,'I',1200,1),sy:key(t,200,1,420,1.05,560,.93,700,1,985,1.04,1050,.92,'I',1200,1)}),
 vic:t=>add(hits([670,12,.10,.03],[800,14,.10,.03],[905,16,.12,.03])(t),{dx:key(t,1046,0,1180,62,'o',1480,52,1850,0,'s'),rot:key(t,1046,0,1130,.30,'o',1420,0),sy:key(t,1040,1,1062,.9,1200,1)}),
 under({c,t}){AN('T');shade(c,PX-10,GY-90,heat(t));glow(c,t,'120,200,255')},
 over({c,t}){AN('X');wake(c,t,430,630,T=>key(T,420,-22,640,286,'I'),{n:3,b:50});AN('T');[[666,-96],[798,-70],[902,-112]].forEach(([T,y],i)=>{const h=t-T;if(h>=0&&h<200){const u=outC((h+20)/50);H.cut(c,v=>[lerp(PX-110,lerp(PX-110,PX+66,u),v),GY+y+(i-1)*5*v],v=>7*Math.sin(Math.PI*clamp(v))+.3,SEAP,{seed:i+4,er:seg(h,60,200),tear:.3,n:34})}boom(c,PX-4,GY+y,h,SEAP,{k:.42,seed:i+3,rgb:'200,240,255'})});
  fx(c,'cr',CROWN,PX+16,GY-92,t-1050,{k:.52,rot:1.57,ay:.9,life:420,hold:.25,from:.35,id:2});boom(c,PX-2,GY-92,t-1050,SEAP,{k:1.0,rgb:'200,240,255',a0:-.6,a1:.4,v:1000})}})
};
