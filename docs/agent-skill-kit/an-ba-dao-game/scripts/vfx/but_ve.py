"""but_ve.py: bộ cọ vẽ hiệu ứng bằng numpy + numba. Nét nhọn hai đầu, mảng màu tách bậc, khe tối trong nét, mép rách.

Toạ độ là điểm CSS của điện thoại dọc 390 x 804 (chân tướng khoảng 128,486; giữa đội địch khoảng 303,486).
Biến môi trường, đặt TRƯỚC khi import: KK = số điểm ảnh cho một điểm CSS (vẽ thật dùng 1.25),
TRANG = "rộng,cao,lề" của trang vẽ, mặc định 470,884,40. Mọi thời gian tính bằng ms.

  F = Khung()                                   một lớp trống
  net(F, [(x,y),...], bề_rộng, seed, ...)       một nét theo đường cong, dùng nhiều nhất
      cols  dải 6 màu tối -> sáng      pw    (gốc, ngọn): số nhỏ thì đầu tù, số lớn thì nhọn
      u0,u1 đoạn đã vẽ của đường       er    0..1 rách dần đến hết
      fray  mép xơ   slit  khe tối     dim   dương là tối đi   both=1  rách cả hai mép
  dai  nét dày có sợi phụ     tua  lưỡi bật khỏi mép     ngon  ngọn lửa     cot  cột lửa
  vung mảng xoáy trên nền     khoi khói                  hat   hạt bay      giot giọt nhọn
  quang(F.o) quầng sáng cộng  F.ra() -> ảnh RGBA 0..255

Xem thử các cọ:  python but_ve.py thu-co.png
"""
import numpy as np, math, os, cv2, numba as nb
from numba import njit, prange
WB,HB,B=[int(v) for v in os.environ.get('TRANG','470,884,40').split(',')]; K=float(os.environ.get('KK','1.5')); W_,H_=int(WB*K),int(HB*K)
def hx(s): s=s.lstrip('#'); return np.array([int(s[i:i+2],16) for i in(0,2,4)],np.float32)
LUA=np.array([hx(c) for c in ['#24040a','#6e0c10','#c81e08','#fb5608','#ff9a1c','#ffd873']])
MUC=np.array([hx(c) for c in ['#040102','#0c0306','#1c0608','#3a0a0a','#e0500c','#ffb040']])
KHOI=np.array([hx(c) for c in ['#060307','#170a16','#2c1226','#4d1a28','#8a2c1a','#e0641a']])
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def ez(a,b,t,p=2.6): k=min(1,max(0,(t-a)/(b-a))); return 1-(1-k)**p
def ei(a,b,t,p=2.0): return min(1,max(0,(t-a)/(b-a)))**p
_T=np.random.RandomState(5).rand(512,512).astype(np.float32); _J=np.random.RandomState(6).rand(256,256,2).astype(np.float32)
@njit(fastmath=True,inline='always')
def ns(u,v,s,T):
    u+=s*17.31; v+=s*9.77; a=math.floor(u); b=math.floor(v); x=u-a; y=v-b; x=x*x*x*(x*(x*6-15)+10); y=y*y*y*(y*(y*6-15)+10); a=int(a)&511; b=int(b)&511; a1=(a+1)&511; b1=(b+1)&511
    return (T[b,a]*(1-x)+T[b,a1]*x)*(1-y)+(T[b1,a]*(1-x)+T[b1,a1]*x)*y
@njit(fastmath=True,inline='always')
def fb(u,v,s,o,g,T):
    r=0.;a=1.;m=0.
    for i in range(o): r+=a*ns(u,v,s*13+i,T); m+=a; a*=g; u*=2; v*=2
    return r/m
@njit(fastmath=True,inline='always')
def vo(u,v,s,J):
    a=math.floor(u); b=math.floor(v); d=9.
    for j in range(-1,2):
        for i in range(-1,2):
            p=J[(int(b)+j+s*29)&255,(int(a)+i+s*53)&255]; x=a+i+.5+(p[0]-.5)*.85-u; y=b+j+.5+(p[1]-.5)*.85-v; q=x*x+y*y
            if q<d: d=q
    return math.sqrt(d)
@njit(fastmath=True,inline='always')
def cl(x,a,b): return a if x<a else (b if x>b else x)
@njit(fastmath=True,inline='always')
def st3(a,b,x): t=cl((x-a)/(b-a),0.,1.); return t*t*(3-2*t)
@njit(parallel=True,fastmath=True,cache=True)
def tomau(h,F,al,tx,th,C,m):
    """h: độ nóng, F: trường biên (>0 là trong), al: alpha nhân, tx: vân. -> màu nhân alpha + alpha"""
    H,W=h.shape; o=np.zeros((H,W,4),np.float32); n=len(th)
    for yq in prange(H):
        y=np.int64(yq)
        for x in range(W):
            if al[y,x]<=0 : continue
            x0=x-1 if x else 0; x1=x+1 if x<W-1 else x; y0=y-1 if y else 0; y1=y+1 if y<H-1 else y
            gx=(F[y,x1]-F[y,x0])*.5; gy=(F[y1,x]-F[y0,x])*.5; g=math.sqrt(gx*gx+gy*gy)*1.2+1e-5; a=cl(F[y,x]/g+.5,0.,1.)*al[y,x]
            if a<=0: continue
            v=h[y,x]; gx=(h[y,x1]-h[y,x0])*.5; gy=(h[y1,x]-h[y0,x])*.5; g=math.sqrt(gx*gx+gy*gy)*1.2+1e-5
            c0,c1,c2=C[0,0],C[0,1],C[0,2]
            for i in range(n):
                k=cl((v-th[i])/g+.5,0.,1.); c0+=(C[i+1,0]-c0)*k; c1+=(C[i+1,1]-c1)*k; c2+=(C[i+1,2]-c2)*k
            # dải liền
            p=0.; 
            if v<=th[0]-.12: p=0.
            else:
                p=float(n); lo=th[0]-.12
                for i in range(n):
                    hi=(th[i]+th[i+1])*.5 if i<n-1 else th[n-1]+.12
                    if v<hi: p=i+(v-lo)/(hi-lo); break
                    lo=hi
            i=min(n-1,int(p)); f=p-i; tex=1+.34*(tx[y,x]-.5)
            for q,c in ((0,c0),(1,c1),(2,c2)):
                r=C[i,q]*(1-f)+C[i+1,q]*f; z=(c*(1-m)+r*m)*tex; o[y,x,q]=cl(z,0.,255.)*a
            o[y,x,3]=a
    return o
class Khung:
    def __init__(s): s.o=np.zeros((H_,W_,4),np.float32)
    def dat(s,p,y0=0,x0=0,k=1.0):
        h,w=p.shape[:2]; _de(s.o,p.astype(np.float32),y0,x0,k)
    def ra(s): a=s.o[...,3:]; return np.dstack([np.clip(s.o[...,:3]/np.maximum(a,1e-3),0,255),a*255])
@njit(parallel=True,fastmath=True,cache=True)
def _de(o,p,y0,x0,k):
    for y in prange(p.shape[0]):
        for x in range(p.shape[1]):
            a=p[y,x,3]*k
            if a>0:
                for q in range(3): o[y0+y,x0+x,q]=o[y0+y,x0+x,q]*(1-a)+p[y,x,q]*k
                o[y0+y,x0+x,3]=o[y0+y,x0+x,3]*(1-a)+a
def bez(p,n=200):
    p=np.array(p,np.float64); q=np.vstack([2*p[0]-p[1],p,2*p[-1]-p[-2]]); out=[]; m=len(p)-1
    for i in range(m):
        a,b,c,d=q[i:i+4]; t=np.linspace(0,1,120,endpoint=i==m-1)[:,None]; out.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
    P=np.vstack(out); s=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]; t=np.linspace(0,s[-1],n); return np.stack([np.interp(t,s,P[:,0]),np.interp(t,s,P[:,1])],1),float(s[-1])
@njit(parallel=True,fastmath=True,cache=True)
def _net(bx0,by0,w,h,st,P,Ln,W,side,u0,u1,pa,pb,seed,fl,fray,slit,rag,rim,dim,both,er,wmin,T,mk):
    F=np.full((h,w),-1.,np.float32); A=np.zeros((h,w),np.float32); Hh=np.zeros((h,w),np.float32); X2=np.zeros((h,w),np.float32); n=P.shape[0]; um=pa/(pa+pb); nor=um**pa*(1-um)**pb; kv=max(1.6,W/11.); R=(W*1.35+4)**2
    TS=24; nty=(h+TS-1)//TS; R1=W*1.35+4
    for ty in prange(nty):
      cd=np.empty(n,np.int64)
      for tx in range((w+TS-1)//TS):
        cxx=bx0+(tx*TS+TS*.5)*st; cyy=by0+(np.int64(ty)*TS+TS*.5)*st; rr=(R1+TS*st*.75)**2; nc=0
        for i in range(n-1):
            ax=P[i,0]; ay=P[i,1]; dx=P[i+1,0]-ax; dy=P[i+1,1]-ay; t=cl(((cxx-ax)*dx+(cyy-ay)*dy)/(dx*dx+dy*dy+1e-9),0.,1.); ex=cxx-ax-dx*t; ey=cyy-ay-dy*t
            if ex*ex+ey*ey<rr or i==0 or i==n-2: cd[nc]=i; nc+=1
        if nc<=2 and n>4:
            ok=False
            for c in range(nc):
                i=cd[c]; ax=P[i,0]; ay=P[i,1]
                if (cxx-ax)**2+(cyy-ay)**2<rr*2: ok=True
            if not ok: continue
        for yy in range(np.int64(ty)*TS,min(h,(np.int64(ty)+1)*TS)):
         y=by0+(yy+.5)*st
         for xx in range(tx*TS,min(w,(tx+1)*TS)):
            x=bx0+(xx+.5)*st; bd=R; bi=-1; bt=0.
            if mk[0]:
                z=st3(mk[1],mk[2],y+(x-200)*mk[3])
                if (z if mk[0]>0 else 1-z)<=0: continue
            for c in range(nc):
                i=cd[c]; ax=P[i,0]; ay=P[i,1]; dx=P[i+1,0]-ax; dy=P[i+1,1]-ay; t=((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy+1e-9)
                if (i>0 and t<0) or (i<n-2 and t>1): t=cl(t,0.,1.)
                ex=x-ax-dx*t; ey=y-ay-dy*t; d=ex*ex+ey*ey
                if d<bd: bd=d; bi=i; bt=t
            if bi<0: continue
            ua=(bi+bt)/(n-1); u=(ua-u0)/(u1-u0)
            if u<=0 or u>=1: continue
            i=bi; dx=P[i+1,0]-P[i,0]; dy=P[i+1,1]-P[i,1]; ex=x-P[i,0]; ey=y-P[i,1]; sg=1. if ex*dy-ey*dx>0 else -1.; d=math.sqrt(bd)*sg*side
            ww=u**pa*(1-u)**pb/nor*W
            if ww<wmin: continue
            U=ua*Ln/60-fl; dv=d+(fb(U*.9,3.,seed+1,3,.5,T)-.5)*rag*W*min(1.,ww/W*1.4); v=cl(dv/ww,-3.,3.)
            if abs(v)>1.6: continue
            s1=fb(U*.5+v*.25,v*kv,seed+2,4,.62,T); s2=fb(U*.7,v*kv*2.4,seed+3,3,.6,T); s3=fb(U*.40,v*kv*.8,seed+4,3,.5,T)
            fy=fray+1.3*er; lo=-1+fy*2.1*max(0.,s1-.34)*(1+.5*(1-u))+fy*.9*max(0.,s2-.52); hi=1-((fy*.9*max(0.,s1-.40)+.5*fy*max(0.,s2-.5)) if both else fy*.10*s2)
            ff=min(v-lo,hi-v)-er*1.5*max(0.,s1-.62+.55*er)*2.0; ed=cl((v-lo)/max(hi-lo,.05),0.,1.)
            if both: ed=1-abs(ed*2-1)*.9
            sl=1-slit-.42*er; gp=s3+(.10 if ed<.65 else 0.)-sl
            if ed<.88: ff=min(ff,-gp*3.)
            hh=ed*.70+.75*(s1-.5)+.42*(s2-.5)+.14-dim-.30*er+rim*math.exp(-((ed-.93)/.06)**2)
            if s1>.44: hh-=.50*math.exp(-((ed-.72+.30*(s3-.5))/.05)**2)
            F[yy,xx]=ff; A[yy,xx]=cl((ww-.25)*2,0.,1.); Hh[yy,xx]=hh; X2[yy,xx]=s2
            if mk[0]: 
                z=st3(mk[1],mk[2],y+(x-200)*mk[3]); A[yy,xx]*= z if mk[0]>0 else 1-z
    return F,A,Hh,X2
TH=np.array([.16,.34,.52,.72,.90],np.float32)
def net(F,path,W,seed,u0=0.,u1=1.,pw=(.55,.35),fray=.9,side=1,cols=LUA,th=TH,slit=.28,k=1.0,rag=.14,rim=.42,dim=0.,both=0,er=0.,fl=0.,mask=None,m=.5,n=None):
    if u1-u0<.02 or W<.4 or er>=1: return
    P,Ln=bez(path,n or max(24,int(min(220,W*2+60)))); i0,i1=int(max(0,u0)*(len(P)-1)),min(len(P),int(min(1,u1)*(len(P)-1))+2); Q=P[i0:i1]; w0=W*1.35+4
    x0,y0=max(0,int((Q[:,0].min()-w0+B)*K)),max(0,int((Q[:,1].min()-w0+B)*K)); x1,y1=min(W_,int((Q[:,0].max()+w0+B)*K)),min(H_,int((Q[:,1].max()+w0+B)*K))
    if x1-x0<3 or y1-y0<3: return
    mk=np.zeros(4) if mask is None else np.array(mask,float); f,a,h,s2=_net(x0/K-B,y0/K-B,2*(x1-x0),2*(y1-y0),.5/K,P,Ln,float(W),float(side),float(u0),float(u1),pw[0],pw[1],seed%97,float(fl),fray,slit,rag,rim,dim,both,float(er),.12,_T,mk)
    o=tomau(h,f,a,s2,th.astype(np.float32),cols,m); F.dat(cv2.resize(o,(x1-x0,y1-y0),interpolation=cv2.INTER_AREA),y0,x0,k)
def dai(F,path,W,seed,n=9,er=0.,**o):
    R=np.random.RandomState(seed); P=np.array(path,float); C=P.mean(0); q=C+(P-C)*(1-.10*W/40); c=dict(o); c.pop('dim',0)
    net(F,q,W*1.05,seed+50,er=er,**{**c,'fray':1.25,'dim':.40,'slit':.34,'rim':.1,'k':.92}); net(F,P,W*.86,seed,er=er,**o)
    L,H=o.get('u0',0),o.get('u1',1)
    for i in range(n):
        s=1+R.uniform(-.24,.16); p=C+(P-C)*s+R.uniform(-5,5,2); a=R.uniform(0,.55); b=min(1,a+R.uniform(.3,.6)); w=R.uniform(1.0,3.8); d=R.uniform(-.25,.15)
        c2={**c,'fray':.5,'slit':.12,'dim':d,'both':1,'pw':(.8,.6),'u0':max(L,a),'u1':min(H,b)}
        if c2['u1']-c2['u0']>.04: net(F,p,w*(1-.5*er),seed+100+i,er=er*.9,**c2)
def tua(F,path,W,n,seed,side,t,tb,te,L=(40,95),mask=None,u=(.1,.9),dim=0,life=(260,460),fl=0.):
    """lưỡi bật khỏi mép: nảy ra khi đầu nét đi qua (tb..te), văng ra ngoài rồi rách"""
    P,Ln=bez(path,300); T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]+1e-6; N=np.stack([T[:,1],-T[:,0]],1)*side; R=np.random.RandomState(seed)
    for j in range(n):
        uu=R.uniform(*u); l=R.uniform(*L); s=1 if R.rand()<.75 else -.6; c=R.uniform(.35,.8); lf=R.uniform(*life); wd=R.uniform(5,12); dd=R.uniform(-.1,.12); a=(t-(tb+(te-tb)*uu))/lf
        if a<=0 or a>=1: continue
        i=int(uu*299); g=1-(1-a)**2.5; p=P[i]+N[i]*W*(.40+.26*g)*s+T[i]*l*.55*g; tt,nn=T[i],N[i]*s; r=[p-tt*l*.35-nn*4,p+tt*l*.15+nn*l*.06*c,p+tt*l*.55+nn*l*.30*c,p+tt*l*.85+nn*l*(.5+.5*g)*c]
        net(F,r,wd*l/70*min(1,.4+a*4),seed+300+j,u1=min(1,.35+a*3.2),u0=max(0,a*1.5-.75),fray=.8,side=side*s,dim=dim+dd,pw=(.7,.95),mask=mask,slit=.16,er=max(0,(a-.45)/.55)**1.3,fl=fl)
@njit(parallel=True,fastmath=True,cache=True)
def _ngon(W,H,K,B,xc,w,yb,HH,seed,n,t,dim,hole,lean,curl,pt,tron,rise,er,sp,xo,T,J):
    F=np.full((H,W),-1.,np.float32); A=np.zeros((H,W),np.float32); C=np.zeros((H,W),np.float32); X2=np.zeros((H,W),np.float32); tt=t*.001*sp
    for yy in prange(H):
        y=(yy+.5)/K-B; h=(yb-y)/HH; hp=cl(h,0.,1.4)
        if h<-.12 or h>1.5: continue
        for xx in range(W):
            x=(xx+.5)/K-B
            if abs(x-xc)>w*(2.4+2*xo)+abs(lean)*w*2: continue
            wv=fb(x/w*1.6+seed,hp*1.7-tt*1.5,seed+5,3,.5,T)-.5; wb=fb(x/w*3.2+seed*2,hp*3.2-tt*2.8,seed+8,3,.5,T)-.5
            q=(x-xc)/(w*(1-xo+2*xo*hp))-lean*hp**1.5+curl*(.55*wv+.22*wb)*hp**.8*1.2
            if abs(q)>=1: continue
            env=1-abs(q)**2.6; uq=(q+1)*n*.5; i=math.floor(uq); f=uq-i; hA=.42+.75*ns(i*3.7,tt*3.1,seed+3,T); hB=.42+.75*ns((i+1)*3.7,tt*3.1,seed+3,T)
            top=max(hA*max(0.,1-(f*1.55)**pt),hB*max(0.,1-((1-f)*1.55)**pt))*env**.6+.16*env; top*=rise
            s1=fb(q*n*1.6+wv*3,hp*2.4-tt*3.2,seed+6,4,.6,T); s2=fb(q*n*4+wv*5,hp*5-tt*5.,seed+7,3,.5,T); G=top-hp+.07*(s1-.5)
            v1=vo(uq*1.15+wv*1.6+7,(h*HH/(w*2/n))*.62-tt*4.2,seed+2,J); ho=v1-.33*hole*cl((hp-.10)*3.5,0.,1.)-(.42*er*cl(1.2-.3*hp,0.,1.))
            if tron: 
                bz=h-.10*q*q+.16*(s1-.5); A[yy,xx]=st3(-.02,.10,bz)
            else: A[yy,xx]=st3(0.,.05,h)
            G-=er*1.1*max(0.,s1-.25); F[yy,xx]=min(G,ho*.8 if hole>0 or er>0 else 9.)
            C[yy,xx]=cl(G*2,0.,1.)**.7*.50+.62*(v1-.42)+.42*(s1-.5)+.22*(s2-.5)+.16-dim-.25*er+(.22*math.exp(-(G/.03)**2) if s1>.5 else 0.); X2[yy,xx]=s2
    return F,A,C,X2
THN=np.array([.10,.26,.44,.64,.84],np.float32)
def ngon(F,xc,w,yb,HH,seed,t,n=5,cols=LUA,dim=0.,k=1.,hole=.6,lean=0.,curl=1.,pt=.46,tron=0,rise=1.,er=0.,sp=1.,m=.45,xo=0.):
    if rise<=.02 or er>=1: return
    f,a,c,s=_ngon(W_,H_,K,B,xc,float(w),float(yb),float(HH),seed%89,n,t,dim,hole,lean,curl,pt,tron,rise,er,sp,float(xo),_T,_J); p=tomau(c,f,a,s,THN,cols,m); q=cv2.GaussianBlur(p[...,3],(0,0),1.5*K/1.5); p*=ss(.24,.46,q)[...,None]; F.dat(p,0,0,k)
@njit(parallel=True,fastmath=True,cache=True)
def _cot(W,H,K,B,cx,w,y0,seed,t,rise,er,T,J):
    F=np.full((H,W),-1.,np.float32); A=np.zeros((H,W),np.float32); C=np.zeros((H,W),np.float32); X2=np.zeros((H,W),np.float32); tt=t*.001
    for yy in prange(H):
        y=(yy+.5)/K-B; up=(y0-y)/760.
        if up<-.02: continue
        for xx in range(W):
            x=(xx+.5)/K-B; hf=w*(.62+.62*cl(up,0.,1.2)); lx=(x-cx)/hf; wv=fb(lx*1.5,y/210+tt*3.4,seed,3,.5,T)-.5; v=lx+wv*.16
            if abs(v)>1.6: continue
            # mép: từng lưỡi trườn lên, phình ra rồi vuốt nhọn, có hai cỡ
            av=abs(v); sg=17. if v>0 else 3.; lm=0.
            z=(y0-y)/118.-tt*5.2-av*1.15+wv*1.5+sg; i=math.floor(z); f_=z-i; lm=max(lm,(.10+.62*ns(i*5.3,sg,seed+3,T))*f_**1.7)
            z=(y0-y)/54.-tt*8.4-av*1.5+wv*1.9+sg*2; i=math.floor(z); f_=z-i; lm=max(lm,.02+.42*ns(i*5.3,sg+4,seed+4,T)*f_**1.6)
            s1=fb(v*4+wv*1.5,y/260+tt*4.2,seed+1,4,.6,T); s2=fb(v*13+wv*3,y/190+tt*6.,seed+2,3,.5,T); s3=vo(v*2.9+wv*2.2,y/235+tt*3.4+wv,seed+5,J)
            E=(.72-av+lm)*1.15
            fr=rise*1.25-up+.34*(vo(v*3.2+wv,tt*2.+up*1.4,seed+6,J)-.35)
            G=min(E,fr*1.6); G=min(G,(s3-.10-.46*er)*1.2+.5*max(0.,.25-up)); G-=er*1.2*max(0.,s1-.22)
            F[yy,xx]=G; A[yy,xx]=st3(-.01,.05,up); C[yy,xx]=.30+.55*(s1-.5)+.30*(s2-.5)+.70*(s3-.42)+.34*(1-cl(up*1.25,0.,1.))-.10*abs(v)+.18*cl(.5-E,0.,.5)-.22*er; X2[yy,xx]=s2
    return F,A,C,X2
def cot(F,cx,w,y0,seed,t,rise,er=0.,k=.97,cols=LUA,dim=0.):
    f,a,c,s=_cot(W_,H_,K,B,float(cx),float(w),float(y0),seed,t,rise,er,_T,_J); F.dat(tomau(c-dim,f,a,s,np.array([.14,.32,.52,.74,.94],np.float32),cols,.55),0,0,k)
@njit(parallel=True,fastmath=True,cache=True)
def _vung(W,H,K,B,cx,cy,rx,ry,seed,t,sw,sc,cov,dim,er,xl,xr,T,J):
    F=np.full((H,W),-1.,np.float32); A=np.zeros((H,W),np.float32); C=np.zeros((H,W),np.float32); X2=np.full((H,W),.5,np.float32); tt=t*.001
    for yy in prange(H):
        y0=(yy+.5)/K-B; y=(y0-cy)/ry
        if abs(y)>2: continue
        for xx in range(W):
            x0=(xx+.5)/K-B; x=(x0-cx)/rx; r=math.sqrt(x*x+y*y)
            if r>1.9: continue
            a=math.atan2(y,x)+sw*math.log(r+.25)-tt*.16; w1=fb(x*2.4+5+tt*.35,y*2.4,seed,4,.5,T)-.5; w2=fb(x*2.4,y*2.4+9-tt*.4,seed+1,4,.5,T)-.5
            pu=math.cos(a)*r+w1*.55; pv=math.sin(a)*r+w2*.55; f1=vo(pu*4.2/sc,pv*4.2/sc,seed+2,J); g1=vo(pu*8.5/sc+w1*2,pv*8.5/sc+w2*2,seed+3,J)
            E=(cov-r)*1.15+(w1+w2)*1.1; G=E+.55*(f1-.42)-.02-er*1.7*(.72-f1)-.7*er**4; to=.16+.62*cl(E,0.,.8)+1.15*(f1-.46)+.45*(g1-.42)-dim-.35*er
            sd=st3(xl,xr,x0); F[yy,xx]=G-(1-sd)*.9; A[yy,xx]=.30+.70*st3(-.10,.12,to); C[yy,xx]=to-.22*(1-sd)
    return F,A,C,X2
def vung(F,cx,cy,rx,ry,seed,t,cov=1.,sw=1.6,sc=1.,dim=0.,er=0.,k=1.,xl=-90.,xr=-80.,cols=LUA):
    if cov<=.02 or er>=1: return
    f,a,c,s=_vung(W_,H_,K,B,float(cx),float(cy),float(rx),float(ry),seed%60,t,sw,sc,cov,dim,er,xl,xr,_T,_J); F.dat(tomau(c,f,a,s,np.array([.12,.30,.50,.68,.86],np.float32),cols,.35),0,0,k)
@njit(parallel=True,fastmath=True,cache=True)
def _khoi(W,H,K,B,cx,cy,rx,ry,seed,t,sc,dim,er,T,J):
    F=np.full((H,W),-1.,np.float32); A=np.ones((H,W),np.float32); C=np.zeros((H,W),np.float32); X2=np.full((H,W),.5,np.float32); tt=t*.001
    for yy in prange(H):
        y=((yy+.5)/K-B-cy)/ry
        if abs(y)>2: continue
        for xx in range(W):
            x=((xx+.5)/K-B-cx)/rx; r=math.sqrt(x*x+y*y)
            if r>1.9: continue
            w1=fb(x*1.8+seed,y*1.8+tt*.55,seed+4,4,.5,T)-.5; w2=fb(x*1.8,y*1.8+seed+tt*.55,seed+5,4,.5,T)-.5; f1=vo((x+w1*.9)*2.6/sc,(y+w2*.9)*2.6/sc+tt*.8,seed,J); g1=vo((x+w1*1.2)*5.4/sc,(y+w2*1.2)*5.4/sc+tt*1.3,seed+1,J)
            E=(1-r)+(w1+w2)*.9+.42*(.42-f1)-er*1.3; F[yy,xx]=E; A[yy,xx]=st3(0.,.10,E); C[yy,xx]=.20+.75*(.5-f1)+.35*(.42-g1)-.30*y-dim+(.55*math.exp(-(E/.07)**2) if w1>-.05 else 0.)*(1-er)
    return F,A,C,X2
def khoi(F,cx,cy,rx,ry,seed,t,k=.85,sc=1.,dim=0.,er=0.,cols=KHOI):
    if k<=.01 or er>=1.2: return
    f,a,c,s=_khoi(W_,H_,K,B,float(cx),float(cy),float(rx),float(ry),seed%50,t,sc,dim,er,_T,_J); F.dat(tomau(c,f,a,s,np.array([.10,.28,.46,.66,.86],np.float32),cols,.42),0,0,k)
GY,GX=np.mgrid[0:H_,0:W_].astype(np.float32); GX=(GX+.5)/K-B; GY=(GY+.5)/K-B
def san(F,cx,cy,rx,ry,col,k):
    r=np.hypot((GX-cx)/rx,(GY-cy)/ry); a=np.clip(1-r,0,1)**1.4*k; F.dat(np.dstack([hx(col)[None,None]*a[...,None],a]))
def giot(F,L,cols=('#f4500a','#ffb040')):
    """L: (x,y,góc,dài,rộng)"""
    c0,c1=hx(cols[0]),hx(cols[1])
    for x,y,g,l,w in L:
        l=max(l,2); x0,y0,x1,y1=max(0,int((x-l+B)*K)),max(0,int((y-l+B)*K)),min(W_,int((x+l+B)*K)+1),min(H_,int((y+l+B)*K)+1)
        if x1-x0<2 or y1-y0<2: continue
        xs,ys=GX[y0:y1,x0:x1]-x,GY[y0:y1,x0:x1]-y; c,s=math.cos(g),math.sin(g); u=(xs*c+ys*s)/l+.5; d=-xs*s+ys*c; ww=np.where((u>0)&(u<1),np.clip(u,0,1)**.9*np.clip(1-u,0,1)**.3*1.75,0)*w; a=np.clip((ww-np.abs(d))*K+.5,0,1)*(ww>0); a2=np.clip((ww*.5-np.abs(d+w*.15))*K+.5,0,1)[...,None]; F.dat(np.dstack([(c0*(1-a2)+c1*a2)*a[...,None],a]),y0,x0)
def hat(F,t,t0,n,seed,box,ang,spr,v,life,L=.045,W=(1.2,3.2),g=0.,drag=2.2,ms=80,cols=('#f4500a','#ffb040'),sway=0):
    R=np.random.RandomState(seed); O=[]
    for _ in range(n):
        x=R.uniform(box[0],box[2]); y=R.uniform(box[1],box[3]); a=math.radians(ang+R.normal(0,spr)); s=R.uniform(*v); lf=R.uniform(*life); b=t0+R.uniform(0,ms); w=R.uniform(*W); ph=R.uniform(0,6)
        q=(t-b)/1000
        if q<=0 or q*1000>=lf: continue
        e=(1-math.exp(-drag*q))/drag if drag else q; de=math.exp(-drag*q); vx,vy=math.cos(a)*s*de,math.sin(a)*s*de+g*q; X=x+math.cos(a)*s*e+sway*math.sin(q*5+ph); Y=y+math.sin(a)*s*e+.5*g*q*q; u=q*1000/lf; O.append((X,Y,math.atan2(vy,vx),max(4*w*.8,math.hypot(vx,vy)*L+3),w*(1-u)**.6))
    giot(F,O,cols)
def quang(o,g=1.,rs=(4,14,44),ws=(.22,.26,.34),tint=(1,.44,.16),lo=90):
    """o: Khung gộp -> quầng cộng ở 1/4 cỡ"""
    A=o[...,:3]; lu=np.clip((A.max(-1,keepdims=True)-lo)/165,0,1); s=cv2.resize(A*lu,(WB//2,HB//2),interpolation=cv2.INTER_AREA); r=0
    for q,w in zip(rs,ws): r=r+w*cv2.GaussianBlur(s,(0,0),q/2)
    r=r*np.array(tint,np.float32)*g; m=np.maximum(r.max(-1),1e-3); return np.dstack([np.clip(r/m[...,None]*255,0,255),np.clip(m,0,235)])

def sach(a,mep=10):
    """ảnh RGBA -> hạ điểm gần trắng (kênh nhỏ nhất tối đa 196) và cho tự loãng trong `mep` điểm sát mép trang"""
    a=np.asarray(a).astype(np.float32); m=a[...,:3].min(-1,keepdims=True); a[...,:3]*=np.where(m>196,196/np.maximum(m,1),1); h,w=a.shape[:2]
    e=np.minimum(np.minimum(np.arange(w),np.arange(w)[::-1])[None],np.minimum(np.arange(h),np.arange(h)[::-1])[:,None])/max(1,mep); a[...,3]*=np.clip(e,0,1); return a.clip(0,255).round().astype(np.uint8)
def u8(F,mep=10):
    """lớp vẽ -> ảnh RGBA 8 bit nền trong suốt, đã sạch mép và không gần trắng"""
    return sach(F.ra(),mep)
def bang_mau(*L): return np.array([hx(c) for c in L])
if __name__=='__main__':
    import sys; from PIL import Image
    F=Khung(); XANH=bang_mau('#03101c','#0a2f4a','#14638a','#2f9fbe','#7fd0d2','#c4e4cc')
    net(F,[(20,120),(130,40),(260,60),(370,150)],46,3); net(F,[(20,230),(130,150),(260,170),(370,260)],46,3,cols=XANH,both=1,slit=.36)
    net(F,[(20,330),(150,290),(370,340)],30,5,cols=MUC,both=1,pw=(.9,.9)); dai(F,[(20,430),(150,350),(370,440)],44,7,cols=XANH)
    ngon(F,100,60,640,170,11,300,tron=1); khoi(F,290,560,80,60,4,300); hat(F,400,0,80,2,(60,690,330,760),-90,40,(60,200),(500,900))
    a=u8(F); k=a[...,3:]/255; Image.fromarray((a[...,:3]*k+np.array([18,14,22])*(1-k)).astype(np.uint8)).save(sys.argv[1] if len(sys.argv)>1 else 'thu-co.png')
