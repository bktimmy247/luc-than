# Dựng hiệu ứng nước của Thiên Cục Kỳ Nương từ khung hình clip gốc (nền xanh lá). Dùng: python3 vfx.py [tên clip…]
import sys,json,hashlib,os,numpy as np
from pathlib import Path
from PIL import Image
from scipy import ndimage as nd
import cv2
SRC=Path('@GOC@/vfx'); OUT=Path('@GOC@/vfxout'); OUT.mkdir(exist_ok=True); W_=set(sys.argv[1:])
want=lambda k:not W_ or k in W_
sm=lambda x:np.clip(x,0,1)**2*(3-2*np.clip(x,0,1))
def raw(k,i): return np.asarray(Image.open(SRC/k/f'{i:03d}.png').convert('RGB')).astype(np.float32)
STAR={'ulti-1':(710,367,17),'ulti-2':(710,367,17),'atk':(573,296,14)}
def key(k,i,lo=.10,hi=.90,floor=True):
    a=raw(k,i); H,W=a.shape[:2]
    bg=np.median(np.concatenate([a[4:14,4:200].reshape(-1,3),a[4:14,-200:-4].reshape(-1,3),a[60:200,3:9].reshape(-1,3)]),0) if k!='ulti-2' else np.array([8,190,18.])
    if k=='ulti-1': bg=np.array([14,200,30.])
    ex=a[...,1]-np.maximum(a[...,0],a[...,2]); e0=bg[1]-max(bg[0],bg[2]); al=1-ex/e0
    x,y,r=STAR[k]; Y,X=np.mgrid[0:H,0:W]; ring=(np.hypot(X-x,Y-y)>r)&(np.hypot(X-x,Y-y)<r+8); inside=np.clip((r+3-np.hypot(X-x,Y-y))/4,0,1)
    if (al[ring]<.2).mean()>.5: al=al*(1-inside)
    elif k=='ulti-2':  # dấu sao nằm trên dải nước: soi gương nửa trái sang
        m=a[:,::-1]; a=a*(1-inside[...,None])+m*inside[...,None]; ex=a[...,1]-np.maximum(a[...,0],a[...,2]); al=1-ex/e0
    al=np.clip((al-lo)/(hi-lo),0,1)
    rgb=np.clip((a-bg*(1-al[...,None]))/np.maximum(al,.05)[...,None],0,255); m=np.maximum(rgb[...,0],rgb[...,2]); rgb[...,1]=np.minimum(rgb[...,1],m+2)
    wet=rgb[...,2]>rgb[...,0]; rgb[...,1]=np.where(wet,np.minimum(rgb[...,1],rgb[...,2]*.62+rgb[...,0]*.36),rgb[...,1]) # nước hết ám xanh lá
    # bọt sóng không lên trắng: kéo về xanh nhạt
    L=rgb.max(-1); k2=np.clip((L-196)/60,0,1)[...,None]*np.clip(1-(rgb.max(-1)-rgb.min(-1))/110,0,1)[...,None]; rgb=rgb*(1-k2)+rgb*np.array([.80,.90,.94])*k2
    al=drop(al,26); return np.dstack([rgb,al*255])
def drop(al,n):
    l,c=nd.label(al>.25); 
    if c==0: return al
    s=nd.sum(np.ones_like(al),l,range(1,c+1)); bad=np.isin(l,np.where(s<n)[0]+1); near=nd.binary_dilation(bad,iterations=2)&~nd.binary_dilation((l>0)&~bad,iterations=1); return np.where(near,0,al)
def box(f,x0,y0,x1,y1): return f[y0:y1,x0:x1].copy()
def fade(f,l=0,t=0,r=0,b=0):
    H,W=f.shape[:2]; m=np.ones((H,W),np.float32); X=np.arange(W); Y=np.arange(H)[:,None]
    if l: m*=sm(X/l)
    if r: m*=sm((W-1-X)/r)
    if t: m*=sm(Y/t)
    if b: m*=sm((H-1-Y)/b)
    f=f.copy(); f[...,3]*=m; return f
def rs(f,w,h,sharp=.55):
    p=f.copy(); a=p[...,3:]/255; p[...,:3]*=a; q=cv2.resize(p,(w,h),interpolation=cv2.INTER_LANCZOS4 if w>f.shape[1] else cv2.INTER_AREA)
    if sharp: q=q+(q-cv2.GaussianBlur(q,(0,0),1.1))*sharp
    A=np.clip(q[...,3:],0,255); q[...,:3]=np.where(A>1,q[...,:3]/np.maximum(A/255,1e-3),0); q[...,3:]=A; return np.clip(q,0,255)
P={}
def save(k,C,cols,ms,pivot,foot,role,q=88,blend='source-over'):
    h,w=C[0].shape[:2]; rows=-(-len(C)//cols); A=np.zeros((rows*h,cols*w,4),np.uint8)
    for i,c in enumerate(C): A[i//cols*h:i//cols*h+h,i%cols*w:i%cols*w+w]=np.round(c)
    mb=A.nbytes/2**20; assert max(A.shape[:2])<=4096 and mb<=12,(k,A.shape,mb)
    for f in OUT.glob(k+'-*.webp'): f.unlink()
    t=OUT/f't{os.getpid()}.webp'; Image.fromarray(A).save(t,quality=q,method=6,alpha_quality=95); b=t.read_bytes(); s=hashlib.sha256(b).hexdigest(); n=f'{k}-{s[:8]}.webp'; os.rename(t,OUT/n)
    P[k]=dict(file=n,frames=len(C),cols=cols,rows=rows,cellW=w,cellH=h,atlasWidth=cols*w,atlasHeight=rows*h,frameMs=ms,blend=blend,pivot=pivot,foot=foot,role=role,sha256=s,bytes=len(b),keying='khoá màu hiệu tuyến tính trên nền xanh lá, bỏ dấu sao'); print(k,A.shape,round(mb,1),'MiB',len(b)//1024,'KB')
    Z=np.zeros_like(A[...,:3])+np.array([14,22,38],np.uint8); a=A[...,3:]/255; Image.fromarray((A[...,:3]*a+Z*(1-a)).astype(np.uint8)).save(f'@GOC@/v_{k}.jpg',quality=88)
clean=raw('ulti-1',30)
def nodiff(k,i,t=26,close=9,mink=400,keep=None):
    """khung clip bàn cờ, bỏ mặt bàn: chỉ giữ phần khác với bàn cờ trống"""
    f=key('ulti-1',i); d=np.abs(raw('ulti-1',i)-clean).max(-1); d=nd.gaussian_filter(d,1.0); m=d>t; m=nd.binary_closing(m,iterations=close); m=nd.binary_fill_holes(m); m=nd.binary_opening(m,iterations=2); l,c=nd.label(m)
    if c: s=nd.sum(m,l,range(1,c+1)); m=np.isin(l,np.where(s>=mink)[0]+1)
    m=np.clip(nd.gaussian_filter(m.astype(np.float32),1.6)*1.6-.3,0,1); f[...,3]*=m; return f
if want('board'):
    C=[]
    for i in (3,6,9,12,15,18,21,24):
        f=key('ulti-1',i); C.append(rs(fade(f,l=60),720,404,.35))
    save('vfx-ult-board',C,4,70,360,232,'bàn cờ nước hiện ra: ba dải nước chạy tới, sông chảy qua giữa bàn',90)
if want('disc'):
    f=key('atk',44); f=box(f,494,126,609,237); l,_=nd.label(f[...,3]>120); red=(f[...,0]>f[...,2]+18); m=nd.binary_closing(red,iterations=4); m=nd.binary_fill_holes(m); m=nd.binary_opening(m,iterations=5); m=np.clip(nd.gaussian_filter(m.astype(np.float32),.9)*1.5-.25,0,1); f[...,3]*=m
    save('vfx-disc',[rs(f,152,147,.6)],1,60,76,74,'một quân cờ rồng, cắt từ clip đánh thường',94)
if want('shot'):
    C=[]
    for i in (28,32,36,40,44,48):
        f=key('atk',i); red=(f[...,0]>f[...,2]+18)&(f[...,3]>120); red=nd.binary_opening(red,iterations=3); xs=np.where(red.any(0))[0]; cx=(xs.min()+xs.max())/2; dx=int(round(545-cx)); g=np.zeros((230,632,4),np.float32); s=f[84:314]; 
        if dx>=0: g[:,dx:]=s[:,:632-dx]
        else: g[:,:dx]=s[:,-dx:]
        C.append(rs(fade(g[:,30:630],l=90,r=8),420,161,.6))
    save('vfx-shot',C,3,62,int((545-30)*.7),int(97*.7),'quân cờ bay, vệt sóng cuộn theo sau (quân cờ ở tâm)',90)
if want('basic'):
    C=[]
    for i in (57,59,61,63,65,68,71,74,78,82,87):
        f=key('atk',i); cx=330 if i<60 else 334; f=box(f,cx-230,0,cx+230,350); C.append(rs(fade(f,l=20,r=20,b=6),380,289,.5))
    C.append(np.concatenate([C[-1][...,:3],C[-1][...,3:]*.35],-1))
    save('vfx-basic',C,4,62,190,188,'quân cờ nổ tung, cột nước xoáy dựng lên rồi đổ xuống',88)
if want('wave'):
    # đỉnh sóng tách khỏi mặt bàn: đa giác vẽ tay theo khung 84 và 94, trượt theo sóng, bỏ màu mặt bàn; quân cờ trong sóng được lấp bằng nước
    A=np.array([(130,236),(210,186),(230,110),(310,34),(420,-20),(580,-24),(690,46),(742,150),(740,210),(730,262),(700,320),(650,380),(560,432),(440,436),(320,430),(210,384),(160,300)],float)
    C=[]
    for i in (66,69,72,75,78,81,84,87,90,94):
        sh=np.interp(i,[66,69,72,75,78,81,84,87,90,94],[-150,-118,-92,-66,-44,-18,0,16,34,66]); lo=np.interp(i,[66,72,84,94],[.80,.90,1,1.03]); a=A.copy(); a[:,0]=A[:,0]+sh+14; a[:,1]=430-(430-A[:,1])*lo
        M=np.zeros((440,783),np.uint8); cv2.fillPoly(M,[a.round().astype(np.int32)],255); f=key('ulti-1',i); c=f[...,:3]
        warm=(c[...,0]>c[...,2]+4)&(f[...,3]>60); red=nd.binary_opening(warm,iterations=2); red=nd.binary_dilation(nd.binary_fill_holes(nd.binary_closing(red,iterations=5)),iterations=7)|nd.binary_dilation(warm,iterations=2)
        c2=c.copy()   # quân cờ đứng yên trong clip: lấp bằng mảng nước bên cạnh
        for (qx,ox,oy) in ((214,112,34),(572,-112,8)):
            Y,X=np.mgrid[0:440,0:783]; near=(np.abs(X-qx)<95)&red; w=np.clip(nd.gaussian_filter(near.astype(np.float32),3)*1.5,0,1)*near; src_=np.roll(np.roll(c,-ox,1),-oy,0); sr=np.roll(np.roll(red,-ox,1),-oy,0); w=np.where(sr,0,w)[...,None]; c2=c2*(1-w)+src_*w; f[...,3]=np.where(w[...,0]>.5,255,f[...,3])
        rest=red&(c2[...,0]>c2[...,2]+8); c2=cv2.inpaint(c2.clip(0,255).astype(np.uint8),(nd.binary_dilation(rest,iterations=2)*255).astype(np.uint8),4,cv2.INPAINT_TELEA).astype(np.float32); f[...,:3]=c2
        navy=(c2[...,2]<136)&(c2[...,1]<92); navy=nd.binary_opening(nd.gaussian_filter(navy.astype(np.float32),2.2)>.72,iterations=2)
        navy=nd.binary_closing(np.pad(navy,8),iterations=6)[8:-8,8:-8]; l,c0=nd.label(navy); navy=np.isin(l,np.where(nd.sum(navy,l,range(1,c0+1))>4500)[0]+1) if c0 else navy
        m=nd.gaussian_filter(M/255.,9); m=np.clip(m*1.7-.6,0,1)*(1-np.clip(nd.gaussian_filter(navy.astype(np.float32),2.)*1.6,0,1)); f[...,3]*=m
        C.append(rs(fade(f,b=30),640,360,.5))
    save('vfx-ult-wave',C,4,64,400,320,'sóng lớn dựng lên cuộn về phía địch',88)
if want('splash'):
    C=[]
    for i in (56,58,60,63,66,69):
        f=key('ulti-1',i); Y,X=np.mgrid[0:440,0:783]; c=f[...,:3]; blue=np.clip((c[...,2]-138)/34,0,1); red=(c[...,0]>c[...,2]+18)&(c[...,0]>90); red=nd.binary_opening(red,iterations=2); red=nd.binary_dilation(red,iterations=2); k=nd.grey_opening(blue,size=(3,3)); m=np.maximum(nd.gaussian_filter(k,.8),np.clip(nd.gaussian_filter(red.astype(np.float32),1.0)*1.3,0,1)); core=np.clip((1.1-np.hypot((X-560)/62,(Y-266)/34))/.3,0,1); m=np.maximum(m,core); f[...,3]*=m*np.clip((1.18-np.hypot((X-560)/126,(Y-250)/84))/.3,0,1)
        f=box(f,430,140,690,340); C.append(rs(f,300,231,.6))
    save('vfx-ult-splash',C,3,70,150,150,'quân cờ rơi xuống ô mới, nước tóe thành vương miện viền vàng',90)
if want('cross'):
    C=[]
    for i in (2,5,8,11,14,17,20,24):
        f=key('ulti-2',i)
        if i==24: f[:,:160,3]*=0; f[:,620:,3]*=0
        C.append(rs(fade(f,l=70,r=70,t=50,b=50),720,404,.5))
    save('vfx-ult-cross',C,4,60,360,202,'bốn dải nước khép lại khoá thành chữ X',88)
if want('fang'):
    C=[]
    for i in (27,30,33,36,39,42,45,48):
        f=key('ulti-2',i); C.append(rs(fade(f,b=64,l=6,r=6),720,404,.5))
    save('vfx-ult-fang',C,4,58,360,202,'hai lưỡi sóng khổng lồ khép vào quân bị chiếu',88)
if want('burst'):
    C=[]
    for i in (50,52,54,56,58,60,62,65,68,71,75,80):
        f=key('ulti-2',i); C.append(rs(fade(f,b=70 if i<56 else 26,l=14,r=14),672,377,.5))
    save('vfx-ult-burst',C,3,62,336,340,'nước vỡ tung lên trời, sóng dội quanh, còn giọt nước và vòng gợn viền vàng',88)
if want('piece'):
    # quân cờ nằm trên ô: ép dẹt, gợn nước thở quanh
    d=box(raw('ulti-1',30),1,1,2,2); f=key('ulti-1',72); g=box(f,502,212,622,304); red=(g[...,0]>g[...,2]+14); m=nd.binary_fill_holes(nd.binary_closing(red,iterations=4)); m=nd.binary_opening(m,iterations=11); m=np.clip(nd.gaussian_filter(m.astype(np.float32),.8)*1.5-.25,0,1); g[...,3]*=m; ys,xs=np.where(m>.3); g=g[ys.min():ys.max()+1,xs.min():xs.max()+1]; print('quân',g.shape)
    C=[]; N=12
    for t in range(N):
        W,H=300,150; Y,X=np.mgrid[0:H,0:W].astype(np.float32); c=np.zeros((H,W,4),np.float32); r=np.hypot((X-150)/140,(Y-86)/56); A=np.zeros((H,W)); 
        for j in range(2):
            q=(t/N+j/2)%1; rr=.52+.44*q; A=np.maximum(A,np.exp(-((r-rr)/.035)**2)*(1-q)*min(1,q*6)*.85)
        base=np.exp(-(r/.62)**4)*.55; al=np.maximum(A,base); mixk=(A/(al+1e-3))[...,None]; col=np.array([24,92,160])*(1-mixk)+np.array([132,205,232])*mixk; c[...,:3]=col; c[...,3]=al*255
        s=rs(g,138,int(g.shape[0]*138/g.shape[1]*.9),.5); h,w=s.shape[:2]; y0,x0=86-h//2-4,150-w//2; a=s[...,3:]/255; R=c[y0:y0+h,x0:x0+w]; ao=a+R[...,3:]/255*(1-a); R[...,:3]=(s[...,:3]*a+R[...,:3]*R[...,3:]/255*(1-a))/np.maximum(ao,1e-3); R[...,3:]=ao*255; C.append(c)
    save('vfx-piece',C,4,110,150,86,'quân cờ nằm trên ô địch, gợn nước lan quanh',90)
if P:
    import fcntl; lk=open(OUT/'.lock','w'); fcntl.flock(lk,fcntl.LOCK_EX); f=OUT/'clips.json'; old=json.load(open(f)) if f.exists() else {}; old.update(P); json.dump(old,open(f,'w'),ensure_ascii=False,indent=1)
