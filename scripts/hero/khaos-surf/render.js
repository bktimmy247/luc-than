// Khaos "Cưỡi Mây Quật Bút": the ink renderer behind assets/vfx/khaos/vfx-surf-*. Runs in a browser page (bake.mjs), never in
// the game: every frame is a metaball height field lit per pixel, too heavy to compute live on a phone, so it is baked once.
// Unit: one body height = H world units; origin = the hero's feet (wave) or the victim's feet (crown), facing right.
(()=>{
const H=225;
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,sm=t=>{t=clamp(t);return t*t*(3-2*t)};
const seg=(t,a,b)=>clamp((t-a)/(b-a)),outC=t=>1-Math.pow(1-clamp(t),3),outQ=t=>1-Math.pow(1-clamp(t),5),inC=t=>Math.pow(clamp(t),3),back=(t,k=1.9)=>{t=clamp(t)-1;return 1+(k+1)*t*t*t+k*t*t};
const H1=(i,s=0)=>{const v=Math.sin(i*127.1+s*311.7+17.3)*43758.5453;return v-Math.floor(v)};
// ---- shared look: glossy black ink, one light from the upper left, violet bounce from below ----
const LUT=new Float32Array(64*64*3);
for(let j=0;j<64;j++)for(let i=0;i<64;i++){
 let x=(i-31.5)/31.5,y=(j-31.5)/31.5,q=x*x+y*y,z=q<1?Math.sqrt(1-q):0;if(q>1){x/=Math.sqrt(q);y/=Math.sqrt(q)}
 const hl=(a,b,c,p)=>{const m=Math.hypot(a,b,c);return Math.pow(Math.max(0,(x*a+y*b+z*c)/m),p)};
 const s1=sm((hl(-.42,-.62,.72,1)-.955)/.03),s2=hl(.55,-.5,.6,26)*.35,sky=Math.pow(Math.max(0,-y),1.6)*(1-z*.55),rim=Math.pow(Math.max(0,y*.8+x*.35),2)*Math.pow(1-z,1.1);
 const o=(j*64+i)*3;LUT[o]=9+sky*62+rim*112+s1*236+s2*200;LUT[o+1]=8+sky*68+rim*62+s1*240+s2*205;LUT[o+2]=14+sky*92+rim*190+s1*250+s2*230;
}
const NZ=new Float32Array(128*128);{const g=new Float32Array(33*33);for(let o=0;o<3;o++){const c=[8,16,32][o],a=[.55,.3,.15][o];for(let i=0;i<c*c;i++)g[i]=H1(i,o+5);for(let y=0;y<128;y++)for(let x=0;x<128;x++){const u=x*c/128,v=y*c/128,i=u|0,j=v|0,fx=sm(u-i),fy=sm(v-j),G=(a,b)=>g[(b%c)*c+a%c];NZ[y*128+x]+=a*lerp(lerp(G(i,j),G(i+1,j),fx),lerp(G(i,j+1),G(i+1,j+1),fx),fy)}}}
const noise=(x,y)=>{const u=x-Math.floor(x/128)*128,v=y-Math.floor(y/128)*128,i=u|0,j=v|0,fx=u-i,fy=v-j,a=i&127,b=(i+1)&127,c=(j&127)*128,d=((j+1)&127)*128;return (NZ[c+a]*(1-fx)+NZ[c+b]*fx)*(1-fy)+(NZ[d+a]*(1-fx)+NZ[d+b]*fx)*fy};
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const pool={};
// ---- liquid: metaball height field -> normals -> glossy shading ----
const T0=.372;
class Liq{
 constructor(key,x0,y0,x1,y1,res){
  const W=Math.max(8,Math.ceil((x1-x0)*res)),H=Math.max(8,Math.ceil((y1-y0)*res));let p=pool[key];
  if(!p||p.W<W||p.H<H){const w=Math.max(W,p?p.W:0),h=Math.max(H,p?p.H:0),cv=mk(w,h);p=pool[key]={W:w,H:h,cv,g:cv.getContext('2d'),F:new Float32Array(w*h),R:new Float32Array(w*h)};p.id=p.g.createImageData(w,h)}
  this.p=p;this.x0=x0;this.y0=y0;this.res=res;this.W=W;this.H=H;this.any=false;for(let j=0;j<H;j++){p.F.fill(0,j*p.W,j*p.W+W);p.R.fill(0,j*p.W,j*p.W+W)}
 }
 blob(x,y,r,red=0){this.cap(x,y,r,x,y,r,red)}
 cap(ax,ay,ar,bx,by,br,red=0){
  const s=this.res,K=1.6;ax=(ax-this.x0)*s;ay=(ay-this.y0)*s;bx=(bx-this.x0)*s;by=(by-this.y0)*s;ar*=s*K;br*=s*K;const R=Math.max(ar,br);if(R<.7)return;
  const i0=Math.max(1,Math.floor(Math.min(ax,bx)-R)),i1=Math.min(this.W-2,Math.ceil(Math.max(ax,bx)+R)),j0=Math.max(1,Math.floor(Math.min(ay,by)-R)),j1=Math.min(this.H-2,Math.ceil(Math.max(ay,by)+R));
  const dx=bx-ax,dy=by-ay,L=dx*dx+dy*dy||1e-6,{F,R:Rd,W}=this.p;this.any=true;
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){let t=((i-ax)*dx+(j-ay)*dy)/L;t=t<0?0:t>1?1:t;const r=ar+(br-ar)*t,ex=i-ax-dx*t,ey=j-ay-dy*t,q=1-(ex*ex+ey*ey)/(r*r+1e-6);if(q>0){const v=q*q,o=j*W+i;F[o]+=v;if(red)Rd[o]+=v*red}}
 }
 paint(ctx,o={}){
  if(!this.any)return;const {F,R,W,id,g,cv}=this.p,D=id.data,w=this.W,h=this.H,t=(o.t||0)*.02,rough=o.rough==null?.1:o.rough,fl=o.flow,al=(o.alpha==null?1:o.alpha)*255,k=(o.bump||1)*7/Math.max(.6,this.res),ns=.55/this.res*.9;
  const Q=(q)=>{const v=F[q]-T0;return v<=0?v*.9:1-Math.exp(-v*1.35)};
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const q=j*W+i,e=q*4;const f=F[q];if(f<.12){D[e+3]=0;continue}
   const n=rough?(noise((i/this.res+this.x0)*.55+t*9,(j/this.res+this.y0)*.55-t*5)-.5)*rough*2.2:0,a=(f+n-T0+.05)/.1;if(a<=0||i<1||j<1||i>w-2||j>h-2){D[e+3]=0;continue}
   let nx=-(Q(q+1)-Q(q-1))*k*2.4,ny=-(Q(q+W)-Q(q-W))*k*2.4;if(rough){nx+=(noise((i/this.res)*1.3+t*14,j/this.res*1.3)-.5)*.5;ny+=(noise(i/this.res*1.3+40,j/this.res*1.3-t*11)-.5)*.5}
   if(fl){const X=i/this.res+this.x0,Y=j/this.res+this.y0,U=(X*fl.c+Y*fl.s),V=(-X*fl.s+Y*fl.c)+Math.sin(U*.016+t*3)*9,a0=noise(U*.07-fl.v*t,V*.55),a1=noise(U*.07-fl.v*t,V*.55+1.1),b0=noise(U*.16-fl.v*1.7*t+30,V*1.25),b1=noise(U*.16-fl.v*1.7*t+30,V*1.25+1),g=((a1-a0)*6+(b1-b0)*2.6)*fl.k*clamp((f-T0)*1.2);nx+=-fl.s*g;ny+=fl.c*g}
   const m=1/Math.sqrt(nx*nx+ny*ny+1),l=((((ny*m)*31.5+31.5)|0)*64+((nx*m*31.5+31.5)|0))*3,rd=R[q]>0?clamp((R[q]-.55)*.8):0;
   D[e]=LUT[l]*(1-rd*.3)+rd*165;D[e+1]=LUT[l+1]*(1-rd*.3)+rd*18;D[e+2]=LUT[l+2]*(1-rd*.4)+rd*22;D[e+3]=a>=1?al:al*a;
  }
  g.putImageData(id,0,0,0,0,w,h);ctx.save();ctx.imageSmoothingEnabled=true;ctx.drawImage(cv,0,0,w,h,this.x0,this.y0,w/this.res,h/this.res);ctx.restore();
 }
}
// ---- brush stroke along a path: ~40 bristles, each with its own ink load, dry gaps and lag ----
function brush(ctx,path,o){
 const N=o.n||42,M=o.m||30,p=o.head,tail=o.tail||0,W=o.w,al=o.alpha==null?1:o.alpha;if(p<=tail)return;
 const P=[];for(let i=0;i<=M;i++){const s=i/M,a=path(s),b=path(Math.min(1,s+.01)),c=path(Math.max(0,s-.01)),dx=b[0]-c[0],dy=b[1]-c[1],m=Math.hypot(dx,dy)||1;P.push([a[0],a[1],-dy/m,dx/m])}
 const wid=s=>{const e=o.shape?o.shape(s):Math.pow(Math.sin(Math.PI*clamp(.06+s*.9)),.45);return W*e};
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 // soft wet edge first, then the body, then the bristles
 for(const [k,col] of [[1.12,`rgba(58,38,96,${.34*al})`],[.92,`rgba(8,7,12,${.9*al})`]]){ctx.fillStyle=col;ctx.beginPath();const L=[],Rr=[];
  for(let i=0;i<=M;i++){const s=i/M;if(s<tail-.03||s>p)continue;const [x,y,nx,ny]=P[i],dry=k<1?(1-.72*sm((s-(o.dry||.55))/.45))*(o.dryIn?.18+.82*sm(s/o.dryIn):1):1,w=wid(s)*.5*k*dry,j=(noise(i*7.3+(o.seed||0)*31,3)-.5)*W*.13;L.push([x+nx*(w+j),y+ny*(w+j)]);Rr.push([x-nx*(w-j*.6),y-ny*(w-j*.6)])}
  if(L.length<2)continue;ctx.moveTo(...L[0]);for(const q of L)ctx.lineTo(...q);for(const q of Rr.reverse())ctx.lineTo(...q);ctx.closePath();ctx.fill()}
 for(let b=0;b<N;b++){const u=(b+.5)/N*2-1,r=H1(b,o.seed||1),load=.55+.6*H1(b,(o.seed||1)+3),end=Math.min(p-(1-p)*0+.0,p)-.05*H1(b,9)*(p<1?1:0);let on=false;ctx.strokeStyle=`rgba(${6+r*10|0},${5+r*8|0},${11+r*16|0},${(.75+.25*r)*al})`;ctx.lineWidth=W/N*(1.1+r*1.6);ctx.beginPath();
  for(let i=0;i<=M;i++){const s=i/M;if(s<tail||s>end){on=false;continue}const dry=(s>load*(o.dry||.55)*1.5&&noise(b*11+s*46,b*3.1+(o.seed||0)*9)>.40+.3*(1-s))||(o.dryIn&&s<o.dryIn*(.35+.9*H1(b,(o.seed||1)+5))&&noise(b*13+s*40,b*2.3)>.30+.5*s/o.dryIn);if(dry){on=false;continue}const [x,y,nx,ny]=P[i],w=wid(s)*.52*u*(1+.05*Math.sin(s*9+b));if(on)ctx.lineTo(x+nx*w,y+ny*w);else ctx.moveTo(x+nx*w,y+ny*w);on=true}ctx.stroke()}
 // wet light riding on the upper edge
 ctx.globalCompositeOperation='lighter';for(let b=0;b<5;b++){ctx.strokeStyle=`rgba(150,160,205,${(.26-.04*b)*al*(o.wet==null?1:o.wet)})`;ctx.lineWidth=W*.018;ctx.beginPath();let on=false;for(let i=0;i<=M;i++){const s=i/M;if(s<tail+.04||s>Math.min(p-.04,.62)||noise(s*30+b*17,b*9)>.6){on=false;continue}const [x,y,nx,ny]=P[i],w=wid(s)*.5*(-.72+b*.13);if(on)ctx.lineTo(x+nx*w,y+ny*w);else ctx.moveTo(x+nx*w,y+ny*w);on=true}ctx.stroke()}
 ctx.restore();
}

const GO=600,HIT=1010,h=H,d=1;
const box=(k,r)=>new Liq(k,...r);
// the cloud's ink gathers behind him and rears up (t: action ms)
function gather(t,r,res){const q=box('g',[...r,res]),g=sm(seg(t,170,GO-40))*(1-seg(t,GO,GO+80));
 for(let i=0;i<13;i++){const a=i/12,x=-h*(.66-.88*a),w=h*(.05+.085*g*Math.exp(-Math.pow((a-.16)/.26,2)))*(1+.12*Math.sin(t*.018+i*1.3))*Math.min(1,g*4);q.cap(x,-w*.35,w,x+h*.07,-w*.3,w)}
 for(let L=0;L<4;L++){ // four crests lean back, tallest behind, and curl over toward him: a drawn-back breath
  const hh=h*[.60,.47,.33,.20][L]*g*(1+.05*Math.sin(t*.02+L*1.7)),x0=-h*(.60-.15*L),n=9;let ox,oy,or;
  for(let i=0;i<=n;i++){const a=i/n,th=2.55*Math.pow(a,1.5),x=x0-hh*(.34*Math.sin(Math.PI*Math.min(1,a*1.25))-.42*Math.pow(a,3.2)),y=-h*.03-hh*Math.sin(Math.min(1.95,th*.9+a*.5)),rr=h*(.125-.112*Math.pow(a,.8))*(1-.13*L)*Math.min(1,g*2);if(i&&rr>.6)q.cap(ox,oy,or,x,y,rr);ox=x;oy=y;or=rr}}
 return {q,o:{t,rough:.16,flow:{c:Math.cos(-.62),s:Math.sin(-.62),v:5,k:2.1}}}}
// the breaking wave under him; up = how high he rides (body heights)
function wave(t,up,r,res){const q=box('w',[...r,res]),ride=seg(t,GO-40,GO+60)*(1-seg(t,HIT-10,HIT+30));
 const n=24,top=h*(.10+up*.96),tw=.07*Math.sin(t*.02);for(let i=0;i<n;i++){const a=i/(n-1),x=-h*(1.38*(1-a)-.10*a),HH=lerp(h*.05,top,Math.pow(a,2.5))*ride,w=h*(.040+.085*a)*ride*(1+.16*Math.sin(t*.03+i*1.7)),lean=h*(.05+.26*a*a)*ride;for(let k=0;k<4;k++){const u=k/4,v=(k+1)/4,f=z=>lean*z*z;q.cap(x+f(u),-HH*u,w*(1.0-.42*u),x+f(v),-HH*v+Math.sin(t*.026+i)*h*.012*v,w*(1.0-.42*v))}}
 for(let L=0;L<4;L++){const R=h*(.15+.055*L)*(.6+.4*up),px=h*(.10+.085*L),py=-top*ride+h*(.10-.055*L)+tw*h*.3;let ox,oy,or;for(let i=0;i<=7;i++){const a=i/7,th=-2.0+(2.5+.35*L)*a,x=px+(R+Math.cos(th)*R),y=py+Math.sin(th)*R,rr=h*(.078-.066*a)*ride;if(i)q.cap(ox,oy,or,x,y,rr);ox=x;oy=y;or=rr}}
 return {q,o:{t,rough:.16,flow:{c:Math.cos(-.62),s:Math.sin(-.62),v:5,k:2.1}}}}
// splash crown round the victim's feet; front = the half nearer the camera. T: ms since it opened
function crown(T,front,r,res){const u=T/560,x0=0,y0=-h*.02,q=box('c',[...r,res]),N=17,ring=h*(.34+.62*outC(u*1.15)),rise=Math.sin(Math.PI*clamp(u*1.15+.06)),thin=1-sm((u-.22)/.62);
  const A=i=>(i+.7*(H1(i%N,14)-.5))/N*6.283,Hk=i=>{i=(i+N)%N;const c=Math.cos(A(i));return (Math.sin(A(i))>.1?.56:1)*(i%2?.55:.95)*(.62+.6*H1(i,3))+.32*Math.max(0,c)},E=(a,k,up)=>[x0+Math.cos(a)*(ring+h*.40*k*outC(u*1.5)*up),y0+Math.sin(a)*ring*.36-h*.86*k*rise*up];
  for(let i=0;i<N;i++){const a=A(i),b=i===N-1?A(0)+6.283:A(i+1),k=Hk(i),k2=Hk(i+1);if((Math.sin((a+b)/2)>0)===!!front){ // torn sheet between two jets, sagging in the middle
    for(let l=0;l<5;l++){const v=l/5*.60,am=(a+b)/2,P=E(a,k,v),M=E(am,Math.min(k,k2)*.80,v*.86),Q=E(b,k2,v),r=h*(.064-.030*l/5)*thin*(l<2?1:1-sm((u-.12)/.35));if(r<3.4)continue;q.cap(P[0],P[1],r,M[0],M[1],r*.9);q.cap(M[0],M[1],r*.9,Q[0],Q[1],r)}}
   if((Math.sin(a)>0)!==!!front)continue;const R0=h*(.075+.03*H1(i,5))*thin;let p=E(a,k,0),pr=R0;for(let l=1;l<=5;l++){const v=l/5,P=E(a,k,v);P[0]+=Math.sin(v*4+i)*h*.018;const r=R0*(1-.72*Math.pow(v,.8));if(r>.7)q.cap(p[0],p[1],pr,P[0],P[1],r);p=P;pr=r}
   for(let n=0;n<3;n++){const s0=.08+.10*n+.10*H1(i,6+n),b2=seg(u,s0,1);if(b2<=0||b2>=1)continue;const c=Math.cos(a),x=p[0]+c*h*(.35+.55*H1(i,20+n))*b2,y=p[1]-h*(.62-.16*n)*(.5+.6*H1(i,30+n))*b2*1.6+h*1.9*b2*b2,r=h*(.034-.007*n+.02*H1(i,8+n))*(1-b2*.7);if(y<y0+Math.sin(a)*ring*.4+h*.12)q.cap(x,y,r,x-c*h*.05,y+h*.07*(1-2*b2),r*.45)}}
  return {q,o:{t:T+HIT-74,rough:.14,alpha:1-sm((u-.5)/.24),flow:{c:0,s:1,v:-7,k:.55}}}}

// the brush head swollen with ink; k = wobble phase
function blob(k,r,res){const q=box('b',[...r,res]);for(let i=0;i<7;i++){const a=i/7*6.283+k*1.05,w=h*.052;q.blob(-h*.02+Math.cos(a)*w*.9,Math.sin(a)*w*.9+Math.sin(k*2+i)*2,w*(.8+.3*H1(i,2)))}return {q,o:{t:k*170,rough:.1}}}
function drop(r,res){const q=box('d',[...r,res]);q.cap(0,0,h*.05,-h*.17,0,h*.012);return {q,o:{rough:.03}}}
const arc=g=>brush(g,s=>{const a=lerp(-2.05,.26,s);return [Math.cos(a)*h*.92*(1+.05*Math.sin(s*3)),Math.sin(a)*h*.92*.98]},{head:1,w:h*.42,n:54,m:60,seed:21,dry:.8,dryIn:.62,wet:1.3,shape:s=>.22+.78*Math.pow(s,.75)});
const track=g=>{g.scale(1,.42);brush(g,s=>[s*h*2.35,Math.sin(s*7)*h*.05],{head:1,w:h*.34,n:34,m:60,seed:12,dry:.35,wet:.5,dryIn:.55,shape:s=>(.25+.75*sm(s/.4))*(.7+.3*Math.sin(Math.PI*s))})};
function stain(g){const r=h*.98,seed=5;g.scale(1,.34);for(const [k,al] of [[1.14,.25],[1,.72]]){g.fillStyle=`rgba(10,8,15,${al})`;g.beginPath();const n=72;for(let i=0;i<=n;i++){const f=Math.floor(i/4),spike=H1(f%18,seed)>.45&&i%4===2?.35+.7*H1(f%18,seed+1):0,th=i/n*Math.PI*2,R=r*k*(.72+.2*noise(Math.cos(th)*20+seed*9+60,Math.sin(th)*20+60)+spike*.55);g.lineTo(Math.cos(th)*R,Math.sin(th)*R)}g.fill()}
 for(let i=0;i<12;i++){const th=H1(i,seed+4)*6.28,D=r*(1+.75*H1(i,seed+5)),q=r*(.03+.07*H1(i,seed+6));g.fillStyle='rgba(10,8,15,.7)';g.beginPath();g.ellipse(Math.cos(th)*D,Math.sin(th)*D,q*1.7,q,th,0,7);g.fill()}}
// ---- sheets: paint every frame big, crop them to one shared box, lay them out in a grid ----
const LIFT=t=>.92*Math.pow(Math.sin(Math.PI*.5*seg(t,GO,870)),1.5)*(1-Math.pow(seg(t,870,HIT),3))+.0;
const range=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const SHEETS={
 'vfx-surf-gather':{px:170,ms:36,box:[-300,-190,120,40],cells:range(12,i=>(r,s)=>gather(186+i*36,r,s))},
 'vfx-surf-wave':{px:150,ms:32,box:[-400,-330,260,50],cells:range(13,i=>(r,s)=>wave(612+i*32,LIFT(612+i*32),r,s))},
 'vfx-surf-crown-back':{px:118,ms:34,box:[-420,-380,470,180],cells:range(10,i=>(r,s)=>crown(74+i*34,0,r,s))},
 'vfx-surf-crown-front':{px:118,ms:34,box:[-420,-380,470,180],cells:range(10,i=>(r,s)=>crown(74+i*34,1,r,s))},
 'vfx-surf-blob':{px:200,ms:90,box:[-60,-60,60,60],cells:range(6,i=>(r,s)=>blob(i,r,s))},
 'vfx-surf-drop':{px:200,ms:90,box:[-60,-25,25,25],cells:[(r,s)=>drop(r,s)]},
 'vfx-surf-arc':{px:210,ms:90,box:[-190,-300,300,170],cells:[arc]},
 'vfx-surf-track':{px:120,ms:90,box:[-20,-60,560,60],cells:[track]},
 'vfx-surf-stain':{px:120,ms:90,box:[-480,-170,480,170],cells:[stain]}
};
globalThis.bakeSheet=async name=>{const S=SHEETS[name],s=S.px/H,[x0,y0,x1,y1]=S.box,W=Math.ceil((x1-x0)*s),HH=Math.ceil((y1-y0)*s),big=[];let b=[1e9,1e9,-1,-1];
 for(const cell of S.cells){const c=mk(W,HH),g=c.getContext('2d',{willReadFrequently:true});g.setTransform(s,0,0,s,-x0*s,-y0*s);g.imageSmoothingQuality='high';
  // liquids are lit at twice the size and scaled down, so their edges stay smooth
  const f=cell.length>=2?cell(S.box,s*2):null;if(f)f.q.paint(g,f.o);else cell(g);
  const A=g.getImageData(0,0,W,HH).data;for(let j=0;j<HH;j++)for(let i=0;i<W;i++)if(A[(j*W+i)*4+3]>6){if(i<b[0])b[0]=i;if(i>b[2])b[2]=i;if(j<b[1])b[1]=j;if(j>b[3])b[3]=j}big.push(c)}
 b=[Math.max(0,b[0]-2),Math.max(0,b[1]-2),Math.min(W-1,b[2]+2),Math.min(HH-1,b[3]+2)];
 const cw=b[2]-b[0]+1,ch=b[3]-b[1]+1,n=big.length,cols=Math.min(n,Math.max(1,Math.floor(2040/cw))),rows=Math.ceil(n/cols),o=mk(cols*cw,rows*ch),g=o.getContext('2d');
 big.forEach((c,i)=>g.drawImage(c,b[0],b[1],cw,ch,i%cols*cw,Math.floor(i/cols)*ch,cw,ch));
 const blobW=await new Promise(r=>o.toBlob(r,'image/webp',.9)),u8=new Uint8Array(await blobW.arrayBuffer());let str='';for(let i=0;i<u8.length;i+=32768)str+=String.fromCharCode(...u8.subarray(i,i+32768));
 return {name,b64:btoa(str),frames:n,cols,rows,cellW:cw,cellH:ch,atlasWidth:cols*cw,atlasHeight:rows*ch,frameMs:S.ms,pivot:Math.round(-x0*s)-b[0],foot:Math.round(-y0*s)-b[1],px:S.px}};
globalThis.SHEET_NAMES=Object.keys(SHEETS);
})();
