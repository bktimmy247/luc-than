#!/usr/bin/env python3
"""Royal orchard V2: original transparent tree/fruit paintings and their fixed-seed raster layers."""
from PIL import Image, ImageDraw, ImageFilter
import numpy as np, math, random, hashlib, io, json, argparse
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];DST=ROOT/'assets/vfx/qua-nhan-khong-mat'
def cap(x):return np.clip(x,0,1)
def rgba(rgb,a):return Image.fromarray(np.dstack([np.uint8(np.clip(rgb,0,244)),np.uint8(cap(a)*255)]),'RGBA')
def finish(im):
 a=np.array(im.convert('RGBA'));h,w=a.shape[:2];Y,X=np.mgrid[:h,:w];edge=np.minimum(np.minimum(X,w-1-X),np.minimum(Y,h-1-Y));a[:,:,3]=np.uint8(a[:,:,3]*cap((edge-1)/5));a[:,:,:3]=np.minimum(a[:,:,:3],244);return Image.fromarray(a)
def fit(im,w,h,p=8):
 im=im.convert('RGBA');im=im.crop(im.getbbox());im.thumbnail((w-2*p,h-2*p),Image.Resampling.LANCZOS);o=Image.new('RGBA',(w,h));o.alpha_composite(im,((w-im.width)//2,(h-im.height)//2));return finish(o)
def noise(w,h,seed):
 r=np.random.default_rng(seed);a=np.zeros((h,w),np.float32)
 for n,p in [(5,.38),(11,.28),(25,.18),(53,.10),(115,.06)]:a+=np.asarray(Image.fromarray(np.uint8(r.random((n,n))*255)).resize((w,h),Image.Resampling.BICUBIC),np.float32)*p/255
 return a
def haze(i,w=440,h=300):
 Y,X=np.mgrid[:h,:w].astype('float32');x=(X-w/2)/(w/2);y=(Y-h/2)/(h/2);n=np.roll(noise(w,h,92),round(15*math.sin(i*math.pi/2)),axis=1);m=noise(w,h,811);r=np.sqrt((x*.9)**2+y*y);d=cap((n-.23)*1.9)*cap((1-r)/.22);beam=np.zeros_like(x)
 for j in range(5):
  z=(x+.49-.22*j+.3*y)/(.08+.03*j);beam+=np.exp(-z*z)*(.4+.6*m)
 b=cap(d*.57+beam*.36);return finish(rgba(np.stack([17+133*b,32+129*b,21+45*b],-1),d*(.4+.55*cap(beam))))
def roots(tree,w=360,h=148):
 Y,X=np.mgrid[:h,:w].astype('float32');x=(X-w/2)/(w/2);y=(Y-h/2)/(h/2);r=np.sqrt(x*x+y*y);n=noise(w,h,221);m=cap((noise(w,h,228)-.4)*2.8);a=cap((1-r)/.23)*cap((n-.12)*1.5)
 out=rgba(np.stack([19+45*a+24*m,21+32*a+31*m,13+18*a+5*m],-1),a*.88)
 root=tree.crop((25,int(tree.height*.58),tree.width-25,tree.height-3));aa=np.array(root);yy=np.arange(root.height)/max(1,root.height-1);aa[:,:,3]=np.uint8(aa[:,:,3]*cap(yy[:,None]/.18));root=Image.fromarray(aa)
 for ww,hh,x,y,ang in [(330,132,15,7,0),(264,109,54,23,180),(208,100,19,31,13)]:
  p=root.resize((ww,hh),Image.Resampling.LANCZOS)
  if ang:p=p.rotate(ang,Image.Resampling.BICUBIC,expand=False)
  out.alpha_composite(p,(x,y))
 return finish(out)
def burst(i,w=300,h=204):
 q=i/5;Y,X=np.mgrid[:h,:w].astype('float32');x=(X-w/2)/(w/2);y=(Y-h*.68)/(h*.68);n=noise(w,h,334);m=noise(w,h,467);r=np.sqrt((y/(.4+.64*q))**2+(x/(.28+.68*q))**2);rr=r+(n-.54)*.62;wall=np.exp(-((rr-.68)/(.17+.13*q))**2);cl=cap((1.06-rr)/.36)*cap((n-.25)*2.2);a=cap(wall*.63+cl*.78)*cap((1-r*.73)/.1)*(1-.65*q);b=cap(wall*cap((m-.3)*2.5)*.66+cl*.26+.13*(1-q))
 return finish(rgba(np.stack([57+157*b,42+112*b+35*m,23+43*b+23*m],-1),a))
def shard(tree,fruit,i):
 r=random.Random(510+i);s=tree if i<4 else fruit
 box=(.36,.62,.60,.84) if i<4 else (.23,.34,.72,.75);p=s.crop(tuple(int(v*(s.width if j%2==0 else s.height)) for j,v in enumerate(box))).resize((90,80),Image.Resampling.LANCZOS)
 m=Image.new('L',p.size);d=ImageDraw.Draw(m);pts=[(10+r.randint(0,9),18+r.randint(0,9)),(47+r.randint(-8,12),8),(76,28),(68+r.randint(-5,7),58),(36,72),(9,44)];d.polygon(pts,fill=255);a=np.array(p);a[:,:,3]=np.uint8(np.asarray(m,np.float32)*a[:,:,3]/255);p=Image.fromarray(a);ImageDraw.Draw(p).line(pts[:3],fill=(204,153,75,210),width=2);return fit(p,90,80,7)
def leaf(tree,i):
 boxes=[(.17,.12,.35,.32),(.52,.09,.76,.30),(.64,.20,.86,.40),(.09,.22,.30,.41),(.39,.08,.61,.26),(.36,.31,.54,.49)];p=tree.crop(tuple(int(v*(tree.width if j%2==0 else tree.height)) for j,v in enumerate(boxes[i]))).resize((86,64),Image.Resampling.LANCZOS);m=Image.new('L',p.size);ImageDraw.Draw(m).ellipse((9,13,77,51),fill=255);m=m.filter(ImageFilter.GaussianBlur(2));a=np.array(p);a[:,:,3]=np.uint8(np.asarray(m,np.float32)*a[:,:,3]/255.);return fit(Image.fromarray(a).rotate(-45+i*19,Image.Resampling.BICUBIC,expand=True),88,76,6)
def fruit_variant(im,i):
 a=np.array(im,dtype=float);r=a[:,:,:3];w=cap((r[:,:,0]-r[:,:,1]+15)/90)
 if i==1:r[:,:,0]*=1.12;r[:,:,1]*=1-.37*w;r[:,:,2]+=25*w
 if i==2:r[:,:,0]*=1-.27*w;r[:,:,1]*=1-.28*w;r[:,:,2]+=75*w
 a[:,:,:3]=np.clip(r,0,244);return finish(Image.fromarray(np.uint8(a)))
def store(meta,key,frames,cols,role):
 w,h=frames[0].size;rows=math.ceil(len(frames)/cols);out=Image.new('RGBA',(w*cols,h*rows))
 for i,im in enumerate(frames):out.alpha_composite(finish(im),(i%cols*w,i//cols*h))
 f=io.BytesIO();out.save(f,format='WEBP',lossless=True,method=4);b=f.getvalue();sha=hashlib.sha256(b).hexdigest();name=key+'-'+sha[:8]+'.webp';(DST/name).write_bytes(b);meta['clips'][key]={'file':name,'frames':len(frames),'cols':cols,'rows':rows,'cellW':w,'cellH':h,'atlasWidth':w*cols,'atlasHeight':h*rows,'frameMs':64,'blend':'source-over','pivot':w/2,'foot':h/2,'role':role,'sha256':sha,'bytes':len(b),'generator':'scripts/hero/paint-qua-nhan-orchard-v2.py; transparent original generated material + fixed-seed raster'}
def main():
 p=argparse.ArgumentParser();p.add_argument('--tree',type=Path,required=True);p.add_argument('--fruit',type=Path,required=True);a=p.parse_args();m=json.loads((DST/'provenance.json').read_text());t=fit(Image.open(a.tree),448,336,9);f=fit(Image.open(a.fruit),192,160,10)
 for key,frames,c,role in [('vfx-orchard-grove',[t],1,'distant tangible orchard canopy'),('vfx-orchard-fruit',[fruit_variant(f,i) for i in range(3)],3,'three weighty gemstone fruits'),('vfx-orchard-roots',[roots(t)],1,'sculpted overlapping physical roots and shadows'),('vfx-orchard-haze',[haze(i) for i in range(4)],2,'volumetric golden-jade orchard atmosphere'),('vfx-orchard-burst',[burst(i) for i in range(6)],3,'fruit-impact ground pressure plume'),('vfx-orchard-shards',[shard(t,f,i) for i in range(8)],4,'organic bark and husk fragments'),('vfx-orchard-leaves',[leaf(t,i) for i in range(6)],3,'foliage chips')]:store(m,key,frames,c,role)
 (DST/'provenance.json').write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n')
if __name__=='__main__':main()
