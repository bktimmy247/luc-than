# Dựng hiệu ứng băng của Tuyết Vô Ngân từ clip hiệu ứng nền ĐEN (vfx-ulti). Dùng: python3 vfx.py [tên…]
# Độ sáng làm độ đục rồi nhuộm qua dải lam băng: không điểm nào trắng (chủ dự án cấm chớp trắng).
import sys,json,hashlib,os,numpy as np
from pathlib import Path
from PIL import Image
from scipy import ndimage as nd
import cv2
cv2.setNumThreads(1)
SRC=Path('@GOC@/src/vfx1280'); OUT=Path('@GOC@/vfxout'); OUT.mkdir(exist_ok=True); Path('@GOC@/v').mkdir(exist_ok=True); W_=set(sys.argv[1:]); want=lambda k:not W_ or k in W_
sm=lambda x:np.clip(x,0,1)**2*(3-2*np.clip(x,0,1))
CX,CY=651,366   # điểm giao các nét chém
def raw(i):
    a=np.asarray(Image.open(SRC/f'{i:03d}.png').convert('RGB')).astype(np.float32).copy()
    r=a[566:636,1124:1196]; L=r.max(-1); g=np.ptp(r,axis=-1); star=nd.gaussian_filter(nd.binary_dilation((L>58)&(g<26),iterations=2).astype(np.float32),2.2)   # dấu sao Google: xám, không ngả lam
    r*=1-np.clip(star*2.2,0,1)[...,None]
    if 20<=i<=38: a[:62,266:428]=0   # bông tuyết thứ hai lạc ở góc trên
    return a
RAMP=np.array([[10,26,74],[22,66,140],[54,132,204],[112,190,234],[168,222,244]],np.float32)
def lit(a,k=170,gain=1.1,g=.92,floor=6):
    L=np.clip(a.max(-1)-floor,0,255); t=np.clip(L/k,0,1)**g; al=np.clip(t*gain,0,1); q=np.clip(L/235,0,1)**.8*4; i=np.minimum(q.astype(int),3); w=(q-i)[...,None]; c=RAMP[i]*(1-w)+RAMP[i+1]*w
    src=np.clip(a/np.maximum(a.max(-1,keepdims=True),1)*255,0,255); c=c*.8+np.minimum(src*np.clip(L/200,.25,.92)[...,None],RAMP[-1])*.2; al[al<.02]=0; return np.dstack([c,al*255])
def box(f,x0,y0,x1,y1): return f[y0:y1,x0:x1].copy()
def fade(f,l=0,t=0,r=0,b=0):
    H,W=f.shape[:2]; m=np.ones((H,W),np.float32); X=np.arange(W); Y=np.arange(H)[:,None]
    if l: m*=sm(X/l)
    if r: m*=sm((W-1-X)/r)
    if t: m*=sm(Y/t)
    if b: m*=sm((H-1-Y)/b)
    f=f.copy(); f[...,3]*=m; return f
def rs(f,w,h,sharp=.4):
    p=f.copy(); a=p[...,3:]/255; p[...,:3]*=a; q=cv2.resize(p,(w,h),interpolation=cv2.INTER_LANCZOS4 if w>f.shape[1] else cv2.INTER_AREA)
    if sharp: q=q+(q-cv2.GaussianBlur(q,(0,0),1.1))*sharp
    A=np.clip(q[...,3:],0,255); q[...,:3]=np.where(A>1,q[...,:3]/np.maximum(A/255,1e-3),0); q[...,3:]=A; q=np.clip(q,0,255); q[...,:3]=np.minimum(q[...,:3],RAMP[-1]+6); return q
def dim(f,k): f=f.copy(); f[...,3]*=k; return f
def over(a,b):
    A=a[...,3:]/255;B=b[...,3:]/255;o=A+B*(1-A); return np.dstack([(a[...,:3]*A+b[...,:3]*B*(1-A))/np.maximum(o,1e-3),o*255])
def erode(f,k,seed=3,sg=None):
    H,W=f.shape[:2]; r=np.random.default_rng(seed); n=nd.gaussian_filter(r.random((H,W)),sg or 2.6*W/900); n=(n-n.min())/(n.max()-n.min()); f=f.copy(); f[...,3]*=np.clip((n-k)/.12+.5,0,1); return f
def under(f,k=.6,r=2.4,dy=1):   # bóng lam đen mỏng sau nét, để đọc được trên sân sáng
    a=cv2.GaussianBlur(f[...,3],(0,0),r)*k*1.6; a=np.roll(np.clip(a,0,150),dy,0); d=np.dstack([np.full_like(a,6),np.full_like(a,14),np.full_like(a,44),a]); return over(f,d)
P={}
def save(k,C,cols,ms,pivot,foot,role,q=90,blend='source-over'):
    h,w=C[0].shape[:2]; rows=-(-len(C)//cols); A=np.zeros((rows*h,cols*w,4),np.uint8)
    for i,c in enumerate(C): A[i//cols*h:i//cols*h+h,i%cols*w:i%cols*w+w]=np.round(c)
    mb=A.nbytes/2**20; assert max(A.shape[:2])<=4096,(k,A.shape)
    wh=(A[...,:3].min(-1)>200)&(A[...,3]>200); print(k,A.shape,round(mb,1),'MiB','điểm gần trắng',int(wh.sum()))
    for f in OUT.glob(k+'-????????.webp'): f.unlink()
    t=OUT/f't{os.getpid()}.webp'; Image.fromarray(A).save(t,quality=q,method=5,alpha_quality=95); b=t.read_bytes(); s=hashlib.sha256(b).hexdigest(); n=f'{k}-{s[:8]}.webp'; os.rename(t,OUT/n)
    P[k]=dict(file=n,frames=len(C),cols=cols,rows=rows,cellW=w,cellH=h,atlasWidth=cols*w,atlasHeight=rows*h,frameMs=ms,blend=blend,pivot=pivot,foot=foot,role=role,sha256=s,bytes=len(b),keying='độ sáng trên nền đen làm độ đục, nhuộm dải lam băng, bỏ dấu sao')
    Z=np.zeros_like(A[...,:3])+np.array([74,70,66],np.uint8); a=A[...,3:]/255; Image.fromarray((A[...,:3]*a+Z*(1-a)).astype(np.uint8)).resize((1400,int(1400*A.shape[0]/A.shape[1]))).save(f'@GOC@/v/{k}.jpg',quality=86)
# bốn nét chém nằm im ở khung 0: (đầu, cuối) theo điểm ảnh 720x405
Q=16/9
ST=[tuple((x*Q,y*Q) for x,y in p) for p in [((193,22),(574,372)),((523,20),(172,346)),((140,176),(470,352)),((556,70),(262,352))]]
R0=raw(0); R0[:46,586:712]=0
def rotband(a,p,q,W=996,H=114):
    (x0,y0),(x1,y1)=p,q; ang=np.degrees(np.arctan2(y1-y0,x1-x0)); M=cv2.getRotationMatrix2D(((x0+x1)/2,(y0+y1)/2),ang,1); M[:,2]+=(W/2-(x0+x1)/2,H/2-(y0+y1)/2); return np.clip(cv2.warpAffine(a,M,(W,H),flags=cv2.INTER_CUBIC),0,255)
def clean():
    """một nét chém sạch: nối đầu trái và đuôi phải của nét dài nhất, bỏ đoạn bị các nét khác cắt qua"""
    b=rotband(R0,*ST[0]); L=b[:,36:420]; R=b[:,608:974]; n=54; w=np.linspace(0,1,n)[None,:,None]; Y=np.arange(114)[:,None]
    cy=lambda z:(z.max(-1)*Y).sum()/z.max(-1).sum(); R=nd.shift(R,(cy(L[:,-n:])-cy(R[:,:n]),0,0),order=1); o=np.concatenate([L[:,:-n],L[:,-n:]*(1-w)+R[:,:n]*w,R[:,n:]],1)
    c=nd.gaussian_filter1d((o.max(-1)*Y).sum(0)/np.maximum(o.max(-1).sum(0),1),25); o*=np.clip((27-np.abs(Y-c[None]))/9,0,1)[...,None]; return np.pad(o,((0,0),(24,24),(0,0)))
SK=clean()
def place(p,q,flip=False,thick=1.0):
    h,w=SK.shape[:2]; a=SK[::-1] if flip else SK; L=np.hypot(q[0]-p[0],q[1]-p[1]); k=L/(w-48); u=((q[0]-p[0])/L,(q[1]-p[1])/L); v=(-u[1],u[0]); M=np.array([[u[0]*k,v[0]*k*thick,0],[u[1]*k,v[1]*k*thick,0]]); c=((p[0]+q[0])/2,(p[1]+q[1])/2); M[:,2]=(c[0]-M[0,0]*w/2-M[0,1]*h/2,c[1]-M[1,0]*w/2-M[1,1]*h/2); return np.clip(cv2.warpAffine(a.astype(np.float32),M,(1280,720),flags=cv2.INTER_AREA),0,255)
S4=[place(*ST[0]),place((320,604),(932,43),True),place(*ST[2],thick=.85)]
def prog(p,q): Y,X=np.mgrid[0:720,0:1280].astype(np.float32); L=np.hypot(q[0]-p[0],q[1]-p[1]); return ((X-p[0])*(q[0]-p[0])+(Y-p[1])*(q[1]-p[1]))/L/L
def strokes(ns,k=1.35):
    if len(ns)>3: return np.clip(R0*k,0,240)
    a=np.zeros_like(R0)
    for n in ns: a=np.maximum(a,S4[n])
    return np.clip(a*k,0,240)
def pages(k,C,cols,rows,ms,pivot,foot,role,q=84):   # clip lớn chia trang, mỗi trang dưới 12 MiB
    h,w=C[0].shape[:2]; n=cols*rows; L=[]; bad=0
    for f in OUT.glob(k+'-*.webp'): f.unlink()
    for p in range(0,len(C),n):
        A=np.zeros((rows*h,cols*w,4),np.uint8)
        for i,c in enumerate(C[p:p+n]): A[i//cols*h:i//cols*h+h,i%cols*w:i%cols*w+w]=np.round(c)
        assert A.nbytes<=12*2**20; bad+=int(((A[...,:3].min(-1)>200)&(A[...,3]>200)).sum())
        t=OUT/f't{os.getpid()}.webp'; Image.fromarray(A).save(t,quality=q,method=5,alpha_quality=92); b=t.read_bytes(); sh=hashlib.sha256(b).hexdigest(); m=f'{k}-{p//n}-{sh[:8]}.webp'; os.rename(t,OUT/m)
        L.append(dict(file=m,cols=cols,rows=rows,frames=len(C[p:p+n]),atlasWidth=cols*w,atlasHeight=rows*h,sha256=sh,bytes=len(b)))
        Z=np.array([74,70,66],np.float32); a=A[...,3:]/255; Image.fromarray((A[...,:3]*a+Z*(1-a)).astype(np.uint8)).save(f'@GOC@/v/{k}-{p//n}.jpg',quality=88)
    P[k]=dict(frames=len(C),cellW=w,cellH=h,frameMs=ms,blend='source-over',pageFrames=n,pivot=pivot,foot=foot,role=role,pages=L,keying='độ sáng trên nền đen làm độ đục, nhuộm dải lam băng, bỏ dấu sao'); print(k,len(C),(w,h),len(L),'trang',sum(x['bytes'] for x in L)//1024,'KB; gần trắng',bad)
BX=(224,7,1077,693)   # khung cắt của vết trên người
if want('scar'):   # vết tuyết nằm trên người địch: 1, 2 rồi 3 nét; mỗi số vết hai khung cho ánh lam thở nhẹ
    C=[]
    for ns in ((0,),(0,1),(0,1,2)):
        for g in (1.25,1.6): C.append(under(rs(box(lit(strokes(ns,g),150,1.15),*BX),320,257,.5),.75,2.6,1))
    save('vfx-scar',C,3,520,160,129,'vết tuyết chưa mở, nằm im trên người địch',94)
if want('basic'):   # một nét chém mảnh hiện ra, để lại trên người rồi tan thành bụi băng
    C=[]; s,u=S4[0],prog(*ST[0])
    for j,(e,er) in enumerate(((.35,0),(.75,0),(1.1,0),(1.1,0),(1.1,.36),(1.1,.5),(1.1,.62),(1.1,.74))):
        m=np.clip((e-u)/.10,0,1)*np.clip((u-(e-1.05))/.2,0,1) if j<2 else 1; a=np.clip(s*1.9,0,245)*(m[...,None] if j<2 else 1)
        c=raw((74,74,77,77,80,83,87,91)[j]); Y,X=np.mgrid[0:720,0:1280]; r=np.hypot((X-CX)/338,(Y-CY)/267); c=c*np.clip(1.25-r,0,1)[...,None]*(j>=2)*.95
        C.append(under(rs(fade(box(over(erode(lit(a,130,1.2),er) if er else lit(a,130,1.2),lit(c,150,1)),*BX),l=18,r=18,t=14,b=14),520,418,.4),.45,2.6,1))
    save('vfx-basic',C,4,54,260,209,'nhát chém mảnh như sợi tóc, để lại vết rồi tan thành bụi băng')
if want('bloom'):   # vết mở: cành băng mọc bung rồi vỡ vụn
    C=[]
    for i in (31,35,39,43,45,47,51,55,59,65,71,77):
        a=raw(i); Y,X=np.mgrid[0:720,0:1280]; a=a*(1-.95*np.clip((Y-555)/107,0,1)*np.clip(1.1-(np.ptp(a,-1)/60),0,1))[...,None]; f=box(lit(a,165,1.1),225,0,1077,720); y,x=np.mgrid[0:720,0:852]; f[...,3]*=sm((1-np.hypot((x-426)/426,(y-366)/352)**1.6)/.3); C.append(under(rs(f,448,378,.4),.4,2.6,1))
    save('vfx-bloom',C,4,50,224,192,'vết tuyết mở: cành băng nhọn mọc bung rồi vỡ')
if want('flake'):
    a=raw(16); f=lit(box(a,608,110,700,199),120,1.25); C=[rs(f,132,128,.3)]
    save('vfx-flake',C,1,400,66,64,'một bông tuyết',95)
if want('ult-streak'):   # vệt lao xuyên: chính nét chém, kéo dài và đặt nằm ngang
    a=np.clip(SK*1.9,0,245)
    f=under(rs(lit(a,140,1.2),1280,128,.3),.5,3.4,1); save('vfx-ult-streak',[f,erode(f,.36,sg=(1.4,46)),erode(f,.5,sg=(1.4,46)),erode(f,.63,sg=(1.4,46))],1,70,640,64,'vệt lam sẫm lao xuyên mục tiêu',90)
if want('ult-ice'):   # một clip cho cả chuỗi: 0-3 nét chém nằm im, 4-11 băng mọc, 12-19 vỡ, 20-27 mảnh rơi; nguyên cỡ 1:1 của clip gốc
    X0,Y0,W0,H0=CX-544,0,1088,704; cut=lambda f:f[Y0:Y0+H0,X0:X0+W0]
    C=[under(cut(lit(strokes(ns,k),150,g)),.6,3.8,2) for ns,k,g in (((0,),1.5,1.15),((0,1),1.5,1.15),((0,1,2),1.5,1.15),((0,1,2,3),1.15,1.1))]
    for i in (29,31,33,35,37,39,41,43): C.append(under(fade(cut(lit(raw(i)*(1.0 if i<43 else .95),165,1.12)),t=14),.45,3.8,2))
    for i in (45,47,49,51,53,55,57,59,62,65,68,71,74,77,83,91):
        a=raw(i); f=lit(a,165,1.12); Y,X=np.mgrid[0:720,0:1280]; fog=np.clip((Y-515)/90,0,1)*np.clip(1.2-(np.ptp(a,-1)/55),0,1); f[...,3]*=1-.45*fog; C.append(fade(cut(f),l=110,r=110,t=18,b=80))
    pages('vfx-ult-ice',C,2,2,45,CX-X0,CY-Y0,'nét chém nằm im, băng mọc nhánh, vỡ vụn, mảnh rơi và sương lạnh')
if P:
    import fcntl; lk=open(OUT/'.lock','w'); fcntl.flock(lk,fcntl.LOCK_EX); f=OUT/'clips.json'; old=json.load(open(f)) if f.exists() else {}; old.update(P); [old.pop(x,None) for x in ('vfx-ult-cross','vfx-ult-open','vfx-ult-break','vfx-ult-fade')]; json.dump(old,open(f,'w'),ensure_ascii=False,indent=1)
