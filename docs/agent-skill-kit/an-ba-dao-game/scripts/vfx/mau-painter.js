 // KHUNG MẪU, chưa phải một ulti đẹp. Đổi MAU thành tên tướng, đổi mốc, đổi đường đi, rồi vẽ hình của chính tướng.
 // Vị trí tính theo điểm CSS của tranh điện thoại dọc 390 x 804: A.X(x), A.Y(y) đổi sang chỗ vẽ. H = một chiều cao thân.
 const MAU=(()=>{
  const T0=420,HIT=1610,E=3300,N=12,CSS=1/.92414; // HIT phải bằng mốc hits trong hero.json
  const CAO=1105,CAO_TAN=1262, cao=px=>px/1.25*.92414/91; // chiều cao khung (điểm ảnh, KK=1.25) -> số thân. CAO, CAO_TAN: chiều cao ô của chinhsau và chinhtan. z = 1 là đúng cỡ lúc vẽ
  const TOI=[[0,'#02060c'],[.5,'#0c2a3c'],[.8,'#2a7f9a'],[1,'#a8dcd8']]; // màu ám lên địch, tối -> sáng, không trắng
  const lerp=(a,b,k)=>a+(b-a)*k;
  // màn ngang: tướng đứng xa hơn chỗ trong tranh, mọi thứ sinh ra từ tướng phải dời theo
  const off=A=>A.wide?(A.P('home',0,0).x-A.X(128))/CSS:0;
  /** Vật chính quay khép kín: khung này tan sang khung kế, khung chẵn lẻ giữ hai chỗ riêng. Bỏ đoạn này là hình giật từng nấc. */
  const quay=(A,key,x,y,z,a,o={})=>{
   if(a<=.01||z<=.01)return;const put=(fr,al,slot)=>A.spr(key,fr,A.X(x),A.Y(y),cao(CAO)*z,{a:al,sx:o.sx,sy:o.sy,rot:o.rot,slot});
   const v=((A.age/(o.ms||50))%N+N)%N,n=Math.floor(v),q=v-n,m=(n+1)%N,sl=20+2*(o.slot||0);
   put(n,a*Math.min(1,1.7*(1-q)),sl+n%2);put(m,a*Math.min(1,1.7*q),sl+m%2);
  };
  /** Vật chính: sinh ra từ tướng, lớn dần, thắt lại ngay trước cú chạm rồi bung. */
  const chinh=A=>{const k=A.k,D=off(A),di=k(T0+350,HIT-160,'in2'),that=k(HIT-150,HIT-20,'in2');return {x:lerp(128+D,290,di),y:lerp(500,690,di),z:lerp(.21,.84,k(T0,HIT-200,'io')),sx:1-.35*that,sy:1+.05*that,a:k(T0,T0+160)*(A.age<HIT?1:0)};};
  /** Địch: bị cuốn lên lệch nhịp từng người, văng ra lúc bung, rơi rồi lún nhẹ. */
  const dang=(A,s)=>{const k=A.k,i=s.n,t=A.age,H=A.H,len=k(HIT-420+i*36,HIT-60+i*20,'io')*(t<HIT?1:0),vang=k(HIT+i*16,HIT+150+i*16,'out')*(1-k(HIT+260+i*24,HIT+620+i*24,'in2')),dat=HIT+620+i*24,lun=k(dat-10,dat+30)*(1-k(dat+30,dat+200));
   return {x:s.x+(.10*Math.sin(t/90+i*1.9)*len+.30*vang)*H,y:s.y-(.55*len+.75*vang)*H,rot:14*Math.sin(t/110+i)*len+(i%2?-34:34)*vang,sx:1+.10*lun,sy:1-.13*lun,am:Math.max(.6*len,k(HIT,HIT+60)*(1-k(E-900+i*40,E-300)))};};
  return {
   floor(A){                                                     // dưới chân mọi người
    const t=A.age,k=A.k;if(t<E)A.sheet('manh');                    // xin hình sắp dùng ở MỌI khung, iPhone bỏ hình lâu không vẽ
    A.dot(A.X(235),A.Y(470),4.9*A.H,'#05202e',.8*k(200,900)*(1-k(E-900,E-200)),'source-over'); // sân tối một màu
   },
   mid(A){                                                       // sau lưng địch, rồi địch
    const c=chinh(A);quay(A,'chinhsau',c.x,c.y,c.z,c.a,{sx:c.sx,sy:c.sy});
    if(A.age>960&&A.age<E-20)A.L.forEach(s=>{const p=dang(A,s),q={rot:p.rot,sx:p.sx,sy:p.sy};A.unit(s.n,p.x,p.y,q);if(p.am>.02)A.unit(s.n,p.x,p.y,{...q,map:TOI,key:'toi',a:p.am});});
   },
   over(A){                                                      // trước mặt địch
    const t=A.age,k=A.k,H=A.H,c=chinh(A),put=A.sheet('manh');quay(A,'chinhtruoc',c.x,c.y,c.z,c.a*.94,{sx:c.sx,sy:c.sy});
    if(t>=HIT&&t<HIT+500){A.spr('chinhtan',(t-HIT)/56,A.X(290),A.Y(690),cao(CAO_TAN)*.84,{slot:3});A.dot(A.X(290),A.Y(470),(2+2*(t-HIT)/500)*H,'#1f86a8',.6*(1-(t-HIT)/500)**1.6,'lighter');}
    // dư âm: mảnh văng ra, chìm xuống, nằm lại rồi tắt lần lượt
    if(put&&t>HIT&&t<E)for(let j=0;j<(A.low?20:32);j++){const song=1000+620*A.r(j,1),v=(t-HIT)/song;if(v>=1)continue;const g=6.283*(j/32)+.5*A.r(j,2),o=1-(1-Math.min(1,v*2.4))**2.4,r=(80+210*A.r(j,3))*o,x=290+r*Math.cos(g),y=lerp(470-200*A.r(j,4),400+300*A.r(j,5),Math.min(1,v*1.3));
     const ctx=A.ctx;ctx.save();ctx.globalAlpha*=Math.min(1,v*12)*Math.min(1,(1-v)*3.4);put(j%3,A.X(x),A.Y(y),(30+30*A.r(j,6))*.375*CSS/H,g*(1-Math.min(1,v*2))+.7*Math.sin(v*11*(1-v)+j*2));ctx.restore();}
   }
  };
 })();
