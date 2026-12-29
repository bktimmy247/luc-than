// ---- Painted scenes of three ultimates (owner 24/12/2026: "duyệt các bản ulti") -----------------------------------------
// Trùng Cổ Đồng Tử (a river of jewel beetles, silk cocoons that burst open) and Vạn Tượng Sơn Nhân (mountains lift the foes
// out of a sea of clouds and break apart). Named by hero.json acting.painter, drawn with painterApi() of ult-acting.js. They
// only draw: hits, damage and effects stay in the combat domain. Owner's rules for both: no white flash, no cracked ground,
// and the scene never just fades out: it ends on a second blast that carries the second hit, with something of it left on the
// field. (Toán Bàn, Tiểu Linh and Tỏa Liên had one too until the owner took them back the same day: "Trả lại ulti cũ".)
// Hỏa Tinh Lân: fire painted stroke by stroke, every frame its own picture (approved the same evening: "Ưng, sửa rồi quay"),
// with the leap of his earlier ultimate between the uppercut and the pillar of fire ("cú nhảy vút lên ulti cũ e nên ghép vào").
var ULT_PAINTERS=(()=>{
 const TAU=Math.PI*2,css=v=>v/.92414/91; // css px of the painting -> bodies

 // Trùng Cổ: light of the bamboo cage on the floor, a river of beetles, cocoons that tighten, breathe faster and burst.
 const trungCo=(()=>{
  const B2=1500,H1=2300,B3=2900,H2=3920,H3=4760,OUT=5750;
  const TOXIC=[[0,'#0a0618'],[.35,'#1c3a34'],[.65,'#4f8a3a'],[1,'#c4e07a']],SHADE=[[0,'#050308'],[1,'#141022']];
  // the river leaves the cage on the side away from the boy, so it never covers him
  const WAY=[[158,452],[176,392],[170,318],[196,238],[286,226],[346,322],[270,424],[226,520],[300,604],[372,692],[312,830]];
  const way=u=>{const n=WAY.length-1,q=Math.max(0,Math.min(.9999,u))*n,i=Math.floor(q),f=q-i,P=j=>WAY[Math.max(0,Math.min(n,j))];return [0,1].map(d=>{const a=P(i-1)[d],b=P(i)[d],c=P(i+1)[d],e=P(i+2)[d];return .5*(2*b+(c-a)*f+(2*a-5*b+4*c-e)*f*f+(3*b-a-3*c+e)*f**3);});};
  const gauss=(A,j,s)=>Math.max(-1.3,Math.min(1.3,(A.r(j,s)+A.r(j,s+1)+A.r(j,s+2)-1.5)*1.25));
  /** Beetle j with its head towards `ang` (canvas angle); size in css px of its 51 px picture. */
  const SHELL=[[.12,.25,.92,.68],[.18,.14,.84,.76],[.26,.02,.76,.8],[.16,.12,.82,.76]]; // the shell without the legs, per heading
  const beetle=(A,put,j,x,y,ang,size,step,shell)=>{const q=((Math.round(-ang/(Math.PI/4))%8)+8)%8,row=Math.floor(A.r(j,31)*3)*2+(Math.floor(A.age/step+j*.37)%2);put(row*8+q,x,y,css(size),ang+q*Math.PI/4,shell?SHELL[q%4]:undefined);};
  const river=(A,front)=>{
   const t=A.age,put=A.sheet('bug');if(!put||t<B2||t>B2+1700)return;const N=A.low?230:390;
   // two coats: first whole beetles, then their shells alone, front ones last, so shells show and not heads and legs
   for(const shell of [false,true])for(let j=N-1;j>=0;j--){
    const u=(t-B2-650*Math.pow(j/N,.9))/960;if(u<=0||u>=1||(u>.2)!==front)continue;
    const [x,y]=way(u),[x2,y2]=way(u+.012),l=Math.hypot(x2-x,y2-y)||1,q=gauss(A,j,3)+.10*Math.sin(t/90+j),w=(8+46*Math.pow(u,.8))*q,size=(56+22*A.r(j,8))*(.62+.72*u);
    beetle(A,put,j,A.X(x-(y2-y)/l*w),A.Y(y+(x2-x)/l*w-10*A.r(j,9)),Math.atan2(y2-y,x2-x)+.35*gauss(A,j,12),size*Math.min(1,u*14),55,shell);
   }
  };
  // a handful stays with every foe and runs round him while the silk closes
  const climb=(A,s,front)=>{
   const t=A.age,put=A.sheet('bug'),a=H1+s.row*110,z=A.k(a,a+260)*(1-A.k(B3+420,B3+760));if(!put||z<=0)return;
   for(let j=0;j<11;j++){const w=t/(210+60*A.r(j,s.n+2))+j*2.4,d=Math.sin(w);if((d>0)!==front)continue;const h=.10+.95*((A.r(j,s.n+5)+(t-a)/1900)%1);beetle(A,put,j+s.n*11,s.x+Math.cos(w)*.46*A.H,s.y-h*A.H+d*.10*A.H,Math.atan2(Math.cos(w)*.35-.25,-Math.sin(w)),z*(34+14*A.r(j,7)),50);}
  };
  const lift=A=>A.k(B3-120,B3+420,'out')*(1-A.k(H3+20,H3+300,'in2')),swing=(A,s)=>(.9*Math.sin(A.age/430+s.n*1.3)+.5*Math.sin(A.age/270+s.n))*A.k(B3+300,B3+800);
  /** Cocoon picture of foe s, hanging and swinging from its own threads. */
  const hang=(A,key,s,a,o={})=>{const c=A.ctx,x=A.X([258,343,250,340,254,346][s.row*2+s.col]),y=A.Y(-40);c.save();c.translate(x,y);c.rotate((swing(A,s)+(o.rot||0))*Math.PI/180);c.translate(-x,-y);A.full(key,s.row*2+s.col,a,{slot:s.slot,...o});c.restore();};
  return {
   floor(A){
    const t=A.age,H=A.H,k=A.k,l=k(940,1200)*(1-k(5650,6050)),p=A.P('home',.1,-.1);A.dot(p.x,p.y,3.6*H,'#2f8a24',.55*l,'lighter');
    A.full('cage',0,l*(.86+.14*Math.sin(t/90)*Math.sin(t/37))*(1-.45*k(B2,H1))*(1-.45*k(B3,B3+400)*(1-k(H3,H3+300))));
   },
   mid(A){
    const t=A.age,H=A.H,k=A.k,up=lift(A);river(A,false);
    const cr=k(H3-300,H3-120),e=k(B3-40,B3+420)*(1-k(H3-10,H3+50)),sq=t<H2?0:Math.exp(-(t-H2)/170),q=(t-H2)/1000;
    // the cocoons tighten once (first hit), then breathe faster and faster until they burst
    const pu=Math.max(sq,Math.pow(.5+.5*Math.sin(t<H2?t/170:5+q*14+q*q*26),2)*(.55+.45*k(H2,H3,'linear'))),sh=(t>H2?1:0)*Math.sin(t/16)*(sq*.05+cr*.035);
    for(let r=0;r<3;r++)A.L.forEach((s,i)=>{
     if(s.row!==r)return;const cut=k(B3-40+r*70+s.col*40,B3+520+r*70+s.col*40);
     if(t>860&&t<6050){
      const h=k(H1+r*130,H1+260+r*130)*(1-k(B3,B3+300)),af=k(H3+20,H3+160)*(1-k(5600,6000)),y=s.y-.62*up*H,vis=1-k(B3+330+r*70,B3+540+r*70)*(1-k(H3-10,H3+30)),o={rot:Math.sin(t/45+i*2)*4*h+af*8,s:1-.14*up};
      climb(A,s,false);if(vis>0){A.unit(i,s.x,y,{...o,a:vis});A.unit(i,s.x,y,{...o,map:TOXIC,key:'toxic',keep:.45,a:Math.max(af*.42,h*.7)*vis});}
     }
     if(e>0){
      const clip=(c,h)=>{c.beginPath();c.rect(-2000,-3000,4000,3000+(-.5+cut)*h);c.clip();},o={clip,dx:sh};
      A.dot(s.x,s.y-.75*H,1.5*H,'#4a9a24',e*cut*(.12+.55*pu),'lighter');
      hang(A,'cocoon',s,e*(1-cr),o);hang(A,'open',s,e*cr,o);
      // light and the foe's shadow inside the silk
      const gx=s.x+sh*H,gy=s.y-.80*H,g=e*k(B3+420,B3+700)*(1-cr);A.dot(gx,gy+.12*H,.74*H,'#63c81e',g*(.55+.35*pu),'multiply');A.dot(gx,gy+.12*H,.62*H*(.9+.15*pu),'#4fb81a',g*(.22+.46*pu),'lighter');A.unit(i,gx,s.y-.60*H,{s:.72,map:SHADE,key:'shade',a:.5*g*(.35+.65*pu)});
     }
     climb(A,s,true);
     // after the blast glowing grubs still cling to the foe, blink and go out
     const g=k(H3+80,H3+320)*(1-k(5650,6050));
     if(g>0){A.dot(s.x,s.y-.45*H,1.1*H,'#3f8a1e',g*(.35+.15*Math.sin(t/120+i)),'lighter');for(let j=0;j<16;j++){const b=.5+.5*Math.sin(t/(70+60*A.r(j,i))+j*2),x=s.x+(A.r(j,20+i)-.5)*.95*H+Math.sin(t/260+j)*.03*H,y=s.y-(.05+A.r(j,40+i))*H;A.dot(x,y,.09*H,'#5ab02a',g*(.2+.4*b),'lighter');A.dot(x,y,.030*H,'#c4dc7a',g*b);}}
    });
   },
   over(A){
    const t=A.age,H=A.H,k=A.k,L=A.L;if(!L.length)return;river(A,true);
    A.full('near',0,k(B2+300,B2+480)*(1-k(B3-300,B3-60)),{dx:-.5+k(B2+300,B3,'linear')});
    // the burst: beetles shoot out of every cocoon, then find their way back to the cage
    const put=A.sheet('fly');
    if(put&&t>H3-10&&t<OUT+100){
     const P=A.P('home',.05,-.12),n=A.low?14:24,pos=(s,j,t)=>{
      const d=(t-H3)/1000,a=(j+A.r(j,s.n+3))/n*TAU,R=(.5+1.9*A.r(j,s.n+9))*H*(1-Math.exp(-d*5.5)),b=Math.max(0,Math.min(1,(t-H3-260-420*A.r(j,s.n+13))/620)),q=b*b*(3-2*b),w=.16*H*Math.sin(t/110+j*2)*Math.min(1,d*3);
      const x=s.x+Math.cos(a)*R+w,y=s.y-.75*H+Math.sin(a)*R*.95-.25*H*d+w*.6;return [x+(P.x-x)*q,y+(P.y-y)*q-Math.sin(q*Math.PI)*(.3+.5*A.r(j,5))*H,b];};
     L.forEach(s=>{for(let j=0;j<n;j++){const [x,y,b]=pos(s,j,t);if(b>=1)continue;const [x2,y2]=pos(s,j,t+16),big=A.r(j,s.n+17);beetle(A,put,j+s.n*37,x,y,Math.atan2(y2-y,x2-x),(48+70*big*big)*k(H3-10,H3+90)*(1-.55*b),38);}});
    }
    if(t>H3-10&&t<H3+420)A.full('near',0,k(H3-10,H3+70)*(1-k(H3+160,H3+420)),{s:.8+.7*k(H3-10,H3+260,'out'),slot:1});
    A.part({at:980,ms:4200,n:110,ref:'home',dx:.4,dy:-.2,box:[3.6,5.6],kind:'dot',col:['#a8f04a','#5ac83a','#c4dc7a'],ang:-90,spread:70,v:[.2,.9],size:[.010,.030],life:[700,1600],sway:.5},1);
    A.part({at:H2,ms:120,n:70,ref:'foes',dy:-.6,box:[2.2,4.2],kind:'dot',col:['#a8f04a','#c8cc94'],ang:-90,spread:180,v:[.6,2.2],g:3,size:[.010,.03],life:[300,700]},2);
    A.part({at:H3,ms:90,n:90,ref:'foes',dy:-.7,box:[1.9,3.8],kind:'shard',col:['#c0a478','#8e7050','#6a4c3c','#c8b080'],ang:-90,spread:180,v:[2,7],g:6,size:[.03,.085],life:[600,1300]},3);
    A.part({at:H3,ms:120,n:170,ref:'foes',dy:-.6,box:[2.2,4.2],kind:'dot',col:['#a8f04a','#5ac83a','#c4dc7a'],ang:-90,spread:180,v:[1,6],g:3,size:[.014,.05],life:[500,1300]},4);
    // shreds of silk float down
    const f=k(H3+120,H3+400)*(1-k(5700,6100));
    if(f>0){
     const c=A.ctx;c.save();c.lineCap='round';
     for(let j=0;j<64;j++){
      const u=(t-H3)/(1500+900*A.r(j,1))+A.r(j,2)*.35,x=800+(-.6+3*A.r(j,3))*H+Math.sin(t/300+j)*.16*H,y=435+(-3.6+6.4*u*(.6+.4*A.r(j,4))+2.6*(A.r(j,5)-.5))*H,l=(.10+.26*A.r(j,6))*H,w=Math.sin(t/240+j*1.7);
      c.globalAlpha=f*(.35+.5*A.r(j,7));c.strokeStyle=j%3?'#c8c6a4':'#a4d85a';c.lineWidth=.6+1.6*A.r(j,8);c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+l*.5*w,y-l*.35,x-l*.5*w,y-l*.7,x+l*.3*Math.cos(t/200+j),y-l);c.stroke();
     }
     c.restore();
    }
   }
  };
 })();

 // Vạn Tượng: a sea of clouds, peaks lift the foes, mountains come down from the sky; seen from far the foes stand tiny on the
 // summits until the whole range breaks apart.
 const vanTuong=(()=>{
  const B2=1650,B3=2650,H2=3250,B4=3700,H3=4820;
  const STONE=[[0,'#08141c'],[.35,'#1e4a50'],[.65,'#5a8a78'],[1,'#dcc890']];
  const TALL=[.66,.84,.53,.69,.375,.50],PEAK=[[262,470,2.2],[330,430,2.9],[222,590,1.5],[372,560,2.6],[268,730,1.3],[352,740,1.7]]; // per row*2+column
  const top=(A,j)=>({x:A.X(PEAK[j][0]),y:A.Y(PEAK[j][1]-PEAK[j][2]*74.3)});
  return {
   floor(A){
    const t=A.age,H=A.H,k=A.k,m=k(950,1500)*(1-k(5500,5950));A.dot(A.X(300),A.Y(150),3.6*H,'#2a5a86',.5*m,'lighter');A.dot(A.X(90),A.Y(250),2.6*H,'#c08a40',.34*m,'lighter');
    A.full('sea',0,m,{dx:.18*Math.sin(t/1400),dy:.35*(1-k(950,1500))});
   },
   mid(A){
    const t=A.age,H=A.H,k=A.k,m=k(B2-80,B2+120)*(1-k(B4+60,B4+260)),far=k(B4+160,B4+420,'out'),on=t>860&&t<6000;
    if(on&&far<1)for(let r=0;r<3;r++){
     const sq=k(H2-20,H2+60)*(1-k(H2+260,H2+420)),stone=k(H2,H2+200);
     A.L.forEach((s,i)=>{
      if(s.row!==r)return;const j=r*2+s.col,t0=B2+(2-r)*110+s.col*60,u=k(t0,t0+430,'back')*(1-k(B4-60,B4+240,'in2')),y=s.y-TALL[j]*127.4*u*(m>0?1:0),o={sy:1-.22*sq,sx:1+.12*sq};
      A.full('peak',j,m*(1-far),{dy:2.6*(1-u),slot:j});A.unit(i,s.x,y,{...o,rot:u>0&&u<1?6*Math.sin(t/40):0,a:1-far});A.unit(i,s.x,y,{...o,map:STONE,key:'stone',keep:.35,a:.75*stone*(1-far)});
     });
     A.full('fog',r,m*(1-far),{dx:.22*Math.sin(t/900+r*2),slot:r});
    }
    if(far>0){
     const strain=k(H3-420,H3),br=k(H3-10,H3+40),sh=Math.sin(t/13)*.05*strain*(1-br);
     A.full('range',0,far*(1-br),{dy:1.4*(1-far),dx:sh});A.full('range-glow',0,far*strain*(1-br)*(.55+.45*Math.sin(t/38)),{dy:1.4*(1-far),dx:sh});
     if(on)A.L.forEach((s,i)=>{
      const p=top(A,s.row*2+s.col),x=p.x+sh*H,y=p.y+1.4*(1-far)*H,u=k(H3+i*22,H3+520+i*22,'linear'),g=u*u*(3-2*u),X=x+(s.x-x)*g,Y=y+(s.y-y)*u*u-2.52*H*u*(1-u),land=(t-H3-520-i*22)/240,q=land>0&&land<1?Math.sin(land*Math.PI)*.16*(1-land):0;
      A.unit(i,X,Y,{s:.58+.42*g,a:far,rot:u<=0?5*Math.sin(t/160+i):u<1?(1-u)*200*Math.sin(u*3.1)*(i%2?1:-1):0,sy:1-q,sx:1+q*.7});if(u>=1)A.unit(i,s.x,s.y,{map:STONE,key:'stone',keep:.35,a:.6*(1-k(5600,6000)),sy:1-q,sx:1+q*.7});
     });
     A.full('fog',2,far*(1-k(5300,5800))*.95,{dy:.55+.5*br,dx:.3+.2*Math.sin(t/900),slot:2});A.full('fog',1,far*(1-k(5200,5700))*.75,{dy:.2,dx:-.2+.2*Math.sin(t/1100),slot:1});
    }
   },
   over(A){
    const t=A.age,H=A.H,k=A.k,d=k(B3,H2,'in2'),o=k(B3,B3+80)*(1-k(B4-40,B4+260));
    if(o>0)A.full('sky',0,o,{dy:-6.6*(1-d)+(t>H2?-.10*Math.exp(-(t-H2)/90):0)-5.5*k(B4-60,B4+300,'in2')});
    // where the points strike, dust rolls away
    const w=(t-H2)/620;if(w>0&&w<1)for(let j=0;j<16;j++){const e=1-(1-w)**3,a=A.r(j,1)*TAU,s=j%2?[232,520]:[318,598];A.dot(A.X(s[0])+Math.cos(a)*1.5*H*e,A.Y(s[1])+Math.sin(a)*.5*H*e,(.3+.4*A.r(j,4))*H*(.5+.8*e),j%3?'#7a6a58':'#b08a50',(1-w)**1.4*.5);}
    A.part({at:B2,ms:700,n:80,ref:'foes',dy:.6,box:[2.8,4.6],kind:'shard',col:['#1c5a60','#7a5c38','#c89a40'],ang:-90,spread:70,v:[2,6],g:8,size:[.03,.09],life:[500,1000]},1);
    A.part({at:H2-10,ms:80,n:130,ref:'foes',dy:-.5,box:[2.6,4.2],kind:'shard',col:['#1c5a60','#2a6a62','#c89a40','#7a5c38'],ang:-90,spread:180,v:[2,7],g:8,size:[.03,.10],life:[500,1100]},2);
    // the range breaks: dust billows, boulders and gold rain down
    const b=(t-H3)/900;
    if(b>0&&b<1)for(let j=0;j<30;j++){const q=PEAK[j%6],e=1-(1-b)**3,a=A.r(j,1)*TAU;A.dot(A.X(q[0])+Math.cos(a)*(.3+1.9*A.r(j,2))*H*e,A.Y(q[1]-q[2]*74.3*A.r(j,3))+Math.sin(a)*(.2+A.r(j,2))*H*e-.3*H*b,(.35+.75*A.r(j,4))*H*(.5+.8*e),j%3?'#7a6a58':'#b08a50',(1-b)**1.4*.62);}
    if(t>H3&&t<H3+1600)for(let j=0;j<78;j++){
     const u=(t-H3-A.r(j,1)*70)/1000;if(u<=0||u>1.5)continue;const q=PEAK[j%6],a=-.75+2.5*A.r(j,4),v=(2.2+4.2*A.r(j,5))*H,y=A.Y(q[1]-q[2]*74.3*A.r(j,3))-Math.cos(a)*v*u+6.2*H*u*u;if(y>A.Y(300+430*A.r(j,7))&&u>.45)continue;
     A.spr('rock',j%8,A.X(q[0]+(A.r(j,2)-.5)*50)+Math.sin(a)*v*u,y,.22+.95*A.r(j,6)**2.2,{rot:(A.r(j,8)-.5)*900*u,a:1-k(H3+1000,H3+1400)});
    }
    A.part({at:H3,ms:90,n:170,ref:'foes',dy:-1.4,box:[2.6,4.4],kind:'shard',col:['#1c5a60','#2a7a6a','#c89a40','#7a5c38'],ang:-90,spread:180,v:[2,8],g:8,size:[.03,.11],life:[600,1400]},4);
    A.part({at:H3+40,ms:500,n:150,ref:'foes',dy:-1.6,box:[4.6,5],kind:'dot',col:['#e8c070','#f0d8a0','#c8923a'],ang:90,spread:60,v:[.1,.9],g:.5,size:[.010,.034],life:[700,1500],sway:.4},5);
    A.part({at:H3+520,ms:140,n:110,ref:'foes',dy:.05,box:[2.4,3.4],kind:'dot',col:['#8aa0b0','#c0a880','#5a7a98'],ang:-90,spread:150,v:[.6,2.4],g:2,size:[.03,.09],life:[300,700]},6);
    A.part({at:1100,ms:3800,n:70,ref:'foes',dx:-1,box:[5,5],kind:'dot',col:['#e8c070','#f0d8a0'],ang:-90,spread:60,v:[.1,.6],size:[.010,.026],life:[900,1900],sway:.4},3);
   }
  };
 })();
 // Hỏa Tinh Lân: a sweep round the whole field, an uppercut with black claw strokes, the leap, the dive that raises a pillar
 // of fire, embers. Clips f/b/o/vb/vo/g: floor, behind and in front of the foes, the leap behind and in front of him, glow.
 const hoaTinhLan=(()=>{
  const H1=2160,H2=3300,FIST=[146,116];
  const T={f:[1160,1227,1330,1430,1580,1730,1880,2000,2134,2267,2401,2535,2668,2800,2950,3073,3207,3341,3474,3590,3740,3890,4040,4190,4307,4440,4573,4707,4840,4974,-5107],b:[1127,1160,1194,1227,1261,1280,1330,1380,1430,1480,1530,1580,1630,1680,1730,-1780,2034,2067,2100,2134,2167,2201,2234,2267,2301,2334,2368,2401,2468,2535,2601,2668,2750,-2800,3274,3307,3341,3374,3407,3441,3474,3508,3540,3590,3640,3690,3740,3790,3840,3890,3940,3990,4040,4090,4140,4190,4240,4307,4440,4573,4707,4840,-4974],o:[1027,1060,1094,1127,1160,1194,1227,1261,1280,1330,1380,1430,1480,1530,1580,1630,-1680,1967,2000,2034,2067,2100,2134,2167,2201,2234,2267,2301,2334,2368,2401,2468,2535,2601,2668,-2750,3274,3307,3341,3374,3407,3441,3474,3508,3540,3590,3640,3690,3740,3790,3840,3890,3940,3990,4040,4090,4140,4190,4240,4307,4440,4573,4707,4840,-4974],vb:[2000,2034,2067,2100,2134,2167,2201,2234,2267,2301,2334,2368,2401,2434,2468,2501,2535,2568,2601,2635,2668,2700,2750,2800,2850,2900,2950,3000,3040,3073,3107,3140,3174,3207,3240,3274,3307,3341,3374,3407,3441,3474,3508,-3540],vo:[2000,2034,2067,2100,2134,2167,2201,2234,2267,2301,2334,2368,2401,2434,2468,2501,2535,2568,2601,2635,2668,2700,2750,2800,2850,2900,2950,3000,3040,3073,3107,3140,3174,3207,-3240],g:[1027,1060,1094,1127,1160,1194,1227,1261,1280,1330,1380,1430,1480,1530,1580,1630,1680,1730,1780,1830,1880,1900,1933,1967,2000,2034,2067,2100,2134,2167,2201,2234,2267,2301,2334,2368,2401,2468,2535,2601,2668,2750,2800,2850,2900,2950,3000,3040,3073,3107,3140,3174,3207,3240,3274,3307,3341,3374,3407,3441,3474,3508,3540,3590,3640,3690,3740,3790,3840,3890,3940,3990,4040,4090,4140,4190,4240,4307,4440,4573,4707,4840,-4974]}; // khung: start of every picture in ms; a negative time means nothing is painted from then on
  const PART={vb:0.6145,vo:0.5611}; // these two pictures hold only a part of the painting: their share of its height
  const AMBER=[[0,'#0c0505'],[.4,'#4a150c'],[.7,'#c04a16'],[1,'#ffc060']],COAL=[[0,'#0a0404'],[.45,'#1c0a08'],[.68,'#6a160a'],[.88,'#c8440c'],[1,'#ffb84a']];
  const show=(A,k)=>{const L=T[k];let n=-1,on=false;for(const v of L){if(Math.abs(v)>A.age)break;on=v>=0;if(on)n++;}if(on)A.full(k,n,1,{s:PART[k]||1});};
  const glow=A=>{const c=A.ctx;c.save();c.globalCompositeOperation='lighter';show(A,'g');c.restore();};
  /** One spark: a needle of dark orange with a gold core, head forward. Everything in css px of the painting. */
  const needle=(A,x,y,ang,l,w,cols)=>{const c=A.ctx,q=1/.92414;c.save();c.translate(A.X(x),A.Y(y));c.rotate(ang);c.scale(q,q);for(const [col,z,o] of [[cols[0],1,0],[cols[1],.5,w*.12]]){c.fillStyle=col;c.beginPath();c.moveTo(-l/2,o);c.quadraticCurveTo(l*.22,-w*z*1.1+o,l/2,o);c.quadraticCurveTo(l*.22,w*z*1.1+o,-l/2,o);c.fill();}c.restore();};
  const RED=['#f4500a','#ffb040'];
  const sparks=(A,t0,n,seed,[x0,y0,x1,y1],ang,spread,v,life,o={})=>{
   const t=A.age-t0,ms=o.ms||80,drag=o.drag??2.2,g=o.g||0,L=o.l||.045,W=o.w||[1.2,3.2],N=A.low?Math.ceil(n*.6):n;if(t<=0||t>ms+life[1])return;
   for(let i=0;i<N;i++){const r=q=>A.r(i,seed+q),q=(t-r(1)*ms)/1000,lf=(life[0]+(life[1]-life[0])*r(2))/1000;if(q<=0||q>=lf)continue;
    const a=(ang+(r(3)+r(4)+r(5)-1.5)*2*spread)*Math.PI/180,s=v[0]+(v[1]-v[0])*r(6),e=(1-Math.exp(-drag*q))/drag,d=Math.exp(-drag*q),vx=Math.cos(a)*s*d,vy=Math.sin(a)*s*d+g*q,w=(W[0]+(W[1]-W[0])*r(7));
    needle(A,x0+(x1-x0)*r(8)+Math.cos(a)*s*e+(o.sway||0)*Math.sin(q*5+r(9)*6),y0+(y1-y0)*r(10)+Math.sin(a)*s*e+.5*g*q*q,Math.atan2(vy,vx),Math.max(3.2*w,Math.hypot(vx,vy)*L+3),w*(1-q/lf)**.6,o.cols||RED);}
  };
  /** Feet, lean and squash of struck foe s: swept, thrown by the uppercut, landing, thrown again by the pillar, landing. */
  const pose=(A,s)=>{
   const t=A.age,k=A.k,H=A.H,i=s.n,jolt=(a,m)=>{const d=t-a;return d>0&&d<260?Math.sin(d/13+i*2)*m*(1-d/260):0;};
   const w=1180+(s.col?0:90)+s.row*24,g=H1+s.row*22+s.col*16,h=H2+s.row*20,a=k(w,w+90,'out')*(1-k(w+230,w+520)),b=k(g,g+150,'out')*(1-k(2560,2860,'in2')),c=k(h,h+170,'out')*(1-k(3860,4140,'in2'));
   const land=k(2850,2900)*(1-k(2900,3020))+k(4130,4180)*(1-k(4180,4330)),air=c>.4?Math.sin(t/150+i*1.7)*.045:0;
   return {x:s.x+(.20*a+.10*b+jolt(w,.03)+jolt(g,.05)+jolt(h,.05))*H,y:s.y-((.34+.08*s.col)*b+(.32+.14*s.col+.10*(s.row%2)+air)*c)*H,rot:12*a+(s.col?14:22)*b+(s.col?24:-16)*c+c*Math.sin(t/210+i)*5,sx:1+.10*land,sy:1-.13*land,burn:k(w,w+60),coal:k(g,g+60)};
  };
  return {
   floor(A){show(A,'f');},
   mid(A){
    const t=A.age;show(A,'b');show(A,'vb');if(t<=860||t>=5240)return;
    A.L.forEach((s,i)=>{const p=pose(A,s),q={rot:p.rot,sx:p.sx,sy:p.sy},out=1-A.k(4720+i*30,5180);
     if(p.coal<1||out<1)A.unit(i,p.x,p.y,q);if(p.burn>0&&p.coal<1)A.unit(i,p.x,p.y,{...q,map:AMBER,key:'am',a:.62*p.burn});if(p.coal>0)A.unit(i,p.x,p.y,{...q,map:COAL,key:'coal',a:p.coal*out*(.93+.05*Math.sin(t/90+i))});});
   },
   over(A){
    const t=A.age;show(A,'o');show(A,'vo');glow(A);
    if(t>820&&t<1160){const p=A.P('home',0,0),c=A.ctx;c.save();c.translate(p.x-A.X(128),p.y-A.Y(486));sparks(A,820,34,2,[20,360,200,520],20,85,[60,160],[160,330],{w:[1,2.6],ms:220});c.restore();}
    sparks(A,1120,34,40,[230,380,390,610],10,75,[180,520],[260,620],{w:[1,3],g:300,ms:240});
    sparks(A,2010,34,80,[116,470,194,520],-90,36,[260,900],[260,560],{w:[1.1,3],g:300,ms:110});sparks(A,2100,34,120,[112,190,180,430],-90,22,[80,320],[300,620],{w:[.9,2.4],ms:420});
    sparks(A,H1+5,54,160,[210,300,400,640],-58,32,[260,760],[300,760],{w:[1.1,3.2],g:520,ms:160});
    sparks(A,2400,48,200,[104,128,184,208],0,200,[260,620],[260,620],{w:[1,3],ms:70,drag:3});
    // he draws the fire back into his fist before the dive
    if(t>2560&&t<3230)for(let j=0;j<46;j++){const r=q=>A.r(j,240+q),v=(t-2560-340*r(1))/(200+130*r(2));if(v<=0||v>=1)continue;const a=6.28*r(3)+v*.9,R=(90+80*r(4))*(1-v**1.7)+14;needle(A,FIST[0]+R*Math.cos(a),FIST[1]+R*Math.sin(a),a,8+30*v,1.2+1.6*v,RED);}
    sparks(A,H2-20,26,280,[125,470,175,486],-90,60,[160,460],[220,460],{w:[1,2.6],g:300,ms:70});sparks(A,H2-10,40,320,[140,470,196,490],-90,62,[260,900],[260,560],{w:[1.2,3.2],g:900,ms:60});
    sparks(A,H2,70,360,[190,560,410,740],-90,17,[520,1500],[420,900],{l:.036,w:[1.1,3.2],ms:520,drag:1.2});
    sparks(A,3900,100,400,[200,250,400,690],-90,16,[40,170],[600,1100],{l:.05,w:[.8,2.2],ms:800,drag:.3,sway:6,cols:['#ff7a1c','#ffc860']});
   }
  };
 })();
 // Thanh Ngưu Mục Đồng: he plays, and rice comes up wherever the tune gets to; it turns gold in one wave across the field,
 // bows, and its grain flies into everyone who stands in it. A heal: nobody is thrown, nothing explodes, nothing flashes.
 const muaVang=(()=>{
  const GROW=640,GOLD=1820,H1=2700,H2=3220,SOW=3500,OUT=3650,END=4500;
  const DIM=['#e8a83c','#c8822a','#f0c050'];
  /** Every clump of the field, back to front: x, y, height in bodies, when it sprouts, ripens and is cut. */
  const field=A=>{
   const p=A.L[0]?.u&&A.L;if(!p)return [];if(A.L.field)return A.L.field;
   const [x0,x1]=A.view,o=A.P('home',0,0),own=A.L.reduce((a,s)=>a+s.x,0)/A.L.length,L=[],dy=A.low?52:46,dx=A.low?70:62,reach=A.wide?560:400;let n=0;
   for(let r=0,y=292;y<905;r++,y+=dy)for(let x=x0-20-(r%2)*dx/2;x<x1+30;x+=dx){
    const j=n++,X=x+(A.r(j,1)-.5)*30,Y=y+(A.r(j,2)-.5)*18,off=Math.max(0,X-own-70)/reach;if(off>1.05)continue;
    const d=Math.hypot(X-o.x,(Y-o.y)*1.3),near=Math.min(...A.L.map(s=>Math.hypot(X-s.x,(Y-s.y)*1.2)));
    L.push({x:X,y:Y,h:.74+.24*A.r(j,3)+.12*(y-292)/610,a:1-.80*Math.min(1,off),flip:A.r(j,4)>.5,grow:GROW+d*1.15+130*A.r(j,5),gold:GOLD+(X-x0)*(A.wide?.62:.95)+90*A.r(j,6),cut:(near<78?H1-150:H2-210+Math.min(260,near-78))+170*A.r(j,7),gone:OUT+(1-Math.min(1,Math.abs(X-own)/420))*380+160*A.r(j,8),p:A.r(j,9)*6.3});
   }
   return A.L.field=L.sort((a,b)=>a.y-b.y);
  };
  /** Which picture a clump shows, how tall it stands and how far it leans. */
  const state=(A,c)=>{
   const t=A.age,u=(t-c.grow)/760;if(u<=0||t>=c.gone+420)return null;
   const g=(t-c.gold)/430,cut=A.k(c.cut,c.cut+150),e=1-(1-Math.min(1,u))**3;
   const fr=u<.2?0:u<.34?1:u<.46?2:g<=0?(u<.9?3:4):cut>.5?11:Math.min(10,4+Math.floor(Math.min(1,g)*6.99));
   const gust=Math.exp(-(((t-c.gold-240)/190)**2)),bow=A.k(c.gold+260,c.gold+620)*(1-cut);
   return {fr,s:fr<3?.72+.5*e:.45+.55*A.k(c.grow+330,c.grow+860,'out'),ang:.045*Math.sin(t/430+c.p+c.x*.012)+.20*gust+.05*bow+.16*A.k(c.cut,c.cut+260,'out')*(1-A.k(c.cut+260,c.cut+900)),sy:1-.05*bow-.10*cut,a:Math.min(1,u*5)*(1-A.k(c.gone,c.gone+420))};
  };
  const clump=(A,c,x,y,h,a)=>{const q=state(A,c);if(q)A.spr('rice',q.fr,x,y,h*q.s*1.62,{a:a*q.a,rot:q.ang*57.3,sy:q.sy,flip:c.flip,slot:q.fr});};
  /** One grain on its way into the chest of s: up out of the rice, over, and in. */
  const feed=(A,put,s,j,t0,ms,spread,size)=>{
   const r=q=>A.r(j,q+s.n*13),v=(A.age-t0-r(1)*ms*.62)/(330+220*r(2));if(v<=0||v>=1)return;
   const H=A.H,x0=s.x+(r(3)-.5)*spread*2*H,y0=s.y-(.25+.6*r(4))*H+(r(5)-.5)*.9*H,x2=s.x+(r(6)-.5)*.16*H,y2=s.y-(.44+.16*r(7))*s.h,x1=(x0+x2)/2+(x0-x2)*.55,y1=Math.min(y0,y2)-(.5+.8*r(8))*H,u=v*v*(1.6-.6*v),w=1-u;
   const x=w*w*x0+2*w*u*x1+u*u*x2,y=w*w*y0+2*w*u*y1+u*u*y2,vx=2*w*(x1-x0)+2*u*(x2-x1),vy=2*w*(y1-y0)+2*u*(y2-y1),a=Math.min(1,v*7)*Math.min(1,(1-v)*6);
   if(j%2)A.dot(x,y,.13*H,'#c87c1e',.5*a,'lighter');A.ctx.save();A.ctx.globalAlpha*=a;put(Math.floor(r(9)*8),x,y,size*(.8+.5*r(10))*(1-.35*u),Math.atan2(vy,vx));A.ctx.restore();
  };
  return {
   floor(A){
    const t=A.age,H=A.H,k=A.k,o=A.P('home',0,0),on=k(120,700)*(1-k(OUT+100,END));if(on<=0)return;
    const own=A.L.reduce((a,s)=>[a[0]+s.x/A.L.length,a[1]+s.y/A.L.length],[0,0]);
    A.dot(own[0],own[1],4.6*H,'#5a3210',.62*on,'lighter');A.dot(own[0]+.6*H,own[1]-.2*H,4.2*H,'#8a5410',.55*k(GOLD,GOLD+700)*(1-k(H2,OUT+300)),'lighter');
    // the tune: three rings of brown-amber light run out over the ground
    for(const [t0,ms] of [[260,900],[640,960],[1060,1040]]){const u=(t-t0)/ms;if(u>0&&u<1)A.spr('wave',u*6.9,o.x,o.y+.10*H,(.32+1.75*(1-(1-u)**2)),{a:.9*(1-u*u),slot:'w'+t0});}
    // a soft dark pool under every clump and behind every hero keeps the rows apart and the heroes readable
    let i=0;const men=A.friends().sort((a,b)=>a.y-b.y),shade=k(900,1700)*(1-k(OUT,END-200)),dark=s=>A.dot(s.x,s.y-.46*s.h,.98*s.h,'#0c0803',.80*shade);
    for(const c of field(A)){while(i<men.length&&men[i].y<c.y)dark(men[i++]);const q=state(A,c);if(!q)continue;if(q.fr>2)A.dot(c.x,c.y-.10*H,.62*H,'#070804',.62*q.a*c.a);clump(A,c,c.x,c.y,c.h,c.a);}
    while(i<men.length)dark(men[i++]);
   },
   over(A){
    const t=A.age,H=A.H,k=A.k,put=A.sheet('grain'),o=A.P('home',.2,-.78);
    if(t<H2)for(const s of A.L)s.ma=(s.ma||0)||(s.u.statuses||[]).some(q=>q.type==='ma');
    // rice in front of everyone's feet, so they stand in the field and not on it (on a wide screen the rows overlap: only the front one)
    A.L.forEach((s,i)=>{if(A.L.some(q=>q!==s&&q.y>s.y&&q.y-s.y<1.2*q.h&&Math.abs(q.x-s.x)<.8*q.h))return;const F=field(A);for(let j=0;j<3;j++){const c=F[(i*17+j*7)%F.length];if(c)clump(A,{...c,x:s.x,grow:GROW+140*j+Math.hypot(s.x-o.x,s.y-o.y)*1.1,gold:GOLD+180+110*j+40*i,cut:H2-120+50*j,gone:OUT+260},s.x+(j-1)*.34*s.h,s.y+(.12+.05*(j%2))*s.h,.36+.05*(j%2),1);}});
    // the nearest row, cut by the lower edge of the screen
    const [x0,x1]=A.view,own=A.L.reduce((a,s)=>a+s.x,0)/A.L.length;for(let j=0;j<8;j++){const x=x0+(x1-x0)*(j+.5)/8;if(Math.abs(x-own)>330)continue;clump(A,{x,flip:j%2>0,grow:GROW+420+60*j,gold:GOLD+90+75*j,cut:H1-60,gone:OUT+120,p:j*1.7},x,900+10*(j%3),1.25+.14*(j%3),.96);}
    // notes of light leave the flute
    A.part({at:180,ms:2000,n:46,ref:'home',dx:.2,dy:-.78,box:[.2,.14],kind:'dot',col:DIM,ang:-35,spread:80,v:[.5,1.5],drag:.8,sway:.5,size:[.014,.034],life:[600,1200]},1);
    // the gold wave shakes a little chaff loose
    A.part({at:GOLD+150,ms:1000,n:60,ref:'foes',dx:.4,dy:-.5,box:[4.6,5.6],kind:'dot',col:DIM,ang:-60,spread:70,v:[.2,.9],size:[.012,.030],life:[500,1000],sway:.3},2);
    if(put)for(const s of A.L){
     const n=A.low?22:32,g=k(H1-170,H1+30)*(1-k(H1+180,H1+620)),g2=k(H2-160,H2+30)*(1-k(H2+160,H2+560))*(s.ma?1:.35);
     A.dot(s.x,s.y-.5*s.h,1.0*H,'#8a4a10',.46*g+.42*g2,'lighter');
     for(let j=0;j<n;j++)feed(A,put,s,j,H1-560,560,1.35,.115);
     for(let j=0;j<(s.ma?n+8:8);j++)feed(A,put,s,j+60,H2-460,470,s.ma?.8:1.1,s.ma?.13:.105);
    }
    // afterwards: loose grain and straw drift down over the stubble
    A.part({at:H1-60,ms:900,n:A.low?36:54,ref:'foes',dx:.5,dy:-1.3,box:[4.8,5.4],kind:'sprite',vfx:'vfx-ult-grain',ang:70,spread:60,v:[.25,.8],g:.35,size:[.045,.075],life:[900,1700],sway:.5,spin:5},3);
    A.part({at:H2,ms:900,n:26,ref:'foes',dx:.4,dy:-1.0,box:[4.6,5.2],kind:'streak',col:['#b8862e','#8a6420'],ang:30,spread:60,v:[.2,.6],g:.3,len:9,stretch:.5,size:[.014,.022],life:[700,1300],sway:.4},4);
   }
  };
 })();
 // Hồi Khắc Tiên Sinh (27/12/2026): the clock on his back winds up behind him, tips over and lies down under the whole team, its
 // hands racing backwards; every teammate's bronze shadow of a round ago walks back into the body (first beat: the heal); the
 // hands stop dead at XII, the scratches close (second beat: the newest debuff is gone) and the dial folds into a ring of bronze
 // dust; a small second hand then runs one lap round every pair of feet. No cracked ground, no blast, nothing near white.
 const vanKhac=(()=>{
  const TILT=1080,LAID=1640,SPIN=1300,BACK=1750,H1=2900,H2=3500,FOLD=3640,DUST=3860,END=4950,SQ=.66;
  const OLD=[[0,'#170604'],[.35,'#5e2110'],[.65,'#b8661f'],[1,'#eab464']];
  /** Degrees the minute hand has turned (backwards on screen): three clicks of the key, then a race that stops at XII; the hour hand
   *  goes back a quarter of the dial with it, from III, so both point at XII when the clock strikes. */
  const hand=A=>{
   const t=A.age,k=A.k,click=26*(k(380,460,'out')+k(640,720,'out')+k(900,980,'out')),u=k(SPIN,H2,'linear'),race=1002*(u<.55?.5*Math.pow(u/.55,2)*.9:.45+.55*(1-Math.pow(1-(u-.55)/.45,2)));
   return -(click+race);
  };
  /** The dial lying (or standing: sq 1) at (x,y), radius r in canvas units. The enemy side is mirrored, a clock is not. */
  const clock=(A,x,y,r,sq,a,o={})=>{
   if(a<=.01||r<=2)return;const c=A.ctx,H=A.H,h=2*r*1.02/H,m=(c.getTransform?.()?.a??1)<0?-1:1,fr=Math.floor(A.age/115)%4,g=hand(A),still=A.age>H2-60;
   c.save();c.translate(x,y);c.scale(m,sq);c.rotate((o.rot||0)*Math.PI/180);
   A.spr('dial',fr,0,0,h,{a,slot:o.slot||'d'});
   A.spr('hands',still?3:1,0,0,h,{a,rot:90+g/12,slot:'hh'});A.spr('hands',still?2:0,0,0,h,{a,rot:g,slot:'mm'});
   c.restore();
  };
  const own=A=>A.L.reduce((a,s)=>[a[0]+s.x/A.L.length,a[1]+s.y/A.L.length],[0,0]);
  const small=(A,x,y,r,a,rot,ring)=>{if(a<=.01)return;const c=A.ctx,h=2*r*1.03/A.H,m=(c.getTransform?.()?.a??1)<0?-1:1;c.save();c.translate(x,y);c.scale(m,.34);A.dot(0,0,1.15*r,'#2a0a04',.62*a,'source-over');if(ring>0)A.spr('mini',Math.floor(A.age/115)%2,0,0,h,{a:a*ring});for(let i=0;i<2;i++)A.spr('mini',2,0,0,h,{a,rot});c.restore();};
  return {
   floor(A){
    const t=A.age,H=A.H,k=A.k,o=A.P('home',-.06,-.62),[ox,oy]=own(A),lay=k(TILT,LAID),on=k(300,620);
    const fold=k(FOLD,DUST,'in'),r0=1.42*H,R=(A.wide?3.0:2.75)*H,x=o.x+(ox-o.x)*lay,y=o.y+(oy+.02*H-o.y)*lay-Math.sin(Math.PI*lay)*.9*H,r=(r0+(R-r0)*lay)*(1-.93*fold),sq=1+(SQ-1)*lay;
    // warm dark ground, so the bronze lines are the brightest thing on the field
    A.dot(x,y,1.5*r,'#3a0c06',.75*on*(1-fold),'source-over');A.dot(x,y,1.25*r,'#8a3410',.36*on*(1-fold),'lighter');
    // the clicks of the key push the dial a little
    const kick=[380,640,900].reduce((a,b)=>a+(t>b?Math.exp(-(t-b)/90):0),0);
    clock(A,x,y,r*(1+.05*kick),sq,on*(1-.75*fold),{rot:-40*fold});
    // bronze dust runs out where the dial folded
    const u=(t-DUST+60)/640;if(u>0&&u<1)for(const [d,z] of [[0,1],[.18,.72]]){const v=u-d;if(v>0){const c=A.ctx;c.save();c.translate(ox,oy);c.scale(1,SQ);A.spr('wave',Math.min(5,v*6),0,0,2*R*z/A.H*(.8+.5*v),{a:(1-v)**.6});c.restore();}}
    // shadows of a round ago: ahead of the body, facing the foes, they walk backwards into it, one tick of the clock per step
    for(const s of A.L){
     if(t<BACK||t>H1+120)continue;const e=BACK+70*s.n;
     A.dot(s.x+.5*H,s.y-.5*s.h,1.2*s.h,'#120403',.45*k(BACK,BACK+260)*(1-k(H1-120,H1+100)));
     for(let j=3;j>=0;j--){
      const q=Math.max(0,Math.min(1,(t-e-j*70)/(H1-e-40))),n=6,step=(Math.floor(q*n)+(1-Math.pow(1-(q*n%1),4)))/n,d=1-Math.min(1,step),x=s.x+1.32*H*d,a=(.86-.2*j)*k(e+j*40,e+j*40+200)*(1-k(H1-10,H1+120));
      if(a>.02&&(j===0||d>.03))A.unit(s.n,x,s.y+.05*H*Math.abs(Math.sin(q*n*Math.PI))*-1,{map:OLD,key:'khac',a});
     }
    }
    // afterwards: a small second hand runs one lap forward round every pair of feet, then goes out
    for(const s of A.L){const b=DUST+90*s.n,v=k(b,b+840,'linear');if(v<=0)continue;small(A,s.x,s.y+.02*H,.62*s.h,k(b,b+140)*(1-k(b+800,b+1060)),360*(v*v*(3-2*v)),1);}
   },
   mid(){},
   over(A){
    const t=A.age,H=A.H,k=A.k,put=A.sheet('mote'),[ox,oy]=own(A),R=2.75*H;
    // dust and small wheels fall upwards and are drawn back into the rim while the hands race
    if(put&&t>SPIN&&t<FOLD+200){const n=A.low?54:96,al=k(SPIN,SPIN+350)*(1-k(H2,FOLD+160));for(let j=0;j<n;j++){
      const life=620+520*A.r(j,1),v=((t-SPIN)/life+A.r(j,2))%1,g=A.r(j,3)*6.283-(t-SPIN)*.0011,q=R*(1.02+(.62*A.r(j,4)-.2)*(1-v)),x=ox+Math.cos(g)*q,y=oy+Math.sin(g)*q*SQ+(1-v)*(.5+1.5*A.r(j,5))*H,a=al*Math.min(1,v*5)*Math.min(1,(1-v)*4);
      A.ctx.save();A.ctx.globalAlpha*=a;const w=A.r(j,6)<.22;put(w?j%3:3+j%5,x,y,(w?.13:.085)*(.7+.7*A.r(j,7)),w?-t*.004+j:-1.57+.5*(A.r(j,8)-.5));A.ctx.restore();}}
    // the scratches of the last rounds close, shorter and shorter, and are gone when the clock strikes
    for(const s of A.L){const b=H1+40+30*s.n,v=(t-b)/(H2-b+40);if(v<=0||v>=1)continue;A.spr('cut',Math.min(5,v*6),s.x+.04*s.h,s.y-.52*s.h,.74*s.h/H,{a:Math.min(1,v*9)});A.dot(s.x,s.y-.52*s.h,.6*s.h,'#b8501a',.30*Math.sin(Math.PI*v),'lighter');}
    // struck twelve: a warm ring of light climbs every body once
    for(const s of A.L){const v=(t-H2)/420;if(v>0&&v<1)A.dot(s.x,s.y-(.1+.95*v)*s.h,.55*s.h,'#e09a3a',.55*Math.sin(Math.PI*v),'lighter');}
    // what is left of the dial drifts up slowly
    if(put&&t>DUST-80&&t<END){const n=A.low?40:70;for(let j=0;j<n;j++){const b=DUST-80+420*A.r(j,11),v=(t-b)/(640+520*A.r(j,12));if(v<=0||v>=1)continue;const g=A.r(j,13)*6.283,q=R*(.25+.85*Math.sqrt(A.r(j,14))),x=ox+Math.cos(g)*q+.12*H*Math.sin(v*5+j),y=oy+Math.sin(g)*q*SQ-(.15+1.1*A.r(j,15))*H*v;
      A.ctx.save();A.ctx.globalAlpha*=Math.min(1,v*6)*(1-v)*.95;put(A.r(j,16)<.16?j%3:6,x,y,.05+.07*A.r(j,17),v*3+j);A.ctx.restore();}}
   }
  };
 })();
 // Thiết Phiến Kê Nữ (owner 28/12/2026: "a vẫn thích cái concept lốc của ulti cũ e nâng cấp chứ ko làm mới"): the feather
 // fire whirlwind of her first ultimate, same two whirls crossing the enemy side, now with a body the foes are carried
 // round in. She spins, the wind around her splits in two, both cut across the field, merge into one giant whirl, it bursts,
 // and a last small whirl under every foe goes off once everything seems over.
 const locLua=(()=>{
  const H1=1500,H2=2250,H3=2860,H4=3580,E=4420,N=12,Z=.80,CX=280,CY=694,HT=560,TAU=6.2832,CSS=1/.92414;
  const FIRE=[[0,'#120304'],[.45,'#4a0f08'],[.75,'#b8420e'],[1,'#ffc868']],ASH=[[0,'#080202'],[.5,'#1e0806'],[.76,'#7a1e0a'],[.92,'#e0601a'],[1,'#ffc060']];
  const R=h=>30+124*Math.max(0,h)**1.05+22*Math.exp(-(((h-1)/.18)**2)),lerp=(a,b,k)=>a+(b-a)*k;
  const off=A=>A.wide?(A.P('home',0,0).x-A.X(128))/CSS:0;
  /** One layer of a whirl standing at css (x,y), z = 1 is as tall as the painting; both layers of one whirl share t and slot. */
  const whirl=(A,key,x,y,z,a,o={})=>{
   if(a<=.01||z<=.01)return;const put=(fr,al,slot)=>A.spr(key,fr,A.X(x),A.Y(y),(key==='locbung'?12.01:10.512)*z,{a:al,sx:o.sx,sy:o.sy,rot:o.rot,slot});
   if(o.fr!=null)return put(o.fr,a,o.slot||0);
   // the turn is painted in 12 steps: each step melts into the next one, so it never ticks. Odd and even steps keep a canvas of their own.
   const v=(((A.age+(o.dt||0))/(o.ms||50))%N+N)%N,n=Math.floor(v),q=v-n,m=(n+1)%N,sl=20+2*(o.slot||0);
   put(n,a*Math.min(1,1.7*(1-q)),sl+n%2);put(m,a*Math.min(1,1.7*q),sl+m%2);
  };
  const LAYERS=['locsau','loctruoc'];
  /** The two whirls of the old ultimate: out of her spin, one over the back row, one round the front row, cutting across each other. */
  const twin=(A,i)=>{
   const t=A.age,D=off(A),q=A.k(1010,1460,'in2'),w=A.k(1490,1800,'io'),v=i?1:-1,x0=128+D,y0=486;
   const x=t<1490?lerp(x0,i?246:270,q)+34*Math.sin(Math.PI*q):lerp(i?246:270,i?352:300,w)+(w>.6?(CX-(i?352:300))*(w-.6)/.4:0),y=t<1490?lerp(y0,i?700:352,q)+v*24*Math.sin(Math.PI*q):lerp(i?700:352,i?372:676,w)+(w>.6?(CY-(i?372:676))*(w-.6)/.4:0);
   return {x,y,z:lerp(.21,.34,q)*(1-.25*A.k(1700,1820)),a:A.k(1000,1080)*(1-A.k(1720,1830)),rot:10*q*(1-w)-12*w};
  };
  const giant=A=>{const k=A.k,g=k(1640,2020,'back'),s=k(2690,2846,'in2');return {x:CX,y:CY,z:Z*(.26+.74*g),sx:(1-.46*s)*(1+.025*Math.sin(A.age/90)),sy:1+.05*s,a:k(1640,1740)*(A.age<H3?1:0),s};};
  const pose=(A,s)=>{
   const t=A.age,k=A.k,H=A.H,i=s.n,css=CSS,hx=(s.x-A.X(0))/css,hy=(s.y-A.Y(0))/css,h1=H1-20+s.row*34+s.col*26,a=k(h1,h1+90,'out')*(1-k(h1+130,h1+300));
   const up=k(1690+i*36,2090+i*22,'io'),fall=k(H3+i*12,H3+330+i*22,'in2'),orb=up*(1-(t>=H3?1:0)),g=giant(A);
   // the place in the whirl: its own height and its own turn, faster as the whirl grows
   const lv=.20+.125*((i*5)%6),spin=(t-1690)/1000*TAU*1.55+Math.max(0,t-2600)**2*2e-5,ang=Math.atan2(hy-560,hx-CX)+spin,rr=R(lv)*Z*1.0*g.sx,ox=CX+rr*Math.cos(ang),oy=CY-lv*HT*Z+.27*rr*Math.sin(ang)+44;
   let x=lerp(hx,ox,orb),y=lerp(hy,oy,orb),depth=Math.sin(ang)*orb;
   if(t>=H3){const ang3=Math.atan2(hy-560,hx-CX)+(H3-1690)/1000*TAU*1.55+Math.max(0,H3-2600)**2*2e-5,r3=R(lv)*Z*.54,fx=CX+r3*Math.cos(ang3),fy=CY-lv*HT*Z+44;x=lerp(fx,hx,k(H3,H3+260+i*22,'out'));y=lerp(fy,hy,fall)-60*Math.sin(Math.PI*Math.min(1,fall*1.0))*(fall<1?1:0);}
   const pop=H4+i*46,b=k(pop,pop+130,'out')*(1-k(pop+170,pop+400,'in2')),down=H3+330+i*22,land=k(down-10,down+30)*(1-k(down+30,down+190))+k(pop+385,pop+415)*(1-k(pop+415,pop+560));
   return {x:A.X(x)+.18*a*H,y:A.Y(y)-(.08*a+.34*b)*H,rot:12*a+(t<H3?orb*(26*Math.sin(t/105+i*1.9)+16*Math.cos(ang)):(1-fall)*(i%2?-150:150)*(1-k(H3,H3+300)*.6))+(i%2?-14:14)*b,s:1-.10*orb+.13*depth,sx:1+.10*land,sy:1-.13*land,depth,
    fire:Math.max(.55*a,.42*orb*(1-Math.max(0,depth)*.6)),ash:k(H3,H3+60)*(1-k(H4+260+i*40,E-60))};
  };
  const foe=(A,s,p)=>{const q={rot:p.rot,sx:p.sx,sy:p.sy,s:p.s};if(p.ash<1)A.unit(s.n,p.x,p.y,q);if(p.fire>.02)A.unit(s.n,p.x,p.y,{...q,map:FIRE,key:'lua',a:p.fire});if(p.ash>0)A.unit(s.n,p.x,p.y,{...q,map:ASH,key:'tro',a:p.ash});};
  /** What stays: a small whirl under every foe. It winds up, then goes off in turn. */
  const small=(A,s)=>{const b=H4+s.n*46,k=A.k;return {on:k(H3+230+s.n*30,H3+470+s.n*30)*(A.age<b?1:0),z:.125+.045*k(b-190,b-20,'in2'),x:(s.x-A.X(0))/CSS,y:(s.y-A.Y(0))/CSS+8,b};};
  const plume=(A,put,j,x,y,an,l,a)=>{if(a<=.01)return;const c=A.ctx;c.save();c.globalAlpha*=Math.min(1,a);put(j%3,A.X(x),A.Y(y),l*.375*CSS/A.H,an);c.restore();};
  return {
   floor(A){
    const t=A.age,k=A.k,D=off(A),own=k(230,820,'out')*(1-k(1000,1080)),big=k(1640,2000)*(1-k(H3+80,3300));for(const [key,till] of [['longvu',E],['vet',H4+300]])if(t<till)A.sheet(key);
    A.dot(A.X(235),A.Y(470),4.9*A.H,'#5a1606',.80*k(200,900)*(1-k(3300,4000)),'source-over');A.dot(A.X(CX),A.Y(440),3.6*A.H,'#c8480c',.50*big+.35*k(H3-10,H3+40)*(1-k(H3+60,H3+420)),'lighter');A.dot(A.X(CX),A.Y(CY-6),2.0*A.H,'#ff8a28',.42*big,'lighter');
    A.dot(A.X(128+D),A.Y(486),1.5*A.H,'#ff7a22',.55*own,'lighter');whirl(A,'locsau',128+D,496,(.08+.15*own)*(A.wide?1.6:1),own,{slot:0,ms:42});
    for(const s of A.L){const w=small(A,s);A.dot(s.x,s.y,.8*A.H,'#f0701c',.5*w.on,'lighter');whirl(A,'locsau',w.x,w.y,w.z,w.on,{slot:4,ms:40});}
   },
   mid(A){
    const t=A.age,g=giant(A);if(t>990&&t<1835)for(let i=0;i<2;i++){const w=twin(A,i);whirl(A,'locsau',w.x,w.y,w.z,w.a,{slot:1,ms:44,rot:w.rot});}
    whirl(A,'locsau',g.x,g.y,g.z,g.a,{sx:g.sx,sy:g.sy,slot:2});
    if(t<=960||t>=E-20)return;
    A.L.map(s=>[s,pose(A,s)]).filter(q=>q[1].depth<=.12).sort((a,b)=>a[1].depth-b[1].depth).forEach(([s,p])=>foe(A,s,p));
   },
   over(A){
    const t=A.age,k=A.k,H=A.H,D=off(A),own=k(230,820,'out')*(1-k(1000,1080)),put=A.sheet('longvu'),g=giant(A);
    whirl(A,'loctruoc',128+D,496,(.08+.15*own)*(A.wide?1.6:1),own*.88,{slot:0,ms:42});
    if(t>990&&t<1835)for(let i=0;i<2;i++){const w=twin(A,i);whirl(A,'loctruoc',w.x,w.y,w.z,w.a,{slot:1,ms:44,rot:w.rot});}
    whirl(A,'loctruoc',g.x,g.y,g.z,g.a*.94,{sx:g.sx,sy:g.sy,slot:2});
    if(t>960&&t<E-20)A.L.map(s=>[s,pose(A,s)]).filter(q=>q[1].depth>.12).sort((a,b)=>a[1].depth-b[1].depth).forEach(([s,p])=>foe(A,s,p));
    // embers carried round the giant whirl, some in front of it
    const e=k(1700,2000)*(t<H3?1:0);if(e>0)for(let j=0;j<(A.low?44:70);j++){const h=((t/900+A.r(j,1))*(.5+.6*A.r(j,2)))%1.08,a=A.r(j,3)*TAU+t/1000*TAU*(1.2+.8*A.r(j,4)),r=R(h)*Z*(1.12+.5*A.r(j,5))*g.sx;A.dot(A.X(CX+r*Math.cos(a)),A.Y(CY-h*HT*Z+.27*r*Math.sin(a)),(.05+.07*A.r(j,6))*H,A.r(j,7)<.5?'#ffb048':'#ff6a1c',e*(Math.sin(a)>-.2?.95:.3),'lighter');}
    // the burst: the whirl unwinds over the whole field
    if(t>=H3&&t<H3+470)whirl(A,'locbung',CX,CY,Z,1,{fr:Math.min(8,.5+(t-H3)/54),slot:3});
    {const v=(t-H3)/420;if(v>=0&&v<1){A.dot(A.X(CX),A.Y(430),(2.2+2.4*v)*H,'#ff6a14',.85*(1-v)**1.6,'lighter');A.dot(A.X(CX),A.Y(430),(1.1+1.2*v)*H,'#ffb040',.55*(1-v)**2,'lighter');}}
    for(const s of A.L){
     const w=small(A,s);whirl(A,'loctruoc',w.x,w.y,w.z,w.on,{slot:4,ms:40});
     const q=(t-w.b)/400;if(q>=0&&q<1){A.dot(s.x,s.y-.35*H,1.5*H*(.6+.6*q),'#ff7a20',.75*(1-q)**1.5,'lighter');whirl(A,'locbung',w.x,w.y,.25+.09*q,1,{fr:q*9,slot:4+s.n%3});}
     // wind cuts across the body on every blow
     const p=t<H3+300?pose(A,s):null;if(p)for(const [h,z,ro] of [[H1-20+s.row*34+s.col*26,2.1,s.col?-18:14],[H2+s.n*38,2.1,-22+s.n*9],[H2+260+s.n*38,1.9,24-s.n*8]]){const v=(t-h)/210;if(v<0||v>=1)continue;A.dot(p.x,p.y-.45*H,1.0*H,'#ff8a2a',.6*(1-v),'lighter');A.spr('vet',v*5,p.x,p.y-.48*H,z,{rot:ro});}
    }
    if(!put)return;
    // feathers pulled out of the wind right past the viewer
    for(let j=0;j<6;j++){const b=1180+j*265,v=(t-b)/(j<2?430:480);if(v<=0||v>=1||t>H3+40)continue;const up=j%2,x=lerp(up?470:-110,up?-130:500,v),y=(up?130+60*(j%3):770-46*(j%3))-(up?-56:70)*Math.sin(Math.PI*v);plume(A,put,j,x,y,(up?Math.PI:0)+(up?-.5:-.35)+(up?1.1:.95)*v,190+38*(j%3),Math.min(1,v*7)*Math.min(1,(1-v)*7)*.96);}
    // thrown out by the burst, then sinking and burning out on the stones
    if(t>H3-10&&t<E)for(let j=0;j<(A.low?26:40);j++){const a=TAU*(j/40)+.5*A.r(j,11),lf=900+520*A.r(j,12),v=(t-H3+10)/lf;if(v<=0||v>=1)continue;const o=1-(1-Math.min(1,v*2.4))**2.4,r=(80+230*A.r(j,13))*o,x=CX+24+r*Math.cos(a)*1.0+16*Math.sin(v*9+j),y=lerp(CY-60-360*A.r(j,14),CY-300+400*A.r(j,15),Math.min(1,v*1.25))+.45*r*Math.sin(a)*o,sway=.7*Math.sin(v*11+j*2);plume(A,put,j,x,y,a*(1-Math.min(1,v*2))+sway+(j%2?Math.PI:0),30+34*A.r(j,16),Math.min(1,v*12)*Math.min(1,(1-v)*3.4));if(v>.6)A.dot(A.X(x),A.Y(y),.16*H,'#ff8a30',.8*(1-v),'lighter');}
    A.part({at:H1-60,ms:300,n:34,ref:'foes',box:[2.4,4],kind:'streak',col:['#ffb048','#ff6a1c'],ang:-20,spread:80,v:[2,6],size:[.02,.05],life:[220,460],drag:2,a:.9},1);
    A.part({at:H3,ms:120,n:56,ref:'foes',box:[1.2,3],kind:'streak',col:['#ff7a22','#ffc060','#d83a10'],spread:360,v:[3,9],g:2,size:[.02,.06],life:[260,640],drag:1.8,a:.95},2);
    A.part({at:H4,ms:420,n:60,ref:'foes',box:[2.6,4],kind:'dot',col:['#ff9a3a','#e0501c'],ang:-90,spread:40,v:[.6,2.2],size:[.012,.038],life:[420,860],a:.95,sway:.1,blend:'lighter'},3);
   }
  };
 })();
 // <<< lang-nguyet-v8 (owner approved Tâm Bão Giáng Lâm, 28/12/2026 22:08 ICT)
 // Only the painter's visual phase is remapped. The action clock, one real hit,
 // cast release, recovery, status, total damage and native SFX are not rewritten.
 const langNguyetV8=(()=>{
  const CSS=1/.92414,PI=Math.PI,TAU=2*PI,clamp=x=>Math.max(0,Math.min(1,x)),mix=(a,b,k)=>a+(b-a)*k;
  const smooth=(a,b,t)=>{const q=clamp((t-a)/(b-a));return q*q*(3-2*q);};
  const ease=(a,b,t)=>1-(1-clamp((t-a)/(b-a)))**3;
  const envelope=(t,a,b,c,d)=>smooth(a,b,t)*(1-smooth(c,d,t));
  const V=[[244,400,.57,.92,.88,.97,1.02,.13],[338,550,.61,.87,.90,1.20,1.28,.41],[217,692,.67,1.06,.83,1.37,1.19,.78]];
  // Approved V8 demo .54–4.18s remapped into native source clock. Real release
  // remains 4110; final arrow contact is exactly 4510 (demo t=2.72).
  const MAP=[[0,0],[600,.18],[1350,.54],[2100,.87],[3000,1.30],[4110,2.18],[4510,2.72],[6000,4.18]];
  const phase=age=>{for(let i=1;i<MAP.length;i++)if(age<=MAP[i][0]){const [a,x]=MAP[i-1],[b,y]=MAP[i];return mix(x,y,clamp((age-a)/(b-a)));}return 4.18;};
  const FRAME={eye:12,ground:8,cloud:8,plume:6,rock:12,arrow:1,leaf:6,contact:3};
  const ratio={eye:380/175,ground:300/117,cloud:264/98,plume:180/218,rock:74/58,arrow:179/69,leaf:162/65,contact:166/146,rear:208/252,front:208/252};
  const keyOf=key=>key==='leaf'||key==='contact'?key:'v8-'+key;
  const isReduced=()=>typeof REDUCED_MOTION!=='undefined'&&!!REDUCED_MOTION;
  const xy=(A,x,y)=>[A.X(x),A.Y(y)];
  const cur=(A,s)=>({x:(s.x-A.X(0))/CSS,y:(s.y-A.Y(0))/CSS});
  // Every texture uses real alpha and an explicit content anchor. Rear and
  // front of each independent funnel share their phase and footprint.
  const sprite=(A,key,fr,x,y,w,h,a,rot=0)=>{
   if(!(w>0&&h>0&&a>.004))return;
   const r=ratio[key]||ratio[key.replace(/[0-2]$/,'')],n=FRAME[key]||8;
   A.spr(keyOf(key),((Math.floor(fr)%n)+n)%n,A.X(x),A.Y(y),h*CSS/A.H,{a:clamp(a),sx:w/(h*r),rot});
  };
  const cycle=(A,key,t,x,y,w,h,a,phaseOff=0,spd=1)=>{
   const n=FRAME[key]||8,q=((t*20*spd+phaseOff*48)*n/48%n+n)%n,i=Math.floor(q),f=q-i;
   if(isReduced())return sprite(A,key,0,x,y,w,h,a);
   sprite(A,key,i,x,y,w,h,a*Math.min(1,1.6*(1-f)));
   sprite(A,key,(i+1)%n,x,y,w,h,a*Math.min(1,1.6*f));
  };
  // One context-independent normalized field, mirrored by the stage owner
  // when the caster is on the right. On wider viewports the center remains
  // the real enemy formation, never an independent full-screen overlay.
  const lobe=(t,i)=>{
   const [bx,by,bs,bw,bh,start,spd,p]=V[i],join=smooth(2.36,2.61,t),grow=smooth(start,start+.32,t),
     sc=bs*(.40+.60*grow)*(1-.34*join);
   return {i,x:mix(bx,282,join)+(isReduced()?0:5*Math.sin(t*7+i)*grow*(1-join)),y:mix(by,604,join),w:sc*390*bw*(1+.08*Math.sin(t*8+p)),h:sc*528*bh,a:envelope(t,start,start+.17,2.36,2.69),p,spd:spd*(1+.6*join)};
  };
  const eye=(A,t)=>{
   const a=envelope(t,.87,1.20,2.67,3.10);if(a<=.004)return;
   const g=smooth(.87,1.48,t),c=smooth(2.33,2.65,t),x=235+36*c,y=175+40*c,w=340+265*g-155*c,h=166+46*g-35*c;
   cycle(A,'cloud',t,190,157,620,250,a*.86,.19);
   cycle(A,'cloud',t,40,255,286,260,a*.57,.35);
   cycle(A,'cloud',t,371,234,300,270,a*.62,.63);
   A.dot(A.X(x),A.Y(y),122*CSS,'#10704f',a*.48,'source-over');
   cycle(A,'eye',t,x,y,w,h,a,0,1.25);
   cycle(A,'eye',t,x,y+16,w*.70,h*.68,a*.78,.375,1.25);
   A.dot(A.X(x),A.Y(y),53*CSS,'#030f13',a*.82,'source-over');
  };
  const pose=(A,s,t)=>{
   const h=cur(A,s),row=s.row,col=s.col,i=row*2+col,start=V[row][5],lift=smooth(start+.12,start+.69,t),slam=2.72+i*.047,
    fall=clamp((t-(slam-.29))/.29),u=envelope(t,1.25+row*.16,1.85+row*.1,2.42,slam),theta=t*6.7+i*1.77;
   if(isReduced())return {...h,rot:0,sx:1,sy:1};
   if(t<slam){const a=lift*(1-fall**3);return {x:Math.min(327,Math.max(175,h.x+a*(17*Math.sin(theta)+7*Math.sin(theta*2))+u*12*Math.sin(t*7+i))),
    y:h.y-a*(26+13*col+9*Math.cos(theta))-u*(18+9*col),rot:a*(24*Math.sin(theta)+(i%2?-13:13))+u*12*Math.sin(t*6+i),sx:1,sy:1};}
   const bounce=t<slam+.23?Math.sin(PI*clamp((t-slam)/.23))*Math.exp(-(t-slam)*4)*12:0,
     squash=.18*envelope(t,slam,slam+.035,slam+.10,slam+.23);
   return {x:h.x,y:h.y-bounce,rot:(i%2?-4:4)*envelope(t,slam,slam+.03,slam+.12,slam+.25),sx:1+squash*.35,sy:1-squash};
  };
  // No new damage API. Before real HIT these are pressure blades only, and
  // after HIT the contact is additional visual feedback, never another hit.
  const arrow=(A,x,y,L,an,a,tail=0)=>{
   if(a<=.004)return;const c=A.ctx,ux=Math.cos(an),uy=Math.sin(an),nx=-uy,ny=ux,
    p=(b,d)=>[A.X(x-ux*b+nx*d),A.Y(y-uy*b+ny*d)];
   const polygon=(pts,col,op)=>{c.save();c.globalAlpha*=clamp(a*op);c.fillStyle=col;c.beginPath();pts.forEach((q,i)=>{const v=p(...q);i?c.lineTo(...v):c.moveTo(...v);});c.closePath();c.fill();c.restore();};
   if(tail>0){for(const [wid,col,op] of [[.15,'#0c483a',.37],[.065,'#29a783',.67],[.023,'#a7e8b7',.81]])polygon([[L*tail,0],[L*.46,L*wid],[L*.06,0],[L*.46,-L*wid]],col,op);}
   sprite(A,'arrow',0,x,y,L,L/ratio.arrow,a,an*180/PI);
   polygon([[0,0],[L*.24,L*.075],[L*.18,L*.014],[L*.81,L*.014],[L*.81,-L*.014],[L*.18,-L*.014],[L*.24,-L*.075]],'#47c497',.8);
   polygon([[0,0],[L*.19,L*.035],[L*.14,0],[L*.19,-L*.035]],'#aee7c1',.96);
  };
  const flight=(A,t,hit,x,y,an,L,dur,dist,embed=.16)=>{
   const age=t-hit;if(age< -dur||age>embed)return;
   if(age<0){const q=clamp(1+age/dur),p=.63*q+.37*q*q,off=dist*(1-p),vel=dist/dur*(.63+.74*q);
    arrow(A,x-Math.cos(an)*off,y-Math.sin(an)*off,L,an,1,1+Math.min(2.7,vel/1250));}
   else arrow(A,x,y,L,an,1-smooth(.045,embed,age));
  };
  const preRain=(A,s,t)=>{
   const n=s.row*2+s.col;
   for(let wave=0;wave<3;wave++){
    const hit=1.30+wave*.355+n*.032,an=PI/2+((n+wave)%3===0?0:(n+wave)%3===1?-.50:.49),P=pose(A,s,hit);
    flight(A,t,hit,P.x,P.y-28,an,90+12*((n+wave)%3),.135+.012*(n%2),310+35*(n%3),.12);
   }
  };
  const unit=A=>{const t=phase(A.age);return A.L.map(s=>[s,pose(A,s,t)]).sort((a,b)=>a[1].y-b[1].y);};
  const rubble=(A,t,w)=>{
   for(let j=0;j<(A.low?8:15);j++){const theta=t*(5.2+w.i*.8)+j*2.399,z=((j*.131+t*.83)%1+1)%1,r=w.w*(.09+.37*z),x=w.x+r*Math.cos(theta),y=w.y-w.h*z+r*.17*Math.sin(theta);
    if(j%5===0){const sz=7+13*(1-z);sprite(A,'rock',(j+w.i)%12,x,y,sz,sz/ratio.rock,w.a*.79,theta*180/PI+j*31);}
    else if(j%4===0){const sz=12+13*z;sprite(A,'leaf',j%6,x,y,sz,sz/ratio.leaf,w.a*.90,theta*180/PI);}
    else A.dot(A.X(x),A.Y(y),1.0*CSS,'#9fa75c',.55*w.a,'source-over');
   }
  };
  const crack=(A,t)=>{
   const d=t-2.72;if(d<0||d>1.23)return;const k=ease(0,.48,d),a=1-smooth(.55,1.23,d),x=280,y=641,c=A.ctx;
   for(let j=0;j<11;j++){const theta=j*TAU/11+(A.r(j,101)-.5)*.32,ln=83+125*A.r(j,102),count=Math.max(2,Math.round(1+8*k));
    const pts=[[x,y]];for(let i=1;i<count;i++){const dist=ln*i/8,an=theta+(A.r(j*9+i,103)-.5)*.28;pts.push([x+Math.cos(an)*dist,y+Math.sin(an)*dist*.43]);}
    for(const [width,col,op] of [[5,'#0a1312',.92],[1.1,'#4c5848',.66],[1.1,'#cc9c41',.70*(1-smooth(.12,.29,d))]]){if(op<=.005)continue;c.save();c.globalAlpha*=a*op;c.strokeStyle=col;c.lineWidth=width*CSS;c.beginPath();pts.forEach(([px,py],i)=>i?c.lineTo(A.X(px),A.Y(py)):c.moveTo(A.X(px),A.Y(py)));c.stroke();c.restore();}
   }
   const hit=envelope(t,2.72,2.755,2.82,3.02);
   A.dot(A.X(x),A.Y(y-20),122*CSS,'#94c451',hit*.80,'source-over');
   A.dot(A.X(x),A.Y(y-8),62*CSS,'#dbaa3e',hit*.80,'source-over');
  };
  const impact=(A,t)=>{
   const d=t-2.72;if(d<0||d>1.23)return;const x=280,y=641,a=1-smooth(.55,1.23,d);
   for(let j=0;j<3;j++){const dt=d-.04*j;if(dt<0||dt>.83)continue;const q=ease(0,.83,dt),op=(1-q)**.46;
    cycle(A,'ground',t,x,y,115+505*q,48+190*q,op,j*.25,1.4);
    cycle(A,'cloud',t,x+(j-1)*44,y+24+40*q,120+310*q,40+85*q,op*.73,j*.27);
   }
   for(let j=0;j<(A.low?35:80);j++){const theta=A.r(j,111)*TAU,dist=35+185*A.r(j,112),height=20+110*A.r(j,113),sz=1.5+6.5*A.r(j,114),u=A.r(j,115),q=clamp((d-u*.035)/.82);
    if(d<u*.035)continue;const rr=dist*(.13+.87*q),xx=x+Math.cos(theta)*rr,yy=y+Math.sin(theta)*rr*.43-height*4*q*(1-q),opacity=a*(1-smooth(.52,1,q)),rad=sz*(1+.2*q);
    if(j%3===0)sprite(A,'rock',j%12,xx,yy,rad*3,rad*3/ratio.rock,opacity,t*160+j*71);
    else A.dot(A.X(xx),A.Y(yy),rad*.42*CSS,'#4e6149',opacity*.87,'source-over');
   }
   if(d<.43){const life=envelope(t,2.72,2.755,2.83,3.15),g=ease(0,.39,d);
    cycle(A,'plume',t,x,y-67-57*g,122+102*g,145+80*g,life*.67,0,2.4);
    cycle(A,'cloud',t,x,y-115*g,95+185*g,67+67*g,life*.85,.31);
    A.dot(A.X(x),A.Y(y-21),58*CSS,'#cab14f',life*.68,'source-over');
    sprite(A,'contact',Math.min(2,d/.085),x,y-24,108+48*g,(108+48*g)/ratio.contact,life*.78);
   }
  };
  const merged=(A,t,front)=>{
   const a=envelope(t,2.36,2.64,2.76,3.00),g=smooth(2.34,2.62,t);if(a<=.004)return;
   const w=220+125*g,h=310+125*g,foot=651;
   cycle(A,front?'front2':'rear2',t,279,foot,w,h,a*(front?.72:1),.19,1.9);
   if(!front)cycle(A,'eye',t,279,foot-h+20,w*1.19,h*.30,a*.84,.2,1.9);
  };
  return {
   floor(A){const t=phase(A.age);const b=A.P('home',.18,-.56),ch=envelope(t,.24,.65,.71,.89);
    A.dot(b.x,b.y,.85*A.H,'#154f46',.38*ch,'source-over');
    for(let i=0;i<3;i++){const w=lobe(t,i);if(w.a<=.004)continue;
     A.dot(A.X(w.x),A.Y(w.y-15),90*CSS,'#0e352a',w.a*.92,'source-over');
     cycle(A,'cloud',t,w.x,w.y,w.w*1.28,66,w.a*.79,w.p,w.spd);cycle(A,'ground',t,w.x,w.y,w.w*1.12,51,w.a*.92,w.p,w.spd);
    }
    crack(A,t);
   },
   mid(A){const t=phase(A.age);eye(A,t);for(let i=0;i<3;i++){const w=lobe(t,i);if(w.a<=.004)continue;
    cycle(A,'rear'+i,t,w.x,w.y,w.w,w.h,w.a,w.p,w.spd);
    cycle(A,'eye',t,w.x,w.y-w.h,w.w*1.07,w.h*.23,w.a*.68,w.p,w.spd);
   }
    merged(A,t,false);
    if(A.age>=2400&&A.age<5700&&!isReduced())for(const [s,p] of unit(A)){const boss=!!(s.u?.huntForm||s.u?.sourceId==='huntboss'),r=boss?cur(A,s):p;A.unit(s.n,A.X(r.x),A.Y(r.y),{rot:boss?0:p.rot,sx:p.sx,sy:p.sy});}
   },
   over(A){const t=phase(A.age),ch=envelope(t,.24,.65,.71,.89),b=A.P('home',.18,-.56),bx=(b.x-A.X(0))/CSS,by=(b.y-A.Y(0))/CSS;
    if(ch>.004&&!isReduced())arrow(A,bx+18,by,45+42*ch,-.13,ch,.7);
    // Real native bow release, not a timing override.
    if(A.age>=4110&&A.age<4310&&!isReduced()){
     const q=clamp((A.age-4110)/200),x=mix(bx,235,q),y=mix(by,175,q)-38*Math.sin(q*PI),an=Math.atan2(175-by-38*PI*Math.cos(q*PI),235-bx);
     arrow(A,x,y,68,an,1-smooth(.84,1,q),1.8);
    }
    for(let i=0;i<3;i++){const w=lobe(t,i);if(w.a<=.004)continue;
     cycle(A,'front'+i,t,w.x,w.y,w.w,w.h,w.a*.82,w.p,w.spd);cycle(A,'cloud',t,w.x,w.y-7,w.w*1.05,49,w.a*.56,w.p+.21,w.spd);
     if(!isReduced())rubble(A,t,w);
    }
    merged(A,t,true);
    if(!isReduced())for(const s of A.L)preRain(A,s,t);
    // The monumental arrow ends exactly at the native one-hit marker 4510.
    if(!isReduced())flight(A,t,2.72,280,641,PI/2,220,.17,420,.16);
    // Real targets, once. Additional visual pressure only; all HP/damage
    // popups remain owned by the combat settlement at 4510.
    for(const s of A.L){const n=s.row*2+s.col,hit=2.72+n*.047,d=t-hit,h=cur(A,s),p=pose(A,s,t),an=PI/2+(n%3===0?0:n%3===1?-.50:.49);
     if(!isReduced())flight(A,t,hit,h.x,h.y-18,an,86,.125,235,.16);
     if(d>=0&&d<.48){const q=d/.48,a=(1-q)**1.38,sz=92+30*q;
      sprite(A,'contact',Math.min(2,d/.085),p.x,p.y-28,sz,sz/ratio.contact,a);
      cycle(A,'ground',t,h.x,h.y,100+45*q,43+14*q,a*.64,n*.12);
     }
    }
    impact(A,t);
    const a=envelope(t,1.11,1.48,2.98,3.75);
    cycle(A,'cloud',t,390,699,168,260,a*.61,.2,1.7);cycle(A,'cloud',t,0,690,150,230,a*.38,.43,1.7);cycle(A,'cloud',t,350,271,150,180,a*.27,.73,1.7);
    const after=envelope(t,2.87,3.02,3.20,4.18);if(after>.004&&!isReduced())for(let j=0;j<(A.low?9:18);j++){const q=(A.r(j,121)+t*.17)%1,x=40+312*A.r(j,122)+Math.sin(t*2+j)*18,y=365+392*q,w=9+15*A.r(j,123);sprite(A,'leaf',j%6,x,y,w,w/ratio.leaf,after*.62,t*90+j*27);}
   }
  };
 })();
 // >>> lang-nguyet-v8
 return {'trung-co':trungCo,'van-tuong':vanTuong,'hoa-tinh-lan':hoaTinhLan,'mua-vang':muaVang,'van-khac':vanKhac,'loc-lua':locLua,'lang-nguyet-v8':langNguyetV8};
})();

// Nguyệt Diệp – Nhân Kiếm Hợp Nhất (owner 28/12/2026 overnight VFX review).
// The antique sword is cropped from her own vfx-ultimate frame 0. Nothing here touches combat.
// Three native waves. Each sword inherits the engine's occupied-slot plan; no particles or blades on empty slots.
// Purple-black / gold lunar mirror, jade water, and final pulse over the *living* allies. Preserve exact body motion.
ULT_PAINTERS['nguyet-diep-kiem-tran']=(()=>{
 const T0=2620,LAST=5840,END=6500,PI=Math.PI,TAU=PI*2;
 const clamp=v=>Math.max(0,Math.min(1,v)),mix=(a,b,p)=>a+(b-a)*p,sm=x=>x*x*(3-2*x);
 const reduced=()=>typeof REDUCED_MOTION!=='undefined'&&!!REDUCED_MOTION;
 const phase=(A,ms=84,offset=0,n=12)=>(Math.floor(A.age/ms+offset)%n+n)%n;
 const env=(A,a,b,d,e)=>A.k(a,b)*(1-A.k(d,e));
 const find=(A,ids)=>ids.map(id=>A.L.find(s=>s.id===id)).filter(Boolean);
 const beats=A=>A.hitPlan.flatMap((b,i)=>find(A,b.targets).map(s=>({s,i,at:b.at,w:b.index})));
 const dim=(A,beat)=>{const {w}=beat;return [.84,.93,1][w]||1;};
 const center=A=>A.L.length?{x:A.L.reduce((n,s)=>n+s.x,0)/A.L.length,y:A.L.reduce((n,s)=>n+s.y,0)/A.L.length,top:Math.min(...A.L.map(s=>s.y))}:A.P('foes',0,0);
 // Rotation of a downward-pointing sprite, positive x means forward on the native side.
 const ray=(A,{s,i,at,w})=>{
  const h=Math.min(1.6*A.H,Math.max(.80*A.H,s.h)),ang=(w===0?((i%3)-1)*.12:w===1?((i%2)?-.43:.34):((i%2)?.40:-.32));
  // The blade strikes beside the centre of the body; the tip meets the enemy's feet, never crosses their square.
  const x=s.x+(i%2?.14:-.14)*h,y=s.y-.045*h,dy=Math.cos(ang),dx=Math.sin(ang);
  const dist=Math.max(.9*h,Math.min(h*3.9,(y-A.Y(70))/dy)),ms=[345,313,292][w]||292;
  return {x,y,h,dx,dy,dist,ms,rot:-ang*180/PI,L:h*[3.05,3.30,3.66][w],at,w,i};
 };
 // Atlas blending, no browser filters and no synthetic white frame. Two neighbouring frames cross-dissolve cyclically.
 const cycle=(A,key,x,y,h,a,ms=84,off=0,o={})=>{
  if(a<=.004)return;
  if(reduced()){A.spr(key,0,x,y,h,{...o,a});return;}
  const q=A.age/ms+off,f=((Math.floor(q)%12)+12)%12,k=q-Math.floor(q);
  A.spr(key,f,x,y,h,{...o,a:a*(1-k)});
  A.spr(key,(f+1)%12,x,y,h,{...o,a:a*k});
 };
 const portal=(A,b,x,y,a,small=true)=>{
  cycle(A,'nd-gate',x,y,(small?.36:1.30)*b.h/A.H,a,74,b.i*1.71+b.w,{rot:small?b.rot*.22:0});
 };
 // Thick acceleration wake (one sword only; no ghost blades), tip fixed after contact.
 function sword(A,bt){
  const b=ray(A,bt),d=A.age-b.at,k=dim(A,bt);
  if(d< -b.ms || d>214)return;
  const still=reduced();if(still&&d< -45)return;
  const q=clamp(1+d/b.ms),p=still?1:.38*q+.62*q*q,s=d<0?b.dist*(1-p):0,x=b.x-b.dx*s,y=b.y-b.dy*s;
  const fade=d<0?Math.min(1,q*5):1-sm(clamp((d-85)/129)),a=fade*(.96-.04*b.w);
  // During travel our tail points exactly opposite the displacement. After impact it collapses into the floor pulse.
  if(!still&&d<0){const speed=.38+1.24*q,len=b.L*(1.30+.62*speed),tipY=y-b.dy*.08*b.h,tipX=x-b.dx*.08*b.h;
   A.spr('nd-wake',phase(A,33,b.i,8),tipX,tipY,len/A.H,{rot:b.rot,sx:1.67,a:a*.93});
   A.spr('nd-wake',phase(A,41,b.i+3,8),tipX,tipY,(len*1.44)/A.H,{rot:b.rot,sx:.62,a:a*.80});
   A.dot(x-b.dx*.50*b.h,y-b.dy*.50*b.h,.60*b.h,'#176a61',a*.34,'source-over');
   // Smaller dense streaks hug the blade edge, and the widest pressure sleeve trails the weapon.
   const sx0=x-b.dx*.72*b.h,sy0=y-b.dy*.72*b.h;
   A.spr('nd-wake',phase(A,28,b.i+2,8),sx0,sy0,(len*.84)/A.H,{rot:b.rot,sx:2.0,a:a*.48});
  }
  if(!still&&d>=0&&d<112)A.spr('nd-wake',phase(A,29,b.i,8),x,y,b.L/A.H,{rot:b.rot,sx:1.18,a:a*.38*(1-d/112)});
  A.spr('nd-sword',0,x,y,b.L/A.H,{rot:b.rot,sx:[1.32,1.47,1.62][b.w],a});
 }
 function impactFloor(A,bt){
  const b=ray(A,bt),d=A.age-b.at,k=dim(A,bt);if(d<0||d>620)return;
  const t=clamp(d/620),a=(1-sm(t))*k,r=.68+2.02*(1-(1-t)**2);
  // broad water pressure circles radiate over the marked ground, not detached ring on a white fill
  A.spr('nd-pressure',Math.min(11,Math.floor(12*t)),b.x,b.y,(.93+.89*r)*b.h/A.H,{a:a*.98,sx:1.23});
  cycle(A,'nd-pool',b.x,b.y+.02*b.h,r*.54*b.h/A.H,a*.82,50,b.i*2,{rot:b.rot*.14});
  if(!reduced())A.spr('nd-pressure',Math.min(11,Math.floor(12*t)),b.x,b.y+.03*b.h,(1.25+.65*r)*b.h/A.H,{a:a*.45,sx:1.53,sy:.66});
  A.dot(b.x,b.y-.1*b.h,(.59+.50*t)*b.h,'#2d9e7b',a*.37,'source-over');
 }
 function impactOver(A,bt){
  const b=ray(A,bt),d=A.age-b.at,k=dim(A,bt);if(d<0||d>470)return;
  const t=clamp(d/470),a=(1-t)**.86*k;
  A.spr('nd-pressure',Math.min(11,Math.floor(12*t)),b.x,b.y-.04*b.h,b.h/A.H*(1.12+.72*t),{a:a*.98,sx:.88});
  if(reduced())return;
  // The tall eruption peaks just after the actual sword touches, then the horizontal skirt breaks apart.
  const jump=clamp(d/260),ja=env(A,b.at,b.at+35,b.at+140,b.at+385)*k;
  A.spr('nd-pressure',Math.min(11,Math.floor(12*jump)),b.x,b.y,b.h/A.H*(1.18+.56*jump),{a:ja*.85,sx:.60,sy:1.42});
  // Twelve uneven jade splinters fly in perspective and fall. Source age only: no random engine state.
  const n=A.low?8:(b.w===2?24:15);
  for(let j=0;j<n;j++){const n0=b.i*37+j,r=s=>A.r(n0,s),birth=r(3)*35,v=(d-birth)/1000;
   if(v<0||v>.44)continue;
   const a0=TAU*r(5),speed=(1.3+2.45*r(7))*b.h,ox=Math.cos(a0)*speed*v,oy=Math.sin(a0)*speed*v*.31-b.h*((1.1+3.5*r(6))*v-4.3*v*v);
   const size=(.072+.20*r(4))*b.h/A.H,live=Math.max(0,1-v/.44)*k;
   A.spr('nd-shard',Math.floor(r(9)*8),b.x+ox,b.y+oy,size,{a:live,rot:r(8)*360+v*430});
  }
  // tiny coloured droplets along the same burst, with broad motes nearest the collision
  const N=A.low?10:(b.w===2?32:22);
  for(let j=0;j<N;j++){const q=b.i*71+j,t=(d-A.r(q,2)*24)/1000;if(t<=0||t>.36)continue;
   const a0=A.r(q,4)*TAU,w=(.5+2.1*A.r(q,3))*b.h,h=(.8+2.6*A.r(q,5))*b.h;
   const x=b.x+Math.cos(a0)*w*t,y=b.y+Math.sin(a0)*w*t*.3-h*t+3*b.h*t*t;
   A.dot(x,y,(.018+.044*A.r(q,6))*b.h,j%5?'#51c88b':'#dab86b',Math.pow(1-t/.36,.8)*k,'source-over');
  }
 }
 function heal(A,z){
  // Native finishAuthoredCast follows the last slot; the visual pulse uses that actual last occupied beat
  // rather than pretending the empty tail slots dealt damage. Engine still finishes at its original native time.
  const t=A.age-LAST;if(t<0||t>END-LAST)return;
  const a=env(A,LAST,LAST+85,END-250,END);if(a<=.01)return;
  for(const s of A.friends()){
   if(z==='floor'){
    cycle(A,'nd-gate',s.x,s.y+.018*s.h,(.46+.16*A.k(LAST,LAST+230))*s.h/A.H,a*.89,48,2,{sy:.77});
    A.dot(s.x,s.y-.43*s.h,s.h*.57,'#4b9f67',a*.36,'source-over');
   }else if(!reduced()){
    for(let j=0;j<(A.low?5:10);j++){const u=(t/640+j*.131)%1,ang=j*2.4+t*.0026,x=s.x+Math.cos(ang)*s.h*(.36-.20*u),y=s.y-u*s.h*.89;
     A.dot(x,y,(.023+.018*(1-u))*s.h,j%3===0?'#dbbd72':'#83d8a1',a*Math.sin(u*PI), 'source-over');}
   }
  }
 }
 return {
  floor(A){
   const p=A.P('home',0,0),A0=env(A,350,860,2540,2920);
   // A grounded bronze/jade mirror in front of the Nộ gathering pose, without moving the original caster.
   cycle(A,'nd-gate',p.x,p.y+.07*A.H,1.06,A0*.84,76,1,{sy:.70,rot:0});
   A.dot(p.x,p.y-.42*A.H,.73*A.H,'#146254',A0*.48,'source-over');
   // A seal lives under every actual enemy; old slot gaps never receive fake swords or fake hit markers.
   const B=env(A,1910,2630,6080,END);
   for(const s of A.L){
    const p0=.64+.17*Math.sin(A.age*.003+s.n*1.6);
    cycle(A,'nd-pool',s.x,s.y+.03*s.h,.68*s.h/A.H,B*p0*.82,83,s.n*1.7);
    cycle(A,'nd-mist',s.x,s.y-.07*s.h,.47*s.h/A.H,B*.60,113,s.n,{sx:1.40});
   }
   // Contact pads in the exact native order (3 rows, reversed on the back row).
   for(const b of beats(A))impactFloor(A,b);
   // LAST is the 18th native marker. A final jade shock follows the last native sword, not an extra hit.
   if(A.age>=LAST&&A.age<END){const o=center(A),d=(A.age-LAST)/(END-LAST),b=(1-sm(clamp(d)));
    A.spr('nd-pressure',Math.min(11,Math.floor(d*12)),o.x,o.y+.03*A.H,2.15+1.72*d,{a:b*.96,sx:1.34});
   }
   heal(A,'floor');
  },
  mid(A){
   if(!A.L.length)return;const o=center(A),t=A.age,H=A.H,B=env(A,1380,2520,5840,6330);
   const wave=t>=4650?2:t>=3650?1:0,w=1.66+.22*A.k(1500,2620)+.10*wave,y=Math.max(A.Y(128),o.top-1.18*H);
   // A distant carved crescent sits above the marked ground, with dark stone and embossed jade-metal ridges.
   // The six engraved sword seals belong to the moon formation, not six extra hits.
   cycle(A,'nd-mist',o.x,y-.36*H,1.25,B*.62,92,5,{sx:1.40});
   A.dot(o.x,y,1.15*H,'#0c313b',B*.55,'source-over');
   A.spr('nd-moon',reduced()?0:phase(A,126,0,4),o.x,y,w,{a:B*.99,sx:1.20,rot:wave===2?3:0});
   const pulse=[T0,3970-250,4990-250].reduce((v,b)=>Math.max(v,env(A,b-100,b+80,b+170,b+380)),0);
   if(pulse>0){
    cycle(A,'nd-gate',o.x,y+.53*H,1.22+.30*pulse,pulse*B*.70,43,3,{rot:2,sx:1.30,sy:.65});
    A.dot(o.x,y,.92*H,'#59ae65',pulse*.38,'source-over');
   }
   // Anticipatory shafts descend toward the individual slots, but the portal is not a hit in itself.
   for(const bt of beats(A)){const b=ray(A,bt),a=env(A,b.at-b.ms-110,b.at-b.ms+35,b.at-b.ms+120,b.at-38);if(a>.004){
     const x=b.x-b.dx*b.dist,y=b.y-b.dy*b.dist;
     portal(A,b,x,Math.max(A.Y(35),y-.22*b.h),a*.96);
    }}
  },
  over(A){
   // Blades and their pressure splashes always above the rear mist and behind the combat floaters.
   const L=beats(A);
   for(const b of L)sword(A,b);
   for(const b of L)impactOver(A,b);
   if(A.age>=LAST&&A.age<END){
    const o=center(A),d=clamp((A.age-LAST)/(END-LAST)),a=(1-sm(d));
    cycle(A,'nd-mist',o.x,o.y+.28*A.H,1.22+a*.24,a*.68,61,1,{sx:1.40});
    A.spr('nd-pressure',Math.min(11,Math.floor(12*d)),o.x,o.y+.08*A.H,1.68+1.18*d,{a:a*.88,sx:1.30,sy:.58});
   }
   heal(A,'over');
  }
 };
})();

// Đằng Phát Yêu Cơ V2: weighty thorn grove, owner-authored jaws, gold-black braids under tension.
// Exactly one native AOE marker expands into the original stage-hit chain; all geometry is presentation-only.
ULT_PAINTERS['dang-phat-phe-hoa']=(()=>{
 const HIT=1890,END=3650,TAU=Math.PI*2;
 const clamp=v=>Math.max(0,Math.min(1,v)),sm=v=>v*v*(3-2*v),mix=(a,b,t)=>a+(b-a)*t;
 const reduced=()=>typeof REDUCED_MOTION!=='undefined'&&REDUCED_MOTION;
 const env=(A,a,b,c,d)=>A.k(a,b)*(1-A.k(c,d));
 const foes=A=>A.hitPlan.flatMap(b=>b.targets.map(id=>{const s=A.L.find(x=>x.id===id);return s&&{...s,at:b.at};})).filter(Boolean);
 const center=(A,L)=>L.length?{x:L.reduce((n,s)=>n+s.x,0)/L.length,y:L.reduce((n,s)=>n+s.y,0)/L.length}:A.P('foes',0,0);
 function phase(A,key,x,y,h,a,o={},speed=125,offset=0){
  if(a<.008)return;const p=A.age/speed+offset,fr=((Math.floor(p)%6)+6)%6,b=p-Math.floor(p);
  if(reduced())A.spr(key,0,x,y,h,{...o,a});else{A.spr(key,fr,x,y,h,{...o,a:a*(1-b)});A.spr(key,(fr+1)%6,x,y,h,{...o,a:a*b});}
 }
 // Continuous cubic, tapering woody mesh; fibres and thorns follow the curve.
 // Unlike separate line sprites there are no joints that separate on hard turns.
 function ribbon(A,pts,width,opacity,variant){
  if(opacity<.015||width<1)return;
  const c=A.ctx,N=A.low?19:28;
  const data=Array.from({length:N+1},(_,i)=>{
   const t=i/N,u=1-t,x=u*u*u*pts[0].x+3*u*u*t*pts[1].x+3*u*t*t*pts[2].x+t*t*t*pts[3].x,y=u*u*u*pts[0].y+3*u*u*t*pts[1].y+3*u*t*t*pts[2].y+t*t*t*pts[3].y;
   const dx=3*u*u*(pts[1].x-pts[0].x)+6*u*t*(pts[2].x-pts[1].x)+3*t*t*(pts[3].x-pts[2].x),dy=3*u*u*(pts[1].y-pts[0].y)+6*u*t*(pts[2].y-pts[1].y)+3*t*t*(pts[3].y-pts[2].y),len=Math.hypot(dx,dy)||1;
   return {x,y,nx:-dy/len,ny:dx/len,w:width*(.13+.9*(1-t)**.76)*(1+.15*Math.sin(t*TAU*4+variant))};
  });
  function border(i,u){const d=data[i];return {x:d.x+d.nx*d.w*u,y:d.y+d.ny*d.w*u};}
  function band(lo,hi,color){c.beginPath();for(let i=0;i<=N;i++){const p=border(i,lo);if(!i)c.moveTo(p.x,p.y);else c.lineTo(p.x,p.y);}for(let i=N;i>=0;i--){const p=border(i,hi);c.lineTo(p.x,p.y);}c.closePath();c.fillStyle=color;c.fill();}
  c.save();c.globalAlpha*=opacity;c.lineJoin='round';c.lineCap='round';
  band(-1.12,1.12,'#171414');band(-.98,.98,'#2e1d18');band(-.79,.77,'#674025');band(-.70,-.12,'#ae7737');band(-.46,-.28,'#d6a058');band(.14,.64,'#52331d');band(.58,.84,'#211e19');
  for(let k=0;k<3;k++){c.beginPath();for(let i=0;i<=N;i++){const p=border(i,.64*Math.sin(i/N*TAU*5+variant+k*TAU/3));if(!i)c.moveTo(p.x,p.y);else c.lineTo(p.x,p.y);}c.strokeStyle=k===1?'#8d572f':'#e8b35e';c.lineWidth=width*(k===1?.11:.065);c.stroke();}
  for(let i=3;i<N-2;i+=4){const d=data[i],sg=(i+variant)%3===0?-1:1,q=border(i,sg*.78),p=border(i-1,sg*.48),r=border(i+1,sg*.60);c.beginPath();c.moveTo(p.x,p.y);c.lineTo(q.x+d.nx*sg*d.w*.9+(data[i+1].x-d.x)*.5,q.y+d.ny*sg*d.w*.9+(data[i+1].y-d.y)*.5);c.lineTo(r.x,r.y);c.closePath();c.fillStyle='#512a38';c.fill();c.strokeStyle='#ba7550';c.lineWidth=Math.max(1,width*.09);c.stroke();
   if(i%8===3){const l=border(i,-.82),h=border(i,.82);c.beginPath();c.moveTo(l.x,l.y);c.lineTo(h.x,h.y);c.strokeStyle='#d1a95e';c.lineWidth=width*.25;c.stroke();c.strokeStyle='#725022';c.lineWidth=width*.08;c.stroke();}
  }c.restore();
 }
 function braid(A,s,n,front=false){
  const t=A.age,hit=s.at,H=A.H,home=A.P('home',.15,-.72),start=hit-930,cast=hit-245,hold=hit-12,recoil=hit+44,end=hit+510;
  if(t<start||t>end||reduced())return;
  const prep=sm(clamp((t-start)/(cast-start))),shoot=clamp((t-cast)/(hold-cast)),dart=.36*shoot+.64*shoot**2.5,back=t>recoil?sm(clamp((t-recoil)/(end-recoil))):0;
  const x0=home.x,y0=home.y+(n%3-1)*H*.07,tx=s.x+.035*s.h,ty=s.y-.38*s.h,wind={x:x0+.54*H,y:y0-H*(.43+.30*(n%3))};
  const x1=t<cast?mix(x0,wind.x,prep):mix(wind.x,tx,dart),y1=t<cast?mix(y0,wind.y,prep):mix(wind.y,ty,dart);
  const x=mix(x1,x0,back),y=mix(y1,y0,back)-H*.22*Math.sin(back*Math.PI);if(Math.hypot(x-x0,y-y0)<.08*H)return;
  const bow=(1-.72*dart)*H*(.55+.37*prep)+(back?H*.36*Math.sin(back*Math.PI):0),c1={x:x0+(x-x0)*.17-H*.19*prep*(1-dart),y:y0-bow},c2={x:mix(x0,x,.66),y:mix(y0,y,.62)-bow*.62},pts=[{x:x0,y:y0},c1,c2,{x,y}];
  const a=env(A,start,start+110,hit+250,end),major=env(A,hit-450,hit-180,hit+60,hit+300),active=t>=cast&&t<recoil+120;
  if(front!==active)return;const w=H*(.065+.075*major);ribbon(A,pts,w,a*.96,n+3);
  if(!front)ribbon(A,[pts[0],{x:c1.x-H*.13,y:c1.y-H*.32},{x:c2.x+H*.19,y:c2.y-H*.23},pts[3]],w*.58,a*.82,n+6);
  else if(t<hit+130)A.dot(x,y,H*.21,'#c1a257',clamp((t-cast)/(hit-cast))*.45,'source-over');
 }
 function plantPose(A,s,n){
  const t=A.age,hit=s.at,start=Math.max(600,hit-1100),end=Math.min(END-50,hit+1350);if(t<start||t>end)return null;
  const grow=env(A,start,start+300,end-350,end),coil=env(A,hit-575,hit-270,hit-155,hit-60),strike=env(A,hit-155,hit-14,hit+70,hit+280),linger=env(A,hit+90,hit+260,end-400,end);
  // Original source frame 15 is index 10. Stop at contact, not a continuous slide.
  let f;if(t<hit-170)f=Math.min(7,Math.floor(clamp((t-start)/(hit-170-start))*8));else if(t<hit)f=Math.min(9,8+Math.floor(clamp((t-hit+170)/170)*2));else if(t<hit+70)f=10;else if(t<hit+240)f=11+Math.min(1,Math.floor((t-hit-70)/85));else f=13+Math.min(4,Math.floor(clamp((t-hit-240)/(end-hit-240))*5));
  const base=.72+.68*sm(clamp((t-start)/(hit-start))),size=(base*(1+.58*coil+.81*strike)+.20*linger)*s.h/A.H,x=s.x+s.h*(.44+.23*coil+.15*strike),y=s.y+s.h*(.055+.07*strike);
  return {f,x,y,h:size,a:Math.min(1,grow*.99),strike};
 }
 function plant(A,s,n,front=false){
  const q=plantPose(A,s,n);if(!q)return;if(front){if(reduced()||q.strike<.20)return;A.spr('dp2-plant',q.f,q.x,q.y,q.h,{a:q.a*.90,clip:(c,h)=>{c.beginPath();c.ellipse(-.29*h,-.47*h,.32*h,.35*h,-.12,0,TAU);c.clip();}});}
  else A.spr('dp2-plant',q.f,q.x,q.y,q.h,{a:q.a});
 }
 // Hybrid trial: the previous engraved sigil must read before the physical thorn front.
 // Its quiet illumination survives the stage-hit chain, then the dusk flower rises behind
 // the final bite. The alpha-capped old textures never flash over faces or replace native hits.
 function legacyFloor(A,L,C,last){
  if(!L.length)return;const H=A.H,t=A.age,maxY=Math.max(...L.map(s=>s.y)),minY=Math.min(...L.map(s=>s.y)),spanX=Math.max(...L.map(s=>s.x))-Math.min(...L.map(s=>s.x));
  const scale=Math.min(4.65,Math.max(2.6,spanX/H+1.65,(maxY-minY)/H/.52+.62));
  const opening=env(A,220,800,HIT-125,HIT+180),tail=env(A,HIT-150,HIT+100,last+465,END-80);
  let beats=0;for(const s of L){const d=t-s.at;if(d>=0&&d<330)beats=Math.max(beats,1-sm(clamp(d/330)));}
  const ringAlpha=Math.min(.92,opening*.91+tail*(.42+.30*beats)),growth=.55+.45*A.k(220,820);
  A.spr('dp3-roots',0,C.x,C.y+.10*H,scale*growth,{a:ringAlpha,sy:.48});
  // Old spirit tendrils in depth, not more woody copies: two ghosted flanks per real foe.
  for(const [n,s] of L.entries()){
   const a=env(A,s.at-970,s.at-340,s.at+75,s.at+370);
   if(a>.01)for(const sign of [-1,1]){
    const grow=.55+.52*A.k(s.at-970,s.at-255),sway=Math.sin(t*.004+n+sign);
    A.spr('dp3-vine',(n+(sign===1?1:0))%3,s.x+sign*s.h*(.19+.06*sway),s.y+.06*s.h,(s.h/H)*grow,{a:a*.43,flip:sign<0,rot:sign*(6+4*sway)});
   }
  }
  // The legacy giant blossom is spectral in the rear and only appears on the final native beat.
  const after=env(A,last,last+220,END-440,END-25),q=A.k(last,last+280);
  A.spr('dp3-bloom',0,C.x+H*.18,C.y-H*.68,1.32+q*.84,{a:after*.29,rot:7*q});
 }
 function legacyContact(A,s,n){
  const d=A.age-s.at;if(d<0||d>510||reduced())return;
  const H=A.H,p=clamp(d/510),opacity=(1-sm(p))*.77;
  // Three authored, warm-violet glints trail the physical bite along its actual incoming direction.
  for(let j=0;j<6;j++){
   const lag=j*16,v=clamp((d-lag)/465);if(d<lag)continue;
   const ang=(j%3-1)*.63+(j<3?Math.PI:0),radius=s.h*(.13+v*(.62+.15*(j%3)));
   const dx=Math.cos(ang)*radius,dy=Math.sin(ang)*radius*.60-v*s.h*.17;
   A.spr('dp3-glow',j%3===0?1:0,s.x+dx,s.y-s.h*.46+dy,(.12+.04*(j%3))*(s.h/H),{a:opacity*(1-v)*.89});
  }
 }
 function burst(A,s,n,under=false){
  const t=A.age-s.at;if(t<0||t>930)return;const q=clamp(t/930),a=1-sm(q),x=s.x,y=s.y+.03*s.h;
  if(under){A.spr('dp2-eruption',Math.min(7,Math.floor(q*8)),x,y,(1.1+1.83*(1-(1-q)**2))*s.h/A.H,{a:a*.92,sx:1.18,sy:.58});return;}
  if(t<650)A.spr('dp2-eruption',Math.min(7,Math.floor(t/650*8)),x,y,(1.05+q*.45)*s.h/A.H,{a:(1-sm(clamp(t/650)))*.82,sx:.92,sy:1.08});
  if(reduced())return;const c=A.ctx,put=A.sheet('dp2-frag');if(!put)return;
  c.save();for(let j=0;j<(A.low?14:29);j++){const k=n*123+j,r=i=>A.r(k,i),u=(t-r(1)*45)/1000,life=.48+.38*r(2);if(u<0||u>life)continue;
   const dir=j%2?-1:1,v=(.7+2.3*r(3))*s.h,up=(1.7+2*r(4))*s.h,x0=x+dir*v*u,y0=y+(.48*r(5)-.18)*s.h*u-up*u+4.1*s.h*u*u,big=j<6,scale=(big?.19+.18*r(6):.08+.10*r(6))*s.h/A.H;
   c.globalAlpha=(1-u/life)**.7;put(big?6+j%2:Math.floor(r(7)*6),x0,y0,scale,r(8)*3+u*(dir*6+1));
  }c.restore();
 }
 return {
  floor(A){
   const L=foes(A),H=A.H,home=A.P('home',0,0),charge=env(A,300,850,HIT-150,HIT+310);phase(A,'dp2-floor',home.x,home.y+.04*H,1.1,charge*.88,{sx:1.08,sy:.62},132,1);if(!L.length)return;
   const C=center(A,L),maxY=Math.max(...L.map(s=>s.y)),minY=Math.min(...L.map(s=>s.y)),last=Math.max(...L.map(s=>s.at)),grove=env(A,640,1350,last+680,END),extent=Math.max(H*1.05,maxY-minY+H*.65);
   phase(A,'dp2-canopy',C.x+.18*H,maxY+.36*H,extent/H,grove*.87,{sx:A.wide?.84:.75},148,0);
   for(const [n,s] of L.entries()){const a=env(A,Math.max(440,s.at-1130),s.at-590,last+500,END);phase(A,'dp2-floor',s.x,s.y+.02*s.h,1.20*s.h/H,a*.98,{sx:1.15,sy:.68},108,n*.9);}
   legacyFloor(A,L,C,last);
   for(const [n,s] of L.entries()){plant(A,s,n);burst(A,s,n,true);}
  },
  mid(A){for(const [n,s] of foes(A).entries())braid(A,s,n,false);},
  over(A){
   const L=foes(A),H=A.H,t=A.age,C=center(A,L);for(const [n,s] of L.entries()){braid(A,s,n,true);plant(A,s,n,true);burst(A,s,n,false);legacyContact(A,s,n);}if(reduced()||!L.length)return;
   const last=Math.max(...L.map(s=>s.at)),early=env(A,1000,1400,last+320,END-30),c=A.ctx,put=A.sheet('dp2-frag');if(!put)return;
   c.save();for(let j=0;j<(A.low?8:18);j++){const k=80+j,r=i=>A.r(k,i),p=(t/1600+r(1))%1,sway=Math.sin(p*TAU+r(2)*TAU),x=C.x+(r(3)-.5)*H*2.8+sway*H*.24,y=C.y+(r(4)-.5)*H*3.3+p*.35*H;c.globalAlpha=early*(.15+.25*Math.sin(p*Math.PI));put(j%6,x,y,.08+.12*r(5),sway*.65+r(6)*2.2);}c.restore();
  }
 };
})();
