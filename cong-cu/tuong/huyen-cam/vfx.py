# Dựng hiệu ứng dây âm của Huyền Cầm Vô Mục từ ba clip hiệu ứng nền ĐEN. Dùng: python3 vfx.py [tên…]
# Nền đen: độ sáng chính là độ đục, nên vệt sáng vẫn trong và vẫn là ánh sáng khi vẽ lên sân; khói chàm mỏng hơn lửa.
import sys,json,hashlib,os,numpy as np
from pathlib import Path
from PIL import Image
from scipy import ndimage as nd
import cv2
cv2.setNumThreads(1)
SRC=Path('@GOC@/net'); OUT=Path('@GOC@/vfxout'); OUT.mkdir(exist_ok=True); W_=set(sys.argv[1:]); want=lambda k:not W_ or k in W_
K=1280/720   # toạ độ trong tệp này đo trên khung cũ 720x405; n_() đưa lên cỡ gốc 1280x720
n_=lambda v:int(round(v*K))
sm=lambda x:np.clip(x,0,1)**2*(3-2*np.clip(x,0,1))
def raw0(k,i): return np.asarray(Image.open(SRC/k/f'{i:03d}.png').convert('RGB')).astype(np.float32)
SX,SY,SW=n_(615),n_(300),n_(75); MX=n_(535)
S0=raw0('vfx-ulti-2',0)[SY:SY+SW,SX:SX+SW]; g=nd.gaussian_filter(np.where(np.ptp(S0,axis=-1)<16,S0.mean(-1),0),.9); STARG=np.where(g>8,g,0); STARM=nd.binary_dilation(STARG>0,iterations=4)   # dấu sao Google trên nền đen
def raw(k,i):
    a=raw0(k,i).copy(); a=cv2.bilateralFilter(a.clip(0,255).astype(np.uint8),5,12,1.8).astype(np.float32)   # bớt nhiễu nén của clip trước khi làm nét
    r=a[SY:SY+SW,SX:SX+SW]; al=np.clip(STARG/150,0,.8)[...,None]; q=np.clip((r-STARG[...,None])/(1-al*.55),0,255); q*=np.clip((np.ptp(q,axis=-1)-14)/14,0,1)[...,None]*STARM[...,None]+(~STARM)[...,None]; a[SY:SY+SW,SX:SX+SW]=q
    if k=='vfx-ulti-2' and i<=18: a[SY:SY+SW,SX:SX+SW]=a[SY:SY+SW,MX:MX+SW].copy()
    return a
def lit(a,k=205,smoke=.62,gain=1.12):
    """nền đen -> RGBA: ánh ấm giữ sáng, khói chàm mỏng; trần màu vàng nhạt, không có điểm trắng"""
    a=np.clip(a-5,0,255); L=a.max(-1); blue=np.clip((a[...,2]-a[...,0])/36,0,1); al=np.clip(L/k*gain,0,1); c=a/np.maximum(L/255*np.maximum(k/255,L/255)/np.maximum(L/255,1e-3),.02)[...,None]
    c=a/np.maximum(al,.02)[...,None]; c=np.clip(c,0,250); al=al*(1-blue*(1-smoke))
    c[...,2]=np.where(c[...,0]>c[...,2],np.minimum(c[...,2],c[...,0]*.62),c[...,2]); c[...,1]=np.where(c[...,0]>c[...,2],np.minimum(c[...,1],c[...,0]*.88),c[...,1])   # trần vàng nhạt
    c[...,:3]=np.where((blue>.4)[...,None],np.minimum(c,176),c); al[al<.02]=0; return np.dstack([c,al*255])
def warm(a): return np.clip((a[...,0]-a[...,2]*1.02-4)/26,0,1)
def box(f,x0,y0,x1,y1): return f[n_(y0):n_(y1),n_(x0):n_(x1)].copy()
def fade(f,l=0,t=0,r=0,b=0):
    H,W=f.shape[:2]; m=np.ones((H,W),np.float32); X=np.arange(W)/K; Y=np.arange(H)[:,None]/K
    if l: m*=sm(X/l)
    if r: m*=sm(((W-1)/K-X)/r)
    if t: m*=sm(Y/t)
    if b: m*=sm(((H-1)/K-Y)/b)
    f=f.copy(); f[...,3]*=m; return f
def rs(f,w,h,sharp=.5):
    p=f.copy(); a=p[...,3:]/255; p[...,:3]*=a; q=cv2.resize(p,(w,h),interpolation=cv2.INTER_LANCZOS4 if w>f.shape[1] else cv2.INTER_AREA)
    if sharp: q=q+(q-cv2.GaussianBlur(q,(0,0),1.2))*sharp
    A=np.clip(q[...,3:],0,255); q[...,:3]=np.where(A>1,q[...,:3]/np.maximum(A/255,1e-3),0); q[...,3:]=A; q=np.clip(q,0,255); wm=q[...,0]>q[...,2]; q[...,2]=np.where(wm,np.minimum(q[...,2],q[...,0]*.66),np.minimum(q[...,2],190)); return q   # làm nét xong vẫn không có điểm trắng
def dim(f,k): f=f.copy(); f[...,3]*=k; return f
def over(a,b):
    A=a[...,3:]/255;B=b[...,3:]/255;o=A+B*(1-A); return np.dstack([(a[...,:3]*A+b[...,:3]*B*(1-A))/np.maximum(o,1e-3),o*255])
def erode(f,k,seed=3):   # tan dần thành đốm theo nhiễu, không mờ đều
    H,W=f.shape[:2]; r=np.random.default_rng(seed); n=nd.gaussian_filter(r.random((H,W)),2.6*K); n=(n-n.min())/(n.max()-n.min()); f=f.copy(); f[...,3]*=np.clip((n-k)/.12+.5,0,1); return f
def under(f,k=.6,r=2.2,dy=2):   # bóng nâu mỏng sau nét sáng, để dây vẫn đọc được trên sân sáng
    a=cv2.GaussianBlur(f[...,3],(0,0),r)*k*1.6; a=np.roll(np.clip(a,0,150),dy,0); d=np.dstack([np.full_like(a,44),np.full_like(a,20),np.full_like(a,14),a]); return over(f,d)
P={}
def save(k,C,cols,ms,pivot,foot,role,q=88,blend='source-over',per=None):
    """per: số khung mỗi trang (trang tối đa 12 MiB khi giải nén)"""
    h,w=C[0].shape[:2]; per=per or len(C); pages=[]
    for f in OUT.glob(k+'-*.webp'):
        if f.name[len(k)+1:].split('-')[-1].split('.')[0].isalnum() and len(f.name)-len(k)<=18: f.unlink()
    for a0 in range(0,len(C),per):
        S=C[a0:a0+per]; co=min(cols,len(S)); rows=-(-len(S)//co); A=np.zeros((rows*h,co*w,4),np.uint8)
        for i,c in enumerate(S): A[i//co*h:i//co*h+h,i%co*w:i%co*w+w]=np.round(c)
        mb=A.nbytes/2**20; assert max(A.shape[:2])<=4096 and mb<=12,(k,A.shape,mb)
        A[A[...,3]<3]=0; wh=int(((A[...,:3].min(-1)>200)&(A[...,3]>200)).sum())
        t=OUT/f't{os.getpid()}.webp'; Image.fromarray(A).save(t,quality=q,method=6,alpha_quality=92); b=t.read_bytes(); s=hashlib.sha256(b).hexdigest(); n=f'{k}-{a0//per}-{s[:8]}.webp' if per<len(C) else f'{k}-{s[:8]}.webp'; os.rename(t,OUT/n)
        pages.append(dict(file=n,frames=len(S),cols=co,rows=rows,atlasWidth=co*w,atlasHeight=rows*h,sha256=s,bytes=len(b)))
        if wh: print('  điểm gần trắng',wh)
    p=pages[0]; P[k]=dict(frames=len(C),cellW=w,cellH=h,frameMs=ms,blend=blend,pivot=pivot,foot=foot,role=role,keying='độ sáng trên nền đen làm độ đục, bỏ dấu sao')
    P[k].update({x:p[x] for x in('file','cols','rows','atlasWidth','atlasHeight','sha256','bytes')})
    if len(pages)>1: P[k].update(bytes=sum(x['bytes'] for x in pages),pages=pages)
    kept=0
    for c in C:
        m=c[...,3]>=8; ys=np.where(m.any(1))[0]; xs=np.where(m.any(0))[0]; kept+=(ys[-1]-ys[0]+1)*(xs[-1]-xs[0]+1) if len(ys) else 0
    print(k,f'{w}x{h}x{len(C)}',len(pages),'trang',P[k]['bytes']//1024,'KB; 1 byte/điểm',round(kept/2**20,1),'MiB; RGBA',round(w*h*4*len(C)/2**20,1),flush=True)
    Z=np.array([30,34,46.]); j=C[len(C)*2//3]; a=j[...,3:]/255; Image.fromarray((j[...,:3]*a+Z*(1-a)).clip(0,255).astype(np.uint8)).save(f'@GOC@/v/{k}.jpg',quality=92)
U1,U2,AT='vfx-ulti-1','vfx-ulti-2','vfx-atk'; Path('@GOC@/v').mkdir(exist_ok=True)
def bend(img,fn,sub=5):
    """đẩy dây bằng sóng chạy: fn(X,Y,s) trả độ lệch dọc; lấy cực đại qua vài nhịp con để có vệt chuyển động"""
    H,W=img.shape[:2]; Y,X=np.mgrid[0:H,0:W].astype(np.float32); o=np.zeros_like(img)
    f=lambda t:cv2.remap(img,X,(Y-fn(X,Y,t)).astype(np.float32),cv2.INTER_CUBIC)
    for j in range(sub): t=j/(sub-1); o=np.maximum(o,f(t)*(.35+.65*t))   # đúng số vệt của bản đầu
    veil=np.zeros_like(img)
    for j in range(36): t=j/35; veil=np.maximum(veil,f(t)*(.05+.13*t))   # màn mỏng lấp giữa các vệt
    return np.maximum(cv2.GaussianBlur(o,(3,3),.5)*1.05,cv2.GaussianBlur(veil,(0,0),1.6))   # khử răng cưa của nét mảnh
if want('shot'):
    C=[]
    for i,fx in ((9,330),(12,397),(15,463),(18,520)):
        f=lit(raw(AT,i),190,.9); x0,x1=n_(fx-470),n_(fx-470)+n_(520); g=np.zeros((720,x1-x0,4),np.float32); a=max(0,x0); b=min(1280,x1); g[:,a-x0:b-x0]=f[:,a:b]; C.append(rs(fade(g[n_(40):n_(370)],l=150),672,427))
    save('vfx-shot',C,2,62,round(336*1.6),round(134*1.6),'lưỡi âm trăng khuyết bay, khói chàm và vòng âm theo sau')
if want('basic'):
    C=[]
    for i in (30,36,42,51,63,66,69,72,75,81,87,93):
        a=raw(AT,i)
        if i<40: Y,X=np.mgrid[0:720,0:1280]/K; d=np.abs(np.abs(X-463)-np.abs(Y-203)); a=a*np.clip(1.5-d/34,0,1)[...,None]
        C.append(rs(fade(box(lit(a,190,.95),258,0,668,405),l=24,r=24,t=16,b=16),480,474))
    save('vfx-basic',C,4,56,240,237,'hai nhát chéo khắc chữ X, khói chàm bung ở bốn đầu rồi vỡ thành mảnh đồng')
if want('note'):
    C=[]
    for i,fx in ((9,330),(12,397),(15,463),(18,520)):
        a=raw(AT,i); f=lit(a); f[...,3]*=warm(a); g=box(f,fx-190,30,fx+16,372); Y,X=np.mgrid[0:g.shape[0],0:g.shape[1]]/K; g[...,3]*=np.clip((np.hypot((X-20)/178,(Y-171)/165)-.62)/.12,0,1)*np.clip((1.06-np.hypot((X-20)/178,(Y-171)/165))/.03,0,1); g=np.pad(g,((0,0),(n_(68),n_(68)),(0,0))); C.append(under(rs(g,96,96,.6),.5,2.4,1))
    save('vfx-note',C,4,120,48,48,'một tiếng đàn đã đếm: mảnh trăng đồng nhỏ',94)
if want('pluck'):
    f=lit(raw(AT,0),150,1); f=box(f,140,20,420,385); f=fade(f,l=14); C=[]
    for z,a in ((.5,.9),(.66,1),(.80,.95),(.9,.75),(.97,.45),(1.02,.2)):
        w,h=int(140*1.6*z),int(183*1.6*z); q=rs(f,w,h,.4); c=np.zeros((304,250,4),np.float32); y,x=(304-h)//2,(250-w)//2; c[y:y+h,x:x+w]=q[:304,:250]; C.append(dim(c,a))
    save('vfx-pluck',C,3,58,125,152,'vòng âm lan ra khi dây rung theo đồng đội')
if want('ring'):
    C=[rs(fade(box(lit(raw(U2,i)),157,0,562,405),l=40,r=40,t=10,b=10),480,480) for i in (57,60,63,66,69,72,75,78,84,90)]
    save('vfx-ring',C,5,58,240,240,'dây tự ngân: vòng sáng đồng nở ra, tàn lửa và khói chàm')
if want('nick'):
    C=[]
    for i,e in ((87,0),(90,0),(93,0),(93,.36),(93,.5),(93,.64)):
        a=raw(U1,i); f=lit(a); f[...,3]*=warm(a); M=np.zeros((720,1280),np.uint8); cv2.fillPoly(M,[(np.array([(336,356),(300,330),(520,196),(690,120),(712,150),(560,262)])*K).round().astype(np.int32)],255); f[...,3]*=nd.gaussian_filter(M/255.,3*K); g=box(f,290,110,716,370); C.append(rs(erode(g,e) if e else g,460,281))
    save('vfx-nick',C,3,56,230,140,'một lưỡi âm chém chéo qua một địch',92)
if want('strings'):
    C=[under(rs(fade(lit(np.clip(cv2.dilate(raw(U2,i),np.ones((4,1)))*1.5,0,235),120,1,1.3),l=40,r=26),800,450,.45),.5,1.6,1) for i in (0,3,6,9,12,15)]
    # rung rất nhẹ như dây đang căng
    H,W=450,800; Y,X=np.mgrid[0:H,0:W].astype(np.float32); D=[]
    for j,c in enumerate(C): D.append(cv2.remap(c,X,Y-(np.sin(X/W*np.pi)*np.sin(j/6*2*np.pi+np.floor(Y/63.75)*1.7)*2).astype(np.float32),cv2.INTER_LINEAR))
    save('vfx-strings',D,2,90,400,225,'bảy dây căng qua sân địch, ở lại sau chiêu')
if want('string-cut'):
    base=np.maximum(raw(U2,0),raw(U2,6))*1.9; C=[]
    bl=[(18,.8),(21,1),(24,.95),(21,.8),(21,.5)]
    pr=nd.gaussian_filter1d(base.max(-1).mean(1),2.6); ys=[y for y in range(11,709) if pr[y]==pr[y-11:y+12].max() and pr[y]>pr.max()*.25]; print('dây ở',ys); assert len(ys)==7
    cut=[0]+[(p+q)//2 for p,q in zip(ys,ys[1:])]+[720]
    for j in range(8):
        q=j/7; a=np.zeros_like(base)
        for n in range(7):
            m=np.zeros_like(base); m[cut[n]:cut[n+1]]=base[cut[n]:cut[n+1]]; am=(34 if n%2 else -34)*K*(1-.3*q)
            a=np.maximum(a,bend(np.clip(m,0,235),lambda X,Y,s:am*np.exp(-((X/K-(-60+860*(q-.10*(1-s))))/84)**2),6))
        X=np.arange(1280)[None,:,None]/K; front=-60+860*q; glow=.45+.9*np.exp(-((X-front)/130)**2); a=a*glow
        b=raw(U2,(18,21,21,24,24,21,21,21)[j])-raw(U2,0)*1.2; near=np.exp(-((X-front+70)/150)**2)*(1-.25*q); a=np.maximum(a,np.clip(b,0,255)*near*1.1); C.append(under(rs(fade(lit(np.clip(a*1.15,0,240),120,1),l=40,r=20),800,450,.45),.42,1.8,1))
    save('vfx-string-cut',C,2,58,400,225,'một gợn sóng chạy dọc bảy dây, lưỡi âm bật lên theo gợn')
if want('ult-fan'):
    C=[rs(fade(lit(raw(U1,i),150,1,1.2),l=120,r=18),1280,720,.45) for i in (3,12,21,24,27,30,36,45)]
    save('vfx-ult-fan',C,1,80,640,359,'một dây đồng vắt ngang sân, tách thành bảy dây xòe về phía địch',per=3)
if want('ult-low'):
    a0=np.clip(raw(U1,30),0,255); Y,X=np.mgrid[0:720,0:1280]/K; c=202; M=np.clip((Y-c-8-X*.012)/6,0,1); lo=a0*M[...,None]*1.25; C=[]
    for j,i in enumerate((54,57,60,63,66,69,72,75)):
        q=j/7; fr=-40+840*q
        fn=lambda X,Y,s:-(74*K*np.exp(-((X/K-(fr-70*(1-s)))/70)**2)*np.clip((Y/K-c)/70,.3,1.25)); a=bend(np.clip(lo,0,240),fn,7)
        x=np.arange(1280)[None,:,None]/K; a=a*(.55+1.0*np.exp(-((x-fr)/110)**2)); s=raw(U1,i); sk=np.clip((s[...,2]-s[...,0]*1.05)/30,0,1)[...,None]*s; sk=cv2.GaussianBlur(sk,(0,0),11*K)*.9+cv2.GaussianBlur(sk,(0,0),4*K)*.25   # khói đặc của clip hoá sương chàm mỏng
        f=lit(np.clip(a,0,245),150,1); g=lit(sk,190,.62); o=over(f,g); g=fade(g,l=190,r=90); o=over(f,g); C.append(rs(fade(o[293:720],l=60,r=26,b=34,t=30),1280,427,.4))
    save('vfx-ult-low',C,1,62,640,231,'ba dây trầm bật sóng quét dưới chân, sương chàm dâng theo',per=4)
if want('ult-high'):
    C=[]
    for i,e in ((81,0),(84,0),(87,0),(90,0),(93,0),(93,.40),(93,.55),(93,.68)):
        a=raw(U1,i); f=lit(a); f[...,3]*=warm(a); s=np.clip((a[...,2]-a[...,0]*1.05)/30,0,1)[...,None]*a; s=lit(cv2.GaussianBlur(s,(0,0),13*K),200,.45); s=fade(s,l=200,r=80,t=60,b=60); f=erode(f,e) if e else f; C.append(rs(fade(over(f,dim(s,1-e)),l=16,r=16,t=8,b=20),1280,720,.5))
    save('vfx-ult-high',C,1,58,640,359,'bốn dây bổng cắt chéo từ trên xuống',per=3)
if want('ult-cut'):
    C=[rs(fade(lit(raw(U2,i),185,.75),l=130,r=40),1280,720,.5) for i in (18,21,24,27,30,36,42,45)]
    save('vfx-ult-cut',C,1,62,640,359,'mọi nhát cắt trên bảy dây bật mở cùng lúc, lửa đồng chạy dọc dây',per=3)
if want('ult-snap'):
    C=[rs(fade(lit(raw(U2,i),190,.8),l=14 if i<63 else 190,r=14 if i<63 else 60,t=10,b=10),1280,720,.5) for i in (48,51,54,57,60,63,66,69,72,78,84,93)]
    save('vfx-ult-snap',C,1,62,640,360,'bảy dây thắt lại một điểm rồi bung vòng sáng, tàn lửa đồng và khói chàm',per=3)
if P:
    import fcntl; lk=open(OUT/'.lock','w'); fcntl.flock(lk,fcntl.LOCK_EX); f=OUT/'clips.json'; old=json.load(open(f)) if f.exists() else {}; old.update(P); json.dump(old,open(f,'w'),ensure_ascii=False,indent=1)
