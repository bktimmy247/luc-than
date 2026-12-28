"""manh.py: ba mảnh dựng sẵn, lúc chạy chỉ xoay, co, ép: chùm gai trúng đòn, vòng gió dưới sàn, bóng người ánh sáng.

  gai(a, seed, dải_màu)    a = 0..1 là tuổi. Gai dài ngắn lệch hẳn nhau, rỗng ruột dần, xen gai mực đen.
                           Gai to đều nhau thì ra hình ngôi sao phẳng: đừng tăng bề rộng, đừng bỏ gai mực.
  vong(seed, dải_màu)      vòng gió nhìn từ trên. Trong game ép dẹt còn .34 chiều cao rồi mới quay.
  nguoi_sang(ảnh_khung)    khung ulti của chính tướng -> bóng người khổng lồ bằng ánh sáng: viền và nét rực,
                           LÒNG TỐI NHÌN XUYÊN ĐƯỢC, chân tan vào sương. Tô đặc lòng là thành tượng hổ phách.

  python manh.py thu <ra.png>                                                xem thử gai và vòng
  python manh.py nguoi <atlas.webp> <ô rộng> <ô cao> <cột> <khung,khung,...> <ra.npz>
"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np, cv2, math
from PIL import Image
from numba import njit
from but_ve import fb,_T,hx
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def fbm(u,v,s,o=4,g=.55): return _fb0(u.astype(np.float64),v.astype(np.float64),s,o,g,_T)
@njit(parallel=False,fastmath=True,cache=True)
def _fb0(u,v,s,o,g,T):
    r=np.empty(u.shape,np.float32)
    for i in range(u.shape[0]):
        for j in range(u.shape[1]): r[i,j]=fb(u[i,j],v[i,j],s,o,g,T)
    return r
def ramp(v,C):
    n=len(C); x=np.linspace(0,1,n); P=np.array([hx(c) for c in C]); return np.stack([np.interp(v,x,P[:,k]) for k in range(3)],-1).astype(np.float32)
def ra(col,al,w,h):
    o=np.dstack([col*al[...,None],al*255]).astype(np.float32); o=cv2.resize(o,(w,h),interpolation=cv2.INTER_AREA); a=np.maximum(o[...,3:]/255,1e-3); return np.dstack([np.clip(o[...,:3]/a,0,255),np.clip(o[...,3],0,255)]).round().astype(np.uint8)
LUA6=['#22040a','#5c0a16','#a8142a','#de3428','#ff7a34','#ffc05c','#ffe39a']
THEP6=['#06182a','#0d3554','#1f6f96','#4aa8c0','#86cfd2','#b2dccb']
def gai(a,seed,C,N=340,S=2,muc='#080206'):
    """chùm gai trúng đòn, a=0..1: gai thẳng cạnh, dài ngắn lệch hẳn nhau, ruột rỗng dần, xen gai mực; không phải cánh hoa"""
    n=N*S; y,x=np.mgrid[0:n,0:n].astype(np.float32); x=(x+.5)/n*2-1; y=(y+.5)/n*2-1; r=np.hypot(x,y)+1e-4; th=np.arctan2(y,x); z=np.random.RandomState(seed); g=1-(1-a)**2.6
    def chum(m,lo,hi,wl,wh,g0,g1,s):
        T=np.zeros_like(r)-1; I=np.zeros_like(r)
        q=np.random.RandomState(seed*31+s); off=q.uniform(0,6.28)
        for j in range(m):
            t=off+(j+q.uniform(-.38,.38))/m*2*math.pi; big=q.rand()<.26; l=q.uniform(lo,hi)*(1.0 if big else q.uniform(.34,.66)); w=q.uniform(wl,wh)*(1.5 if big else .75); k=q.uniform(-.10,.10)
            c,sn=math.cos(t),math.sin(t); u=x*c+y*sn; d=-x*sn+y*c-k*u*u; b=l*(g0+(1-g0)*0)*g*.62; e=l*(.50+.48*g)*g1        # gốc b, ngọn e
            v=(u-b)/max(e-b,.02); ww=w*(1-.62*a)*np.where(v<.16,np.clip(v,0,1)/.16,np.clip(1-v,0,1)/.84); G=np.where((v>0)&(v<1),ww-np.abs(d),-1); m_=G>T; T=np.where(m_,G,T); I=np.where(m_,(d>0)*.22+np.clip(1-v,0,1)*.62+.10*(j%3),I)
        return T,I
    T,I=chum(34,.78,1.0,.012,.046,.9,1.,1); px=2/n; al=np.clip(T/px*.7+.5,0,1); nn=fbm(x*3+5,y*3+seed,31+seed)
    v=np.clip(I+.10+.45*(nn-.5)+.22*(1-a)-.26*a+.30*np.exp(-np.maximum(T,0)/.006)*(T>0),0,1); c=ramp(v,C); A=al
    T2,_=chum(15,.70,1.0,.010,.040,.7,1.,2); a2=np.clip(T2/px*.7+.5,0,1)*.96; c=c*(1-a2[...,None])+hx(muc)*a2[...,None]; A=np.maximum(A,a2)
    # lõi sáng ngắn ngủi, màu ngọn lửa chứ không trắng
    q=np.clip(1-a/.42,0,1); ga=np.exp(-(r/(.16+.30*g))**1.5)*q*(.55+.9*nn); gc=np.array(hx(C[-2])); c=c*(1-ga[...,None]*.85)+gc*ga[...,None]*.85; A=np.maximum(A,np.clip(ga,0,1)*.9)
    fade=1 if a<.6 else 1-(a-.6)/.4*.55; er=np.clip((a-.5)/.5,0,1); A=A*np.clip(1-ss(1-er*.8-.12,1-er*.8+.06,1-nn+.0),0,1) if er>0 else A
    return ra(c,np.clip(A*fade,0,1),N,N)
def vong(seed,C,N=560,S=2):
    """vòng gió nhìn từ trên: nhiều cung mảnh hai đầu nhọn, đậm nhạt khác nhau; lúc chạy ép dẹt rồi quay"""
    n=N*S; y,x=np.mgrid[0:n,0:n].astype(np.float32); x=(x+.5)/n*2-1; y=(y+.5)/n*2-1; r=np.hypot(x,y); th=np.arctan2(y,x); z=np.random.RandomState(seed); A=np.zeros_like(r); V=np.zeros_like(r); nn=fbm(np.cos(th)*3+r*6,np.sin(th)*3+5,41+seed)
    for j in range(46):
        r0=.40+.57*z.rand()**.7; t0=z.uniform(0,6.28); sp=z.uniform(.7,2.6); w=z.uniform(.003,.022)*(1.8 if j%9==0 else 1); d=((th-t0)%(2*math.pi))/sp; pr=np.where(d<1,np.clip(d,0,1)**1.1*np.clip(1-d,0,1)**.35*1.9,0); rr=r-r0*(1+.05*(d-.5)); q=np.clip((pr*w-np.abs(rr))/(2/n)*.6+.5,0,1)*(pr>0); k=.35+.6*z.rand(); A=np.maximum(A,q*k); V=np.where(q>.1,np.maximum(V*.6,.35+.5*z.rand()+.3*(nn-.5)+.2*(rr>0)),V)
    b=np.exp(-((r-.72)/.17)**2)*ss(.42,.75,nn)*.34; A=np.maximum(A,b); V=np.where(V>0,V,.42); return ra(ramp(np.clip(V,0,1),C),A,N,N)
SANG=[(0,(44,10,4)),(.22,(110,34,8)),(.42,(186,82,14)),(.62,(238,146,32)),(.82,(255,196,74)),(1.,(255,230,146))]
_rs=np.random.RandomState(4)
def dai_sang(v,C): x=[c[0] for c in C]; return np.stack([np.interp(v,x,[c[1][k] for c in C]) for k in range(3)],-1).astype(np.float32)
def nhieu(h,w,s,o=4):
    r=0;a=1.;t=0
    for i in range(o): g=_rs.rand(max(3,int(h/s)+3),max(3,int(w/s)+3)).astype(np.float32); r=r+a*cv2.resize(g,(w,h),interpolation=cv2.INTER_CUBIC); t+=a; a*=.55; s=max(3,s/2)
    r/=t; return np.clip((r-r.min())/(r.max()-r.min()),0,1)
def nguoi_sang(c,cols=SANG,ra_=2.0,quang=(236,120,26)):
    """c: một khung RGBA của tướng (0..255). cols: 6 nấc (vị trí, màu) tối -> sáng. ra_: phóng so với khung gốc"""
    c=np.asarray(c).astype(np.float32); CH,CW=c.shape[:2]; S=4; a=c[...,3]/255; p=c[...,:3]*a[...,None]
    W,H=CW*S,CH*S; up=lambda q:cv2.resize(q,(W,H),interpolation=cv2.INTER_CUBIC)
    A=np.clip(cv2.GaussianBlur(up(a),(0,0),S*.45),0,1); A=ss(.38,.62,A); P=up(p)/np.maximum(up(a),.05)[...,None]; P=np.clip(P,0,255)
    g=P@np.array([.35,.5,.15],np.float32)/255; g=cv2.bilateralFilter(g.astype(np.float32),9,.10,S*1.6); g=cv2.bilateralFilter(g,9,.08,S*1.6)
    lo,hi=np.percentile(g[A>.5],[4,97]); g=np.clip((g-lo)/(hi-lo),0,1)
    # nét trong: chỗ đổi sáng tối, giữ thành đường mảnh
    e=np.abs(cv2.GaussianBlur(g,(0,0),S*.42)-cv2.GaussianBlur(g,(0,0),S*1.5)); e=e/np.percentile(e[A>.5],96); d=ss(.30,1.,e)
    di=cv2.distanceTransform((A>.5).astype(np.uint8),cv2.DIST_L2,5); rim=np.exp(-(di/(S*.95))**1.2); rim2=np.exp(-(di/(S*4.2)))
    n=nhieu(H,W,S*42); n2=nhieu(H,W,S*12)
    y=np.mgrid[0:H,0:W][0]/H
    v=.05+.40*g**1.5+.62*d*(.4+.6*g)+.85*rim+.16*rim2+.20*(n-.5)
    al=A*(.42+.30*g+.45*d+.60*rim+.12*rim2+.18*(n2-.5))
    # chân tan dần, có mép rách
    ch=ss(.97,.60,y+.20*(n-.5)+.10*(n2-.5)); al=np.clip(al,0,1)*ch; v=v-.25*(1-ch)
    # quầng sáng sát người
    G=cv2.GaussianBlur(A*(rim+.35*d)*ch,(0,0),S*2.6)*1.1+cv2.GaussianBlur(A*(rim+.2)*ch,(0,0),S*8)*.55
    q=dai_sang(np.clip(v,0,1),cols); o=np.zeros((H,W,4),np.float32); ga=np.clip(G*.62,0,.62)*(1-al); T=al+ga
    o[...,:3]=(q*al[...,None]+np.array(quang,np.float32)*ga[...,None]); o[...,3]=T
    w,h=int(CW*ra_),int(CH*ra_); o=cv2.resize(o,(w,h),interpolation=cv2.INTER_AREA); b=np.maximum(o[...,3:],1e-3); return np.dstack([np.clip(o[...,:3]/b,0,255),np.clip(o[...,3]*255,0,255)]).round().astype(np.uint8)
if __name__=='__main__':
    if len(sys.argv)<3: sys.exit(__doc__)
    if sys.argv[1]=='nguoi':
        im=np.array(Image.open(sys.argv[2]).convert('RGBA')); w,h,n=map(int,sys.argv[3:6]); L=[nguoi_sang(im[f//n*h:f//n*h+h,f%n*w:f%n*w+w]) for f in map(int,sys.argv[6].split(','))]; np.savez_compressed(sys.argv[7],nguoi=np.stack(L)); print(len(L),'khung',L[0].shape)
    else:
        t=[.10,.22,.36,.52,.68,.86]; A=[[gai(a,3,THEP6,muc='#02060c') for a in t],[gai(a,5,LUA6) for a in t]]; bg=np.zeros((1240,2040,3),np.float32)+np.array([18,14,22])
        def dat(a,x,y): h,w=a.shape[:2]; k=a[...,3:]/255.; bg[y:y+h,x:x+w]=bg[y:y+h,x:x+w]*(1-k)+a[...,:3]*k
        for j,r in enumerate(A): [dat(a,i*340,j*340) for i,a in enumerate(r)]
        dat(vong(2,THEP6),0,680); dat(vong(7,LUA6[:-1]),600,680); Image.fromarray(bg.clip(0,255).astype(np.uint8)).save(sys.argv[2])
