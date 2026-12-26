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
PK=sorted(glob.glob('@GOC@/out/huyen-cam-6state-*'))[-1]
def pose(st,i):
    f=sorted(glob.glob(f'{PK}/{st}/*.png'))[0]; im=Image.open(f).convert('RGBA'); cols=6; n={'ultimate':18,'atk':18,'idle':30}[st]; w=im.width//cols; h=im.height//(-(-n//cols)); return trim(im.crop((i%cols*w,i//cols*h,i%cols*w+w,i//cols*h+h)))
def bust(im,y1,x0=0,x1=1):
    q=np.asarray(im.crop((int(im.width*x0),0,int(im.width*x1),int(im.height*y1)))).copy(); hh=q.shape[0]; q[...,3]=(q[...,3]*np.clip((hh-np.arange(hh))/(hh*.16),0,1)[:,None]).astype(np.uint8); return img(tone(q,1.05,1.06))
res=[]
CO=(38,22,20); 
def bg(c0,c1,cx=.5,cy=.5): return grad(c0,c1,cx,cy)
# đánh thường: tay gảy, lưỡi âm trăng khuyết bay ra
b=bg((74,52,96),(14,10,26),.6,.45); smoke(b,46,(30,24,70),40,110,(.1,.5)); X=trim(cell('vfx-shot',2)); put(b,X,S*.52,S*.60,S*1.02,10)
k=bust(pose('atk',10),.62); halo(b,k,S*.38,S*.36,S*.84,(8,6,16),16,1.3); put(b,k,S*.38,S*.36,S*.84); N=trim(cell('vfx-note',1)); M=trim(cell('vfx-shot',2)); q=M.crop((int(M.width*.62),0,M.width,M.height)); halo(b,q,S*.76,S*.62,S*.34,(240,160,70),18,.8); put(b,q,S*.76,S*.62,S*.34,8); res.append(finish(b,'huyen-cam-basic'))
# tuyệt kỹ: dây thắt bung vòng sáng, nhạc sư đứng giữa bảy dây
b=bg((70,44,60),(10,8,20),.5,.5); st=trim(cell('vfx-ult-fan',6)); put(b,st,S*.5,S*.5,S*1.5,0,.9); F=trim(cell('vfx-ult-high',2)); put(b,F,S*.5,S*.62,S*1.35); 
k=bust(pose('ultimate',10),.66); halo(b,k,S*.5,S*.40,S*.92,(8,6,16),18,1.5); put(b,k,S*.5,S*.40,S*.92); G=trim(cell('vfx-ult-cut',2)); 
res.append(finish(b,'huyen-cam-ultimate'))
# nội tại: bảy mảnh trăng quanh cây đàn đang ngân
b=bg((88,54,40),(14,10,24),.5,.52); R=trim(cell('vfx-ring',2)); put(b,R,S*.5,S*.5,S*.98,0,.95); smoke(b,18,(30,24,66),40,90,(.36,.5)); n0=trim(cell('vfx-note',1))
for i in range(7):
    a=math.radians(90+i*360/7); put(b,n0,S*.5+math.cos(a)*S*.30,S*.5-math.sin(a)*S*.30,S*.12,math.degrees(a))
halo(b,n0,S*.5,S*.5,S*.26,(255,180,80),20,.9); put(b,n0,S*.5,S*.5,S*.26,14); res.append(finish(b,'huyen-cam-passive'))
Z=400
def am():
    q=Image.new('RGBA',(Z,Z),(0,0,0,0)); m=trim(cell('vfx-shot',1)); m=np.asarray(m).copy(); xx=np.arange(m.shape[1])[None]; hot=(m[...,0].astype(int)>m[...,2].astype(int)+50)&(xx>m.shape[1]*.42); hot=nd.binary_opening(hot,iterations=3); l,c=nd.label(hot); hot=l==1+int(np.argmax(nd.sum(hot,l,range(1,c+1)))); m[...,3]=np.where(hot,255,0); m[...,:3]=np.clip(m[...,:3]*1.12,0,245); n1=trim(Image.fromarray(m)); p=n1.resize((int(Z*.92*n1.width/n1.height),int(Z*.92)),Image.LANCZOS).rotate(12,Image.BICUBIC,expand=True); q.alpha_composite(p,((Z-p.width)//2,(Z-p.height)//2)); return q
def day():
    q=Image.new('RGBA',(Z,Z),(0,0,0,0)); d=ImageDraw.Draw(q)
    for j,y in enumerate((70,135,200,265,330)):
        pts=[(x,y+26*math.sin((x-20)/360*math.pi*2)*(1 if j%2 else -1)*math.sin((x-20)/360*math.pi)) for x in range(20,381,4)]
        for w,c in ((26,(120,58,20,255)),(16,(214,130,54,255)),(6,(250,206,120,255))): d.line(pts,fill=c,width=w,joint='curve')
    nk=trim(cell('vfx-nick',0)); p=nk.resize((int(Z*1.0),int(Z*1.0*nk.height/nk.width)),Image.LANCZOS); q.alpha_composite(p,(0,(Z-p.height)//2)); return q
sh=Image.new('RGB',(400,400),(0,0,0))
for i,q in enumerate((am(),day())): q=q.resize((200,200),Image.LANCZOS); sh.paste(q.convert('RGB'),((i%2)*200,0),q.getchannel('A'))
sh.save('@REPO@/asset-sources/status-icons/sheet-25.png')
W=Image.new('RGB',(3*300+620,300),(60,64,80))
for i,r in enumerate(res): W.paste(r,(i*300+20,20),r)
W.paste(sh.resize((560,560)).crop((0,0,560,280)),(920,10)); W.save('@GOC@/icons.jpg',quality=92)
