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
 // Thiết Phiến Kê Nữ (trial, owner 28/12/2026: "nghiên cứu làm đi vì đó cũng là cách nâng cấp vfx cho An Bá Đạo"): the field
 // goes dark, a giant of golden light copies her dance behind her, sweeps the foes twice with steel wind, then one fan as wide
 // as the enemy half snaps open and breaks into iron feathers. A dark beat stands where the reference has its white panel.
 const phapVu=(()=>{
  const H1=1230,H2=1700,H3=2500,H4=3060,E=4100,PV=[112,528],LEAF=14;
  const POSE=[[560,1],[1060,2],[1140,3],[1230,6],[1330,7],[1560,5],[1620,4],[1690,6],[1790,8],[2060,0],[2230,1],[2420,9],[2560,10]];
  const ARC=[1140,1170,1200,1235,1275,1320,1370,1425,1485,1545,-1610,1610,1640,1670,1705,1745,1790,1845,1905,1970,2035,-2100];
  const STEEL=[[0,'#050b14'],[.45,'#12324a'],[.75,'#3d8fae'],[1,'#c8dccc']],INK=[[0,'#060203'],[.5,'#1a0508'],[.74,'#6a0e16'],[.9,'#d8401e'],[1,'#ffb85a']],NIGHT=[[0,'#020102'],[.7,'#0c0609'],[1,'#3a1c12']];
  const cell=(L,t)=>{let n=-1,on=false;for(const v of L){if(Math.abs(v)>t)break;on=v>=0;if(on)n++;}return on?n:-1;};
  // landscape: she stands far to the left of the painted place, so giant and rings go to her and the fan reaches further
  const off=A=>A.wide?(A.P('home',0,0).x-A.X(128))/.92414:0;
  const ring=(A,x,y,r,fr,rot,a)=>{if(a<=.01)return;const c=A.ctx;c.save();c.translate(A.X(x),A.Y(y));c.scale(1,.34);A.spr('vong',fr,0,0,2*r*(A.wide?1.3:1)*.92414/A.H,{rot,a});c.restore();};
  const giant=(A,fr,a,o={})=>{const x=A.X(150+(o.x||0)+.92*off(A)),y=A.Y(592+(o.y||0));const h=3.0*108/84*(o.s||1)*(A.wide?1.42:1),c=A.ctx;A.spr('phap',fr,x,y,h,{a,slot:o.slot||0});if(!o.slot){c.save();c.globalCompositeOperation='lighter';A.spr('phap',fr,x,y,h,{a:.38*a});c.restore();}};
  /** One iron feather, centre in css px, `an` the way its tip points (degrees, 0 = right), length in css px. */
  const quill=(A,put,i,x,y,an,l,a)=>{if(a<=.01)return;const c=A.ctx;c.save();c.globalAlpha*=Math.min(1,a);put(i%4,A.X(x),A.Y(y),l*.92414/A.H,(an+90)*Math.PI/180);c.restore();};
  const pose=(A,s)=>{
   const t=A.age,k=A.k,i=s.n,H=A.H,jolt=(a,m)=>{const d=t-a;return d>0&&d<240?Math.sin(d/12+i*2)*m*(1-d/240):0;};
   const h1=H1-20+s.col*36+s.row*16,h2=H2-20+(2-s.row)*22+s.col*20,h3=H3+s.row*26+s.col*30,h4=H4+(2-s.row)*24+s.col*18;
   const a=k(h1,h1+90,'out')*(1-k(h1+200,h1+460)),b=k(h2,h2+90,'out')*(1-k(h2+200,h2+440)),c=k(h3,h3+140,'out')*(1-k(h4+320,h4+640,'in2')),d=k(h4,h4+170,'out')*(1-k(h4+320,h4+640,'in2')),down=h4+640,land=k(down-20,down+30)*(1-k(down+30,down+200));
   return {x:s.x+(.20*a+.16*b+.16*c+.20*d+jolt(h1,.04)+jolt(h2,.04)+jolt(h3,.06)+jolt(h4,.05))*H,y:s.y-(.05*a+.10*b+(.30+.10*s.col)*c+(.26+.12*(s.row%2))*d+(c>.5?Math.sin(t/140+i*1.7)*.03:0))*H,rot:11*a-9*b+(s.col?20:13)*c+(s.col?16:-24)*d,sx:1+.10*land,sy:1-.13*land,
    steel:Math.max(k(h1,h1+50)*(1-k(h1+220,h1+420)),k(h2,h2+50)*(1-k(h2+200,h2+330))),night:k(2370,2440)*(1-k(h3-10,h3+40)),ink:k(h3,h3+50)*(1-k(3560+i*30,4040))};
  };
  return {
   floor(A){
    const D=.92*off(A),t=A.age,k=A.k,on=k(420,900)*(1-k(3080,3420)),dark=k(2370,2430)*(1-k(H3-20,H3+40)),fan=k(H3-30,H3+90)*(1-k(H4+120,3700));
    // a phone drops pictures nobody drew for a moment: ask for the coming ones on every frame, so none is missing at its hit
    for(const [key,till] of [['vong',E],['quang',2100],['gaix',H2+400],['nan',3600],['long',E],['gaid',H4+500]])if(t<till)A.sheet(key);
    // one hue for the whole stage: steel blue under the wind, crimson under the fan
    A.dot(A.X(215),A.Y(470),4.3*A.H,'#0e3a5c',.75*k(260,900)*(1-k(2050,2400)),'source-over');A.dot(A.X(235),A.Y(480),4.8*A.H,'#7a0c18',.85*fan,'source-over');A.dot(A.X(150+D),A.Y(400),2.6*A.H,'#8a4a10',.55*on*(1-.5*dark),'lighter');
    const spin=t*.16,sp=k(60,620);
    ring(A,150+D,588,92+66*sp,0,spin*1.3,.95*sp*(1-k(2100,2420)));ring(A,150+D,590,150+90*k(200,900,'out'),0,-spin*.8+90,.7*k(200,700)*(1-k(2100,2420)));ring(A,150+D,592,150+70*k(2100,2500),1,spin*2,k(2060,2380)*(1-k(H4,3500)));ring(A,303,500,120+110*k(H3,H3+400,'out'),1,-spin*1.1,.9*k(H3,H3+80)*(1-k(3250,3900)));
    const up=k(520,820,'out');if(on>0){const fr=cell(POSE.map(v=>v[0]),t),kick=t>1130&&t<1330||t>1610&&t<1790?1:0,p=POSE[Math.max(0,fr)][1];
     // the pose before stays a moment as a fainter copy: a two-frame swing reads as one long movement
     const was=fr>0?POSE[fr-1]:null,ago=was?t-POSE[fr][0]:1e9;if(ago<150)giant(A,was[1],.42*(1-ago/150)*on,{slot:1,x:-8*kick});
     giant(A,p,on*(.9+.06*Math.sin(t/70)),{y:26*(1-up),s:.94+.06*up,x:kick*7});}
   },
   mid(A){
    const D=.8*off(A),t=A.age,k=A.k;if(t<=860||t>=E-20)return;
    if(t>2430&&t<3560){
     const open=k(2440,2620,'out'),shut=k(2900,H4,'in2'),fly=k(H4-10,3480,'out2'),gone=k(H4+60,3500),mid=-20;
     for(let q=0;q<LEAF;q++){const j=q%2?LEAF-1-(q>>1):q>>1,u=(j/(LEAF-1)-.5)*2,g=mid+u*66*open*(1-.30*shut)+Math.sin(t*.013+j)*.8+fly*(14*u+20*(A.r(j,3)-.5)),a=g*Math.PI/180,l=(368-.8*D+34*Math.cos(u*1.5))*(.42+.58*open)*(1+.05*Math.sin(t/60+j)*shut),r=fly*(70+130*A.r(j,5));
      A.spr('nan',j%2,A.X(PV[0]+D+Math.cos(a)*r),A.Y(PV[1]+Math.sin(a)*r+60*fly*fly*A.r(j,6)),l*.92414/A.H,{rot:g+90+fly*(A.r(j,7)-.5)*70,sx:1.06*(1-.35*gone),a:(1-gone)*k(2430,2470)});}
    }
    A.L.forEach((s,i)=>{const p=pose(A,s),q={rot:p.rot,sx:p.sx,sy:p.sy},out=1-k(3960,E-20);
     if(p.ink<1)A.unit(i,p.x,p.y,q);if(p.steel>0)A.unit(i,p.x,p.y,{...q,map:STEEL,key:'thep',a:.82*p.steel});if(p.night>0)A.unit(i,p.x,p.y,{...q,map:NIGHT,key:'dem',a:.95*p.night});if(p.ink>0)A.unit(i,p.x,p.y,{...q,map:INK,key:'son',a:p.ink*out});});
   },
   over(A){
    const D=.8*off(A),t=A.age,k=A.k,c=A.ctx,put=A.sheet('long'),arc=cell(ARC,t);
    if(arc>=0){A.full('cung',arc,1);c.save();c.globalCompositeOperation='lighter';A.full('quang',arc,.75);c.restore();}
    for(const s of A.L){const h1=H1-20+s.col*36+s.row*16,h2=H2-20+(2-s.row)*22+s.col*20,h3=H3+s.row*26+s.col*30,h4=H4+(2-s.row)*24+s.col*18,y=s.y-.5*s.h;
     for(const [h,key,z,rot,ms] of [[h1,'gaix',2.0,-24,300],[h2,'gaix',2.2,150,300],[h3,'gaid',2.7,20,360],[h4,'gaid',3.1,-150,400]]){const v=(t-h)/ms;if(v<0||v>=1)continue;A.dot(s.x,y,z*.42*A.H,key==='gaix'?'#2a86b0':'#d23a14',.7*(1-v)**1.6,'lighter');const q=1.32*z*(1-.1*A.r(s.n,z));c.save();c.translate(s.x,y-(h>H2?.3:.05)*A.H);c.rotate((h===h1?14:h===h2?-32:-12)*Math.PI/180);c.scale(1.18,.86);A.spr(key,Math.floor(v*6),0,0,q,{rot:rot+s.n*47});c.restore();}}
    if(!put)return;
    // feathers drawn in from the whole screen towards the giant's fan hand: the breath before the big strike
    if(t>2020&&t<2500)for(let j=0;j<(A.low?22:32);j++){const v=(t-2020-150*A.r(j,21))/(230+90*A.r(j,22));if(v<=0||v>=1)continue;const a=6.283*(j/32)+v*1.3,R=(150+170*A.r(j,23))*(1-v**1.8)+8;quill(A,put,j,PV[0]+D+60+R*Math.cos(a),PV[1]-90+R*Math.sin(a),a*180/Math.PI+118,34+26*A.r(j,24),Math.min(1,v*5)*.95);}
    // the fan breaks: feathers fly over the enemy side
    if(t>H4-10&&t<H4+620)for(let j=0;j<(A.low?26:40);j++){const v=(t-H4+10-70*A.r(j,31))/(330+190*A.r(j,32));if(v<=0||v>=1)continue;const a=(-88+140*A.r(j,33))*Math.PI/180,R=70+(330+190*A.r(j,34))*(1-(1-v)**2.2);quill(A,put,j,PV[0]+D+(1-.8*D/368)*R*Math.cos(a),PV[1]+R*Math.sin(a)+50*v*v,a*180/Math.PI+30*(A.r(j,35)-.5)+50*v*(A.r(j,36)-.5),46+44*A.r(j,37),Math.min(1,v*8)*Math.min(1,(1-v)*4));}
    // three of them stay in the ground round each square, glow like iron from the forge and go out one by one
    for(const s of A.L)[[-26,8,-118,62],[20,12,-66,74],[2,20,-94,50]].forEach(([X0,dy,a0,l0],q)=>{const dx=X0+10*(A.r(s.n*3+q,51)-.5),an=a0+34*(A.r(s.n*3+q,52)-.5),l=l0*(.8+.45*A.r(s.n*3+q,53));
     const b=H4+90+34*s.n+26*q,v=(t-b)/130;if(v<=0)return;const end=3560+60*((s.n*3+q*5)%7),out=k(end,end+260,'linear'),fx=s.x+dx*.92414,fy=s.y+(dy-.42*l)*.92414,w=Math.min(1,v),x=(fx-800)/.92414+195,y=(fy-435)/.92414+402;
     quill(A,put,q+s.n,x-90*(1-w)*Math.cos(an*Math.PI/180+3.1),y-150*(1-w),an+(w>=1?Math.sin((t-b)/26)*7*Math.max(0,1-(t-b-130)/260):0),l,Math.min(1,v*3)*(1-out));
     if(w>=1){A.dot(fx,fy,.55*A.H,'#c8380e',.55*(1-out)*(.8+.2*Math.sin(t/60+q)),'lighter');A.dot(s.x+dx*.92414,s.y+dy*.92414,.26*A.H,'#ff9a3a',.7*(1-out),'lighter');}
     if(out>0&&out<1)for(let m=0;m<4;m++)A.dot(fx+(A.r(m+q*4,s.n+41)-.5)*.3*A.H,fy-(.1+.9*out)*A.H*(.3+.5*A.r(m,42+q)),.06*A.H,'#ffb050',.9*(1-out),'lighter');
    });
    A.part({at:H1-60,ms:240,n:26,ref:'foes',box:[2.4,4],kind:'streak',col:['#5fb0cc','#c8d8c4'],ang:-10,spread:70,v:[2,6],size:[.02,.05],life:[200,420],drag:2,a:.9},1);
    A.part({at:H2-60,ms:240,n:26,ref:'foes',box:[2.4,4],kind:'streak',col:['#5fb0cc','#e0c078'],ang:-40,spread:70,v:[2,6],size:[.02,.05],life:[200,420],drag:2,a:.9},2);
    A.part({at:H3,ms:360,n:46,ref:'foes',box:[2.2,4],kind:'streak',col:['#ff7a22','#ffc060','#c81e18'],ang:-60,spread:120,v:[2,7],g:3,size:[.02,.06],life:[260,620],drag:1.6,a:.95},3);
    A.part({at:H4+40,ms:900,n:60,ref:'foes',box:[3,4.4],kind:'dot',col:['#ff8a30','#d8401e'],ang:-90,spread:30,v:[.3,1.2],size:[.012,.035],life:[500,900],a:.95,sway:.1,blend:'lighter'},4);
   }
  };
 })();
 return {'trung-co':trungCo,'van-tuong':vanTuong,'hoa-tinh-lan':hoaTinhLan,'mua-vang':muaVang,'van-khac':vanKhac,'phap-vu':phapVu};
})();
