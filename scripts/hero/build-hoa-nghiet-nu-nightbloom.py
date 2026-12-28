#!/usr/bin/env python3
"""Hoa Nghiệt Nữ: original fixed-seed painted roots, shadow garden and jade sap.
The purple carnivorous bloom derives solely from the game's owner-supplied atlas; no hero body or combat edits.
"""
from pathlib import Path
import argparse,hashlib,io,json,math,wave
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'assets/vfx/hoa-nghiet-nu';AUDIO=ROOT/'assets/audio/sfx/hoa-nghiet-nu'
sat=lambda x:np.clip(x,0.,1.);TAU=math.pi*2
def smooth(x):
 x=sat(x);return x*x*(3-2*x)
def xy(w,h):
 yy,xx=np.mgrid[0:h,0:w].astype(np.float32);return xx/(w-1),yy/(h-1)
def noise(w,h,seed,layers=((5,.35),(13,.27),(31,.18),(67,.12),(137,.08))):
 rng=np.random.default_rng(seed);a=np.zeros((h,w),np.float32)
 for n,k in layers:
  m=max(3,round(n*h/w));im=Image.fromarray(np.uint8(rng.random((m,n))*255));a+=np.asarray(im.resize((w,h),Image.Resampling.BICUBIC),np.float32)*(k/255)
 return sat(a)
def paint(rgb,a):
 a=np.uint8(sat(a)*255);rgb=np.uint8(np.clip(rgb,0,255));rgb[a==0]=0
 return Image.fromarray(np.dstack((rgb,a)),'RGBA')
def matte(im,pad=8):
 a=np.asarray(im.convert('RGBA')).copy();h,w=a.shape[:2]
 Y,X=np.mgrid[0:h,0:w];d=np.minimum.reduce([X,w-1-X,Y,h-1-Y]);a[:,:,3]=np.uint8(a[:,:,3]*smooth(d/pad))
 # clamp near-white original highlights down to warm gold/leaf colour (no monochrome white burst)
 m=(a[:,:,3]>=128)&(a[:,:,:3].min(axis=2)>200);a[m,2]=np.minimum(a[m,2],171)
 a[a[:,:,3]==0,:3]=0;return Image.fromarray(a)
def bez(a,b,c,d,n=40):
 return np.array([(1-t)**3*np.asarray(a)+3*(1-t)**2*t*np.asarray(b)+3*(1-t)*t*t*np.asarray(c)+t**3*np.asarray(d) for t in np.linspace(0,1,n)])
def vine(d,path,width,seed,color='red',leaf=True,thorns=True):
 """Continuous tapered bark, glossy ridges and fine leaf veins, with a real
 root silhouette rather than stacked line segments or flat triangular leaves."""
 rng=np.random.default_rng(seed);p=np.asarray(path,dtype=float);n=len(p);t=np.linspace(0,1,n)
 v=np.gradient(p,axis=0);v/=np.maximum(.01,np.linalg.norm(v,axis=1,keepdims=True));N=np.stack((-v[:,1],v[:,0]),-1)
 w=np.maximum(.55,width*(1-.96*t)**.78*(.94+.045*np.sin(15*t+seed)+.038*np.sin(29*t)))
 if color=='red':shadow=(27,10,18,249);mid=(75,21,39,255);upper=(142,47,65,250);lit=(199,86,80,233);vein=(106,26,45,185)
 elif color=='green':shadow=(14,24,11,242);mid=(49,76,26,255);upper=(82,116,46,248);lit=(143,163,72,210);vein=(111,129,49,190)
 else:shadow=(21,11,18,220);mid=(54,25,38,245);upper=(100,47,62,230);lit=(143,69,76,200);vein=(77,30,45,190)
 def stroke(center,ww,c):
  a=center+N*ww[:,None]*.5;b=center-N*ww[:,None]*.5
  d.polygon([tuple(x) for x in list(a)+list(b[::-1])],fill=c)
 stroke(p,w+2,shadow);stroke(p,w,mid)
 stroke(p-N*w[:,None]*.18,w*.57,upper)
 stroke(p-N*w[:,None]*.29,w*.17,lit)
 # Organic longitudinal bark grain: short irregular dark scars following the
 # curve. Avoid the regular cross-cut segments that resemble a mechanical hose.
 for j in range(4,n-7,3):
  if w[j]<3.5:continue
  z=rng.uniform(-.36,.39);k=min(n-1,j+rng.integers(3,7))
  a=p[j]+N[j]*w[j]*z;b=p[k]+N[k]*w[k]*(z+rng.uniform(-.08,.08))
  m=(a+b)*.5+N[j]*rng.uniform(-.8,.8)
  d.line([tuple(a),tuple(m),tuple(b)],fill=vein,width=max(1,round(w[j]*.055)))
  if j%4==0:
   d.line([tuple(a-N[j]*1.1),tuple(m-N[j]*.8),tuple(b-N[k]*.75)],fill=lit,width=1)
  if thorns and j%5==1 and j<.91*n:
   N2=N[j]*(1 if j%2 else -1);a=p[j]+N2*w[j]*.27
   e=a+N2*(w[j]*.85+5)-v[j]*(w[j]*.85+3)
   b=a+N2*(w[j]*.63+2)+v[j]*(w[j]*.05);c=e+v[j]*w[j]*.38
   side0=bez(a-v[j]*w[j]*.3,b,c,e,12)
   side1=bez(e,e+v[j]*w[j]*.1,a+N2*w[j]*.2+v[j]*w[j]*.6,a+v[j]*w[j]*.55,12)
   d.polygon([tuple(x) for x in list(side0)+list(side1)],fill=upper,outline=shadow)
   d.line([tuple(x) for x in side0],fill=lit,width=1)
 # Almond leaves, shaded blade split by central rib, tiny veins. Widening
 # toward midleaf and curving tapers make the foliage recognizable at phone scale.
 if leaf:
  for j in range(5,n-5,9):
   N2=N[j]*(1 if (j//9+seed)%2 else -1);a=p[j]+N2*w[j]*.2
   LL=width*.63+11+rng.uniform(-2,4);b=a+N2*LL*.75+v[j]*LL*.88
   dv=b-a;cross=np.array([-dv[1],dv[0]])*.24
   L=bez(a,a+dv*.28+cross*1.05,a+dv*.70+cross*.76,b,17)
   R=bez(b,a+dv*.70-cross*.66,a+dv*.24-cross*.84,a,17)
   d.polygon([tuple(x) for x in list(L)+list(R)],fill=(35,67,29,247),outline=(16,37,20,245))
   d.polygon([tuple(x) for x in list(L)+[tuple(b),tuple(a+dv*.54+cross*.03),tuple(a)]],fill=(75,117,48,247))
   d.line([tuple(a),tuple(a+dv*.55),tuple(b)],fill=(151,163,74,205),width=1)
   for k in [.26,.44,.62]:
    o=a+dv*k
    d.line([tuple(o),tuple(a+dv*(k+.16)+cross*.49)],fill=(129,148,64,180),width=1)
    d.line([tuple(o),tuple(a+dv*(k+.13)-cross*.45)],fill=(53,87,34,200),width=1)
def rootstrip(i):
 w,h=492,164;u,v=xy(w,h);xx=(u-.5)/.5;yy=(v-.59)/.41
 n=noise(w,h,900+i);r=np.sqrt((xx*.93)**2+yy*yy)
 den=np.exp(-((yy-.09*np.sin(xx*9+i))/.42)**2)*sat((n-.13)*1.75)*smooth((1-r)/.23)
 L=sat(n*.95);im=paint(np.stack((27+115*L,7+35*L,17+48*L),-1),den*.88)
 # three central intertwined crimson roots with directionally curved thorn tips
 d=ImageDraw.Draw(im)
 for k in range(3):
  p=bez((18,87+k*14),(100,19+19*k+i*3),(267,140-k*17),(w-18,68+7*k),84)
  vine(d,p,[26,18,13][k],820+i*11+k,'red',True,True)
  for j in [18,36,53]:
   a=p[j];dr=(-1 if (j+k)%2 else 1);b=a+[28,dr*36];c=a+[70,dr*(28+6*k)];e=a+[106,dr*16]
   vine(d,bez(a,b,c,e,25),7+k,90+j+i,'red',True)
 # back-lit root sap wisps, not separate lightning bolts
 a=np.exp(-((yy-.14-.16*np.sin(xx*5+i*.7)+.06*(n-.5))/.085)**2)*smooth((.98-np.abs(xx))/.25)*sat((n-.2)*2.4)
 b=np.exp(-((yy-.15-.20*np.sin(xx*9+i*.43))/.19)**2)*smooth((.97-np.abs(xx))/.2)*sat((n-.24)*2)
 im.alpha_composite(paint(np.stack((69+149*n,22+62*n,38+54*n),-1),a*.69+b*.23))
 arr=np.asarray(im).copy();g=.58+.78*noise(w,h,548,((17,.33),(41,.30),(81,.21),(171,.16)));arr[:,:,:3]=np.uint8(np.clip(arr[:,:,:3]*g[...,None],0,255));return matte(Image.fromarray(arr),9)
def ground(i):
 w,h=324,176;u,v=xy(w,h);x=(u-.5)/.5;y=(v-.5)/.5;q=TAU*i/8
 n=noise(w,h,491);f=noise(w,h,619,((13,.36),(31,.32),(63,.22),(127,.10)))
 r=np.sqrt(x*x+y*y);th=np.arctan2(y,x);rr=r+.06*np.sin(th*8+q)+.045*(n-.5)
 rim=np.exp(-((rr-.72)/.07)**2);bed=np.exp(-(r/.69)**2)*sat((n-.10)*1.95);cracks=(.5+.5*np.sin(20*x+18*y+n*14))**8*(.5+.5*np.cos(13*x-11*y+f*21))**5
 A=sat(bed*.50+rim*.73+cracks*.22*smooth((.80-r)/.12))*smooth((.98-r)/.13)
 L=sat(.13+.67*rim+.43*n)
 im=paint(np.stack((23+132*L,8+44*L,16+42*L),-1),A);d=ImageDraw.Draw(im)
 for j in range(11):
  a=j*TAU/11+.11*math.sin(q+j);tip=np.array([w*.5+math.cos(a)*w*.42,h*.5+math.sin(a)*h*.40])
  p0=np.array([w*.5+math.cos(a-.6)*w*.125,h*.5+math.sin(a-.6)*h*.13]);b=p0+[math.cos(a+1.5)*45,math.sin(a+1.5)*21];c=tip-[math.cos(a-.4)*42,math.sin(a-.4)*26]
  vine(d,bez(p0,b,c,tip,24),7+(j%3)*3,219+j,'red',True)
 return matte(im,8)
def grove(i):
 w,h=600,276;u,v=xy(w,h);x=(u-.5)/.5;y=(v-.55)/.5;q=TAU*i/4
 n=noise(w,h,745);f=noise(w,h,902)
 r=np.sqrt((x*.85)**2+(y*.93)**2)
 bank=np.exp(-((y+.14+.19*x*x-.13*np.sin(x*4+q))/.50)**2)*sat((n-.19)*2.5)
 halo=np.exp(-((r-.66)/.24)**2)*sat((f-.22)*2)
 A=sat(bank*.91+halo*.61)*smooth((1-r)/.29)
 L=sat(.13+n*.46+halo*.37)
 im=paint(np.stack((24+101*L,9+32*L,23+77*L),-1),A)
 # silhouetted arches of twisted, toxic woodland surround the open title zone.
 d=ImageDraw.Draw(im)
 for k in range(3):
  for side in [0,1]:
   p=bez((15+k*21,251),(37+k*19,60+k*19),(200+k*21,5+k*10),(271-k*8,21+k*13+(19 if side else 0)),68)
   if side:p[:,0]=w-p[:,0]
   vine(d,p,33-k*6,455+k*5+side,'dark',True,True)
   for j in [12,28,46]:
    a=p[j];g=1 if side==0 else -1;b=a+np.array([g*28,-47]);c=a+[g*65,-8];e=a+[g*84,-19]
    vine(d,bez(a,b,c,e,24),11-k,876+j+k,'dark',True)
 # drifting pollen and ember petals, soft subdued burgundy/bronze.
 p=Image.new('RGBA',(w,h));dd=ImageDraw.Draw(p);rng=np.random.default_rng(245)
 for j in range(92):
  xx=rng.uniform(25,w-25);yy=rng.uniform(12,h-18);a=int(rng.uniform(18,95)*(.6+.4*math.sin(q+j)**2));z=rng.uniform(.6,2.7)
  dd.ellipse((xx-z,yy-z*.55,xx+z,yy+z*.55),fill=(213,122 if j%4 else 173,93,a))
 im.alpha_composite(p);arr=np.asarray(im).copy();g=.52+.73*noise(w,h,943,((17,.33),(47,.30),(81,.21),(171,.16)));arr[:,:,:3]=np.uint8(np.clip(arr[:,:,:3]*g[...,None],0,255));return matte(Image.fromarray(arr),17)
def bloom(i):
 # Exact owner flower silhouette: same source-cell alignment in all selected
 # frames, no generative redesign of the monster or its jaw. Retain red roots.
 old=Image.open(OUT/'vfx-ultimate-52f51e0a.webp').convert('RGBA')
 seq=[0,3,5,7,8,12,16,19,22,23];frame=seq[i]
 fr=old.crop((frame%8*440,frame//8*223,(frame%8+1)*440,(frame//8+1)*223))
 # Keep whole bloom/crown around pivot, feather old edge, suppress green/white ring glare.
 fr=fr.crop((29,0,411,223)).resize((334,195),Image.Resampling.LANCZOS)
 a=np.asarray(fr).copy();rgb=a[:,:,:3].astype(np.float32);m=(a[:,:,3]>0)
 red=sat((rgb[:,:,0]-rgb[:,:,1]+22)/110);dark=sat((112-rgb.max(axis=2))/112)
 rgb[:,:,0]=np.clip(rgb[:,:,0]*(1.10+.18*red)+9*dark,0,248)
 rgb[:,:,1]=np.clip(rgb[:,:,1]*1.04+3*dark,0,231)
 rgb[:,:,2]=np.clip(rgb[:,:,2]*1.12+9*dark,0,192)
 a[:,:,:3]=rgb.astype(np.uint8)
 fr=Image.fromarray(a)
 im=Image.new('RGBA',(356,212));im.alpha_composite(fr,(11,4));return matte(im,8)
def heal(i):
 w,h=240,264;u,v=xy(w,h);x=(u-.5)/.5;y=(v-.82)/.82;q=TAU*i/6
 n=noise(w,h,74);f=noise(w,h,104)
 # Living sap rises from leaf crown in two uneven spirals, primarily lower body.
 spread=.28+.48*smooth((v-.20)/.6);curve=.37*np.sin(v*TAU*1.2+q)*smooth((v-.06)/.2)
 w1=np.exp(-((x-curve)/(.04+.1*spread))**2)*smooth((v-.05)/.22)*smooth((.93-v)/.17)
 w2=np.exp(-((x+curve*.83)/(.05+.08*spread))**2)*smooth((v-.12)/.22)*smooth((.91-v)/.16)
 core=np.exp(-(x/(.34+.2*spread))**2)*np.exp(-((v-.65)/.32)**2)*sat((n-.21)*1.9)
 rim=np.exp(-((np.sqrt((x/.88)**2+((v-.87)/.14)**2)-.73)/.07)**2)
 A=sat(w1*.71+w2*.47+core*.40+rim*.78);L=sat(.11+w1*.49+w2*.41+n*.34+rim*.57)
 im=paint(np.stack((21+151*L,65+145*L,29+76*L),-1),A)
 d=ImageDraw.Draw(im);rng=np.random.default_rng(418)
 for j in range(13):
  sy=(.12+.78*((.125*j+i/6)%1))*h;sx=w*.5+math.sin(sy/h*TAU*1.3+j*2.4+q)*(16+21*sy/h);s=rng.uniform(3,8)
  pp=[(sx-s*.7,sy+s),(sx-s,sy-s*.36),(sx+s,sy-s*1.2),(sx+s*.52,sy+.18*s)]
  d.polygon(pp,fill=(101,157,50,215),outline=(37,88,23,220));d.line([pp[0],pp[2]],fill=(194,177,87,235),width=1)
 for j in range(40):
  sy=rng.uniform(22,h-24);sx=w*.5+rng.normal(0,26+sy*.065);r=rng.uniform(.7,1.9)
  d.ellipse((sx-r,sy-r,sx+r,sy+r),fill=(190,206,91,int(rng.uniform(70,190))))
 return matte(im,9)
def petal(i):
 w=h=78;u,v=xy(w,h);x=(u-.5)/.5;y=(v-.5)/.5
 n=noise(w,h,599+i);xx=x+.22*y*y;yy=y+.10*np.sin(x*5);r=(xx/.64)**2+((yy+.04)/.84)**2
 A=smooth((1-r)/.10);L=sat(.15+.47*(1-r)+.40*n+.30*np.exp(-((xx+.14)/.12)**2))
 if i>=4:rgb=np.stack((37+92*L,66+116*L,22+56*L),-1)
 else:rgb=np.stack((91+147*L,19+65*L,48+75*L),-1)
 im=paint(rgb,A);d=ImageDraw.Draw(im)
 d.line([(w*.40,h*.83),(w*.42,h*.54),(w*.58,h*.24)],fill=((184,188,92,185) if i>=4 else (218,121,115,185)),width=1)
 return matte(im,6)
def sfx(file,heal=False):
 # Original non-musical Foley: torn woody root snap or soft leaves/pollen rustle.
 fs=44100;t=np.arange(int(fs*(.47 if heal else .43)),dtype=float)/fs;rng=np.random.default_rng(432 if heal else 113);n=rng.normal(size=len(t));f=np.fft.rfftfreq(len(t),1/fs)
 def band(lo,hi):
  a=sat(f/lo-1)*sat(hi*1.6/np.maximum(f,1)-1);y=np.fft.irfft(np.fft.rfft(n)*a,n=len(t));return y/(np.std(y)+1e-8)
 if heal:out=.13*band(1100,7900)*np.exp(-t/.18)*smooth(t/.05)+.06*band(300,1200)*np.exp(-t/.15)
 else:out=.25*band(400,2500)*np.exp(-t/.042)+.13*band(1800,8500)*np.exp(-t/.017)+.22*np.sin(TAU*(79*t-52*t*t))*np.exp(-t/.078)
 for k in range(4):
  j=int(fs*(.06+k*.044));nn=min(len(t)-j,int(fs*.08));out[j:j+nn]+=(.045 if heal else .08)*band(1200,6900)[:nn]*np.exp(-np.arange(nn)/(fs*.020))
 out*=smooth(t/.003)*smooth((t[-1]-t)/.03);out*=.20/max(1e-8,np.max(np.abs(out)))
 with wave.open(str(AUDIO/file),'wb') as w:w.setparams((1,2,fs,len(t),'NONE','not compressed'));w.writeframes(np.int16(np.clip(out,-1,1)*32767).tobytes())
def sheet(key,frames,cols,role):
 w,h=frames[0].size;rows=math.ceil(len(frames)/cols);im=Image.new('RGBA',(w*cols,h*rows))
 for j,f in enumerate(frames):im.paste(f,(j%cols*w,j//cols*h))
 b=io.BytesIO();im.save(b,format='WEBP',lossless=True,method=5,exact=True);raw=b.getvalue();sha=hashlib.sha256(raw).hexdigest();fn=f'{key}-{sha[:8]}.webp'
 out=OUT/fn;out.write_bytes(raw);a=np.asarray(im)
 assert not np.any((a[:,:,3]>=128)&(np.min(a[:,:,:3],axis=2)>200))
 for j in range(len(frames)):
  f=a[j//cols*h:(j//cols+1)*h,j%cols*w:(j%cols+1)*w];assert np.max(f[[0,-1],:,3])==0 and np.max(f[:,[0,-1],3])==0
 return {'file':fn,'frames':len(frames),'cols':cols,'rows':rows,'cellW':w,'cellH':h,'atlasWidth':w*cols,'atlasHeight':h*rows,'frameMs':60,'blend':'source-over','pivot':w//2,'foot':h//2,'role':role,'generator':'scripts/hero/build-hoa-nghiet-nu-nightbloom.py (original fixed-seed art and derived owner VFX bloom)','keying':'true alpha; feathered cell edges; no opaque near-white','sha256':sha,'bytes':len(raw)}
def main():
 p=argparse.ArgumentParser();p.add_argument('--preview',type=Path);args=p.parse_args()
 groups=[('vfx-nb-grove',[grove(i) for i in range(4)],2,'dark thorn woodland arch with red pollen'),('vfx-nb-root',[rootstrip(i) for i in range(4)],2,'twisted thorn root braided strip, directional'),('vfx-nb-floor',[ground(i) for i in range(8)],4,'rootbed and dry crimson soil around foe feet'),('vfx-nb-bloom',[bloom(i) for i in range(10)],5,'derived owner carnivorous flower, staged opening and collapse'),('vfx-nb-heal',[heal(i) for i in range(6)],3,'green-gold sap/leaf spiral, true allied heal visual'),('vfx-nb-petal',[petal(i) for i in range(6)],6,'warm red petal / green leaf sprites')]
 pf=OUT/'provenance.json';prov=json.loads(pf.read_text())
 for k,frames,cols,role in groups:
  old=prov['clips'].get(k);r=sheet(k,frames,cols,role)
  if old and old['file']!=r['file']:(OUT/old['file']).unlink(missing_ok=True)
  prov['clips'][k]=r
  print(k,r['file'],r['atlasWidth'],r['atlasHeight'],r['bytes'])
  if args.preview:
   args.preview.mkdir(parents=True,exist_ok=True)
   for j in [0,len(frames)//2,len(frames)-1]:
    bg=Image.new('RGBA',frames[j].size,(25,21,25,255));bg.alpha_composite(frames[j]);bg.convert('RGB').save(args.preview/f'{k}-{j}.png')
 # Both original three native ultimate cues remain unchanged.
 for cue,file,heal0 in [('hoa-nghiet-nu-ultimate-thorn-snap','thorn-snap.wav',False),('hoa-nghiet-nu-ultimate-sap','sap.wav',True)]:
  sfx(file,heal0);b=(AUDIO/file).read_bytes();prov['sfx'][cue]={'file':'hoa-nghiet-nu/'+file,'source':'scripts/hero/build-hoa-nghiet-nu-nightbloom.py original non-musical woody/leaf Foley','sha256':hashlib.sha256(b).hexdigest(),'bytes':len(b)}
 pf.write_text(json.dumps(prov,ensure_ascii=False,indent=2)+'\n')
 print('Decoded MiB',sum(v['atlasWidth']*v['atlasHeight']*4 for k,v in prov['clips'].items() if k.startswith('vfx-nb-'))/2**20)
if __name__=='__main__':main()
