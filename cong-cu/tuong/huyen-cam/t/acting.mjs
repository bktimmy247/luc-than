// Dàn cảnh Huyền Cầm Vô Mục: Nhất Huyền Điểm Phách và Thất Âm Tỏa Trận (ms hành động)
import {readFileSync as rf} from 'node:fs';
const PAL=JSON.parse(rf('@GOC@/t/palettes.json','utf8'));
const src='hiệu ứng dây âm cắt từ clip gốc của chủ dự án 26/12/2026; không có lớp chớp trắng nào',C=x=>'huyen-cam-'+x;
const COP=['#f0a04b','#c9783a','#f7c66b'],IND=['#4a4a9c','#34346f'];
export const basic={clip:'basic',release:900,hits:[1230,1390],vfxEnd:2000,recovery:2060,holdLastMs:440,
 sfx:[{cue:C('basic'),at:'release',lead:20},{cue:C('basic-hit'),at:'hit'}],
 projectile:{vfx:'vfx-shot',from:[.34,.42],scale:.95,arc:0,flight:330,animate:true},
 impact:{vfx:'vfx-basic',anchor:'body',scale:1.5,shake:4},
 cinematic:{feel:{source:src,hit:0,victim:{flash:.32,flashMs:150,knock:.1,lift:.03,delay:20,knockMs:110,recoverMs:360,color:'#c9783a'}}}};
// ---- tuyệt kỹ: Lắng, Tách dây, Trầm, Bổng, Dứt, Dư âm
const T={thread:180,fan:860,low:1580,high:2260,hush:2420,cut:3090,dut:3200,snap:3560,end:4720};
const props=[],parts=[],ribbons=[];
const P=(vfx,z,keys,o={})=>props.push({vfx,z,keys,...o});
const run=(t0,ms,n,from=0)=>Array.from({length:n},(_,i)=>[t0+i*ms,from+i]);
// một sợi đồng vắt ngang bóng tối, rồi tách thành bảy sợi xòe về phía địch
P('vfx-ult-fan','mid',[{at:T.thread,ref:'foes',dx:-1.0,dy:-.42,s:1,sy:1.5,a:0,clamp:false},{at:T.thread+260,a:1},{at:T.fan},{at:T.fan+150,s:1.05,ease:'out'},{at:T.fan+420,s:1},{at:T.hush,a:.9},{at:T.hush+180,a:.55},{at:T.cut,a:.6},{at:T.cut+80,a:0}],{frames:[[T.thread,0],[400,1],[600,2],[720,1],[T.fan,3],[T.fan+70,4],[T.fan+140,5],[T.fan+240,6],[T.fan+420,7],[T.low+60,6],[T.low+300,7],[T.high,6],[T.high+200,7]],s:4.1,until:T.cut+80});
P(undefined,'floor',[{at:T.fan,ref:'foes',dx:0,dy:.3,s:1,a:0,clamp:false},{at:T.fan+300,s:4,a:.24,ease:'out'},{at:T.hush,s:4,a:.3},{at:T.cut,s:3.2,a:.1},{at:T.dut,s:5,a:.42,ease:'out'},{at:T.end-300,a:0}],{glow:'#8a4a1c'});
parts.push({at:T.fan,n:34,ref:'stage',dx:.2,dy:-.1,box:[4.6,1.6],kind:'streak',col:COP,v:[1.6,3.6],ang:0,spread:50,drag:2.6,size:[.03,.06],life:[260,520],len:9});
// trầm: ba dây thấp bật sóng quét dưới chân cả ba hàng, sương chàm dâng theo
for(const [z,dy,s,sy,a,lag] of [['mid',-.55,2.1,1.55,.8,-30],['mid',.25,2.3,1.7,1,0],['over',1.02,2.4,1.45,.9,30]])P('vfx-ult-low',z,[{at:T.low-300+lag,ref:'foes',dx:-.05,dy,s:1,sy,a:0,clamp:false},{at:T.low-230+lag,a},{at:T.low+150+lag,a},{at:T.low+330+lag,s:1.05,a:0}],{frames:run(T.low-300+lag,66,8),s,until:T.low+340+lag});
parts.push({at:T.low-160,ms:320,n:40,ref:'foes',dy:.5,box:[4,3.2],kind:'dot',col:[...COP,...IND],v:[.6,2],ang:-90,spread:70,g:2,size:[.03,.07],life:[360,760]});
// bổng: bốn dây trên cắt chéo xuống, mỗi địch thêm một nhát
P('vfx-ult-high','over',[{at:T.high-170,ref:'foes',dx:.3,dy:-.45,s:1,sy:1.9,a:1,clamp:false},{at:T.high+20,s:1.04,ease:'out'},{at:T.high+300,s:1.06,a:1}],{frames:run(T.high-170,62,8),s:3.5,until:T.high+326});
for(let i=0;i<6;i++)P('vfx-nick','over',[{at:T.high-20+i*14,ref:'foe'+i,dx:0,dy:-.5,s:1,rot:i%2?-6:7,clamp:false},{at:T.high+320+i*14,s:1.1}],{frameMs:56,s:1.05,until:T.high+320+i*14});
parts.push({at:T.high,n:36,ref:'foes',dy:-.4,box:[3.6,3.4],kind:'streak',col:COP,v:[2.4,5.4],ang:145,spread:40,drag:2.6,size:[.035,.07],life:[240,460],len:9});
// dứt: bàn tay chặn dây, im hẳn; rồi mọi nhát cắt mở cùng lúc
P('vfx-ult-cut','over',[{at:T.cut-10,ref:'foes',dx:.35,dy:-.42,s:1,sy:2.05,a:1,clamp:false},{at:T.dut,s:1.06,ease:'out'},{at:T.snap-60,s:1.02,a:1},{at:T.snap+30,s:.98,a:0}],{frames:[[T.cut-10,0],[T.cut+40,1],[T.cut+80,2],[T.dut,3],[T.dut+80,4],[T.dut+160,5],[T.dut+230,6],[T.dut+300,7]],s:3.4,until:T.snap+30});
P('vfx-ult-snap','over',[{at:T.snap-120,ref:'foes',dx:.12,dy:-.42,s:1,sy:1.32,a:0,clamp:false},{at:T.snap-20,a:.9},{at:T.snap+90,s:1.04,a:.96,ease:'out'},{at:T.snap+620,s:1.1},{at:T.end-260,a:.9},{at:T.end-80,s:1.14,a:0}],{frames:[[T.snap-120,0],[T.snap-60,1],[T.snap,2],[T.snap+46,3],[T.snap+110,4],[T.snap+180,5],[T.snap+255,6],[T.snap+335,7],[T.snap+425,8],[T.snap+530,9],[T.snap+660,10],[T.snap+820,11]],s:3.9,until:T.end-70});
parts.push({at:T.dut,n:60,ref:'foes',dy:-.4,box:[4.2,3.8],kind:'streak',col:COP,v:[2.8,6.6],ang:-35,spread:360,drag:2.8,size:[.035,.08],life:[280,560],len:10});
parts.push({at:T.snap+60,n:44,ref:'foes',dy:-.42,radial:.7,kind:'dot',col:[...COP,'#6a6ac4'],v:[1.6,4.8],drag:2,g:1.4,size:[.035,.08],life:[520,1050]});
parts.push({at:T.snap+260,ms:700,n:30,ref:'foes',dy:.5,box:[4.6,3],kind:'dot',col:['#e8a24a','#5a5ab4'],v:[.15,.6],ang:-90,spread:60,size:[.03,.055],life:[560,900]});
for(const p of props)if(p.vfx===undefined)delete p.vfx;
const body=[[0,0],[200,1],[420,2],[600,3],[740,4],[T.fan-10,5],[T.fan+130,6],[T.low-330,4],[T.low-250,5],[T.low-140,6],[T.low+60,7],[T.high-330,8],[T.high-230,9],[T.high-60,9],[T.high+130,10],[T.hush+80,11],[T.cut-110,12],[T.cut-50,13],[T.cut,14],[T.dut+160,15],[T.snap+300,16],[T.end-620,17],[T.end-200,0]];
export const ultimate={clip:'ultimate',release:620,hits:[T.low,T.high,T.dut],vfxEnd:T.end-60,recovery:T.end,holdLastMs:T.end-1800,
 sfx:[{cue:C('ultimate'),at:'release',lead:430},{cue:C('basic'),at:'release',lead:-200},{cue:C('ultimate-low'),at:'hit',hit:0,lead:190},{cue:C('ultimate-high'),at:'hit',hit:1,lead:100},{cue:C('ultimate-hit'),at:'hit',hit:2,lead:80},{cue:C('ring'),at:'hit',hit:2,lead:-(T.snap-T.dut-120)}],
 acting:{scene:true,fine:true,bytes:{'vfx-ult-fan':'fan','vfx-ult-low':'low','vfx-ult-high':'high','vfx-ult-cut':'cut','vfx-ult-snap':'snap'},palettes:PAL,victimAll:true,victimLag:18,
  keys:[{at:0},{at:420,sy:.985},{at:T.fan-60,dx:-.03,rot:-2},{at:T.fan+50,dx:.05,rot:2,ease:'out'},{at:T.low-280,dx:-.02,rot:-2},{at:T.low-120,dx:.06,rot:3,ease:'out'},{at:T.high-260,dx:0,dy:0,rot:0},{at:T.high-60,dx:.05,dy:-.05,rot:-3,ease:'out'},{at:T.hush+60,dx:0,dy:-.03,rot:-1},{at:T.cut-90,dy:-.04},{at:T.cut,dx:.1,dy:.01,rot:4,sy:.97,ease:'in'},{at:T.dut+300,dx:.05,rot:1,sy:1},{at:T.end-300,dx:0,dy:0,rot:0},{at:T.end}],
  frames:body,props,parts,ribbons,
  victim:[{at:0},{at:T.low-30},{at:T.low+50,dx:.1,dy:-.12,rot:-9,ease:'out'},{at:T.low+300,dx:.03,dy:0,rot:0,ease:'in'},{at:T.high-20},{at:T.high+50,dx:-.08,rot:9,sy:.94,ease:'out'},{at:T.high+330,dx:0,rot:0,sy:1},{at:T.cut},{at:T.dut+50,dx:.24,dy:-.1,rot:15,ease:'out'},{at:T.snap,dx:.16,dy:0,rot:6,ease:'in'},{at:T.snap+90,dx:.26,dy:-.07,rot:11,ease:'out'},{at:T.snap+480,dx:0,dy:0,rot:0}],
  vtint:{color:'#a4521c',keys:[{at:T.low-60,a:0},{at:T.low+20,a:.34,ease:'in'},{at:T.low+360,a:.08},{at:T.high,a:.36,ease:'in'},{at:T.high+300,a:.06},{at:T.dut,a:.46,ease:'in'},{at:T.snap+200,a:.2},{at:T.end-500,a:0}]},
  cam:[{at:0},{at:560,z:1.12,ref:'home',dx:.4,dy:-.4},{at:T.fan-30,z:1.13},{at:T.fan+320,z:1.03,ref:'foes',dx:-.5,dy:0,ease:'out'},{at:T.low,z:1.06,dx:-.25,dy:.1},{at:T.high,z:1.07,dx:-.1,dy:-.1},{at:T.hush+120,z:1.03,dx:-.3},{at:T.cut-20,z:1.09,ease:'in'},{at:T.dut+60,z:1.03,dx:0,ease:'out'},{at:T.snap,z:1.07,ease:'in'},{at:T.snap+150,z:1.02,ease:'out'},{at:T.end-120,z:1}],
  shakes:[{at:T.fan,ms:200,amp:4},{at:T.low-20,ms:320,amp:8},{at:T.high,ms:300,amp:9},{at:T.dut-20,ms:420,amp:16},{at:T.snap+40,ms:520,amp:12}],
  grades:[{color:'#05060f',alpha:.84,from:60,full:420,to:T.end-620,out:560},{color:'#1c1a4a',alpha:.2,from:T.low-200,full:T.low,to:T.snap,out:600}]},
 cinematic:{source:src,impact:{hit:2,flash:0,shake:0,shakeMs:420},slowmo:{at:T.dut,ms:6,factor:.06},feel:{hit:2,shock:{radius:2,strength:.07,ms:520,squash:.42},scorch:{ms:1100,alpha:.12,glow:'#7a3f18'}}}};
export {T};
