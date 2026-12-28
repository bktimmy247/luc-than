// BÀI 2 VÒNG 2 — Bích Diệp Thuyền Phu: mỗi hàng địch một con sóng, thuyền lao qua, HIT thì sóng vỡ, lá dư âm.
 // Không dùng `quay`: các clip mới (song/thuyen/vo/la) là chuỗi khung đứng riêng, nền trong suốt sẵn.
 // Chỗ vẽ làm việc trong toạ độ sân (A.X/A.Y đã đổi): A.L[i].x/y cũng ở toạ độ sân, H = một thân.
 // 4 clip chung ô 531 x 575, gốc (243.75, 372.5); "cỡ" bên dưới tính theo chiều cao phần hình thật (đo trên vat.npz).
 const MAU=(()=>{
  const T0=900,HIT=1610,E=3300,CSS=1/.92414;
  const CELL=575;                                              // chiều cao ô của cả 4 clip
  const CAO_HINH={song:383,thuyen:266,vo:224,la:110};          // chiều cao phần hình thật bên trong ô
  const cao=(than,key)=>than*CELL/CAO_HINH[key];               // số thân (phần hình thật) -> tham số A.spr
  const SONG=1.0,THUYEN=.44,VO=.50;                            // sóng / thuyền / vỡ, tính bằng thân
  const ART=768;                                               // (không dùng) chỗ giữ số cũ
  const TOI=[[0,'#02060c'],[.5,'#0c2a3c'],[.8,'#2a7f9a'],[1,'#a8dcd8']]; // lớp ám địch, tối -> sáng, không trắng
  const lerp=(a,b,k)=>a+(b-a)*k;
  const phong=A=>A.wide?1.5:1;                                 // màn ngang: mọi cỡ *1.5
  /** Điểm gốc của tướng trên sân (màn ngang tướng đứng xa hơn chỗ trong tranh). */
  const goc=(A)=>A.wide?A.P('home',0,0).x:A.X(128);
  const nen=A=>A.Y(470);                                       // mặt nước / phần sân dưới chân hàng địch
  /** Gom địch thành hàng theo y: {y, x0, x1, n} (toạ độ sân). */
  const hang=A=>{const m=new Map();A.L.forEach(s=>{const k=Math.round(s.y/40);let r=m.get(k);if(!r)m.set(k,r={y:0,x0:1e9,x1:-1e9,n:0});r.y+=s.y;r.x0=Math.min(r.x0,s.x);r.x1=Math.max(r.x1,s.x);r.n++;});
   return [...m.values()].map(r=>({y:r.y/r.n,x0:r.x0,x1:r.x1,n:r.n})).sort((a,b)=>a.y-b.y);};
  /** Sóng: mỗi hàng một lượt trái -> phải, lệch nhau 50ms, một lượt 680ms, khung chạy 0 -> 11. */
  const song=A=>{const t=A.age,H=A.H,S=phong(A),g0=goc(A),R=hang(A),hh=cao(SONG*S,'song');
   R.forEach((r,i)=>{const st0=T0+25*i,dur=640,p=(t-st0)/dur;if(p<=0||p>=1.02)return;
    const q=Math.min(1,p),e=q*q*(3-2*q),x=lerp(g0+.30*H,r.x1+.24*H,.35*e+.65*q),a=Math.min(1,p/.07)*Math.min(1,(1.02-p)/.15);
    if(a<=.01)return;
    A.spr('song',q*11,x,r.y-(570-372.5)/575*hh*H,hh,{a,sx:1.25,slot:i%2});});};
  /** Thuyền: lớp riêng, nhún nhẹ 85ms/khung, đi 1050 -> 1700 tới hàng địch cuối, lao tiếp tới ~1900 rồi chậm dần. */
  const thuyen=A=>{const t=A.age,H=A.H,S=phong(A),g0=goc(A),R=hang(A);
   if(t<980||t>2460||!R.length)return;
   const cuoi=R[R.length-1].x1+.02*H,x=lerp(g0,cuoi,A.k(980,1620,'io'))+.16*H*A.k(1620,1860,'out'),y=nen(A)+5*Math.sin(t/170)+2*Math.sin(t/61);
   const a=A.k(980,1080)*(1-A.k(1800,2200));if(a<=.01)return;
   A.spr('thuyen',(t/85)%8,x,y,cao(THUYEN*S,'thuyen'),{a,sx:1,sy:1,rot:0,slot:4});};
  /** Địch: bị cuốn lên lệch nhịp, văng lúc vỡ, rơi, lún; lớp ám TOI tối đa .5 rồi nhả trong 400ms. */
  const dang=(A,s)=>{const k=A.k,i=s.n,t=A.age,H=A.H,len=k(HIT-160+i*30,HIT-40+i*16,'io')*(t<HIT?1:0),vang=k(HIT+i*16,HIT+150+i*16,'out')*(1-k(HIT+260+i*24,HIT+620+i*24,'in2')),dat=HIT+620+i*24,lun=k(dat-10,dat+30)*(1-k(dat+30,dat+200));
   return {x:s.x+(.10*Math.sin(t/90+i*1.9)*len+.30*vang)*H,y:s.y-(.28*len+.75*vang)*H,rot:15*Math.sin(t/110+i)*len+(i%2?-34:34)*vang,sx:1+.10*lun,sy:1-.13*lun,am:.40*k(HIT,HIT+60)*(1-k(HIT+60,HIT+460))};};
  /** Vỡ: mỗi địch một chùm `vo` 9 khung 13ms (~117ms) tại chỗ nó, lệch nhịp theo hàng/cột, xanh ngọc. */
  const vo=A=>{const t=A.age,H=A.H,S=phong(A),age=t-HIT;if(age<0||age>420)return;
   A.L.forEach(s=>{const d=age-14*(s.row||0)-8*(s.col||0);
    if(d>=0&&d<=130){const g=cao(VO*S*(.86+.12*((s.n%3)/2)),'vo');A.spr('vo',d/13,s.x,s.y+.05*H,g,{slot:5+(s.n%3)});}
    if(d>=70&&d<=200){const g=cao(VO*S*.62,'vo');A.spr('vo',(d-70)/13,s.x+(s.n%2?.28:-.28)*H,s.y+.12*H,g,{a:.7,slot:8});}
    const fa=1-age/170;if(fa>0)A.dot(s.x,s.y-.30*H,.55*H,'#2fd6c8',.5*fa,'lighter');});};
  /** Lá dư âm: 8-12 chiếc, bay khỏi hàng địch sau HIT+100, đáp xuống, còn tới >=2600. */
  const la=A=>{const t=A.age,H=A.H,S=phong(A);if(t<HIT+100||t>2800)return;
   const R=hang(A);if(!R.length)return;const cx=R.reduce((a,r)=>a+r.x1,0)/R.length,cy=nen(A),n=A.low?8:11;
   for(let j=0;j<n;j++){const ts=HIT+100+210*A.r(j,1);if(t<ts)continue;
    const T=480+320*A.r(j,2),p=Math.min(1,(t-ts)/T),e=1-(1-p)*(1-p)*(1-p);
    const x0=cx+(A.r(j,5)-.5)*1.2*H,y0=cy-1.2*H,tx=cx+(A.r(j,3)-.5)*4.4*H,ty=cy+(A.r(j,4)-.40)*2.6*H,mx=(x0+tx)/2+(A.r(j,6)-.5)*1.0*H,my=Math.min(y0,ty)-1.0*H;
    const x=(1-e)*(1-e)*x0+2*(1-e)*e*mx+e*e*tx,y=(1-e)*(1-e)*y0+2*(1-e)*e*my+e*e*ty;
    const a=Math.min(1,(t-ts)/140)*(1-A.k(2360,2740));if(a<=.01)continue;
    A.spr('la',((t-ts)/70+j)%4,x,y,cao((.20+.20*A.r(j,7))*S,'la'),{a,rot:360*A.r(j,8)*(.3+.5*e)+13*Math.sin(t/260+j),sx:A.r(j,9)<.5?-1:1,slot:j%3});}};
  return {
   floor(A){                                                    // dưới chân mọi người: sàn tối + vũng nước loang
    const t=A.age,k=A.k,H=A.H;A.sheet('song');A.sheet('thuyen');A.sheet('vo');A.sheet('la'); // xin hình sắp dùng ở mọi khung
    A.dot(A.X(235),A.Y(470),2.6*H,'#143c48',.20*k(200,900)*(1-k(E-900,E-200)),'source-over');
    const a=.3*k(HIT,HIT+180)*(1-k(HIT+200,3000));
    if(a>.004){const ctx=A.ctx;ctx.save();ctx.translate(A.X(300),A.Y(472));ctx.scale(1,.42);A.dot(0,0,(1.1+.9*k(HIT,2300,'out2'))*H,'#1c6b78',a,'source-over');ctx.restore();}
   },
   mid(A){                                                      // sau lưng địch: địch
    if(A.age>820&&A.age<E)A.L.forEach(s=>{const p=dang(A,s),q={rot:p.rot,sx:p.sx,sy:p.sy};A.unit(s.n,p.x,p.y,q);if(p.am>.02)A.unit(s.n,p.x,p.y,{...q,map:TOI,key:'toi',a:p.am});});
   },
   over(A){                                                     // trước mặt địch: sóng, thuyền, sóng vỡ, lá
    song(A);thuyen(A);vo(A);la(A);
   }
  };
 })();
