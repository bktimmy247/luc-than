# Dựng hiệu ứng nước của Thiên Cục Kỳ Nương từ khung hình clip gốc (nền xanh lá). Dùng: python3 vfx.py [tên clip…]
import sys,json,hashlib,os,numpy as np
from pathlib import Path
from PIL import Image
from scipy import ndimage as nd
import cv2
SRC=Path('@GOC@/net'); OUT=Path('@GOC@/vfxout'); OUT.mkdir(exist_ok=True); W_=set(sys.argv[1:])
want=lambda k:not W_ or k in W_
sm=lambda x:np.clip(x,0,1)**2*(3-2*np.clip(x,0,1))
KU,KA=1280/783,1280/632   # toạ độ trong tệp này đo trên khung cũ 783 và 632 điểm; mọi số đo nhân lên cỡ gốc 1280
n_=lambda v,k=KU:max(1,int(round(v*k)))
def raw(k,i): return np.asarray(Image.open(SRC/k/f'{i:03d}.png').convert('RGB')).astype(np.float32)
STAR={k:(1160,600,28) for k in('ulti-1','ulti-2','atk')}
def key(k,i,lo=.10,hi=.90,floor=True):
    a=raw(k,i); H,W=a.shape[:2]
    bg=np.median(np.concatenate([a[8:20,90:330].reshape(-1,3),a[8:20,-330:-8].reshape(-1,3),a[100:330,5:15].reshape(-1,3)]),0) if k!='ulti-2' else np.array([8,190,18.])
    if k=='ulti-1': bg=np.array([14,200,30.])
    ex=a[...,1]-np.maximum(a[...,0],a[...,2]); e0=bg[1]-max(bg[0],bg[2]); al=1-ex/e0
    x,y,r=STAR[k]; Y,X=np.mgrid[0:H,0:W]; ring=(np.hypot(X-x,Y-y)>r)&(np.hypot(X-x,Y-y)<r+13); inside=np.clip((r+5-np.hypot(X-x,Y-y))/6,0,1)
    if (al[ring]<.2).mean()>.5: al=al*(1-inside)
    elif k=='ulti-2':  # dấu sao nằm trên dải nước: soi gương nửa trái sang
        m=a[:,::-1]; a=a*(1-inside[...,None])+m*inside[...,None]; ex=a[...,1]-np.maximum(a[...,0],a[...,2]); al=1-ex/e0
    al=np.clip((al-lo)/(hi-lo),0,1)
    rgb=np.clip((a-bg*(1-al[...,None]))/np.maximum(al,.05)[...,None],0,255); m=np.maximum(rgb[...,0],rgb[...,2]); rgb[...,1]=np.minimum(rgb[...,1],m+2)
    wet=rgb[...,2]>rgb[...,0]; rgb[...,1]=np.where(wet,np.minimum(rgb[...,1],rgb[...,2]*.62+rgb[...,0]*.36),rgb[...,1]) # nước hết ám xanh lá
    # bọt sóng không lên trắng: kéo về xanh nhạt
    L=rgb.max(-1); k2=np.clip((L-196)/60,0,1)[...,None]*np.clip(1-(rgb.max(-1)-rgb.min(-1))/110,0,1)[...,None]; rgb=rgb*(1-k2)+rgb*np.array([.80,.90,.94])*k2
    if k=='ulti-2': # dòng chữ nhỏ góc phải dưới: nền xanh thì xoá, có nước thì lấy nước bên trái soi sang
        T=np.zeros((H,W),bool); T[694:720,1112:1248]=True; al=np.where(T,np.minimum(al,al[:,::-1]),al)
    al=drop(al,70); return np.dstack([rgb,al*255])
def drop(al,n):
    l,c=nd.label(al>.25); 
    if c==0: return al
    s=nd.sum(np.ones_like(al),l,range(1,c+1)); bad=np.isin(l,np.where(s<n)[0]+1); near=nd.binary_dilation(bad,iterations=3)&~nd.binary_dilation((l>0)&~bad,iterations=2); return np.where(near,0,al)
def box(f,x0,y0,x1,y1): return f[y0:y1,x0:x1].copy()
def fade(f,l=0,t=0,r=0,b=0):
    H,W=f.shape[:2]; m=np.ones((H,W),np.float32); X=np.arange(W); Y=np.arange(H)[:,None]
    if l: m*=sm(X/l)
    if r: m*=sm((W-1-X)/r)
    if t: m*=sm(Y/t)
    if b: m*=sm((H-1-Y)/b)
    f=f.copy(); f[...,3]*=m; return f
def clean_(f):
    c=np.clip(f[...,:3],0,255).astype(np.uint8); f=f.copy(); f[...,:3]=cv2.bilateralFilter(c,7,16,2.2).astype(np.float32); return f  # bớt nhiễu nén của clip trước khi làm nét
def rs(f,w,h,sharp=.55,rad=1.3):
    p=clean_(f); a=p[...,3:]/255; p[...,:3]*=a; q=cv2.resize(p,(w,h),interpolation=cv2.INTER_LANCZOS4 if w>f.shape[1] else cv2.INTER_AREA)
    if sharp: q=q+(q-cv2.GaussianBlur(q,(0,0),rad))*sharp
    A=np.clip(q[...,3:],0,255); q[...,:3]=np.where(A>1,q[...,:3]/np.maximum(A/255,1e-3),0); q[...,3:]=A; return np.clip(q,0,255)
BW,BH=580,440
P={}
def save(k,C,cols,ms,pivot,foot,role,q=88,blend='source-over',per=None):
    """per: số khung mỗi trang (trang tối đa 12 MiB khi giải nén)"""
    h,w=C[0].shape[:2]; per=per or len(C); pages=[]
    for f in OUT.glob(k+'-*.webp'): f.unlink()
    for a0 in range(0,len(C),per):
        S=C[a0:a0+per]; co=min(cols,len(S)); rows=-(-len(S)//co); A=np.zeros((rows*h,co*w,4),np.uint8)
        for i,c in enumerate(S): A[i//co*h:i//co*h+h,i%co*w:i%co*w+w]=np.round(c)
        mb=A.nbytes/2**20; assert max(A.shape[:2])<=4096 and mb<=12,(k,A.shape,mb)
        A[A[...,3]==0]=0
        t=OUT/f't{os.getpid()}.webp'; Image.fromarray(A).save(t,quality=q,method=6,alpha_quality=92); b=t.read_bytes(); s=hashlib.sha256(b).hexdigest(); n=f'{k}-{a0//per}-{s[:8]}.webp' if per<len(C) else f'{k}-{s[:8]}.webp'; os.rename(t,OUT/n)
        pages.append(dict(file=n,frames=len(S),cols=co,rows=rows,atlasWidth=co*w,atlasHeight=rows*h,sha256=s,bytes=len(b)))
    p=pages[0]; P[k]=dict(frames=len(C),cellW=w,cellH=h,frameMs=ms,blend=blend,pivot=pivot,foot=foot,role=role,keying='khoá màu hiệu tuyến tính trên nền xanh lá, bỏ dấu sao')
    if len(pages)>1: P[k].update(file=p['file'],cols=p['cols'],rows=p['rows'],atlasWidth=p['atlasWidth'],atlasHeight=p['atlasHeight'],sha256=p['sha256'],bytes=sum(x['bytes'] for x in pages),pages=pages)
    else: P[k].update({x:p[x] for x in('file','cols','rows','atlasWidth','atlasHeight','sha256','bytes')})
    kept=0
    for c in C:
        m=c[...,3]>=8; ys=np.where(m.any(1))[0]; xs=np.where(m.any(0))[0]; kept+=(ys[-1]-ys[0]+1)*(xs[-1]-xs[0]+1) if len(ys) else 0
    print(k,f'{w}x{h}x{len(C)}',len(pages),'trang',P[k]['bytes']//1024,'KB, 1 byte/điểm:',round(kept/2**20,1),'MiB; RGBA',round(w*h*4*len(C)/2**20,1),flush=True)
    j=C[len(C)*2//3]; a=j[...,3:]/255; Image.fromarray((j[...,:3]*a+np.array([14,22,38])*(1-a)).clip(0,255).astype(np.uint8)).save(f'@GOC@/v_{k}.jpg',quality=92)
W0,H0=1280,720
clean=raw('ulti-1',30)
U=n_; A_=lambda v:n_(v,KA)
if want('board'):
    C=[rs(fade(key('ulti-1',i),l=U(60)),1280,720,.6) for i in (3,6,9,12,15,18,21,24)]
    save('vfx-ult-board',C,1,70,640,413,'bàn cờ nước hiện ra: ba dải nước chạy tới, sông chảy qua giữa bàn',84,per=3)
if want('disc'):
    f=key('atk',44); f=box(f,A_(494),A_(126),A_(609),A_(237)); red=(f[...,0]>f[...,2]+18); m=nd.binary_closing(red,iterations=8); m=nd.binary_fill_holes(m); m=nd.binary_opening(m,iterations=10); m=np.clip(nd.gaussian_filter(m.astype(np.float32),1.1)*1.5-.25,0,1); f[...,3]*=m
    h,w=f.shape[:2]; save('vfx-disc',[rs(f,w,h,.6)],1,60,round(w/2),round(h*74/147),'một quân cờ rồng, cắt từ clip đánh thường',94)
if want('shot'):
    C=[]
    for i in (28,32,36,40,44,48):
        f=key('atk',i); red=(f[...,0]>f[...,2]+18)&(f[...,3]>120); red=nd.binary_opening(red,iterations=6); xs=np.where(red.any(0))[0]; cx=(xs.min()+xs.max())/2; dx=int(round(545*KA-cx)); s=f[A_(84):A_(314)]; g=np.zeros_like(s)
        if dx>=0: g[:,dx:]=s[:,:1280-dx]
        else: g[:,:dx]=s[:,-dx:]
        C.append(rs(fade(g[:,A_(30):A_(630)],l=A_(90),r=A_(8)),840,322,.6))
    save('vfx-shot',C,2,62,int((545-30)*1.4),int(97*1.4),'quân cờ bay, vệt sóng cuộn theo sau (quân cờ ở tâm)',90)
if want('basic'):
    C=[]
    for i in (57,59,61,63,65,68,71,74,78,82,87):
        f=key('atk',i); cx=330 if i<60 else 334; f=box(f,A_(cx-230),0,A_(cx-230)+932,709); C.append(rs(fade(f,l=A_(20),r=A_(20),b=A_(6)),BW,BH,.6))
    C.append(np.concatenate([C[-1][...,:3],C[-1][...,3:]*.35],-1))
    save('vfx-basic',C,4,62,round(BW/2),round(BH*188/289),'quân cờ nổ tung, cột nước xoáy dựng lên rồi đổ xuống',88)
if want('wave'):
    # đỉnh sóng tách khỏi mặt bàn: đa giác vẽ tay theo khung 84 và 94, trượt theo sóng, bỏ màu mặt bàn; quân cờ trong sóng được lấp bằng nước
    A=np.array([(130,236),(210,186),(230,110),(310,34),(420,-20),(580,-24),(690,46),(742,150),(740,210),(730,262),(700,320),(650,380),(560,432),(440,436),(320,430),(210,384),(160,300)],float)
    C=[]
    for i in (66,69,72,75,78,81,84,87,90,94):
        sh=np.interp(i,[66,69,72,75,78,81,84,87,90,94],[-150,-118,-92,-66,-44,-18,0,16,34,66]); lo=np.interp(i,[66,72,84,94],[.80,.90,1,1.03]); a=A.copy(); a[:,0]=A[:,0]+sh+14; a[:,1]=430-(430-A[:,1])*lo
        M=np.zeros((H0,W0),np.uint8); cv2.fillPoly(M,[(a*KU).round().astype(np.int32)],255); f=key('ulti-1',i); c=f[...,:3]
        warm=(c[...,0]>c[...,2]+4)&(f[...,3]>60); red=nd.binary_opening(warm,iterations=3); red=nd.binary_dilation(nd.binary_fill_holes(nd.binary_closing(red,iterations=8)),iterations=11)|nd.binary_dilation(warm,iterations=3)
        c2=c.copy()   # quân cờ đứng yên trong clip: lấp bằng mảng nước bên cạnh
        for (qx,ox,oy) in ((214,112,34),(572,-112,8)):
            Y,X=np.mgrid[0:H0,0:W0]; near=(np.abs(X-qx*KU)<95*KU)&red; w=np.clip(nd.gaussian_filter(near.astype(np.float32),5)*1.5,0,1)*near; OX,OY=round(ox*KU),round(oy*KU); src_=np.roll(np.roll(c,-OX,1),-OY,0); sr=np.roll(np.roll(red,-OX,1),-OY,0); w=np.where(sr,0,w)[...,None]; c2=c2*(1-w)+src_*w; f[...,3]=np.where(w[...,0]>.5,255,f[...,3])
        rest=red&(c2[...,0]>c2[...,2]+8); c2=cv2.inpaint(c2.clip(0,255).astype(np.uint8),(nd.binary_dilation(rest,iterations=3)*255).astype(np.uint8),6,cv2.INPAINT_TELEA).astype(np.float32); f[...,:3]=c2
        navy=(c2[...,2]<136)&(c2[...,1]<92); navy=nd.binary_opening(nd.gaussian_filter(navy.astype(np.float32),3.6)>.72,iterations=3)
        navy=nd.binary_closing(np.pad(navy,14),iterations=10)[14:-14,14:-14]; l,c0=nd.label(navy); navy=np.isin(l,np.where(nd.sum(navy,l,range(1,c0+1))>12000)[0]+1) if c0 else navy
        m=nd.gaussian_filter(M/255.,14.5); m=np.clip(m*1.7-.6,0,1)*(1-np.clip(nd.gaussian_filter(navy.astype(np.float32),2.4)*1.6,0,1)); f[...,3]*=m
        C.append(rs(fade(f,b=U(30)),1280,720,.6))
    save('vfx-ult-wave',C,1,64,800,640,'sóng lớn dựng lên cuộn về phía địch',84,per=3)
if want('splash'):
    C=[]
    for i in (56,58,60,63,66,69):
        f=key('ulti-1',i); Y,X=np.mgrid[0:H0,0:W0]/np.float32(KU); c=f[...,:3]; blue=np.clip((c[...,2]-138)/34,0,1); red=(c[...,0]>c[...,2]+18)&(c[...,0]>90); red=nd.binary_opening(red,iterations=3); red=nd.binary_dilation(red,iterations=3); k=nd.grey_opening(blue,size=(5,5)); m=np.maximum(nd.gaussian_filter(k,1.),np.clip(nd.gaussian_filter(red.astype(np.float32),1.4)*1.3,0,1)); core=np.clip((1.1-np.hypot((X-560)/62,(Y-266)/34))/.3,0,1); m=np.maximum(m,core); f[...,3]*=m*np.clip((1.18-np.hypot((X-560)/126,(Y-250)/84))/.3,0,1)
        f=box(f,U(430),U(140),U(430)+425,U(140)+327); C.append(rs(f,425,327,.6))
    save('vfx-ult-splash',C,3,70,212,212,'quân cờ rơi xuống ô mới, nước tóe thành vương miện viền vàng',90)
if want('cross'):
    C=[]
    for i in (2,5,8,11,14,17,20,24):
        f=key('ulti-2',i)
        if i==24: f[:,:U(160),3]*=0; f[:,U(620):,3]*=0
        C.append(rs(fade(f,l=U(70),r=U(70),t=U(50),b=U(50)),1280,720,.65))
    save('vfx-ult-cross',C,1,60,640,360,'bốn dải nước khép lại khoá thành chữ X',84,per=3)
if want('fang'):
    C=[rs(fade(key('ulti-2',i),b=U(64),l=U(6),r=U(6)),1280,720,.65) for i in (27,30,33,36,39,42,45,48)]
    save('vfx-ult-fang',C,1,58,640,360,'hai lưỡi sóng khổng lồ khép vào quân bị chiếu',84,per=3)
if want('burst'):
    C=[rs(fade(key('ulti-2',i),b=U(70) if i<56 else U(26),l=U(14),r=U(14)),1280,720,.65) for i in (50,52,54,56,58,60,62,65,68,71,75,80)]
    save('vfx-ult-burst',C,1,62,640,649,'nước vỡ tung lên trời, sóng dội quanh, còn giọt nước và vòng gợn viền vàng',84,per=3)
if want('piece'):
    # quân cờ nằm trên ô: ép dẹt, gợn nước thở quanh
    f=key('ulti-1',72); g=box(f,U(502),U(212),U(622),U(304)); red=(g[...,0]>g[...,2]+14); m=nd.binary_fill_holes(nd.binary_closing(red,iterations=7)); m=nd.binary_opening(m,iterations=18); m=np.clip(nd.gaussian_filter(m.astype(np.float32),1.1)*1.5-.25,0,1); g[...,3]*=m; ys,xs=np.where(m>.3); g=g[ys.min():ys.max()+1,xs.min():xs.max()+1]; print('quân',g.shape)
    C=[]; N=12; Q=1.5
    for t in range(N):
        W,H=int(300*Q),int(150*Q); Y,X=np.mgrid[0:H,0:W].astype(np.float32)/Q; c=np.zeros((H,W,4),np.float32); r=np.hypot((X-150)/140,(Y-86)/56); A=np.zeros((H,W)); 
        for j in range(2):
            q=(t/N+j/2)%1; rr=.52+.44*q; A=np.maximum(A,np.exp(-((r-rr)/.032)**2)*(1-q)*min(1,q*6)*.85)
        base=np.exp(-(r/.62)**4)*.55; al=np.maximum(A,base); mixk=(A/(al+1e-3))[...,None]; col=np.array([24,92,160])*(1-mixk)+np.array([132,205,232])*mixk; c[...,:3]=col; c[...,3]=al*255
        w=int(138*Q); s=rs(g,w,int(g.shape[0]*w/g.shape[1]*.9),.5); h,w=s.shape[:2]; y0,x0=int(86*Q)-h//2-6,W//2-w//2; a=s[...,3:]/255; R=c[y0:y0+h,x0:x0+w]; ao=a+R[...,3:]/255*(1-a); R[...,:3]=(s[...,:3]*a+R[...,:3]*R[...,3:]/255*(1-a))/np.maximum(ao,1e-3); R[...,3:]=ao*255; C.append(c)
    save('vfx-piece',C,4,110,225,129,'quân cờ nằm trên ô địch, gợn nước lan quanh',90)
if P:
    import fcntl; lk=open(OUT/'.lock','w'); fcntl.flock(lk,fcntl.LOCK_EX); f=OUT/'clips.json'; old=json.load(open(f)) if f.exists() else {}; old.update(P); json.dump(old,open(f,'w'),ensure_ascii=False,indent=1)
