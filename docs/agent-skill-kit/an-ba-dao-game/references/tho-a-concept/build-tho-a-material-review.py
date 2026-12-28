#!/usr/bin/env python3
"""Original Thổ A material VFX, source spear frame and deterministic procedural textures.
No video or other game art fetched. Only the owner's existing atlas is read. Source hit plan unchanged.
Usage: python scripts/hero/build-tho-a-material.py assets/vfx/tho-a
"""
from pathlib import Path
from PIL import Image, ImageDraw
import numpy as np
import sys, math, io, base64, hashlib, json, argparse, os
ROOT=Path(os.environ.get('THOA_REPO_ROOT',Path(__file__).resolve().parents[2]))
SOURCE=ROOT/"assets/vfx/tho-a/vfx-ultimate-a04eb690.webp"
SOURCE_HASH="a04eb690070e9acce5fee4959a908e07d14ccfe4cba502f7423cd9a5ae69092a"
def grid(w,h):
 y,x=np.mgrid[-1:1:complex(h),-1:1:complex(w)];return x,y
def smooth(v): v=np.clip(v,0,1);return v*v*(3-2*v)
def noise(w,h,seed):
 rng=np.random.default_rng(seed); out=np.zeros((h,w),np.float32)
 for n,k in [(5,.43),(12,.28),(27,.18),(65,.075),(140,.035)]:
  a=(rng.random((n,n))*255).astype(np.uint8)
  out+=np.asarray(Image.fromarray(a).resize((w,h),Image.Resampling.BICUBIC),dtype=np.float32)/255*k
 return out
def rgba(rgb,a,x,y):
 a=np.clip(a,0,1)*smooth((1-np.abs(x))/.09)*smooth((1-np.abs(y))/.09)
 px=np.zeros((x.shape[0],x.shape[1],4),np.uint8)
 px[:,:,:3]=np.clip(np.stack(rgb,-1),0,198).astype(np.uint8)
 px[:,:,3]=np.rint(a*255).astype(np.uint8);px[px[:,:,3]==0,:3]=0
 return Image.fromarray(px,'RGBA')
def spear(_):
 raw=SOURCE.read_bytes();assert hashlib.sha256(raw).hexdigest()==SOURCE_HASH
 im=Image.open(io.BytesIO(raw)).convert('RGBA'); f=6
 # Source 6 is complete before contact: real blade, shaft, red feathers. Rotate the painted spear so its blade
 # leads along +x exactly as the native trajectory expects. Do not repurpose the source green impact as a projectile.
 c=im.crop((f%8*392,f//8*202,(f%8+1)*392,(f//8+1)*202))
 c=c.rotate(35,resample=Image.Resampling.BICUBIC,expand=True)
 a=np.asarray(c); ys,xs=np.where(a[:,:,3]>18); c=c.crop((max(0,xs.min()-3),max(0,ys.min()-3),min(c.width,xs.max()+4),min(c.height,ys.max()+4)))
 p=np.asarray(c).astype(np.float32);rgb=p[:,:,:3]/255
 # Preserve fine metal reflections but keep luminance capped below near-white.
 p[:,:,:3]=np.clip(np.power(rgb,.87)*.80,0,.78)*255
 p[p[:,:,3]==0,:3]=0
 c=Image.fromarray(p.astype(np.uint8),'RGBA')
 w,h=672,248; scale=min((w-10)/c.width,(h-10)/c.height)
 c=c.resize((round(c.width*scale),round(c.height*scale)),Image.Resampling.LANCZOS)
 out=Image.new('RGBA',(w,h));out.paste(c,((w-c.width)//2,(h-c.height)//2));p=np.asarray(out).copy();p[:,:,:3]=np.minimum(p[:,:,:3],198);return Image.fromarray(p,'RGBA')
def terrain(i):
 w,h=380,162;x,y=grid(w,h);r=np.sqrt(x*x+y*y);theta=np.arctan2(y,x);n=noise(w,h,301);n2=noise(w,h,990)
 q=i/5;rr=r*(1+.11*(n2-.5)+.065*np.sin(theta*11));extent=.48+.44*q
 ground=smooth((extent-rr)/.18)*np.clip(.31+1.13*n2,0,1)
 rng=np.random.default_rng(718);dist=np.full_like(x,3.0);edge=np.full_like(x,0.0)
 # Build a real branching fracture map once. Irregular segments, short branches and angular rock wedges
 # open outward; no repeated radial flower or parallel ornamental ring.
 def seg(A,B,width):
  nonlocal dist
  ax,ay=A;bx,by=B;dx=bx-ax;dy=by-ay
  t=np.clip(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy+1e-6),0,1)
  dd=np.sqrt((x-ax-t*dx)**2+(y-ay-t*dy)**2)+.012*(n-.5)
  dist=np.minimum(dist,dd/(width+1e-6))
 for j in range(13):
  ang=j*math.tau/13+rng.uniform(-.18,.18);ln=rng.uniform(.55,1.0);L=.16+.84*ln
  pts=[(0,0)]
  for k in range(1,6):
   v=L*k/5;aa=ang+rng.uniform(-.15,.15);pts.append((math.cos(aa)*v,math.sin(aa)*v))
  for k in range(5):
   seg(pts[k],pts[k+1],(.012+rng.random()*.012)*(1-k*.12))
  if j%3!=0:
   a=pts[2];d=ang+rng.choice([-1,1])*rng.uniform(.30,.73);v=rng.uniform(.14,.28);b=(a[0]+math.cos(d)*v,a[1]+math.sin(d)*v);seg(a,b,.010);c=(b[0]+math.cos(d-.17)*v*.7,b[1]+math.sin(d-.17)*v*.7);seg(b,c,.006)
 fissure=np.exp(-dist*dist*1.2)*ground
 # Edges catch a very narrow warm reflection, not a glowing line across the whole platform.
 lip=np.exp(-((dist-1.2)/.42)**2)*ground*(.32+.58*n)
 grain=(n-.28)*.88+(n2-.33)*.68
 ridge=np.exp(-((rr-extent*.76)/.18)**2)*ground*(.18+.55*n2)
 light=np.clip(.17+grain+ridge*.21,0,1)
 red=(35+87*light)*(1-.88*fissure)+lip*51
 green=(26+63*light)*(1-.92*fissure)+lip*39
 blue=(15+37*light)*(1-.94*fissure)+lip*17
 dust=np.exp(-((rr-(extent-.08))/.18)**2)*np.clip((n-.24)*2,0,.62)
 a=np.clip(ground*.89+dust*.36+fissure*.18,0,.96)
 return rgba((red,green,blue),a,x,y)
def dust(i):
 w,h=316,246;x,y=grid(w,h);n=noise(w,h,418);n2=noise(w,h,991+i)
 q=i/5; u=x+.12*np.sin(y*4.5+i*.8)+.23*(n-.5);v=y+.13*np.sin(x*4+i*.6)
 # textured, scalloped lobes; wider, denser foot and thinner top, no geometric rings.
 core=np.exp(-((u/.70)**2+((v+.12)/.52)**2)*2)
 curls=np.zeros_like(x)
 for j in range(5):
  cx=(j-2)*.27+.10*math.sin(j*3+i*.6);cy=-.12-.13*math.sin(j*1.9+i*.8)
  g=((u-cx)/(.26+.08*math.sin(j+1)**2))**2+((v-cy)/(.40+.05*q))**2
  curls+=np.exp(-g*2.9)*(.65+.24*math.sin(j*1.2+i*.9)**2)
 density=np.clip((core*.50+curls*.55)*(n*.68+n2*.65+.12),0,1)
 wisp=np.clip((density-.024)*1.34,0,.87)
 shade=np.clip(n2*.76+n*.52+.24*(.2-y),0,1)
 return rgba((65+121*shade,43+100*shade,24+67*shade),wisp,x,y)
def wind(i):
 w,h=352,100;x,y=grid(w,h);n=noise(w,h,144+i);t=(x+1)/2;phase=i*.8
 # material aerodynamic strips converge into the point of the spear. Layer widths and color are asymmetric.
 mask=np.zeros_like(x);bright=np.zeros_like(x)
 for j in range(9):
  c=(j-4)*.123*(1-t)**.35+.10*np.sin(t*5+j+phase)+.09*(n-.5)
  width=(.021+.024*math.sin(j+2)**2)*(.55+.45*(1-t))
  g=np.exp(-((y-c)/width)**2)*(t**.42)*smooth((1-t)/.08)
  mask=np.maximum(mask,g*(.32+.55*math.sin(j*2.1)**2));bright=np.maximum(bright,g*(.20+.42*math.sin(j*5.4)**2))
 bulk=np.exp(-((y+.08*np.sin(t*7+phase))/.27)**2)*np.sin(t*math.pi)**.55
 a=np.clip(mask*.72+bulk*.25,0,.87)
 return rgba((65+93*bright+25*bulk,52+80*bright+25*bulk,24+53*bright),a,x,y)
def shard(i):
 w=h=96;x,y=grid(w,h);n=noise(w,h,782+i)
 rng=np.random.default_rng(112+i); angles=np.linspace(0,math.tau,8,endpoint=False)+rng.uniform(-.18,.18,8)
 rad=rng.uniform(.38,.75,8);pts=np.stack([rad*np.cos(angles),rad*np.sin(angles)],-1)
 inside=np.zeros_like(x,dtype=bool);edge=np.full_like(x,3.0)
 for j in range(len(pts)):
  ax,ay=pts[j];bx,by=pts[(j+1)%len(pts)];dx=bx-ax;dy=by-ay
  inside^=((ay>y)!=(by>y))&(x<(bx-ax)*(y-ay)/(by-ay+1e-8)+ax)
  t=np.clip(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy+1e-8),0,1)
  edge=np.minimum(edge,np.sqrt((x-ax-t*dx)**2+(y-ay-t*dy)**2))
 theta=np.arctan2(y,x);facet=.35+.30*np.cos(np.floor((theta+math.pi)*1.4)*1.3+i)+n*.30
 bevel=np.exp(-edge/.038);light=np.clip(facet+bevel*.27,0,1)
 a=smooth(edge/.04)*inside
 return rgba((30+117*light,23+82*light,14+44*light),a,x,y)
SPECS={
 "vfx-thoa-javelin":(spear,1,1,1000,"Owner's original frame 6 pre-impact pointed spear, canonical +x flight; original land splash remains"),
 "vfx-thoa-terrain":(terrain,6,3,70,"Textured broken earth and radial fissure with deep ash/material edge"),
 "vfx-thoa-dust":(dust,6,3,76,"Dense rear and face-readable foreground mineral dust curls"),
 "vfx-thoa-wind":(wind,4,2,72,"Long directional tapering wind strip behind blade"),
 "vfx-thoa-shard":(shard,6,3,80,"Small faceted earth fragments with realistic depth")
}
def bake():
 result={}; previews={}
 for key,(fn,n,cols,ms,role) in SPECS.items():
  imgs=[fn(i) for i in range(n)];w,h=imgs[0].size; rows=(n+cols-1)//cols
  sh=Image.new('RGBA',(w*cols,h*rows))
  for i,im in enumerate(imgs):
   p=np.asarray(im);a=p[:,:,3]; assert a[0].max()==a[-1].max()==a[:,0].max()==a[:,-1].max()==0
   assert not np.any((a>=128)&(p[:,:,:3].min(axis=-1)>200)); assert (a>0).sum()>100
   sh.paste(im,(i%cols*w,i//cols*h))
  z=io.BytesIO();sh.save(z,'WEBP',lossless=True,method=6);raw=z.getvalue();sha=hashlib.sha256(raw).hexdigest()
  meta=dict(file=key+'-'+sha[:8]+'.webp',frames=n,cols=cols,rows=rows,cellW=w,cellH=h,atlasWidth=w*cols,atlasHeight=h*rows,frameMs=ms,blend='source-over',pivot=w//2,foot=h//2,role=role,keying='original alpha/seeded textures with feathered borders, no near-white',generator='scripts/hero/build-tho-a-material.py',sha256=sha,bytes=len(raw))
  if key=='vfx-thoa-javelin':meta.update(sourceClip=SOURCE.name,sourceSha256=SOURCE_HASH,sourceFrames=[6],keying='owner pre-impact frame 6; rotated 35 degrees to canonical +x and alpha-cropped; original weapon silhouette & texture')
  result[key]=(meta,raw);previews[key]=imgs[min(2,n-1)]
 return result,previews
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('out',nargs='?');p.add_argument('--stdout',action='store_true');p.add_argument('--preview',action='store_true');a=p.parse_args()
 result,preview=bake()
 if a.preview:
  stage=Image.new('RGBA',(760,640),(31,24,20,255))
  stage.alpha_composite(preview['vfx-thoa-terrain'],(190,425));stage.alpha_composite(preview['vfx-thoa-dust'],(230,290));stage.alpha_composite(preview['vfx-thoa-wind'],(80,250));stage.alpha_composite(preview['vfx-thoa-javelin'],(0,180));stage.alpha_composite(preview['vfx-thoa-shard'],(610,405));z=io.BytesIO();stage.convert('RGB').save(z,'JPEG',quality=94);print(base64.b64encode(z.getvalue()).decode())
 elif a.stdout:
  for key,(m,b) in result.items():print(json.dumps([key,m,base64.b64encode(b).decode()],separators=(',',':')))
 else:
  if not a.out:p.error('output directory required')
  out=Path(a.out);out.mkdir(parents=True,exist_ok=True)
  for m,b in result.values():(out/m['file']).write_bytes(b)
  print(json.dumps({k:v[0] for k,v in result.items()},indent=2))
