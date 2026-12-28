#!/usr/bin/env python3
"""Thanh Đế Xuân Thần daylight living botanical wall concept.
Only authorized owner source is read. No production source writes or extra combat event.
"""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter
import numpy as np
import os,math,io,hashlib,base64,json,argparse
ROOT=Path(os.environ.get('THANHDE_REPO_ROOT',Path(__file__).resolve().parents[2]))
VP=ROOT/'assets/vfx/thanh-de-xuan-than'
ULT=VP/'vfx-ultimate-1e7440ce.webp';UH='1e7440cecd0b8769bd47fb12b63cec20ffd2ec22ffe6b0bc3168e480581ec7f1'
CLOUD=VP/'vfx-bd-cloud-d1b15680.webp';CH='d1b15680077574cb7d4c22017135260f111467ae1efdd042c956c1e431bb0611'
LIGHT=VP/'vfx-bd-light-874f3923.webp';LH='874f3923109c791a0d884c9e4de9b385e5f231588e5e86a8b87d418f6a93ef73'
PETAL=VP/'vfx-bd-sprites-6ad16a97.webp';PH='6ad16a973a03fd2786d5c8e8688ab3eececb44d34ef0c59545a1c91e2eccf062'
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

def owner_raw(p,digest):
 if p.name not in CACHE:
  raw=p.read_bytes();assert hashlib.sha256(raw).hexdigest()==digest;CACHE[p.name]=Image.open(io.BytesIO(raw)).convert('RGBA')
 return CACHE[p.name]
def tree(i):
 # Keep same owner pink blossom and turquoise carved branches, but as small members of the wood wall.
 # Skip the bright flash frames8–10, show actual pre-bloom and native foliage shape.
 f=[3,4,6,7,11,12,14,16,18,20][i];im=owner(ULT,UH,f,416,245).crop((30,0,382,245))
 return grade(im.resize((292,202),Image.Resampling.LANCZOS),(300,210),.045)
def canopy(i):
 src=owner_raw(CLOUD,CH);im=src.crop((i*170,0,i*170+270,218))
 return grade(im,(278,226),.08)
def light(i):
 # Owner's spring light rays were stored additive on black. Convert to alpha with soft transmission.
 im=owner_raw(LIGHT,LH).resize((540,360),Image.Resampling.BICUBIC);z=np.asarray(im).astype(np.float32);rgb=z[:,:,:3]/255;mx=rgb.max(-1);x,y=grid(im.width,im.height)
 alpha=np.clip((mx-.015)/.8,0,1)*.72;rgb=rgb/np.maximum(mx[:,:,None],.02)*.775;rgb[:,:,1]*=.9;rgb[:,:,2]*=.59
 z[:,:,:3]=np.clip(rgb*255,0,198);z[:,:,3]=255*alpha*sm((1-np.abs(x))/.09)*sm((1-np.abs(y))/.09);z[z[:,:,3]<=0,:3]=0
 out=Image.new('RGBA',(548,368));out.paste(Image.fromarray(z.astype(np.uint8),'RGBA'),(4,4));return out
def petals(i):
 im=owner_raw(PETAL,PH).crop((i*48,0,(i+1)*48,48));return grade(im,(56,56),.04)
def blade(i):
 w,h=90,122;x,y=grid(w,h);n=noise(w,h,118+i);v=(y+1)*.5
 # Narrow green spring leaf, crescent shape, taper, veins and slight illuminated surface.
 mid=.12*np.sin(v*math.pi)+.12*(i%2-.5);width=.65*(np.sin(v*math.pi)**1.1);u=(x-mid)/np.maximum(.001,width)
 a=sm((1-np.abs(u))/.12)*sm(v/.07)*sm((1-v)/.07)
 lam=np.clip(.22+.49*(1-np.abs(u))+.39*n+.17*np.sin(v*11+i),0,1)
 vein=np.exp(-np.abs(u)/.048)*.87+np.exp(-np.abs(np.sin((v+.17*np.abs(u))*38))/.12)*.36
 c=(27+107*lam+32*vein,48+111*lam+29*vein,18+65*lam+12*vein)
 return rgba(c,a,x,y)
def bamboo(i):
 # Layered actual woody tubes (not flat lines). Brown node rings and vertical wood fibres, twig/leaf clusters.
 w,h=326,362;x,y=grid(w,h);X=(x+1)*w*.5;Y=(y+1)*h*.5;n=noise(w,h,619+i);n2=noise(w,h,172)
 out=Image.new('RGBA',(w,h));rng=np.random.default_rng(295+i)
 # Draw rear slender stems first, then forward thicker stems with a brighter convex face.
 stems=[]
 for j in range(8):
  bx=28+j*38+rng.uniform(-9,9);height=rng.uniform(210,328);tilt=rng.uniform(-36,36);width=rng.uniform(27,43)
  stems.append((bx,height,tilt,width,j))
 for bx,hh,tilt,ww,j in sorted(stems,key=lambda a:a[3]):
  base=342;v=(base-Y)/hh;cx=bx+tilt*v+5*np.sin(v*2.1+j*.7);dx=(X-cx)/(ww*.5*(1-.20*np.clip(v,0,1)))
  alpha=sm((1-np.abs(dx))/.18)*sm(v/.025)*sm((1-v)/.035)
  z=np.sqrt(np.maximum(0,1-dx*dx));light=np.clip(.10+.70*z-.46*dx+.20*n,0,1);phase=np.mod(v*5.3+j*.10,1);node=np.exp(-((phase-.08)/.042)**2);node2=np.exp(-((phase-.14)/.020)**2)
  grain=.12*np.sin(dx*22+n2*11)+.07*np.sin(dx*41+n2*7);old=.35+.65*math.sin(j*2.2+i)**2
  col=(19+122*light+grain*76-37*node+49*node2+28*old,24+126*light+grain*74-43*node+37*node2-6*old,8+61*light+grain*51-19*node+25*node2+16*old)
  out.alpha_composite(rgba(col,alpha,x,y,.035))
  # Fine twigs and leaf sprays on each visible culm, directional and overlapping.
  dr=ImageDraw.Draw(out)
  for k in range(3):
   v0=.44+.17*k+rng.uniform(-.04,.04);sx=bx+tilt*v0+5*math.sin(v0*2.1+j*.7);sy=base-v0*hh
   side=1 if (k+j)%2 else -1;tx=sx+side*rng.uniform(27,49);ty=sy-rng.uniform(18,36)
   dr.line((sx,sy,tx,ty),fill=(46,74,27,255),width=3);dr.line((sx,sy-1,tx,ty-1),fill=(101,128,50,240),width=1)
   for m in range(4):
    f=.30+m*.19;cx1=lerp(sx,tx,f);cy1=lerp(sy,ty,f)
    leaf=blade((j+k+m+i)%6);lh=rng.uniform(32,57);lw=lh*.48
    leaf=leaf.resize((round(lw),round(lh)),Image.Resampling.BICUBIC);ang=side*(43+m*23)+rng.uniform(-20,20);leaf=leaf.rotate(ang,Image.Resampling.BICUBIC,expand=True)
    out.alpha_composite(leaf,(round(cx1-leaf.width/2),round(cy1-leaf.height/2)))
 # Feather boundaries so no clipped rectangular foliage.
 z=np.asarray(out).copy();z[:,:,3]=(z[:,:,3].astype(float)*sm((1-np.abs(x))/.05)*sm((1-np.abs(y))/.05)).astype(np.uint8);z[z[:,:,3]==0,:3]=0
 return Image.fromarray(z,'RGBA')
def moss(i):
 w,h=352,155;x,y=grid(w,h);n=noise(w,h,1255);n2=noise(w,h,140+i);u=x+.11*(n-.5);v=y+.17*(n2-.5);r=np.sqrt(u*u+v*v)
 body=sm((.87-r)/.22)*(.38+.63*n)
 clump=np.clip((n2-.25)*1.38,0,1);grain=(.5+.5*np.sin(u*76+n2*33+v*27))**5;light=np.clip(.20+.42*n+.37*n2+.20*grain,0,1)
 return rgba((34+88*light+20*clump,42+102*light+25*clump,13+54*light+9*clump),body*.86,x,y)
def pollen(i):
 w,h=56,56;x,y=grid(w,h);n=noise(w,h,101+i);r=np.sqrt(x*x+y*y)
 a=np.exp(-r*r*12)*.89;return rgba((120+68*n,104+71*n,30+48*n),a,x,y)
def lerp(a,b,t):return a+(b-a)*t
SPECS={
 'vfx-td-owner-tree':(tree,10,4,90,'Actual original turquoise spring tree and pale pink blossom, small wall members, skip source flash frames8-10',ULT,UH,[3,4,6,7,11,12,14,16,18,20]),
 'vfx-td-owner-canopy':(canopy,3,3,90,'Owner original spring canopy crops; warm daylight foliage layers',CLOUD,CH,[0,0,0]),
 'vfx-td-owner-ray':(light,1,1,100,'Existing original spring rays converted from additive dark to alpha',LIGHT,LH,[0]),
 'vfx-td-owner-petal':(petals,4,4,70,'Owner original blossom petals, capped',PETAL,PH,[0,1,2,3]),
 'vfx-td-bamboo':(bamboo,4,2,90,'Procedural layered bamboo/wild leaf culms, textured convex material, physical woody wall',None,None,None),
 'vfx-td-leaf':(blade,6,3,75,'Procedural green spring leaves tapered shape and fine veins',None,None,None),
 'vfx-td-moss':(moss,6,3,80,'Living moss floor and grass-grain beds beneath moving wood wall',None,None,None),
 'vfx-td-pollen':(pollen,4,4,75,'Warm golden sunlight pollen, no white or status icon',None,None,None),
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
  m=dict(file=key+'-'+sha[:8]+'.webp',frames=n,cols=cols,rows=rows,cellW=w,cellH=h,atlasWidth=w*cols,atlasHeight=h*rows,frameMs=ms,blend='source-over',role=role,sha256=sha,bytes=len(raw),generator='build-thanh-de-spring-review.py',keying='seeded original material with alpha feather, capped near-white')
  if source is not None:m.update(sourceClip=source.name,sourceSha256=digest,sourceFrames=frames,keying='owner original spring trees, foliage, petals and sunlight, fixed alpha crop and feather, soft near-white cap')
  result[key]=(m,raw);preview[key]=imgs[min(n-1,3)]
 return result,preview


if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('out');a=p.parse_args();result,prev=bake();out=Path(a.out);out.mkdir(parents=True,exist_ok=True)
 for m,b in result.values():(out/m['file']).write_bytes(b)
 (out/'provenance-concept.json').write_text(json.dumps({k:m for k,(m,_) in result.items()},ensure_ascii=False,indent=2))
