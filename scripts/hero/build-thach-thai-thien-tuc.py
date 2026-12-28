"""Thạch Thai Mẫu – Thiên Túc Chấn Địa.
The owner's original rune-carved stone foot/stomp and seal remain the physical
prop and impact. Additional shadow, layered fractured earth, moving dust and
faceted stone debris are deterministic, original overlays. Visual only.
"""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter
from collections import deque
import numpy as np,math,json,hashlib
from functools import lru_cache
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'assets/vfx/thach-thai-mau';TAU=2*np.pi;S=lambda x:np.clip(x,0,1)
def grid(w,h): y,x=np.mgrid[:h,:w].astype('float32');return x,y
def mix(a,b,p):return np.array(a)[None,None,:]+(np.array(b)-np.array(a))[None,None,:]*p[...,None]
def gauss(q,c,s):return np.exp(-((q-c)/s)**2)
@lru_cache(None)
def noise(seed):
 r=np.random.default_rng(seed);z=np.zeros((512,512),np.float32)
 for n,a in [(8,.30),(17,.23),(33,.19),(63,.13),(127,.10),(251,.05)]:
  b=np.uint8(r.random((n+1,n+1))*255);b[-1]=b[0];b[:,-1]=b[:,0];z+=np.asarray(Image.fromarray(b).resize((512,512),Image.Resampling.BICUBIC),dtype=np.float32)*(a/255)
 return z
def at(u,v,s):
 a=noise(s);x=np.minimum(np.mod(u*511,511),510.99);y=np.minimum(np.mod(v*511,511),510.99);i=x.astype(int);j=y.astype(int);dx=x-i;dy=y-j
 return a[j,i]*(1-dx)*(1-dy)+a[j,i+1]*dx*(1-dy)+a[j+1,i]*(1-dx)*dy+a[j+1,i+1]*dx*dy
def rgba(rgb,alpha,fade=7):
 h,w=alpha.shape;x,y=grid(w,h);assert np.isfinite(alpha).all() and np.isfinite(rgb).all()
 aa=np.uint8(S(alpha*S(np.minimum.reduce([x,y,w-1-x,h-1-y])/max(1,fade))) *255+.5);aa[[0,-1],:]=0;aa[:,[0,-1]]=0
 v=np.float32(rgb);v-=np.maximum(v.min(-1)-193,0)[...,None];v=np.uint8(np.clip(v,0,250));v[aa==0]=0
 return Image.fromarray(np.concatenate([v,aa[...,None]],-1))
def polar(w,h,rx=.91,ry=.84):
 x,y=grid(w,h);x=(x-(w-1)/2)/(w/2*rx);y=(y-(h-1)/2)/(h/2*ry);return x,y,np.sqrt(x*x+y*y),np.arctan2(y,x)
def native(c,f):
 im=Image.open(OUT/c['file']).convert('RGBA');x=f%c['cols']*c['cellW'];y=f//c['cols']*c['cellH'];return im.crop((x,y,x+c['cellW'],y+c['cellH']))
def source(c,f,kind):
 im=native(c,f)
 if kind=='foot':
  # Frame11: the runed stone ankle/sole before it contacts the ground. Keep original shape;
  # the thin portal at its top is retained, the distinct floor seal is a separate source crop.
  q=im.crop((124,0,310,119));w,h=206,145;padx,pady=10,15
  # Keep the actual connected stone prop; detached sparkle and the separate old ground seal
  # are drawn by their own layers, not carried in midair on the sole.
  a=np.array(q);mask=a[:,:,3]>=24;seen=np.zeros(mask.shape,bool);best=[]
  for Y,X in zip(*np.nonzero(mask)):
   if seen[Y,X]:continue
   todo=deque([(int(Y),int(X))]);seen[Y,X]=True;comp=[]
   while todo:
    cy,cx=todo.popleft();comp.append((cy,cx))
    for yy,xx in ((cy-1,cx),(cy+1,cx),(cy,cx-1),(cy,cx+1),(cy-1,cx-1),(cy-1,cx+1),(cy+1,cx-1),(cy+1,cx+1)):
     if 0<=yy<mask.shape[0] and 0<=xx<mask.shape[1] and mask[yy,xx] and not seen[yy,xx]:seen[yy,xx]=True;todo.append((yy,xx))
   if len(comp)>len(best):best=comp
  m=np.zeros(mask.shape,np.uint8)
  for Y,X in best:m[Y,X]=255
  keep=np.asarray(Image.fromarray(m).filter(ImageFilter.MaxFilter(5)));a[:,:,3]=np.uint8(a[:,:,3]*(keep/255.));q=Image.fromarray(a)
 elif kind=='seal':
  q=im.crop((140,113,302,181)).resize((174,73),Image.Resampling.LANCZOS);w,h=190,89;padx,pady=8,8
 else:
  q=im.resize((320,142),Image.Resampling.LANCZOS);w,h=336,158;padx,pady=8,8
 z=Image.new('RGBA',(w,h));z.alpha_composite(q,(padx,pady));a=np.array(z)
 # Preserve the actual asymmetric stone: extend only touching top edge where owner portal was clipped.
 if kind=='foot':
  # Continue the old clipped portal-top as a fractured rock cap using the same ash-brown stone
  # palette and amber veins. A jagged physical silhouette is visible during the independent fall.
  z=Image.fromarray(a)
  # Texture the continuation from the original ankle's own stone grain/veins, not a flat polygon.
  bounds=(82,5,166,35);tw,th=bounds[2]-bounds[0],bounds[3]-bounds[1]
  grain=z.crop((91,28,158,63)).resize((tw,th),Image.Resampling.BICUBIC)
  tex=np.float32(np.asarray(grain));X,Y=grid(tw,th);n=at(X/tw+.17,Y/th+.29,557)
  mask=Image.new('L',(tw,th));d=ImageDraw.Draw(mask)
  cap=[(2,21),(0,8),(12,3),(22,12),(33,0),(44,7),(59,1),(72,8),(83,5),(81,19),(71,28),(33,25),(14,29)]
  d.polygon(cap,fill=255)
  rgb=tex[:,:,:3];opaque=tex[:,:,3:4]/255.;rgb=rgb*opaque+np.array([66,53,43])*(1-opaque)
  shade=.69+.33*n+.12*(1-Y/th)
  rgb=np.uint8(np.clip(rgb*shade[...,None],0,255))
  part=Image.fromarray(np.concatenate([rgb,np.array(mask)[...,None]],-1))
  z.alpha_composite(part,(bounds[0],bounds[1]));a=np.array(z)
 rgb=np.float32(a[:,:,:3]);m=rgb.mean(-1)[...,None];rgb=(m+(rgb-m)*1.10)*1.07
 return rgba(rgb,a[:,:,3]/255.,4)
def shadow():
 w,h=260,120;x,y,r,th=polar(w,h,.90,.82);n=at(x*.56,y*.68,209)
 a=S((.87-r)/.26)*(.75+.25*n);rgb=mix([11,6,10],[38,25,24],S(.35+.5*n))
 return rgba(rgb,a,10)
def pressure(f):
 # Uneven ring of broken soil and a raised wall of earthen dust, shaded amber fissure beneath dark slabs.
 w,h=312,154;X,Y=grid(w,h);x=(X-(w-1)/2)/(w/2*.91);y=(Y-h*.66)/(h*.34);r=np.sqrt(x*x+y*y);th=np.arctan2(y,x);p=f/9
 n=at(x*.67+.2,y*.74+.3,442);m=at(x*.92-.1,y*.58+.35,881);q=1-(1-p)**2.85;rr=.05+.86*q
 rip=.025*np.sin(th*13+5*n)+.010*np.sin(th*31)
 ring=gauss(r,rr+rip,.039+.035*p)*(.55+.45*m)
 berm=gauss(r,rr*.77,.145+.06*p)*S((n-.13)*2.2)
 cracked=S((np.cos(th*11+n*7)-.25)/.75)**3*gauss(r,.07+.75*q,.13+.11*p)*S((-y+.10)/.21)*S((1.5+y)/.45)
 plume=gauss(x,0,.20+.36*q)*gauss(y,-.12,.25+.47*q)*(.38+.62*n)*(1-p)**1.22
 light=S(ring*.94+cracked*.87+plume*.59)
 rgb=mix([35,20,18],[170,113,61],S(berm*.4+n*.36+light*.33));rgb=rgb*(1-light[...,None]) + mix([132,71,28],[243,190,84],S(.32+.68*m))*light[...,None]
 a=S(1.18*ring+.95*berm+cracked*1.29+plume*.89)*(.99-.90*p)
 return rgba(rgb,a,8)
def dust(f):
 w,h=304,116;X,Y=grid(w,h);x=(X-(w-1)/2)/(w/2);y=(Y-(h-1)/2)/(h/2);p=f/8
 n=at(x*.65+p,y*.51+.15*np.sin(TAU*p),667);m=at(x*.85+p*2,y*.80,559)
 curl=.5+.5*np.sin(8*x+3.8*y+6*n+TAU*p);shape=gauss(y,.12*np.sin(7*x+TAU*p),.54+.17*curl)*S((1-np.abs(x))/.24)
 a=S(shape*S((n-.19)*2.1)*(.30+.70*m)*(.43+.57*curl))
 rgb=mix([42,28,26],[137,101,65],S(.34+.45*m+.20*curl));return rgba(rgb,a,9)
def rock(f):
 # Actual faceted broken stone, dark edges and ochre lit front. Each shard shape is different.
 w,h=76,90;z=Image.new('RGBA',(w*3,h*3));d=ImageDraw.Draw(z);rng=np.random.default_rng(9940+f);cx,cy=w*1.5,h*1.5
 angles=np.sort(rng.uniform(0,TAU,7));R=rng.uniform(18,28,7)*3
 P=[(cx+math.cos(a)*r,cy+math.sin(a)*r*.85) for a,r in zip(angles,R)];center=(cx-8,cy-5)
 d.polygon(P,fill=(53,39,37,254));d.polygon([P[0],P[1],P[2],center],fill=(145,110,76,254));d.polygon([P[2],P[3],P[4],center],fill=(86,64,49,254));d.polygon([P[4],P[5],P[6],center],fill=(70,48,39,254));d.polygon([P[6],P[0],center],fill=(115,84,57,254));d.line(P[:3],fill=(197,159,99,251),width=3)
 if f%3==0:d.line([P[0],center,(cx+3,cy+9),P[4]],fill=(230,150,58,250),width=5)
 z=z.resize((w,h),Image.Resampling.LANCZOS);a=np.asarray(z);return rgba(a[:,:,:3],a[:,:,3]/255.,5)
def fissure(f):
 # Broken radial strata, not a magical square stamp: tapered jagged fault veins and small raised angular plates.
 w,h=320,152;x,y,r,th=polar(w,h,.90,.79);p=f/5
 n=at(x*.71+.1,y*.61+.22,327);m=at(x*1.25-.2,y*.95,921)
 spine=gauss(np.sin(th*7+5*n+r*3),0,.075+.045*p)*S((.87-r)/.08)*S(r/.075)
 fine=gauss(np.sin(th*13+7*m+r*7),0,.047)*S((.83-r)/.13)*S((r-.16)/.16)*.56
 soil=S((.82-r)/.13)*(.32+.68*n)
 cracks=S(spine*.95+fine*.76)
 rgb=mix([30,18,16],[101,69,45],S(n*.7+soil*.24))+np.dstack([137*cracks,63*cracks,10*cracks])
 a=S(soil*.64+cracks*.94)*(1-.40*p)
 return rgba(rgb,a,9)
def pack(k,frames,pivot,role,cols):
 w,h=frames[0].size;n=len(frames);cols=min(cols,n);rows=math.ceil(n/cols);z=Image.new('RGBA',(w*cols,h*rows))
 for i,im in enumerate(frames):
  z.alpha_composite(im,(i%cols*w,i//cols*h));q=np.asarray(im);assert q[[0,-1],:,3].max()==q[:,[0,-1],3].max()==0 and not np.any((q[:,:,3]>=128)&(q[:,:,:3].min(-1)>200)),k
 tmp=OUT/f'.{k}.webp';z.save(tmp,lossless=True,method=5);sha=hashlib.sha256(tmp.read_bytes()).hexdigest();p=OUT/f'{k}-{sha[:8]}.webp';tmp.replace(p)
 return {'file':p.name,'frames':n,'cols':cols,'rows':rows,'cellW':w,'cellH':h,'atlasWidth':w*cols,'atlasHeight':h*rows,'frameMs':65,'blend':'source-over','pivot':pivot[0],'foot':pivot[1],'role':role,'generator':'scripts/hero/build-thach-thai-thien-tuc.py','sha256':sha,'bytes':p.stat().st_size}
def main():
 p=OUT/'provenance.json';P=json.loads(p.read_text());C=P['clips']
 for k in list(C):
  if k.startswith('vfx-ult-tt-'):(OUT/C.pop(k)['file']).unlink(missing_ok=True)
 old=C['vfx-ultimate']
 blocks=[('vfx-ult-tt-foot',[source(old,11,'foot')],(106,128),'owner frame11 stone sole separated from ground circle',1),
 ('vfx-ult-tt-seal',[source(old,f,'seal') for f in (0,1,2,3)],(95,44),'owner-painted gold floor seals',4),
 ('vfx-ult-tt-impact',[source(old,f,'impact') for f in (13,14,15,16,17,18,20,23)],(168,137),'owner-painted physical stomp frames13..23, no added hit',4),
 ('vfx-ult-tt-shadow',[shadow()],(130,60),'dark soft footprint shadow under physical stone',1),
 ('vfx-ult-tt-pressure',[pressure(f) for f in range(10)],(156,102),'one-shot irregular earth shock and rubble curtain',5),
 ('vfx-ult-tt-dust',[dust(f) for f in range(8)],(152,58),'thick dusty gusts from the ruptured earth',4),
 ('vfx-ult-tt-rock',[rock(f) for f in range(12)],(38,45),'individual faceted stone debris with amber veins',6),
 ('vfx-ult-tt-fissure',[fissure(f) for f in range(6)],(160,76),'radial earth faults: dark slabs and warm glowing edges',3)]
 for k,fs,o,r,c in blocks:C[k]=pack(k,fs,o,r,c)
 p.write_text(json.dumps(P,ensure_ascii=False,indent=2)+'\n');mb=sum(x['atlasWidth']*x['atlasHeight']*4/2**20 for k,x in C.items() if k.startswith('vfx-ult-tt-'))
 for k,x in C.items():
  if k.startswith('vfx-ult-tt-'):print(k,x['file'],x['bytes'],round(x['atlasWidth']*x['atlasHeight']*4/2**20,3))
 print('new decoded MiB:',round(mb,3));assert mb<7.3
if __name__=='__main__':main()
