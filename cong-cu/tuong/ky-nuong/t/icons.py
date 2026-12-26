import sys,json,math,numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as nd
S=768; OUT='@REPO@/assets/ui/skills/'
rng=np.random.default_rng(3)
def grad(c0,c1,cx=.5,cy=.5,p=1.2):
    y,x=np.mgrid[0:S,0:S]/S; t=np.clip(np.hypot(x-cx,y-cy)/.62,0,1)[...,None]**p; return Image.fromarray((np.array(c0)*(1-t)+np.array(c1)*t).astype(np.uint8)).convert('RGBA')
def img(k): return Image.fromarray(k)
def put(bg,im,cx,cy,w,rot=0,alpha=1.0):
    r=w/im.width; q=im.resize((int(im.width*r),int(im.height*r)),Image.LANCZOS)
    if rot: q=q.rotate(rot,Image.BICUBIC,expand=True)
    if alpha<1: q.putalpha(q.getchannel('A').point(lambda v:int(v*alpha)))
    L=Image.new('RGBA',bg.size,(0,0,0,0)); L.paste(q,(int(cx-q.width/2),int(cy-q.height/2))); bg.alpha_composite(L)
def halo(bg,im,cx,cy,w,col,blur,k=1.0):
    r=w/im.width; q=im.resize((int(im.width*r),int(im.height*r)),Image.LANCZOS); m=Image.new('L',bg.size,0); m.paste(q.getchannel('A'),(int(cx-q.width/2),int(cy-q.height/2))); m=m.filter(ImageFilter.GaussianBlur(blur)).point(lambda v:min(255,int(v*k)))
    L=Image.new('RGBA',bg.size,col+(0,)); L.putalpha(m); bg.alpha_composite(L)
def tone(k,g=1.0,sat=1.0):
    f=k.astype(np.float32); m=f[...,:3].mean(-1,keepdims=True); f[...,:3]=np.clip((m+(f[...,:3]-m)*sat)*g,0,235); return f.astype(np.uint8)
def smoke(bg,n,col,r0,r1,ring):
    L=Image.new('RGBA',bg.size,(0,0,0,0)); d=ImageDraw.Draw(L)
    for _ in range(n):
        a=rng.uniform(0,2*math.pi); R=rng.uniform(*ring)*S; r=rng.uniform(r0,r1); x,y=S/2+R*math.cos(a),S/2+R*math.sin(a); c=tuple(int(v*rng.uniform(.6,1.25)) for v in col); d.ellipse((x-r,y-r,x+r,y+r),fill=c+(int(rng.uniform(40,120)),))
    bg.alpha_composite(L.filter(ImageFilter.GaussianBlur(18)))
def sparks(bg,n):
    L=Image.new('RGBA',bg.size,(0,0,0,0)); d=ImageDraw.Draw(L)
    for _ in range(n):
        a=rng.uniform(0,2*math.pi); R=rng.uniform(.18,.46)*S; l=rng.uniform(8,34); w=int(rng.uniform(2,6)); x,y=S/2+R*math.cos(a),S/2+R*math.sin(a); d.line((x,y,x+l*math.cos(a),y+l*math.sin(a)),fill=(150,int(rng.uniform(190,225)),240,210),width=w)
    bg.alpha_composite(L.filter(ImageFilter.GaussianBlur(1.2)))
def finish(bg,name):
    y,x=np.mgrid[0:S,0:S]; d=np.hypot(x-S/2+.5,y-S/2+.5); a=np.asarray(bg).astype(np.float32); R=S/2-3
    v=np.clip((d-.30*S)/(.18*S),0,1)[...,None]; a[...,:3]*=1-.45*v
    # vành thép tối viền đỏ
    t=(R-d); ang=np.arctan2(y-S/2,x-S/2); lit=.62+.38*np.cos(ang+2.2)
    for lo,hi,c in ((0,5,(4,10,20)),(5,15,(196,150,88)),(15,22,(18,62,110)),(22,27,(222,176,112)),(27,33,(4,10,18))):
        m=(t>=lo)&(t<hi); a[m,:3]=np.array(c)*lit[m][:,None]
    a[...,3]=np.clip(t+1,0,1)*255; im=Image.fromarray(np.clip(a,0,255).astype(np.uint8)); im=im.resize((256,256),Image.LANCZOS); im.save(OUT+name+'.webp',quality=92,method=6); return im

C=json.load(open('@GOC@/vfxout/clips.json'))
def cell(k,i):
    v=C[k]; im=Image.open('@GOC@/vfxout/'+v['file']).convert('RGBA'); x=i%v['cols']*v['cellW']; y=i//v['cols']*v['cellH']; return im.crop((x,y,x+v['cellW'],y+v['cellH']))
def trim(im,t=24):
    a=np.asarray(im)[...,3]; ys,xs=np.where(a>t); return im.crop((xs.min(),ys.min(),xs.max()+1,ys.max()+1))

import glob
PK=glob.glob('@GOC@/out/ky-nuong-6state-*')[0]
def pose(st,i):
    f=sorted(glob.glob(f'{PK}/{st}/*.png'))[0]; im=Image.open(f).convert('RGBA'); cols=6; n={'ultimate':18,'atk':18,'idle':30}[st]; w=im.width//cols; h=im.height//(-(-n//cols)); return trim(im.crop((i%cols*w,i//cols*h,i%cols*w+w,i//cols*h+h)))
def bust(im,y1,x0=0,x1=1):
    q=np.asarray(im.crop((int(im.width*x0),0,int(im.width*x1),int(im.height*y1)))).copy(); hh=q.shape[0]; q[...,3]=(q[...,3]*np.clip((hh-np.arange(hh))/(hh*.16),0,1)[:,None]).astype(np.uint8); return img(tone(q,1.05,1.06))
res=[]
D=trim(cell('vfx-disc',0))
# đánh thường: tay búng quân cờ, sóng cuộn theo quân
b=grad((26,104,164),(4,16,38),.62,.42); smoke(b,50,(8,34,66),40,110,(.1,.5)); X=trim(cell('vfx-shot',4)); put(b,X,S*.46,S*.62,S*1.12,14)
k=bust(pose('atk',12),.60,.0,1); halo(b,k,S*.40,S*.36,S*.92,(2,12,28),16,1.3); put(b,k,S*.40,S*.36,S*.92); halo(b,D,S*.72,S*.60,S*.40,(120,210,240),14,1.0); put(b,D,S*.72,S*.60,S*.40,8); sparks(b,26); res.append(finish(b,'ky-nuong-basic'))
# tuyệt kỹ: hai lưỡi sóng khép xuống, nàng chỉ tay
b=grad((24,96,158),(3,12,32),.5,.5); smoke(b,54,(8,30,62),40,100,(.2,.5)); F=trim(cell('vfx-ult-burst',2)); put(b,F,S*.5,S*.62,S*1.16)
k=bust(pose('ultimate',16),.60); halo(b,k,S*.47,S*.40,S*.98,(2,12,28),18,1.5); put(b,k,S*.47,S*.40,S*.98); sparks(b,30); res.append(finish(b,'ky-nuong-ultimate'))
# nội tại: quân cờ nằm trên ô bàn cờ, gợn nước
b=grad((22,88,146),(4,14,34),.5,.55); Bd=trim(cell('vfx-ult-board',7)); put(b,Bd.resize((Bd.width,int(Bd.height*1.7))),S*.5,S*.56,S*1.5,0,.85); smoke(b,26,(6,24,52),40,100,(.34,.5))
pc=trim(cell('vfx-piece',2)); put(b,pc,S*.5,S*.62,S*.84); put(b,pc,S*.24,S*.33,S*.36,0,.9); put(b,pc,S*.77,S*.30,S*.36,0,.9); sparks(b,16); res.append(finish(b,'ky-nuong-passive'))
# icon trạng thái (tờ 24, nền đen): 0 = Quân Cờ, 1 = Lệch Thế
Z=400
def chess():
    q=Image.new('RGBA',(Z,Z),(0,0,0,0)); put_=trim(cell('vfx-disc',0)); r=Z*.86/put_.width; p=put_.resize((int(put_.width*r),int(put_.height*r)),Image.LANCZOS); q.alpha_composite(p,((Z-p.width)//2,(Z-p.height)//2)); return q
def tilt():
    q=Image.new('RGBA',(Z,Z),(0,0,0,0)); sp=trim(cell('vfx-ult-splash',3)); r=Z*1.0/sp.width; sp=sp.resize((int(sp.width*r),int(sp.height*r)),Image.LANCZOS); a=np.asarray(sp).copy(); red=(a[...,0]>a[...,2].astype(int)+18)&(a[...,1]<150); a[nd.binary_dilation(red,iterations=2),3]=0; sp=Image.fromarray(a); q.alpha_composite(sp,(0,int(Z*.98-sp.height)))
    c=cell('vfx-piece',2); p=np.asarray(c).copy(); red=(p[...,0]>p[...,2].astype(int)+18); red=nd.binary_fill_holes(nd.binary_opening(red,iterations=2)); p[...,3]=np.where(red,p[...,3],0); p=trim(Image.fromarray(p)); r=Z*.80/p.width; p=p.resize((int(p.width*r),int(p.height*r)),Image.LANCZOS).rotate(-33,Image.BICUBIC,expand=True); q.alpha_composite(p,(int(Z*.5-p.width/2),int(Z*.44-p.height/2)))
    f=np.asarray(sp).copy(); f[:int(f.shape[0]*.62),:,3]=0; q.alpha_composite(Image.fromarray(f),(0,int(Z*.98-sp.height))); return q
sh=Image.new('RGB',(400,400),(0,0,0))
for i,q in enumerate((chess(),tilt())): q=q.resize((200,200),Image.LANCZOS); sh.paste(q.convert('RGB'),((i%2)*200,0),q.getchannel('A'))
sh.save('@REPO@/asset-sources/status-icons/sheet-24.png')
W=Image.new('RGB',(3*300+620,300),(60,64,80))
for i,r in enumerate(res): W.paste(r,(i*300+20,20),r)
W.paste(sh.resize((560,560)).crop((0,0,560,280)),(920,10)); W.save('@GOC@/icons.jpg',quality=92)
