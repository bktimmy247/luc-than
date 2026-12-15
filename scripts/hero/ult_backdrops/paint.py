"""Shared painting helpers for scripts/hero/build-ult-backdrops.py (numpy + PIL only)."""
# shared painting helpers (numpy + PIL only)
import numpy as np, math
from PIL import Image, ImageFilter
def ss(e0,e1,x):
    t=np.clip((x-e0)/(e1-e0),0,1);return t*t*(3-2*t)
def fbm(seed,w,h,cell,octs=4,pers=0.5):
    rng=np.random.default_rng(seed);acc=np.zeros((h,w),np.float32);amp=1.0;tot=0
    for o in range(octs):
        c=max(2,int(cell/(2**o)))
        g=rng.random((h//c+3,w//c+3)).astype(np.float32)
        up=np.asarray(Image.fromarray(g,'F').resize((g.shape[1]*c,g.shape[0]*c),Image.BICUBIC))
        acc+=up[c:c+h,c:c+w]*amp;tot+=amp;amp*=pers
    acc/=tot
    return ((acc-acc.mean())/(acc.std()+1e-6)*0.18+0.5).clip(0,1).astype(np.float32)
def sample(img,x,y):
    """bilinear sample 2D (h,w) or 3D (h,w,c) array at float coords (clamped)"""
    h,w=img.shape[:2];x=np.clip(x,0,w-1.001);y=np.clip(y,0,h-1.001)
    x0=x.astype(np.int32);y0=y.astype(np.int32);fx=x-x0;fy=y-y0
    if img.ndim==3:fx=fx[...,None];fy=fy[...,None]
    a=img[y0,x0];b=img[y0,x0+1];c=img[y0+1,x0];d=img[y0+1,x0+1]
    return (a*(1-fx)+b*fx)*(1-fy)+(c*(1-fx)+d*fx)*fy
def warp(f,seed,amt,cell):
    h,w=f.shape;yy,xx=np.mgrid[0:h,0:w].astype(np.float32)
    dx=(fbm(seed,w,h,cell,3)-.5)*2*amt;dy=(fbm(seed+1,w,h,cell,3)-.5)*2*amt
    return sample(f,xx+dx,yy+dy)
def _box(a,r,axis):
    if r<1:return a
    pad=[(0,0)]*a.ndim;pad[axis]=(r+1,r);p=np.pad(a,pad,mode='edge');c=np.cumsum(p,axis=axis,dtype=np.float64)
    n=a.shape[axis];hi=np.take(c,np.arange(2*r+1,2*r+1+n),axis=axis);lo=np.take(c,np.arange(0,n),axis=axis)
    return ((hi-lo)/(2*r+1)).astype(np.float32)
def blur(a,sig):
    """gaussian approx: 3 box passes"""
    a=np.asarray(a,np.float32);r=int(round(math.sqrt(12*sig*sig/3+1)-1)/2) if sig>0 else 0
    r=max(0,int(round((math.sqrt(4*sig*sig+1)-1)/2)))
    for _ in range(3):
        a=_box(a,r,0);a=_box(a,r,1)
    return a
def grid(w,h):
    yy,xx=np.mgrid[0:h,0:w].astype(np.float32);return xx,yy
def col(hexs):
    hexs=hexs.lstrip('#');return np.array([int(hexs[i:i+2],16)/255 for i in (0,2,4)],np.float32)
def ramp(t,stops):
    """stops: list of (pos,hex)"""
    t=np.clip(t,0,1);out=np.zeros(t.shape+(3,),np.float32)
    ps=[p for p,_ in stops];cs=[col(c) for _,c in stops]
    for i in range(len(ps)-1):
        m=(t>=ps[i])&(t<=ps[i+1]);k=((t-ps[i])/(ps[i+1]-ps[i]+1e-6))[...,None]
        out=np.where(m[...,None],cs[i]*(1-k)+cs[i+1]*k,out)
    out=np.where((t<ps[0])[...,None],cs[0],out);out=np.where((t>ps[-1])[...,None],cs[-1],out);return out
def smoke(seed,w,h,cell,light=(-.6,-.8),warpamt=40):
    """density + lit shade for a billowy smoke field"""
    d=fbm(seed,w,h,cell,5)
    d=warp(d,seed+50,warpamt,cell*1.3)
    d2=fbm(seed+7,w,h,cell/3,3);d=d*.78+d2*.22
    lx,ly=light;st=cell*.06
    xx,yy=grid(w,h);dl=sample(d,xx-lx*st,yy-ly*st)
    shade=np.clip((d-dl)*9+.5,0,1)   # >.5 faces the light
    return d,shade
def to_rgba8(rgb,a):
    a=np.clip(a,0,1);rgb=np.clip(rgb,0,1)
    return Image.fromarray(np.dstack([rgb*255,a*255]).round().astype(np.uint8),'RGBA')
def to_rgb8(rgb):
    return Image.fromarray((np.clip(rgb,0,1)*255).round().astype(np.uint8),'RGB')
def unit_mask(xx,yy,S):
    """1 where heroes stand (world coords scaled by S): keep atmosphere thin there"""
    m=np.zeros_like(xx)
    for cx,cy in [(450,520),(1150,520)]:
        e=((xx-cx*S)/(330*S))**2+((yy-cy*S)/(300*S))**2;m=np.maximum(m,1-ss(.55,1.0,e))
    return m
def crack_strokes(seed,n_main=9,L=520,w0=14,cx=0,cy=0,squash=.42,scale=1.0):
    """branching fissure polylines (world units, centred at cx,cy) -> list of (pts,widths)"""
    rng=np.random.default_rng(seed);out=[]
    def walk(x,y,a,L,w,depth):
        pts=[(x,y)];ws=[w];s=0;step=12
        while s<L and w>.6:
            a+=rng.normal(0,.28);x+=math.cos(a)*step;y+=math.sin(a)*step;s+=step
            w*=.985 if depth==0 else .97;pts.append((x,y));ws.append(w)
            if depth<2 and rng.random()<(.06 if depth==0 else .04):
                walk(x,y,a+rng.choice([-1,1])*rng.uniform(.5,1.1),L*rng.uniform(.25,.5),w*.55,depth+1)
        out.append((pts,ws))
    for i in range(n_main):
        a=i/n_main*2*math.pi+rng.uniform(-.25,.25)
        walk(rng.normal(0,8),rng.normal(0,8),a,L*rng.uniform(.6,1.1),w0*rng.uniform(.7,1.2),0)
    return [([(cx+px*scale,cy+py*squash*scale) for px,py in pts],ws) for pts,ws in out]
def draw_strokes(strokes,Wc,Hc,S,ss_=3,wmul=1.0):
    from PIL import ImageDraw
    im=Image.new('L',(Wc*ss_,Hc*ss_),0);d=ImageDraw.Draw(im)
    for pts,ws in strokes:
        for (x0,y0),(x1,y1),w in zip(pts,pts[1:],ws):
            ww=max(1,int(w*wmul*S*ss_));d.line((x0*S*ss_,y0*S*ss_,x1*S*ss_,y1*S*ss_),fill=255,width=ww)
            r=ww/2;d.ellipse((x1*S*ss_-r,y1*S*ss_-r,x1*S*ss_+r,y1*S*ss_+r),fill=255)
    return np.asarray(im.resize((Wc,Hc),Image.LANCZOS)).astype(np.float32)/255
def rock(seed,size=128,palette=None,rimcol='#ffcf80'):
    """faceted rock chunk, lit from upper-left"""
    from PIL import ImageDraw
    rng=np.random.default_rng(seed);c=size/2;n=rng.integers(7,11)
    angs=np.sort(rng.uniform(0,2*np.pi,n));rad=rng.uniform(.55,.9,n)*c*.92
    poly=[(c+math.cos(a)*r,c+math.sin(a)*r*rng.uniform(.75,.95)) for a,r in zip(angs,rad)]
    m=Image.new('L',(size*4,size*4),0);ImageDraw.Draw(m).polygon([(x*4,y*4) for x,y in poly],fill=255)
    m=np.asarray(m.resize((size,size),Image.LANCZOS)).astype(np.float32)/255
    xx,yy=grid(size,size);k=rng.integers(5,8);pts=rng.uniform(.2,.8,(k,2))*size
    d=np.stack([np.hypot(xx-px,yy-py) for px,py in pts]);idx=d.argmin(0);ds=np.sort(d,0);edge=ds[1]-ds[0]
    L=np.array([-.55,-.7,.45]);L/=np.linalg.norm(L);shade=np.zeros((size,size),np.float32)
    for i in range(k):
        nrm=np.array([rng.normal(0,.7),rng.normal(0,.7),1.0]);nrm/=np.linalg.norm(nrm)
        shade=np.where(idx==i,max(0,nrm@L),shade)
    # rounded bulge so the outline faces away
    dist=blur(m,size*.05);shade=shade*(.55+.45*clip01(dist*1.6))
    tex=fbm(seed+3,size,size,5,4);tex2=fbm(seed+4,size,size,16,3)
    t=shade*.85+(tex-.5)*.35+(tex2-.5)*.25
    pal=palette or [(0,'#0e0906'),(.3,'#2e2219'),(.55,'#5e4a38'),(.8,'#9c7f5c'),(1,'#dcbf92')]
    rgb=ramp(t,pal)
    rgb*=(.55+.45*ss(0,3,edge))[...,None]           # facet seams
    ed=clip01(m-blur(m,1.5)*1.0+.0);rim=clip01((blur(m,2)-blur(np.roll(np.roll(m,3,0),3,1),2)))
    rgb+=rim[...,None]*col(rimcol)*.8
    return to_rgba8(rgb,m)
def clip01(a):return np.clip(a,0,1)
