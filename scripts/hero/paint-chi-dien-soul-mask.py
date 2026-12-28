#!/usr/bin/env python3
"""Native Chỉ Diện VFX raster pack from the approved overnight mask study.
Use the concept source ZIP chi-dien-vfx-study-source.zip (owner Library) extracted
into --study-dir. Original carved mask, paper and ink wreath are authored study
assets, not fetched third-party art. The body/kit/old atlases remain untouched.
"""
from pathlib import Path
import argparse, hashlib, io, json, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
ROOT=Path(__file__).resolve().parents[2];DST=ROOT/'assets/vfx/chi-dien-hon-su';PI=math.pi

def clamp(a):return np.clip(a,0,1)
def sm(a,b,x):q=clamp((x-a)/max(.0001,b-a));return q*q*(3-2*q)
def rgba(c,a):return Image.fromarray(np.uint8(np.dstack([np.clip(c,0,245),clamp(a)*255])),'RGBA')
def finish(im,w,h):
 im=im.resize((w,h),Image.Resampling.LANCZOS);a=np.array(im);Y,X=np.mgrid[:h,:w];edge=np.minimum(np.minimum(X,w-1-X),np.minimum(Y,h-1-Y));a[:,:,3]=np.uint8(a[:,:,3]*clamp((edge-2)/5));a[:,:,:3]=np.minimum(a[:,:,:3],244);return Image.fromarray(a,'RGBA')
def fit(src,w,h,pad):
 im=Image.open(src).convert('RGBA') if isinstance(src,Path) else src.copy();im.thumbnail((w-pad*2,h-pad*2),Image.Resampling.LANCZOS);out=Image.new('RGBA',(w,h));out.alpha_composite(im,((w-im.width)//2,(h-im.height)//2));return finish(out,w,h)
def grade(im,mul,add=(0,0,0)):
 a=np.array(im).astype(float);a[:,:,:3]=a[:,:,:3]*np.array(mul)+np.array(add);return Image.fromarray(np.uint8(np.clip(a,0,244)),'RGBA')
def periodic(w,h,seed,t=0):
 Y,X=np.mgrid[:h,:w].astype(float);rng=np.random.default_rng(seed);a=np.zeros((h,w),np.float32)
 for n,k in [(7,.50),(17,.27),(31,.13),(56,.07),(90,.03)]:
  z=rng.random((n,n));x=np.mod(X/w+t*.18,1)*n;y=np.mod(Y/h+t*.07+.16,1)*n;ix=np.floor(x).astype(int)%n;iy=np.floor(y).astype(int)%n;f=x-np.floor(x);g=y-np.floor(y);f=f*f*(3-2*f);g=g*g*(3-2*g);a+=(z[iy,ix]*(1-f)*(1-g)+z[iy,(ix+1)%n]*f*(1-g)+z[(iy+1)%n,ix]*(1-f)*g+z[(iy+1)%n,(ix+1)%n]*f*g)*k
 return a

def cloud(i,w=352,h=280):
 yy,xx=np.mgrid[:h,:w].astype(float);x=(xx-w/2)/(w*.5);y=(yy-h/2)/(h*.5);r=np.hypot(x,y*.95);ang=np.arctan2(y,x);t=2*PI*i/8;nf=(periodic(w,h,7067,i/8)-.5)*2;rr=np.random.default_rng(334);d=np.zeros_like(x)
 for k in range(18):
  an=k*2.399+rr.uniform(-.24,.26)+.16*np.sin(t+k*1.2);rad=rr.uniform(.25,.66);cx=np.cos(an)*rad;cy=np.sin(an)*rad*.87;sx=rr.uniform(.11,.29);sy=rr.uniform(.10,.27);px=x-cx+.08*nf;py=y-cy+.05*nf;d+=np.exp(-((px/sx)**2+(py/sy)**2))*rr.uniform(.55,.98)
 d=(1-np.exp(-d*1.5))*clamp(.68+.67*nf);edge=sm(0,.18,1-r);d*=edge;dy,dx=np.gradient(d);rim=clamp(np.hypot(dx,dy)*19);light=clamp(.38+(-dx*.85-dy*.55)*22)
 col=np.dstack([20+46*d+67*rim*light,7+14*d+21*rim*light,36+94*d+118*rim*light]);haze=np.exp(-((r-.69-.08*np.sin(ang*5+nf*.9+t))/.13)**2)*edge*clamp(.5+.48*nf);col+=haze[...,None]*np.array([39,11,62]);return finish(rgba(col,clamp(d*.86+haze*.25)*edge),w,h)

def floor(i,w=282,h=135):
 yy,xx=np.mgrid[:h,:w].astype(float);x=(xx-w/2)/(w*.5);y=(yy-h*.53)/(h*.5);r=np.hypot(x,y*1.06);a=np.arctan2(y,x);n=periodic(w,h,992+i*12)
 edge=sm(0,.21,1-r);dark=np.exp(-r*r*2.6)*edge*clamp(.55+.8*n);c=np.dstack([22+35*dark,9+10*dark,30+46*dark]);al=dark*.77
 for j in range(3):
  rr=.78-.13*j+.024*np.sin(a*6+i*.4+j);ridge=np.exp(-((r-rr)/(.028+.009*j))**2)*edge*clamp(.23+.94*n);broken=.36+.64*sm(-.50,.55,np.sin(a*5+j+i*.3));ridge*=broken;al+=ridge*.53;c+=ridge[...,None]*np.array([109-12*j,50-8*j,151-15*j])
 im=rgba(c,al);dr=ImageDraw.Draw(im);rng=random.Random(800+i)
 for j in range(22):
  an=j*2.399+i*.13;R=rng.uniform(.36,.79);px=w/2+math.cos(an)*R*w*.44;py=h*.53+math.sin(an)*R*h*.45;s=rng.uniform(1.7,4.4);dr.polygon([(px-s,py),(px,py-s*.54),(px+s,py),(px,py+s*.54)],fill=(181,118,65,rng.randrange(96,197)))
 return finish(im,w,h)

def pulse(i,w=84,h=84):
 Y,X=np.mgrid[:h,:w].astype(float);x=(X-w/2)/(w*.5);y=(Y-h/2)/(h*.5);r=np.hypot(x,y);a=np.arctan2(y,x);ridge=np.exp(-((r-.26-.045*np.sin(a*4+i*.8))/.105)**2);halo=np.exp(-r*r*7.4);core=np.exp(-r*r*25);edge=sm(0,.2,1-r);c=np.dstack([42+99*ridge+60*halo,11+41*ridge+25*halo,71+119*ridge+35*halo]);alpha=clamp(ridge*.86+halo*.48+core*.22)*edge;return finish(rgba(c,alpha),w,h)

def atlas(k,F,cols,pivot,foot,fm,role,src=None):
 w,h=F[0].size;rows=(len(F)+cols-1)//cols;im=Image.new('RGBA',(cols*w,rows*h))
 for i,f in enumerate(F):
  a=np.array(f);assert a[:1,:,3].max()==0 and a[-1:,:,3].max()==0 and a[:,:1,3].max()==0 and a[:,-1:,3].max()==0;assert a[:,:,3].max()>0;assert not np.any((a[:,:,3]>=128)&(a[:,:,:3].min(2)>220));im.alpha_composite(f,((i%cols)*w,(i//cols)*h))
 b=io.BytesIO();im.save(b,'WEBP',lossless=True,method=4);raw=b.getvalue();sha=hashlib.sha256(raw).hexdigest();name=f'{k}-{sha[:8]}.webp';(DST/name).write_bytes(raw);print(k,im.size,len(raw),flush=True)
 out={'file':name,'frames':len(F),'cols':cols,'rows':rows,'cellW':w,'cellH':h,'atlasWidth':im.width,'atlasHeight':im.height,'frameMs':fm,'blend':'source-over','pivot':pivot,'foot':foot,'role':role,'sha256':sha,'bytes':len(raw),'generator':'scripts/hero/paint-chi-dien-soul-mask.py (approved local concept source + procedural)'}
 if src:out.update({'sourceStudyFile':src.name,'sourceStudySha256':hashlib.sha256(src.read_bytes()).hexdigest(),'sourceStudyArchive':'chi-dien-vfx-study-source.zip (owner Library)'});
 return out

def main():
 ap=argparse.ArgumentParser();ap.add_argument('--study-dir',type=Path,required=True);args=ap.parse_args();d=args.study_dir;ms=d/'original-carved-mask.png';ps=d/'original-paper-seal.png';ws=d/'ink-spirit-wreath.png';
 mask=grade(fit(ms,432,576,14),(1.26,1.12,.89),(21,12,1));ghost0=grade(fit(ms,256,340,10),(.63,.36,.78),(33,11,35));ghost1=grade(fit(ms,256,340,10),(.70,.40,.85),(24,8,31));pa=fit(ps,96,144,7);pa=[grade(pa,(1-.045*i,.97-.025*i,.95-.03*i)) for i in range(4)];wr=fit(ws,320,320,5);cl=[cloud(i) for i in range(8)];fl=[floor(i) for i in range(3)];pu=[pulse(i) for i in range(4)];
 clips={}
 for key,F,cols,p,fo,fm,role,src in [('mask',[mask],1,216,288,1000,'owner study antique carved paper mask, padded transparent, no white flash',ms),('echo',[ghost0,ghost1],2,128,170,150,'two shadow-mask echoes with dark violet relief',ms),('paper',pa,4,48,72,100,'owner study antique torn paper seals',ps),('wreath',[wr],1,160,160,1000,'owner study torn layered purple ink wreath',ws),('cloud',cl,4,176,140,90,'soft volumetric charcoal-purple spectral billows',None),('ground',fl,3,141,68,150,'ink-and-paper ground anchor under real target',None),('pulse',pu,4,42,42,65,'violet-gold tension energy pulse runs down braid',None)]:clips['vfx-soul-'+key]=atlas('vfx-soul-'+key,F,cols,p,fo,fm,role,src)
 meta=json.loads((DST/'provenance.json').read_text());old=meta['clips'];
 for k in list(old):
  if k.startswith('vfx-soul-'):
   o=old.pop(k)
   if o['file']!=clips[k]['file']:(DST/o['file']).unlink(missing_ok=True)
 old.update(clips);(DST/'provenance.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2)+'\n')
 prev=Image.new('RGBA',(960,420),(29,25,39,255));prev.alpha_composite(cl[3].resize((390,330)),(20,38));prev.alpha_composite(ghost0.resize((155,205)),(15,70));prev.alpha_composite(ghost1.resize((155,205)),(265,66));prev.alpha_composite(wr.resize((290,290)),(80,40));prev.alpha_composite(mask.resize((216,288)),(122,45));prev.alpha_composite(fl[0],(365,270));prev.alpha_composite(pa[0],(570,70));prev.alpha_composite(pu[1],(684,180));prev.convert('RGB').save(ROOT.parent/'soul-art-review.jpg',quality=93)
if __name__=='__main__':main()
