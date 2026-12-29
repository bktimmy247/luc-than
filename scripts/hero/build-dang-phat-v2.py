"""Đằng Phát V2. Deterministic offline RGBA botanical material; original owner's jaws are retained."""
import math,json,hashlib
from pathlib import Path
from functools import lru_cache
from PIL import Image,ImageDraw
import numpy as np
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'assets/vfx/dang-phat-yeu-co';TAU=2*math.pi
S=lambda x:np.clip(x,0,1)
def gauss(x,c,s):return np.exp(-((x-c)/s)**2)
def grid(w,h): y,x=np.mgrid[:h,:w].astype(np.float32);return x,y
@lru_cache(None)
def tex(seed):
 r=np.random.default_rng(seed);out=np.zeros((512,512),np.float32)
 for n,a in ((7,.39),(16,.27),(31,.18),(63,.10),(127,.06)):
  z=np.uint8(r.random((n+1,n+1))*255);z[-1]=z[0];z[:,-1]=z[:,0];out+=np.asarray(Image.fromarray(z).resize((512,512),Image.Resampling.BICUBIC),np.float32)*a/255
 return out
def noise(u,v,seed):
 t=tex(seed);x=np.minimum(np.mod(u*511,511),510.999);y=np.minimum(np.mod(v*511,511),510.999);i=x.astype(int);j=y.astype(int);a=x-i;b=y-j
 return t[j,i]*(1-a)*(1-b)+t[j,i+1]*a*(1-b)+t[j+1,i]*(1-a)*b+t[j+1,i+1]*a*b
def rgba(rgb,a,fade=7):
 h,w=a.shape;x,y=grid(w,h);a=np.uint8(S(a*S(np.minimum.reduce([x,y,w-1-x,h-1-y])/fade))*255+.5);rgb=np.float32(rgb);rgb-=np.maximum(rgb.min(-1)-198,0)[...,None];rgb=np.uint8(np.clip(rgb,0,250));rgb[a==0]=0
 return Image.fromarray(np.dstack([rgb,a]),'RGBA')
def clean(im):
 q=np.asarray(im);return rgba(q[:,:,:3],q[:,:,3]/255,6)
def cubic(p,q,r,s,n=56):
 t=np.linspace(0,1,n)[:,None];return (1-t)**3*np.array(p)+3*(1-t)**2*t*np.array(q)+3*(1-t)*t*t*np.array(r)+t**3*np.array(s)
def leaf(im,x,y,w,l,ang,shade=0,seed=0):
 h=max(4,int(l*1.25));ww=max(4,int(w*1.8));X,Y=grid(ww,h);q=((Y/h)-.5)*2;c=.16*np.sin((q+.2)*4+shade);r=(.12+.75*S(1-np.abs(q))**.75);u=((X/ww)-.5)*2;v=(u-c)/r
 a=S((1-np.abs(v))/.08)*S((1-np.abs(q))/.09);n=noise(u*.7+.2,q*.8,seed+100);b=S(.30+.38*n-.28*v+.21*(1-q*q));rib=gauss(v,0,.09);vein=gauss(np.sin((q+np.abs(v)*.4)*28)-1,0,.20)*.16
 rgb=np.dstack([15+75*b+36*rib+18*vein+30*(.60+.40*shade)*b,25+116*b+48*rib+23*vein,19+43*b+13*rib+10*vein+14*shade]);s=rgba(rgb,a,2).rotate(ang,Image.Resampling.BICUBIC,expand=True)
 im.alpha_composite(s,(int(x-s.width/2),int(y-s.height/2)))
def branch(im,pts,maxw,shade=0,thorns=True,seed=0):
 pts=np.asarray(pts);n=len(pts);d=np.gradient(pts,axis=0);d/=np.maximum(np.linalg.norm(d,axis=1)[:,None],.001);N=np.stack([-d[:,1],d[:,0]],-1);u=np.linspace(0,1,n);w=maxw*(.08+.92*(1-u)**.82)*(1+.10*np.sin(19*u+seed));draw=ImageDraw.Draw(im)
 def shape(lo,hi,col):
  L=pts+N*(w*lo)[:,None];R=pts+N*(w*hi)[:,None];draw.polygon([tuple(x) for x in np.vstack([L,R[::-1]])],fill=col)
 shape(-1.08,1.08,(15,21,18,250))
 for j in range(9):
  lo=-1+2*j/9;hi=lo+2/9;m=(lo+hi)/2;lit=math.sqrt(max(0,1-m*m))*(.65-.18*m);shape(lo,hi,(int(19+48*lit+25*shade),int(31+80*lit+10*shade),int(21+29*lit+13*shade),255))
 rng=np.random.default_rng(seed)
 for j in range(12):
  o=rng.uniform(-.9,.9);s=int(rng.uniform(0,n*.25));e=int(rng.uniform(n*.45,n));line=pts+N*((o+.12*np.sin(u*34+j))*w)[:,None];draw.line([tuple(q) for q in line[s:e]],fill=(68+int(21*shade),87+int(16*shade),39,160),width=1)
 if thorns:
  for i in range(7,n-4,7):
   sg=-1 if (i//7)%2 else 1;base=pts[i]+N[i]*w[i]*sg;tip=base+N[i]*sg*w[i]*(1.2+.25*math.sin(i))+d[i]*w[i]*.7;p0=base-d[i]*w[i]*.58;p1=base+d[i]*w[i]*.7
   draw.polygon([tuple(p0),tuple(tip),tuple(p1)],fill=(47,23,29,250));draw.line([tuple(p0),tuple(tip)],fill=(155,98,60,240),width=1)
def fog(w,h,f,seed,kind):
 X,Y=grid(w,h);x=(X-w*.5)/(w*.5);y=(Y-h*.5)/(h*.5);p=f/6;n=noise(x*.32+.045*math.sin(TAU*p),y*.41-.03*math.cos(TAU*p),seed);m=noise(x*.92+.05*math.sin(TAU*p),y*.8,seed+1);a=S((1-np.sqrt(x*x+y*y))/.28)*S((n-.19)*2)*(.35+.65*m)
 rgb=np.dstack([9+37*m,11+35*m,14+37*m]) if kind==0 else np.dstack([16+62*m,19+39*m,20+41*m]);return rgba(rgb,a*(.8 if kind==0 else .62),8)
def canopy(f):
 w,h=416,252;p=f/6;im=fog(w,h,f,102,0)
 shapes=[((42,234),(5,115),(122,126),(184,42)),((78,229),(134,153),(25,64),(98,22)),((0,200),(69,186),(72,140),(32,97)),((165,236),(73,209),(133,146),(104,112)),((345,238),(400,159),(279,83),(338,19)),((391,230),(318,140),(413,79),(379,44)),((280,235),(373,176),(252,139),(286,84)),((416,211),(344,193),(384,118),(351,92)),((265,225),(305,185),(289,171),(229,124))]
 for j,(a,b,c,d) in enumerate(shapes):
  sway=math.sin(TAU*p+j*.69)*4;d=(d[0]+sway,d[1]-sway);pts=cubic(a,b,c,d);branch(im,pts,12.5 if j in (0,1,4,5) else 7.5,.17+.025*j,True,230+j);sg=1 if a[0]>w*.5 else -1
  for l,k in enumerate((14,29,43)):
   xx,yy=pts[k];small=cubic((xx,yy),(xx+sg*20,yy-6),(xx+sg*(28+l*7),yy-30),(xx+sg*(13+l*9),yy-37),23);branch(im,small,3.5+.32*l,.12,True,830+j*8+l)
   for r in (10,18):
    q=small[r];leaf(im,q[0]+sg*3,q[1]-3,9+(l+r)%4,20+(j+l)%4*4,sg*(25+11*l),.18+.05*l,220+j*8+l+r)
 D=ImageDraw.Draw(im)
 for x,y in ((107,23),(180,45),(338,19),(286,84),(101,117),(229,124)):
  for i in range(5):
   a=i*TAU/5+.11*math.sin(TAU*p);dx=math.cos(a)*6;dy=math.sin(a)*4;D.ellipse((x+dx-4,y+dy-4,x+dx+4,y+dy+5),fill=(104+int(20*math.cos(a)),29,41,230),outline=(156,64,69,240),width=1)
  D.ellipse((x-2,y-2,x+2,y+2),fill=(192,133,76,250))
 arr=np.array(im);X,Y=grid(w,h);n=noise(X/w*2.4,Y/h*2.1,229);m=noise(X/w*6.4,Y/h*4.9,190);arr[:,:,:3]=np.uint8(np.clip(arr[:,:,:3].astype(float)*(.72+.33*n+.14*m)[...,None],0,250))
 return clean(Image.fromarray(arr))
def floor(f):
 w,h=360,142;p=f/6;im=fog(w,h,f,180,1);X,Y=grid(w,h);x=(X-w*.5)/(w*.45);y=(Y-h*.5)/(h*.39);r=np.sqrt(x*x+y*y);n=noise(x*.83,y*.58,19);im.alpha_composite(rgba(np.dstack([20+45*n,18+45*n,17+23*n]),S((1-r)/.22)*(.65+.35*n),8))
 for j in range(12):
  a=j*TAU/12+.22*math.sin(j*7);sx=math.cos(a);sy=math.sin(a);x0,y0=w*.5,h*.5;q=cubic((x0,y0),(x0+sx*43+sy*22,y0+sy*22),(x0+sx*93-sy*16,y0+sy*35),(x0+sx*w*.44,y0+sy*h*.37),38);branch(im,q,4.8+.8*math.sin(j),.14,False,488+j);k=q[20];leaf(im,k[0],k[1],11,26,math.degrees(a)+90,.12,776+j)
 d=ImageDraw.Draw(im)
 for j in range(10):
  a=j*TAU/10;path=[]
  for k in range(8):
   t=k/8;ang=a+.24*math.sin(t*11+j);path.append((w*.5+math.cos(ang)*t*w*.39,h*.5+math.sin(ang)*t*h*.28))
  d.line(path,fill=(94,51,81,150+int(35*math.sin(TAU*p+j))),width=1)
 return clean(im)
def eruption(f):
 w,h=320,184;X,Y=grid(w,h);x=(X-w*.5)/(w*.47);y=(Y-h*.70)/(h*.32);r=np.sqrt(x*x+y*y);th=np.arctan2(y,x);p=f/8;q=1-(1-p)**2.6;n=noise(x*.77+.18,y*.52+.25,844);m=noise(x*.66-.08,y*.91+.55,777);rr=.1+.88*q
 crest=gauss(r,rr+.07*np.sin(th*9+n*6),.065+.03*p);soil=gauss(r,rr*.69,.24)*S((n-.13)*2.1);plume=gauss(x,0,.16+.48*q)*gauss(y,-.2-.25*q,.55+.55*q)*S((n-.1)*2)*(.4+.6*m);crack=S((np.cos(th*12+r*9+5*n)-.60)/.4)**3*gauss(r,rr*.63,.21)*S(r/.08)
 rgb=np.dstack([23+85*soil+105*crest+62*plume+85*crack,20+39*soil+55*crest+19*plume+60*crack,23+40*soil+80*crest+67*plume+22*crack]);return rgba(rgb,S(soil*1.22+crest*.94+plume*.81+crack*.83)*(1-p)**1.25,8)
def fragment(f):
 w=h=70;im=Image.new('RGBA',(w,h))
 if f<4:leaf(im,w*.5,h*.5,24,48,f*35-40,.15+f*.1,992+f)
 elif f<6:
  X,Y=grid(w,h);x=(X-w*.5)/(w*.42);y=(Y-h*.5)/(h*.43);r=.25+.66*S(1-np.abs(y))**.55;v=x/r;n=noise(x*.63,y*.7,432+f);a=S((1-np.abs(v))/.09)*S((1-np.abs(y))/.1);b=S(.41+.25*n-.29*v+.16*np.cos(y*3));rim=gauss(np.abs(v),.91,.09);rib=gauss(v,0,.12);im=rgba(np.dstack([48+148*b+30*rim,13+41*b+16*rib,39+56*b+13*rim]),a,5)
 else:
  d=ImageDraw.Draw(im);d.polygon([(11,36),(21,13),(47,9),(60,35),(52,55),(28,60)],fill=(47,34,29,255));d.polygon([(11,36),(21,13),(47,9),(43,35),(28,45)],fill=(115,78,56,255));d.line([(11,36),(21,13),(47,9)],fill=(165,112,70,255),width=2);d.polygon([(43,35),(60,35),(52,55),(28,60),(28,45)],fill=(65,43,38,255))
 return clean(im)
def plant_frames(C):
 c=C['vfx-ultimate'];atlas=Image.open(OUT/c['file']).convert('RGBA');out=[]
 for f in (4,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,22,23):
  z=Image.new('RGBA',(388,237));arr=np.array(atlas.crop((f%c['cols']*360,f//c['cols']*221,f%c['cols']*360+360,f//c['cols']*221+221)));Y,X=np.mgrid[:221,:360];fade=np.clip(np.minimum.reduce([X,Y,359-X,220-Y])/5,0,1);arr[:,:,3]=np.uint8(arr[:,:,3]*fade);v=arr[:,:,:3].astype(float);lum=v.mean(-1)[...,None];arr[:,:,:3]=np.uint8(np.clip((lum+(v-lum)*1.12)*1.16,0,250));z.alpha_composite(Image.fromarray(arr),(14,8));out.append(clean(z))
 return out
def pack(k,frames,pivot,role,cols):
 w,h=frames[0].size;n=len(frames);rows=math.ceil(n/cols);a=Image.new('RGBA',(w*cols,h*rows))
 for i,im in enumerate(frames):
  q=np.asarray(im);assert q[[0,-1],:,3].max()==q[:,[0,-1],3].max()==0 and not np.any((q[:,:,3]>=128)&(q[:,:,:3].min(-1)>200)),k;a.alpha_composite(im,(i%cols*w,i//cols*h))
 tmp=OUT/f'.{k}.webp';a.save(tmp,lossless=True,method=5);sha=hashlib.sha256(tmp.read_bytes()).hexdigest();p=OUT/f'{k}-{sha[:8]}.webp';tmp.replace(p)
 return {'file':p.name,'frames':n,'cols':cols,'rows':rows,'cellW':w,'cellH':h,'atlasWidth':w*cols,'atlasHeight':h*rows,'frameMs':70,'blend':'source-over','pivot':pivot[0],'foot':pivot[1],'role':role,'generator':'scripts/hero/build-dang-phat-v2.py','sha256':sha,'bytes':p.stat().st_size}
def main():
 p=OUT/'provenance.json';P=json.loads(p.read_text());C=P['clips']
 for k in list(C):
  if k.startswith('vfx-ult-dp2-'):(OUT/C.pop(k)['file']).unlink(missing_ok=True)
 blocks=[('vfx-ult-dp2-canopy',[canopy(i) for i in range(6)],(208,225),'interwoven thorn wood, leaves and buds',3),('vfx-ult-dp2-floor',[floor(i) for i in range(6)],(180,71),'radial roots invading soil',3),('vfx-ult-dp2-eruption',[eruption(i) for i in range(8)],(160,129),'soil detonation + crimson pollen',4),('vfx-ult-dp2-frag',[fragment(i) for i in range(8)],(35,35),'leaves petals earth',4),('vfx-ult-dp2-plant',plant_frames(C),(233,210),'owner flower frames 4,6–20,22,23; frame15 native bite=index10',6)]
 for k,fs,piv,role,cols in blocks:C[k]=pack(k,fs,piv,role,cols)
 p.write_text(json.dumps(P,ensure_ascii=False,indent=2)+'\n');mb=sum(x['atlasWidth']*x['atlasHeight']*4/2**20 for k,x in C.items() if k.startswith('vfx-ult-dp2-'));print('new decoded MiB',mb);assert mb<14
if __name__=='__main__':main()
