// Dàn cảnh Thiên Cục Kỳ Nương: Lạc Tử Định Vị và Thiên Cục Chiếu Tướng (ms hành động)
import {readFileSync as rf} from 'node:fs';
const PAL=JSON.parse(rf('@GOC@/t/palettes.json','utf8'));
const src='hiệu ứng nước chụp từ clip gốc của chủ dự án 26/12/2026; không có lớp chớp trắng nào',C=x=>'ky-nuong-'+x;
const SEA=['#5fb4e6','#2f7fc4','#9fd6ee'],GOLD=['#f3c765','#d99a34'];
export const basic={clip:'basic',release:990,hits:[1330],vfxEnd:2060,recovery:2100,holdLastMs:480,
 sfx:[{cue:C('basic'),at:'release',lead:60},{cue:C('basic-hit'),at:'hit'}],
 projectile:{vfx:'vfx-shot',from:[.42,.72],scale:.92,arc:.12,flight:340,animate:true},
 impact:{vfx:'vfx-basic',anchor:'ground',scale:1.55,shake:4},
 cinematic:{feel:{source:src,hit:0,victim:{flash:.36,flashMs:150,knock:.1,lift:.04,delay:20,knockMs:110,recoverMs:380,color:'#2f7fc4'}}}};
// ---- tuyệt kỹ
const T={board:260,swap:980,land:1640,sweep:1700,wave:2280,word:2560,cross:2830,lock:2985,fang:3140,mate:3560,end:4900};
const HX=-.52,props=[],parts=[],ribbons=[];
const P=(vfx,z,keys,o={})=>props.push({vfx,z,keys,...o});
const run=(t0,ms,n,from=0)=>Array.from({length:n},(_,i)=>[t0+i*ms,from+i]);
// khai cục: ba dải nước chạy tới, bàn cờ hiện dưới chân cả hai đội, sông chảy giữa bàn và ở lại tới hết chiêu
P('vfx-ult-board','floor',[{at:T.board,ref:'stage',dx:.05,dy:.95,s:1,sy:1.98,a:0,clamp:false},{at:T.board+160,a:.95},{at:T.land-40},{at:T.land+50,s:1.03,ease:'out'},{at:T.land+300,s:1},{at:T.mate,a:.95},{at:T.mate+50,s:1.05,ease:'out'},{at:T.mate+360,s:1},{at:4250,a:.9},{at:T.end-60,a:0}],{frames:run(T.board,84,8),s:3.75,until:T.end-50});
P(undefined,'floor',[{at:T.board,ref:'stage',dy:1,s:1,a:0,clamp:false},{at:T.board+600,s:4.4,a:.34,ease:'out'},{at:T.mate,s:4.6,a:.4},{at:T.end-80,a:0}],{glow:'#1d6fae'});
// đổi quân: hai địch cưỡi quân cờ lướt qua nhau, vệt nước theo sau, rơi xuống ô mới
for(const i of [0,1]){
 const ref='rider'+i;
 P('vfx-piece',i?'floor':'mid',[{at:T.swap-260,ref,dx:0,dy:.02,s:.6,a:0,clamp:false},{at:T.swap-120,s:1,a:1,ease:'out'},{at:T.land+500,a:1},{at:T.land+760,a:0}],{frameMs:80,loop:true,s:.86,until:T.land+760});
 for(const [dy,w,col,mid,core,a] of [[-.06,.62,'#17568f','#2f86c8','#7cc4ea',.72],[-.12,.3,'#c98f35','#f0c15c','#ffe6a0',.6]])ribbons.push({z:'floor',keys:[{at:T.swap-10,ref,dx:0,dy:0,clamp:false},{at:T.land+10,ref}],from:T.swap+20,to:T.land,ms:300,w:i?w*.8:w,dy,n:16,col,mid,core,a});
 parts.push({at:T.swap+20,ms:T.land-T.swap-60,n:26,ref,dy:-.02,kind:'drop',col:SEA,v:[.4,1.4],ang:-100,spread:120,g:4,size:[.03,.06],life:[320,560],z:'mid'});
 P('vfx-ult-splash','floor',[{at:T.land-10,ref,dx:0,dy:0,s:.9,clamp:false},{at:T.land+420,s:1.12,a:1,ease:'out'},{at:T.land+500,a:0}],{frameMs:78,s:1.55,until:T.land+500});
 parts.push({at:T.land,n:26,ref,dy:-.05,kind:'drop',col:SEA,v:[1.8,4.2],ang:-90,spread:130,g:9,size:[.045,.1],life:[380,700]});
 parts.push({at:T.land,n:12,ref,dy:-.02,radial:.35,kind:'streak',col:GOLD,v:[1.6,3.2],flat:.42,drag:3,size:[.04,.07],life:[260,460],len:8});
}
// sông tràn: con sóng cao hơn cả hàng địch, đi từ phía ta sang phía địch; lớp sau chậm hơn nửa nhịp cho có chiều sâu
const surge=(z,lag,s,a,dy,x0,x1)=>P('vfx-ult-wave',z,[{at:T.sweep+lag,ref:'foes',dx:x0,dy:dy+.35,s:.78,sy:1,a:0,clamp:false},{at:T.sweep+lag+130,dx:x0+(x1-x0)*.13,dy,a,ease:'linear'},{at:T.wave+lag,dx:x0+(x1-x0)*.62,s:1,sy:1.1,ease:'linear'},{at:T.wave+lag+260,dx:x0+(x1-x0)*.84,s:1.04,sy:1.02,a,ease:'linear'},{at:T.wave+lag+460,dx:x1,dy:dy+.3,s:1,sy:.8,a:0,ease:'linear'}],{frameMs:96,s,until:T.wave+lag+460});
surge('mid',-90,4.6,.62,1.15,-6,3.4);surge('over',0,5.7,1,1.95,-6.2,3.6);
parts.push({at:T.sweep+160,ms:640,n:70,ref:'foes',dx:-1.2,dy:-.6,box:[3.4,4.4],kind:'drop',col:SEA,v:[2.4,5.2],ang:-24,spread:46,g:6,size:[.045,.11],life:[420,820]});
parts.push({at:T.wave-40,ms:260,n:36,ref:'foes',dy:.3,box:[1.6,4],kind:'streak',col:SEA,v:[3,6.4],ang:-14,spread:30,drag:2.4,size:[.04,.08],life:[260,460],len:9});
// chiếu tướng: quân yếu nhất bị kéo ra giữa cung, bốn dải nước khép lại khoá chữ X, hai lưỡi sóng cắn xuống
P(undefined,'floor',[{at:T.word,ref:'foes',dx:HX,dy:.1,s:.4,a:0,clamp:false},{at:T.word+260,s:2.4,a:.7,ease:'out'},{at:T.mate,s:2.8,a:.8},{at:T.mate+700,s:3.4,a:0}],{glow:'#2a8fd0'});
P('vfx-piece','floor',[{at:T.word+60,ref:'foes',dx:HX,dy:.12,s:.5,a:0,clamp:false},{at:T.word+240,s:1,a:1,ease:'out'},{at:T.mate,a:1},{at:T.mate+120,a:0}],{frameMs:70,loop:true,s:1.5,until:T.mate+120});
P('vfx-ult-cross','over',[{at:T.cross,ref:'foes',dx:HX,dy:-.34,s:1,sy:1.16,rot:-4,a:.96,clamp:false},{at:T.lock,s:.94,rot:0,ease:'in'},{at:T.lock+70,s:1.06,ease:'out'},{at:T.lock+240,s:1,a:.9},{at:T.fang+260,a:.62},{at:T.mate,s:.86,a:.5,ease:'in'}],{frames:run(T.cross,62,8),s:5.2,until:T.mate});
P('vfx-ult-fang','over',[{at:T.fang-60,ref:'foes',dx:HX,dy:-.02,s:1.08,sy:1.3,a:0,clamp:false},{at:T.fang+30,a:1},{at:T.mate-120,s:1.02},{at:T.mate+40,s:.97,ease:'in'}],{frames:[[T.fang-60,0],[T.fang+20,1],[T.fang+90,2],[T.fang+160,3],[T.fang+230,4],[T.fang+300,5],[T.fang+370,6],[T.mate,7]],s:4.9,until:T.mate+44});
P('vfx-ult-burst','over',[{at:T.mate+44,ref:'foes',dx:HX,dy:.6,s:.97,sy:1.3,clamp:false},{at:T.mate+130,s:1.1,ease:'out'},{at:T.mate+520,s:1.14,sy:1.22},{at:T.end-330,a:1},{at:T.end-60,s:1.18,a:0}],{frames:run(T.mate+44,76,12),s:4.9,until:T.end-50});
parts.push({at:T.lock,n:34,ref:'foes',dx:HX,dy:-.34,radial:.35,kind:'streak',col:[...SEA,...GOLD],v:[2.6,6],drag:3,size:[.04,.085],life:[240,480],len:9});
parts.push({at:T.mate,n:40,ref:'foes',dx:HX,dy:-.1,radial:.6,kind:'dot',col:[...GOLD,'#8fd0ee'],v:[1.8,5],drag:2.2,g:3,size:[.04,.09],life:[420,900]});
parts.push({at:T.mate+320,ms:700,n:34,ref:'foes',dx:HX,dy:-3.4,box:[4.6,.8],kind:'drop',col:SEA,v:[.2,.8],ang:90,spread:30,g:5.5,size:[.03,.07],life:[700,1050]});
parts.push({at:T.mate+500,ms:600,n:30,ref:'foes',dx:HX,dy:.4,box:[4.4,3],kind:'dot',col:['#4aa6da','#e8bd62'],v:[.1,.5],ang:-90,spread:60,size:[.03,.06],life:[500,900]});
for(const p of props)if(p.vfx===undefined)delete p.vfx;
const body=[[0,0],[80,1],[160,2],[250,3],[340,4],[T.board+200,5],[620,6],[840,7],[T.land-150,8],[T.land-80,9],[T.land-10,10],[T.sweep+60,11],[1860,12],[1990,13],[2130,14],[2300,11],[T.word-120,15],[T.word,16],[T.cross,17],[T.fang-40,16],[T.fang+200,15],[T.mate-40,16],[T.mate+60,17],[4060,16],[4240,17],[4460,9],[4560,2],[4660,1],[4760,0]];
export const ultimate={clip:'ultimate',release:620,hits:[T.land,T.wave,T.lock,T.mate],hitTargets:'prey',vfxEnd:T.end-50,recovery:T.end,holdLastMs:T.end-1800,
 swap:{from:T.swap,lift:.95},corner:{from:T.wave+240,to:T.cross-20,back:T.mate+90,end:T.mate+420,dx:HX,dy:.12},
 sfx:[{cue:C('ultimate'),at:'release',lead:360},{cue:C('ultimate-swap'),at:'hit',hit:0,lead:T.land-T.swap},{cue:C('ultimate-land'),at:'hit',hit:0,lead:30},{cue:C('ultimate-wave'),at:'hit',hit:1,lead:T.wave-T.sweep-60},{cue:C('ultimate-lock'),at:'hit',hit:2,lead:20},{cue:C('ultimate-hit'),at:'hit',hit:3,lead:70}],
 acting:{scene:true,fine:true,bytes:{'vfx-ult-board':'board','vfx-ult-wave':'wave','vfx-ult-cross':'cross','vfx-ult-fang':'fang','vfx-ult-burst':'burst'},palettes:PAL,victimAll:true,victimLag:14,
  keys:[{at:0},{at:260,sy:.97},{at:520,dy:-.05,sy:1},{at:T.swap,dy:-.1},{at:T.land-60,dy:-.12},{at:T.land+60,dx:.05,dy:-.06,rot:3,ease:'out'},{at:T.sweep+200,dx:.1,dy:-.14,rot:4,ease:'out'},{at:T.wave+200,dx:.04,dy:-.1,rot:0},{at:T.word,dx:.12,dy:-.08,rot:4,ease:'out'},{at:T.fang,dx:.06,rot:1},{at:T.mate,dx:.14,dy:-.04,rot:5,ease:'in'},{at:T.mate+500,dx:.04,dy:-.06,rot:0},{at:4600,dx:0,dy:0},{at:4760}],
  frames:body,props,parts,ribbons,
  words:[{at:T.word-20,ms:1120,text:['CHIẾU','TƯỚNG'],ref:'foes',dx:HX,dy:-2.2,s:.74,gap:150}],
  victim:[{at:0},{at:T.land},{at:T.land+60,dy:-.07,ease:'out'},{at:T.land+260,dy:0},{at:T.wave-130,dx:0,rot:0},{at:T.wave+60,dx:.24,dy:-.16,rot:14,ease:'out'},{at:T.wave+420,dx:.12,dy:0,rot:5,ease:'in'},{at:T.wave+720,dx:0,rot:0}],
  preyTrack:[{at:0},{at:T.lock-10},{at:T.lock+50,sx:.88,sy:1.08,ease:'out'},{at:T.lock+220,sx:.95,sy:1.02},{at:T.mate-40,sx:.95,sy:1.02},{at:T.mate+50,sx:1.12,sy:.8,ease:'out'},{at:T.mate+240,sx:1,sy:1,rot:9},{at:T.mate+440,rot:0}],
  vtint:{color:'#1f6fb4',keys:[{at:T.sweep+200,a:0},{at:T.wave,a:.5,ease:'in'},{at:T.wave+500,a:.26},{at:T.mate,a:.3},{at:T.mate+500,a:.14},{at:4500,a:0}]},
  cam:[{at:0},{at:560,z:1.14,ref:'home',dx:.4,dy:-.5},{at:T.board+560,z:1.12},{at:T.swap+60,z:1.03,ref:'foes',dx:-.4,dy:0},{at:T.land-40,z:1.08},{at:T.land+60,z:1.04,ease:'out'},{at:T.wave,z:1.02,dx:-.3},{at:T.word,z:1.05,dx:HX,dy:-.2},{at:T.lock,z:1.12,ease:'in'},{at:T.fang+200,z:1.09},{at:T.mate,z:1.15,ease:'in'},{at:T.mate+140,z:1.05,ease:'out'},{at:4300,z:1.03},{at:4760,z:1}],
  shakes:[{at:T.land,ms:300,amp:8},{at:T.sweep+160,ms:T.wave-T.sweep,amp:4},{at:T.wave,ms:420,amp:12},{at:T.lock,ms:320,amp:11},{at:T.mate,ms:820,amp:20}],
  grades:[{color:'#030a18',alpha:.8,from:120,full:520,to:4000,out:800},{color:'#0b3a66',alpha:.18,from:T.sweep,full:T.wave,to:T.mate+300,out:700}]},
 cinematic:{source:src,impact:{hit:3,flash:0,shake:0,shakeMs:460},slowmo:{at:T.mate,ms:6,factor:.06},feel:{hit:3,shock:{radius:2.2,strength:.09,ms:600,squash:.42},scorch:{ms:1500,alpha:.2,glow:'#1b5f96'}}}};
export {T};
