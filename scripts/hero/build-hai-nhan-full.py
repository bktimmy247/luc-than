"""Full additive Hai Nhan: compact, offline-painted sea volumes and owner splash fragments.
No old asset is touched. Every group is an animation of one physical material;
all pacing is visual and the native staged hits retain their sole authority.
Pillow + numpy, deterministic. Source is the current owner's own keyed water clip.
"""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter
from hashlib import sha256
import json, math, io
import numpy as np
ROOT=Path(__file__).resolve().parents[2]; OUT=ROOT/'assets/vfx/hai-nhan-dong-tu'
W,H,C,R=240,208,8,3
P=json.loads((OUT/'provenance.json').read_text()); SOURCE=P['clips']['vfx-ultimate']; RAW=(OUT/SOURCE['file']).read_bytes();assert sha256(RAW).hexdigest()==SOURCE['sha256'];OLD=Image.open(io.BytesIO(RAW)).convert('RGBA')
Y,X=np.mgrid[:H,:W].astype(np.float32);S=lambda v:np.clip(v,0,1);TAU=2*np.pi

def noise(seed):
 rng=np.random.default_rng(seed);z=np.zeros((512,512),np.float32)
 for n,a in [(7,.22),(15,.24),(31,.21),(61,.17),(123,.11),(251,.05)]:
  b=np.uint8(rng.random((n+1,n+1))*255);b[-1]=b[0];b[:,-1]=b[:,0]
  z+=np.array(Image.fromarray(b).resize((512,512),Image.Resampling.BICUBIC),dtype=np.float32)*a/255
 return z
N=noise(7365);M=noise(31739)
def tex(n,u,v):
 x=np.mod(u*511,511);y=np.mod(v*511,511);i=x.astype(int);j=y.astype(int);fx=x-i;fy=y-j
 return n[j,i]*(1-fx)*(1-fy)+n[j,i+1]*fx*(1-fy)+n[j+1,i]*(1-fx)*fy+n[j+1,i+1]*fx*fy

def mix(a,b,t):return np.asarray(a)+S(t)[...,None]*(np.asarray(b)-np.asarray(a))
def G(x,c,s):return np.exp(-((x-c)/s)**2)

def rgba(rgb,alpha):
 fade=S(np.minimum.reduce([X,Y,W-1-X,H-1-Y])/8)
 alpha=np.uint8(S(alpha*fade)*255+.5);alpha[:3,:]=0;alpha[-3:,:]=0;alpha[:,:3]=0;alpha[:,-3:]=0
 rgb=np.asarray(rgb,dtype=np.float32);rgb-=np.maximum(0,rgb.min(axis=-1)-178)[...,None]
 rgb=np.uint8(np.clip(rgb,0,232));rgb[alpha==0]=0
 return Image.fromarray(np.dstack((rgb,alpha)),mode='RGBA')

def source(i,crop=None):
 c=SOURCE;x=i%c['cols']*c['cellW'];y=i//c['cols']*c['cellH']; q=OLD.crop((x,y,x+c['cellW'],y+c['cellH']))
 if crop:
  q=q.crop(crop)
  # The cropped original foam has a true transparent edge, never a hard rectangular cut.
  z=np.array(q);yy,xx=np.mgrid[:q.height,:q.width];fade=np.clip(np.minimum.reduce([yy,xx,q.width-1-xx,q.height-1-yy])/10,0,1);z[:,:,3]=np.uint8(z[:,:,3]*fade);q=Image.fromarray(z)
 if q.getbbox():q=q.crop(q.getbbox())
 # Clamp the existing source's bright highlight only on the newly re-used part.
 arr=np.array(q);rgb=np.float32(arr[:,:,:3]);rgb-=np.maximum(rgb.min(-1)-182,0)[...,None];arr[:,:,:3]=np.clip(rgb,0,232).astype('uint8');return Image.fromarray(arr)

def put(dst,img,w,h,cx,cy,angle=0,mirror=False,alpha=1):
 q=img.copy()
 if mirror:q=q.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
 if angle:q=q.rotate(angle,resample=Image.Resampling.BICUBIC,expand=True)
 scale=min(w/q.width,h/q.height);q=q.resize((max(1,round(q.width*scale)),max(1,round(q.height*scale))),Image.Resampling.LANCZOS)
 if alpha!=1:q.putalpha(q.getchannel('A').point(lambda p:round(p*alpha)))
 dst.alpha_composite(q,(round(cx-q.width/2),round(cy-q.height/2)))

def basin(f):
 # A thick, dark pool cut by rotating, folding currents. The eye itself stays the native owner clip.
 p=f/6;x=(X-W/2)/(W*.45);y=(Y-H*.59)/(H*.30);r=np.sqrt(x*x+y*y);a=np.arctan2(y,x)
 n=tex(N,a/TAU+p*.12,r*1.45);m=tex(M,x*.74+p*.13,y*.81)
 phase=4*a+22*r+TAU*p+5*n;ridge=(.5+.5*np.cos(phase));curl=ridge**3;foam=ridge**9*S((m-.22)*2.7)
 inner=S((.50-r)/.12);outer=S((1.0-r)/.11);cr=G(r,.86+.06*np.sin(a*5+TAU*p),.075)
 rim=cr*(.48+.52*n);body=outer*(.64+.25*n+.22*curl)
 rgb=mix([2,15,40],[25,110,150],.24+.42*n+.26*curl);rgb=mix(rgb,[5,20,39],inner*.91)
 # Reflective ridges concentrate around the raised lips; ragged edges remain feathered.
 rgb=mix(rgb,[65,178,198],S(foam*.93+rim*.82));rgb=mix(rgb,[135,225,228],S((foam**2+rim**3)*.66))
 alpha=S(body*.85+rim*.86+foam*.79)*outer
 a=rgba(rgb,alpha)
 # Actual original breaking crest scattered along pool's rim, not replacing the old orbit.
 for k in range(3):
  ang=TAU*(k/3+p*.26);cx=120+84*math.cos(ang);cy=125+40*math.sin(ang)
  put(a,source(19+(f+k)%3,(0,138,424,245)),66,24,cx,cy,angle=-10*math.cos(ang),mirror=k%2==1,alpha=.41)
 return a

def wall(f):
 # A rolling mass of water rises out of the pool. Slanted curved top, lit folded collar,
 # deep translucent body, multiple flow ridges which travel down and over the curling edge.
 t=f/5;x=(X-W/2)/(W*.46);z=(Y-10)/(H-25)
 n=tex(N,x*.82-z*.55+t*.19,z*1.18-t*.16);m=tex(M,x*1.31+z*.73,z*.88+t*.32)
 span=S((1.0-np.abs(x))/.23);top=.32-.24*np.cos(np.pi*(x+.10)*.65)+.10*np.sin(x*5+t*TAU)+.08*(n-.5)
 top+=.14*(1-math.sin(math.pi*(.12+.80*t)))
 bottom=.86-.24*np.abs(x)**1.5+.055*np.sin(6*x+t*TAU)+.035*(m-.5)
 d=(z-top)/np.maximum(.12,bottom-top);inside=S(d/.095)*S((1-d)/.26)*span
 flow=(.5+.5*np.cos(13*x+23*d-TAU*t+7*n));ridges=flow**8;sheet=(.5+.5*np.cos(8*x-16*d+TAU*t+5*m))**4
 lip=G(d,.065+.02*np.sin(x*9+t*TAU),.052)*S((m-.08)*1.65)
 fold=G(d,.26+.08*np.sin(x*6+TAU*t),.09);rim=G(np.abs(x),.93,.08)*G(d,.4,.39)
 body=S(.70+.23*n+.16*sheet);depth=S(.13+.36*n+.19*flow+.36*fold)
 rgb=mix([2,19,48],[24,110,157],depth);rgb=mix(rgb,[13,62,91],G(d,.55,.17)*.58)
 foam=S(lip*.95+ridges*.36+sheet*.18+rim*.35)
 rgb=mix(rgb,[55,171,201],S(foam*.91+fold*.33));rgb=mix(rgb,[144,226,230],S(lip**2*.84+ridges**3*.23))
 a=rgba(rgb,inside*body)
 # Bright, stylized owner foam broken into individual curled crests across the sculpted silhouette.
 for k in range(3):
  u=-.68+k*.68;cx=120+u*103;cy=10+(H-25)*(.28-.17*math.cos(math.pi*u*.7)+.09*(1-math.sin(math.pi*(.12+.8*t))))
  put(a,source(19+(f+k)%3,(0,138,424,245)),74,40,cx,cy+16,angle=14*(k-1),mirror=(k==2),alpha=.60)
 return a

def burst(f):
 # True forward impact: compressed crest climbs then bursts laterally; coherent ballistic foam and drops.
 u=f/5;x=(X-W/2)/(W*.47);center=H*.66;z=(Y-center)/(H*.53)
 n=tex(N,x*.8+u*.22,z*.69-u*.26);m=tex(M,x*.92,z*.72+u*.3)
 radius=.25+.67*u**.65;crest=-.10-.50*math.sin(math.pi*(.12+.79*u))*np.exp(-((x/(.27+.33*u))**2));dist=z-crest
 shape=S((radius-np.abs(x))/.09)*S((dist+.11)/.08)*S((.21-dist)/.12)
 curling=(.5+.5*np.cos(17*x+19*z-TAU*u+7*n))**6
 lip=G(dist,-.035,.067)*S((n-.10)*1.9);rim=G(np.abs(x),radius-.06,.09)*.58;rgb=mix([2,26,59],[12,119,156],.38+.45*n+.18*curling)
 rgb=mix(rgb,[71,183,207],S(lip+.54*curling+rim*.6));rgb=mix(rgb,[130,224,226],S(lip**2*.72+curling**3*.25))
 a=rgba(rgb,shape*(.70+.29*n)*(1-.34*u))
 # The original source's lower crest is material rather than a duplicate iris.
 # At hit: compact and compressed; follow-through: wide roll; after: fragmented foam.
 put(a,source(18+f,(0,123,424,245)),min(220,112+21*f),91,120,139-5*math.sin(u*math.pi),alpha=.82*(1-.24*u))
 rng=np.random.default_rng(11371);d=ImageDraw.Draw(a,'RGBA')
 for i in range(64):
  sign=1 if i%2 else -1;speed=rng.uniform(14,92);lift=rng.uniform(13,62);r=rng.uniform(1.0,3.2);b=rng.uniform(0,24)
  dx=sign*(b+speed*u);dy=-lift*4*u*(1-u)+12*u+5*rng.random();px=120+dx;py=127+dy
  if not(8<px<W-8 and 8<py<H-8):continue
  aa=round((.85-.53*u)*rng.uniform(.55,1)*255);d.ellipse((px-r,py-r*.65,px+r,py+r*.65),fill=(43,148,184,aa));d.line((px-r*.6,py-r*.4,px+r*.2,py-r*.5),fill=(137,219,227,aa),width=1)
 return a

def travelling(f):
 # Low directional wave from the caster: owner source curl plus a shaded tapered wake, no light-only trail.
 p=f/6;x=(X-110)/105;y=(Y-118)/55
 n=tex(N,x*.84-p,y*.6-p*.2);m=tex(M,x*1.3-p*.5,y*.77)
 crest=-.20-.55*np.exp(-((x-.54)/.30)**2)+.08*np.sin(7*x+TAU*p);distance=y-crest
 extent=S((.98-x)/.12)*S((x+1)/.17);body=S((distance+.10)/.15)*S((.62-distance)/.19)*extent
 folds=(.5+.5*np.cos(16*x+12*y-TAU*p+6*n))**5;lip=G(distance,.045,.084)*S((m-.14)*2.3)
 rgb=mix([2,22,47],[14,111,149],.3+.5*n+.14*folds);rgb=mix(rgb,[59,169,198],S(lip+.53*folds));rgb=mix(rgb,[137,221,230],lip**2*.68)
 a=rgba(rgb,body*(.66+.25*n));put(a,source(19+f%3,(0,132,424,245)),166,65,123,131,angle=-8,alpha=.72);return a

def clean(a):
 q=np.array(a);q[:3,:,3]=0;q[-3:,:,3]=0;q[:,:3,3]=0;q[:,-3:,3]=0;v=np.float32(q[:,:,:3]);v-=np.maximum(v.min(-1)-190,0)[...,None];q[:,:,:3]=np.clip(v,0,232).astype('uint8');q[q[:,:,3]==0]=0;assert (q[:,:,3]>=128).any();return Image.fromarray(q)
frames=[clean(im) for fun in (basin,wall,burst,travelling) for im in [fun(i) for i in range(6)]]
atlas=Image.new('RGBA',(W*C,H*R));
for i,a in enumerate(frames):atlas.alpha_composite(a,(i%C*W,i//C*H))
s=io.BytesIO();atlas.save(s,format='WEBP',lossless=True,method=6);b=s.getvalue();digest=sha256(b).hexdigest();key='vfx-hn-full-material';name=f'{key}-{digest[:8]}.webp';(OUT/name).write_bytes(b)
if key in P['clips']:
 old=P['clips'][key]['file'];
 if old!=name:(OUT/old).unlink()
P['clips'][key]={'file':name,'frames':24,'cols':C,'rows':R,'cellW':W,'cellH':H,'atlasWidth':W*C,'atlasHeight':H*R,'frameMs':90,'blend':'source-over','pivot':W/2,'foot':H/2,'role':'Animated thick tidal floor 0..5, rising water walls 6..11, forward breaking surge 12..17, directional curling wave 18..23; additive only, original eye and entire abyss remain','generator':'scripts/hero/build-hai-nhan-full.py','sha256':digest,'bytes':len(b),'sourceMaterials':[{'file':SOURCE['file'],'sha256':SOURCE['sha256'],'sourceFrames':[18,19,20,21,22,23]}]}
(OUT/'provenance.json').write_text(json.dumps(P,ensure_ascii=False,indent=2)+'\n');print(name,digest,len(b),'decoded',W*H*C*R*4)
if __name__=='__main__':
 o=Image.new('RGB',(W*6,H*4),'#173040')
 for i,a in enumerate(frames):o.paste(a,(i%6*W,i//6*H),a)
 o.save('/tmp/hai-full-sheet.jpg')
