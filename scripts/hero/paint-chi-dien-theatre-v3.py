#!/usr/bin/env python3
"""Original Chỉ Diện V3 theatrical material atlas; deterministic RGBA offline.
The generated original source sheet is maintained under asset-sources. No combat data or audio.
"""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter
import numpy as np, hashlib,json,math,random,io
ROOT=Path(__file__).resolve().parents[2]
SOURCE=ROOT/'asset-sources/vfx/chi-dien-hon-su/theatre-sheet.png'
DST=ROOT/'assets/vfx/chi-dien-hon-su'
PREVIEW=ROOT.parent/'chi-dien-v3-atlas-review.jpg'
S=np.clip
def sm(a,b,x): q=S((x-a)/(b-a),0,1);return q*q*(3-2*q)
def finish(im,w,h,pad=7):
 im=im.convert('RGBA').resize((w,h),Image.Resampling.LANCZOS)
 a=np.array(im);Y,X=np.mgrid[:h,:w];edge=np.minimum(np.minimum(X,w-1-X),np.minimum(Y,h-1-Y))
 a[:,:,3]=np.uint8(a[:,:,3]*S((edge-3)/max(1,pad-3),0,1))
 # warm material highlight cap, no near-white; preserve alpha precisely
 hi=np.min(a[:,:,:3],axis=2)>205;a[hi,:3]=(a[hi,:3]*(205/np.min(a[hi,:3],axis=1))[:,None]).astype('uint8')
 a[:,:,:3]=np.minimum(a[:,:,:3],244)
 return Image.fromarray(a,'RGBA')
def fit(im,w,h,pad=10):
 if im.getbbox():im=im.crop(im.getbbox())
 im.thumbnail((w-2*pad,h-2*pad),Image.Resampling.LANCZOS)
 f=Image.new('RGBA',(w,h));f.alpha_composite(im,((w-im.width)//2,(h-im.height)//2));return finish(f,w,h)
def noise(w,h,seed=1,phase=0):
 Y,X=np.mgrid[:h,:w].astype(np.float32);out=np.zeros((h,w),np.float32);rng=np.random.default_rng(seed)
 for cells,amp in [(5,.37),(11,.28),(25,.18),(46,.11),(95,.06)]:
  m=rng.random((cells,cells),dtype=np.float32)
  fx=np.mod(X/w+phase*.12,1)*cells;fy=np.mod(Y/h+phase*.22,1)*cells
  ix=np.floor(fx).astype(int)%cells;iy=np.floor(fy).astype(int)%cells;dx=fx-np.floor(fx);dy=fy-np.floor(fy)
  dx=dx*dx*(3-2*dx);dy=dy*dy*(3-2*dy)
  out+=amp*((1-dx)*(1-dy)*m[iy,ix]+dx*(1-dy)*m[iy,(ix+1)%cells]+(1-dx)*dy*m[(iy+1)%cells,ix]+dx*dy*m[(iy+1)%cells,(ix+1)%cells])
 return out
def rgba(c,a):return Image.fromarray(np.uint8(np.dstack([S(c,0,244),S(a,0,1)*255])),'RGBA')
def curtain(i,w=356,h=336):
 Y,X=np.mgrid[:h,:w].astype(np.float32);x=(X-w*.5)/(w*.5);y=Y/(h-1);p=2*np.pi*i/6;n=noise(w,h,228,i/6)
 # Thick billowing folds across asymmetric hanging silk canopy; the broad dark body is intentional.
 c=.14*np.sin(y*5-p)+.15*y;fold=.5+.5*np.sin((x-c)*17+np.sin(y*5+p)*2+n*2)
 r=.92-.36*y+.10*np.sin(y*8+p)+.11*(n-.5);d=1-abs(x-c)/r
 envelope=sm(0,.13,d)*sm(0,.07,y)*sm(0,.12,1-y)
 pleat=fold**2.1;glint=(np.sin((x-c)*17+np.sin(y*5+p)*2+n*2+.18)*.5+.5)**15
 brocade=(.5+.5*np.cos((x-c)*26+3*np.sin(y*18)))**10*(.5+.5*np.cos(y*40))**5
 red=pleat*.65+.16*n+.18*glint
 rgb=np.dstack([18+101*red+47*brocade,6+27*red+35*brocade,18+53*red+8*brocade])
 alpha=envelope*(.70+.24*n)*(1-.18*y)
 # attached torn ink/mist below hem, transparent peripheral
 m=noise(w,h,778,i/6);haze=np.exp(-((x-c)*1.8)**2-((y-.82)*4.8)**2)*sm(.25,.70,m)*.58
 rgb+=haze[...,None]*np.array([29,9,65]); alpha=S(alpha+haze,0,1)*sm(0,.06,np.minimum(1-abs(x),np.minimum(y,1-y)))
 return finish(rgba(rgb,alpha),w,h)
def silk(i,w=86,h=256):
 Y,X=np.mgrid[:h,:w].astype(np.float32);x=(X-w*.5)/(w*.5);y=Y/(h-1);p=2*np.pi*i/3;n=noise(w,h,44,i/3)
 center=.12*np.sin(y*5+i*.70);r=.65+.075*np.sin(y*18+p);q=(x-center)/r;inside=sm(0,.17,1-abs(q))
 edge=sm(0,.045,y)*sm(0,.045,1-y)
 light=np.sqrt(S(1-q*q,0,1));twist=(.5+.5*np.sin(y*85+q*7+p))**.75;weave=(.5+.5*np.sin(y*168-q*30+p))**4
 # fine silk braid sculpted with alternating gold/purple fibers and deeply dark side plane
 lumin=S(.14+light*.64+twist*.28+weave*.16,0,1)
 rgb=np.dstack([38+155*lumin+22*weave,12+100*lumin+13*weave,38+31*lumin+22*twist])
 return finish(rgba(rgb,inside*edge),w,h)
def floor(i,w=340,h=154):
 Y,X=np.mgrid[:h,:w].astype(np.float32);x=(X-w*.5)/(w*.5);y=(Y-h*.5)/(h*.5)
 r=np.hypot(x,y);a=np.arctan2(y,x);n=noise(w,h,2231,i/4);edge=sm(0,.15,1-r)
 tear=.70+.085*np.sin(a*9+i*.63)+.07*(n-.5)
 rib=np.exp(-((r-tear)/.047)**2)*sm(.12,.64,n)*edge
 ink=np.exp(-r*r*(2.2-i*.19))*edge*(.55+.7*n)
 grain=(.5+.5*np.cos(a*9+np.sin(r*20)*3))**12*sm(.18,.55,r)*edge*sm(.18,.7,n)
 rgb=np.dstack([20+46*ink+130*rib+72*grain,8+18*ink+66*rib+28*grain,25+59*ink+44*rib+42*grain])
 al=S(ink*.86+rib*.9+grain*.5,0,1)
 im=rgba(rgb,al);d=ImageDraw.Draw(im);rng=random.Random(164)
 for j in range(12):
  ang=j*2.399;rr=rng.uniform(.35,.77);px=w*.5+math.cos(ang)*rr*w*.45;py=h*.5+math.sin(ang)*rr*h*.45
  q=rng.uniform(5,12);p=[(px-q,py-q*.2),(px+q*.5,py-q*.45),(px+q,py+q*.2),(px-q*.3,py+q*.45)]
  d.polygon(p,fill=(121+j*3,56+j,32+j,166));d.line(p[:2],fill=(211,145,74,190),width=1)
 return finish(im,w,h)
def rupture(i,w=306,h=240):
 Y,X=np.mgrid[:h,:w].astype(np.float32);x=(X-w*.5)/(w*.5);y=(Y-h*.57)/(h*.57);p=i/7;r=np.hypot(x,y*1.05);ang=np.arctan2(y,x);n=noise(w,h,338,0)
 # Heavy nonuniform cloud wall with knotted ink fingers; expands from the snap then subsides.
 rad=.20+.72*(p**.63);z=r-(rad+.105*np.sin(ang*8-p*3)+.075*(n-.5))
 wall=np.exp(-(z/(.17+.12*p))**2)*(.28+.72*sm(.25,.69,n))*sm(0,.13,1-r)
 core=np.exp(-r*r/(.09+.18*p))*sm(.18,.8,n)*(.92-.69*p)
 dyn=.98*(1-sm(.55,1,p))
 rim=np.exp(-((z-.045)/.042)**2)*sm(.28,.72,n)*sm(0,.12,1-r)
 th=(.5+.5*np.sin(ang*14+5*n))**6
 streak=np.exp(-((z+.08)/.09)**2)*th*sm(.25,.82,n)
 rgb=np.dstack([17+65*wall+123*rim+61*streak,6+16*wall+61*rim+31*streak,25+100*wall+38*rim+82*streak])
 return finish(rgba(rgb,S(wall*.88+core*.75+rim*.92+streak*.68,0,1)*(.98-.45*p)*max(.18,dyn)),w,h)
def paper(i,im,w=100,h=86):
 # use material pixels from source fragments wherever possible; unique angled silhouette per shard
 a=im.crop((0,0,im.width,im.height));a.thumbnail((w-12,h-12),Image.Resampling.LANCZOS)
 mask=Image.new('L',a.size);d=ImageDraw.Draw(mask);rr=random.Random(930+i);pts=[(rr.randrange(0,max(1,a.width//3)),0),(a.width-1,rr.randrange(0,max(1,a.height//3))),(a.width-1,a.height-1),(rr.randrange(0,max(1,a.width//2)),a.height-1),(0,rr.randrange(max(1,a.height//2),max(2,a.height)))]
 d.polygon(pts,fill=255);arr=np.array(a);arr[:,:,3]=np.uint8(np.asarray(mask)/255*arr[:,:,3]);a=Image.fromarray(arr,'RGBA');return fit(a,w,h,7)
def atlas(key,F,cols,fm,role):
 w,h=F[0].size;rows=(len(F)+cols-1)//cols;at=Image.new('RGBA',(w*cols,h*rows))
 for i,a in enumerate(F):
  x=np.asarray(a);assert a.size==(w,h) and x[:,:,3].max()>0
  assert x[:3,:,3].max()==0 and x[-3:,:,3].max()==0 and x[:,:3,3].max()==0 and x[:,-3:,3].max()==0
  assert not np.any((x[:,:,3]>=128)&(x[:,:,:3].min(2)>205))
  at.alpha_composite(a,(i%cols*w,i//cols*h))
 b=io.BytesIO();at.save(b,'WEBP',lossless=True,method=4);raw=b.getvalue();sha=hashlib.sha256(raw).hexdigest();file=f'{key}-{sha[:8]}.webp';(DST/file).write_bytes(raw)
 print(key,at.size,len(raw),round(at.width*at.height*4/2**20,3),flush=True)
 return dict(file=file,frames=len(F),cols=cols,rows=rows,cellW=w,cellH=h,atlasWidth=at.width,atlasHeight=at.height,frameMs=fm,blend='source-over',pivot=w//2,foot=h//2,role=role,sha256=sha,bytes=len(raw),generator='scripts/hero/paint-chi-dien-theatre-v3.py',sourceSheet=str(SOURCE.relative_to(ROOT)),sourceSheetSha256=hashlib.sha256(SOURCE.read_bytes()).hexdigest())
def main():
 src=Image.open(SOURCE).convert('RGBA');w,h=src.size;assert w==1312 and h==1199,(w,h)
 beam=src.crop((0,0,686,589));mask=src.crop((688,0,w,585));puppet=src.crop((0,588,780,h));broken=src.crop((780,584,w,h))
 B=fit(beam,480,400);M=fit(mask,400,370);P=fit(puppet,360,310);F=fit(broken,240,270)
 # fragments from the lower-right source sheet, not a stock sparkle; texture stays at low mobile sizes
 fragments=[paper(i,broken.crop((max(0,i*47),max(0,i*68-40),min(broken.width,i*47+180),min(broken.height,i*68+180)))) for i in range(6)]
 specs=[('beam',[B],1,1000,'lacquer and bronze marionette controller'),('mask',[M],1,1000,'antique layered tusked ritual mask'),('puppet',[P],1,1000,'folded paper effigy, behind real foes'),('broken',[F],1,1000,'fragmented lacquer and cord recoil'),('silk',[silk(i) for i in range(3)],3,65,'baked fibrous braid, stretched along physical path'),('curtain',[curtain(i) for i in range(6)],3,110,'dense billowing pleated lacquer-red veil and ink'),('floor',[floor(i) for i in range(4)],2,125,'paper and ink pressure on stone beneath each foe'),('rupture',[rupture(i) for i in range(8)],4,60,'material shock wall and ink burst at native contact'),('shards',fragments,3,75,'original torn lacquer/paper fragments')]
 c={'vfx-theatre-'+k:atlas('vfx-theatre-'+k,a,n,ms,role) for k,a,n,ms,role in specs}
 total=sum(j['atlasWidth']*j['atlasHeight']*4 for j in c.values());assert total<=10*2**20,total
 meta=json.loads((DST/'provenance.json').read_text())
 for key,new in c.items():
  old=meta['clips'].get(key)
  if old and old['file']!=new['file']:(DST/old['file']).unlink(missing_ok=True)
 meta['clips'].update(c);(DST/'provenance.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2)+'\n')
 # optical atlas review on a dark floor, no simulated battle proof 
 o=Image.new('RGBA',(1260,800),(19,12,25,255))
 for a,x,y in [(B,0,8),(M,500,15),(P,880,32),(F,50,440),(curtain(2),305,440),(floor(2),670,490),(rupture(2),955,500),(silk(1),1180,440)]:
  o.alpha_composite(a,(x,y))
 o.convert('RGB').save(PREVIEW,quality=94)
 print('new atlas MiB',total/2**20)
if __name__=='__main__':main()
