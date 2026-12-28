#!/usr/bin/env python3
"""Original raster supporting Quả Nhân's existing owner-painted sacred fruit tree.
The original vfx-ultimate atlas, body, kit and SFX are untouched. Dark bark roots,
small shoots, seed, leaf and forest mist are new transparent visual layers only.
"""
from PIL import Image, ImageDraw, ImageFilter
import numpy as np, random, math, json, hashlib, io
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];DST=ROOT/'assets/vfx/qua-nhan-khong-mat'
S=3;PI=math.pi
C=math.cos;Si=math.sin

def U(v):return int(round(v*S))
def xy(p):return tuple(map(U,p))
def new(w,h):return Image.new('RGBA',(U(w),U(h)))
def ellipse(im,b,col):ImageDraw.Draw(im).ellipse(tuple(map(U,b)),fill=col)
def line(im,pts,col,w):ImageDraw.Draw(im).line([xy(p) for p in pts],fill=col,width=max(1,U(w)),joint='curve')
def poly(im,pts,col):ImageDraw.Draw(im).polygon([xy(p) for p in pts],fill=col)
def clamp(t,a=0,b=1):return max(a,min(b,t))
def mix(a,b,t):return a+(b-a)*t
def smooth(a,b,t):q=clamp((t-a)/max(.001,b-a));return q*q*(3-2*q)
def bez(A,B,C0,D,t):return tuple((1-t)**3*A[i]+3*(1-t)**2*t*B[i]+3*(1-t)*t*t*C0[i]+t**3*D[i] for i in range(2))
def finish(im,w,h):
 im=im.resize((w,h),Image.Resampling.LANCZOS);a=np.array(im);Y,X=np.mgrid[:h,:w];edge=np.minimum(np.minimum(X,w-1-X),np.minimum(Y,h-1-Y));a[:,:,3]=np.uint8(a[:,:,3]*np.clip((edge-2)/5,0,1));a[:,:,:3]=np.minimum(a[:,:,:3],244);return Image.fromarray(a,'RGBA')

# Distinct green leaves: organic curled spear shape, darker underside and golden sap vein.
LEAF=[((27,57,32),(62,107,44),(117,169,63),(189,204,97)),((33,67,42),(66,125,68),(129,184,100),(201,213,122)),((60,51,23),(119,112,41),(179,164,61),(239,193,95)),((31,62,57),(56,119,84),(104,171,113),(181,204,139))]
def leaf_on(im,x,y,r,ang,pal=0,a=255):
 cols=LEAF[pal%len(LEAF)];X=lambda u,v:(x+C(ang)*u-Si(ang)*v,y+Si(ang)*u+C(ang)*v)
 pts=[(0,0),(.22,-.23),(.51,-.28),(.76,-.12),(1,0),(.78,.14),(.52,.32),(.21,.19),(0,0)]
 for j in range(8):
  q=1-j*.105;off=(1-q)*.48;co=tuple(int(mix(cols[0][i],cols[2][i],j/7)) for i in range(3))
  poly(im,[X(r*(u*q+off),r*v*q) for u,v in pts],co+(a,))
 line(im,[X(0,0),X(r*.39,-r*.018),X(r*.79,r*.015),X(r*.98,0)],cols[3]+(int(a*.85),),max(.4,r*.025))
 for j in range(1,5):
  q=.11+j*.148
  for sign in [-1,1]:line(im,[X(r*q,0),X(r*(q+.14),r*sign*.17*Si(q*PI))],cols[1]+(int(a*.8),),max(.3,r*.015))

def bark(im,pts,width,seed,grow=1,glow=.6):
 # Real taper with four shaded bark planes following the root's tangent. Short
 # cross-grain grooves and green sap veins make it wood, not a lightning line.
 n=max(1,min(len(pts)-1,int((len(pts)-1)*grow)));rng=random.Random(seed)
 P=pts[:n+1]
 for k,col in [(1.0,(30,23,17,255)),(.83,(66,42,25,255)),(.61,(113,74,40,255)),(.34,(155,107,58,255)),(.12,(198,147,75,240))]:
  for i in range(1,len(P)):
   q=i/(len(pts)-1);ww=max(.75,width*(1-q)**.67*k);p=pts[i];a=pts[i-1];dx,dy=p[0]-a[0],p[1]-a[1];d=max(.1,math.hypot(dx,dy));nx,ny=-dy/d,dx/d
   off=width*(1-q)**.7*(1-k)*.17;line(im,[(a[0]-nx*off,a[1]-ny*off),(p[0]-nx*off,p[1]-ny*off)],col,ww)
 for i in range(2,n,3):
  q=i/(len(pts)-1);p=pts[i];a=pts[i-1];dx,dy=p[0]-a[0],p[1]-a[1];d=max(.1,math.hypot(dx,dy));nx,ny=-dy/d,dx/d;r=width*(1-q)**.7
  line(im,[(p[0]-nx*r*.34,p[1]-ny*r*.34),(p[0]+nx*r*.12+dx*.4,p[1]+ny*r*.12+dy*.4)],(46,30,20,170),max(.6,r*.08))
  if i%2==0:
   g=(int(92+54*glow),int(130+65*glow),61,int(160+70*glow));line(im,[a,(p[0]+nx*r*.13,p[1]+ny*r*.13)],g,max(.45,r*.05))
  if width>19 and i+2<len(P):
   end=P[min(i+2+(i%3),len(P)-1)];off=r*((rng.random()-.5)*.63);line(im,[(p[0]+nx*off,p[1]+ny*off),(end[0]+nx*off*.73,end[1]+ny*off*.73)],(50,30,20,210),max(.75,r*.08));line(im,[(p[0]+nx*(off+1),p[1]+ny*(off+1)),(end[0]+nx*(off*.73+1),end[1]+ny*(off*.73+1))],(177,116,59,174),max(.38,r*.045))

def rootstrip(i,w=274,h=112):
 q=i/5;g=.11+.89*smooth(0,1,q);im=new(w,h);mid=h*.51
 A=(12,mid);B=(w*.27,mid-19);D=(w-14,mid+7);C0=(w*.72,mid+24)
 pts=[bez(A,B,C0,D,t/48) for t in range(49)]
 shade=new(w,h);line(shade,pts[:max(2,int(49*g))],(24,25,13,195),43);im.alpha_composite(shade.filter(ImageFilter.GaussianBlur(U(5))))
 # Short secondary roots grow from the same trunk, toward terrain not the sky.
 for j,(at,sgn,L) in enumerate([(.18,-1,74),(.32,1,72),(.49,-1,67),(.67,1,51)]):
  p=bez(A,B,C0,D,at);z=smooth(at,at+.25,g)
  if z<=0:continue
  b=(p[0]+L*.25,p[1]+sgn*11);d=(min(w-14,p[0]+L),mid+sgn*(h*.39));c=(p[0]+L*.64,d[1]-sgn*4)
  P=[bez(p,b,c,d,t/30) for t in range(31)];bark(im,P,13.0-j*1.1,211+j,z,.42)
 bark(im,pts,31,33,g,.72)
 for j in range(4):
  at=.16+j*.19;z=smooth(at,at+.2,g)
  if z<.4:continue
  p=bez(A,B,C0,D,at);leaf_on(im,p[0],p[1]-4,13*z,-PI*.65+j*.28,j)
 return finish(im,w,h)

def rootbed(i,w=320,h=138):
 im=new(w,h);x=w*.5;y=h*.51;rng=random.Random(311+i*48)
 glow=new(w,h);ellipse(glow,(16,14,w-16,h-12),(49,66,21,137));ellipse(glow,(40,31,w-40,h-20),(118,84,40,122));im.alpha_composite(glow.filter(ImageFilter.GaussianBlur(U(9))))
 for j in range(13):
  a=j*2*PI/13+i*.13;rr=rng.uniform(.68,.98);p=(x+C(a)*17,y+Si(a)*7);d=(x+C(a)*w*.39*rr,y+Si(a)*h*.32*rr);b=(mix(p[0],d[0],.32)+rng.uniform(-5,5),mix(p[1],d[1],.32)+rng.uniform(-7,7));c=(mix(p[0],d[0],.8)+rng.uniform(-7,7),mix(p[1],d[1],.7)+rng.uniform(-5,5));pts=[bez(p,b,c,d,t/24) for t in range(25)];bark(im,pts,14+rng.random()*12,219+j,1,.55)
  for t in [.44,.78]:
   p2=bez(p,b,c,d,t);leaf_on(im,p2[0],p2[1],9+rng.random()*8,a+(rng.random()-.5)*1.2,j)
 for j in range(58):
  a=rng.random()*2*PI;q=math.sqrt(rng.random());p=(x+C(a)*w*.37*q,y+Si(a)*h*.33*q)
  if j%4==0:leaf_on(im,*p,8+rng.random()*11,a,j,200)
  else:ellipse(im,(p[0]-1.8,p[1]-1.2,p[0]+1.8,p[1]+1.2),(142,121,63,int(55+rng.random()*120)))
 return finish(im,w,h)

def sprout(i,w=154,h=184):
 q=.13+.87*smooth(0,1,i/5);im=new(w,h);x=w*.50;y=h-16
 A=(x,y);B=(x-13,y-45);C0=(x+11,y-86);D=(x+4,y-126);pts=[bez(A,B,C0,D,t/40) for t in range(41)]
 gl=new(w,h);ellipse(gl,(x-27*q,y-7*q,x+27*q,y+7*q),(74,113,38,135));im.alpha_composite(gl.filter(ImageFilter.GaussianBlur(U(6))))
 for j,(at,sgn) in enumerate([(.28,-1),(.52,1),(.73,-1)]):
  z=smooth(at,at+.30,q)
  if z<=0:continue
  p=bez(A,B,C0,D,at);d=(p[0]+sgn*(34+j*3),p[1]-23-j*3);b=(p[0]+sgn*9,p[1]-10);c=(d[0]-sgn*8,d[1]+4);P=[bez(p,b,c,d,t/20) for t in range(21)];bark(im,P,5.5-j*.8,312+j,z,.65)
  for k in range(3):leaf_on(im,P[max(0,int((len(P)-1)*z))][0],P[max(0,int((len(P)-1)*z))][1],(25+k*6)*z,-PI/2+sgn*(.39+k*.42),j+k)
 bark(im,pts,11,18,q,.7)
 if q>.7:
  p=bez(A,B,C0,D,q);z=smooth(.7,1,q);leaf_on(im,*p,38*z,-1.35,1);leaf_on(im,*p,28*z,-.35,2)
  r=7*z;ellipse(im,(p[0]-r,p[1]-r,p[0]+r,p[1]+r),(147,100,34,255));ellipse(im,(p[0]-r*.56,p[1]-r*.72,p[0]+r*.47,p[1]+r*.28),(220,166,63,240))
 return finish(im,w,h)

def leaf(i,w=70,h=70):
 im=new(w,h);a=i*.76-.8;leaf_on(im,w*.5-C(a)*21,h*.5-Si(a)*21,43,a,i%4);return finish(im,w,h)

def seed(i,w=104,h=104):
 im=new(w,h);x=w*.5;y=h*.52;p=.55+.45*i/4;r=19*p
 gl=new(w,h);ellipse(gl,(x-r*1.9,y-r*1.9,x+r*1.9,y+r*1.9),(99,146,44,119));im.alpha_composite(gl.filter(ImageFilter.GaussianBlur(U(8))))
 for j in range(12):
  q=1-j*.062;co=tuple(int(mix((55,70,26)[k],(206,159,61)[k],j/11)) for k in range(3));ellipse(im,(x-r*q,y-r*q*.86,x+r*q,y+r*q*.86),co+(255,))
 line(im,[(x,y-r),(x+2,y-r-7)],(102,77,43,255),3);leaf_on(im,x,y-r-2,23*p,-.75,1);leaf_on(im,x,y-r-2,15*p,-2.40,2)
 for j in range(5):
  a=j*2*PI/5+i*.35;cx=x+C(a)*(r+7);cy=y+Si(a)*(r+7);ellipse(im,(cx-1.4,cy-1.4,cx+1.4,cy+1.4),(233,186,80,210))
 return finish(im,w,h)

def mist(i,w=288,h=112):
 Y,X=np.mgrid[:h,:w].astype(float);x=(X-w/2)/(w/2);y=(Y-h/2)/(h/2);t=i*2*PI/8;r=np.sqrt((x+.08*np.sin(y*4+t))**2+y*y);rng=np.random.default_rng(1129)
 noise=np.zeros((h,w),np.float32)
 for n,k in [(7,.50),(17,.26),(32,.15),(60,.09)]:
  z=rng.random((n,n));u=np.mod(X/w+i/8,n/n)*n;v=np.mod(Y/h+.13,1)*n;ix=np.floor(u).astype(int)%n;iy=np.floor(v).astype(int)%n;fx=u-np.floor(u);fy=v-np.floor(v);fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);noise+=(z[iy,ix]*(1-fx)*(1-fy)+z[iy,(ix+1)%n]*fx*(1-fy)+z[(iy+1)%n,ix]*(1-fx)*fy+z[(iy+1)%n,(ix+1)%n]*fx*fy)*k
 a=np.clip((1-r)/.4,0,1)*np.clip((noise-.22)*1.5,0,1)**1.3;q=np.clip(noise*1.25,0,1);col=np.dstack([np.uint8(28+85*q),np.uint8(46+106*q),np.uint8(21+41*q),np.uint8(a*200)]);return finish(Image.fromarray(col,'RGBA').resize((U(w),U(h)),Image.Resampling.BICUBIC),w,h)

def earth(i,w=78,h=76):
 # Five-faced earthy chunks, textured dark soil and moss, not geometric white debris.
 im=new(w,h);rng=random.Random(999+i*1249);x=w*.5;y=h*.52;R=18+rng.uniform(-2,7)
 pts=[]
 for j in range(8):
  a=j*2*PI/8+(.24+i*.10);r=R*rng.uniform(.70,1.14);pts.append((x+C(a)*r,y+Si(a)*r*.74))
 poly(im,pts,(32,27,17,253));a=(x+rng.uniform(-6,6),y+rng.uniform(-5,4))
 pal=[(75,51,31,255),(107,76,41,255),(143,99,53,255),(87,59,29,255),(55,42,24,255),(49,35,21,255),(76,51,24,255),(112,82,44,255)]
 for j in range(8):poly(im,[pts[j],pts[(j+1)%8],a],pal[j]);line(im,[pts[j],a],(55,37,22,135),.7)
 for j in range(23):
  t=rng.random()*2*PI;q=math.sqrt(rng.random())*R*.55;xx=x+C(t)*q;yy=y+Si(t)*q*.67;r=rng.uniform(.6,1.7)
  ellipse(im,(xx-r,yy-r*.8,xx+r,yy+r*.8),[(66,45,27,210),(163,116,53,190),(92,88,38,230),(115,100,41,180)][j%4])
 for j in range(5):
  t=-PI*.9+j*.36;xx=x+C(t)*R*.5;yy=y+Si(t)*R*.58;ellipse(im,(xx-2.4,yy-1.5,xx+2.4,yy+1.5),(92,112,45,215))
 return finish(im,w,h)

def wave(i,w=276,h=114):
 # A berm of lifted earth in perspective: wide broken clods physically pushed
 # forward by roots, thick dark sidewalls and ochre tops, not a smooth light ring.
 q=.28+.72*smooth(0,1,i/5);x=w*(.14+.18*q);y=h*.51;rx=(42+70*q);ry=(15+25*q);im=new(w,h)
 P=[(x+C((-PI/2+PI*j/22))*rx,y+Si((-PI/2+PI*j/22))*ry) for j in range(23)]
 rng=random.Random(1700+i*41);gl=new(w,h);line(gl,[(a-8,b+5) for a,b in P],(49,32,19,204),39);line(gl,[(a-20,b+1) for a,b in P],(123,85,38,110),26);im.alpha_composite(gl.filter(ImageFilter.GaussianBlur(U(6))))
 # The ridge has thickness and individual chunks of varying height. Rear soil
 # and moss interlock under the raised faces to avoid a single smooth contour.
 for k in range(2):
  for j,(px,py) in enumerate(P):
   r=(7+rng.random()*6+3*Si(j*PI/22))*q;xx=px-(19 if k==0 else 3)+rng.uniform(-4,5);yy=py+(4 if k==0 else -2)+rng.uniform(-3,2);height=(3+rng.random()*5)*q
   A=(xx-r*.8,yy+r*.36);B=(xx-r*.72,yy-r*.25);C0=(xx-r*.33,yy-r*.55-height);D=(xx+r*.31,yy-r*.37-height);E=(xx+r*.85,yy-r*.08);F=(xx+r*.62,yy+r*.65);G=(xx-r*.13,yy+r*.76)
   poly(im,[A,B,C0,D,E,F,G],(38,29,20,239));poly(im,[B,C0,D,E,(xx,yy+r*.09)],(132+rng.randrange(-20,25),83+rng.randrange(-8,27),43+rng.randrange(-5,12),242));poly(im,[E,F,G,(xx,yy+r*.09)],(77,49,25,246));poly(im,[A,B,(xx,yy+r*.09),G],(52,35,23,235))
   line(im,[B,C0,D],(183,129,67,178),1.1)
   for k2 in range(4):
    tx=xx+rng.uniform(-r*.5,r*.5);ty=yy+rng.uniform(-r*.5,r*.1);rr=rng.uniform(.7,1.7);ellipse(im,(tx-rr,ty-rr*.55,tx+rr,ty+rr*.55),[(57,40,24,211),(162,104,46,184),(87,104,43,206)][k2%3])
   if j%4==0:leaf_on(im,xx,yy-4,8+5*q,rng.uniform(-2.1,-.7),j%4,230)
 for j in range(25):
  px,py=P[rng.randrange(len(P))];xx=px-rng.uniform(12,39)*q;yy=py+rng.uniform(-6,8);r=rng.uniform(.8,2.2)*q
  ellipse(im,(xx-r,yy-r*.6,xx+r,yy+r*.6),(126+rng.randrange(-24,18),89,45,rng.randrange(150,230)))
 return finish(im,w,h)

def atlas(k,frames,cols,pivot,foot,frameMs,role):
 w,h=frames[0].size;rows=(len(frames)+cols-1)//cols;out=Image.new('RGBA',(w*cols,h*rows))
 for i,f in enumerate(frames):
  a=np.array(f);assert a[:1,:,3].max()==0 and a[-1:,:,3].max()==0 and a[:,:1,3].max()==0 and a[:,-1:,3].max()==0
  assert not np.any((a[:,:,3]>=128)&(a[:,:,:3].min(2)>200));assert a[:,:,3].max()>0;out.alpha_composite(f,((i%cols)*w,(i//cols)*h))
 b=io.BytesIO();out.save(b,'WEBP',lossless=True,method=4);raw=b.getvalue();sha=hashlib.sha256(raw).hexdigest();name=f'{k}-{sha[:8]}.webp';(DST/name).write_bytes(raw);print(k,out.size,len(raw),flush=True)
 return {'file':name,'frames':len(frames),'cols':cols,'rows':rows,'cellW':w,'cellH':h,'atlasWidth':out.width,'atlasHeight':out.height,'frameMs':frameMs,'blend':'source-over','pivot':pivot,'foot':foot,'role':role,'sha256':sha,'bytes':len(raw),'generator':'scripts/hero/paint-qua-nhan-ancient-root.py: original fixed-seed raster RGBA'}
def main():
 clips={};rt=[rootstrip(i) for i in range(6)];fl=[rootbed(i) for i in range(3)];sp=[sprout(i) for i in range(6)];le=[leaf(i) for i in range(8)];se=[seed(i) for i in range(5)];mi=[mist(i) for i in range(8)];ea=[earth(i) for i in range(8)];wv=[wave(i) for i in range(6)]
 for k,F,cols,px,fy,fm,role in [('root',rt,3,9,57,80,'growable branching dark bark strips, native target anchored'),('bed',fl,3,160,70,90,'rootbed moss and soil with tinted sap'),('shoot',sp,3,77,168,75,'growing seedling with green leaf and fruit'),('leaf',le,4,35,35,100,'eight jade and ochre leaves'),('seed',se,5,52,54,100,'warm green-gold fruit seed'),('mist',mi,4,144,56,90,'soft forest floor atmosphere'),('earth',ea,4,39,39,100,'eight textured soil chunks with bark/moss planes'),('wave',wv,3,76,58,75,'directional raised earth crest with ploughed roots and moss')]:clips['vfx-ancient-'+k]=atlas('vfx-ancient-'+k,F,cols,px,fy,fm,role)
 meta=json.loads((DST/'provenance.json').read_text());old=meta['clips']
 for k in list(old):
  if k.startswith('vfx-ancient-'):
   o=old.pop(k)
   if o['file']!=clips[k]['file']:(DST/o['file']).unlink(missing_ok=True)
 old.update(clips);(DST/'provenance.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2)+'\n')
 prev=Image.new('RGBA',(960,360),(22,35,26,255));prev.alpha_composite(mi[4].resize((600,150)),(0,100));prev.alpha_composite(fl[0],(5,182));prev.alpha_composite(rt[5],(314,215));prev.alpha_composite(sp[5],(604,82));prev.alpha_composite(se[4],(790,182));prev.alpha_composite(le[2],(830,90));prev.alpha_composite(wv[5],(310,80));prev.alpha_composite(ea[3],(735,90));prev.convert('RGB').save(ROOT.parent/'ancient-art-review.jpg',quality=95)
if __name__=='__main__':main()
