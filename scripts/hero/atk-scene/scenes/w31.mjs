// comment (owner 24/12/2026): the hero strikes with his own body, or from where he stands
import {H,art,B,shade,runs,arcs,boom,fx,steps} from '../body.mjs';
const {clamp,lerp,sm,seg,outC,inC,key,rnd,GY,HX,PX,AN,PAL,stamp,light,flecks,chunks,base2,star,dust}=H;

const [BUI]=await Promise.all(['fx-bui'].map(art));
const WAT=PAL('#0a3050 #2090d0 #78d8f8 #dcf8ff #ffffff'),RED=PAL('#240608 #a01020 #f04038 #ffc890 #ffffff'),VIO=PAL('#1c0838 #6a28c0 #b478ff #eed8ff #ffffff'),RB=[0,3,6,9,12,15,18,21,24,27,30,33,36,39,42,45],W=[4,5,6,7,8,9,10,11,12,13,14,15];
const puff=(c,x,h,o={})=>fx(c,'bu',BUI,x,GY+12,h,{k:.62,ay:.92,life:420,hold:.2,from:.4,a:.85,...o});
const glow=(c,t,rgb,x=PX)=>{if(t>1000)light(c,x,GY,150,rgb,.42*seg(t,1000,1050)*(1-seg(t,1250,1600)),.3)};
const heat=(t,a=880)=>.36*sm(seg(t,a-300,a))*(1-seg(t,1300,1520));
const line=(c,A,B0,h,P,o={})=>{const L=o.life||340;if(h<0||h>L)return;const u=outC(clamp((h+14)/(o.grow||60))),e=seg(h,L*(o.hold??.35),L);H.cut(c,v=>[lerp(A[0],lerp(A[0],B0[0],u),v),lerp(A[1],lerp(A[1],B0[1],u),v)+(o.bow||0)*Math.sin(Math.PI*v)],v=>(o.w||14)*Math.pow(Math.sin(Math.PI*clamp(v*.96+.02)),.7)+.3,P,{seed:o.seed||3,er:e,tear:.28,n:56})};
const B3={beats:[[700,.22],[870,.26],[1050,.5]],echo:1050};
export default {
'hong-thuong':base2('hong-thuong',{...B,...B3,ret:1430,title:'Hai Thương Rồi Hất Ngược',
 frames:[[0,'r0'],[90,'r3'],...runs(150,520,W,56),[520,'b0'],[640,'b1'],[692,'u2'],[780,'b5'],[862,'u3'],[940,'s1'],[1022,'s2'],[1240,'s2'],[1360,'b0'],[1430,'r0']],
 pos:t=>({x:key(t,90,0,520,270,'s',650,246,704,316,'I',810,268,874,330,'I',980,292,'o',1050,352,'I',1330,346),y:key(t,1030,0,1120,-44,'o',1260,0,'I'),rot:key(t,90,0,220,.08,520,.02,650,-.05,704,.10,'I',810,-.03,874,.12,'I',980,.10,'o',1050,-.16,'I',1300,0),sx:1,sy:key(t,900,1,990,.84,'o',1050,1.12,'I',1240,1)}),
 vic:t=>({dx:key(t,696,0,740,18,'o',860,12,900,30,'o',1000,24,1046,24,1240,62,1340,72,1520,66,1860,0,'s'),dy:key(t,1046,0,1180,-132,'o',1330,0,'I',1350,0),rot:key(t,696,0,736,.12,'o',860,.03,900,.14,'o',1000,.04,1046,.04,1200,-.62,'o',1330,-.18,1480,0),sx:key(t,694,1,716,.84,800,1,866,1,888,.84,960,1,1040,1,1062,.86,1180,1,1330,1,1350,1.16,1440,1),sy:key(t,1040,1,1062,1.20,1200,1,1330,1,1350,.84,1440,1)}),
 under({c,t}){AN('T');shade(c,PX,GY-90,heat(t,800));glow(c,t,'255,140,80')},
 over({c,t}){AN('X');steps(c,HX+24,56,5,150,68,{t});AN('T');line(c,[PX-160,GY-66],[PX+66,GY-60],t-674,RED,{w:13,seed:4,life:260,grow:44});boom(c,PX,GY-62,t-700,RED,{k:.5,rgb:'255,210,160',seed:5});line(c,[PX-160,GY-112],[PX+84,GY-122],t-844,RED,{w:14,seed:6,life:260,grow:44});boom(c,PX+6,GY-118,t-870,RED,{k:.58,rgb:'255,210,160',seed:7});
  arcs(c,PX-84,GY-96,118,132,1.15,-1.25,t-1016,RED,{w:27,life:360,grow:64,seed:8});arcs(c,PX-90,GY-96,92,108,1.0,-1.0,t-1026,RED,{w:9,life:300,grow:64,seed:9});boom(c,PX+4,GY-104,t-1050,RED,{k:1.05,rgb:'255,210,160',a0:-2.1,a1:-.7,v:1150,seed:10});puff(c,PX-30,t-1056,{k:.4,id:2});puff(c,PX+70,t-1334,{k:.5,id:3})}})
};
