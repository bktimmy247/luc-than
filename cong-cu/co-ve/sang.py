"""sang.py: bộ cọ ÁNH SÁNG (không vật liệu). Mọi thứ là năng lượng cộng dồn vào khung số thực rồi mới đổi ra màu,
nên lõi tự sáng, mép tự loãng, chồng nhau thì rực lên, chỗ mỏng nhìn xuyên được. Không viền tối, không tô bóng."""
import numpy as np, cv2, math
from numba import njit, prange
WB,HB,B=470,884,40; K=2.; W_,H_=int(WB*K),int(HB*K)
HO=np.array([1.,.42,.07],np.float32)   # hổ phách sâu: thân loãng, khói
CAM=np.array([1.,.60,.11],np.float32) # cam vàng
VA=np.array([1.,.71,.17],np.float32)   # vàng
NH=np.array([1.,.80,.34],np.float32)   # vàng nhạt: lõi
LU=np.array([.80,.86,.16],np.float32)  # vàng chanh của ulti cũ
SO=np.array([1.,.16,.05],np.float32)   # son
def L(): return np.zeros((H_,W_,3),np.float32)
def ra(E,k=1.,tran=(1.,.93,.60)):
    """năng lượng -> ảnh premultiplied có alpha: 1-exp(-E), trần màu là vàng nhạt nên không bao giờ thành trắng"""
    c=(1-np.exp(-E*k))*np.array(tran,np.float32); a=c.max(-1); m=np.maximum(a,1e-4)[...,None]
    return np.dstack([np.clip(c/m*255,0,255),np.clip(a*255,0,255)])
@njit(parallel=False,fastmath=True,cache=True)
def _vet(E,P,W,I,cr,cg,cb,qu,B,K):
    """dây các đoạn: P (n,2) css, W nửa bề rộng css, I cường độ tại từng điểm. Lõi gauss + quầng rộng yếu, không có mép"""
    H,Wd,_=E.shape; n=P.shape[0]; wm=0.
    for i in range(n): wm=max(wm,W[i])
    R=wm*(6. if qu>0 else 2.6)+.8; x0=1e9;x1=-1e9;y0=1e9;y1=-1e9
    for i in range(n): x0=min(x0,P[i,0]);x1=max(x1,P[i,0]);y0=min(y0,P[i,1]);y1=max(y1,P[i,1])
    X0=max(0,int((x0-R+B)*K));X1=min(Wd,int((x1+R+B)*K)+1);Y0=max(0,int((y0-R+B)*K));Y1=min(H,int((y1+R+B)*K)+1)
    for y in range(Y0,Y1):
        py=(y+.5)/K-B
        for x in range(X0,X1):
            px=(x+.5)/K-B; best=0.
            for i in range(n-1):
                ax=P[i,0];ay=P[i,1];dx=P[i+1,0]-ax;dy=P[i+1,1]-ay; l=dx*dx+dy*dy+1e-9; t=((px-ax)*dx+(py-ay)*dy)/l
                t=0. if t<0 else (1. if t>1 else t); d2=(px-ax-dx*t)**2+(py-ay-dy*t)**2; w=W[i]+(W[i+1]-W[i])*t+.12; q=I[i]+(I[i+1]-I[i])*t
                if d2>R*R: continue
                v=q*(math.exp(-d2/(w*w))+qu*math.exp(-math.sqrt(d2)/(w*1.7)))
                if v>best: best=v
            if best>1e-4: E[y,x,0]+=best*cr;E[y,x,1]+=best*cg;E[y,x,2]+=best*cb
def vet(E,P,w,I,c=VA,dau=.75,qu=.10,nhon=1.,vo=None):
    """nét sáng: sáng nhất ở `dau` (0..1), hai đầu tan. vo: RandomState làm sáng tối đứt quãng dọc nét"""
    P=np.asarray(P,np.float32); n=len(P); u=np.linspace(0,1,n); e=np.where(u<dau,(u/max(dau,1e-3))**(1.6*nhon),((1-u)/max(1-dau,1e-3))**.8); e=np.clip(e,0,1).astype(np.float32)
    J=I*e
    if vo is not None: J=J*np.interp(u,np.linspace(0,1,max(4,n//2)),vo.uniform(.35,1.25,max(4,n//2)))
    _vet(E,P,(w*(.25+.75*e)).astype(np.float32),J.astype(np.float32),float(c[0]),float(c[1]),float(c[2]),float(qu),B,K)
@njit(fastmath=True,cache=True)
def _hat(E,X,Y,Rr,I,C,B,K):
    H,W,_=E.shape
    for i in range(X.shape[0]):
        r=Rr[i]*K; R=int(r*3)+2; cx=(X[i]+B)*K;cy=(Y[i]+B)*K
        for y in range(max(0,int(cy)-R),min(H,int(cy)+R+1)):
            for x in range(max(0,int(cx)-R),min(W,int(cx)+R+1)):
                v=I[i]*math.exp(-((x+.5-cx)**2+(y+.5-cy)**2)/(r*r+.15))
                if v>1e-3:
                    for q in range(3): E[y,x,q]+=v*C[i,q]
def bui(E,X,Y,r,I,C): _hat(E,*[np.asarray(a,np.float32) for a in (X,Y,r,I,C)],B,K)
GY,GX=np.mgrid[0:H_,0:W_].astype(np.float32); GX=(GX+.5)/K-B; GY=(GY+.5)/K-B
def nhieu(h,w,s,seed,o=5,g=.5,ax=1.,ay=1.):
    """fbm 0..1, s = cỡ đốm lớn nhất (px)"""
    R=np.random.RandomState(seed); r=0;a=1.;t=0
    for _ in range(o):
        gh,gw=max(2,int(h/(s*ay))+3),max(2,int(w/(s*ax))+3); r=r+a*cv2.resize(R.rand(gh,gw).astype(np.float32),(w,h),interpolation=cv2.INTER_CUBIC); t+=a; a*=g; s=max(2,s*.5)
    r=r/t; return np.clip((r-r.min())/(r.max()-r.min()),0,1)
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def tia(E,x,y,R0,seed,I=1.,c=CAM,n=90,p=5.,goc=None,sq=1.,trong=.05):
    """chùm sáng toả tâm (như ánh sáng lọt qua bụi): nhiễu theo góc, mềm hai bên, loãng dần theo xa"""
    dx,dy=GX-x,(GY-y)/sq; r=np.hypot(dx,dy)/R0; a=np.arctan2(dy,dx); RS=np.random.RandomState(seed)
    m=2048; v=np.zeros(m,np.float32)
    for q,w in ((n,1.),(n*3,.6),(n*8,.35)):
        z=RS.rand(q); v+=w*np.interp(np.arange(m)/m*q,np.arange(q+1),np.append(z,z[0])).astype(np.float32)
    v/=1.95; ln=RS.rand(41); ln[-1]=ln[0]
    ph=(a/(2*np.pi)%1)*(m-1); g=cv2.remap(v[None].astype(np.float32),ph.astype(np.float32),np.zeros_like(ph,np.float32),cv2.INTER_LINEAR)
    tl=np.interp((a/(2*np.pi)%1).ravel(),np.linspace(0,1,41),.45+.75*ln).reshape(a.shape).astype(np.float32)
    f=np.exp(-(r/tl)**1.5*2.2)*ss(trong,trong+.18,r); w=g**p*f*I
    if goc is not None: w=w*goc(a,r)
    E+=w[...,None]*c
def vong(E,x,y,rx,ry,w,I,seed,c=VA,rot=0.,do=.5,qu=.1):
    """vành sáng mảnh đứt quãng: cường độ theo góc là nhiễu, có chỗ tắt hẳn"""
    R=np.random.RandomState(seed); n=220; z=R.rand(13); z[-1]=z[0]; e=np.interp(np.linspace(0,1,n),np.linspace(0,1,13),z); z2=R.rand(61); z2[-1]=z2[0]; e=ss(do-.25,do+.35,e*.75+.25*np.interp(np.linspace(0,1,n),np.linspace(0,1,61),z2))
    a=np.linspace(0,2*np.pi,n)+rot; j=1+.012*np.interp(np.linspace(0,1,n),np.linspace(0,1,61),z2)
    _vet(E,np.stack([x+rx*j*np.cos(a),y+ry*j*np.sin(a)],1).astype(np.float32),(w*(.35+.65*e)).astype(np.float32),(I*e).astype(np.float32),float(c[0]),float(c[1]),float(c[2]),float(qu),B,K)
_A={}
def cu(k,x0=0,x1=760,ga=1.55):
    """khung ulti cũ (đã phóng nét) thành năng lượng: giữ đúng nét của bản cũ, khử phần đục, đổi về dải số thực"""
    if (k,x0) in _A: return _A[(k,x0)]
    a=np.load(f'/tmp/up/cu/{k}.npy').astype(np.float32)[:,x0:x1]/255; lu=a.max(-1); e=-np.log(1-np.clip(a,0,.965)); e=e*(np.clip(lu,0,1)**ga)[...,None]; _A[(k,x0)]=e; return e
def dan(E,e,cx,cy,x,y,s,rot=0.,sq=1.,I=1.,c=None,mat=None,bl=0.):
    """đặt ảnh năng lượng e (tâm cx,cy px) vào (x,y) css, s = css/px, sq ép dẹt theo phối cảnh sàn"""
    if bl: e=cv2.GaussianBlur(e,(0,0),bl)
    if c is not None: e=e.max(-1,keepdims=True)*c
    co,si=math.cos(rot)*s*K,math.sin(rot)*s*K; M=np.float32([[co,-si,0],[si*sq,co*sq,0]]); M[0,2]=(x+B)*K-M[0,0]*cx-M[0,1]*cy; M[1,2]=(y+B)*K-M[1,0]*cx-M[1,1]*cy
    o=cv2.warpAffine(e,M,(W_,H_),flags=cv2.INTER_AREA if s*K<.6 else cv2.INTER_CUBIC,borderValue=0); o=np.clip(o,0,None)
    E+=(o if mat is None else o*mat[...,None])*I
def quang(E,rs=(3,9,26,70),ws=(.30,.26,.24,.20),c=(1.,.55,.16)):
    """quầng: ánh sáng loang ra không khí"""
    s=cv2.resize(np.minimum(E,3.),(W_//4,H_//4),interpolation=cv2.INTER_AREA); r=0
    for q,w in zip(rs,ws): r=r+w*cv2.GaussianBlur(s,(0,0),q*K/4)
    return cv2.resize(r,(W_,H_),interpolation=cv2.INTER_CUBIC)*np.array(c,np.float32)
def khoi(E,x,y,rx,ry,seed,I=1.,c=HO,s=150,do=.42,xoay=0.):
    """khói sáng: fbm bẻ cong bởi fbm khác, mép rách, trong suốt"""
    n1=nhieu(H_,W_,s*K,seed); n2=nhieu(H_,W_,s*K,seed+1); mx=(np.arange(W_)[None]+(n1-.5)*170*K/2).astype(np.float32); my=(np.arange(H_)[:,None]+(n2-.5)*170*K/2).astype(np.float32)
    f=cv2.remap(nhieu(H_,W_,s*K*.6,seed+2,6,.56),np.broadcast_to(mx,(H_,W_)).copy(),np.broadcast_to(my,(H_,W_)).copy(),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
    d=np.hypot((GX-x)/rx,(GY-y)/ry); m=np.exp(-(d**2)*1.4); w=ss(do,do+.45,f*(.55+.6*m))*m; E+=(w*I)[...,None]*c
def nuoc(E,x,y,rx,ry,seed,I=1.,c=VA,s=70):
    """sàn loang ánh sáng: gân sáng cong khép (như đáy nước), nằm theo phối cảnh sàn"""
    h=int(H_*2.4); n1=nhieu(h,W_,s*K,seed,3); n2=nhieu(h,W_,s*K,seed+1,3); a=np.abs(n1-.5)*2; b=np.abs(n2-.5)*2; v=np.exp(-(a/.045)**1.2)+.7*np.exp(-(b/.03)**1.2)+.20*np.exp(-(a/.22)**2)
    v=cv2.resize(v.astype(np.float32),(W_,H_),interpolation=cv2.INTER_AREA); d=np.hypot((GX-x)/rx,(GY-y)/ry); m=ss(1.05,.25,d)*(.35+.65*nhieu(H_,W_,130*K,seed+5,3)); E+=(v*m*I)[...,None]*c+(m*I*.16)[...,None]*HO
def xoe(E0,x,y,dai=.55,n=46,seed=1,go=(140,2.2),giu=.0):
    """kéo sáng toả tâm: mọi nét sáng trong E0 bị xé ra ngoài thành tia, dài ngắn theo góc. Đây là cú nổ: trận tan thành tia chứ không mọc gai"""
    N=2048; M=1100; Rm=560*K; ln=math.log(Rm/12); f=cv2.WARP_POLAR_LOG+cv2.INTER_LINEAR+cv2.WARP_FILL_OUTLIERS; c=((x+B)*K,(y+B)*K)
    p=cv2.warpPolar(E0,(M,N),c,Rm,f); R=np.random.RandomState(seed); g=np.zeros(N,np.float32)
    for q,w in ((go[0],1.),(go[0]*4,.7),(23,.8)): z=R.rand(q); g+=w*np.interp(np.arange(N)/N*q,np.arange(q+1),np.append(z,z[0])).astype(np.float32)
    g=(g/g.max())**go[1]; a=np.zeros_like(p); L_=np.log(1+dai)/np.log(Rm)*M
    for i in range(n):
        u=i/(n-1); s=int(L_*u*1.0); d=np.exp(-u*3.2/np.maximum(g*1.5,.06))[:,None,None]; a[:,s:]+=(p[:,:M-s] if s else p)*d
    a/=n*.30; return np.clip(cv2.warpPolar(a,(W_,H_),c,Rm,f+cv2.WARP_INVERSE_MAP),0,None)
def xusang(E,x,y,r,sq,g,I,R,hx=0,hy=0):
    """đồng xu nhìn bằng ánh sáng: vành sáng gãy, lỗ vuông, lòng loãng, có vệt bay phía sau"""
    a=np.linspace(0,2*np.pi,26); co,si=math.cos(g),math.sin(g); p=R.uniform(0,6.28); e=(.25+.75*np.clip(np.cos(a-p),0,1)**1.5).astype(np.float32)
    M=lambda u,v:np.stack([x+co*u*r-si*v*r*sq,y+si*u*r+co*v*r*sq],1).astype(np.float32)
    _vet(E,M(np.cos(a),np.sin(a)),np.full(26,r*.13+.12,np.float32),e*I,1.,.70,.20,.10,B,K); q=np.array([(-.3,-.3),(.3,-.3),(.3,.3),(-.3,.3),(-.3,-.3)]); _vet(E,M(q[:,0],q[:,1]),np.full(5,.18,np.float32),np.full(5,I*.45,np.float32),1.,.60,.14,0.,B,K)
    bui(E,[x],[y],[r*.62],[I*.22],[CAM])
    if hx or hy: vet(E,[(x-hx*u,y-hy*u) for u in np.linspace(1,0,8)],r*.45,I*.30,CAM,dau=.9,qu=.05)
def xusang(E,x,y,r,sq,g,I,R,hx=0,hy=0):
    """đồng xu bắt sáng: lòng loãng, nửa vành rực, lỗ vuông tối, vệt nhoè theo hướng bay"""
    n=int(r*K*1.3)+3; cx,cy=int((x+B)*K),int((y+B)*K)
    if cx-n<0 or cy-n<0 or cx+n>=W_ or cy+n>=H_: return
    if hx or hy: vet(E,[(x-hx*u,y-hy*u) for u in np.linspace(1,0,8)],r*.5,I*.28,CAM,dau=.9,qu=.05)
    v,u=np.mgrid[-n:n+1,-n:n+1].astype(np.float32)/(K*r); co,si=math.cos(g),math.sin(g); a,b=u*co+v*si,(-u*si+v*co)/sq; d=np.hypot(a,b); s=1/(K*r); q=np.maximum(np.abs(a),np.abs(b)); p=R.uniform(-2.6,-.5); l=.5+.5*np.cos(np.arctan2(b,a)-p)
    m=ss(1.+s,1.-s,d)*ss(.27-s,.27+s,q); e=m*(.35+.55*l*(1-d*.4))+np.exp(-((d-.86)/.13)**2)*l**2*1.6; S=(slice(cy-n,cy+n+1),slice(cx-n,cx+n+1)); E[S]=E[S]*(1-.75*m[...,None])+(e*I*.75)[...,None]*VA
