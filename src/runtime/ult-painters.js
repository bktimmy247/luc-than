// ---- Painted scenes of five ultimates (owner 24/12/2026: "duyệt các bản ulti", then "Đưa cả hai vào game") ---------------
// Toán Bàn Thương Nhân (gold waterfall buries the foes, gold statues burst into coins), Trùng Cổ Đồng Tử (a river of
// jewel beetles, silk cocoons that burst open), Vạn Tượng Sơn Nhân (mountains lift the foes out of a sea of clouds and break
// apart), Tiểu Linh (a dead peach tree blossoms, its petals become a storm) and Tỏa Liên Tù Nữ (a wrecking ball wound from
// chains). Named by hero.json acting.painter, drawn with painterApi() of ult-acting.js. They only draw: hits, damage and
// effects stay in the combat domain. Owner's rules for all of them: no white flash, no cracked ground, and the scene never just
// fades out: it ends on a second blast that carries the second hit, with something of it left on the field.
var ULT_PAINTERS=(()=>{
 const TAU=Math.PI*2,css=v=>v/.92414/91; // css px of the painting -> bodies

 // Toán Bàn: flicked coin grows, gold pours through its square hole, foes are buried, turn to gold and burst into coins.
 const toanBan=(()=>{
  const T0=900,B2=1700,H1=1950,B3=2960,H2=3620,H3=4300,K0=4760,K1=5700;
  const GOLD=[[0,'#2a0d02'],[.30,'#7c3c08'],[.55,'#d08a18'],[.80,'#fbc842'],[1,'#ffe88c']],AMBER=[[0,'#1c0a04'],[.4,'#6a3412'],[.75,'#c07c28'],[1,'#f4c868']];
  const pose=(A,s)=>{
   const t=A.age,H=A.H,i=s.slot,k=A.k,a=H1+s.row*70,b=k(a,a+200,'out')*(1-k(B3-200,B3+200)),c=k(H1+300,B3)*(1-k(H2-90,H2+20)),st=b*(1-c);let x=s.x,y=s.y,rot=0;
   rot+=(16+5*Math.sin(t/60+i))*st+c*([-13,9,12,-10,-8,14][i]+3.5*Math.sin(t/110+i*2));x+=(.14*b+.02*Math.sin(t/38+i*3)*b)*H;y+=c*.06*H;
   const tr=k(H2+260,H3-20,'in2')*(t<H3?1:0),bl=k(H3,H3+130,'out')*(1-k(H3+200,H3+460));x+=(Math.sin(t*.09+i*2)*.030*tr+.26*bl)*H;rot+=20*bl;y-=.10*bl*H;return {x,y,rot,tr};
  };
  const coin=A=>{
   const t=A.age,H=A.H,u=A.k(T0,T0+720,'out2'),z=A.k(B3-40,B3+420,'in2'),P=A.P('home',.42,-.95),x=P.x+(A.X(252)-P.x)*u+z*.3*H,y=P.y+(A.Y(172)-P.y)*u-Math.sin(u*Math.PI)*.35*H-z*4.4*H;
   const s=(.05+.95*Math.pow(u,1.5))*(1+.07*Math.sin(Math.min(1,Math.max(0,(t-T0-700)/260))*Math.PI))*(1-.45*z),ph=5*(1-Math.pow(1-Math.min(1,Math.max(0,t-T0)/800),2.4))+z*2.2;
   return {x,y,s,fr:Math.round(ph*12)%12,on:t>T0&&t<B3+430};
  };
  return {
   floor(A){const o=A.k(B2,B2+300)*(1-A.k(K0,K0+500)),f=A.P('foes',0,.35);A.dot(f.x-.2*A.H,f.y,3.8*A.H,'#8a4206',.55*o,'lighter');},
   mid(A){
    const t=A.age,H=A.H,k=A.k,C=coin(A);
    if(C.on){
     A.dot(C.x,C.y,2.7*H*C.s,'#c46a10',.55*k(B2-200,B2+100)+.25,'lighter');const o=k(B2-60,B2+90)*(1-k(B3-120,B3));
     A.dot(C.x,C.y,.86*H,'#ffa020',.95*o);A.spr('coin',C.fr,C.x,C.y,css(480*.91)*C.s);A.dot(C.x,C.y,.80*H,'#f0a028',.55*o*(.85+.15*Math.sin(t/50)),'lighter');
    }
    // the fall: its head rushes down, later its tail runs dry
    if(t>B2&&t<B3+330){
     const u=k(B2,B2+330,'in2'),v=k(B3-60,B3+300,'in2'),clip=(c,h)=>{const s=h/1768,a=(-584+v*1500)*s,b=(-584+u*1500)*s;c.beginPath();c.moveTo(-2000,a);c.lineTo(2000,a);for(let q=20;q>=-20;q--)c.lineTo(q*48*s,b+Math.sin(q*1.9+t/30)*26*s-Math.abs(q)*6*s);c.lineTo(-2000,b);c.closePath();c.clip();};
     A.full('fall',Math.floor(t/50)%12,1,{clip});
    }
    const g=k(H1+120,B3+60,'linear')*7*(1-k(H2-230,H2+20,'in2')),v=k(H1+120,H1+260)*(1-k(H2-60,H2+60)),k0=Math.min(7,Math.floor(g)),z=k(H2-140,H2-40)*(1-k(K0+80,K0+620)),gold=t<H3?k(H2-120,H2-20):0,dusty=k(H1+200,H1+500)*(1-gold);
    for(let r=0;r<4;r++){
     A.full('pile'+r,k0,v);if(k0<7)A.full('pile'+r,k0+1,v*(g-k0),{slot:1});A.full('coins',r,z,{slot:r});if(r===3||t<860||t>K0+300)continue;
     A.L.forEach((s,i)=>{
      if(s.row!==r)return;const p=pose(A,s);if(gold<.995)A.unit(i,p.x,p.y,{rot:p.rot});
      if(dusty>0&&(t<H2||t>H3))A.unit(i,p.x,p.y,{rot:p.rot,map:AMBER,key:'amber',keep:.45,a:t>H3?.7*(1-k(H3+300,K0+280)):dusty});
      if(gold>0)A.unit(i,p.x,p.y,{rot:p.rot,map:GOLD,key:'gold',still:true,a:gold});
      A.dot(p.x,p.y-.42*H,(.55+.25*p.tr)*H,'#ff9a1c',.75*p.tr,'lighter');
     });
    }
   },
   over(A){
    const t=A.age,H=A.H,k=A.k,L=A.L;if(!L.length)return;
    A.full('rain',Math.floor(t/50+4)%12,k(H1-20,H1+120)*(1-k(B3+40,B3+260)));
    // a few coins tumble past right in front of the lens
    for(let j=0;j<7;j++){const u=(t-B2-180-j*190)/620;if(u>=0&&u<=1)A.spr('coin-s',Math.floor(t/36+j*3)%12,A.X([30,372,120,14,340,70,160][j])+(j%2?.3:-.2)*u*H,A.Y(-60+980*u*u+60*u),[.9,1.15,.55,1.2,.6,.75,.45][j],{rot:40*j+u*60});}
    // the statues burst, one after the other
    L.forEach((s,i)=>{
     const u=t-H3-[0,50,25,75,40,95][s.slot],x=s.x,y=s.y-.42*H;if(u<0||u>760)return;const g=Math.exp(-u/130);
     A.dot(x,y,1.25*H*(.6+.5*(1-g)),'#ff9416',.95*g,'lighter');A.dot(x,y,.55*H,'#ffc040',.9*g,'lighter');if(u/46<13)A.spr('burst',u/46,x,y,css(469),{slot:i,flip:i%2===1,a:1-k(H3+520,H3+700)});
    });
    // coins rain back on the field
    if(t>H3+80&&t<K0+260)A.full('rain',Math.floor(t/50)%12,.95*k(H3+80,H3+220)*(1-k(K0-60,K0+240)));
    for(let j=0;j<9;j++){const u=(t-H3-40-j*34)/680;if(u<0||u>1)continue;const s=L[j%L.length],a=-1.57+(A.r(j,3)-.5)*2.6;A.spr('coin-s',Math.floor(t/34+j*3)%12,s.x+Math.cos(a)*u*2.9*H,s.y-.4*H+Math.sin(a)*u*2.6*H+3.6*u*u*H,.30+.75*u,{rot:50*j+u*90});}
    // and fly back into his purse while the field lights up again
    if(t>K0-120&&t<K1+80){
     const P=A.P('home',.10,-.42);
     for(let j=0;j<78;j++){
      const u=(t-K0+120-j*10.5)/430;if(u<0||u>1)continue;const s=L[j%L.length],x=s.x+(A.r(j,2)-.5)*1.5*H,y=s.y+(A.r(j,3)-.35)*.45*H,q=u*u*(3-2*u),X=x+(P.x-x)*q,Y=y+(P.y-y)*q-Math.sin(u*Math.PI)*(.55+.9*A.r(j,5))*H;
      A.dot(X,Y,.15*H,'#f0a020',.5,'lighter');A.spr('coin-s',Math.floor(t/30+j*5)%12,X,Y,.21*(1-.25*q),{rot:j*40});
     }
     A.dot(P.x,P.y,(.75+.12*Math.sin(t/32))*H,'#ffae2a',.65*k(K0+260,K0+420)*(1-k(K1-60,K1+80)),'lighter');
    }
    const z=k(H2,H2+140)*(1-k(K0,K0+500));
    if(z>0)for(const s of L){
     const T=(t+s.n*137)/700,m=Math.floor(T),q=Math.sin((T%1)*Math.PI)*z,x=s.x+(A.r(s.n+m*7,3)-.5)*.5*H,y=s.y-(.35+.45*A.r(s.n+m*5,4))*H;A.dot(x,y,.16*H*q,'#ffd870',.9*q,'lighter');
     for(const r of [0,Math.PI/2]){A.ctx.save();A.ctx.translate(x,y);A.ctx.rotate(r);A.ctx.scale(1,.07);A.dot(0,0,.42*H*q,'#ffe59a',1,'lighter');A.ctx.restore();}
    }
    const G=['#f8c040','#ffdc78','#e08a1c'];
    A.part({at:B2+260,ms:1500,n:90,ref:'foes',dx:-.4,dy:.2,box:[4.2,4.8],kind:'dot',col:G,ang:-90,spread:60,v:[.8,3],size:[.010,.032],life:[500,1200],sway:.3},1);
    A.part({at:H2-100,ms:900,n:60,ref:'foes',box:[2.6,4.4],kind:'dot',col:G,ang:-90,spread:40,v:[.3,1.1],size:[.010,.028],life:[800,1600],sway:.3},2);
    A.part({at:H3,ms:120,n:240,ref:'foes',dy:-.4,box:[1.8,4.0],kind:'dot',col:G,ang:-90,spread:180,v:[1.2,5.5],g:3.2,size:[.012,.042],life:[700,1700]},3);
    A.part({at:K0+200,ms:900,n:60,ref:'foes',dy:-.2,box:[2.8,4.6],kind:'dot',col:G,ang:-90,spread:50,v:[.2,.9],size:[.010,.026],life:[600,1200],sway:.3},4);
   }
  };
 })();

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
 // Tiểu Linh: a dead peach tree grows behind the foes, its roots wrap and drain them, it blossoms (first hit, peaches heal the
 // team), then the wind tears every petal off into a storm that bursts (second hit) and leaves a carpet of petals.
 const tieuLinh=(()=>{
  const B1=700,S1=1150,Q1=1330,N=2600,H1=3420,TR=4180,H2=5180;
  const DRY=[[0,'#120a0c'],[.45,'#5c4640'],[1,'#b89c84']],PINK=[[0,'#3a0a28'],[.5,'#d83a78'],[1,'#ffb0c4']];
  const run=(A,key,a,t0,ms,n,o)=>{if(A.age>=t0)A.full(key,Math.min(n-1,(A.age-t0)/ms),a,o);},loop=(A,key,a,ms,n,o)=>A.full(key,Math.floor(A.age/ms)%n,a,o);
  const breath=A=>.92+.08*Math.sin(A.age/110),blow=A=>({s:.82+.18*A.k(TR,TR+600,'out')-.22*A.k(H2-260,H2,'in2')});
  return {
   floor(A){
    const t=A.age,H=A.H,k=A.k,g=k(B1,B1+900,'out'),n=k(N,H1-100),v=k(TR,TR+300),out=1-k(6350,6900),fl=breath(A),grown=B1+14*65,bloom=N+12*55,bare=1-k(H2+250,H2+900),x=A.X(300),y=A.Y(170);
    A.dot(x,y,4.6*H,'#5a2470',.40*g*(1-n)*out,'lighter');A.dot(x,y+.6*H,5.6*H,'#b02a6a',.46*n*(1-.55*v)*fl*out,'lighter');
    A.dot(A.X(302),A.Y(500),4.4*H,'#8a1e58',(.42*n+.22*k(H2-20,H2+200)*(1-k(H2+200,H2+1000)))*out*fl,'lighter');
    A.full('tham',0,Math.max(.45*k(H1,H1+500),k(H2+120,H2+520))*out);A.full('thamg',0,.55*k(H2+120,H2+520)*out*(.75+.25*Math.sin(t/170)),{blend:'lighter'});
    if(t>=B1&&t<grown)run(A,'moc',1,B1,65,14);
    if(t>=grown){A.full('khog',0,.55*(1-n)*fl*k(grown,grown+200),{blend:'lighter'});if(t<N+200)A.full('kho',0,1);}
    if(t<S1+560)run(A,'sanm',1,S1,70,8);else A.full('san',0,bare);
    A.full('sang',0,.7*k(Q1+300,Q1+600)*(1-n)*fl,{blend:'lighter'});
    // blossom spreads from the trunk outwards; the storm strips it the same way back
    if(t>=N&&t<bloom)run(A,'nom',k(N,N+130),N,55,12);
    else if(t>=bloom&&t<TR){A.full('no',0,1);A.full('nog',0,.22*fl*k(bloom,bloom+200),{blend:'lighter'});}
    else if(t>=TR&&t<TR+480)A.full('nom',11-Math.floor((t-TR)/40),1);else if(t>=TR+480)A.full('kho',0,bare);
   },
   mid(A){
    const t=A.age,H=A.H,k=A.k,n=k(N+250,H1),v=k(TR+40,TR+360),b=k(H2-20,H2+60),w=1-v,wrap=t<Q1+520;
    loop(A,'baos',v*(1-b),42,12,blow(A));
    if(wrap)run(A,'qsm',w,Q1,65,8);else{A.full('qs',0,w*(1-n));A.full('qns',0,w*n);}
    A.L.forEach((s,i)=>{
     const q=s.slot,sh=t>Q1+400&&t<H1?Math.sin(t/34+q)*.012*H:0,sq=t>H1?Math.exp((H1-t)/160):0,sw=k(TR,TR+500)*(1-b),u=Math.max(0,(t-H2-(s.col?0:35))/1000),j=Math.max(0,Math.sin(Math.min(Math.PI,u*4.4))),land=u>.71?Math.exp((.71-u)*7)*Math.cos((u-.71)*26):0;
     const x=s.x+sh+sw*Math.sin(t/120+q*1.3)*.10*H+.34*j*(s.col?1:.7)*H,y=s.y-(.30*sw+.12*sw*Math.sin(t/150+q)+.62*j)*H,o={rot:sw*(q%2?-1:1)*(8+5*Math.sin(t/140+q))+j*(q%2?-34:30),sx:1-.06*sq+.12*land,sy:1-.14*land};
     A.unit(i,x,y,o);const dry=.62*k(Q1+400,H1-200)*(1-k(6100,6600))*(1-.7*v),p=Math.max(sq*.6,.32*sw,u>0?.42*Math.min(1,u*9)*Math.exp(-u*2.4):0);
     if(dry>.01)A.unit(i,x,y,{...o,map:DRY,key:'dry',keep:.28,a:dry});if(p>.02)A.unit(i,x,y,{...o,map:PINK,key:'pink',keep:.4,a:p});
    });
    if(wrap)run(A,'qtm',w,Q1,65,8);else{A.full('qt',0,w*(1-n));A.full('qtg',0,.8*w*(1-n)*(.7+.3*Math.sin(t/60)),{blend:'lighter'});A.full('qnt',0,w*n);}
    // life drawn out of the foes, along the roots and up the trunk
    const f=k(Q1+400,Q1+800)*(1-k(H1+200,H1+600)),bx=A.X(318),by=A.Y(292);
    if(f>0)for(const s of A.L){
     const i=s.slot,m=s.row*3+2,mx=A.X(302+(s.col?14:-14));A.dot(s.x,s.y-.4*H,H,'#ff5a8a',.22*f*(.7+.3*Math.sin(t/70+i)),'lighter');
     for(let j=0;j<m;j++){const u=(t/900+j/m+i*.13)%1,z=Math.sin(u*3.14)*(1-u)*1.6,x=u<.35?s.x+(mx-s.x)*u/.35:mx+(bx-mx)*(u-.35)/.65+Math.sin(u*14+i)*.10*H,y=s.y-.1*H+(by-s.y+.1*H)*Math.pow(u,1.2)-.12*H*Math.sin(u*3.1);A.dot(x,y,.20*H,'#ff4a86',.45*f*z,'lighter');A.dot(x,y,.06*H,'#ffb890',.9*f*z);}
    }
   },
   over(A){
    const t=A.age,H=A.H,k=A.k,n=k(N+200,H1),v=k(TR,TR+300),b=k(H2-20,H2+50);
    A.full('ru',0,n*(1-v),{dy:-.25*(1-k(N+200,H1+200,'out')),rot:.9*Math.sin(t/420)});
    loop(A,'roi',Math.max(n*(1-v),k(H2+500,H2+800)*(1-k(6400,6900))),88,12);
    // peaches fall down the lane between the two sides, swing over to each friend and burst above the head
    A.friends().forEach((s,i)=>{
     const t0=H1-640+i*35,a=k(t0,t0+80),e=k(t0+440,t0+560),g=k(t0+440,t0+620)*(1-k(H1+1200,H1+1800)),top=s.y-s.h-.46*H,p=.75+.25*Math.sin(t/130+i);
     if(g>0){
      A.dot(s.x,s.y-s.h*.5,1.2*H,'#ff6a98',.26*g*p,'lighter');A.dot(s.x,s.y-s.h*.1,.8*H,'#58c86a',.30*g*p,'lighter');
      for(let j=0;j<14;j++){const w=j/14*TAU+t/420,z=Math.sin(w),y=s.y-s.h*(.12+.9*((t/1500+A.r(j,i))%1)),r=(.42+.06*A.r(j,9))*H;A.dot(s.x+Math.cos(w)*r,y+z*.12*H,.055*H,j%3?'#ff8ab0':'#9aea8a',g*(.55+.4*z),'lighter');}
     }
     if(a>0&&e<1){
      const q=Math.min(1,(t-t0)/440),x0=A.X(205+i%2*14),y0=A.Y(150),x=x0+(s.x-x0)*q*q*q,y=y0+(top-y0)*(1-Math.pow(1-q,1.6))-.10*H*Math.sin(q*3.14);
      A.dot(x,y,.85*H,'#ff6a90',.55*k(t0,t0+150)*(1-e),'lighter');A.spr('dao',0,x,y,.42*(1+.5*e),{a:a*(1-e),rot:(q*q-1)*50});
     }
    });
    loop(A,'baot',v*(1-b),42,12,blow(A));
    if(t>=H2-20&&t<H2+850){A.dot(A.X(302),A.Y(452),4.4*H,'#ff4a8a',.16*k(H2-20,H2+110)*(1-k(H2+110,H2+520)),'lighter');run(A,'vo',1-k(H2+430,H2+800),H2-20,62,14);}
    A.part({at:B1,ms:1500,n:70,ref:'foes',dx:.1,dy:-1.2,box:[3.0,4.6],kind:'dot',col:['#ff8a3a','#ffb05a','#c84a6a'],ang:-90,spread:60,v:[.3,1.2],size:[.010,.030],life:[700,1500],sway:.4},1);
    A.part({at:H2+100,ms:1300,n:90,ref:'foes',dy:.2,box:[3.0,4.8],kind:'dot',col:['#ff9ab8','#ffc0cc','#f05a8a'],ang:-90,spread:60,v:[.2,.9],size:[.012,.032],life:[700,1500],sway:.5},3);
   }
  };
 })();

 // Tỏa Liên: she tears her shackles off, chains shoot in from the edges of the screen and wind into a spiked wrecking ball, the
 // foes are cuffed, the ball sweeps across all three rows (first hit), is jerked back into the sky and bursts: chains lash
 // down on the foes (second hit) and the broken links stay on the ground.
 const toaLien=(()=>{
  const T1=760,G=1060,C1=1960,K=2060,V1=2450,H1=3000,D=3880,H2=4880,B0=H2-190;
  const COLD=[[0,'#0a0c18'],[.5,'#46506e'],[1,'#a8b4d0']],RED=[[0,'#24040e'],[.5,'#b01c40'],[1,'#ff8a86']];
  const PATH=[[V1,225,200],[H1-330,120,60],[H1-190,128,48],[H1-75,256,300],[H1,318,462],[H1+75,354,640],[H1+230,410,1080]],CHAINS=[[150,1.15],[32,1.05],[205,.85],[-28,.85],[112,.95],[70,.90]];
  const DEG=180/Math.PI,SKY=-700;
  /** Where the ball is: a smooth curve through PATH, in css px of the painting. */
  const way=t=>{
   if(t<=PATH[0][0])return [PATH[0][1],PATH[0][2]];let i=0;while(i<PATH.length-2&&t>PATH[i+1][0])i++;
   const a=PATH[Math.max(0,i-1)],b=PATH[i],c=PATH[i+1],d=PATH[Math.min(PATH.length-1,i+2)],l=c[0]-b[0],u=Math.min(1,(t-b[0])/l),q=u*u,w=q*u;
   return [1,2].map(n=>(2*w-3*q+1)*b[n]+(w-2*q+u)*(c[n]-a[n])/Math.max(1,c[0]-a[0])*l+(3*q-2*w)*c[n]+(w-q)*(d[n]-b[n])/Math.max(1,d[0]-b[0])*l);
  };
  /** A clip `size` css px tall with its middle at (x,y) css px. */
  const put=(A,key,fr,x,y,size,o)=>A.spr(key,fr,A.X(x),A.Y(y),css(size),o);
  /** A straight chain from r0 to r1 css px away from (x,y) at angle g; its links belong to the r0 end. */
  const chain=(A,x,y,g,r0,r1,k)=>{const l=576*k,c=Math.cos(g),s=Math.sin(g);for(let r=r0,i=0;r<r1&&i<9;r+=l,i++){const m=r+l/2,cut=Math.min(1,(r1-r)/l);put(A,'day',0,x+c*m,y+s*m,110*k,{rot:g*DEG,clip:cut<1?(q,h)=>{const w=h*576/110;q.beginPath();q.rect(-w/2,-h,w*cut,h*2);q.clip();}:undefined});}};
  const ball=(A,x,y,size,ax,ay,glow)=>{const rot=Math.atan2(ay-y,ax-x)*DEG+90;put(A,'net',0,x,y,size,{rot});put(A,'netg',0,x,y,size,{rot,a:glow,blend:'lighter'});};
  return {
   floor(A){
    const t=A.age,H=A.H,k=A.k,g=k(600,1300)*(1-k(6200,6780)),v=k(H2-60,H2+80),fl=.9+.1*Math.sin(t/90),on=k(G,C1)*(1-k(V1,H1-150)),hot=k(D+200,H2,'in2');
    A.dot(A.X(225),A.Y(200),4.8*H,'#2a3a78',.42*g*(1-v),'lighter');A.dot(A.X(225),A.Y(200),3*H,'#a01840',.42*on*fl,'lighter');
    A.dot(A.X(262),A.Y(195),(3+1.2*hot)*H,'#c01c44',(.35+.35*hot)*k(D,D+150)*(1-k(H2,H2+250))*fl,'lighter');A.dot(A.X(300),A.Y(480),4.8*H,'#7a1434',(.28*k(H1-60,H1+60)*(1-v)+.34*k(H2-60,H2+220)*fl)*g,'lighter');
    const d=k(H2+140,H2+420,'in2');A.full('dat',0,Math.min(1,d*2)*(1-k(6200,6750)),{dy:-.9*(1-d)});
    // six great chains shoot in from the edges and are wound into the ball
    if(t>T1&&t<C1)CHAINS.forEach(([deg,z],i)=>{
     const far=A.wide?1500:760,t0=T1+20+i*28,u=k(t0,t0+260,'out');if(u<=0)return;
     const s=k(G+40+i*30,C1-140+i*18,'in2'),a=deg/DEG+(1-s)*Math.sin(t/26+i)*.006*k(t0+200,t0+300),r=760*(1-u),slip=s*far*1.02;
     chain(A,225,200,a,u<1?r:-(slip%(576*z)),far-slip,z);if(u<1)put(A,'vun',16+Math.floor(t/40+i)%8,225+Math.cos(a)*r,200+Math.sin(a)*r,96*z);
    });
    // the ball winds itself up, hangs, then is pulled back for the swing
    if(t>G&&t<H1-190){
     const [x0,y0]=way(t),j=t>C1?Math.exp((C1-t)/130)*Math.sin((t-C1)/22):0,x=x0+(t>=C1?Math.sin((t-C1)/300)*7*(1-k(V1,V1+200)):0),y=y0+j*16,ax=225-165*k(V1,V1+300);
     if(t>C1-160){const a=Math.atan2(SKY-y,ax-x),r=150+500*(1-k(C1-160,C1-20,'out'));chain(A,x+Math.cos(a)*r,y+Math.sin(a)*r,a,0,700,1.05);}
     if(t<C1)put(A,'cuon',(t-G)/((C1-G)/14),x,y,430*(.55+.45*k(G,C1-150,'out')),{a:k(G,G+80)});else ball(A,x,y,430,ax,SKY,.6*fl);
    }
    // jerked back into the sky, it strains until it bursts
    if(t>D-260&&t<B0+30){
     const u=k(D-260,D,'in2'),j=t>D?Math.exp((D-t)/170)*Math.sin((t-D)/30):0,z=k(D+250,H2,'in2'),x=262+Math.sin(t/9)*5*z,y=-260+455*u+j*26+Math.cos(t/7)*4*z,size=430*(1+.07*z);
     chain(A,x,y-150,-Math.PI/2,0,520,1.05);ball(A,x,y,size,x,SKY,.5+.5*z);if(z>.2)put(A,'netg',0,x,y,450*(1+.09*z),{a:.8*z*(.6+.4*Math.sin(t/28)),blend:'lighter'});
    }
   },
   mid(A){
    const t=A.age,H=A.H,k=A.k;
    A.L.forEach((s,i)=>{
     const n=s.slot,a=(t-H1-(s.row-1)*75+(s.col?12:-18))/1000,b=(t-H2-(n%3)*28)/1000,k1=a>0?Math.exp(-3.4*a)*Math.min(1,a*18):0,k2=b>0?Math.exp(-2.6*b)*Math.min(1,b*14):0,hop=b>0?Math.max(0,Math.sin(Math.min(Math.PI,b*4.8))):0,land=b>.655?Math.exp((.655-b)*8)*Math.cos((b-.655)*28):0;
     const pull=(t>K+330&&t<H1-120)||(t>D&&t<H2-100)?Math.sin(t/38+n*2)*.016*H:0,x=s.x+(.34*k1*(1+.35*Math.sin(a*17))+.30*hop)*H+pull,y=s.y-(.10*k1+.66*hop)*H,o={rot:24*k1+(n%2?30:-26)*hop,sx:1+.12*land,sy:1-.13*land};
     // the cuffs drop on the feet and snap shut; the last blow breaks them
     const c0=K+n*46,d=k(c0,c0+150,'in2'),shut=t-c0-230,fr=Math.min(5,Math.floor(Math.max(0,t-c0-110)/26)),on=t>c0&&t<H2?Math.min(1,d*3):0,cx=s.x+.35*(x-s.x),cy=s.y-.25*H-(1-d)*1.3*H+(shut>0?Math.exp(-shut/70)*Math.sin(shut/18)*.03*H:0),co={a:on,rot:o.rot*.25};
     A.spr('cums',fr,cx,cy,css(118),co);A.unit(i,x,y,o);const f=Math.max(k1*.6,k2*.75),cold=.34*k(c0+200,c0+500)*(1-f)*(1-k(H2,H2+100));
     if(cold>.01)A.unit(i,x,y,{...o,map:COLD,key:'cold',keep:.35,a:cold});if(f>.03)A.unit(i,x,y,{...o,map:RED,key:'red',keep:.4,a:f});
     A.spr('cumt',fr,cx,cy,css(118),co);if(shut>0&&on>0)A.dot(cx,cy,.9*H,'#ff4a70',.6*Math.exp(-shut/90),'lighter');
    });
   },
   over(A){
    const t=A.age,H=A.H,k=A.k;
    // her broken shackles fly up into the core of the ball
    if(t>T1&&t<C1-100){
     const P=A.P('home',0,-.55),hx=195+(P.x-800)*.92414,hy=402+(P.y-435)*.92414;
     for(let i=0;i<34;i++){
      const u=(t-T1-i*9-A.r(i,1)*60)/(560+260*A.r(i,2));if(u<=0||u>=1)continue;const e=u*u*(3-2*u),w=Math.sin(u*Math.PI)*(18+34*A.r(i,4)),q=A.r(i,3)*TAU+u*5,kind=i%9===0?8:i%13===0?16:0;
      put(A,'vun',kind+Math.floor(u*22+i)%8,hx+(218-hx)*(1-Math.pow(1-u,2.6))+Math.cos(q)*w,hy+(200-hy)*e+Math.sin(q)*w,(26+22*A.r(i,6))*(kind?1.4:1),{a:Math.min(1,u*8,(1-u)*8)});
     }
    }
    // the swing, down across the three rows
    if(t>=H1-190&&t<H1+235){const [x,y]=way(t),a=Math.atan2(SKY-y,60-x),m=k(H1-150,H1-90);chain(A,x+Math.cos(a)*150,y+Math.sin(a)*150,a,0,1900,1.05);if(m<1)ball(A,x,y,430,60,SKY,0);put(A,'mo',0,x,y,470,{a:m});put(A,'netg',0,x,y,470,{a:.45,blend:'lighter'});}
    if(t>=B0&&t<B0+720){const x=A.X(262),y=A.Y(205),q=k(B0,B0+420,'out');A.dot(x,y,(1.4+3*q)*H,'#ff2a50',.42*k(B0,B0+110)*(1-q),'lighter');A.dot(x,y,(.6+q)*H,'#ff9a6a',.35*k(B0,B0+90)*(1-q),'lighter');A.full('bung',(t-B0)/52,1-k(B0+450,B0+680));}
    // links and locks rain down, bounce once and stay
    if(t>B0&&t<6780)for(let i=0;i<46;i++){
     const s=(t-B0-230-A.r(i,11)*160)/1000;if(s<=0)continue;
     const gx=205+180*A.r(i,12),gy=[328,500,692][i%3]+(A.r(i,13)-.5)*[14,18,56][i%3],T=.34+.36*A.r(i,14),x0=262+(A.r(i,17)-.5)*230,z0=gy-215-(A.r(i,18)-.5)*190,kind=i%7===0?8:i%11===0?16:0,late=s-T,g=1500;let x=gx,z=0,turn=s*16;
     if(late<0){x=x0+(gx-x0)*s/T;z=z0+(-z0+.5*g*T*T)/T*s-.5*g*s*s;}
     else{x+=(A.r(i,16)-.5)*26*Math.min(1,late/.4);const u=Math.min(1,late/.26),w=Math.min(1,Math.max(0,late-.26)/.14);z=80*u*(1-u)+24*w*(1-w);turn=T*16+Math.min(late,.4)*8;}
     put(A,'vun',kind+Math.floor(turn+i)%8,x,gy-Math.max(0,z),(24+20*A.r(i,15))*(kind?1.35:1),{a:Math.min(1,s*9)*(1-k(6200,6750))});
    }
    A.part({at:T1,ms:120,n:80,ref:'home',dy:-.5,box:[.7,.7],kind:'streak',col:['#c8d4f0','#ff5a7a','#8a9ac8'],v:[3,10],drag:3,size:[.02,.05],life:[260,620],len:9},1);
    for(const r of [0,1,2])A.part({at:H1+(r-1)*75,ms:70,n:46,ref:'foes',dy:[-1.9,-.35,1.2][r],box:[1.6,.7],kind:'streak',col:['#ffb0a8','#ff4a70','#c8d4f0'],ang:55,spread:110,v:[4,12],drag:3,size:[.02,.055],life:[240,520],len:11},10+r);
    A.part({at:B0,ms:90,n:150,ref:'foes',dy:-2.4,box:[.6,.6],kind:'streak',col:['#ffb0a8','#ff3a66','#c8d4f0'],spread:360,v:[5,15],drag:2.6,size:[.02,.06],life:[320,760],len:12},3);
    A.part({at:H2+150,ms:1400,n:90,ref:'foes',dy:.2,box:[2.6,4.6],kind:'dot',col:['#ff4a70','#ff8a7a','#a02a50'],ang:-90,spread:50,v:[.3,1.2],size:[.010,.030],life:[700,1500],sway:.4},4);
   }
  };
 })();
 return {'toan-ban':toanBan,'trung-co':trungCo,'van-tuong':vanTuong,'tieu-linh':tieuLinh,'toa-lien':toaLien};
})();
