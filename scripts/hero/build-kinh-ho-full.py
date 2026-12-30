#!/usr/bin/env python3
"""Paint a compact additive Kính Hồ mirror material page offline (Pillow + NumPy).
Usage: python3 scripts/hero/build-kinh-ho-full.py --source /path/to/kinh-ho-yeu-v9-mirror.png
The original prior-draft mirror is at PR #752 head 6a881950...:asset-sources/kinh-ho-yeu-v9-mirror.png.
The source is reused as material only; old native VFX, SFX and timing aren't touched.
"""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter
import numpy as np
import math,io,hashlib,json,argparse
ROOT=Path(__file__).resolve().parents[2]
DIR=ROOT/'assets/vfx/kinh-ho-yeu';KEY='vfx-kh-full-mirror'
W,H=256,220; COLS=7; TAU=math.tau
SOURCE_SHA='d15daabd5f1da9ba170af00324618fe5dc7dd351f3423038ee690fc91a3f0cb3'
sat=lambda a:np.clip(a,0,1)
def smo(a):
 a=sat(a);return a*a*(3-2*a)
def noise(x,y,seed):
 R=np.random.default_rng(seed);a=np.zeros_like(x)
 for f,v in [(3,.32),(8,.25),(18,.17),(44,.10),(76,.06)]:
  for j in range(3):
   th,ph=R.uniform(0,TAU,2);a+=v*np.sin(f*(x*np.cos(th)+y*np.sin(th))+ph)/3
 return sat(a+.5)
Y,X=np.mgrid[:H,:W].astype(np.float32);X=(X-W/2)/(W/2);Y=(Y-H/2)/(H/2)
def layer(rgb,a):
 arr=np.zeros((H,W,4),np.uint8);arr[:,:,:3]=np.uint8(np.clip(rgb,0,220));arr[:,:,3]=np.uint8(sat(a)*255)
 return Image.fromarray(arr,'RGBA')
def center(im,src,cx,cy):
 im.alpha_composite(src,(round(cx-src.width/2),round(cy-src.height/2)))
def clip_alpha(im):
 a=np.array(im);a[:,:,:3]=np.minimum(a[:,:,:3],220)
 a[:4,:,:]=0;a[-4:,:,:]=0;a[:,:4,:]=0;a[:,-4:,:]=0;a[a[:,:,3]==0]=0
 return Image.fromarray(a,'RGBA')
def make_floor(p,fragments=False):
 # Irregular reflective pool in perspective, dark core and streaked moonlight.
 x=X*.98;y=(Y-.35)*1.8;ang=np.arctan2(y,x);n=noise(x*2,y*2,141)
 r=np.hypot(x,y)+.045*np.sin(ang*11+p*TAU)+.06*(n-.5)
 mask=smo((.90-r)/.19);caust=(1-np.abs(np.sin(x*17-y*11+n*9+p*3)*np.sin(x*11+y*21-n*6-p*3)))**8
 rip=np.zeros_like(r)
 for j in range(4):
  rip+=np.exp(-((r-(.18+j*.19+.10*p))/.025)**2)*(.35+.55*smo((n-.35)*4))
 rim=np.exp(-((r-.78)/.05)**2)
 gl=sat(.16+.38*n+.33*caust+.45*rip+.35*rim)
 rgb=np.stack([7+54*gl,24+145*gl,35+155*gl],-1)
 im=layer(rgb,mask*(.55+.34*gl))
 if fragments:
  for j in range(15):
   R=np.random.default_rng(914+j);a=R.uniform(0,TAU);rr=R.uniform(.25,1)
   cx=W*.5+math.cos(a)*W*.40*rr;cy=H*.68+math.sin(a)*H*.19*rr
   sh=SHARDS[j%len(SHARDS)].copy();f=R.uniform(.23,.43)
   sh=sh.resize((max(1,round(sh.width*f)),max(1,round(sh.height*f*.48))),Image.Resampling.LANCZOS).rotate(R.uniform(-80,80),resample=Image.Resampling.BICUBIC,expand=True)
   center(im,sh,cx,cy)
 return im
def cracked_mirror(p):
 # Use the original sculpted bronze rim and lake glass; staged fractures darken before opening.
 src=BASE.copy();d=ImageDraw.Draw(src);R=np.random.default_rng(753)
 cx,cy=src.width*.51,src.height*.50
 for i in range(11):
  th=TAU*i/11+R.uniform(-.14,.14);pts=[(cx,cy)]
  for j in range(1,8):
   rr=(src.width*.32)*j/7;cth=th+R.uniform(-.20,.20);pts.append((cx+rr*math.cos(cth),cy+rr*math.sin(cth)))
  cnt=max(2,round(2+p*6));pts=pts[:cnt]
  d.line(pts,fill=(2,15,24,255),width=4);d.line([(x-1,y-1) for x,y in pts],fill=(91,205,199,255),width=1)
  if p>.4 and len(pts)>4:
   x,y=pts[4];d.line([(x,y),(x+17*math.cos(th+.8),y+21*math.sin(th+.8))],fill=(77,153,161,255),width=2)
 return src
def mirror(p,crack=False):
 # Lift from a foreshortened water plane to a heavy upright talisman; then lean into the contact.
 im=make_floor(p)
 src=cracked_mirror(p) if crack else BASE.copy()
 # Dark transverse lake reflection slides across the glass; retains original moonlit lake.
 ar=np.array(src).astype(np.float32);s=src.width
 yy,xx=np.mgrid[:s,:s].astype(np.float32);xx=(xx-s*.5)/(s*.5);yy=(yy-s*.5)/(s*.5)
 core=np.hypot(xx,yy)<.63;band=np.exp(-((yy+.38*xx+.14-.45*p)/.092)**2)*core
 ar[:,:,:3]+=band[:,:,None]*np.array([8,20,29]);src=Image.fromarray(np.uint8(np.clip(ar,0,255)),'RGBA')
 sy=(.37+.63*smo(p)) if not crack else (1-.11*p)
 sx=(.88+.12*smo(p)) if not crack else (1-.07*p)
 src=src.resize((round(176*sx),round(176*sy)),Image.Resampling.LANCZOS)
 src=src.rotate((-10+10*p) if not crack else (-8*p),Image.Resampling.BICUBIC,expand=True)
 center(im,src,W*.5,H*(.69-.16*smo(p)) if not crack else H*.53)
 return im
def make_shards():
 # Cut actual bronze/jade and reflected glass pixels into irregular pieces. Not generic polygon lights.
 src=cracked_mirror(1.0)
 result=[]
 for j in range(18):
  R=np.random.default_rng(928+j);th=j*TAU/18;rr=src.width*(.35 if j%3==0 else .22)
  cx=src.width*.5+rr*math.cos(th);cy=src.height*.5+rr*math.sin(th)
  w,h=R.integers(68,116),R.integers(75,128)
  crop=src.crop((int(cx-w/2),int(cy-h/2),int(cx+w/2),int(cy+h/2))).resize((56,60),Image.Resampling.LANCZOS)
  mask=Image.new('L',crop.size);d=ImageDraw.Draw(mask)
  n=R.integers(4,7);pts=[]
  for k in range(n):
   a=k*TAU/n+R.uniform(-.17,.17);r=R.uniform(.30,.46);pts.append((28+math.cos(a)*56*r,30+math.sin(a)*60*r))
  d.polygon(pts,fill=255);crop.putalpha(Image.fromarray(np.uint8(np.array(crop.getchannel('A'),np.float32)*np.array(mask,np.float32)/255)))
  im=Image.new('RGBA',(64,68));d=ImageDraw.Draw(im);d.polygon([(x+6,y+7) for x,y in pts],fill=(11,27,31,230));im.alpha_composite(crop,(3,3));d=ImageDraw.Draw(im);d.line([(x+3,y+3) for x,y in pts+[pts[0]]],fill=(82,180,182,245),width=1)
  result.append(im)
 return result
def wave(p):
 # Directional wall of heavy water, formed from a thick translucent dark body and two folding crests.
 x=X;y=Y;n=noise(x*2.9,y*2.3,888);m=noise(x*4,y*3,126)
 span=smo((x+.88)/.15)*smo((.9-x)/.15)
 arc=-.28-.34*np.exp(-((x-.19-.08*p)/.43)**2)-.20*x+.11*np.sin(x*9+p*3)+.08*(n-.5)
 base=.57-.04*x+.08*np.sin(x*5+p*7);v=sat((y-arc)/(base-arc+.01))
 mass=smo((y-arc)/.075)*smo((base-y)/.17)*span
 ribs=(.5+.5*np.sin(x*18+v*12+n*6-p*9))**3
 foam=np.exp(-((y-arc)/(.06+.045*n))**2)*span*(.58+.34*m)
 lip=np.exp(-((y-arc-.13)/.055)**2)*span*(.3+.6*ribs)
 spray=smo((n-.40)*4)*np.exp(-((y-arc+.11)/(.16+.11*p))**2)*span*(.45+.32*m)
 k=sat(.10+.37*n+.32*ribs+.38*foam+.30*lip)
 rgb=np.stack([6+58*k+86*foam,20+149*k+45*foam,36+142*k+43*foam],-1)
 im=layer(rgb,sat(mass*(.80+.16*m)+foam*.75+spray*.42))
 for j in range(7):
  R=np.random.default_rng(855+j);x0=R.uniform(-.72,.7);y0=-.29-.34*math.exp(-((x0-.19)/.43)**2)-.20*x0
  sh=SHARDS[j%len(SHARDS)].copy();f=R.uniform(.16,.33)
  sh=sh.resize((round(sh.width*f),round(sh.height*f)),Image.Resampling.LANCZOS).rotate(28+50*p+R.uniform(-27,27),Image.Resampling.BICUBIC,expand=True)
  center(im,sh,(x0+.18*p+1)*W/2,(y0-.10-.16*math.sin(p*math.pi)+1)*H/2)
 return im
def breaker(p):
 # Mirror explodes along outward vectors, heavier textured rim fragments drop first.
 im=make_floor(p)
 wv=wave(p);wv=wv.resize((W-16,round(H*.63)),Image.Resampling.LANCZOS);center(im,wv,W/2,H*.66)
 for j,s in enumerate(SHARDS):
  R=np.random.default_rng(2041+j);an=j*TAU/len(SHARDS)+R.uniform(-.20,.20)
  vel=R.uniform(.8,1.26)
  rad0=68 if j%3==0 else 41
  cx=W/2+math.cos(an)*(rad0+64*p*vel);cy=H*.46+math.sin(an)*(rad0*.91+43*p*vel)+22*p*p
  f=R.uniform(.48,.79)*(1-.17*p)
  sh=s.resize((round(s.width*f),round(s.height*f)),Image.Resampling.LANCZOS).rotate(R.uniform(-28,28)+p*R.uniform(-180,180),Image.Resampling.BICUBIC,expand=True)
  center(im,sh,max(16,min(W-16,cx)),max(16,min(H-16,cy)))
 return im
def main():
 global BASE,SHARDS
 ap=argparse.ArgumentParser();ap.add_argument('--source',required=True,type=Path);ap.add_argument('--preview',type=Path);a=ap.parse_args()
 raw=a.source.read_bytes();assert hashlib.sha256(raw).hexdigest()==SOURCE_SHA,'exact original mirror material required'
 BASE=Image.open(a.source).convert('RGBA');BASE=BASE.crop(BASE.getbbox()).resize((440,440),Image.Resampling.LANCZOS);SHARDS=make_shards()
 frames=[mirror(i/5) for i in range(6)]+[mirror(i/4,True) for i in range(5)]+[breaker(i/5) for i in range(6)]+[make_floor(i/4,True) for i in range(5)]+[wave(i/5) for i in range(6)]
 assert len(frames)==28
 atlas=Image.new('RGBA',(W*COLS,H*4))
 for i,f in enumerate(frames):atlas.paste(clip_alpha(f),(i%COLS*W,i//COLS*H))
 out=io.BytesIO();atlas.save(out,'WEBP',lossless=True,method=4);b=out.getvalue();sha=hashlib.sha256(b).hexdigest();file=f'{KEY}-{sha[:8]}.webp';(DIR/file).write_bytes(b)
 p=DIR/'provenance.json';m=json.loads(p.read_text());m['clips'][KEY]=dict(file=file,frames=28,cols=COLS,rows=4,cellW=W,cellH=H,atlasWidth=W*COLS,atlasHeight=H*4,frameMs=60,blend='source-over',pivot=W/2,foot=H/2,generator='scripts/hero/build-kinh-ho-full.py',role='Additive bronze-jade mirror: rise, fracture, physical shards, glass lake floor, directional breaker',sha256=sha,bytes=len(b),sourceMaterials=[{'path':'asset-sources/kinh-ho-yeu-v9-mirror.png','commit':'6a881950626109438da151ff1c573b536ed83e77','sha256':SOURCE_SHA,'note':'Original draft art only, no earlier renderer. Offline new seeded painted water and exact textured shards.'}])
 p.write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n')
 if a.preview:
  bg=Image.new('RGB',atlas.size,'#253841');bg.paste(atlas,(0,0),atlas);bg.thumbnail((1344,660));bg.save(a.preview)
 print(file,len(b),atlas.size,atlas.width*atlas.height*4/2**20)
if __name__=='__main__':main()
