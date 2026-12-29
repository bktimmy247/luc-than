#!/usr/bin/env python3
"""Original 2D raster VFX for Tiểu Linh's existing Loạn Thế Hồi Xuân Trận.
The native gold ring and pink/jade smoke remain untouched. Trees, petals and
flower pulse are transparent atlas additions only; no external source."""
import json, math, random, hashlib
from pathlib import Path
from functools import lru_cache
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
ROOT=Path(__file__).resolve().parents[2]
DST=ROOT/'assets/vfx/tieu-linh'
S=2
C=math.cos
SIN=math.sin
PI=math.pi
def U(v): return int(round(v*S))
def xy(p):return tuple(map(U,p))
def e(im,box,col):ImageDraw.Draw(im).ellipse(tuple(map(U,box)),col)
def line(im,pts,col,w):ImageDraw.Draw(im).line([xy(p) for p in pts],fill=col,width=max(1,U(w)),joint="curve")
def poly(im,pts,col):ImageDraw.Draw(im).polygon([xy(p) for p in pts],fill=col)
def mix(a,b,t):return a+(b-a)*t
def clamp(v,a=0,b=1):return max(a,min(b,v))
def smooth(a,b,t):
 q=clamp((t-a)/(b-a));return q*q*(3-2*q)
def new(w,h): return Image.new('RGBA',(U(w),U(h)))
def bezier(a,b,c,d,t):return tuple((1-t)**3*a[i]+3*(1-t)**2*t*b[i]+3*(1-t)*t*t*c[i]+t**3*d[i] for i in range(2))
def paint_pet(im,x,y,r,ang,pal,alpha=255,openq=1):
 # A cupped peach petal, not a flat disk: pointed base, lobed rim, dark root
 # and irregular warm illuminated vein. Colour stays pink, never white.
 wid=r*(.56+.10*openq);lon=r*(.50+.50*openq)
 X=lambda u,v:(x+C(ang)*u-SIN(ang)*v,y+SIN(ang)*u+C(ang)*v)
 # Curved organic silhouette: the rim has a shallow peach-petal notch.
 curves=[((0,0),(.18,-.43),(.60,-1.02),(.85,-.72)),
         ((.85,-.72),(1.08,-.56),(1.14,-.18),(.94,-.015)),
         ((.94,-.015),(1.15,.20),(1.04,.76),(.72,.85)),
         ((.72,.85),(.42,.90),(.12,.40),(0,0))]
 pts=[bezier(A,B,C,D,k/12) for A,B,C,D in curves for k in range(13)]
 for j in range(8):
  ss=1-j*.105;off=lon*(1-ss)*.51
  u=j/7*3;a0=min(2,int(u));v=u-a0;rgb=tuple(int(mix(pal[a0][i],pal[a0+1][i],v)) for i in range(3))
  poly(im,[X(lon*ss*i+off,wid*ss*k) for i,k in pts],rgb+(alpha,))
 # gentle curled vein and warm translucent tip
 line(im,[X(lon*.14,0),X(lon*.41,-wid*.11),X(lon*.67,-wid*.17)],(*pal[2],alpha),max(.28,r*.025))

PALS=[[(98,29,49),(164,56,86),(217,101,139),(234,161,158)],[(110,42,71),(177,76,111),(224,121,152),(240,180,165)],[(65,52,51),(154,86,91),(222,134,139),(242,170,143)],[(85,37,67),(147,55,98),(202,106,151),(233,157,181)]]
def bloom(im,x,y,r,rot,pal,openq=1,a=255,detail=True):
 if r<.7:return
 # rear petals have a different scale/shade from frontal ones
 for j in range(5):
  ang=rot+j*PI*2/5
  paint_pet(im,x,y,r*(.90+.13*C(j*7.4+rot)),ang,pal,a,openq)
 e(im,(x-r*.17,y-r*.17,x+r*.17,y+r*.17),(105,42,52,a))
 if detail and r>2.6:
  for j in range(6):
   ang=j*PI/3+rot
   q=(x+C(ang)*r*.24,y+SIN(ang)*r*.24)
   line(im,[(x,y),q],(181,109,70,a),max(.35,r*.035))
   e(im,(q[0]-.65,q[1]-.65,q[0]+.65,q[1]+.65),(238,184,100,a))
def leaf(im,x,y,r,ang,shade=0):
 p=[]
 for j in range(17):
  q=j/16; l=r*q; w=SIN(q*PI)*r*.27
  p.append((x+C(ang)*l-SIN(ang)*w,y+SIN(ang)*l+C(ang)*w))
 for j in range(16,-1,-1):
  q=j/16;l=r*q;w=-SIN(q*PI)*r*.27
  p.append((x+C(ang)*l-SIN(ang)*w,y+SIN(ang)*l+C(ang)*w))
 pal=[(35,78,57),(53,111,78),(81,139,91),(116,149,82)]
 poly(im,p,pal[shade%4]+(220,))
 line(im,[(x,y),(x+C(ang)*r*.92,y+SIN(ang)*r*.92)],(129,151,91,165),.45)

def tree(variant,q,w=248,h=320):
 # High-fidelity original painted tree, no external character art. Change
 # depth, silhouette scale and mirror per instance; reveal grows from its root.
 src=Image.open(ROOT/'asset-sources/tieu-linh/peach-tree-source.webp').convert('RGBA')
 if variant==1:src=src.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
 a=np.asarray(src).copy();rgb=a[:,:,:3].astype(float)
 if variant==1:rgb*=np.array([.82,.83,.91])
 if variant==2:rgb*=np.array([1,.93,.85])
 a[:,:,:3]=np.uint8(np.clip(rgb,0,245));src=Image.fromarray(a)
 growth=.20+.80*q
 hh=int((h-28)*growth*(.96 if variant==1 else 1.0))
 ww=int((w-24)*growth*(.86 if variant==1 else 1.0))
 src=src.resize((U(ww),U(hh)),Image.Resampling.LANCZOS)
 im=new(w,h);root=(w*.48,h-16);shadow=new(w,h)
 e(shadow,(root[0]-ww*.40,root[1]-8,root[0]+ww*.40,root[1]+3),(42,20,29,140))
 im.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(U(4))))
 im.alpha_composite(src,(U(root[0])-src.width//2,U(root[1])-src.height))
 return finish(im,w,h)

def rootburst(n,w=252,h=126):
 im=new(w,h);q=(n+1)/7
 roots=[((32,89),(69,72),(122,100),(224,33),25,0),((34,91),(83,104),(133,97),(224,102),18,.12),((30,92),(79,67),(91,48),(182,12),16,.18),((33,93),(65,112),(129,112),(165,114),11,.24)]
 for i,(a,b,c,d,width,lag) in enumerate(roots):
  z=clamp((q-lag)/(1-lag));z=.45*z+.55*z*z
  if z<=0:continue
  pts=[bezier(a,b,c,d,z*k/64) for k in range(65)]
  for j in range(1,len(pts)):
   p,pr=pts[j],pts[j-1];j0=z*j/64
   ww=max(.5,width*(1-j0)**.72*min(1,((1-j/65)/.19)**.55))
   dx=p[0]-pr[0];dy=p[1]-pr[1];ll=math.hypot(dx,dy) or 1;ux=-dy/ll;uy=dx/ll
   for k,co in [(1.18,(39,17,29,205)),(1,(54,24,35,255)),(.82,(104,47,55,255)),(.56,(153,76,65,255)),(.28,(195,113,78,255)),(.075,(233,155,103,255))]:
    o=-ww*(1-min(1,k))*.32
    line(im,[(pr[0]+ux*o,pr[1]+uy*o),(p[0]+ux*o,p[1]+uy*o)],co,ww*k)
   if j%4==0:
    line(im,[(p[0]+ux*ww*.34,p[1]+uy*ww*.34),(p[0]-ux*ww*.43-dx*2,p[1]-uy*ww*.43-dy*2)],(83,32,38,180),max(.4,ww*.055))
  for j,at in enumerate([.37,.61,.80]):
   if z<at:continue
   x,y=bezier(a,b,c,d,at);zz=smooth(at,min(1,at+.13),z);ang=(-.9 if (j+i)%2 else .7);ex=x+C(ang)*15*zz;ey=y+SIN(ang)*15*zz
   line(im,[(x,y),(x+2*zz,y-3*zz),(ex,ey)],(98,38,44,250),max(1,width*.17*(1-at)));bloom(im,ex,ey,4.3*zz,ang,PALS[(i+j)%4],zz,255,True)
 return finish(im,w,h)

def pollenburst(n,w=218,h=138):
 yy,xx=np.mgrid[:h,:w].astype(float);x=(xx-w*.5)/(w*.5);y=(yy-h*.57)/(h*.5);q=n/7
 r=np.sqrt(x*x+y*y);th=np.arctan2(y,x);p=sample(th/(2*PI)+r*.47,r*.76-q*.33,57);m=sample(th/(2*PI)*2.7+r*.42,r*1.5-q*.28,71)
 R=.18+.69*(1-(1-q)**2);rr=r-(p-.5)*.22
 core=np.exp(-((rr-R)/(.10+.06*q))**2)*np.clip((m-.20)*2.4,0,1);plume=np.exp(-((rr-R*.73)/(.23+.08*q))**2)*np.clip((p-.23)*2.6,0,1)
 alpha=np.clip((1-r)/.12,0,1)*np.clip(core*.85+plume*.43,0,1)*(.96-.66*q);lit=np.clip(core*1.2+plume*.32,0,1)
 pic=Image.fromarray(np.dstack([np.uint8(55+178*lit),np.uint8(26+108*lit),np.uint8(41+71*lit),np.uint8(alpha*255)]),'RGBA')
 im=pic.resize((w*S,h*S),Image.Resampling.BICUBIC);rng=random.Random(12039)
 for j in range(38):
  an=rng.random()*2*PI;rad=R*(.62+.30*rng.random());cx=w*.5+C(an)*rad*w*.48;cy=h*.57+SIN(an)*rad*h*.47
  if j%3==0:paint_pet(im,cx,cy,5+3*rng.random(),an+.7,PALS[j%4],int(250*(1-q*.7)),.9)
  else:
   s=1.5+rng.random()*3.5
   poly(im,[(cx-s,cy),(cx,cy-s*.8),(cx+s*.8,cy-s*.2),(cx+s*.5,cy+s*.6)],(126,52,35,int(241*(1-q*.65))));line(im,[(cx-s,cy),(cx,cy-s*.8)],(222,148,95,int(239*(1-q*.6))),.55)
 return finish(im,w,h)

def finish(im,w,h):
 im=im.resize((w,h),Image.Resampling.LANCZOS)
 a=np.array(im)
 yy,xx=np.mgrid[:h,:w];fade=np.minimum(np.minimum(xx,w-1-xx),np.minimum(yy,h-1-yy));fade=np.clip(fade/5,0,1)
 a[:,:,3]=np.uint8(a[:,:,3].astype(float)*fade)
 a[:,:,:3]=np.minimum(a[:,:,:3],245)
 mask=(a[:,:,3]>=128)&(a[:,:,:3].min(axis=-1)>200);a[mask,1]=192
 return Image.fromarray(a,'RGBA')

def petal(n,w=52,h=52):
 im=new(w,h);x=w*.50;y=h*.55
 ang=n*.73-.9
 paint_pet(im,x-4,y+2,20,ang,PALS[n%len(PALS)],255,.82)
 return finish(im,w,h)

def bloomclip(n,w=155,h=155):
 im=new(w,h);q=n/7;x=w*.50;y=h*.54
 # tightly packed bud opens with a dramatic spread of petals; depth from posterior
 # and anterior petals. The amber center remains after the burst.
 opening=.24+.76*(1-(1-q)**2.7);rr=57*(.45+.55*opening)
 gl=new(w,h);e(gl,(x-rr*.68,y-rr*.68,x+rr*.68,y+rr*.68),(152,75,83,int(122*opening)));gl=gl.filter(ImageFilter.GaussianBlur(U(10)));im.alpha_composite(gl)
 for j in range(5):
  ang=j*2*PI/5+.13
  paint_pet(im,x,y,rr*(.83+.12*C(j*6.9)),ang,PALS[(j+2)%4],int(220+32*opening),opening)
 for j in range(5):
  ang=j*2*PI/5+.49
  paint_pet(im,x,y,rr*.57,ang,PALS[1],255,opening)
 e(im,(x-rr*.14,y-rr*.14,x+rr*.14,y+rr*.14),(103,44,52,255))
 for j in range(12):
  an=j*2*PI/12;R=rr*(.15+.12*C(j*3.3))
  p=(x+C(an)*R,y+SIN(an)*R)
  line(im,[(x,y),p],(181,114,69,230),1.2)
  e(im,(p[0]-1.6,p[1]-1.6,p[0]+1.6,p[1]+1.6),(238,186,99,255))
 return finish(im,w,h)

@lru_cache(None)
def texture(seed=101):
 rng=np.random.default_rng(seed);out=np.zeros((256,256),np.float32)
 for n,wt in [(7,.5),(13,.22),(32,.13),(65,.10),(97,.05)]:
  a=np.uint8(rng.random((n+1,n+1))*255);a[-1]=a[0];a[:,-1]=a[:,0]
  out+=np.asarray(Image.fromarray(a).resize((256,256),Image.Resampling.BICUBIC),dtype=np.float32)*wt/255
 return out
def sample(u,v,s):
 a=texture(s);x=np.minimum(np.mod(u*255,255),254.999);y=np.minimum(np.mod(v*255,255),254.999);i=x.astype(int);j=y.astype(int);f=x-i;g=y-j
 return a[j,i]*(1-f)*(1-g)+a[j,i+1]*f*(1-g)+a[j+1,i]*(1-f)*g+a[j+1,i+1]*f*g
def mist(n,w=340,h=140):
 yy,xx=np.mgrid[:h,:w].astype(float);x=(xx-w*.5)/(w*.5);y=(yy-h*.5)/(h*.5);p=n/12
 r=np.sqrt(x*x+y*y);N=sample(x*.65+p*.65,y*.58+.13,120);M=sample(x*1.75+p*.4,y*1.34+.19,151)
 lumps=np.clip((N-.24)*2.4,0,1)
 r2=np.sqrt((x+.11*np.sin(y*3+p*2*PI))**2+(y+.04*np.cos(x*6))**2)
 # Swirling but non-tornado peach/jade vapour. Shaded density on far side,
 # ragged gold flecks and illuminated front folds.
 a=np.clip((1-r2)/.34,0,1)*np.clip((1-r)/.19,0,1)*lumps**1.28
 q=np.clip(.25+.55*lumps+.28*M,0,1);v=np.clip(.5+.5*np.sin(x*5+p*2*PI+N*5),0,1)
 rim=np.clip((M-.47)*2.6,0,1)*.32
 R=55+113*q*v+45*rim;G=55+95*q*(1-v)+65*rim;B=61+88*q*v+35*rim
 pic=Image.fromarray(np.dstack([np.uint8(R),np.uint8(G),np.uint8(B),np.uint8(a*210)]),'RGBA')
 return finish(pic.resize((w*S,h*S),Image.Resampling.BICUBIC),w,h)

def floorclip(n,w=284,h=125):
 im=new(w,h);x=w/2;y=h*.53
 # The owner original gold seal remains the center; this ellipse is a dark patch
 # of roots, wisps and fallen petals, which provides a physical trunk footing.
 gl=new(w,h)
 e(gl,(12,18,w-12,h-12),(41,79,59,132))
 e(gl,(33,37,w-33,h-20),(79,36,54,122))
 gl=gl.filter(ImageFilter.GaussianBlur(U(13)));im.alpha_composite(gl)
 rng=random.Random(811+n)
 for j in range(52):
  a=j*2.399;R=math.sqrt(rng.random());cx=x+math.cos(a)*R*w*.38;cy=y+math.sin(a)*R*h*.32
  if j%5==0:leaf(im,cx,cy,5+rng.random()*6,a,3)
  else:paint_pet(im,cx,cy,4+rng.random()*5,a,PALS[j%4],int(126+rng.random()*75),.56)
 return finish(im,w,h)

def sigil(n,w=284,h=125):
 # A hand-painted flower seal in plan view, then projected into the arena floor.
 # Antique copper-gold double rims, raised rose enamel, five distinct peach lobes,
 # warm reflective grains and leaf-shaped rune ornaments (no unreadable glyphs).
 d=252;x=y=d*.5;im=new(d,d);gl=new(d,d);rng=random.Random(1437+n*31)
 color=(116,40,56,127);e(gl,(20,20,d-20,d-20),color)
 for R in [108,91,77]:
  ImageDraw.Draw(gl).ellipse(tuple(map(U,(x-R,y-R,x+R,y+R))),outline=(222,102,105,110),width=U(8))
 im.alpha_composite(gl.filter(ImageFilter.GaussianBlur(U(7))))
 dr=ImageDraw.Draw(im)
 for R,co,sw in [(111,(107,47,48,222),4.3),(110,(223,148,80,240),2.4),(104,(218,126,111,187),2.2),
                  (96,(101,42,52,195),5),(95,(233,169,94,239),2.6),(78,(210,104,119,212),2.1)]:
  dr.ellipse(tuple(map(U,(x-R,y-R,x+R,y+R))),outline=co,width=U(sw))
 # Fine ornamental petal lobes around the band, shaded like etched enamel.
 for i in range(12):
  a=2*PI*i/12+.09*n;cx=x+C(a)*85;cy=y+SIN(a)*85
  paint_pet(im,cx,cy,15,a+.22,PALS[(i+n)%4],238,.89)
  q1=(x+C(a)*76,y+SIN(a)*76);q2=(x+C(a)*92,y+SIN(a)*92)
  line(im,[q1,q2],(231,171,93,210),1.3)
  e(im,(cx-2.2,cy-2.2,cx+2.2,cy+2.2),(239,175,102,255))
 for i in range(5):
  a=i*2*PI/5+.15+n*.12
  # Curved five-point flower border with dark engraving and slim gold trim.
  pts=[]
  for j in range(41):
   q=j/40;th=a+(q-.5)*1.14;r=21+55*SIN(q*PI)**.7
   pts.append((x+C(th)*r,y+SIN(th)*r))
  line(im,pts,(105,37,55,230),5.0);line(im,pts,(236,162,111,244),2.3)
  paint_pet(im,x,y,65,a,PALS[(i+1+n)%4],211,.9)
  # A slender central vein on every large enamel petal.
  line(im,[(x+C(a)*10,y+SIN(a)*10),(x+C(a)*43,y+SIN(a)*43),(x+C(a+.08)*59,y+SIN(a+.08)*59)],(237,176,114,230),1.8)
 e(im,(x-14,y-14,x+14,y+14),(106,48,45,255));e(im,(x-11,y-11,x+11,y+11),(200,128,73,255))
 for j in range(6):
  a=j*PI/3;e(im,(x+C(a)*6-2,y+SIN(a)*6-2,x+C(a)*6+2,y+SIN(a)*6+2),(243,185,93,255))
 # Broken metallic gleams, distinct from a white flash.
 for j in range(32):
  a=rng.random()*2*PI;r=rng.choice([95,109]);cx=x+C(a)*r;cy=y+SIN(a)*r
  e(im,(cx-1.9,cy-1.9,cx+1.9,cy+1.9),(239,175,101,rng.randrange(135,239)))
 im=im.resize((U(w-12),U(h-8)),Image.Resampling.LANCZOS)
 out=new(w,h);out.alpha_composite(im,(U(6),U(4)))
 return finish(out,w,h)

def atlas(key,frames,cols,pivot,foot,frameMs,role,pack=None):
 if pack:
  oldw,oldh=frames[0].size;pivot=round(pivot*pack[0]/oldw);foot=round(foot*pack[1]/oldh)
  frames=[finish(f.resize((pack[0]*S,pack[1]*S),Image.Resampling.LANCZOS),*pack) for f in frames]
 w,h=frames[0].size
 if key=='vfx-peach-tree':
  quiet=[]
  for f in frames:
   a=np.asarray(f).copy();a[:8,:,3]=0;a[:,:8,3]=0;a[:,-8:,3]=0;quiet.append(Image.fromarray(a))
  frames=quiet
 rows=(len(frames)+cols-1)//cols
 im=Image.new('RGBA',(w*cols,h*rows))
 for i,f in enumerate(frames):
  assert f.size==(w,h)
  a=np.asarray(f)
  assert a[:1,:,3].max()==0 and a[-1:,:,3].max()==0 and a[:,:1,3].max()==0 and a[:,-1:,3].max()==0
  assert not np.any((a[:,:,3]>=128)&(a[:,:,:3].min(axis=-1)>200))
  assert a[:,:,3].max()>0
  im.alpha_composite(f,((i%cols)*w,(i//cols)*h))
 import io
 out=io.BytesIO(); im.save(out,'WEBP',lossless=True,method=4)
 b=out.getvalue();sha=hashlib.sha256(b).hexdigest();name=f'{key}-{sha[:8]}.webp'
 (DST/name).write_bytes(b)
 print(key,im.size,len(b),f'{im.width*im.height*4/2**20:.2f} MiB',flush=True)
 return {'file':name,'frames':len(frames),'cols':cols,'rows':rows,'cellW':w,'cellH':h,'atlasWidth':im.width,'atlasHeight':im.height,'frameMs':frameMs,'blend':'source-over','pivot':pivot,'foot':foot,'role':role,'sha256':sha,'bytes':len(b),'generator':'scripts/hero/paint-tieu-linh-peach-grove.py: original procedural raster art, fixed seeds and real alpha'}

def main():
 # Growth frames are non-looped; 3 variants arranged in six-frame strips.
 ts=[tree(i,q) for i in range(3) for q in [.20,.38,.54,.70,.84,1.0]]
 clips={}
 clips['vfx-peach-root']=atlas('vfx-peach-root',[rootburst(n) for n in range(7)],7,32,92,42,'seven accelerating gnarled root thrust poses, basal pivot')
 clips['vfx-peach-pressure']=atlas('vfx-peach-pressure',[pollenburst(n) for n in range(8)],4,109,79,47,'dust and bark pressure wave with material falloff')
 clips['vfx-peach-tree']=atlas('vfx-peach-tree',ts,6,119,304,90,'three asymmetric peach-tree growth sequences; foot anchored',(192,248))
 clips['vfx-peach-tree']['generator']='original generated painted asset, asset-sources/tieu-linh/peach-tree-source.webp; per-frame offline root-pivot growth, mirrored shaded variants; no external references'
 clips['vfx-peach-petal']=atlas('vfx-peach-petal',[petal(i) for i in range(6)],6,26,26,100,'individual cupped peach petals')
 clips['vfx-peach-bloom']=atlas('vfx-peach-bloom',[bloomclip(i) for i in range(8)],4,77,84,60,'eight-layered bloom at native contact marker')
 clips['vfx-peach-mist']=atlas('vfx-peach-mist',[mist(i) for i in range(12)],4,170,70,60,'pink and jade soft-edged smoke volume',(248,102))
 clips['vfx-peach-floor']=atlas('vfx-peach-floor',[floorclip(i) for i in range(3)],3,142,63,100,'three shaded root footholds with fallen petals')
 clips['vfx-peach-sigil']=atlas('vfx-peach-sigil',[sigil(i) for i in range(3)],3,142,63,100,'antique gold and rose enamel five-petal ground seal in perspective')
 meta=json.loads((DST/'provenance.json').read_text())
 for key in list(meta['clips']):
  if key.startswith('vfx-peach-'):
   old=meta['clips'].pop(key)
   if old['file']!=clips[key]['file']:(DST/old['file']).unlink(missing_ok=True)
 meta['clips'].update(clips)
 (DST/'provenance.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2)+'\n')
 prev=Image.new('RGBA',(940,420),(21,36,39,255))
 prev.alpha_composite(mist(5).resize((910,240)),(12,125))
 for i in range(3):prev.alpha_composite(ts[i*6+5],(i*255+20,45))
 prev.alpha_composite(bloomclip(7).resize((180,180)),(747,200));prev.alpha_composite(floorclip(1),(330,286));prev.alpha_composite(sigil(1),(620,287))
 prev.convert('RGB').save(ROOT.parent/'art-review.jpg',quality=95)
if __name__=='__main__':main()

