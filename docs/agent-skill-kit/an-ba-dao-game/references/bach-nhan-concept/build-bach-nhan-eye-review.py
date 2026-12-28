#!/usr/bin/env python3
"""Bách Nhãn Đồng Nhân: source bronze eye, lens halo, bronze fog and original textured fragments.
Review-only, no game source writes. The single native AOE hit is unchanged in the concept.
"""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter
import numpy as np
import os,math,io,hashlib,base64,json,argparse
ROOT=Path(os.environ.get('BACHNHAN_REPO_ROOT',Path(__file__).resolve().parents[2]))
VP=ROOT/'assets/vfx/bach-nhan-dong-nhan';SOURCE=VP/'vfx-ultimate-bc2f7d5c.webp'
SOURCE_SHA='bc2f7d5cf1472cdf69213bb4f599ef30222deef10dacddaec391390c7937603f'
def grid(w,h):y,x=np.mgrid[-1:1:complex(h),-1:1:complex(w)];return x,y
def smooth(v):v=np.clip(v,0,1);return v*v*(3-2*v)
def noise(w,h,seed):
 rng=np.random.default_rng(seed);v=np.zeros((h,w),np.float32)
 for n,k in [(5,.38),(12,.27),(27,.18),(61,.10),(139,.055),(234,.015)]:
  z=(rng.random((n,n))*255).astype(np.uint8);v+=np.asarray(Image.fromarray(z).resize((w,h),Image.Resampling.BICUBIC),dtype=np.float32)/255*k
 return v
def rgba(rgb,a,x,y):
 a=np.clip(a,0,1)*smooth((1-np.abs(x))/.065)*smooth((1-np.abs(y))/.065)
 z=np.zeros((*x.shape,4),np.uint8);z[:,:,:3]=np.clip(np.stack(rgb,-1),0,198).astype(np.uint8);z[:,:,3]=np.rint(a*255).astype(np.uint8);z[z[:,:,3]==0,:3]=0
 return Image.fromarray(z,'RGBA')
def read_source():
 raw=SOURCE.read_bytes();assert hashlib.sha256(raw).hexdigest()==SOURCE_SHA
 return Image.open(io.BytesIO(raw)).convert('RGBA')
SOURCEFRAMES={}
def src(i):
 if i not in SOURCEFRAMES:
  a=read_source();SOURCEFRAMES[i]=a.crop((i%8*424,i//8*254,(i%8+1)*424,(i//8+1)*254))
 return SOURCEFRAMES[i]
def grade(im,size,kind='eye',phase=0):
 z=np.asarray(im).astype(np.float32);x,y=grid(im.width,im.height);rgb=z[:,:,:3]/255;mx=rgb.max(axis=-1)
 # The owner's existing bronze casing, engravings, iris and gears remain in the image.
 # Warm material glints without clipping to a white plane. Preserve deep purple/black shadows.
 scale=np.minimum(1,.775/np.maximum(.001,mx))
 if kind=='eye':
  metal=np.clip((rgb[:,:,0]-rgb[:,:,2])*.55+.06,0,.3);rgb=np.power(rgb,.88)
  rgb[:,:,0]*=1+metal*.16;rgb[:,:,1]*=1+metal*.06
  mx=rgb.max(axis=-1);scale=np.minimum(1,.775/np.maximum(.001,mx))
 z[:,:,:3]=rgb*scale[:,:,None]*255
 feather=smooth((1-np.abs(x))/.055)*smooth((1-np.abs(y))/.055)
 # Strike and eye are two pieces only in the concept: feather their overlapping seam.
 if kind=='beam':feather*=smooth((y+1)/.24)
 if kind=='eye':feather*=smooth((1-y)/.10)
 z[:,:,3]*=feather
 z[z[:,:,3]<=0,:3]=0
 out=Image.new('RGBA',size);a=Image.fromarray(z.astype(np.uint8),'RGBA');out.paste(a,((size[0]-a.width)//2,(size[1]-a.height)//2))
 return out
MAIN_FRAMES=[1,2,3,4,5,6,7,8,9,10,11,12,14,15,16,17,18,19,20,21,22,23]
SMALL_FRAMES=[2,3,4,5,6,8,10,23]
IMPACT_FRAMES=[13,14,15,16,17,18,19,20,21,22]
def main_eye(i):
 f=MAIN_FRAMES[i];im=src(f).crop((85,0,372,178))
 return grade(im,(295,186),'eye')
def small_eye(i):
 f=SMALL_FRAMES[i];im=src(f).crop((132,40,351,159))
 return grade(im,(227,127),'eye')
def relic(i):
 return grade(src(0).crop((130,17,271,160)),(149,151),'eye')
def impact(i):
 f=IMPACT_FRAMES[i];im=src(f).crop((54,139,401,254))
 return grade(im,(355,123),'beam')
def cloud(i):
 w,h=380,272;x,y=grid(w,h);n=noise(w,h,1227);n2=noise(w,h,513+i)
 u=x+.17*np.sin(y*3.8+i*.7)+.27*(n-.5);v=y+.12*np.sin(x*5+i*.63)+.22*(n2-.5)
 cloud=np.zeros_like(x)
 for j in range(7):
  px=(j-3)*.19+.10*math.sin(j*1.8+i*.5);py=-.13+.24*math.sin(j*2.1+i*.6)
  d=((u-px)/(.24+.07*math.sin(j+1)**2))**2+((v-py)/(.43+.05*math.sin(j+i)))**2
  cloud+=np.exp(-d*2.5)*(.52+.40*math.sin(j*2.4+i*.9)**2)
 density=np.clip(cloud*(.50+.70*n2),0,1)*np.exp(-((x/.90)**6+(y/.90)**6))
 hollow=np.exp(-((u/.3)**2+((v+.08)/.32)**2)*2)*.52
 density*=1-hollow
 light=np.clip(.23+.44*n+.46*n2+.24*density-.21*v,0,1);bronze=smooth((u+.18+.24*np.sin(v*4.4+i*.64))/.84)
 r=(24+82*light)*(1-bronze)+bronze*(47+132*light);g=(18+49*light)*(1-bronze)+bronze*(32+90*light);b=(35+76*light)*(1-bronze)+bronze*(18+39*light)
 return rgba((r,g,b),np.clip((density-.025)*1.23,0,.9),x,y)
def gaze(i):
 w,h=350,86;x,y=grid(w,h);n=noise(w,h,716+i);t=(x+1)/2
 # Bright warm edge on a darker, thick amber strand. No solid flat laser/white flash.
 band=np.zeros_like(x);shine=np.zeros_like(x)
 for j in range(7):
  center=(j-3)*.085*(1-t)**.40+.055*np.sin(t*7.2+j+i*.9)+.07*(n-.5)
  k=np.exp(-((y-center)/(.024+.032*(1-t)))**2)*np.sin(t*math.pi)**.43
  band=np.maximum(band,k*(.54+.31*math.sin(j*2)**2));shine=np.maximum(shine,k*(.25+.40*math.sin(j*4)**2))
 bulk=np.exp(-((y+.05*np.sin(t*6+i))/.25)**2)*np.sin(t*math.pi)**.6
 a=np.clip(band*.77+bulk*.31,0,.91)
 r=79+111*shine+36*bulk;g=46+105*shine+27*bulk;b=19+69*shine+12*bulk
 return rgba((r,g,b),a,x,y)
def shard(i):
 w=h=104;x,y=grid(w,h);rng=np.random.default_rng(721+i);n=noise(w,h,521+i)
 angles=np.linspace(0,math.tau,7,endpoint=False)+rng.uniform(-.14,.14,7);rad=rng.uniform(.39,.78,7);pts=np.stack([rad*np.cos(angles),rad*np.sin(angles)],-1)
 inside=np.zeros_like(x,bool);edge=np.full_like(x,3.)
 for j in range(len(pts)):
  ax,ay=pts[j];bx,by=pts[(j+1)%len(pts)];dx=bx-ax;dy=by-ay
  inside^=((ay>y)!=(by>y))&(x<(bx-ax)*(y-ay)/(by-ay+1e-8)+ax)
  p=np.clip(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy+1e-8),0,1);edge=np.minimum(edge,np.sqrt((x-ax-p*dx)**2+(y-ay-p*dy)**2))
 theta=np.arctan2(y,x);facet=np.clip(.28+.32*np.cos(np.floor((theta+math.pi)*1.8)*1.7+i)+n*.42,0,1)
 bevel=np.exp(-edge/.047);scratch=np.sin(x*28+y*17+i*3)**24
 # Actual bronze flecks with angled relief and grain, not earth stones.
 r=38+117*facet+48*bevel;g=25+83*facet+36*bevel;b=14+39*facet+20*bevel
 r+=scratch*17;g+=scratch*11;b+=scratch*5
 a=smooth(edge/.04)*inside
 return rgba((r,g,b),a,x,y)
def reflection(i):
 w,h=400,184;x,y=grid(w,h);r=np.sqrt(x*x+y*y);th=np.arctan2(y,x);n=noise(w,h,291+i);q=i/5
 R=.32+.59*q;rr=r*(1+.08*(n-.5)+.04*np.sin(th*9+i*.6))
 wave=np.exp(-((rr-R)/(.08+.055*q))**2)*(.33+.60*n)
 echo=np.exp(-((rr-R*.61)/(.17+.045*q))**2)*(.43+.27*n)
 center=np.exp(-((x/.47)**2+(y/.40)**2)*2)*.24
 a=np.clip(wave*.66+echo*.38+center*.50,0,.75)
 sh=np.clip(n*.57+wave*.53+echo*.34,.05,1);r=68+119*sh;g=42+99*sh;b=17+60*sh
 return rgba((r,g,b),a,x,y)
SPECS={
 'vfx-bn-main-eye':(main_eye,len(MAIN_FRAMES),4,90,'Original sculpted bronze mechanical eye, eyelids and iris preserved; readable crop',MAIN_FRAMES),
 'vfx-bn-small-eye':(small_eye,len(SMALL_FRAMES),4,90,'Original bronze eyelid and iris crop, replacing flat distant eye art in concept',SMALL_FRAMES),
 'vfx-bn-relic':(relic,1,1,1000,'Original golden rune ring, separate rotating rear halo',[0]),
 'vfx-bn-impact':(impact,len(IMPACT_FRAMES),4,90,'Original eye beam and lower impact matter, softly cropped and capped',IMPACT_FRAMES),
 'vfx-bn-cloud':(cloud,6,3,90,'Dark copper/indigo cloud cavities with molten bronze edge',None),
 'vfx-bn-gaze':(gaze,5,3,72,'Textured warm directional gaze threads, not damage projectiles',None),
 'vfx-bn-shard':(shard,6,3,80,'Faceted bronze shards with relief and scratches',None),
 'vfx-bn-reflection':(reflection,6,3,66,'Deep amber reflected pressure wave on wet stone',None),
}
def bake():
 result={};preview={}
 for key,(fn,n,cols,ms,role,frames) in SPECS.items():
  ims=[fn(i) for i in range(n)];w,h=ims[0].size;rows=(n+cols-1)//cols
  atlas=Image.new('RGBA',(w*cols,h*rows))
  for i,im in enumerate(ims):
   z=np.asarray(im);a=z[:,:,3];assert a[0].max()==a[-1].max()==a[:,0].max()==a[:,-1].max()==0
   assert not np.any((a>=128)&(z[:,:,:3].min(axis=-1)>200));assert (a>0).sum()>100
   atlas.paste(im,(i%cols*w,i//cols*h))
  buf=io.BytesIO();atlas.save(buf,'WEBP',lossless=True,method=6);raw=buf.getvalue();digest=hashlib.sha256(raw).hexdigest()
  m=dict(file=key+'-'+digest[:8]+'.webp',frames=n,cols=cols,rows=rows,cellW=w,cellH=h,atlasWidth=w*cols,atlasHeight=h*rows,frameMs=ms,blend='source-over',role=role,sha256=digest,bytes=len(raw),generator='build-bach-nhan-eye-review.py',keying='original seeded textures with true alpha and feathered outer edges, no near-white')
  if frames is not None:m.update(sourceClip=SOURCE.name,sourceSha256=SOURCE_SHA,sourceFrames=frames,keying='owner original bronze eye material; feathered crop, soft luminance cap, preserved geometry')
  result[key]=(m,raw);preview[key]=ims[min(n-1,4 if key=='vfx-bn-main-eye' else 3)]
 return result,preview
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('out',nargs='?');p.add_argument('--preview',action='store_true');p.add_argument('--stdout',action='store_true');a=p.parse_args()
 result,prev=bake()
 if a.preview:
  board=Image.new('RGBA',(900,700),(19,14,19,255));board.alpha_composite(prev['vfx-bn-cloud'],(265,50));board.alpha_composite(prev['vfx-bn-relic'],(360,20));board.alpha_composite(prev['vfx-bn-main-eye'],(290,155));board.alpha_composite(prev['vfx-bn-small-eye'],(52,120));board.alpha_composite(prev['vfx-bn-small-eye'],(600,136));board.alpha_composite(prev['vfx-bn-gaze'],(277,340));board.alpha_composite(prev['vfx-bn-reflection'],(250,500));board.alpha_composite(prev['vfx-bn-impact'],(280,390));board.alpha_composite(prev['vfx-bn-shard'],(699,510));buf=io.BytesIO();board.convert('RGB').save(buf,'JPEG',quality=95);print(base64.b64encode(buf.getvalue()).decode())
 elif a.stdout:
  for k,(m,b) in result.items():print(json.dumps([k,m,base64.b64encode(b).decode()],separators=(',',':')))
 else:
  if not a.out:p.error('provide review output directory')
  out=Path(a.out);out.mkdir(parents=True,exist_ok=True)
  for m,b in result.values():(out/m['file']).write_bytes(b)
  (out/'provenance-concept.json').write_text(json.dumps({k:m for k,(m,_) in result.items()},ensure_ascii=False,indent=2))
