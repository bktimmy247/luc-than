#!/usr/bin/env python3
"""Hoa Nghiệt full additive: compact 24-cell atelier atlas.
Adapt the repository V3 painted petals/bark (0d2bf232) and its owner-supplied blossom
material. Existing native owner VFX, basic, SFX and combat remain byte-identical.
Offline only: fixed seeds, no runtime geometry or new dependencies.
"""
from pathlib import Path
import argparse,hashlib,io,json,math
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'assets/vfx/hoa-nghiet-nu'
sat=lambda x:np.clip(x,0.,1.);TAU=math.pi*2
def smooth(x):
 x=sat(x);return x*x*(3-2*x)
def xy(w,h):
 yy,xx=np.mgrid[0:h,0:w].astype(np.float32);return xx/(w-1),yy/(h-1)
def noise(w,h,seed,layers=((5,.35),(13,.27),(31,.18),(67,.12),(137,.08))):
 rng=np.random.default_rng(seed);a=np.zeros((h,w),np.float32)
 for n,k in layers:
  m=max(3,round(n*h/w));im=Image.fromarray(np.uint8(rng.random((m,n))*255));a+=np.asarray(im.resize((w,h),Image.Resampling.BICUBIC),np.float32)*(k/255)
 return sat(a)
def paint(rgb,a):
 a=np.uint8(sat(a)*255);rgb=np.uint8(np.clip(rgb,0,255));rgb[a==0]=0
 return Image.fromarray(np.dstack((rgb,a)),'RGBA')
def matte(im,pad=8):
 a=np.asarray(im.convert('RGBA')).copy();h,w=a.shape[:2]
 Y,X=np.mgrid[0:h,0:w];d=np.minimum.reduce([X,w-1-X,Y,h-1-Y]);a[:,:,3]=np.uint8(a[:,:,3]*smooth(d/pad))
 # clamp near-white original highlights down to warm gold/leaf colour (no monochrome white burst)
 m=(a[:,:,3]>=128)&(a[:,:,:3].min(axis=2)>200);a[m,2]=np.minimum(a[m,2],171)
 a[a[:,:,3]==0,:3]=0;return Image.fromarray(a)
def bez(a,b,c,d,n=40):
 return np.array([(1-t)**3*np.asarray(a)+3*(1-t)**2*t*np.asarray(b)+3*(1-t)*t*t*np.asarray(c)+t**3*np.asarray(d) for t in np.linspace(0,1,n)])
def vine(d,path,width,seed,color='red',leaf=True,thorns=True):
 """Continuous tapered bark, glossy ridges and fine leaf veins, with a real
 root silhouette rather than stacked line segments or flat triangular leaves."""
 rng=np.random.default_rng(seed);p=np.asarray(path,dtype=float);n=len(p);t=np.linspace(0,1,n)
 v=np.gradient(p,axis=0);v/=np.maximum(.01,np.linalg.norm(v,axis=1,keepdims=True));N=np.stack((-v[:,1],v[:,0]),-1)
 w=np.maximum(.55,width*(1-.96*t)**.78*(.94+.045*np.sin(15*t+seed)+.038*np.sin(29*t)))
 if color=='red':shadow=(27,10,18,249);mid=(75,21,39,255);upper=(142,47,65,250);lit=(199,86,80,233);vein=(106,26,45,185)
 elif color=='green':shadow=(14,24,11,242);mid=(49,76,26,255);upper=(82,116,46,248);lit=(143,163,72,210);vein=(111,129,49,190)
 else:shadow=(21,11,18,220);mid=(54,25,38,245);upper=(100,47,62,230);lit=(143,69,76,200);vein=(77,30,45,190)
 def stroke(center,ww,c):
  a=center+N*ww[:,None]*.5;b=center-N*ww[:,None]*.5
  d.polygon([tuple(x) for x in list(a)+list(b[::-1])],fill=c)
 stroke(p,w+2,shadow);stroke(p,w,mid)
 stroke(p-N*w[:,None]*.18,w*.57,upper)
 stroke(p-N*w[:,None]*.29,w*.17,lit)
 # Organic longitudinal bark grain: short irregular dark scars following the
 # curve. Avoid the regular cross-cut segments that resemble a mechanical hose.
 for j in range(4,n-7,3):
  if w[j]<3.5:continue
  z=rng.uniform(-.36,.39);k=min(n-1,j+rng.integers(3,7))
  a=p[j]+N[j]*w[j]*z;b=p[k]+N[k]*w[k]*(z+rng.uniform(-.08,.08))
  m=(a+b)*.5+N[j]*rng.uniform(-.8,.8)
  d.line([tuple(a),tuple(m),tuple(b)],fill=vein,width=max(1,round(w[j]*.055)))
  if j%4==0:
   d.line([tuple(a-N[j]*1.1),tuple(m-N[j]*.8),tuple(b-N[k]*.75)],fill=lit,width=1)
  if thorns and j%5==1 and j<.91*n:
   N2=N[j]*(1 if j%2 else -1);a=p[j]+N2*w[j]*.27
   e=a+N2*(w[j]*.85+5)-v[j]*(w[j]*.85+3)
   b=a+N2*(w[j]*.63+2)+v[j]*(w[j]*.05);c=e+v[j]*w[j]*.38
   side0=bez(a-v[j]*w[j]*.3,b,c,e,12)
   side1=bez(e,e+v[j]*w[j]*.1,a+N2*w[j]*.2+v[j]*w[j]*.6,a+v[j]*w[j]*.55,12)
   d.polygon([tuple(x) for x in list(side0)+list(side1)],fill=upper,outline=shadow)
   d.line([tuple(x) for x in side0],fill=lit,width=1)
 # Almond leaves, shaded blade split by central rib, tiny veins. Widening
 # toward midleaf and curving tapers make the foliage recognizable at phone scale.
 if leaf:
  for j in range(5,n-5,9):
   N2=N[j]*(1 if (j//9+seed)%2 else -1);a=p[j]+N2*w[j]*.2
   LL=width*.63+11+rng.uniform(-2,4);b=a+N2*LL*.75+v[j]*LL*.88
   dv=b-a;cross=np.array([-dv[1],dv[0]])*.24
   L=bez(a,a+dv*.28+cross*1.05,a+dv*.70+cross*.76,b,17)
   R=bez(b,a+dv*.70-cross*.66,a+dv*.24-cross*.84,a,17)
   d.polygon([tuple(x) for x in list(L)+list(R)],fill=(35,67,29,247),outline=(16,37,20,245))
   d.polygon([tuple(x) for x in list(L)+[tuple(b),tuple(a+dv*.54+cross*.03),tuple(a)]],fill=(75,117,48,247))
   d.line([tuple(a),tuple(a+dv*.55),tuple(b)],fill=(151,163,74,205),width=1)
   for k in [.26,.44,.62]:
    o=a+dv*k
    d.line([tuple(o),tuple(a+dv*(k+.16)+cross*.49)],fill=(129,148,64,180),width=1)
    d.line([tuple(o),tuple(a+dv*(k+.13)-cross*.45)],fill=(53,87,34,200),width=1)

# Red velvet flower: curved, independently textured petals with rounded uneven
# rims and copper veins. Material is shaded before packing; no light-only primitives.
def petal_shape(im,a,b,width,seed,shade=1.,gold=False):
 a=np.array(a,dtype=float);b=np.array(b,dtype=float);d=b-a;L=np.linalg.norm(d)
 N=np.array([-d[1],d[0]])/max(.01,L)
 pts=bez(a,a+d*.22+N*width*.7,b-d*.4+N*width*.48,b,36)
 pts2=bez(b,b-d*.28-N*width*.77,a+d*.21-N*width*.36,a,36)
 amp=np.sin(np.linspace(0,np.pi,36))*(.025+.025*np.sin(seed))*width
 pts+=np.sin(np.linspace(0,5*np.pi,36)+seed)[:,None]*amp[:,None]*N
 pts2+=np.sin(np.linspace(0,7*np.pi,36)+seed*.3)[:,None]*amp[:,None]*N
 polys=np.array([*pts,*pts2]);x0,y0=np.floor(polys.min(axis=0)-3).astype(int);x1,y1=np.ceil(polys.max(axis=0)+3).astype(int)
 w,h=max(2,x1-x0),max(2,y1-y0)
 mask=Image.new('L',(w,h));dr=ImageDraw.Draw(mask);dr.polygon([tuple(p-[x0,y0]) for p in polys],fill=255)
 Y,X=np.mgrid[0:h,0:w];p=np.stack((X+x0-a[0],Y+y0-a[1]),axis=-1);t=np.clip((p@d)/L**2,0,1)
 v=(p@N)/max(width,1);n=noise(w,h,seed);vein=np.exp(-((v-.055*np.sin(6*t))/.065)**2);ribs=(.5+.5*np.cos(t*41+v*5+n*3))**7
 fold=(.5+.5*np.cos(v*9+2*n+2.5*t))**2
 gl=sat(.06+.29*(1-t)+.30*fold+.30*n+.17*vein+.08*ribs)*shade
 rgb=np.stack((32+182*gl+23*vein,5+72*gl+30*vein,23+78*gl+5*vein),-1)
 if gold:rgb=np.stack((48+151*gl,27+108*gl,13+57*gl),-1)
 f=np.asarray(mask)/255;rim=np.asarray(mask)-np.asarray(mask.filter(ImageFilter.MinFilter(3)));rgb+=rim[...,None]/255*np.array([30,18,5])
 im.alpha_composite(paint(rgb,f),(int(x0),int(y0)))

def root_lash(i):
 w,h=384,184;q=i/9;im=Image.new('RGBA',(w,h));d=ImageDraw.Draw(im);g=float(smooth(q/.38));fade=1-float(smooth((q-.65)/.35))
 for j in range(7):
  t=(j-3)*.31;tip=(w*.5+math.sin(t)*w*.44,42+abs(j-3)*14)
  P=bez((w*.5+(j-3)*9,h*.88),(w*.5+math.sin(t)*w*.17,h*.66),(tip[0]+(j-3)*8,88),tip,94);P=P[:max(4,round(g*(len(P)-1)+1))]
  vine(d,P,14+12*(1-abs(j-3)/4),231+j,'red',True,True)
  if q>.42:
   k=max(4,min(len(P)-1,round(len(P)*.51)));z=P[k];s=1 if j%2 else -1
   vine(d,bez(z,z+[s*24,-4],z+[s*31,-18],z+[s*46,-27],24),8,196+j,'red',True)
 rng=np.random.default_rng(579);f=float(smooth((q-.27)/.73))
 for k in range(29):
  dx=rng.uniform(-1,1);dy=rng.uniform(.15,1);size=rng.uniform(2,10)*(1-.4*f)
  x=w*.5+dx*(25+120*f);y=h*.79-rng.uniform(10,34)*f-dy*67*math.sin(f*math.pi)
  points=[(x+math.cos(a)*size*(.7+.3*rng.random()),y+math.sin(a)*size*.7) for a in np.linspace(0,2*math.pi,7,endpoint=False)]
  d.polygon(points,fill=(83,36,27,220));d.line(points[:3],fill=(174,96,58,210),width=2)
 A=np.asarray(im).copy();A[:,:,3]=np.uint8(A[:,:,3]*fade);return matte(Image.fromarray(A),6)

def petal_rupture(i):
 w,h=278,240;im=Image.new('RGBA',(w,h));q=i/9;rng=np.random.default_rng(88)
 for j in range(29):
  th=rng.uniform(0,math.pi*2);p=min(1,max(0,(q-rng.uniform(0,.1))/.85));v=rng.uniform(45,122);z=(1-(1-p)**2)
  x=w*.5+math.cos(th)*v*z;y=h*.55+math.sin(th)*v*.55*z-48*math.sin(p*math.pi)+30*p*p
  L=rng.uniform(9,25)*(1-.55*p);a=(x,y);b=(x+math.cos(th+.6*p)*L,y+math.sin(th+.6*p)*L*.9)
  if i>0:petal_shape(im,a,b,L*.48,821+j,.8 if j%5 else 1.,j%7==0)
 A=np.asarray(im).copy();A[:,:,3]=np.uint8(A[:,:,3]*(1-float(smooth((q-.36)/.64))));return matte(Image.fromarray(A),7)

def canopy(i):
 w,h=660,360;u,v=xy(w,h);x=(u-.5)*2;y=(v-.5)*2;n=noise(w,h,91+i);r=np.sqrt(x*x+y*y)
 a=smooth((1-r)/.32)*(.43+.44*n)*np.exp(-((y+.38+.1*np.cos(x*4))/.57)**2);im=paint(np.stack((30+45*n,13+20*n,23+35*n),-1),a);d=ImageDraw.Draw(im)
 for side in [0,1]:
  for j in range(3):
   P=bez((25+j*23,330),(52+j*18,63+j*22),(140+j*35,8+j*10),(290-j*35,48+j*16),66)
   if side:P[:,0]=w-P[:,0]
   vine(d,P,35-j*6,890+j+side,'dark',True,True)
   for k in [18,31,43]:
    z=P[k];sgn=-1 if side else 1;vine(d,bez(z,z+[sgn*35,6],z+[sgn*70,24],z+[sgn*95,67],44),12,903+k,'dark',True,True)
 for j in range(11):
  cx=35+j*55;cy=55+18*math.sin(j*2)
  for k in range(3):petal_shape(im,(cx,cy),(cx+22*math.sin(k*2+j),cy+32+8*k),14,992+j*3+k,.62)
 return matte(im,20)

def floor(i):
 w,h=660,360;u,v=xy(w,h);x=(u-.5)*2;y=(v-.72)/.6;n=noise(w,h,704+i)
 den=smooth((1-np.sqrt(x*x+y*y))/.34)*sat((n-.18)*1.6);im=paint(np.stack((29+94*n,10+25*n,20+35*n),-1),den*.72);d=ImageDraw.Draw(im)
 for j in range(11):
  x0=w*.5+math.sin(j*2)*105;y0=210+14*j;sgn=-1 if j%2 else 1
  vine(d,bez((x0,y0),(x0+sgn*52,y0-22),(x0+sgn*122,y0+15),(x0+sgn*192,y0-19),66),12+j%3*6,184+j,'dark',True,True)
 return matte(im,18)

# Large distinct red blossoms with textured amber pollen and green calyx;
# the original maw is inset into the central velvet crown (not another body).
OLD=Image.open(OUT/'vfx-ultimate-52f51e0a.webp').convert('RGBA')
def crop_maw(i):
    f=OLD.crop((i%8*440,i//8*223,(i%8+1)*440,(i//8+1)*223))
    # The mouth is the source's own carnivorous flower, cropped above stem.
    f=f.crop((145,0,302,130))
    box=f.getbbox()
    return f.crop(box) if box else f

def flower(im,cx,cy,r,seed,shade=1.,op=1):
    # 2 concentric curled corollas; alternate forward and rear petal folds.
    for layer,n in [(0,9),(1,7)]:
        for j in range(n):
            a=j*TAU/n+layer*.31+.1*math.sin(j*2.1+seed)
            rad=r*(1-.37*layer)*(.9+.09*math.sin(j*3+seed))*(.28+.72*op)
            tip=(cx+math.cos(a)*rad,cy+math.sin(a)*rad*.79-4*layer)
            petal_shape(im,(cx,cy),tip,rad*(.80+.13*math.cos(j*3.1)),seed+j+layer*100,shade*(.78+.18*layer+.11*math.sin(j*5)))
    d=ImageDraw.Draw(im)
    rr=r*.15*(.6+.4*op)
    d.ellipse((cx-rr,cy-rr*.74,cx+rr,cy+rr*.74),fill=(43,12,29,255),outline=(131,56,60,220),width=2)
    rng=np.random.default_rng(seed)
    for j in range(32):
        a=rng.uniform(0,TAU);v=rng.uniform(.2,1)*rr
        x,y=cx+math.cos(a)*v,cy+math.sin(a)*v*.62
        k=rng.uniform(.8,2)
        d.ellipse((x-k,y-k,x+k,y+k),fill=(190,122,48,230) if j%4 else (211,158,77,235))

def arch(i):
    w,h=460,330;im=Image.new('RGBA',(w,h))
    q=i/5;op=float(smooth(.16+q*.9))
    u,v=xy(w,h);x=(u-.5)*2;y=(v-.5)*2;n=noise(w,h,91)
    # rear shadow has a proper uneven opaque silhouette and textured,
    # low crimson leaf dust; not a flat or luminous plate.
    a=smooth((1-np.sqrt((x*.9)**2+(y*.94)**2))/.31)*(.46+.43*n)*np.exp(-((y+.47+.13*np.cos(x*5))/.63)**2)*(.55+.45*op)
    im.alpha_composite(paint(np.stack((24+57*n,8+17*n,21+33*n),-1),a))
    d=ImageDraw.Draw(im)
    for side in [-1,1]:
        for j in range(3):
            end=(230+side*(15+35*j),76+24*j+(side+1)*8)
            P=bez((230+side*(164+j*11),284-j*8),(230+side*(175-10*j),99+j*8),(230+side*(112+9*j),28+8*j),end,75)
            vine(d,P,31-5*j,890+j+side,'dark',True,True)
            for k in [25,43]:
                a=P[k];b=(a[0]-side*(55+12*j),a[1]+30+12*k/43)
                vine(d,bez(a,(a[0]-side*25,a[1]+4),(b[0]+side*16,b[1]-16),b,35),16-j*2,991+j+k+side,'dark',True,False)
    for j,(cx,cy,r) in enumerate([(104,88,56),(158,65,63),(201,102,43),(264,62,53),(324,96,66),(366,151,47)]):
        flower(im,cx,cy+6*(1-op),r,970+j*19,.86+.12*(j%2),op)
    # forward leaf shoulders, low red dust around the base
    d=ImageDraw.Draw(im)
    for side in [-1,1]:
        for j in range(2):
            a=(230+side*(153-30*j),270+8*j);b=(230+side*(194-32*j),207-13*j)
            vine(d,bez(a,(a[0]-side*26,a[1]-35),(b[0]-side*8,b[1]+14),b,40),11,339+j+side,'green',True,False)
    return matte(im,8)

def crimson_maw(i):
    w,h=430,330;im=Image.new('RGBA',(w,h));q=i/6
    # open from a suspended flower bud, strike as the corolla closes.
    op=[.38,.60,.87,1.,.94,.52,.63][i]
    cx=215;cy=[120,119,118,125,137,159,154][i]
    d=ImageDraw.Draw(im)
    # Low thorned calyx, stalk and leaves remain anchored, not floating.
    stem=bez((215,290),(212,260),(202,238),(215,cy+50),68)
    vine(d,stem,30,145,'dark',True,False)
    for j in range(4):
        s=-1 if j%2 else 1
        p=bez((cx+s*8,283),(cx+s*53,246),(cx+s*(77+j*8),242),(cx+s*(98+j*8),203),50)
        vine(d,p,17-j*1.2,440+j,'green',True,True)
    # Deep crimson layered huge petals behind the owner's original gnashing mouth.
    for j in range(13):
        th=j*TAU/13+.08*math.sin(j*2.1);r=112*op*(.90+.09*math.cos(j*2.9))
        tip=(cx+math.cos(th)*r,cy+math.sin(th)*r*.78)
        petal_shape(im,(cx,cy+12),tip,85*op+6*math.sin(j*5),762+j,1.02+.15*math.sin(j*2.4))
    for j in range(9):
        th=j*TAU/9+.36;rr=84*op*(.93+.09*math.sin(j*4.1))
        tip=(cx+math.cos(th)*rr,cy+math.sin(th)*rr*.82)
        petal_shape(im,(cx,cy+8),tip,57*op+4*math.sin(j*2),187+j,1.17+.12*math.sin(j))
    f=crop_maw([4,5,6,7,8,5,4][i]);f.thumbnail((int(174*op+20),int(149*op+20)),Image.Resampling.LANCZOS)
    # Use a traced alpha source; color cap applies after composition.
    im.alpha_composite(f,(round(cx-f.width/2),round(cy-f.height/2+12)))
    # falling petals and earth dust on the descending/closing beat
    rng=np.random.default_rng(771)
    if i>=3:
        for j in range(12):
            th=rng.uniform(0,TAU);rad=rng.uniform(24,105)*(i-2)/4
            a=(cx+math.cos(th)*rad,cy+math.sin(th)*rad*.58+16*(i-3))
            b=(a[0]+math.cos(th+.5)*rng.uniform(8,18),a[1]+math.sin(th+.5)*rng.uniform(8,18))
            petal_shape(im,a,b,8,782+j,.88)
    return matte(im,7)

def root_burst(i):
    # painted roots from earlier V3, repainted with loam, organic petal tips
    # and a low physical fracture, so the contact grows from target's feet.
    im=root_lash([0,2,4,5,7,8][i]);w,h=im.size
    out=Image.new('RGBA',im.size)
    u,v=xy(w,h);x=(u-.50)*2;y=(v-.81)*6;n=noise(w,h,997+i)
    a=smooth((1-np.sqrt(x*x+y*y))/.4)*(.43+.57*n)*(.78-.1*i)
    out.alpha_composite(paint(np.stack((29+70*n,9+33*n,20+24*n),-1),a))
    out.alpha_composite(im)
    for j in range(3):
        cy=130-12*math.sin(i*math.pi/5);cx=w*.5+([-33,0,33][j])*(.5+i*.1)
        flower(out,cx,cy,14+7*math.sin(i*math.pi/5),113+j*31,.72+.1*(j%2),.5+i*.1)
    return matte(out,7)

def debris(i):
    im=petal_rupture([1,3,5,6,8][i]);w,h=im.size
    # Add several suspended deep red petal fragments to the settling dust,
    # preserving visible alpha even after the rupture's fading tail.
    rng=np.random.default_rng(255)
    for j in range(9):
        th=rng.uniform(-math.pi,math.pi)
        x=w*.5+math.cos(th)*rng.uniform(30,92)*(.45+i*.13)
        y=h*.55+math.sin(th)*rng.uniform(20,65)*(.55+i*.09)+i*6
        L=rng.uniform(10,21)*(1-.07*i)
        petal_shape(im,(x,y),(x+math.cos(th+i*.25)*L,y+math.sin(th+i*.25)*L),L*.58,488+j,.92-.065*i,j%5==0)
    return matte(im,8)

def main():
    ap=argparse.ArgumentParser();ap.add_argument('--preview',type=Path);args=ap.parse_args()
    W,H,C,R=288,216,8,3
    frames=[*[arch(i) for i in range(6)],*[crimson_maw(i) for i in range(7)],*[root_burst(i) for i in range(6)],*[debris(i) for i in range(5)]]
    assert len(frames)==24
    page=Image.new('RGBA',(W*C,H*R))
    for j,f in enumerate(frames):
        # Preserve aspect ratio, transparent pad and use original full-stage material.
        f.thumbnail((W-10,H-10),Image.Resampling.LANCZOS)
        tile=Image.new('RGBA',(W,H));tile.alpha_composite(f,((W-f.width)//2,(H-f.height)//2))
        a=np.array(tile,dtype=np.uint8);a[:,:,:3]=np.minimum(a[:,:,:3],220);a[a[:,:,3]==0]=0
        tile=Image.fromarray(a)
        page.paste(tile,(j%C*W,j//C*H))
        assert (a[:,:,3]>=128).sum()>100
        assert max(a[:4,:,3].max(),a[-4:,:,3].max(),a[:,:4,3].max(),a[:,-4:,3].max())==0
    b=io.BytesIO();page.save(b,format='WEBP',lossless=True,method=5,exact=True)
    raw=b.getvalue();digest=hashlib.sha256(raw).hexdigest();key='vfx-hoan-full-crimson';fn=f'{key}-{digest[:8]}.webp';(OUT/fn).write_bytes(raw)
    pf=OUT/'provenance.json';prov=json.loads(pf.read_text());prior=prov['clips'].get(key);
    if prior and prior['file']!=fn: (OUT/prior['file']).unlink(missing_ok=True)
    prov['clips'][key]=dict(file=fn,frames=24,cols=C,rows=R,cellW=W,cellH=H,atlasWidth=W*C,atlasHeight=H*R,frameMs=90,blend='source-over',pivot=W//2,foot=H//2,role='Additive crimson blossom: rear canopy 0–5, massive owner flower maw with painted corolla 6–12, roots and loam 13–18, petals and debris 19–23. Original stage, sweep, strike, wash and linger untouched.',generator='scripts/hero/build-hoa-nghiet-full.py; fixed seed prepainted material, source methods adapted from prior 0d2bf232 V3',sourceRevision='0d2bf232f8bfdc1769c4f9b58b2c37176abf2cdd',sourceMaterials=[dict(file='vfx-ultimate-52f51e0a.webp',sha256=prov['clips']['vfx-ultimate']['sha256'])],sha256=digest,bytes=len(raw))
    pf.write_text(json.dumps(prov,ensure_ascii=False,indent=2)+'\n')
    if args.preview:
        p=Image.new('RGB',page.size,(40,37,34));p.paste(page,mask=page.getchannel('A'));p.save(args.preview)
    print(fn,len(raw),digest,4*W*H*C*R)
if __name__=='__main__':main()
