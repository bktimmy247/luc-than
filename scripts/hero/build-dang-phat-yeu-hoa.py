"""Vạn Đằng Yêu Hoa – deterministic visual-only atlas pack for Đằng Phát Yêu Cơ.
Owner-provided ultimate flower and basic thorn-flower cells are repacked, preserving
their silhouettes. Procedural marks, braided golden thorn hair, spores and poisonous
soil-pressure are original overlays matched to this hero. Pillow + numpy, no downloads.
"""
from pathlib import Path
from PIL import Image, ImageDraw
import json, math, hashlib
import numpy as np
from functools import lru_cache
ROOT=Path(__file__).resolve().parents[2]; OUT=ROOT/'assets/vfx/dang-phat-yeu-co'
TAU=2*np.pi; S=lambda x:np.clip(x,0,1)
def grid(w,h): y,x=np.mgrid[:h,:w].astype('float32');return x,y
def mix(a,b,p): return np.array(a)[None,None,:]+(np.array(b)-np.array(a))[None,None,:]*p[...,None]
def gauss(q,c,s): return np.exp(-((q-c)/s)**2)
@lru_cache(None)
def noise(seed):
 r=np.random.default_rng(seed);z=np.zeros((512,512),np.float32)
 for n,a in [(8,.31),(15,.24),(29,.18),(61,.13),(125,.09),(251,.05)]:
  b=np.uint8(r.random((n+1,n+1))*255);b[-1]=b[0];b[:,-1]=b[:,0];z+=np.asarray(Image.fromarray(b).resize((512,512),Image.Resampling.BICUBIC),dtype=np.float32)*(a/255)
 return z
def at(u,v,s):
 a=noise(s);x=np.minimum(np.mod(u*511,511),510.99);y=np.minimum(np.mod(v*511,511),510.99);i=x.astype(int);j=y.astype(int);dx=x-i;dy=y-j
 return a[j,i]*(1-dx)*(1-dy)+a[j,i+1]*dx*(1-dy)+a[j+1,i]*(1-dx)*dy+a[j+1,i+1]*dx*dy
def rgba(rgb,alpha,fade=7):
 h,w=alpha.shape;x,y=grid(w,h);a=np.uint8(S(alpha*S(np.minimum.reduce([x,y,w-1-x,h-1-y])/max(1,fade))) *255+.5)
 a[[0,-1],:]=0;a[:,[0,-1]]=0;v=np.float32(rgb);v-=np.maximum(v.min(-1)-197,0)[...,None];v=np.uint8(np.clip(v,0,250));v[a==0]=0
 return Image.fromarray(np.concatenate([v,a[...,None]],-1))
def polar(w,h,rx=.91,ry=.84):
 x,y=grid(w,h);x=(x-(w-1)/2)/(w/2*rx);y=(y-(h-1)/2)/(h/2*ry);return x,y,np.sqrt(x*x+y*y),np.arctan2(y,x)

def vine(f):
 # A long physical, braided serpent-hair whip. Foreshortened gold clasps with thorn-tip ridges,
 # leaf-shaped serrations and luminous violet seams. Right endpoint is the connected tip.
 w,h=576,144;X,Y=grid(w,h);x=S((X-12)/(w-24));p=f/8;cy=h*.5+(np.sin(TAU*(x*1.36-p))*.23+np.sin(TAU*(x*2.72+p))*.08)*h*S(np.sin(np.pi*x))**.85
 rad=(5+18*S(np.sin(np.pi*x))**.7)*(1-.32*x);q=(Y-cy)/(rad+.1)
 n=at(x*1.4,(Y/h)*.81+p*.14,117);n2=at(x*2.5,(Y/h)*.52,379)
 # braided scales wrap with opposite helices, shaped by a broad cylindrical shadow and narrow highlights
 helix1=(.5+.5*np.sin(x*TAU*12+q*6.4+p*TAU))**2
 helix2=(.5+.5*np.sin(x*TAU*12-q*6.4+p*TAU+.8))**2
 cross=np.maximum(helix1,helix2);broad=S(1-np.abs(q)**1.8);body=S((1.03-np.abs(q))/.10)
 dark=mix([30,14,23],[128,69,38],S(.24+.45*cross+.19*n+.12*broad))
 spec=gauss(q,-.34,.16)*(.35+.65*cross);goldband=gauss(np.sin(x*TAU*5+.60),0,.13)*S((cross-.3)/.6)
 rgb=dark+np.dstack([72*spec+93*goldband,45*spec+81*goldband,20*spec+28*goldband])
 # dim purple light clings to physical braid, not an all-screen wash
 aura=gauss(q,0,1.43)*S((n2-.25)*2.8)*.49;edge=gauss(np.abs(q),.93,.13)*(.38+.62*helix1)
 light=mix([41,12,55],[167,74,223],S(.36+n2*.50+edge*.22))
 C=(rgb*body[...,None]+light*(aura+edge*.55)[...,None])/(body[...,None]+aura[...,None]+edge[...,None]*.55+1e-5)
 a=S(body*.98+aura*.7+edge*.68)*S(x/.035)*S((1-x)/.024)
 z=rgba(C,a,9)
 d=ImageDraw.Draw(z)
 for j in range(13):
  t=.08+j*.066;xx=12+t*(w-24);yy=h*.5+(math.sin(TAU*(t*1.36-p))*.23+math.sin(TAU*(t*2.72+p))*.08)*h*math.sin(np.pi*t)**.85
  r=(5+18*math.sin(np.pi*t)**.7)*(1-.32*t);sign=-1 if j%2 else 1
  # curved, sharp ribs resemble rose thorns along the original character's dark braided hair
  pts=[(xx-9,yy+sign*r*.52),(xx+3,yy+sign*(r+10+j%3*3)),(xx+12,yy+sign*r*.73)]
  d.polygon(pts,fill=(78,28,43,248));d.line(pts[:2],fill=(191,112,65,250),width=2)
  if j in [2,5,8,11]:
   d.line([(xx-2,yy-r*.82),(xx+4,yy+r*.84)],fill=(210,155,61,249),width=3)
 a=np.asarray(z);return rgba(a[:,:,:3],a[:,:,3]/255.,9)

def rosette(f):
 # Wide dark ground growing roots, natural rose/purple soil glow, gold-thorn veins in the central seal.
 w,h=340,140;x,y,r,th=polar(w,h,.90,.80);p=f/8
 n=at(th/TAU+p*.12,r*.9,391);m=at(x*.7+p*.1,y*.7,828)
 soil=S((.83-r)/.15)*(.43+.48*n)
 rootLine=S((np.cos(th*9+r*15+4*m+TAU*p*.4)-.77)/.23)**1.6*S((.80-r)/.12)*S(r/.12)
 outer=gauss(r,.77+.033*np.sin(th*7+p*TAU),.056)*(.32+.68*n)
 petals=(.5+.5*np.cos(th*7+TAU*p))**3*gauss(r,.50,.16)*(.48+.52*m)
 rgb=mix([20,16,26],[85,37,83],soil*.65+n*.25)+np.dstack([87*rootLine+95*petals,37*rootLine+13*petals,45*rootLine+63*petals])
 rgb+=np.dstack([88*outer,32*outer,105*outer])
 a=S(soil*.85+outer*.87+rootLine*.95+petals*.69)
 return rgba(rgb,a,10)
def mist(f):
 w,h=304,112;X,Y=grid(w,h);x=(X-(w-1)/2)/(w/2);y=(Y-(h-1)/2)/(h/2);p=f/8
 n=at(x*.67+p,y*.52+.06*np.sin(TAU*p),742);m=at(x*.82+p*2,y*.92,912)
 curl=.5+.5*np.sin(7*x+4*y+6*n+TAU*p)
 form=gauss(y,.17*np.sin(8*x+TAU*p),.52+.17*curl)*S((1-np.abs(x))/.24)
 den=S(form*S((n-.18)*1.9)*(.40+.6*m)*(.45+.55*curl))
 rgb=mix([29,12,47],[132,53,147],S(m*.75+curl*.20))+np.dstack([23*curl,7*curl,36*curl])
 return rgba(rgb,den,10)
def shock(f):
 # Heavy crimson-and-violet earth rupture under the single native impact; one-shot radial flame-like
 # pollen splashes with spiky organic tendrils. Breaks into leaf/petal spray rather than another strike.
 w,h=312,160;X,Y=grid(w,h);x=(X-(w-1)/2)/(w/2*.91);y=(Y-h*.68)/(h*.32);r=np.sqrt(x*x+y*y);th=np.arctan2(y,x);p=f/9
 n=at(x*.77+.21,y*.52+.3,844);m=at(x*.66-.04,y*.91+.5,777)
 q=1-(1-p)**2.5;rr=.04+.85*q
 ring=gauss(r,rr+.019*np.sin(th*12+n*6),.045+.04*p)*(.56+.44*m)
 skirt=gauss(r,rr*.76,.148+.06*p)*S((n-.17)*2.3)
 petals=(S((np.cos(th*11+n*5+.4)-.38)/.62)**2)*gauss(r,rr*.86,.19)*S((-y+.08)/.35)
 burst=gauss(x,0,.14+.27*q)*gauss(y,-.12,.35+.45*q)*(.38+.62*n)*(1-p)**1.2
 spines=S((np.cos(th*17+n*5)-.53)/.47)**2*gauss(r,.12+.88*q,.15+.08*p)*S((-y+.02)/.15)*S((1.5+y)/.44)
 rgb=mix([22,14,30],[185,75,218],S(.34*skirt+ring*.86+petals*.48+spines*.87+burst*.87))+np.dstack([90*burst+65*petals,68*burst+35*ring,38*ring+30*spines])
 a=S(1.45*ring+1.1*skirt+1.4*petals+1.4*burst+1.2*spines)*(.99-.88*p)
 return rgba(rgb,a,9)
def fragment(f):
 w,h=62,68;X,Y=grid(w,h);x=(X-(w-1)/2)/(w*.43);y=(Y-(h-1)/2)/(h*.42);n=at(x*.7+.3,y*.65,650+f)
 # A thin curled, translucent petal/leaf with embossed central vein and subtly torn curved edge.
 xc=.12*np.sin((y+.4)*3.1+f*.35);v=(x-xc)/(.28+.63*S(1-np.abs(y))**.58)
 shape=S((1-np.abs(v))/.11)*S((1-np.abs(y))/.09)
 curl=S(.45-.38*v+.20*n+.16*np.sin(y*4.7+f))
 vein=gauss(v,0,.14)*(.48+.52*n);rim=gauss(np.abs(v),.92,.09)*(.35+.65*curl)
 if f%2:
  rgb=mix([54,8,35],[214,58,115],curl)+np.dstack([30*vein+26*rim,33*vein+19*rim,11*vein+18*rim])
 else:
  rgb=mix([9,44,33],[130,189,59],curl)+np.dstack([63*vein+22*rim,40*vein+19*rim,10*vein+12*rim])
 return rgba(rgb,shape*(.82+.18*curl),5)
def nativeCell(c,f):
 im=Image.open(OUT/c['file']).convert('RGBA');x=f%c['cols']*c['cellW'];y=f//c['cols']*c['cellH'];return im.crop((x,y,x+c['cellW'],y+c['cellH']))
def repack(c,f,w,h,pad):
 old=nativeCell(c,f); nw,nh=w-2*pad,h-2*pad;old=old.resize((nw,nh),Image.Resampling.LANCZOS)
 z=Image.new('RGBA',(w,h));z.alpha_composite(old,(pad,pad))
 # Extend only a few pixels from already-opaque source edges, never cut/mirror the whole asymmetrical plant.
 a=np.array(z);top=np.array(old)[:min(7,pad)]
 for i in range(len(top)):
  j=pad-1-i;px=top[i].copy();px[:,3]=np.uint8(px[:,3]*(1-(i+1)/(len(top)+1)));a[j,pad:pad+nw]=px
 rgb=np.float32(a[:,:,:3]);v=rgb.mean(-1)[...,None];rgb=np.clip((v+(rgb-v)*1.17)*1.10,0,250)
 return rgba(rgb,a[:,:,3]/255.,4)
def pack(k,frames,pivot,role,cols):
 w,h=frames[0].size;n=len(frames);cols=min(cols,n);rows=math.ceil(n/cols);a=Image.new('RGBA',(w*cols,h*rows))
 for i,im in enumerate(frames):
  a.alpha_composite(im,(i%cols*w,i//cols*h))
  q=np.asarray(im);assert q[[0,-1],:,3].max()==q[:,[0,-1],3].max()==0 and not np.any((q[:,:,3]>=128)&(q[:,:,:3].min(-1)>200)),k
 tmp=OUT/f'.{k}.webp';a.save(tmp,lossless=True,method=5);sha=hashlib.sha256(tmp.read_bytes()).hexdigest();p=OUT/f'{k}-{sha[:8]}.webp';tmp.replace(p)
 return {'file':p.name,'frames':n,'cols':cols,'rows':rows,'cellW':w,'cellH':h,'atlasWidth':w*cols,'atlasHeight':h*rows,'frameMs':65,'blend':'source-over','pivot':pivot[0],'foot':pivot[1],'role':role,'generator':'scripts/hero/build-dang-phat-yeu-hoa.py','sha256':sha,'bytes':p.stat().st_size}
def main():
 p=OUT/'provenance.json';P=json.loads(p.read_text());C=P['clips']
 for k in list(C):
  if k.startswith('vfx-ult-dp-'):
   (OUT/C.pop(k)['file']).unlink(missing_ok=True)
 frames=[1,3,5,6,7,8,9,10,11,12,13,14,15,16,17,18,20,23]
 blocks=[
 ('vfx-ult-dp-vine',[vine(i) for i in range(8)],(564,72),'eight poses of one gold-banded braid of thorn hair',4),
 ('vfx-ult-dp-rosette',[rosette(i) for i in range(8)],(170,70),'roots opening a violet/crimson rose bed',4),
 ('vfx-ult-dp-mist',[mist(i) for i in range(8)],(152,56),'poison-cloud bank with purple material',4),
 ('vfx-ult-dp-shock',[shock(i) for i in range(10)],(156,109),'one-shot ruptured soil/petal spray; no damage',5),
 ('vfx-ult-dp-petal',[fragment(i) for i in range(8)],(31,34),'curled crimson petal and green leaf shards',4),
 ('vfx-ult-dp-plant',[repack(C['vfx-ultimate'],f,344,220,12) for f in frames],(212,190),'owner carnivorous flower frames 1,3,5,6,7,8,9,10,11,12,13,14,15,16,17,18,20,23; original bite is index12',6)]
 for k,im,o,r,c in blocks:C[k]=pack(k,im,o,r,c)
 p.write_text(json.dumps(P,ensure_ascii=False,indent=2)+'\n')
 mb=sum(x['atlasWidth']*x['atlasHeight']*4/2**20 for k,x in C.items() if k.startswith('vfx-ult-dp-'))
 for k,x in C.items():
  if k.startswith('vfx-ult-dp-'):print(k,x['file'],x['bytes'],round(x['atlasWidth']*x['atlasHeight']*4/2**20,3))
 print('new decoded MiB:',round(mb,3));assert mb<16
if __name__=='__main__':main()
