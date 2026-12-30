#!/usr/bin/env python3
"""Tâm Lô Hồng Nữ full additive: genuine #727 bronze-heart material recomposed
offline into native strike groups and an actual-heal-only overlay. No runtime
painter, no new dependency, no changes to owner-supplied clip pages.
Run: python scripts/hero/build-tam-lo-full.py --materials ../tam-lo-full-reference
"""
from pathlib import Path
import argparse, hashlib, math, json
from PIL import Image, ImageDraw, ImageFilter
import numpy as np

ROOT=Path(__file__).resolve().parents[2]; OUT=ROOT/'assets/vfx/tam-lo-hong-nu'
REV='c6044db485685bb85ce6206429f126be40e09857'
M={
 'heart':('vfx-tamlo-heart-0-61cdabb8.webp','61cdabb8641258b5721aa02f3d3c4b3ec82bb8421903465760f368b362cf5e1b',212,228,4,8),
 'trail':('vfx-tamlo-trail-0-1ea89d26.webp','1ea89d26466c9a2a4cb2030999df471185458e3e22f1e77a251728d6c9e82633',286,112,4,8),
 'blast':('vfx-tamlo-blast-0-6126dde3.webp','6126dde3fcca274ab035da085f6f2a61b793c70e44f7d2aad84ec5b5ecacae32',280,268,4,10),
 'ground':('vfx-tamlo-ground-0-a5c84de5.webp','a5c84de552d5f8268460575d241ac9bbd5de92f23e94125065e8fdfd4bdb6978',324,156,4,8),
 'ember':('vfx-tamlo-ember-0-8412d0fe.webp','8412d0feee0a551db29e2a50f8d9b265c0a6309b9999b373b52c1aa6eeb0d428',44,44,4,8),
 'heal':('vfx-tamlo-heal-0-ab68af7e.webp','ab68af7e95c5901eb8aa24ca077c691ad7653c5b8af2f51900b01d2ed22aa990',164,176,4,6),
 'healground':('vfx-tamlo-healground-0-20f6284c.webp','20f6284cc9fb22c0fbe8f53c675dd445b7d334673693e0b97a75d83b270ff0a7',324,156,4,6)}
S=2; W,H=304,224
sat=lambda x:max(0.,min(1.,float(x)))
def sm(x):
 x=sat(x);return x*x*(3-2*x)
def materials(path):
 a={}
 for k,(f,sha,w,h,c,n) in M.items():
  p=path/f;assert hashlib.sha256(p.read_bytes()).hexdigest()==sha,k
  im=Image.open(p).convert('RGBA');a[k]=[]
  for i in range(n):
   pic=im.crop((i%c*w,i//c*h,(i%c+1)*w,(i//c+1)*h))
   a[k].append(pic.crop(pic.getbbox()))
 return a
def plane(w=W,h=H):return Image.new('RGBA',(w*S,h*S))
def draw(im,p,x,y,w,h=None,a=1,ang=0,mirror=False,grade=None):
 if min(w,a)<=0:return
 h=h or w*p.height/p.width
 p=p.resize((max(1,round(w*S)),max(1,round(h*S))),Image.Resampling.LANCZOS)
 if mirror:p=p.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
 if grade:
  m=np.array(p);m[:,:,:3]=np.clip(m[:,:,:3]*np.array(grade)[None,None,:],0,220).astype(np.uint8);p=Image.fromarray(m)
 if ang:p=p.rotate(ang,Image.Resampling.BICUBIC,expand=True)
 if a<1:p.putalpha(p.getchannel('A').point(lambda v:round(v*sat(a))))
 im.alpha_composite(p,(round(x*S-p.width/2),round(y*S-p.height/2)))
def finish(im,w=W,h=H):
 ar=np.array(im.resize((w,h),Image.Resampling.LANCZOS));Y,X=np.mgrid[:h,:w]
 e=np.minimum.reduce([X,w-1-X,Y,h-1-Y]);ar[:,:,3]=np.uint8(ar[:,:,3]*np.clip((e-3)/6,0,1))
 ar[:,:,:3]=np.minimum(ar[:,:,:3],220);ar[ar[:,:,3]==0]=0
 assert np.count_nonzero(ar[:,:,3]>112)>45
 return Image.fromarray(ar,'RGBA')
def line(im,p,col,width=1):
 ImageDraw.Draw(im).line([(round(x*S),round(y*S)) for x,y in p],fill=col,width=max(1,round(width*S)),joint='curve')
def oval(im,b,col,outline=None,width=1):
 ImageDraw.Draw(im).ellipse(tuple(round(v*S) for v in b),fill=col,outline=outline,width=max(1,round(width*S)))
def poly(im,p,col,outline=None):
 ImageDraw.Draw(im).polygon([(round(x*S),round(y*S)) for x,y in p],fill=col,outline=outline)
def bronze_arch(im,x,y,w,h,alpha=1):
 # Cast bronze frame: asymmetric bevels, inlaid copper rim, hand-chased rivets.
 col=lambda r,g,b,a=255:(r,g,b,round(a*alpha))
 pts=[(x-w*.48,y+h*.34),(x-w*.43,y-h*.22),(x-w*.24,y-h*.40),(x,y-h*.46),(x+w*.24,y-h*.40),(x+w*.43,y-h*.22),(x+w*.48,y+h*.34)]
 line(im,pts,col(37,19,22),9);line(im,pts,col(124,62,29),6)
 line(im,[(xx-1,yy-1.4) for xx,yy in pts],col(211,139,66),2.4)
 line(im,[(xx+1,yy+1.8) for xx,yy in pts],col(64,27,22),1.4)
 for xx,yy in pts:
  oval(im,(xx-2.3,yy-2.1,xx+2.3,yy+2.1),col(47,24,21),col(203,128,54),.8)
def cradle(im,a,x,y,w,h,i,opacity):
 # Rugged forged heart, blackened gradient pits, bronze restraints frame it rather than a new flat icon.
 draw(im,a['blast'][i%10],x,y+h*.04,w*1.32,h*1.08,.28*opacity,grade=(.75,.55,.64))
 draw(im,a['heart'][i%8],x,y,w,h,.97*opacity)
 bronze_arch(im,x,y+3,w*.87,h*.86,opacity)
def furnace(i,a):
 q=i/7;g=sm((q+.14)/.58);im=plane();rng=np.random.default_rng(5127)
 # Iron hearth rings at the rear of the enemy position, deep rust smoke,
 # three distinct silhouettes rising in staggered cadence.
 draw(im,a['blast'][i%10],152,134,274,165,.32,grade=(.55,.44,.53))
 draw(im,a['ground'][i],152,184,277,70,.8,grade=(.96,.82,.75))
 for j,(x,ww,hh,d) in enumerate([(82,78,106,.0),(223,79,115,.12),(151,129,158,.23)]):
  p=sm((q+.19-d)/.58);grow=.4+.6*p;dy=(1-p)*34
  cradle(im,a,x,111+dy+(j!=2)*18,ww*grow,hh*grow,i+j,.4+.6*p)
 # Cast support rails and vents, behind the hearth cores.
 poly(im,[(52,181),(248,181),(235,198),(65,198)],(58,26,23,240),(139,77,43,255))
 line(im,[(62,183),(237,183)],(220,151,72,240),2)
 for j in range(9):
  x=72+j*20;line(im,[(x-3,188),(x+1,194)],(136,72,39,220),3)
 for j in range(17):
  x=152+rng.uniform(-125,125);y=176-rng.uniform(0,85)*(.48+.52*g);sz=rng.uniform(2,7)
  draw(im,a['ember'][j%8],x,y,sz,sz*.76,.45+.38*g,ang=rng.uniform(-30,30))
 return finish(im)
def descending(i,a):
 q=i/7;im=plane();rng=np.random.default_rng(7921)
 # Directional tail continues above and behind the dense physical fused head,
 # core compresses toward the final contact. Alternate mirrored by native side.
 x=151+(1-q)*-21;y=140+q*19
 for j in range(3):
  draw(im,a['trail'][(i+j)%8],x-24-j*12,y-49-j*19,114-j*16,26-j*4,.86-j*.13,ang=-57+j*3,mirror=True,grade=(1,.86,.91))
 draw(im,a['blast'][i%10],x+3,y-2,105,97,.53,grade=(.81,.64,.75))
 cradle(im,a,x,y,82*(.9+.15*q),100*(.9+.1*q),i,1)
 for j in range(10):
  t=rng.uniform(.1,.95);dx=-70*t+rng.uniform(-13,14);dy=-100*t+rng.uniform(-6,10)
  draw(im,a['ember'][j%8],x+dx,y+dy,rng.uniform(3,8),rng.uniform(3,7),.85*(1-.65*t),ang=rng.uniform(-90,90))
 return finish(im)
def flame_lick(seed,phase,heat):
 # A rising layered flame membrane with turbulent edge, copper-yellow core,
 # dark red shell and transparent torn tips: physically different from smoke.
 w,h=108,154;Y,X=np.mgrid[0:h,0:w].astype(np.float32)
 t=1-Y/(h-1);x=(X-w*.5)/(w*.5)
 rng=np.random.default_rng(seed)
 n=np.zeros((h,w),np.float32)
 for size,amp in [(6,.45),(15,.29),(39,.17),(84,.09)]:
  raw=np.uint8(rng.random((size,size))*255)
  n+=np.asarray(Image.fromarray(raw).resize((w,h),Image.Resampling.BICUBIC),np.float32)/255*amp
 bend=.13*np.sin(t*7+phase)+.11*np.sin(t*14-phase*.7)*t
 width=(.83*(1-t)**.76+.04)*(.85+.17*np.sin(t*17+phase)+.18*n)
 d=np.abs(x-bend)/np.maximum(.06,width)
 rim=np.clip((1-d)*4,0,1)*np.clip((1-t)*8,0,1)
 curls=.5+.5*np.sin(d*8.8+t*22+phase+n*7)
 hot=np.clip(.19+.65*(1-d)+.35*curls*n-.21*t,0,1)
 # Rich amber core, no white or yellow-white flash.
 rgb=np.stack([95+125*hot,18+144*hot**1.25,7+43*hot],-1)
 alpha=rim*np.clip(.55+.45*n,0,1)*np.clip(t*14,0,1)*heat
 out=np.dstack((np.uint8(rgb),np.uint8(alpha*255)));out[out[:,:,3]==0]=0
 return Image.fromarray(out,'RGBA')
def eruption(i,a):
 q=i/7;g=sm((q+.07)/.53);f=1-.43*sm((q-.52)/.48);im=plane()
 # Ground ring runs outward before a secondary rolling, irregular blast.
 draw(im,a['ground'][i],152,182,110+176*g,36+47*g,.94*f)
 for j,(x,y,base) in enumerate([(114,133,100),(194,140,90),(151,114,136)]):
  n=sm((q+.17-j*.042)/.48);w=base*(.40+.78*n);h=w*(.82+q*.16)
  draw(im,a['blast'][(i+j*2)%10],x+(x-151)*g*.29,y-24*n,w,h,(.78-.08*j)*f,grade=(1,.76,.72))
  # Forceful tapered fire jets over the expanding smoke, windward broken tips.
  for k in range(3):
   fx=x+(k-1)*25+9*math.sin(i*.9+j+k);fh=(68+20*k+13*j)*(.4+.65*n)*(1-.32*q);fy=174-fh*.48
   draw(im,flame_lick(370+j*19+k,i*.82+j+k*.2,1),fx,fy,25+12*k,fh,.92*f,ang=(k-1)*13)
 # Physically torn copper/charred chips, ballistic contact, no white star.
 rng=np.random.default_rng(2371)
 for j in range(25):
  side=rng.choice([-1,1]);dx=rng.uniform(23,125)*g*side
  y=173-rng.uniform(24,127)*math.sin(min(.92,q+.13)*math.pi)-rng.uniform(3,15)
  sz=rng.uniform(4,11)*(1-.35*q)
  draw(im,a['ember'][j%8],152+dx+rng.uniform(-12,12),y,sz,sz*.8,f*.95,ang=(j*17+q*170)%180)
 return finish(im)
def hotfloor(i,a):
 q=i/7;im=plane();g=sm((q+.12)/.58);f=.95-.50*q;rng=np.random.default_rng(6193)
 # Molten fissure plate / dust bank retained as visual residue.
 draw(im,a['ground'][i],152,177,284,82,.78*f)
 draw(im,a['ground'][(i+2)%8],151,187,220,55,.67*f,mirror=True,grade=(.83,.6,.72))
 for l in range(5):
  hh=35+8*(l%3)*(1-q);draw(im,flame_lick(476+l,i*.8+l,.9),79+l*37,171-hh*.25,15+5*(l%2),hh,.71*f,ang=(l-2)*5)
 for j in range(4):
  x=60+j*62;draw(im,a['blast'][(i+j)%10],x,169-11*g,58+15*g,42+17*g,.25*f,grade=(.57,.46,.50))
 for j in range(20):
  x=152+rng.uniform(-125,125);y=185-rng.uniform(3,62)*g;sz=rng.uniform(3,9)
  draw(im,a['ember'][j%8],x,y,sz,sz*.7,.77*f,ang=rng.uniform(-50,70))
 return finish(im)
def recovery(i,a):
 # Separate atlas drawn only by existing battleHealOver when actual ally HP
 # increases. Transparent lower area preserves old generic green floor/ribbons.
 w,h=160,192;im=plane(w,h);q=i/11;p=sm((q+.1)/.40);fade=1-.55*sm((q-.63)/.37)
 draw(im,a['healground'][i%6],80,166,112+28*p,32+12*p,.29*fade)
 rng=np.random.default_rng(91)
 for j in range(6):
  t=rng.uniform(.18,1);theta=j*math.tau/6+q*4
  x=80+math.cos(theta)*44*(1-.36*p);y=153-99*t*p+math.sin(theta)*9
  draw(im,a['heal'][j%6],x,y,13+7*t,16+7*t,.72*fade,ang=math.sin(theta)*14)
 draw(im,a['heal'][min(5,i//2)],80,113-14*p,48+24*p,54+22*p,.86*fade)
 # Thin warm copper border and leaf-green translucent light, not a damage cue.
 return finish(im,w,h)
def pack(key,frames,cols,frameMs,pivot,foot,role):
 w,h=frames[0].size;rows=math.ceil(len(frames)/cols);atlas=Image.new('RGBA',(w*cols,h*rows))
 for i,im in enumerate(frames):atlas.paste(im,(i%cols*w,i//cols*h))
 tmp=OUT/(key+'.webp');atlas.save(tmp,lossless=True,method=4)
 sha=hashlib.sha256(tmp.read_bytes()).hexdigest();p=OUT/(key+'-'+sha[:8]+'.webp');tmp.replace(p)
 return {'file':p.name,'frames':len(frames),'cols':cols,'rows':rows,'cellW':w,'cellH':h,'atlasWidth':atlas.width,'atlasHeight':atlas.height,'frameMs':frameMs,'blend':'source-over','pivot':pivot,'foot':foot,'role':role,'sourceRevision':REV,'sourceMaterials':[M[k][0] for k in M],'sha256':sha,'bytes':p.stat().st_size}
ap=argparse.ArgumentParser();ap.add_argument('--materials',required=True,type=Path);args=ap.parse_args()
a=materials(args.materials);frames=[f(i,a) for f in (furnace,descending,eruption,hotfloor) for i in range(8)]
heal=[recovery(i,a) for i in range(12)]
keys={'vfx-tamlo-full-hearth':pack('vfx-tamlo-full-hearth',frames,8,75,W/2,H/2,'Full additive bronze hearth, fused heart salvo, pressure and cinders (8-cell groups)'),
 'vfx-tamlo-full-recovery':pack('vfx-tamlo-full-recovery',heal,4,100,80,175,'Actual positive ally heal only, jade heart and orbiting flecks (existing battleHealOver)')}
p=OUT/'provenance.json';d=json.loads(p.read_text());d['clips'].update(keys);p.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
review=Image.new('RGBA',(W*4, H*2),(31,26,31,255))
for n,f in enumerate([frames[0],frames[6],frames[10],frames[15],frames[17],frames[23],frames[27],heal[8]]):
 review.alpha_composite(f,(n%4*W,n//4*H))
review.convert('RGB').save(args.materials/'tam-lo-full-material-preview.jpg',quality=94)
print(json.dumps(keys,indent=2)); print('new decoded bytes',sum(v['atlasWidth']*v['atlasHeight']*4 for v in keys.values()))
