import sys,json,math,numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as nd
S=768; OUT='/home/claude/luc-than/assets/ui/skills/'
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
    for lo,hi,c in ((0,5,(4,10,20)),(5,15,(120,156,196)),(15,22,(20,58,118)),(22,27,(164,208,240)),(27,33,(4,10,24))):
        m=(t>=lo)&(t<hi); a[m,:3]=np.array(c)*lit[m][:,None]
    a[...,3]=np.clip(t+1,0,1)*255; im=Image.fromarray(np.clip(a,0,255).astype(np.uint8)); im=im.resize((256,256),Image.LANCZOS); im.save(OUT+name+'.webp',quality=92,method=6); return im

C=json.load(open('/root/cl/vfxout/clips.json'))
def cell(k,i):
    v=C[k]; im=Image.open('/root/cl/vfxout/'+v['file']).convert('RGBA'); x=i%v['cols']*v['cellW']; y=i//v['cols']*v['cellH']; return im.crop((x,y,x+v['cellW'],y+v['cellH']))
def trim(im,t=24):
    a=np.asarray(im)[...,3]; ys,xs=np.where(a>t); return im.crop((xs.min(),ys.min(),xs.max()+1,ys.max()+1))

import glob
PK=sorted(glob.glob('/root/cl/out/cu-luc-6state-*'))[-1]
def pose(st,i):
    f=sorted(glob.glob(f'{PK}/{st}/*.png'))[0]; im=Image.open(f).convert('RGBA'); cols=6; n={'ultimate':18,'atk':18,'idle':30}[st]; w=im.width//cols; h=im.height//(-(-n//cols)); return trim(im.crop((i%cols*w,i//cols*h,i%cols*w+w,i//cols*h+h)))
def bust(im,y1,x0=0,x1=1):
    q=np.asarray(im.crop((int(im.width*x0),0,int(im.width*x1),int(im.height*y1)))).copy(); hh=q.shape[0]; q[...,3]=(q[...,3]*np.clip((hh-np.arange(hh))/(hh*.16),0,1)[:,None]).astype(np.uint8); return img(tone(q,1.05,1.06))
res=[]
def bg(c0,c1,cx=.5,cy=.5): return grad(c0,c1,cx,cy)
fl=trim(cell('vfx-flake',0))
def snow(b,n,r0,r1,seed):
    r=np.random.default_rng(seed)
    for _ in range(n): a=r.uniform(0,2*math.pi); R=r.uniform(r0,r1)*S; put(b,fl,S/2+R*math.cos(a),S/2+R*math.sin(a),r.uniform(26,64),r.uniform(0,60),r.uniform(.45,.9))
# đánh thường: rút kiếm chém ngang, vệt lam băng quét trước mặt
b=bg((40,78,140),(6,12,34),.5,.45); smoke(b,34,(26,52,104),40,110,(.1,.5)); snow(b,9,.2,.46,2)
k=tone(np.asarray(pose('atk',8)),1.06,1.08); k=trim(img(k)); halo(b,k,S*.50,S*.56,S*1.34,(6,14,40),18,1.4); put(b,k,S*.50,S*.56,S*1.34); res.append(finish(b,'cu-luc-basic'))
# tuyệt kỹ: đứng quay lưng, cành băng nở sau lưng
b=bg((44,92,164),(4,10,30),.5,.46); B=trim(cell('vfx-ult-break',2)); put(b,B,S*.5,S*.47,S*1.22); smoke(b,14,(20,48,100),40,90,(.34,.5))
k=trim(img(tone(np.asarray(pose('ultimate',14)),1.08,1.08))); halo(b,k,S*.56,S*.56,S*.94,(4,10,30),20,1.6); put(b,k,S*.56,S*.56,S*.94); res.append(finish(b,'cu-luc-ultimate'))
# nội tại: ba vết chém ngủ yên, một bông tuyết nằm giữa
b=bg((34,72,132),(5,10,30),.5,.5); smoke(b,30,(22,50,104),40,110,(.15,.5)); X=trim(cell('vfx-scar',5)); halo(b,X,S*.5,S*.5,S*.86,(60,140,220),26,.7); put(b,X,S*.5,S*.5,S*.86); halo(b,fl,S*.5,S*.44,S*.30,(4,10,34),14,1.6); put(b,fl,S*.5,S*.44,S*.30); snow(b,8,.3,.46,5); res.append(finish(b,'cu-luc-passive'))
Z=400
q=Image.new('RGBA',(Z,Z),(0,0,0,0)); x3=trim(cell('vfx-scar',3)); p=x3.resize((int(Z*.96),int(Z*.96*x3.height/x3.width)),Image.LANCZOS); q.alpha_composite(p,((Z-p.width)//2,(Z-p.height)//2)); f2=fl.resize((170,int(170*fl.height/fl.width)),Image.LANCZOS)
g=Image.new('RGBA',(Z,Z),(0,0,0,0)); g.alpha_composite(f2,((Z-170)//2,(Z-f2.height)//2-6)); m=g.getchannel('A').filter(ImageFilter.GaussianBlur(9)).point(lambda v:min(255,int(v*2))); d=Image.new('RGBA',(Z,Z),(6,16,50,0)); d.putalpha(m); q.alpha_composite(d); q.alpha_composite(g)
sh=Image.new('RGB',(400,400),(0,0,0)); q=q.resize((200,200),Image.LANCZOS); sh.paste(q.convert('RGB'),(0,0),q.getchannel('A')); sh.save('/home/claude/luc-than/asset-sources/status-icons/sheet-26.png')
W=Image.new('RGB',(3*300+320,300),(60,64,80))
for i,r in enumerate(res): W.paste(r,(i*300+20,20),r)
W.paste(sh.resize((560,560)).crop((0,0,280,280)),(920,10)); W.save('/root/cl/icons.jpg',quality=92)
