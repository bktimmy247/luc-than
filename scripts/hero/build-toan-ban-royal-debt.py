#!/usr/bin/env python3
"""Toán Bàn V3, original cutout art assembled offline into deterministic RGBA
runtime atlases. The existing owner-supplied sigil, tornado, coin rain and
linger are not replaced. This script changes presentation only.
"""
from pathlib import Path
from PIL import Image, ImageFilter, ImageDraw
import numpy as np, json, hashlib, math
ROOT=Path(__file__).resolve().parents[2]
SLUG='toan-ban-thuong-nhan'
SRC=ROOT/'asset-sources/vfx'/SLUG/'kim-toan-v3-source.webp'
OUT=ROOT/'assets/vfx'/SLUG
HERO=ROOT/'assets/characters'/SLUG/'hero.json'
sheet=Image.open(SRC).convert('RGBA')
smooth=lambda q: max(0,min(1,q))**2*(3-2*max(0,min(1,q)))
def cut(box):
 im=sheet.crop(box);a=np.array(im);a[a[:,:,3]<16]=0
 a[:,:,2]=np.minimum(a[:,:,2],np.where(a[:,:,:3].min(2)>200,168,255))
 a[a[:,:,3]==0,:3]=0
 return Image.fromarray(a)
abacus=cut((0,0,949,522));coin=cut((950,0,1536,538))
trail=cut((0,531,638,1024));blast=cut((638,535,1536,1024))
def fit(im,w,h):
 b=im.getbbox(); im=im.crop(b) if b else im
 scale=min(w/im.width,h/im.height)
 return im.resize((max(1,round(im.width*scale)),max(1,round(im.height*scale))),Image.Resampling.LANCZOS)
def paste(dst,im,x,y,w,h,angle=0,a=1):
 if a<=0:return
 p=fit(im,max(1,int(w)),max(1,int(h)))
 if angle:p=p.rotate(angle,resample=Image.Resampling.BICUBIC,expand=True)
 if a<1:
  p=p.copy();p.putalpha(p.getchannel('A').point(lambda v:int(v*a)))
 dst.alpha_composite(p,(round(x-p.width/2),round(y-p.height/2)))
def finish(im,pad=4):
 a=np.array(im.convert('RGBA'));h,w=a.shape[:2];Y,X=np.mgrid[:h,:w]
 d=np.minimum.reduce([X,w-1-X,Y,h-1-Y]);a[:,:,3]=(a[:,:,3]*np.clip(d/pad,0,1)).astype('uint8')
 a[:,:,2]=np.minimum(a[:,:,2],np.where(a[:,:,:3].min(2)>200,168,255));a[a[:,:,3]==0,:3]=0
 return Image.fromarray(a)
def board(i):
 # Held red-lacquer tower; brass bead clatter/convergence follows old sigil.
 # Each cell is a rendered physical pose; gravity and recoil are not flat scale flicker.
 w,h=352,192;im=Image.new('RGBA',(w,h));q=i/5
 scale=[.64,.82,.96,1,.95,1][i]
 # Board perspective remains recognizable even in a small screen. Coin clusters gather
 # from both outer edges; a short shudder at frame 4 drives coins toward the field.
 paste(im,abacus,w*.5+[0,-2,-1,0,4,0][i],h*.50+[9,5,2,0,-2,0][i],(w-46)*scale,(h-45)*scale,angle=[-9,-5,-2,0,3,-1][i])
 for j in range(5):
  f=(q+j*.17)%1; ang=2*math.pi*(j/5+q*.16); rr=105+14*(1-smooth(q/.7))
  x=w*.5+math.cos(ang)*rr;y=h*.58+math.sin(ang)*49
  paste(im,coin,x,y,22+9*(math.sin(ang)+1)*.5,25,angle=40*j+22*i,a=.82)
 return finish(im)
def crash(i):
 # Coin with visible thickness and directional golden trail accelerates diagonally
 # toward native target. At contact it rolls onto its rim, not through the victim.
 w,h=132,192;im=Image.new('RGBA',(w,h))
 if i<4:
  q=(i+1)/4; # the existing authored strike entry handles fast travel to the target;
  # painted tail follows the coin axis and never leads the heavy coin.
  x=65+[-18,-12,-6,0][i];y=92+[-24,-14,-6,0][i]
  paste(im,trail,x-3,y-23,105,114,angle=25,a=.76+.20*q)
  paste(im,coin,x,y+19,76+10*q,86+8*q,angle=38-18*q,a=1)
 elif i==4:
  paste(im,blast,66,126,122,86,a=.83)
  paste(im,coin,66,109,91,81,angle=16)
 elif i==5:
  paste(im,blast,66,126,116,76,a=.86)
  paste(im,coin,67,127,82,47,angle=4,a=.87)
 else:
  paste(im,blast,66,128,110,68,a=.5)
  paste(im,coin,69,135,65,30,angle=-6,a=.72)
 return finish(im)
def burst(i):
 w,h=176,132;im=Image.new('RGBA',(w,h));q=i/5
 scale=[.4,.84,1,.96,.82,.62][i];alpha=[.3,1,.98,.83,.52,.12][i]
 paste(im,blast,w*.5,h*.66,162*scale,107*scale,a=alpha)
 rng=np.random.default_rng(20261229)
 for j in range(10):
  t=j*.618*math.pi*2;nr=rng.uniform(.25,1);r=(18+65*math.sin(q*math.pi*.78))*nr
  x=w*.5+math.cos(t)*r;y=h*.63+math.sin(t)*r*.35-42*4*q*(1-q)*nr
  z=9+rng.uniform(3,9);paste(im,coin,x,y,z,z*.72,angle=j*43+q*160,a=alpha*.92)
 return finish(im)
def haze(i):
 # Dark amber volumes, not a flat tint. Slowly drifting density in two broad bands.
 w,h=320,160;Y,X=np.mgrid[:h,:w];rng=np.random.default_rng(351+i)
 n=np.zeros((h,w),float)
 for s,v in [(7,.35),(15,.29),(32,.20),(75,.16)]:
  n+=np.asarray(Image.fromarray(np.uint8(rng.random((max(3,s//2),s))*255)).resize((w,h),Image.Resampling.BICUBIC),float)*v/255
 y=Y/h;x=X/w;density=np.clip(.25+1.2*n,0,1)*(np.exp(-((y-.12)/.27)**2)*.64+np.exp(-((y-.92)/.31)**2)*.31)
 density*=.7+.3*np.cos(x*math.pi*2+i)**2
 a=(density*135).clip(0,170);lum=np.clip(n*.8+np.exp(-((x-.72)**2/.12+(y-.23)**2/.07))*.23,0,1)
 rgb=np.stack((18+77*lum,10+37*lum,8+9*lum,a),axis=2)
 return finish(Image.fromarray(np.uint8(rgb)).filter(ImageFilter.GaussianBlur(.5)))
def goldfloor(i):
 # World-sized ground clip centered at world (1150,560), behind body sprites.
 # Real metal fragments and dust, with separate warm glints rather than a white disc.
 w,h=320,160;im=Image.new('RGBA',(w,h));rng=np.random.default_rng(61229)
 cx,cy=230,100
 if i==0:
  paste(im,blast,cx,cy,166,65,a=.68)
  for j in range(30):
   th=rng.uniform(0,math.tau);r=rng.uniform(.18,1)
   x=cx+math.cos(th)*r*74;y=cy+math.sin(th)*r*37
   paste(im,coin,x,y,8+rng.uniform(1,9),6+rng.uniform(1,4),angle=rng.uniform(-60,60),a=.85)
 else:
  paste(im,blast,cx,cy,161,67,a=.42)
 return finish(im)
def falling_sprite(i):
 w=h=64;im=Image.new('RGBA',(w,h))
 if i<6:
  paste(im,coin,32,32,52,53,angle=[0,50,90,145,205,270][i],a=1)
 else:
  paste(im,blast,32,36,61,44,angle=0,a=.9 if i==6 else .65)
 return finish(im)
def atlas(key,frames,cols,ms,fn,role):
 imgs=[fn(i) for i in range(frames)];w,h=imgs[0].size;rows=(frames+cols-1)//cols
 p=Image.new('RGBA',(cols*w,rows*h))
 for i,im in enumerate(imgs):p.alpha_composite(im,(i%cols*w,i//cols*h))
 tmp=OUT/(key+'.tmp.webp');p.save(tmp,format='WEBP',lossless=True,method=6)
 b=tmp.read_bytes();sha=hashlib.sha256(b).hexdigest();f=key+'-'+sha[:8]+'.webp';tmp.replace(OUT/f)
 return dict(file=f,frames=frames,cols=cols,rows=rows,cellW=w,cellH=h,atlasWidth=cols*w,atlasHeight=rows*h,frameMs=ms,blend='source-over',pivot=round(w/2),foot=round(h/2),role=role,generator='scripts/hero/build-toan-ban-royal-debt.py (original generated RGBA sheet, deterministic compositing; native owner effects unchanged)',sha256=sha,bytes=len(b))
new={
 'vfx-tb-royal-board':atlas('vfx-tb-royal-board',6,3,115,board,'Lacquer and engraved bronze counting-board, rear emergence and heavy recoil'),
 'vfx-tb-royal-coin':atlas('vfx-tb-royal-coin',7,7,70,crash,'Heavy directional spinning square-hole coin, trail, impact, roll and settle'),
 'vfx-tb-royal-burst':atlas('vfx-tb-royal-burst',6,3,72,burst,'Per-native-contact grit and fractured coin eruption, ballistic follow-through'),
 'vfx-bd-cloud':atlas('vfx-bd-cloud',2,2,1000,haze,'Warm bronze smoke and volumetric backlight'),
 'vfx-bd-ground':atlas('vfx-bd-ground',2,2,1000,goldfloor,'Ground embedded coins, contact dust and ember rebound'),
 'vfx-bd-sprites':atlas('vfx-bd-sprites',8,4,1000,falling_sprite,'Six rotating physical brass coin sprites and two grit puffs')
}
p=OUT/'provenance.json';D=json.loads(p.read_text());D['clips'].update(new)
D['source']['royalDebtV3']={'asset':'asset-sources/vfx/'+SLUG+'/kim-toan-v3-source.webp','sha256':hashlib.sha256(SRC.read_bytes()).hexdigest(),'origin':'Original transparent OpenAI ImageGen sprite parts; antique carved lacquer abacus, gold square-hole coin, directional coin arc, dust and metal contact; no existing hero art changed.','generator':'scripts/hero/build-toan-ban-royal-debt.py','method':'RGBA alpha, painted cutouts assembled offline; use native strike and rockfall backdrop hooks without modifying shared renderer. No new SFX.'}
p.write_text(json.dumps(D,indent=2,ensure_ascii=False)+'\n')
# Exact old hero file is preserved except for explicit new cinematic blocks.
D=json.loads(HERO.read_text());C=D['battle']['actions']['ultimate']['cinematic']
src='Owner 29/12/2026: ghép ulti mới vào ulti cũ; preserve actual old owner painted sigil/coin tornado/rain, native contact cadence, SFX; draft only.'
C['strike']=[x for x in C['strike'] if not str(x.get('clip','')).startswith('vfx-tb-royal-')]
C['strike'] += [
 dict(clip='vfx-tb-royal-board',frames=[0,5],impact=4,layer='under',pieces='one',size=2.05,entry='rise',entryMs=580,at=-510,lift=.63,alpha=.97,until=2830,fade=260,source=src+' Heavy carved counting board emerges above enemies, not a replacement for the sigil.'),
 dict(clip='vfx-tb-royal-coin',frames=[0,6],impact=4,size=[.72,.86],entry='fall',entryMs=280,**{'from':1.85},at=0,lift=.1,alpha=.95,mirror='alt',fade=135,source=src+' Each physical coin plunges head-first into its true stage contact, with tail and recoil.'),
 dict(clip='vfx-tb-royal-burst',frames=[0,5],impact=1,size=[.67,.88],entry='none',at=0,lift=-.16,alpha=.86,mirror='alt',fade=105,source=src+' Painted fragments/dust rise at native hit and settle.')
]
C['backdrop']=dict(theme='rockfall',source=src+' Reuses existing falling-object backdrop with original brass coin images (not rocks); earlier scene depth, native preflight for additional pages.',**{'from':1370},full=2020,to=3029,out=230,alpha=.67,ground=.86,art=list(new))
HERO.write_text(json.dumps(D,indent=2,ensure_ascii=False)+'\n')
budget=sum(x['atlasWidth']*x['atlasHeight']*4 for x in new.values())
print('new decoded MiB',budget/2**20, 'full cast w body/owner VFX',budget/2**20+7.2509765625+10.311767578125+6.65771484375)
for k,v in new.items(): print(k,v['file'],v['bytes'])
