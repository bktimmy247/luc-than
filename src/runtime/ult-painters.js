// ---- Painted scenes of two ultimates (owner 24/12/2026: "duyệt các bản ulti") -------------------------------------------
// Trùng Cổ Đồng Tử (a river of jewel beetles, silk cocoons that burst open) and Vạn Tượng Sơn Nhân (mountains lift the foes
// out of a sea of clouds and break apart). Named by hero.json acting.painter, drawn with painterApi() of ult-acting.js. They
// only draw: hits, damage and effects stay in the combat domain. Owner's rules for both: no white flash, no cracked ground,
// and the scene never just fades out: it ends on a second blast that carries the second hit, with something of it left on the
// field. (Toán Bàn, Tiểu Linh and Tỏa Liên had one too until the owner took them back the same day: "Trả lại ulti cũ".)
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
 return {'trung-co':trungCo,'van-tuong':vanTuong};
})();
