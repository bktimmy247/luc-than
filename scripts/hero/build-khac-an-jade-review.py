#!/usr/bin/env python3
"""Khắc Ấn Lão Tượng standalone heavy jade seal review.
Only authorized owner source is read. No production source writes or extra combat event.
"""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter
import numpy as np
import os,math,io,hashlib,base64,json,argparse
ROOT=Path(os.environ.get('KHACAN_REPO_ROOT',Path(__file__).resolve().parents[2]))
VP=ROOT/'assets/vfx/khac-an-lao-tuong'
ULT=VP/'vfx-ultimate-5159d1ab.webp';UH='5159d1ab55a111c0bfbf13a87e1458cbb566f17466bd68ff5fe98d11d7578732'
BASIC=VP/'vfx-basic-aeb1a9fc.webp';BH='aeb1a9fc3151682d55c86f81a71f407b966ad2d8c50dfa3290b738ac65b6b60c'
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
def seal(i):
 # Original carved beast handle, carved glyphs and dark jade side face; mask out the separate halo.
 im=owner(ULT,UH,11,456,202);mask=Image.new('L',im.size);d=ImageDraw.Draw(mask)
 d.polygon([(192,12),(204,4),(223,5),(240,12),(246,26),(247,40),(258,43),(258,93),(239,108),(187,97),(189,42),(194,33)],fill=255)
 mask=mask.filter(ImageFilter.GaussianBlur(.8));z=np.asarray(im).copy();z[:,:,3]=(z[:,:,3].astype(float)*np.asarray(mask)/255).astype(np.uint8)
 im=Image.fromarray(z,'RGBA').crop((183,1,263,112)).resize((240,333),Image.Resampling.LANCZOS)
 originalAlpha=im.getchannel('A');im=im.filter(ImageFilter.UnsharpMask(radius=1.5,percent=165,threshold=2));im.putalpha(originalAlpha)
 z=np.asarray(im).astype(np.float32);n=noise(240,333,325);x,y=grid(240,333)
 # Mild material grading, retain bronze embossing and the original glyph design.
 rgb=z[:,:,:3];hi=np.maximum(0,n-.30)*32;rgb[:,:,0]=rgb[:,:,0]*.95+hi*.45;rgb[:,:,1]=rgb[:,:,1]*1.08+hi*.80;rgb[:,:,2]=rgb[:,:,2]*1.02+hi*.52
 z[:,:,:3]=np.clip(rgb,0,198);z[z[:,:,3]==0,:3]=0
 out=Image.new('RGBA',(252,345));out.paste(Image.fromarray(z.astype(np.uint8),'RGBA'),(6,6));return out
def portal(i):return grade(owner(ULT,UH,i,456,202).crop((182,2,306,178)),(132,184),.035)
def contact(i):
 im=owner(ULT,UH,13+i,456,202);z=np.asarray(im).copy()
 # Reuse original shards and pressure at ground; occlude old stamp so there's exactly one body.
 mask=Image.new('L',im.size,255);d=ImageDraw.Draw(mask);d.polygon([(130,0),(302,0),(302,118),(274,150),(154,150),(130,111)],fill=0)
 mask=mask.filter(ImageFilter.GaussianBlur(5));z[:,:,3]=(z[:,:,3].astype(float)*np.asarray(mask)/255).astype(np.uint8)
 return grade(Image.fromarray(z,'RGBA').crop((7,68,452,202)),(453,142),.045)
def gold(i):
 im=owner(BASIC,BH,3,300,186);mask=Image.new('L',im.size);d=ImageDraw.Draw(mask)
 d.polygon([(93,29),(171,40),(167,114),(83,105)],fill=255);mask=mask.filter(ImageFilter.GaussianBlur(.8));z=np.asarray(im).copy();z[:,:,3]=(z[:,:,3].astype(float)*np.asarray(mask)/255).astype(np.uint8)
 im=Image.fromarray(z,'RGBA').crop((76,23,176,119)).resize((190,182),Image.Resampling.LANCZOS)
 return grade(im,(198,190),.03)
def imprint(i):return grade(owner(BASIC,BH,i+12,300,186).crop((72,98,278,162)),(214,72),.04)
def dust(i):
 w,h=384,280;x,y=grid(w,h);n=noise(w,h,2231);n2=noise(w,h,913+i);u=x+.24*(n-.5)+.10*np.sin(y*5+i*.6);v=y+.21*(n2-.5);body=np.zeros_like(x)
 for j in range(9):
  px=(j-4)*.16+.09*math.sin(j+i*.3);py=.07+.23*math.cos(j*1.7+i*.6)
  body+=np.exp(-(((u-px)/(.19+.05*math.cos(j)**2))**2+((v-py)/(.28+.08*math.sin(j+i)**2))**2)*2.3)*(.49+.37*math.sin(j+i*.6)**2)
 density=np.clip(body*(.55+.77*n2),0,1)*np.exp(-((x/.91)**6+(y/.88)**6))
 l=np.clip(.23+.58*n+.32*n2,0,1);edge=np.clip((n2-.31)*1.5,0,1);jade=sm((v+.4)/.92)*edge
 return rgba((18+63*l+31*jade,23+58*l+91*jade,27+50*l+68*jade),density*.89,x,y)
def press(i):
 # A square heavy stamp relief impressed into stone, deep sides and mineral veining.
 w,h=384,220;x,y=grid(w,h);n=noise(w,h,721);n2=noise(w,h,966+i);q=i/5
 u=x+.055*(n-.5);v=y+.05*(n2-.5)
 r=np.maximum(np.abs(u),np.abs(v)*.94);R=.43+.27*q
 ground=sm((R+.11-r)/.13);bevel=np.exp(-((r-R)/.036)**2);inner=np.exp(-((r-R*.76)/.020)**2)
 lines=np.zeros_like(x)
 for a in [-.45,-.16,.15,.45]:
  lines+=np.exp(-((u-a*R)/.014)**2)*sm((R*.64-np.abs(v))/.08)
  lines+=np.exp(-((v-a*R)/.014)**2)*sm((R*.64-np.abs(u))/.08)
 # A recessed square slab remains in the footprint. Small irregular fracture extensions, no bloom ring.
 d=np.full_like(x,4.);rng=np.random.default_rng(229)
 for j in range(10):
  th=math.tau*j/10+rng.uniform(-.18,.18);px=math.cos(th)*R*.99;py=math.sin(th)*R*.99
  for k in range(4):
   ll=.08+rng.random()*.06;a=th+rng.uniform(-.5,.5);dx=math.cos(a)*ll;dy=math.sin(a)*ll
   t=np.clip(((u-px)*dx+(v-py)*dy)/(dx*dx+dy*dy),0,1);dist=np.sqrt((u-px-t*dx)**2+(v-py-t*dy)**2)
   d=np.minimum(d,dist/(.013-k*.0018));px+=dx;py+=dy
 crack=np.exp(-d*d)*sm((.96-r)/.15);l=np.clip(.25+.5*n+.45*n2,0,1)
 face=ground*(.72-.35*lines);r1=(29+71*l)*face+bevel*61+inner*36+crack*41;g1=(48+75*l)*face+bevel*111+inner*74+crack*95;b1=(43+65*l)*face+bevel*81+inner*51+crack*68
 alpha=np.clip(ground*.82+bevel*.25+crack*.83,0,.96)
 return rgba((r1,g1,b1),alpha,x,y)
def shard(i):
 w=h=94;x,y=grid(w,h);rng=np.random.default_rng(722+i);n=noise(w,h,795+i)
 angles=np.linspace(0,math.tau,6,endpoint=False)+rng.uniform(-.18,.18,6);rad=rng.uniform(.34,.76,6);pts=np.stack([rad*np.cos(angles),rad*np.sin(angles)],-1);inside=np.zeros_like(x,bool);edge=np.full_like(x,3.)
 for j in range(len(pts)):
  ax,ay=pts[j];bx,by=pts[(j+1)%len(pts)];dx=bx-ax;dy=by-ay
  inside^=((ay>y)!=(by>y))&(x<(bx-ax)*(y-ay)/(by-ay+1e-8)+ax)
  t=np.clip(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy+1e-8),0,1);edge=np.minimum(edge,np.sqrt((x-ax-t*dx)**2+(y-ay-t*dy)**2))
 facet=np.clip(.18+.46*np.cos(np.floor((np.arctan2(y,x)+math.pi)*1.75)*1.75+i)+.62*n,0,1)
 vein=np.exp(-np.abs(np.sin((x*.8+y*.5+n*.26)*13))/.10);bevel=np.exp(-edge/.045)
 return rgba((13+75*facet+39*vein+48*bevel,31+125*facet+34*vein+53*bevel,26+96*facet+29*vein+42*bevel),inside*sm(edge/.025),x,y)
SPECS={
 'vfx-ka-seal':(seal,1,1,80,'Original embossed jade beast-handled seal, separated from portal, scaled as material.',ULT,UH,[11]),
 'vfx-ka-portal':(portal,6,3,90,'Original jade glyph halo only, subordinate to material seal',ULT,UH,list(range(6))),
 'vfx-ka-contact':(contact,7,3,80,'Original contact shards and pressure with duplicate old seal removed',ULT,UH,list(range(13,20))),
 'vfx-ka-gold':(gold,1,1,100,'Original carved golden seal for cosmetic secondary stamp',BASIC,BH,[3]),
 'vfx-ka-imprint':(imprint,3,3,80,'Original lingering red-gold glyph footprint',BASIC,BH,[12,13,14]),
 'vfx-ka-dust':(dust,6,3,80,'Dense blue-jade mineral dust with textured folds',None,None,None),
 'vfx-ka-press':(press,6,3,80,'Square carved stone pressure relief and fractures',None,None,None),
 'vfx-ka-shard':(shard,8,4,60,'Angular jade debris, mineral veins and beveled facets',None,None,None),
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
  m=dict(file=key+'-'+sha[:8]+'.webp',frames=n,cols=cols,rows=rows,cellW=w,cellH=h,atlasWidth=w*cols,atlasHeight=h*rows,frameMs=ms,blend='source-over',role=role,sha256=sha,bytes=len(raw),generator='build-khac-an-jade-review.py',keying='seeded original material with alpha feather, capped near-white')
  if source is not None:m.update(sourceClip=source.name,sourceSha256=digest,sourceFrames=frames,keying='owner original jade seal and impact geometry, fixed alpha crop and feather, soft near-white cap')
  result[key]=(m,raw);preview[key]=imgs[min(n-1,3)]
 return result,preview

if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('out');a=p.parse_args();result,prev=bake();out=Path(a.out);out.mkdir(parents=True,exist_ok=True)
 for m,b in result.values():(out/m['file']).write_bytes(b)
 (out/'provenance-concept.json').write_text(json.dumps({k:m for k,(m,_) in result.items()},ensure_ascii=False,indent=2))
