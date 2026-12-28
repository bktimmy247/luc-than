#!/usr/bin/env python3
"""Tỏa Liên Tù Nữ standalone forged chains and padlock visual review.
Only authorized owner source is read. No production source writes or extra combat event.
"""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter
import numpy as np
import os,math,io,hashlib,base64,json,argparse
ROOT=Path(os.environ.get('TOALIEN_REPO_ROOT',Path(__file__).resolve().parents[2]))
VP=ROOT/'assets/vfx/toa-lien-tu-nu'
ULT=VP/'vfx-ultimate-0273bd01.webp';UH='0273bd0159f2d6d590af25adfde436051e9469d6586ae966c52cd9a288eabe8e'
BASIC=VP/'vfx-basic-6229c793.webp';BH='6229c7932b64a5492b5464d32e5b711d06838f9fb3a8335affc79ca9a3f8355a'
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

def lock(i):
 # Original carved lock face and shackle (not the surrounding generic radial VFX).
 im=owner(ULT,UH,13,392,202);mask=Image.new('L',im.size);d=ImageDraw.Draw(mask)
 d.polygon([(166,72),(169,60),(181,53),(194,51),(207,55),(219,70),(219,80),(230,86),(232,130),(220,142),(194,150),(164,140),(154,126),(153,90),(164,81)],fill=255)
 mask=mask.filter(ImageFilter.GaussianBlur(.8));z=np.asarray(im).copy();z[:,:,3]=(z[:,:,3].astype(float)*np.asarray(mask)/255).astype(np.uint8)
 im=Image.fromarray(z,'RGBA').crop((148,48,235,154)).resize((232,283),Image.Resampling.LANCZOS);aa=im.getchannel('A');im=im.filter(ImageFilter.UnsharpMask(radius=1.3,percent=185,threshold=2));im.putalpha(aa)
 z=np.asarray(im).astype(np.float32);n=noise(im.width,im.height,4123);rgb=z[:,:,:3];mx=rgb.max(-1);sat=mx-rgb.min(-1)
 # Lift the source steel rim into silver/bronze, retain the crimson enamel and carved glyphs exactly.
 neutral=sm((54-sat)/49);lift=sm((mx-26)/105)*(.72+.28*n)
 rgb*=1.0+.22*lift[:,:,None]
 rgb[:,:,0]+=17*lift+32*neutral*lift;rgb[:,:,1]+=8*lift+34*neutral*lift;rgb[:,:,2]+=6*lift+39*neutral*lift
 z[:,:,:3]=np.clip(rgb,0,198);z[z[:,:,3]==0,:3]=0
 out=Image.new('RGBA',(244,295));out.paste(Image.fromarray(z.astype(np.uint8),'RGBA'),(6,6));return out
def burst(i):
 im=owner(ULT,UH,15+i,392,202).crop((72,0,318,202));return grade(im,(254,210),.05)
def sweep(i):return grade(owner(BASIC,BH,i+1,356,169).crop((0,16,280,154)),(288,146),.045)
def foot(i):return grade(owner(BASIC,BH,i+10,356,169).crop((112,27,252,138)),(148,119),.045)
def link(i):
 # 3D rounded capsule link with rectangular bore. 3 projected roll variants + small roughness variations.
 # A hollow solid iron cross-section, beveled reflected rim and directional ambient occlusion.
 w,h=128,84;x,y=grid(w,h);n=noise(w,h,1151+i%2);z=noise(w,h,281)
 # Device-space capsule distance; alternating roll makes the narrow edge links pass through face links.
 roll=[1,.69,.86][i%3];v=y/roll;half=.31;cx=np.sign(x)*np.maximum(0,np.abs(x)-half);r=np.sqrt(cx*cx+(v*.79)**2)
 outer=.58;inner=.21;mid=(outer+inner)/2;tube=(outer-inner)/2;zsurf=np.sqrt(np.maximum(0,1-((r-mid)/tube)**2))
 a=sm((outer-r)/.035)*sm((r-inner)/.030);nx=(r-mid)/tube*cx/np.maximum(.001,r);ny=(r-mid)/tube*(v*.79)/np.maximum(.001,r)
 spec=sm((-.48*nx-.73*ny+.67*zsurf+.14)/1.22)**1.9;rim=np.exp(-((r-(outer-.025))/.024)**2);bore=np.exp(-((r-(inner+.016))/.022)**2)
 scratch=np.exp(-np.abs(np.sin((x*.7+y*.13+n*.05)*86))/.09)*.09;shade=np.clip(.18+.49*spec+.25*n+.16*z-scratch,0,1);rust=np.maximum(0,np.sin((x+n*.18)*23+y*9))**7*.20
 hot=np.exp(-((v-.32)/.21)**2)*(.20+.6*n)
 # Cool forged steel, worn tarnish and warm red underside reflection; not a glowing tube.
 rgb=(32+143*shade+100*rim-49*bore+29*hot+rust*56,30+138*shade+92*rim-48*bore+7*hot+rust*17,34+152*shade+96*rim-43*bore+3*hot)
 return rgba(rgb,a,x,y,.04)
def smoke(i):
 w,h=380,256;x,y=grid(w,h);n=noise(w,h,9152);n2=noise(w,h,128+i);u=x+.2*(n-.5)+.12*np.sin(y*5+i*.6);v=y+.19*(n2-.5);body=np.zeros_like(x)
 for j in range(8):
  px=(j-3.5)*.19+.13*math.sin(j+i*.48);py=.05+.28*math.cos(j*1.8+i*.6)
  body+=np.exp(-(((u-px)/(.25+.05*math.cos(j)**2))**2+((v-py)/(.35+.07*math.sin(j+i)**2))**2)*2.8)*(.46+.40*math.sin(j+i*.6)**2)
 density=np.clip(body*(.55+.77*n2),0,1)*np.exp(-((x/.92)**6+(y/.90)**6))
 l=np.clip(.23+.58*n+.32*n2,0,1);edge=np.clip((n2-.28)*1.6,0,1);hot=sm((v+.35)/.91)*edge
 return rgba((18+43*l+92*hot,13+26*l+22*hot,20+35*l+42*hot),density*.86,x,y)
def fragment(i):
 w=h=92;x,y=grid(w,h);rng=np.random.default_rng(1593+i);n=noise(w,h,187+i)
 angles=np.linspace(0,math.tau,5,endpoint=False)+rng.uniform(-.16,.16,5);rad=rng.uniform(.37,.73,5);pts=np.stack([rad*np.cos(angles),rad*np.sin(angles)],-1);inside=np.zeros_like(x,bool);edge=np.full_like(x,3.)
 for j in range(len(pts)):
  ax,ay=pts[j];bx,by=pts[(j+1)%len(pts)];dx=bx-ax;dy=by-ay
  inside^=((ay>y)!=(by>y))&(x<(bx-ax)*(y-ay)/(by-ay+1e-8)+ax)
  t=np.clip(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy+1e-8),0,1);edge=np.minimum(edge,np.sqrt((x-ax-t*dx)**2+(y-ay-t*dy)**2))
 facet=np.clip(.22+.41*np.cos(np.floor((np.arctan2(y,x)+math.pi)*1.6)*1.6+i)+.53*n,0,1);bevel=np.exp(-edge/.045);hot=np.exp(-((y-.3)/.24)**2)*.75
 return rgba((32+104*facet+64*bevel+26*hot,22+89*facet+37*bevel,29+93*facet+39*bevel+11*hot),inside*sm(edge/.024),x,y)
SPECS={
 'vfx-tl-lock':(lock,1,1,90,'Actual owner prison padlock with embossed red glyph and iron shackle',ULT,UH,[13]),
 'vfx-tl-burst':(burst,8,4,90,'Original lock fracture and red/purple impact shapes',ULT,UH,list(range(15,23))),
 'vfx-tl-sweep':(sweep,4,4,60,'Owner original ATK chain sweeps',BASIC,BH,list(range(1,5))),
 'vfx-tl-foot':(foot,2,2,60,'Source purple lingering links under targets',BASIC,BH,[10,11]),
 'vfx-tl-link':(link,6,3,60,'Forged iron true hollow 3D cross-section and alternating projection',None,None,None),
 'vfx-tl-smoke':(smoke,6,3,80,'Dark red iron-dust volume, non-neon',None,None,None),
 'vfx-tl-fragment':(fragment,8,4,60,'Angular metal splinters with bevel and warm reflection',None,None,None),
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
  m=dict(file=key+'-'+sha[:8]+'.webp',frames=n,cols=cols,rows=rows,cellW=w,cellH=h,atlasWidth=w*cols,atlasHeight=h*rows,frameMs=ms,blend='source-over',role=role,sha256=sha,bytes=len(raw),generator='build-toa-lien-chain-review.py',keying='seeded original material with alpha feather, capped near-white')
  if source is not None:m.update(sourceClip=source.name,sourceSha256=digest,sourceFrames=frames,keying='owner original lock and chain geometry, fixed alpha crop and feather, soft near-white cap')
  result[key]=(m,raw);preview[key]=imgs[min(n-1,3)]
 return result,preview


if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('out');a=p.parse_args();result,prev=bake();out=Path(a.out);out.mkdir(parents=True,exist_ok=True)
 for m,b in result.values():(out/m['file']).write_bytes(b)
 (out/'provenance-concept.json').write_text(json.dumps({k:m for k,(m,_) in result.items()},ensure_ascii=False,indent=2))
