#!/usr/bin/env python3
"""Hoa Nghiệt Nữ: original fixed-seed painted roots, shadow garden and jade sap.
The purple carnivorous bloom derives solely from the game's owner-supplied atlas; no hero body or combat edits.
"""
from pathlib import Path
import argparse,hashlib,io,json,math,wave
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'assets/vfx/hoa-nghiet-nu';AUDIO=ROOT/'assets/audio/sfx/hoa-nghiet-nu'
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

def thorn_parasol(i):
 w,h=440,320;im=Image.new('RGBA',(w,h));q=i/11
 op=float(smooth((q-.04)/.36));close=float(smooth((q-.72)/.28));op*=1-.82*close
 cx=w*.5;cy=115+70*(1-op)+15*close;rad=29+170*op;dr=ImageDraw.Draw(im)
 for j in range(9):
  t=(j-4)*.27;root=(cx+math.sin(t)*44,296);tip=(cx+math.sin(t)*rad,cy+12+37*abs(math.sin(t)))
  P=bez(root,(cx+math.sin(t)*86,260),(tip[0]+math.sin(t)*15,cy+96),tip,72)
  vine(dr,P,18+14*(1-abs(j-4)/5)*op,132+j,'dark',True,True)
 for j in range(9):
  t=(j-4)*.29+.035*math.sin(j*3.1+q)
  tip=(cx+math.sin(t)*rad*(.87+.13*math.cos(j*2.7)),cy-math.cos(t)*rad*(.39+.08*math.sin(j*2.1))+12)
  petal_shape(im,(cx,cy+65),tip,26+(42+10*math.sin(j*3.2))*op,772+j,.78+.15*math.sin(j*2.3))
 for j in range(7):
  t=(j-3)*.45+.09*math.cos(j*3);tip=(cx+math.sin(t)*rad*(.93+.05*math.cos(j*4)),cy+6+10*math.sin(j*3)+abs(math.sin(t))*40)
  petal_shape(im,(cx,cy+34),tip,25+32*op+6*math.sin(j*2.7),125+j,1.03-.09*math.sin(j*4))
 # Owner's actual mouth from its VFX, scaled into the parasol. No new hero body.
 old=Image.open(OUT/'vfx-ultimate-52f51e0a.webp').convert('RGBA');idx=[0,3,5,6,7,8,8,8,12,15,18,19][i]
 fr=old.crop((idx%8*440,idx//8*223,(idx%8+1)*440,(idx//8+1)*223)).crop((125,0,275,160))
 fr=fr.resize((round(105+80*op),round(112+77*op)),Image.Resampling.LANCZOS);im.alpha_composite(fr,(round(cx-fr.width/2),int(cy-31)))
 dr=ImageDraw.Draw(im)
 for j in range(7):
  t=(j-3)*.36;r=rad*.86;P=bez((cx,cy+57),(cx+math.sin(t)*r*.57,cy+5),(cx+math.sin(t)*r*.87,cy+4),(cx+math.sin(t)*r,cy+15+16*abs(math.sin(t))),23)
  dr.line([tuple(v) for v in P],fill=(146,65,43,190),width=2)
 return matte(im,7)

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

def drift(i):
 im=Image.new('RGBA',(56,56));petal_shape(im,(13,42),(42,9),17,319+i,.9,i==4);return matte(im,5)
def pack(key,frames,cols,role,ms=90):
 w,h=frames[0].size;rows=math.ceil(len(frames)/cols);im=Image.new('RGBA',(w*cols,h*rows))
 for j,f in enumerate(frames):im.paste(f,(j%cols*w,j//cols*h))
 b=io.BytesIO();im.save(b,format='WEBP',lossless=True,method=4,exact=True);raw=b.getvalue();sha=hashlib.sha256(raw).hexdigest();fn=f'{key}-{sha[:8]}.webp';(OUT/fn).write_bytes(raw)
 a=np.asarray(im);assert not np.any((a[:,:,3]>=128)&(a[:,:,:3].min(axis=2)>200))
 for j in range(len(frames)):
  f=a[j//cols*h:(j//cols+1)*h,j%cols*w:(j%cols+1)*w];assert f[[0,-1],:,3].max()==f[:,[0,-1],3].max()==0
 return dict(file=fn,frames=len(frames),cols=cols,rows=rows,cellW=w,cellH=h,atlasWidth=w*cols,atlasHeight=h*rows,frameMs=ms,blend='source-over',pivot=w//2,foot=h//2,role=role,generator='scripts/hero/build-hoa-nghiet-royal-thorn.py',keying='native premade RGBA; zero cell edge; no near-white',sha256=sha,bytes=len(raw))
def main():
 p=argparse.ArgumentParser();p.add_argument('--preview',type=Path);args=p.parse_args()
 shrink=lambda im,sz:matte(im.resize(sz,Image.Resampling.LANCZOS),5)
 art=[('vfx-bd-cloud',[shrink(canopy(i),(540,294)) for i in range(2)],2,'dark woven thorn parasol canopy',90),('vfx-bd-ground',[shrink(floor(i),(540,294)) for i in range(2)],2,'rooted red soil and braided bark',90),('vfx-bd-sprites',[drift(i) for i in range(5)],5,'red/copper petals',90),('vfx-hn-parasol',[shrink(thorn_parasol(i),(370,270)) for i in range(12)],4,'colossal layered parasol and owner jaw',90),('vfx-hn-root',[shrink(root_lash(i),(320,152)) for i in range(10)],5,'weighted roots at native contacts',65),('vfx-hn-rupture',[shrink(petal_rupture(i),(220,190)) for i in range(10)],5,'petals rupture, settle and fade',60)]
 pf=OUT/'provenance.json';prov=json.loads(pf.read_text())
 for key,frames,cols,role,ms in art:
  old=prov['clips'].get(key);m=pack(key,frames,cols,role,ms);prov['clips'][key]=m
  if old and old['file']!=m['file']:(OUT/old['file']).unlink(missing_ok=True)
  print(key,m['file'],m['atlasWidth'],m['atlasHeight'],m['bytes'])
  if args.preview:
   args.preview.mkdir(parents=True,exist_ok=True)
   for j in (0,len(frames)//2,len(frames)-1):
    bg=Image.new('RGBA',frames[j].size,(30,28,25,255));bg.alpha_composite(frames[j]);bg.convert('RGB').save(args.preview/f'{key}-{j}.jpg')
 pf.write_text(json.dumps(prov,ensure_ascii=False,indent=2)+'\n')
 print('Decoded new MiB:',sum(prov['clips'][k]['atlasWidth']*prov['clips'][k]['atlasHeight']*4 for k,*_ in art)/2**20)
if __name__=='__main__':main()
