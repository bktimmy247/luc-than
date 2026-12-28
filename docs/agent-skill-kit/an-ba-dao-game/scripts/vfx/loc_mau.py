"""loc_mau.py: ví dụ đã chạy trong game: cơn lốc lông lửa (nâng từ một ulti cũ).
Đọc để học cách dựng một VẬT CHÍNH quay hoặc cuộn khép kín, rồi viết vật của tướng mình theo cùng khuôn. Đừng chép hình này.

  - Mọi thứ là hàm của pha p (0..1). p = 1 trùng khít p = 0, nên 12 khung lặp mãi không thấy chỗ nối.
  - Mỗi lần gọi loc(p, mat) vẽ MỘT lớp: mat=-1 mặt trong phía sau, mat=1 mặt trước. Địch được vẽ ở giữa hai lớp.
  - Nét nhiều cỡ (nhỏ nhiều, to ít), xen nét mực tối, có một màu đối ở chân.
  - Khung bung (BUNG) nằm trên trang rộng hơn màn hình, hai mép tan dần chứ không cắt.

  python loc_mau.py <thư mục ra>      -> loc.npz: sau, tr (12 khung), bg (9 khung), vt (5), lv (3). Khoảng 1 phút.
"""
import os; os.environ.setdefault('KK','1.25')
import sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from but_ve import *
from but_ve import _T,_J
P=lambda L:np.array([hx(c) for c in L])
LONG=P(['#1c0305','#5a0a0a','#a81a0c','#e2400e','#ff8420','#ffc458'])
SAU=P(['#0c0203','#2c0507','#5e0d0a','#9a220c','#d2561a','#f08c34'])
VANG=P(['#5a1404','#b8480a','#f08418','#ffb438','#ffd468','#ffe48e'])
MUCL=P(['#040101','#0e0203','#230506','#480b08','#a42c0c','#ff9434'])
NGOC=P(['#07150f','#16382c','#2f6b52','#62a583','#9ccba4','#cfe2bc'])
XC,YB,HT=195.,770.,560.                       # tâm phễu, chân, chiều cao (css)
def tv(p,h): return 15*math.sin(2*math.pi*p+h*2.6)*h+7*math.sin(4*math.pi*p-h*4)*h     # trục uốn
def Rh(h,m=1.): return m*(30+124*max(h,0)**1.05+22*math.exp(-((h-1)/.18)**2))
def diem(a,h,p,m=1.,hc=1.,til=.27): r=Rh(h,m); return XC+tv(p,h)*m+r*math.cos(a), YB-h*HT*hc+til*r*math.sin(a)
@njit(parallel=True,fastmath=True,cache=True)
def _than(W,H,K,B,xs,rs,yb,ht,p,mat,seed,T,til):
    """khối phễu: mỗi điểm quy về góc quanh trục và độ cao, vân kéo dài theo chiều quay; mat=1 mặt trước, -1 mặt trong phía sau"""
    F=np.full((H,W),-1.,np.float32); A=np.zeros((H,W),np.float32); C=np.zeros((H,W),np.float32); X2=np.full((H,W),.5,np.float32); n=len(xs)
    for yy in prange(H):
        y=(yy+.5)/K-B
        for xx in range(W):
            x=(xx+.5)/K-B; h=(yb-y)/ht
            if h<-.12 or h>1.2: continue
            sn=0.
            for _ in range(4):
                i=int(cl(h,0.,.999)*(n-1)); r=rs[i]; q=(x-xs[i])/r
                if abs(q)>=1: break
                sn=math.sqrt(1-q*q)*mat; h=(yb-y+til*r*sn)/ht
            i=int(cl(h,0.,.999)*(n-1)); r=rs[i]; q=(x-xs[i])/r
            if abs(q)>=1 or h<-.02 or h>1.02: continue
            a=math.atan2(math.sqrt(1-q*q)*mat,q)-6.2831853*p; g=h*7.5+a*.16*0
            cu=math.cos(a)*.85; su=math.sin(a)*.85; w=fb(cu+3,su+h*3,seed+4,3,.5,T)-.5
            s1=fb(cu*1.1+7,su*1.1+h*17+w*1.6,seed,4,.58,T); s2=fb(cu*1.6+2,su*1.6+h*58+w*3,seed+1,3,.55,T); s3=fb(cu*1.4,su*1.4+h*5,seed+2,3,.5,T)
            ed=1-abs(q); rag=.10+.34*max(0.,s1-.42)*2
            G=min((ed-rag*.55)*1.6,(s3-(.44 if mat>0 else .27))*2.4); G=min(G,(1.0-h-.10*(s1-.3))*6+.2)
            F[yy,xx]=G; A[yy,xx]=(.74 if mat>0 else .92)*st3(-.01,.05,h); C[yy,xx]=.10+1.05*(s1-.36)+.95*(s2-.5)+(.16*(1-ed) if mat>0 else -.06)+.10*h; X2[yy,xx]=s2
    return F,A,C,X2
THT=np.array([.12,.30,.50,.72,.92],np.float32)
def than(F,p,mat,k=1.,cols=LONG,m=1.,hc=1.,seed=11,dim=0.):
    hs=np.linspace(0,1,160); xs=np.array([XC+tv(p,h)*m for h in hs]); rs=np.array([Rh(h,m)*.95 for h in hs]); f,a,c,s=_than(W_,H_,K,B,xs,rs,YB,HT*hc,p,mat,seed,_T,.27); F.dat(tomau(c-dim,f,a,s,THT,cols,.5),0,0,k)
_S=np.random.RandomState(20261228)
def _dai():
    L=[]
    for j in range(78):                        # dải lửa quấn: to ở miệng phễu, nhỏ dần xuống chân
        h=(j+.5)/78*1.0+_S.uniform(-.02,.02); loai=0 if _S.rand()<.34 else (1 if _S.rand()<.62 else 2)
        L.append(dict(h=h,a=_S.uniform(0,6.283),d=_S.uniform(1.0,2.5),dh=_S.uniform(-.015,.06),w=(_S.uniform(13,30) if loai==1 else _S.uniform(5,13) if loai==0 else _S.uniform(6,16))*(.45+.85*h),r=_S.uniform(.93,1.16) if loai!=0 else _S.uniform(1.0,1.42),v=2 if loai==0 and _S.rand()<.45 else 1,l=loai,s=int(_S.randint(1,90))))
    for d in L: d['r']=min(d['r'],208/Rh(min(1,d['h']+max(0,d['dh'])*2)))
    return L
def _longvu():
    L=[]
    for j in range(270):
        h=_S.rand()**.66; L.append(dict(h=h,a=_S.uniform(0,6.283),r=_S.uniform(.80,1.12) if _S.rand()<.84 else _S.uniform(1.15,1.42),l=_S.uniform(58,112)*(.46+.62*h),t=_S.uniform(-.42,.42),f=int(_S.randint(0,5)),lat=_S.uniform(.8,1.35),q=_S.uniform(.68,1.12)))
    return L
DAI,LV=_dai(),_longvu()
def longvu_goc(seed,W=150,L=400):
    """một chiếc lông vũ đỏ cam, ngọn hướng phải: sống cong, hai cánh tơ lệch nhau, tơ xiên từng sợi, mép tách thành chùm, gốc tơ mềm"""
    S=2; w,h=L*S,W*S; y,x=np.mgrid[0:h,0:w].astype(np.float32); u=(x+.5)/w; z=np.random.RandomState(seed); cg=(W*z.uniform(.10,.22))*z.choice([-1,1])
    py=(y-h/2)/S-cg*(np.sin(u*math.pi*.95)-.45); g=.07+z.uniform(0,.03); v=np.clip((u-g)/(1-g),0,1)
    pt=v**.42*np.clip(1-v,0,1)**.62; pt=pt/pt.max()*W*.20; pd=v**.50*np.clip(1-v,0,1)**.50; pd=pd/pd.max()*W*.30; pr=np.where(py<0,pt,pd); d=np.abs(py); f=d/np.maximum(pr,.4)
    t=u*L-d*np.where(py<0,1.25,1.05)                     # toạ độ dọc theo sợi tơ: xiên về ngọn
    lo=np.interp(t.ravel()+400,np.arange(0,L+800,L/26),z.rand(len(np.arange(0,L+800,L/26)))).reshape(t.shape).astype(np.float32); lm=np.interp(t.ravel()+400,np.arange(0,L+800,3.1*L/400),z.rand(len(np.arange(0,L+800,3.1*L/400)))).reshape(t.shape).astype(np.float32)
    mep=1-.20*lo-.10*lm; tach=np.zeros_like(u)
    for _ in range(8): c=z.uniform(.20,.95)*L; sd=z.choice([-1,1]); rg=z.uniform(1.2,3.6)*L/400; sau=z.uniform(.30,.72); tach=np.maximum(tach,np.clip(1-np.abs(t-c)/(rg*np.clip((f-sau)/.5,0,1.2)+1e-3),0,1)*(py*sd>0))
    ins=np.clip((mep-f)*pr*1.2+.5,0,1)*(u>g)*(1-np.clip(tach*3,0,1)); tw=1.5*L/400; song=np.exp(-(d/(tw*(1.5-1.1*u)+.4))**2)*(u<.985)
    val=.34+.20*(py<0)+.16*(lm-.5)*2*.8+.12*(lo-.5)+.24*np.clip(f,0,1)**2+.10*u-.16*np.clip(1-v*4,0,1); val=val+.30*np.exp(-((mep-f)*pr/(1.6*L/400+.5))**2)*(py<0)
    x5=np.linspace(0,1,6); c=np.stack([np.interp(np.clip(val,0,1),x5,LONG[:,k]) for k in range(3)],-1); sg=np.array(hx('#3a0806')); c=c*(1-.85*song[...,None])+sg*.85*song[...,None]
    al=np.maximum(ins,song*.95); o=np.dstack([c*al[...,None],al]).astype(np.float32); return cv2.resize(o,(L,W),interpolation=cv2.INTER_AREA)
GOC=[longvu_goc(i) for i in range(5)]
def dan(F,i,x,y,an,l,lat,k=1.,sang=1.,am=0.):
    """dán một lông vũ dài l css, xoay an, bề dày co theo lat (lông lật nghiêng)"""
    g=GOC[i]; h,w=g.shape[:2]; s=l*K/w; X,Y=(x+B)*K,(y+B)*K; c,n=math.cos(an),math.sin(an); M=np.array([[s*c,-s*lat*n,0],[s*n,s*lat*c,0]],np.float32); M[0,2]=X-M[0,0]*w/2-M[0,1]*h/2; M[1,2]=Y-M[1,0]*w/2-M[1,1]*h/2
    R=l*K*.62+3; x0,y0,x1,y1=max(0,int(X-R)),max(0,int(Y-R)),min(W_,int(X+R)),min(H_,int(Y+R))
    if x1-x0<3 or y1-y0<3: return
    M[0,2]-=x0; M[1,2]-=y0; q=g if s>.5 else cv2.resize(g,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA)
    if q is not g: M[:,:2]*=2
    p=cv2.warpAffine(q,M,(x1-x0,y1-y0),flags=cv2.INTER_LINEAR); p[...,:3]*=sang; F.dat(p,y0,x0,k)
def loc(p,mat,m=1.,hc=1.,er=0.,bay=0.,F=None,thanh=True):
    """một lớp của cơn lốc ở pha p (0..1). m: bề rộng, hc: chiều cao, er: rách dần, bay: lông văng ra ngoài"""
    F=F or Khung(); w2=lambda a:ss(-.22,.22,math.sin(a)*mat)
    if thanh and er<.55: than(F,p,mat,k=1-er*1.6,cols=LONG if mat>0 else SAU,m=m,hc=hc,dim=.0 if mat>0 else .04)
    it=[]
    for d in DAI: a=d['a']+2*math.pi*p*d['v']; it.append((math.sin(a+d['d']*.5),'d',d,a))
    for l in LV: a=l['a']+2*math.pi*p; it.append((math.sin(a)+.05,'l',l,a))
    # chân: vòng lá ngọc nhạt của ulti cũ
    for j in range(16):
        a=j/16*2*math.pi+2*math.pi*p; k=w2(a+.4)*(1-er); z_=(j*7%16)/16
        if k>.03:
            r=(52+44*z_)*m; q9=.55+.5*((j*5)%7)/7; pt=[(XC+(r+16*q)*math.cos(a+q*q9),YB+6+.30*(r+16*q)*math.sin(a+q*q9)-(5+10*z_)*q*q) for q in (0,.33,.66,1)]
            net(F,pt,(9+9*z_)*m**.5,40+j,cols=NGOC,pw=(.7,1.1),fray=2.0,slit=.34,rim=.25,dim=-.05,k=.74*k,both=0,side=-1,rag=.3)
    for z,t,d,a in sorted(it,key=lambda q:q[0]*mat):
        if t=='d':
            k=w2(a+d['d']*.5)
            if k<.03: continue
            pt=[]
            for q in np.linspace(0,1,7): x,y=diem(a+d['d']*q,min(1.03,d['h']+d['dh']*q),p,m); pt.append((XC+tv(p,d['h'])*m+(x-XC-tv(p,d['h'])*m)*d['r'],YB-(YB-y)*1.0 if hc==1 else YB-(YB-y)*hc))
            cols=(VANG,LONG if mat>0 else SAU,MUCL)[d['l']]; W=d['w']*(m**.6)
            kw=dict(cols=cols,pw=((1.0,.85),(1.0,.62),(.9,.8))[d['l']],fray=(.85,1.25,1.0)[d['l']],slit=(.22,.36,.18)[d['l']],rim=(.45,.55,.45)[d['l']],dim=(-.10 if d['l']==0 else 0.)+(.16 if mat<0 else 0.),both=1 if d['l']!=1 else 0,side=-1,er=min(.97,er),k=k*(.97 if mat>0 else .85))
            net(F,pt,W,d['s'],**kw)
        else:
            k=w2(a)
            if k<.03: continue
            r=Rh(d['h'],m)*d['r']*(1+bay*(.5+d['lat'])); cx=XC+tv(p,d['h'])*m; x=cx+r*math.cos(a); y=YB-d['h']*HT*hc+.27*r*math.sin(a); tx,ty=-math.sin(a),.27*math.cos(a); f=math.hypot(tx,ty); an=math.atan2(ty,tx)+d['t']; g=d['l']*(.42+.58*f)
            dan(F,d['f'],x,y,an,g*(1+.25*bay),d['lat']*(.75+.25*f),k=k*max(0,1-er*1.02),sang=(1.0 if mat>0 else .50)*(.56+.42*abs(math.sin(a))**.8+.16*d['h'])*d['q'])
    return F
N=12
BUNG=[(1.02,.99,.0,.04),(1.24,.92,.04,.12),(1.46,.83,.12,.24),(1.66,.74,.23,.38),(1.82,.65,.36,.54),(1.93,.57,.50,.70),(2.01,.50,.64,.86),(2.07,.45,.78,1.0),(2.11,.41,.90,1.12)]
def vet(i,seed):
    """vết gió cắt ngang một địch: vài lưỡi lửa mảnh lao theo chiều quay, xen mực tối, rồi rách"""
    F=Khung(); a=i/5; R=np.random.RandomState(seed)
    for j in range(15):
        y=R.uniform(-34,34); l=R.uniform(100,190)*(1.15-abs(y)/70); x=R.uniform(-22,22)-46*a; c=R.uniform(-9,9); t=(VANG,LONG,MUCL)[(0,1,2,1)[j%4]]; W=R.uniform(1.2,4.2)*(1-.55*a)*(1.12-abs(y)/38)
        net(F,[(195+x+l*(.5-q),402+y+c*math.sin(q*3.1)+5*(q-.5)*(1 if j%2 else -1)) for q in (0,.33,.66,1)],W,j+3,cols=t,pw=(1.6,1.9),fray=.8,slit=.2,both=1,side=-1,u1=min(1,.45+1.3*(a+.12)),u0=max(0,a*1.1-.35),er=max(0,a-.35)**1.2,dim=-.12)
    return F
if __name__=='__main__':
    import subprocess; RA=sys.argv[1] if len(sys.argv)>1 else '.'; os.makedirs(RA,exist_ok=True)
    if len(sys.argv)>2:            # chạy lại chính mình trên trang rộng cho nhịp bung, hai mép tan dần chứ không cắt cụt
        me=(ss(376,300,np.abs(GX-XC)))[...,None]; L=[]
        for i,(m,hc,er,by) in enumerate(BUNG): F=loc((i*1.15/N)%1,1,m=m,hc=hc,er=er,bay=by,F=loc((i*1.15/N)%1,-1,m=m,hc=hc,er=er,bay=by)); F.o*=me; L.append(u8(F))
        np.save(os.path.join(RA,'bung.npy'),np.stack(L)); sys.exit()
    sau=[u8(loc(i/N,-1)) for i in range(N)]; tr=[u8(loc(i/N,1)) for i in range(N)]
    subprocess.run([sys.executable,os.path.abspath(__file__),RA,'bung'],env={**os.environ,'TRANG':'760,1010,185'},check=True); bg=np.load(os.path.join(RA,'bung.npy')); os.remove(os.path.join(RA,'bung.npy'))
    vt=[]
    for i in range(5): F=vet(i,4); vt.append(sach(u8(F)[int(442*K)-90:int(442*K)+90,int(235*K)-150:int(235*K)+150]))
    lv=[]
    for i in (0,2,3):
        g=cv2.resize(longvu_goc(i,W=240,L=640),(640,240)); al=g[...,3:]; lv.append(sach(np.dstack([np.clip(g[...,:3]/np.maximum(al,1e-3),0,255),al*255])))
    np.savez_compressed(os.path.join(RA,'loc.npz'),sau=np.stack(sau),tr=np.stack(tr),bg=bg,vt=np.stack(vt),lv=np.stack(lv)); print('xong',RA)
