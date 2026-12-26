const C=x=>'huyet-anh-'+x,RED='#8e1620',src='chủ dự án 22/12/2026 "nhìn ko có lực"; không có lớp chớp trắng nào';
const cin=(h4,zoomFrom,o={})=>({source:src,dim:{color:'#0a0305',alpha:.34,from:120,full:400,to:h4+250,out:450},impact:{hit:4,flash:0,shake:o.shake||11,shakeMs:460},
 zoom:{from:zoomFrom,full:h4,to:h4+240,out:420,amount:.07,focus:'enemies'},slowmo:{at:h4,ms:7,factor:.06},
 laps:{hold:34,shake:4,shakeGrow:.25,flash:.4,flashMs:110,knock:.08,lift:.02,grow:.15,knockMs:80,recoverMs:200,color:RED},
 feel:{hit:4,victim:{flash:.75,flashMs:170,knock:.32,lift:.07,delay:60,knockMs:140,recoverMs:560,color:RED},shock:{radius:2,strength:.1,ms:560,squash:.42},scorch:{ms:1500,alpha:.3,glow:'#7d1018'}}});
const smoke=(at,ref,dx,dy,o={})=>({vfx:'vfx-ult-smoke',z:'mid',at,ref,dx,dy,s:1.3,...o});
const sfx=o=>[{cue:C('ultimate'),at:'release',lead:400},{cue:C('ultimate-vanish'),at:'hit',hit:0,lead:o.vanish},...o.cuts.map((c,i)=>({cue:C('ultimate-cut-'+c),at:'hit',hit:i})).filter((_,i)=>o.cuts[i]),...(o.cross?[{cue:C('ultimate-cross'),at:'hit',hit:4,lead:o.cross}]:[]),...(o.sheath?[{cue:C('ultimate-sheath'),at:'hit',hit:4,lead:o.sheath}]:[]),{cue:C('ultimate-hit'),at:'hit',hit:4}];
const cut=(at,a,b,o={})=>({vfx:'vfx-ult-cut',z:'over',at,ms:320,span:[a,b],draw:70,sy:.45,out:200,frameMs:55,...o});
export const V={
1:{name:'Nhất Thiểm',spec:{clip:'ultimate',release:400,hits:[850,915,980,1045,2080],vfxEnd:2960,recovery:3000,sfx:sfx({vanish:50,cuts:[1,0,3,0],sheath:340}),
 cuts:{vfx:'vfx-ult-cut',scale:.3,marks:[{hit:0,rotate:3},{hit:1,rotate:-38,dy:-.04},{hit:2,rotate:34,dy:.03},{hit:3,rotate:78}],burst:{vfx:'vfx-ult-burst',hit:4,scale:2.4}},
 acting:{keys:[{at:0},{at:150},{at:480,dx:-.24,rot:5,sx:1.05,sy:.9,ease:'out'},{at:800,dx:-.34,rot:9,sx:1.08,sy:.85,shake:.012},
   {at:892,ref:'target',dx:.95,dy:.1,rot:17,s:1.14,sx:1.3,sy:.86,ease:'linear'},{at:985,dx:1.14,rot:7,s:1.12,sx:.94,sy:1.04,ease:'hit'},{at:1300,dx:1.2,rot:0,s:1.08,sx:1,sy:1},{at:2080},{at:2580},{at:2670,a:0},{at:2671,ref:'home',dx:0,dy:0,s:1},{at:2760,a:1}],
  frames:[[0,0],[150,1],[240,2],[340,3],[430,5],[800,14],[892,13],[930,23],[1480,24],[1600,25],[1720,26],[1840,27],[1950,28],[2050,29],[2260,0]],
  ghosts:[{from:800,to:905,every:12,ms:430,alpha:.5}],shade:{alpha:.55,from:120,full:480,to:2330,out:380,hole:1.3},lines:[{at:795,ms:300,rot:2,n:40}],
  layers:[smoke(300,'home',-.1,0),smoke(780,'home',-.25,0,{s:1.5}),cut(560,['home',.35,-.46],['target',0,-.52],{extend:1.5,ms:250,draw:200,sy:.13,hold:2,a:.85}),
   cut(815,['home',-.1,-.46],['target',0,-.52],{extend:1.5,ms:480,draw:75,sy:1.15,out:280,frameMs:80}),cut(838,['home',.5,-.56],['target',0,-.5],{extend:1.1,ms:300,draw:60,sy:.5}),
   smoke(2560,'target',1.2,.1),smoke(2640,'home',0,0)]},cinematic:cin(2080,1900)}},
2:{name:'Huyết Nguyệt Giáng',spec:{clip:'ultimate',release:400,hits:[780,900,1020,1140,1520],vfxEnd:2760,recovery:2800,sfx:sfx({vanish:380,cuts:[1,2,3,4],cross:140}),
 cuts:{vfx:'vfx-ult-cut',scale:.26,marks:[{hit:0,rotate:52},{hit:1,rotate:28,dy:-.08},{hit:2,rotate:70,dx:.05},{hit:3,rotate:40,dy:.08}],burst:{vfx:'vfx-ult-burst',hit:4,scale:2.4}},
 acting:{keys:[{at:0},{at:140},{at:340,sx:1.06,sy:.88,rot:5,ease:'out'},{at:410,a:0,sy:1.1,sx:.9},{at:500,ref:'target',dx:-1.45,dy:-1.35,rot:-10,s:1.15,sx:1,sy:1,a:0,ease:'step'},{at:600,dy:-1.55,a:1,ease:'out'},
   {at:1180,dy:-1.68,rot:-6},{at:1420,dx:-1.6,dy:-1.86,rot:-28,sx:.95,sy:1.07,ease:'out',shake:.01},{at:1520,dx:-.5,dy:.05,rot:54,s:1.3,sx:1.2,sy:.88,ease:'in'},
   {at:1521,rot:9,s:1.22,sx:1.2,sy:.76},{at:1640,rot:5,sx:1.02,sy:.98,ease:'hit'},{at:2150,rot:0,s:1.15,sx:1,sy:1},{at:2360},{at:2440,a:0},{at:2441,ref:'home',dx:0,dy:0,s:1},{at:2530,a:1}],
  frames:[[0,0],[140,1],[230,3],[320,5],[420,8],[720,16],[755,17],[790,18],[850,16],[885,17],[915,19],[985,16],[1010,18],[1100,16],[1130,17],[1165,19],[1240,8],[1420,13],[1521,5],[2080,23],[2200,25],[2300,27],[2420,0]],
  ghosts:[{from:1425,to:1500,every:24,ms:300,alpha:.32}],shade:{alpha:.6,from:140,full:480,to:1950,out:420,hole:1.25},lines:[{at:1410,ms:240,rot:60,n:40}],
  layers:[{vfx:'vfx-ult-moon',z:'mid',at:380,ms:1500,in:200,out:420,ref:'target',dx:-1.35,dy:-1.55,lift:-.5,s:3.3,grow:[.8,1],growMs:500},smoke(300,'home',0,0),smoke(470,'target',-1.45,-1.0,{s:1.1}),
   ...[780,900,1020,1140].map((h,i)=>cut(h-75,['target',-1.25,-1.55,-.62+i*.08],['target',0,-.42-(i%2)*.2],{extend:.25,ms:300,draw:70,sy:.5})),
   cut(1440,['target',-1.6,-1.86,-.75],['target',0,-.35],{extend:.45,ms:360,draw:80,sy:.95,frameMs:70}),
   {vfx:'vfx-ult-crack',z:'floor',at:1520,ms:950,out:450,ref:'target',dx:-.05,dy:.02,s:1.2},{vfx:'vfx-ult-crescent',z:'over',at:1530,ref:'target',dx:-.5,dy:-.72,s:3.1,frameMs:48},
   smoke(1520,'target',-1.0,.12,{s:.9,a:.8}),smoke(1520,'target',.9,.12,{s:.9,a:.8}),smoke(2330,'target',-.5,.05),smoke(2410,'home',0,0)]},cinematic:cin(1520,1380,{shake:14})}},
3:{name:'Tứ Ảnh Tuyệt Sát',spec:null}};
const K=[[-1.2,-.6,0,16,1],[1.2,-.6,3,16,-1],[-1.2,.42,2,0,1],[1.2,.42,1,0,-1]],H=[950,1050,1150,1250];
V[3].spec={clip:'ultimate',release:400,hits:[...H,1740],vfxEnd:3060,recovery:3100,sfx:sfx({vanish:560,cuts:[1,2,3,4],cross:140}),
 cuts:{vfx:'vfx-ult-cut',scale:.27,marks:[{hit:0,rotate:40},{hit:1,rotate:-40},{hit:2,rotate:-20,dy:.05},{hit:3,rotate:20,dy:-.05}],burst:{vfx:'vfx-ult-burst',hit:4,scale:2.4}},
 acting:{keys:[{at:0},{at:140},{at:340,sx:1.06,sy:.88,rot:5,ease:'out'},{at:410,a:0,sy:1.1,sx:.9},{at:1360,ref:'target',dx:-1.35,dy:.06,s:1.15,sx:1,sy:1,rot:0,a:0,ease:'step'},{at:1430,a:1,ease:'out'},{at:1640,dx:-1.62,rot:-13,sx:.97,sy:1.05,ease:'out',shake:.01},
   {at:1735,dx:-.62,rot:14,s:1.26,sx:1.2,sy:.9,ease:'in'},{at:1840,dx:-.52,rot:8,s:1.2,sx:1,sy:1,ease:'hit'},{at:2300,rot:2,s:1.14},{at:2660},{at:2740,a:0},{at:2741,ref:'home',dx:0,dy:0,rot:0,s:1},{at:2830,a:1}],
  frames:[[0,0],[140,1],[230,3],[320,5],[1350,22],[1640,17],[1710,18],[2060,19],[2240,23],[2380,25],[2500,27],[2620,29],[2741,0]],
  ghosts:[{from:1645,to:1715,every:24,ms:280,alpha:.32}],shade:{alpha:.58,from:140,full:480,to:2150,out:420,hole:1.25},lines:[{at:1640,ms:240,rot:4,n:36}],
  clones:K.map(([dx,dy,f,r,s],i)=>({vfx:'vfx-ult-shade',frame:f,ghosts:[{from:H[i]-55,to:H[i]+50,every:12,ms:280,alpha:.45}],keys:[{at:450+i*90,ref:'target',dx,dy,rot:r*s,s:.98,a:0,flip:s<0},{at:540+i*90,a:.96,ease:'out'},{at:H[i]-60,dx:dx*1.14,sx:1.05,sy:.92,ease:'io'},{at:H[i]+45,dx:-dx*1.25,dy:dy>0?-.5:.36,sx:1.28,sy:.88,rot:(dy>0?-14:20)*s,ease:'linear'},{at:H[i]+190,dx:-dx*1.4,a:0,ease:'out'}]})),
  layers:[smoke(300,'home',0,0),...K.map(([dx,dy],i)=>smoke(420+i*90,'target',dx,dy,{s:1.15})),...K.map(([dx,dy],i)=>cut(H[i]-50,['target',dx*1.35,dy-.5],['target',-dx*1.5,(dy>0?-.5:.36)-.42],{ms:400,draw:90,sy:.62,frameMs:70})),
   smoke(1340,'target',-1.35,.06),{vfx:'vfx-ult-x',z:'over',at:1735,ms:420,ref:'target',dx:0,dy:-.5,s:2.5,out:260,frameMs:70,grow:[.85,1.05],growMs:120},{vfx:'vfx-ult-crack',z:'floor',at:1740,ms:1200,out:450,ref:'target',dx:0,dy:.02,s:1.25},
   smoke(2640,'target',-.5,.06),smoke(2710,'home',0,0)]},cinematic:cin(1740,1580,{shake:13})};

// bản vào game (PR 634): cùng nhịp, atlas 18 khung của art3.py
export const PR=structuredClone(V[3].spec);
PR.acting.frames=[[0,0],[140,1],[185,2],[230,3],[275,4],[320,5],[1350,6],[1490,7],[1640,8],[1710,9],[2060,10],[2240,11],[2310,12],[2380,13],[2450,14],[2520,15],[2590,16],[2660,17],[2741,0]];
PR.acting.size=1.16; // đúng cỡ người trong video được duyệt
