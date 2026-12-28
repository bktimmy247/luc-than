#!/usr/bin/env python3
"""Chúc Long Hỏa Đồng standalone review: original dragon flame art plus physical ash, fire and char.
Only authorized owner source is read. No production source writes or extra combat event.
"""
from pathlib import Path
from PIL import Image
import numpy as np
import os,math,io,hashlib,base64,json,argparse
ROOT=Path(os.environ.get('CHUCLONG_REPO_ROOT',Path(__file__).resolve().parents[2]))
VP=ROOT/'assets/vfx/chuc-long-hoa-dong'
ULT=VP/'vfx-ultimate-d94104a3.webp';UH='d94104a3744c1983caca4b02d4618d23cabec559e0a083b3dad742d1ffbd7bd9'
BASIC=VP/'vfx-basic-348fbcd6.webp';BH='348fbcd61b555766a2fbfd935d2f9a295bd08526ee18bd67d59395c7bb35c344'
FIRE=VP/'vfx-bd-extra-9052306c.webp';FH='9052306c3c3483cd73c6400413b095a6725105be08b00106e3ee23d30e621afe'
def grid(w,h):y,x=np.mgrid[-1:1:complex(h),-1:1:complex(w)];return x,y
def sm(v):v=np.clip(v,0,1);return v*v*(3-2*v)
def noise(w,h,seed):
 rng=np.random.default_rng(seed);total=np.zeros((h,w),np.float32)
 for n,k in [(5,.34),(12,.26),(27,.19),(61,.115),(138,.075),(233,.02)]:
  a=(rng.random((n,n))*255).astype(np.uint8);total+=np.asarray(Image.fromarray(a).resize((w,h),Image.Resampling.BICUBIC),dtype=np.float32)/255*k
 return total
def rgba(rgb,a,x,y,feather=.075):
 a=np.clip(a,0,1)*sm((1-np.abs(x))/feather)*sm((1-np.abs(y))/feather)
 z=np.zeros((*x.shape,4),np.uint8);z[:,:,:3]=np.clip(np.stack(rgb,-1),0,198).astype(np.uint8);z[:,:,3]=np.rint(a*255).astype(np.uint8);z[z[:,:,3]==0,:3]=0
 return Image.fromarray(z,'RGBA')
CACHE={}
def owner(path,digest,f,cw,ch):
 k=path.name
 if k not in CACHE:
  raw=path.read_bytes();assert hashlib.sha256(raw).hexdigest()==digest;CACHE[k]=Image.open(io.BytesIO(raw)).convert('RGBA')
 a=CACHE[k];return a.crop((f%8*cw,f//8*ch,(f%8+1)*cw,(f//8+1)*ch))
def grade(im,size,feather=.049):
 z=np.asarray(im).astype(np.float32);rgb=z[:,:,:3]/255;mx=rgb.max(axis=-1);x,y=grid(im.width,im.height)
 # Source flame and dragon shape are unchanged. Preserve crimson/orange material; soften near-white cores.
 scale=np.minimum(1,.775/np.maximum(.001,mx));rgb*=scale[:,:,None];z[:,:,:3]=rgb*255
 z[:,:,3]*=sm((1-np.abs(x))/feather)*sm((1-np.abs(y))/feather);z[z[:,:,3]<=0,:3]=0
 out=Image.new('RGBA',size);a=Image.fromarray(z.astype(np.uint8),'RGBA');out.paste(a,((size[0]-a.width)//2,(size[1]-a.height)//2));return out
def dragon(i):return grade(owner(ULT,UH,i+6,360,214).crop((112,0,272,187)),(168,195),.045)
def pillar(i):return grade(owner(ULT,UH,i+12,360,214).crop((61,0,319,214)),(266,222),.048)
def flight(i):return grade(owner(BASIC,BH,i+3,396,169).crop((0,0,278,169)),(286,177),.048)
def ring(i):return grade(owner(BASIC,BH,i+12,396,169).crop((100,0,307,169)),(215,177),.048)
def smoke(i):
 w,h=384,280;x,y=grid(w,h);n=noise(w,h,1251);n2=noise(w,h,912+i)
 u=x+.17*np.sin(y*3.8+i*.63)+.25*(n-.5);v=y+.14*np.sin(x*5+i*.55)+.22*(n2-.5)
 body=np.zeros_like(x)
 for j in range(8):
  px=(j-3.5)*.18+.10*math.sin(j*2+i*.6);py=-.05+.27*math.sin(j*1.8+i*.77)
  z=((u-px)/(.25+.07*math.sin(j+1)**2))**2+((v-py)/(.40+.06*math.sin(j+i)))**2
  body+=np.exp(-z*2.7)*(.46+.41*math.sin(j*2.4+i*.9)**2)
 density=np.clip(body*(.48+.79*n2),0,1)*np.exp(-((x/.91)**6+(y/.91)**6))
 # Lit from below: black ash on top, dim hot red underside, dense inner voids.
 hot=sm((v+.15)/.95)*(.45+.55*n);light=np.clip(.17+.40*n+.35*n2+.33*density,0,1)
 fold=np.clip((n2-.23)*1.8,0,1);r=17+59*light+123*hot*fold;g=10+35*light+43*hot*fold;b=15+23*light+13*hot*fold
 density*=1-.30*np.exp(-((u/.30)**2+((v+.12)/.40)**2)*2)
 return rgba((r,g,b),np.clip((density-.025)*1.3,0,.91),x,y)
def flame(i):
 # Same hero's already-approved original firesky flame tongues, enlarged with a slight
 # deterministic turbulent alpha/temperature grade. No flat procedural gold tube.
 k=FIRE.name
 if k not in CACHE:
  raw=FIRE.read_bytes();assert hashlib.sha256(raw).hexdigest()==FH;CACHE[k]=Image.open(io.BytesIO(raw)).convert('RGBA')
 f=i%3;im=CACHE[k].crop((f*96,0,(f+1)*96,160))
 if i>=3:im=im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
 im=im.resize((224,390),Image.Resampling.LANCZOS)
 z=np.asarray(im).astype(np.float32);x,y=grid(im.width,im.height);n=noise(im.width,im.height,517+i)
 rgb=z[:,:,:3]/255;mx=rgb.max(axis=-1)
 # Existing firesky layer was additive on black. Convert source brightness to true alpha, then unmix
 # the background so no rectangular black patch appears in a source-over review compositor.
 alpha=np.clip((mx-.035)/.82,0,1)**.91
 rgb=rgb/np.maximum(mx[:,:,None],.03)*.775
 rgb[:,:,0]*=.94+.06*n;rgb[:,:,1]*=.80+.19*n;rgb[:,:,2]*=.64+.32*n
 z[:,:,:3]=np.clip(rgb*255,0,198);z[:,:,3]=255*alpha*(.79+.21*n)*sm((1-np.abs(x))/.07)*sm((1-np.abs(y))/.07)
 z[z[:,:,3]<=0,:3]=0
 out=Image.new('RGBA',(238,404));out.paste(Image.fromarray(z.astype(np.uint8),'RGBA'),(7,7));return out
def crust(i):
 w,h=400,185;x,y=grid(w,h);r=np.sqrt(x*x+y*y);th=np.arctan2(y,x);n=noise(w,h,451);n2=noise(w,h,907+i);q=i/5
 R=.38+.53*q;rr=r*(1+.14*(n-.5)+.052*np.sin(th*10+i))
 ground=sm((R-rr)/.16)*np.clip(.33+1.06*n,0,1);rng=np.random.default_rng(114)
 d=np.full_like(x,3.)
 def seg(A,B,width):
  nonlocal d
  ax,ay=A;bx,by=B;dx=bx-ax;dy=by-ay;t=np.clip(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy+1e-7),0,1)
  dist=np.sqrt((x-ax-t*dx)**2+(y-ay-t*dy)**2)+.018*(n2-.5)
  d=np.minimum(d,dist/(width+1e-6))
 for j in range(11):
  ang=j*math.tau/11+rng.uniform(-.28,.28);L=rng.uniform(.53,1.0);pts=[(.04*math.cos(ang),.04*math.sin(ang))]
  for k in range(1,6):
   z=L*k/5;a=ang+rng.uniform(-.20,.20);pts.append((math.cos(a)*z,math.sin(a)*z))
  for k in range(5):seg(pts[k],pts[k+1],(.017+rng.random()*.012)*(1-k*.13))
  if j%2==0:
   a=pts[2];b=ang+rng.choice([-1,1])*rng.uniform(.45,.72);length=rng.uniform(.12,.28);c=(a[0]+math.cos(b)*length,a[1]+math.sin(b)*length);seg(a,c,.009)
 fissure=np.exp(-d*d*1.18)*ground
 hot=np.exp(-((d-.96)/.72)**2)*ground*(.48+.55*n2)
 grain=np.clip(.18+.67*n+.36*n2,0,1);edge=np.exp(-((rr-R*.83)/.13)**2)*ground*(.24+.58*n)
 # Dense charred crust with red-orange fissure core and uneven warm reflection.
 red=(31+72*grain)*(1-.86*fissure)+hot*150+edge*55
 green=(15+36*grain)*(1-.90*fissure)+hot*61+edge*15
 blue=(10+24*grain)*(1-.9*fissure)+hot*9+edge*8
 alpha=np.clip(ground*.85+hot*.15+edge*.20,0,.95)
 return rgba((red,green,blue),alpha,x,y)
def ember(i):
 w=h=92;x,y=grid(w,h);n=noise(w,h,611+i);rng=np.random.default_rng(903+i)
 angles=np.linspace(0,math.tau,7,endpoint=False)+rng.uniform(-.15,.15,7);rad=rng.uniform(.28,.73,7);pts=np.stack([rad*np.cos(angles),rad*np.sin(angles)],-1)
 inside=np.zeros_like(x,bool);edge=np.full_like(x,3.)
 for j in range(len(pts)):
  ax,ay=pts[j];bx,by=pts[(j+1)%len(pts)];dx=bx-ax;dy=by-ay
  inside^=((ay>y)!=(by>y))&(x<(bx-ax)*(y-ay)/(by-ay+1e-8)+ax)
  t=np.clip(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy+1e-8),0,1)
  edge=np.minimum(edge,np.sqrt((x-ax-t*dx)**2+(y-ay-t*dy)**2))
 facet=np.clip(.26+.32*np.cos(np.floor((np.arctan2(y,x)+math.pi)*1.6)*1.6+i)+.48*n,0,1)
 bevel=np.exp(-edge/.05);hot=np.clip((.64-facet)*.60+bevel*.9,0,1)
 red=45+85*facet+112*hot;green=18+39*facet+75*hot;blue=9+16*facet+20*hot
 a=sm(edge/.032)*inside
 return rgba((red,green,blue),a,x,y)
SPECS={
 'vfx-cl-owner-dragon':(dragon,6,3,90,'Owner original red-gold dragon coil before fire pillar; alpha-crop for visible scales',ULT,UH,list(range(6,12))),
 'vfx-cl-owner-pillar':(pillar,12,4,90,'Owner original dragon fire column and source ground burst; capped not white',ULT,UH,list(range(12,24))),
 'vfx-cl-owner-flight':(flight,6,3,60,'Owner original small horizontal fire dragon from ATK 3–8',BASIC,BH,list(range(3,9))),
 'vfx-cl-owner-ring':(ring,3,3,60,'Owner original lingering fire ring from basic 12–14',BASIC,BH,[12,13,14]),
 'vfx-cl-smoke':(smoke,6,3,80,'Layered pyroclastic ash cloud, red underlit dense folds',None,None,None),
 'vfx-cl-flame':(flame,6,3,66,'Same hero original firesky flame tongues, grade and reflected variants for rear material',FIRE,FH,[0,1,2,0,1,2]),
 'vfx-cl-crust':(crust,6,3,80,'Charred stone and branching molten orange fissures',None,None,None),
 'vfx-cl-ember':(ember,8,4,72,'Angular embers and glowing char fragments, updraft',None,None,None),
}
def bake():
 result={};preview={}
 for key,(fn,n,cols,ms,role,source,digest,frames) in SPECS.items():
  imgs=[fn(i) for i in range(n)];w,h=imgs[0].size;rows=(n+cols-1)//cols
  sh=Image.new('RGBA',(w*cols,h*rows))
  for i,im in enumerate(imgs):
   z=np.asarray(im);a=z[:,:,3];assert a[0].max()==a[-1].max()==a[:,0].max()==a[:,-1].max()==0
   assert not np.any((a>=128)&(z[:,:,:3].min(axis=-1)>200)); assert (a>0).sum()>100
   sh.paste(im,(i%cols*w,i//cols*h))
  buf=io.BytesIO();sh.save(buf,'WEBP',lossless=True,method=6);raw=buf.getvalue();sha=hashlib.sha256(raw).hexdigest()
  m=dict(file=key+'-'+sha[:8]+'.webp',frames=n,cols=cols,rows=rows,cellW=w,cellH=h,atlasWidth=w*cols,atlasHeight=h*rows,frameMs=ms,blend='source-over',role=role,sha256=sha,bytes=len(raw),generator='build-chuc-long-fire-review.py',keying='seeded original material with alpha feather, capped near-white')
  if source is not None:m.update(sourceClip=source.name,sourceSha256=digest,sourceFrames=frames,keying='owner original dragon and flame geometry, fixed alpha crop and feather, soft near-white cap')
  result[key]=(m,raw);preview[key]=imgs[min(n-1,3)]
 return result,preview
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('out',nargs='?');p.add_argument('--preview',action='store_true');p.add_argument('--stdout',action='store_true');a=p.parse_args();result,prev=bake()
 if a.preview:
  board=Image.new('RGBA',(900,720),(19,12,14,255));board.alpha_composite(prev['vfx-cl-smoke'],(230,35));board.alpha_composite(prev['vfx-cl-owner-dragon'],(100,120));board.alpha_composite(prev['vfx-cl-flame'],(325,145));board.alpha_composite(prev['vfx-cl-owner-pillar'],(570,200));board.alpha_composite(prev['vfx-cl-owner-flight'],(42,340));board.alpha_composite(prev['vfx-cl-owner-ring'],(48,505));board.alpha_composite(prev['vfx-cl-crust'],(280,510));board.alpha_composite(prev['vfx-cl-ember'],(720,520));b=io.BytesIO();board.convert('RGB').save(b,'JPEG',quality=95);print(base64.b64encode(b.getvalue()).decode())
 elif a.stdout:
  for k,(m,b) in result.items():print(json.dumps([k,m,base64.b64encode(b).decode()],separators=(',',':')))
 else:
  if not a.out:p.error('provide review output directory')
  out=Path(a.out);out.mkdir(parents=True,exist_ok=True)
  for m,b in result.values():(out/m['file']).write_bytes(b)
  (out/'provenance-concept.json').write_text(json.dumps({k:m for k,(m,_) in result.items()},ensure_ascii=False,indent=2))
