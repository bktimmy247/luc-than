// Dàn cảnh Tuyết Vô Ngân: Nhất Bộ Vô Ngân và Nhất Thiểm Khai Tuyết (ms hành động)
import {readFileSync as rf} from 'node:fs';
const PAL=JSON.parse(rf('@GOC@/t/palettes.json','utf8'));
const src='hiệu ứng băng cắt từ clip gốc của chủ dự án 26/12/2026; không có lớp chớp trắng nào',C=x=>'tuyet-vo-ngan-'+x;
const ICE=['#6fb6ea','#3f86cc','#a4dcf4'],DEEP=['#2a5ea8','#173a78'];
// khung thân: basic 0 đứng, 2 đặt tay chuôi, 3 rút chém phải, 4-6 giữ, 7-11 quét ngược, 12-14 hạ kiếm, 15 tra vỏ, 17 đứng
export const basic={clip:'basic',release:300,hits:[470],vfxEnd:1440,recovery:1500,
 sfx:[{cue:C('basic'),at:'release',lead:300},{cue:C('basic-hit'),at:'hit'}],
 lunge:{dashMs:210,clipLeads:true,returnEarly:true,returnMs:200,returnDelayMs:220,distanceBodies:.62},
 impact:{vfx:'vfx-basic',anchor:'body',scale:1.55,shake:4},
 cinematic:{feel:{source:src,hit:0,victim:{flash:.3,flashMs:140,knock:.1,lift:.02,delay:20,knockMs:110,recoverMs:360,color:'#2f6fc0'}}}};
// ---- tuyệt kỹ: Hạ thấp, Lao xuyên (ba vệt), Lặng, Tuyết mở, Dư âm
const T={low:220,draw:640,dash:[830,945,1060],stand:1110,flake:1180,touch:2050,burst:2330,gone:3240,back:3330,end:3820};
const props=[],parts=[];
const P=(vfx,z,keys,o={})=>props.push({vfx,z,keys,...o});
const run=(t0,ms,n,from=0)=>Array.from({length:n},(_,i)=>[t0+i*ms,from+i]);
// bông tuyết đứng yên giữa không trung, chỉ rơi tiếp khi vết chém mở
const FL=[[-1.9,-1.35,.13],[-1.15,-.55,.09],[-.55,-1.75,.11],[.35,-1.15,.08],[1.0,-1.8,.12],[1.55,-.75,.09],[-1.5,.25,.08],[.75,.35,.1]];
FL.forEach(([dx,dy,s],i)=>P('vfx-flake','over',[{at:260+i*40,ref:'foes',dx,dy:dy-.22,s:1,rot:i*31,a:0,clamp:false},{at:560+i*40,dy,a:.9,ease:'out'},{at:T.burst,dy:dy+.03,rot:i*31+6},{at:T.burst+700,dy:dy+.9,rot:i*31+70,a:0,ease:'in'}],{s,until:T.burst+700}));
P(undefined,'floor',[{at:T.low,ref:'home',dx:.05,dy:.02,s:.6,a:0,clamp:false},{at:T.draw,s:1.5,a:.34},{at:T.dash[0],s:1.1,a:0}],{glow:'#1c4c94'});
parts.push({at:T.low,ms:420,n:26,ref:'home',dy:-.1,box:[1.7,1.2],kind:'dot',col:ICE,v:[.3,.9],ang:-90,spread:60,drag:2,size:[.02,.045],life:[320,620]});
// ba vệt lam sẫm xuyên qua mục tiêu, mỗi vệt một hướng
const ANG=[-9,24,-33],DY=[-.44,-.5,-.52];
T.dash.forEach((t,i)=>{P('vfx-ult-streak','over',[{at:t-55,ref:'target',dx:-1.7+.1*i,dy:DY[i]-1.6*Math.sin(ANG[i]*Math.PI/180)*.9,s:1,sx:.5,rot:ANG[i],a:1,clamp:false},{at:t,dx:0,dy:DY[i],sx:1.25,ease:'in'},{at:t+90,dx:.35,dy:DY[i]+.3*Math.sin(ANG[i]*Math.PI/180),sx:1.35,ease:'out'},{at:t+300,sx:1.4,a:.85}],{frames:[[t-55,0],[t+110,1],[t+170,2],[t+235,3]],s:.34,until:t+300});
 parts.push({at:t,n:18,ref:'target',dy:-.5,kind:'streak',col:[...ICE,...DEEP],v:[2.6,6],ang:ANG[i],spread:26,drag:3,size:[.02,.05],life:[180,360],len:9});});
// vết chém nằm im trên người địch
P('vfx-ult-ice','over',[{at:T.dash[0]+30,ref:'target',dx:0,dy:-.5,s:1,a:.95,clamp:false},{at:T.stand+260,a:.78},{at:T.touch,a:.86},{at:T.touch+60,a:1},{at:T.burst,s:1.16},{at:T.burst+110,s:1.5,ease:'out'},{at:T.burst+620,s:1.62},{at:T.gone,s:1.66,a:.9},{at:T.end-120,s:1.68,a:0}],{frames:[[T.dash[0]+30,0],[T.dash[1]+30,1],[T.dash[2]+30,2],[T.stand+260,3],...run(T.touch,35,8,4),...[0,40,85,130,180,230,285,345,410,480,560,650,750,860,1000,1170].map((t,i)=>[T.burst+t,12+i])],s:1.388,until:T.end-110});
// một bông tuyết rơi chậm xuống vai
P('vfx-flake','over',[{at:T.flake,ref:'target',dx:.16,dy:-2.15,s:1,rot:0,a:0,clamp:false},{at:T.flake+160,a:1},{at:T.flake+480,dx:-.05,dy:-1.45,rot:38,ease:'linear'},{at:T.touch,dx:0,dy:-.56,rot:92,ease:'linear'},{at:T.touch+70,s:.7,a:0}],{s:.2,until:T.touch+70});
// tuyết mở: băng mọc nhánh dọc mọi vết, rồi vỡ
P(undefined,'mid',[{at:T.touch,ref:'target',dx:0,dy:-.45,s:.5,a:0,clamp:false},{at:T.touch+200,s:1.3,a:.4},{at:T.burst+80,s:2.6,a:.62,ease:'out'},{at:T.burst+800,s:3,a:0}],{glow:'#1f5fb4'});
parts.push({at:T.burst,n:46,ref:'target',dy:-.5,radial:.25,kind:'shard',col:[...ICE,...DEEP],v:[2.2,6.4],drag:2.4,g:2.4,size:[.03,.085],life:[420,980]});
parts.push({at:T.burst,n:34,ref:'target',dy:-.5,radial:.2,kind:'streak',col:ICE,v:[4,8.4],drag:3.2,size:[.02,.05],life:[200,420],len:11});
parts.push({at:T.burst+260,ms:700,n:26,ref:'target',dy:.02,box:[2.6,.5],kind:'dot',col:['#5f9fd8','#2f64ac'],v:[.1,.5],ang:-90,spread:70,size:[.02,.05],life:[500,900]});
for(const p of props)if(p.vfx===undefined)delete p.vfx;
// khung thân tuyệt kỹ: 0-5 hạ thấp, 6-9 rút kiếm lao, 10-17 quay lưng, áo choàng rơi chậm
const body=[[0,0],[150,1],[260,2],[370,3],[500,4],[T.draw-40,5],[T.draw+30,6],[T.draw+80,7],[T.draw+130,8],[T.dash[0]-50,9],[T.stand-20,10],[T.stand+110,11],[T.stand+240,12],[T.stand+400,13],[T.stand+580,14],[T.stand+780,15],[T.touch,16],[T.burst+200,17],[T.back,0]];
export const ultimate={clip:'ultimate',release:400,hits:[...T.dash,T.burst],vfxEnd:T.end-60,recovery:T.end,holdLastMs:T.end-1800,
 sfx:[{cue:C('ultimate'),at:'release',lead:180},{cue:C('ultimate-dash'),at:'hit',hit:0,lead:60},{cue:C('basic-hit'),at:'hit',hit:1},{cue:C('basic-hit'),at:'hit',hit:2},{cue:C('ultimate-ice'),at:'hit',hit:3,lead:T.burst-T.touch},{cue:C('ultimate-hit'),at:'hit',hit:3,lead:20}],
 acting:{scene:true,fine:true,bytes:{'vfx-ult-ice':'ice'},palettes:PAL,
  keys:[{at:0},{at:T.low,sy:.97},{at:T.draw-20,dx:-.12,rot:-2,sy:.94,sx:1.03,ease:'out'},{at:T.dash[0]-60,dx:-.2,rot:4,sy:.92,sx:1.06},{at:T.dash[0]-5,ref:'target',dx:-.2,dy:.03,rot:8,sx:1.3,sy:.86,a:.0,ease:'in'},{at:T.dash[2]+10,dx:.5,dy:.2,rot:0,sx:1.22,sy:.9,a:0,ease:'step'},{at:T.stand,dx:.92,dy:.28,a:1,sx:1.04,sy:.98,ease:'out'},{at:T.stand+220,dx:1,dy:.3,sx:1,sy:1},{at:T.gone},{at:T.gone+80,a:0},{at:T.gone+81,ref:'home',dx:0,dy:0,rot:0,s:1},{at:T.back+80,a:1}],
  frames:body,ghosts:[{from:T.dash[0]-70,to:T.dash[0]-4,every:12,ms:300,alpha:.4},{from:T.dash[2]+14,to:T.stand,every:14,ms:300,alpha:.36}],
  props,parts,
  victim:[{at:0},{at:T.dash[0]},{at:T.dash[0]+40,dx:.05,rot:3,ease:'out'},{at:T.dash[1]+40,dx:-.03,rot:-3,ease:'out'},{at:T.dash[2]+40,dx:.05,rot:3,ease:'out'},{at:T.stand+120,dx:.02,rot:1},{at:T.touch},{at:T.burst-20,sx:.97,sy:1.03},{at:T.burst+60,dx:.26,dy:-.12,rot:15,sx:1.06,sy:.95,ease:'out'},{at:T.burst+330,dx:.2,dy:0,rot:7,sx:1,sy:1,ease:'in'},{at:T.burst+900,dx:0,rot:0}],
  vtint:{color:'#2f74c4',keys:[{at:T.dash[0]-20,a:0},{at:T.dash[2],a:.3},{at:T.stand+300,a:.2},{at:T.touch,a:.24},{at:T.burst,a:.62,ease:'in'},{at:T.burst+600,a:.3},{at:T.end-300,a:0}]},
  cam:[{at:0},{at:T.draw,z:1.14,ref:'home',dx:.3,dy:-.4},{at:T.dash[0]-20,z:1.16},{at:T.dash[1],z:1.12,ref:'target',dx:-.1,dy:-.4,ease:'out'},{at:T.flake+200,z:1.2,dx:0,dy:-.45},{at:T.touch,z:1.27},{at:T.burst-10,z:1.32,ease:'in'},{at:T.burst+130,z:1.12,ease:'out'},{at:T.gone,z:1.04},{at:T.end-120,z:1,dx:0,dy:0}],
  shakes:[{at:T.dash[0],ms:130,amp:5},{at:T.dash[1],ms:130,amp:5},{at:T.dash[2],ms:150,amp:6},{at:T.burst-10,ms:480,amp:16}],
  grades:[{color:'#030814',alpha:.84,from:80,full:520,to:T.gone-160,out:620},{color:'#0d2a5c',alpha:.2,from:T.touch,full:T.burst,to:T.burst+500,out:600}]},
 cinematic:{source:src,impact:{hit:3,flash:0,shake:0,shakeMs:420},slowmo:{at:T.burst,ms:7,factor:.06},feel:{hit:3,shock:{radius:1.7,strength:.07,ms:520,squash:.42},scorch:{ms:1200,alpha:.14,glow:'#1c4c94'}}}};
export {T};
