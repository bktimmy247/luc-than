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
 rng=random.Random(19341+variant*47)
 im=new(w,h); branches=[]; clusters=[]
 # The growth follows a gnarled sculptural branch lattice. Child growth follows parent
 # midpoint; blossoms open only on emerging twig tips. Branches are deliberately asymmetric.
 root=(w*.48,h-16)
 def add(a,angle,L,width,depth,start=0):
  midang=angle+rng.uniform(-.31,.31);endang=angle+rng.uniform(-.46,.46)
  d=(a[0]+C(endang)*L,a[1]+SIN(endang)*L)
  d=(max(18,min(w-18,d[0])),max(18,min(h-15,d[1])))
  b=(a[0]+C(midang)*L*.31,a[1]+SIN(midang)*L*.34)
  c=(d[0]-C(midang+.22)*L*.29,d[1]-SIN(midang+.22)*L*.27)
  dur=(.30,.31,.28,.26)[min(depth,3)]
  end=start+dur
  branches.append((a,b,c,d,width,depth,start,end,rng.random()))
  if depth<3 and L>15:
   n=4 if depth==1 else (3 if depth==0 else 2)
   for j in range(n):
    z=.35+j*(.60/max(1,n-1))+(rng.random()-.5)*.055
    p=bezier(a,b,c,d,z);da=angle+(1 if j%2==0 else -1)*rng.uniform(.38,1.14)
    if depth==0:
     da=(-PI/2)+(1 if j%2==0 else -1)*rng.uniform(.52,1.16)
    else:da=min(-.15,max(-PI+.15,da))
    add(p,da,L*rng.uniform(.44,.69),width*rng.uniform(.43,.62),depth+1,start+dur*(z*.83))
  if depth>=2:
   rr=rng.uniform(18,32)*(1 if depth==2 else .68)
   clusters.append((d,rr,start+dur*.65,rng.randrange(4),rng.random()*6.2,rng.randrange(15,26)))
  if depth==1:clusters.append((d,rng.uniform(23,40),start+dur*.75,rng.randrange(4),rng.random()*6.2,24))
 sway=[-.14,.26,-.31][variant%3]
 add(root,-PI/2+sway,151+variant*8,25-variant*2,0)
 # Major crown lobes give three genuinely different silhouettes: a broad umbrella,
 # a swept asymmetrical cascade, and an upright gnarled crown. Each bloom mass is
 # connected to a visible branch, not a floating cotton cloud.
 crowns=[[(.18,.34,.37),(.40,.18,.44),(.66,.24,.40),(.85,.40,.31)],
         [(.19,.24,.33),(.43,.19,.34),(.68,.28,.42),(.83,.49,.35)],
         [(.27,.42,.35),(.34,.15,.35),(.59,.25,.43),(.76,.41,.31)]][variant%3]
 A,B,C0,D,_,_,_,_,_=branches[0]
 for i,(cx,cy,rad) in enumerate(crowns):
  at=.26+i*.045;an=.47+i*.095;start=bezier(A,B,C0,D,an);d=(w*cx,h*cy)
  b=(mix(start[0],d[0],.29),start[1]-h*.105);c=(mix(start[0],d[0],.74),mix(start[1],d[1],.69)+h*.035)
  branches.append((start,b,c,d,12-i*.85,1,at,at+.38,rng.random()))
  clusters.append((d,rad*w*.54,at+.14,(i+variant)%4,rng.random()*6.2,38+i*3))
 # More lateral rooting branches around the physical floor origin.
 for j in range(4):
  an=[-.10,-PI+.12,-.38,-PI+.5][j]
  a=root;d=(a[0]+C(an)*(22+j*5),a[1]+SIN(an)*(25+4*j))
  branches.append((a,(mix(a[0],d[0],.4),a[1]-3),(d[0]-2,d[1]+2),d,7-j*.8,1,.03,.29,.5))
 # Keep the *whole* crown inside its cell, beyond the biggest flower radius.
 # A mathematically-zero last alpha pixel is not enough if opaque flowers meet
 # the penultimate pixels: this leaves a real quiet border, not a visibly flat edge.
 clusters=[((clamp(p[0],R+26,w-R-26),clamp(p[1],R*.82+22,h-R*.82-22)),R,at,pa,rot,n) for p,R,at,pa,rot,n in clusters]
 # Ground shadows and diffuse amber reflection only appear on the tree's own root.
 growth=smooth(0,.13,q)
 if growth>0:
  gl=new(w,h)
  e(gl,(root[0]-31*growth,root[1]-7*growth,root[0]+31*growth,root[1]+7*growth),(93,45,50,int(120*growth)))
  gl=gl.filter(ImageFilter.GaussianBlur(U(5)));im.alpha_composite(gl)
 # Branch tessellation, tapered widths and distinct planes. Rich trunk highlights,
 # irregular bark lines, gold-scarred root. Leaves and blooms behind the woody branches.
 cl=new(w,h);mass=new(w,h)
 # Gauzy deep pink volumetric lobes sit behind the individually painted blossoms.
 # Three pigment tones and offset highlights define the crown volume.
 for i,(p,R,at,pa,rot,n) in enumerate(clusters):
  z=smooth(at,at+.30,q)
  if z<=0:continue
  rng3=random.Random(6201+i*101+variant*991);r=R*z
  for j in range(10 if R>35 else 5):
   cx=p[0]+rng3.uniform(-r*.60,r*.60);cy=p[1]+rng3.uniform(-r*.48,r*.45)
   d=r*rng3.uniform(.27,.52)
   e(mass,(cx-d,cy-d*.86,cx+d,cy+d*.86),(77,34,51,int(116*z)))
   e(mass,(cx-d*.75,cy-d*.98,cx+d*.67,cy+d*.35),(157,66,94,int(143*z)))
   e(mass,(cx-d*.45,cy-d*.88,cx+d*.39,cy-d*.20),(204,110,122,int(110*z)))
 cl.alpha_composite(mass.filter(ImageFilter.GaussianBlur(U(3.0))))
 for i,(p,R,at,pa,rot,n) in enumerate(clusters):
  z=smooth(at,at+.28,q)
  if z<=0:continue
  r=R*z
  rng2=random.Random(2029+i*91+variant*651)
  # dark plum shadow underneath individual flowers, not a single opaque cotton blob
  for j in range(5):
   cx=p[0]+rng2.uniform(-r*.68,r*.68);cy=p[1]+rng2.uniform(-r*.58,r*.35)
   d=r*rng2.uniform(.21,.45)
   e(cl,(cx-d,cy-d,cx+d,cy+d),(64,29,48,int(90*z)))
  for j in range(n):
   an=j*2.399+rot;rr=math.sqrt(rng2.random())*r;cx=p[0]+C(an)*rr;cy=p[1]+SIN(an)*rr*.78
   size=rng2.uniform(3.8,8.0)*(0.5+.5*z)*(1.13 if R>35 else .95)
   if j%5==0: leaf(cl,cx,cy,size*1.8,an+.8,rng2.randrange(4))
   bloom(cl,cx,cy,size,an,PALS[pa],z,int(230*z),False)
 im.alpha_composite(cl)
 for a,b,c,d,width,depth,at,end,seed in branches:
  z=smooth(at,end,q)
  if z<=0:continue
  pts=[bezier(a,b,c,d,z*k/24) for k in range(25)]
  # 3 successive shaded wood surfaces, a slender broken warm highlight follows the curve
  for dep,co in [(1.0,(53,26,28,255)),(.73,(101,48,46,255)),(.47,(147,73,65,255)),(.15,(204,116,89,240))]:
   for j in range(1,len(pts)):
    px,py=pts[j];pr=pts[j-1];ww=max(.55,width*(1-j/30)*dep)
    ox=(1-dep)*width*.18
    line(im,[(pr[0]-ox,pr[1]),(px-ox,py)],co,ww)
  for j,p in enumerate(pts[4::4]):
   if depth>1:continue
   line(im,[(p[0]-width*.13,p[1]-1),(p[0]+width*.17,p[1]+2)],(58,30,29,210),max(.45,width*.06))
 # foreground blossoms open in groups; rich stamens on the largest ones
 for i,(p,R,at,pa,rot,n) in enumerate(clusters):
  z=smooth(at+.065,at+.40,q)
  if z<=0:continue
  rng2=random.Random(338+i*73+variant*92)
  for j in range(max(3,n//2)):
   ang=j*2.399+rot;rr=math.sqrt(rng2.random())*R*.80*z
   cx=p[0]+C(ang)*rr;cy=p[1]+SIN(ang)*rr*.68
   bloom(im,cx,cy,rng2.uniform(5.0,10.5)*z,ang,PALS[pa],z,255,True)
 # explicit edge feather everywhere, retains real alpha. Never draw a rectangle.
 return finish(im,w,h)

def finish(im,w,h):
 im=im.resize((w,h),Image.Resampling.LANCZOS)
 a=np.array(im)
 yy,xx=np.mgrid[:h,:w];fade=np.minimum(np.minimum(xx,w-1-xx),np.minimum(yy,h-1-yy));fade=np.clip(fade/5,0,1)
 a[:,:,3]=np.uint8(a[:,:,3].astype(float)*fade)
 a[:,:,:3]=np.minimum(a[:,:,:3],245)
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
 w,h=frames[0].size; rows=(len(frames)+cols-1)//cols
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
 clips['vfx-peach-tree']=atlas('vfx-peach-tree',ts,6,119,304,90,'three asymmetric peach-tree growth sequences; foot anchored',(216,280))
 clips['vfx-peach-petal']=atlas('vfx-peach-petal',[petal(i) for i in range(6)],6,26,26,100,'individual cupped peach petals')
 clips['vfx-peach-bloom']=atlas('vfx-peach-bloom',[bloomclip(i) for i in range(8)],4,77,84,60,'eight-layered bloom at native contact marker')
 clips['vfx-peach-mist']=atlas('vfx-peach-mist',[mist(i) for i in range(12)],4,170,70,60,'pink and jade soft-edged smoke volume',(280,116))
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
