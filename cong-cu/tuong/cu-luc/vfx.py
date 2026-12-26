# Dựng hiệu ứng đất của Cự Lực Đô Vật từ clip nền ĐEN (vfx-ulti-1280, cỡ gốc). Dùng: python3 vfx.py [tên…]
# Giữ màu vẽ của clip (nâu đất, vàng cam), độ sáng làm độ đục; đỉnh sáng dừng ở vàng ấm, không điểm nào trắng.
import sys,json,hashlib,os,numpy as np
from pathlib import Path
from PIL import Image
from scipy import ndimage as nd
import cv2
cv2.setNumThreads(1)
SRC=Path('/root/cl/src/vfx-ulti-1280'); OUT=Path('/root/cl/vfxout'); OUT.mkdir(exist_ok=True); Path('/root/cl/v').mkdir(exist_ok=True); W_=set(sys.argv[1:]); want=lambda k:not W_ or k in W_
sm=lambda x:np.clip(x,0,1)**2*(3-2*np.clip(x,0,1))
S0=np.asarray(Image.open(SRC/'050.png').convert('RGB')).astype(np.float32); STAR=np.zeros(S0.shape[:2],np.float32); STAR[560:642,1118:1202]=nd.gaussian_filter(S0.max(-1),.6)[560:642,1118:1202]; STAR[STAR<5]=0
def raw(i):
    """bỏ dấu sao Google: nó là màn trắng độ đục đều, nên trừ ngược ra được đúng tranh bên dưới"""
    a=np.asarray(Image.open(SRC/f'{i:03d}.png').convert('RGB')).astype(np.float32).copy(); al=np.clip(STAR/255,0,.6)[...,None]; a=np.where(al>0,(a-255*al)/(1-al),a); return np.clip(a,0,255)
CAP=np.array([255,214,126],np.float32)
def lit(a,k=120,gain=1.0,floor=7):
    """độ sáng -> độ đục; màu trả về đúng sắc của nét vẽ, đậm hơn một chút"""
    L=np.clip(a.max(-1)-floor,0,255); al=np.clip(L/k,0,1)**.86*gain; c=np.clip(a/np.maximum(np.clip(al,.18,1),1e-3)[...,None],0,255)
    c=np.minimum(c,CAP); m=c.mean(-1,keepdims=True); c=np.clip(m+(c-m)*1.08,0,CAP); al=np.clip(al,0,1); al[al<.02]=0; return np.dstack([c,al*255])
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
    A=np.clip(q[...,3:],0,255); q[...,:3]=np.where(A>1,q[...,:3]/np.maximum(A/255,1e-3),0); q[...,3:]=A; q=np.clip(q,0,255); q[...,:3]=np.minimum(q[...,:3],CAP); return q
def crisp(f,k=.45): return rs(f,f.shape[1],f.shape[0],k)
def over(a,b):
    A=a[...,3:]/255;B=b[...,3:]/255;o=A+B*(1-A); return np.dstack([(a[...,:3]*A+b[...,:3]*B*(1-A))/np.maximum(o,1e-3),o*255])
def under(f,k=.6,r=2.4,dy=1):   # bóng nâu đen mỏng sau nét, để đọc được trên sân sáng
    a=cv2.GaussianBlur(f[...,3],(0,0),r)*k*1.6; a=np.roll(np.clip(a,0,150),dy,0); d=np.dstack([np.full_like(a,34),np.full_like(a,16),np.full_like(a,8),a]); return over(f,d)
P={}
def rec(k,C,w,h,ms,pivot,foot,role,L,extra):
    P[k]=dict(frames=len(C),cellW=w,cellH=h,frameMs=ms,blend='source-over',pivot=pivot,foot=foot,role=role,keying='độ sáng trên nền đen làm độ đục, giữ màu nét vẽ, trừ dấu sao',**extra)
def sheet(C,cols,rows): 
    h,w=C[0].shape[:2]; A=np.zeros((rows*h,cols*w,4),np.uint8)
    for i,c in enumerate(C): A[i//cols*h:i//cols*h+h,i%cols*w:i%cols*w+w]=np.round(c)
    assert A.nbytes<=12*2**20 and max(A.shape[:2])<=4096,A.shape; return A
def put(k,A,q,tag=''):
    t=OUT/f't{os.getpid()}.webp'; Image.fromarray(A).save(t,quality=q,method=5,alpha_quality=94); b=t.read_bytes(); s=hashlib.sha256(b).hexdigest(); n=f'{k}{tag}-{s[:8]}.webp'; os.rename(t,OUT/n)
    Z=np.array([74,70,66],np.float32); a=A[...,3:]/255; Image.fromarray((A[...,:3]*a+Z*(1-a)).astype(np.uint8)).save(f'/root/cl/v/{k}{tag}.jpg',quality=88); wh=int(((A[...,:3].min(-1)>200)&(A[...,3]>200)).sum()); print(k+tag,A.shape,round(A.nbytes/2**20,1),'MiB',len(b)//1024,'KB gần trắng',wh); return n,s,len(b)
def save(k,C,cols,ms,pivot,foot,role,q=90):
    for f in OUT.glob(k+'-*.webp'): f.unlink()
    h,w=C[0].shape[:2]; rows=-(-len(C)//cols); n,s,b=put(k,sheet(C,cols,rows),q); rec(k,C,w,h,ms,pivot,foot,role,None,dict(file=n,cols=cols,rows=rows,atlasWidth=cols*w,atlasHeight=rows*h,sha256=s,bytes=b))
def pages(k,C,cols,rows,ms,pivot,foot,role,q=86):
    for f in OUT.glob(k+'-*.webp'): f.unlink()
    h,w=C[0].shape[:2]; N=cols*rows; L=[]
    for p in range(0,len(C),N): n,s,b=put(k,sheet(C[p:p+N],cols,rows),q,f'-{p//N}'); L.append(dict(file=n,cols=cols,rows=rows,frames=len(C[p:p+N]),atlasWidth=cols*w,atlasHeight=rows*h,sha256=s,bytes=b))
    rec(k,C,w,h,ms,pivot,foot,role,None,dict(pageFrames=N,pages=L))
mask=lambda f,fn:(f.__setitem__((...,3),f[...,3]*fn(*np.mgrid[0:f.shape[0],0:f.shape[1]].astype(np.float32))),f)[1]
if want('ult-loc'):   # lốc đất cuốn quanh người (0-7), rồi thắt lại vọt lên thành vòi (8-11)
    X0,Y0,W0,H0=100,0,1088,704; C=[]
    for i in (0,4,8,12,16,20,24,28,32,36,40,44):
        f=crisp(lit(raw(i),118 if i<40 else 100,1.0)); C.append(under(fade(f[Y0:Y0+H0,X0:X0+W0],l=26,r=26,t=70 if i>30 else 8,b=20),.5,3.6,2))
    pages('vfx-ult-loc',C,2,2,45,632-X0,400-Y0,'lốc đất quay quanh người rồi vọt lên thành vòi')
if want('ult-roi'):   # kẻ nặng nhất rơi xuống: đất bung, rồi vành bụi cuộn tròn quanh đống người
    X0,Y0,W0,H0=520,96,760,624; C=[]
    for i in (65,67,69,72,75,78,82,86,90,94):
        f=lit(raw(i),112); x9,w9=(650,120) if i<72 else (520,170); f=mask(f,lambda y,x:1-(1-sm((x-x9)/w9))*sm((612-y)/70)*sm((y-(250 if i<72 else 0))/60+(i>=72)))   # ba cú rơi trước ở góc trái trên
        f=mask(f,lambda y,x:sm(((x-940)/372)**2*-1+1.0+np.clip((560-y)/200,0,.5)) if i<82 else sm(1.35-np.hypot((x-940)/330,(y-590)/250)))
        C.append(under(fade(crisp(f)[Y0:Y0+H0,X0:X0+W0],l=60,r=44,t=60,b=26),.4,3.6,2))
    pages('vfx-ult-roi',C,2,3,50,940-X0,604-Y0,'đất bung rồi vành bụi cuộn quanh đống người')
def star(i,cx,cy,w,h,rx,ry,k=112): f=lit(raw(i),k); y0,x0=int(cy-h*.78),int(cx-w/2); f=mask(f,lambda y,x:sm((1.12-np.hypot((x-cx)/rx,(y-cy)/ry*np.where(y>cy,1.6,1)))/.3)); g=np.zeros((h,w,4),np.float32); a,b=max(0,y0),min(720,y0+h); c,d=max(0,x0),min(1280,x0+w); g[a-y0:b-y0,c-x0:d-x0]=f[a:b,c:d]; return g
if want('vet'):   # vệt lửa đất kéo theo người đang rơi hoặc đang bay: đầu nhọn chúc xuống
    C=[]
    for i,x0,y0,y1 in ((52,880,0,506),(63,2*(1115-640)-140,0,506)):
        f=lit(raw(i),112); f=f[y0:y1,x0:x0+272]; f=mask(f,lambda y,x:sm((1.25-np.abs((x-136)/126))/.4)*(sm(y/120))); C.append(under(crisp(f),.5,3,1))
    C=C[:1]; save('vfx-vet',C,1,60,136,494,'vệt đất cháy kéo sau người đang bay',92)
if want('boc'):   # đất bật lên ở chỗ hai người đập vào nhau
    C=[]
    for i in (54,56,57):
        f=star(i,1006,606,620,520,300,330); f=mask(f,lambda y,x:1-(i>56)*sm((205-x)/50)*sm((282-y)/40)); f=mask(f,lambda y,x:sm((582-x)/70)); C.append(fade(f,l=30))
    for i in (72,75,82,86,90): f=star(i,944,592,760,520,330,270); C.append(fade(f[:,70:690],l=50,r=50,b=30))
    C=[under(rs(c,496,416,.4),.45,2.8,1) for c in C]; save('vfx-boc',C,4,54,248,330,'đất bật và bụi ở chỗ hai người đập vào nhau')
if P:
    f=OUT/'clips.json'; old=json.load(open(f)) if f.exists() else {}; old.update(P); json.dump(old,open(f,'w'),ensure_ascii=False,indent=1)
