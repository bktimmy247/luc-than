#!/usr/bin/env python3
"""Triều Cốt Bà Bóng standalone haunted wreck tide concept.
Only authorized owner source is read. No production source writes or extra combat event.
"""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter
import numpy as np
import os,math,io,hashlib,base64,json,argparse
ROOT=Path(os.environ.get('TRIEUCOT_REPO_ROOT',Path(__file__).resolve().parents[2]))
VP=ROOT/'assets/vfx/trieu-cot-ba-bong'
ULT=VP/'vfx-ultimate-1c8fddc8.webp';UH='1c8fddc86a1e9081ffb09f410c1642d0fd865653433661f0147f06422d4abd70'
BASIC=VP/'vfx-basic-b4d8708c.webp';BH='b4d8708c3b1ccc4547f6b1d4de88a1ca21b0e3a9aab6840e44c6a6e2f6eaba04'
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

def water_owner(i):
 # Original purple ocean curl with fish skeleton and wreckage inside; no new character/boat.
 im=owner(ULT,UH,i+3,448,202).crop((144,0,360,181));return grade(im,(224,189),.045)
def fish(i):
 # Original central fish-bone spine and skull from the wave, selected by a fixed feathered contour:
 # same owner motif riding the water surface, not a new summoned actor.
 im=owner(ULT,UH,8,448,202);mask=Image.new('L',im.size);d=ImageDraw.Draw(mask)
 d.polygon([(238,39),(255,37),(267,43),(279,55),(285,74),(279,91),(271,100),(257,98),(259,82),(257,63),(244,56)],fill=255)
 mask=mask.filter(ImageFilter.GaussianBlur(1.0));z=np.asarray(im).copy();z[:,:,3]=(z[:,:,3].astype(float)*np.asarray(mask)/255).astype(np.uint8)
 im=Image.fromarray(z,'RGBA').crop((234,32,290,104)).resize((112,144),Image.Resampling.LANCZOS);aa=im.getchannel('A');im=im.filter(ImageFilter.UnsharpMask(radius=1.2,percent=115,threshold=2));im.putalpha(aa)
 return grade(im,(120,152),.035)
def crash(i):return grade(owner(ULT,UH,i+13,448,202).crop((15,0,445,202)),(438,210),.048)
def hand(i):
 im=owner(BASIC,BH,i+8,300,164).crop((52,4,230,158));return grade(im,(186,162),.04)
def bones(i):
 im=owner(BASIC,BH,i+14,300,164).crop((34,9,270,157));return grade(im,(244,156),.04)
def swell(i):
 # Thick dark ocean crest: curved liquid sheet with turbulence/ridges and foam lip, not a glowing ring.
 w,h=304,264;x,y=grid(w,h);n=noise(w,h,225);n2=noise(w,h,111+i);q=i/5
 # A 5-lobed crest bends over; cross-section of the dark underbelly compresses inward.
 u=x+.10*np.sin(y*4+i*.45)+.21*(n-.5);v=y+.10*np.sin(x*5+i*.57)+.17*(n2-.5)
 theta=np.arctan2(v+.04,u+.05);r=np.sqrt((u+.05)**2+(v+.04)**2)
 span=.42+.05*math.sin(i*.55);center=.65+.045*np.sin(theta*5+i*.5)
 arc=sm((theta+2.96)/.25)*sm((.70-theta)/.25)
 band=r-center;sheet=sm((span-np.abs(band))/.12)*arc
 # Cut the curl lip diagonally; a thick swell is connected at the base with a broad shelf of water.
 base=np.exp(-((u+.04)/.72)**6-((v-.66)/.24)**4)
 ripple=(.52+.48*np.sin(r*28-theta*1.8+i*.44+4*n+1.5*n2)**2)
 foam=np.exp(-((band-.025)/.048)**2)*arc*(.22+.75*ripple)*(.49+.51*n2)
 fold=np.exp(-((band+.19)/.14)**2)*arc
 l=np.clip(.18+.40*n+.30*n2+.28*ripple,0,1)
 dark=np.exp(-((band+.08)/.14)**2)*arc
 a=np.clip((sheet*.86+base*.94)*(.75+.25*n2),0,.93)
 # Indigo/purple black water; pale-lilac foam capped, reflections on liquid creases.
 rr=(17+63*l)*(1-.35*dark)+foam*128+fold*15;gg=(14+48*l)*(1-.46*dark)+foam*95+fold*14;bb=(31+98*l)*(1-.18*dark)+foam*89+fold*23
 return rgba((rr,gg,bb),a,x,y)
def pool(i):
 # Wet stone/undertow surface with currents curving into a dark central pool. No flat disc outline.
 w,h=368,184;x,y=grid(w,h);n=noise(w,h,441);n2=noise(w,h,731+i);u=x+.12*(n-.5);v=y+.13*(n2-.5);r=np.sqrt(u*u+v*v);theta=np.arctan2(v,u);q=i/7
 R=.56+.29*q;rr=r*(1+.06*np.sin(theta*5+i*.4)+.13*(n-.5));body=sm((R-rr)/.21)*(.51+.48*n)
 streak=(.5+.5*np.sin((u*.27+v*.77+r*.25)*39-theta*2.5+i*.65+14*n2+7*n))**8
 swirl=streak*body*(.35+.65*n2)*sm((r-.10)/.35);l=np.clip(.17+.53*n+.38*n2,0,1)
 edge=np.exp(-((rr-R*.81)/.10)**2)*(.24+.76*n2)*body*.46
 return rgba((11+54*l+68*swirl+24*edge,13+46*l+51*swirl+18*edge,26+83*l+88*swirl+29*edge),np.clip(body*.94+swirl*.25,0,.94),x,y)
def mist(i):
 w,h=320,224;x,y=grid(w,h);n=noise(w,h,1271);n2=noise(w,h,132+i);u=x+.24*(n-.5)+.12*np.sin(y*4+i*.62);v=y+.2*(n2-.5);body=np.zeros_like(x)
 for j in range(9):
  px=(j-4)*.17+.11*math.sin(j+i*.4);py=.04+.26*math.cos(j*1.5+i*.6)
  body+=np.exp(-(((u-px)/(.21+.07*math.cos(j)**2))**2+((v-py)/(.32+.08*math.sin(j+i)**2))**2)*2.4)*(.48+.37*math.sin(j+i*.6)**2)
 density=np.clip(body*(.51+.81*n2),0,1)*np.exp(-((x/.91)**6+(y/.90)**6))
 l=np.clip(.18+.54*n+.36*n2,0,1);edge=np.clip((n2-.27)*1.6,0,1);glow=sm((v+.3)/.92)*edge
 return rgba((15+55*l+44*glow,13+42*l+33*glow,29+84*l+58*glow),density*.87,x,y)
def spray(i):
 w,h=86,108;x,y=grid(w,h);n=noise(w,h,451+i);th=np.arctan2(y,x);r=np.sqrt(x*x+y*y);u=x+.12*np.sin(y*5+i);v=y
 # Tear-shaped droplet. Dark purple body and lilac reflected shoulder.
 body=sm((1-((u/(.46+.14*(v+1)))**2+((v-.12)/.66)**2))/.19)
 l=np.exp(-((u+.11)/.18)**2-((v+.07)/.36)**2)*(.52+.48*n)
 return rgba((34+83*l+18*n,27+76*l+19*n,61+119*l+20*n),body*(.65+.25*n),x,y)
def bone_chip(i):
 w,h=90,94;x,y=grid(w,h);rng=np.random.default_rng(382+i);n=noise(w,h,480+i)
 th=np.linspace(0,math.tau,6,endpoint=False)+rng.uniform(-.16,.16,6);rad=rng.uniform(.28,.70,6);pts=np.stack([rad*np.cos(th),rad*np.sin(th)],-1);inside=np.zeros_like(x,bool);edge=np.full_like(x,3.)
 for j in range(len(pts)):
  ax,ay=pts[j];bx,by=pts[(j+1)%len(pts)];dx=bx-ax;dy=by-ay;inside^=((ay>y)!=(by>y))&(x<(bx-ax)*(y-ay)/(by-ay+1e-8)+ax)
  t=np.clip(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy+1e-8),0,1);edge=np.minimum(edge,np.sqrt((x-ax-t*dx)**2+(y-ay-t*dy)**2))
 facet=np.clip(.24+.38*np.cos(np.floor((np.arctan2(y,x)+math.pi)*1.7)*1.7+i)+.57*n,0,1);bevel=np.exp(-edge/.045)
 return rgba((46+109*facet+36*bevel,42+96*facet+29*bevel,47+104*facet+37*bevel),inside*sm(edge/.025),x,y)
SPECS={
 'vfx-ult-tc-owner-wave':(water_owner,10,4,90,'Original purple curling tide, fish skeleton and broken ship inside',ULT,UH,list(range(3,13))),
 'vfx-ult-tc-owner-fish':(fish,1,1,90,'Original skeletal fish contour inside source purple wave',ULT,UH,[8]),
 'vfx-ult-tc-owner-crash':(crash,11,4,90,'Original crashing wave with skeletal wreck and residual purple wash',ULT,UH,list(range(13,24))),
 'vfx-ult-tc-owner-hand':(hand,6,3,60,'Original skeletal hand rising from basic strike',BASIC,BH,list(range(8,14))),
 'vfx-ult-tc-owner-bones':(bones,2,2,60,'Original fish bones lingering below target',BASIC,BH,[14,15]),
 'vfx-ult-tc-swell':(swell,6,3,70,'Dark translucent liquid curl with foaming lip and heavy folds',None,None,None),
 'vfx-ult-tc-pool':(pool,6,3,80,'Wet undertow surface with inward curved water currents',None,None,None),
 'vfx-ult-tc-mist':(mist,6,3,80,'Purple water vapor and thick wet spray volume',None,None,None),
 'vfx-ult-tc-spray':(spray,8,4,70,'Indigo/lilac fluid droplets with dark core and reflective surface',None,None,None),
 'vfx-ult-tc-bonechip':(bone_chip,8,4,70,'Weathered bone/ship debris chips, visual-only',None,None,None)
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
  m=dict(file=key+'-'+sha[:8]+'.webp',frames=n,cols=cols,rows=rows,cellW=w,cellH=h,atlasWidth=w*cols,atlasHeight=h*rows,frameMs=ms,blend='source-over',role=role,sha256=sha,bytes=len(raw),pivot=w//2,foot=h//2,generator='scripts/hero/build-trieu-cot-tide-review.py',keying='seeded original material with alpha feather, capped near-white')
  if source is not None:m.update(sourceClip=source.name,sourceSha256=digest,sourceFrames=frames,keying='owner original wreck tide and skeletal material, fixed alpha crop and feather, soft near-white cap')
  result[key]=(m,raw);preview[key]=imgs[min(n-1,3)]
 return result,preview


if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('out');a=p.parse_args();result,prev=bake();out=Path(a.out);out.mkdir(parents=True,exist_ok=True)
 for m,b in result.values():(out/m['file']).write_bytes(b)
 (out/'provenance-concept.json').write_text(json.dumps({k:m for k,(m,_) in result.items()},ensure_ascii=False,indent=2))
