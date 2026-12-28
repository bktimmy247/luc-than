#!/usr/bin/env python3
"""Toán Bàn: antique abacus + solid ancient bronze coin volleys.
Original deterministic procedural textures and coin Foley, no gameplay/body/old music edits."""
from pathlib import Path
import argparse,hashlib,io,json,math,wave,numpy as np
from PIL import Image,ImageDraw,ImageFilter
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'assets/vfx/toan-ban-thuong-nhan';AUDIO=ROOT/'assets/audio/sfx/toan-ban-thuong-nhan'
sat=lambda x:np.clip(x,0.,1.);TAU=math.pi*2
def smooth(x):
 x=sat(x);return x*x*(3-2*x)
def xy(w,h):
 yy,xx=np.mgrid[0:h,0:w].astype(np.float32);return xx/(w-1),yy/(h-1)
def noise(w,h,seed,layers=((5,.35),(13,.26),(31,.18),(67,.13),(137,.08))):
 a=np.zeros((h,w),np.float32);r=np.random.default_rng(seed)
 for n,b in layers:
  m=max(3,round(n*h/w));q=Image.fromarray(np.uint8(r.random((m,n))*255));a+=np.asarray(q.resize((w,h),Image.Resampling.BICUBIC),np.float32)*b/255
 return sat(a)
def paint(rgb,a):
 a=np.uint8(sat(a)*255);rgb=np.uint8(np.clip(rgb,0,255));rgb[a==0]=0
 return Image.fromarray(np.dstack((rgb,a)),'RGBA')
def matte(im,pad=8):
 a=np.asarray(im.convert('RGBA')).copy();h,w=a.shape[:2];Y,X=np.mgrid[0:h,0:w];d=np.minimum.reduce([X,w-1-X,Y,h-1-Y]);a[:,:,3]=np.uint8(a[:,:,3]*smooth(d/pad))
 m=(a[:,:,3]>=128)&(a[:,:,:3].min(axis=2)>200);a[m,2]=np.minimum(a[m,2],170);a[a[:,:,3]==0,:3]=0;return Image.fromarray(a)
def metallic(w,h,n,shape,light,bronze=False):
 # physically-inspired rough brass: bright warm shoulder, darker lower core.
 u,v=xy(w,h);l=sat(light*.94+.06*n)
 if bronze:rgb=np.stack((34+211*l,18+174*l,7+92*l),-1)
 else:rgb=np.stack((48+202*l,20+189*l,6+121*l),-1)
 return paint(rgb,shape)
def rounded_mask(w,h,box,r):
 a=Image.new('L',(w,h));ImageDraw.Draw(a).rounded_rectangle(box,radius=r,fill=255);return np.asarray(a,dtype=float)/255.
def abacus(i):
 w,h=520,270;u,v=xy(w,h);n=noise(w,h,1206);f=noise(w,h,78,((31,.47),(73,.32),(153,.21)))
 # Antique red lacquer, gilt beveled frame and woodgrain behind raised rods.
 box=(20,18,w-21,h-20);outer=rounded_mask(w,h,box,28);inner=rounded_mask(w,h,(43,39,w-44,h-42),12)
 # Hammered antique gilded band with a thick carved relief, not an outline.
 frame=np.maximum(0,outer-inner)
 ed=np.minimum.reduce([u*w-20,(1-u)*w-20,v*h-18,(1-v)*h-20])
 bevel=sat(.17+.48*np.exp(-((ed-7)/4.8)**2)+.19*np.exp(-((ed-20)/4.2)**2)+.27*n+.14*f)
 im=paint(np.stack((49+173*bevel,24+142*bevel,13+84*bevel),-1),frame)
 lacquer=rounded_mask(w,h,(31,27,w-32,h-36),17)*(1-rounded_mask(w,h,(40,37,w-41,h-43),11))
 im.alpha_composite(paint(np.stack((58+60*n,19+27*n,12+23*n),-1),lacquer*.94))
 d=ImageDraw.Draw(im);d.rounded_rectangle(box,28,outline=(80,40,13,255),width=5)
 d.rounded_rectangle((26,24,w-27,h-26),24,outline=(241,169,55,255),width=3)
 d.rounded_rectangle((35,32,w-36,h-33),17,outline=(109,56,17,255),width=4)
 d.rounded_rectangle((38,35,w-39,h-36),15,outline=(238,178,67,245),width=2)
 A=rounded_mask(w,h,(46,42,w-47,h-43),10)
 grain=.52+.48*np.sin(u*43+v*1.5+n*4.3)
 wood=paint(np.stack((20+40*n+18*grain,7+16*n+4*grain,7+13*n),-1),A)
 im.alpha_composite(wood)
 # Cylindrical antique brass rods in depth.
 d=ImageDraw.Draw(im)
 for j in range(8):
  x=75+j*53
  d.line([(x+2,49),(x+2,h-48)],fill=(25,18,8,240),width=7)
  d.line([(x,47),(x,h-48)],fill=(130,83,25,249),width=5)
  d.line([(x-1,49),(x-1,h-49)],fill=(232,177,76,241),width=2)
 d.rounded_rectangle((46,103,w-47,117),radius=4,fill=(67,34,13,255),outline=(183,128,47,255),width=2)
 d.line((50,105,w-51,105),fill=(237,177,72,245),width=2)
 # 3-D shaded bead texture, each row slides with time for a visible count.
 bw,bh=39,25;xx,yy=xy(bw,bh);X=(xx-.5)/.5;Y=(yy-.5)/.5;r=(X/.97)**2+(Y/.83)**2
 mask=smooth((1-r)/.10);z=np.sqrt(sat(1-r));bn=noise(bw,bh,82)
 L=sat(.14+.48*z-.26*X-.30*Y+.10*bn+.61*np.exp(-((X+.28)**2+(Y+.40)**2)/.065))
 bead=metallic(bw,bh,bn,mask,L)
 for j in range(8):
  x=75+j*53;phase=(j+i)%4;upper=[58,79] if phase<2 else [73,91]
  # count pulses shift rows toward the middle beam individually.
  low=[129,153,177,201,225] if phase<2 else [136,159,182,205,227]
  for k,y in enumerate(upper+low):
   im.alpha_composite(bead,(int(x-bw/2),int(y-bh/2)))
 # Sculpted thick corner ornaments: asymmetrical cloud-scroll gold relief
 # resembling the actual hero's carved gold abacus, with carved ridges.
 d=ImageDraw.Draw(im)
 for sx in [-1,1]:
  for sy in [-1,1]:
   cx=42 if sx>0 else w-43;cy=40 if sy>0 else h-43
   pts=[]
   for j in range(65):
    t=j/64;A=(.22+1.57*t)*TAU;rad=25*(1-.81*t)
    pts.append((cx+sx*rad*math.cos(A),cy+sy*rad*math.sin(A)))
   d.line(pts,fill=(77,37,12,255),width=18,joint='curve')
   d.line(pts,fill=(188,117,33,255),width=13,joint='curve')
   d.line([(x-1,y-2) for x,y in pts],fill=(238,175,67,255),width=5,joint='curve')
   d.line([(x+1,y+2) for x,y in pts],fill=(120,67,20,255),width=3,joint='curve')
   d.ellipse((cx-6,cy-6,cx+6,cy+6),fill=(132,37,23,255),outline=(250,191,76,255),width=3)
 # Top medallion with a square-holed bronze coin, lateral cast scrolls.
 for sx in [-1,1]:
  cx=w*.5+sx*35;cy=24
  pts=[]
  for j in range(36):
   t=j/35;A=(.4+1.4*t)*TAU;rr=20*(1-.78*t);pts.append((cx+sx*rr*math.cos(A),cy+rr*math.sin(A)))
  d.line(pts,fill=(91,45,13,255),width=13,joint='curve');d.line(pts,fill=(194,128,34,255),width=9,joint='curve');d.line([(x-1,y-1) for x,y in pts],fill=(238,175,70,245),width=3,joint='curve')
 d.ellipse((w*.5-28,0,w*.5+28,54),fill=(90,50,12,255),outline=(235,177,68,255),width=5)
 d.ellipse((w*.5-20,7,w*.5+20,48),fill=(155,89,21,255),outline=(222,153,49,250),width=2)
 d.ellipse((w*.5-15,12,w*.5+15,41),outline=(243,170,63,225),width=2)
 d.rectangle((w*.5-7,20,w*.5+7,34),fill=(39,15,10,255),outline=(236,177,71,255),width=3)
 arr=np.asarray(im).copy();rough=.78+.38*f;arr[:,:,:3]=np.uint8(np.clip(arr[:,:,:3]*rough[...,None],0,255))
 return matte(Image.fromarray(arr),8)
def coin(i):
 w=h=106;u,v=xy(w,h);x=(u-.5)/.5;y=(v-.5)/.5;n=noise(w,h,334,((7,.32),(19,.22),(47,.22),(101,.24)))
 sx=[.91,.72,.39,.16,.38,.71,.90,.72][i];sy=.90;thickness=.105+(.90-sx)*.045
 # antique square-hole empire coin; true holes cut through both thickness and face.
 xs=(x+.035)/sx;ys=(y-.052)/sy;R=np.sqrt(xs*xs+ys*ys);hole=np.maximum(np.abs(xs-.03),np.abs(ys+.03))
 al=smooth((1-R)/.04)*smooth((hole-.205)/.045)
 side=metallic(w,h,n,al,sat(.17+.28*n+.19*np.exp(-((xs+.55)/.27)**2)),True)
 xs=(x+.035)/sx;ys=(y+.015)/sy;R=np.sqrt(xs*xs+ys*ys);hole=np.maximum(np.abs(xs),np.abs(ys))
 face=smooth((1-R)/.045)*smooth((hole-.21)/.045)
 rim=np.exp(-((R-.88)/.055)**2);rim2=np.exp(-((R-.72)/.035)**2);inner=np.exp(-((hole-.24)/.045)**2)
 q=sat(.16+.22*n-.10*ys+.12*np.exp(-((xs+.34)**2+(ys+.31)**2)/.26)+(.43+.35*np.maximum(0,-xs-ys))*rim+.12*rim2+.53*inner+.42*np.exp(-((xs+.40)**2+(ys+.57)**2)/.09))
 side.alpha_composite(metallic(w,h,n,face,q))
 # Old carved decoration, no pseudo-language. Four cloud-stamp flourishes.
 d=ImageDraw.Draw(side);cx=w*.482;cy=h*.49
 for a in [0,math.pi/2,math.pi,1.5*math.pi]:
  X=cx+math.cos(a)*w*sx*.26;Y=cy+math.sin(a)*h*sy*.26
  qx=max(1,4*sx);qy=5
  d.arc((X-qx,Y-qy,X+qx,Y+qy),20,330,fill=(43,25,9,255),width=2)
  d.line((X-qx*.7,Y+qy*.6,X+qx*.6,Y+qy*.6),fill=(247,187,70,248),width=1)
 return matte(side,7)
def trail(i):
 w,h=340,124;u,v=xy(w,h);x=u;y=(v-.5)/.5;n=noise(w,h,88+i);f=noise(w,h,910+i,((23,.5),(61,.3),(121,.2)))
 wid=.035+.67*x**1.53;bend=.10*np.sin(x*9+i*.8)*(1-x)
 r=np.abs(y-bend)/wid;den=np.exp(-(r**2))*smooth(x/.18)*smooth((.98-x)/.13)*sat((n-.19)*2.1)
 # narrow and jagged golden wake, dense particles in the center and split
 # pressure ribbons. Passed coins are solid objects, not the light streak.
 core=np.exp(-((y-bend)/(.025+.10*x))**2)*smooth(x/.28)*smooth((.97-x)/.12)
 vein=np.exp(-((np.abs(y-bend)-wid*.66)/(.045+.04*x))**2)*den*sat((f-.20)*2.5)
 L=sat(.16+.57*n+.47*core+.39*vein)
 im=paint(np.stack((66+180*L,34+151*L,7+82*L),-1),sat(den*.84+core*.49+vein*.58))
 d=ImageDraw.Draw(im);rng=np.random.default_rng(134+i)
 for j in range(83):
  x0=rng.uniform(18,w-9);yy=h*.5+rng.normal(0,5+14*x0/w);ss=rng.uniform(.6,2.5)
  d.line((x0-ss*5,yy,x0,yy+ss*.15),fill=(236,165,54,int(rng.uniform(42,194))),width=max(1,round(ss*.54)))
 return matte(im,8)
def blast(i):
 w,h=242,184;u,v=xy(w,h);x=(u-.5)/.5;y=(v-.72)/.72;q=i/5;n=noise(w,h,998);f=noise(w,h,854,((15,.45),(39,.3),(87,.25)))
 rr=np.sqrt(x*x+(y*.90)**2);ang=np.arctan2(y,x);reach=.18+.7*(1-(1-q)**2)
 rim=np.exp(-((rr-reach*(1+.08*np.sin(ang*9)))/(.10+.06*q))**2)
 dust=np.exp(-((x/(.24+.48*q))**2+(y/(.21+.38*q))**2))*sat((n-.17)*2.1)
 needles=(.5+.5*np.sin(ang*17+f*4))**8*np.exp(-((rr-.25-.51*q)/.23)**2)*smooth((-y+.1)/.31)
 glow=sat(.08+.55*dust+.87*rim+.94*needles)
 A=sat(dust*.72+rim*.99+needles*.99)*(1-q*.84)**1.15*smooth((.98-rr)/.17)
 return matte(paint(np.stack((30+220*glow,13+186*glow,6+103*glow),-1),A),10)
def floor(i):
 w,h=274,146;u,v=xy(w,h);x=(u-.5)/.5;y=(v-.5)/.5;n=noise(w,h,586);f=noise(w,h,73);q=TAU*i/6
 r=np.sqrt(x*x+y*y);r0=r+.03*np.sin(np.arctan2(y,x)*15+q)+.03*(n-.5)
 rim=np.exp(-((r0-.77)/.054)**2);outer=np.exp(-((r0-.87)/.028)**2);inner=np.exp(-((r0-.55)/.033)**2)
 square=np.exp(-((np.maximum(np.abs(x),np.abs(y))-.28)/.036)**2)
 bed=np.exp(-(r/.73)**2)*sat((n-.11)*1.6);cau=(.5+.5*np.sin(x*16+y*13+n*10+q))**9*smooth((.83-r)/.17)
 A=sat(rim*.84+outer*.53+inner*.58+square*.80+bed*.37+cau*.21)*smooth((.98-r)/.13)
 L=sat(.13+.6*rim+.52*square+.38*inner+.33*n+.41*cau)
 im=paint(np.stack((70+175*L,34+153*L,10+96*L),-1),A);d=ImageDraw.Draw(im)
 # Actual ancient coin-like square hole and small engraved ornaments; no fake stat icons.
 for j in range(4):
  a=j*TAU/4+.26;xx=w*.5+math.cos(a)*w*.30;yy=h*.5+math.sin(a)*h*.30
  d.arc((xx-8,yy-5,xx+8,yy+5),20,340,fill=(225,152,49,178),width=1)
 return matte(im,7)
def haze(i):
 w,h=440,168;u,v=xy(w,h);x=(u-.5)/.5;y=(v-.5)/.5;n=noise(w,h,342+i);f=noise(w,h,98+i)
 r=np.sqrt((x*.92)**2+(y*1.08)**2);rays=(.5+.5*np.sin(x*31+f*3+i*.72))**6*np.exp(-((y+.17)/.72)**2)
 mist=np.exp(-((y+.07+.18*x*x)/.62)**2)*sat((n-.15)*2.3);A=sat(.68*mist+.42*rays)*smooth((1-r)/.31)
 L=sat(.13+n*.63+.37*rays)
 im=paint(np.stack((54+140*L,27+119*L,9+68*L),-1),A);d=ImageDraw.Draw(im);rng=np.random.default_rng(492+i)
 for j in range(74):
  xx=rng.uniform(18,w-18);yy=rng.uniform(12,h-12);z=rng.uniform(.5,2.3)
  d.ellipse((xx-z,yy-z,xx+z,yy+z),fill=(230,166,64,int(rng.uniform(38,145))))
 return matte(im,14)
def foley(file,land=False):
 fs=44100;t=np.arange(int(fs*(.43 if land else .28)))/fs;rng=np.random.default_rng(681 if land else 214)
 out=np.zeros_like(t);n=rng.normal(size=len(t));f=np.fft.rfftfreq(len(t),1/fs)
 # Inharmonic metallic contact, not music. Multiple coin-sized clicks
 # with different resonances and decay, warm low thump on actual impact.
 for i in range(7 if land else 5):
  off=int(fs*(.008+i*(.034 if land else .022)+rng.uniform(0,.008)));N=len(t)-off;tt=t[:N];p=np.zeros(N)
  base=rng.uniform(720,2130)
  for mult,amp in [(1,.4),(1.47,.23),(2.22,.22),(3.63,.12),(4.31,.07)]:
   p+=amp*np.sin(TAU*base*mult*tt+rng.uniform(0,TAU))*np.exp(-tt/(.015+rng.uniform(.007,.047)))
  n0=n[:N]*np.exp(-tt/.008);out[off:]+=.18*p+.055*n0
 if land:out+=.18*np.sin(TAU*(108*t-69*t*t))*np.exp(-t/.059)
 out*=smooth(t/.002)*smooth((t[-1]-t)/.028);out*=.22/max(np.max(np.abs(out)),1e-8)
 with wave.open(str(AUDIO/file),'wb') as f:f.setparams((1,2,fs,len(t),'NONE','not compressed'));f.writeframes(np.int16(np.clip(out,-1,1)*32767).tobytes())
def sheet(k,frames,cols,role):
 w,h=frames[0].size;rows=math.ceil(len(frames)/cols);im=Image.new('RGBA',(w*cols,h*rows))
 for i,f in enumerate(frames):im.paste(f,(i%cols*w,i//cols*h))
 b=io.BytesIO();im.save(b,format='WEBP',lossless=True,method=5,exact=True);raw=b.getvalue();sha=hashlib.sha256(raw).hexdigest();fn=f'{k}-{sha[:8]}.webp';(OUT/fn).write_bytes(raw)
 a=np.asarray(im);assert not np.any((a[:,:,3]>=128)&(a[:,:,:3].min(axis=2)>200))
 for i in range(len(frames)):
  f=a[i//cols*h:(i//cols+1)*h,i%cols*w:(i%cols+1)*w];assert np.max(f[[0,-1],:,3])==0 and np.max(f[:,[0,-1],3])==0
 return {'file':fn,'frames':len(frames),'cols':cols,'rows':rows,'cellW':w,'cellH':h,'atlasWidth':w*cols,'atlasHeight':h*rows,'frameMs':55,'blend':'source-over','pivot':w//2,'foot':h//2,'role':role,'generator':'scripts/hero/build-toan-ban-gold-abacus.py (original fixed-seed painted metal/wood art)','keying':'true alpha, edge feather, no opaque near-white, square coin cutouts','sha256':sha,'bytes':len(raw)}
def main():
 p=argparse.ArgumentParser();p.add_argument('--preview',type=Path);args=p.parse_args()
 groups=[('vfx-ga-abacus',[abacus(i) for i in range(4)],2,'antique red lacquer gilded abacus, moving 3D beads'),('vfx-ga-coin',[coin(i) for i in range(8)],4,'solid minted square-hole bronze/gold coin, edge-on spin'),('vfx-ga-trail',[trail(i) for i in range(4)],2,'tapered gold dust pressure wake'),('vfx-ga-blast',[blast(i) for i in range(6)],3,'heavy golden dust pressure impact'),('vfx-ga-floor',[floor(i) for i in range(6)],3,'engraved ancient coin seal and ground ripple'),('vfx-ga-haze',[haze(i) for i in range(3)],3,'deep amber atmospheric light dust')]
 pf=OUT/'provenance.json';prov=json.loads(pf.read_text())
 for k,frames,cols,role in groups:
  frames=[matte(f.resize((round(f.width*.75),round(f.height*.75)),Image.Resampling.LANCZOS),4) for f in frames]
  old=prov['clips'].get(k);v=sheet(k,frames,cols,role)
  if old and old['file']!=v['file']:(OUT/old['file']).unlink(missing_ok=True)
  prov['clips'][k]=v;print(k,v['file'],v['atlasWidth'],v['atlasHeight'],v['bytes'])
  if args.preview:
   args.preview.mkdir(parents=True,exist_ok=True)
   for i in [0,len(frames)//2,len(frames)-1]:
    bg=Image.new('RGBA',frames[i].size,(20,16,12,255));bg.alpha_composite(frames[i]);bg.convert('RGB').save(args.preview/f'{k}-{i}.png')
 for cue,file,land in [('toan-ban-thuong-nhan-ultimate-count','count.wav',False),('toan-ban-thuong-nhan-ultimate-coinfall','coinfall.wav',True)]:
  foley(file,land);b=(AUDIO/file).read_bytes();prov['sfx'][cue]={'file':'toan-ban-thuong-nhan/'+file,'source':'scripts/hero/build-toan-ban-gold-abacus.py original non-musical inharmonic coin/abacus Foley','sha256':hashlib.sha256(b).hexdigest(),'bytes':len(b)}
 pf.write_text(json.dumps(prov,indent=2,ensure_ascii=False)+'\n')
 print('Decoded MiB',sum(v['atlasWidth']*v['atlasHeight']*4 for k,v in prov['clips'].items() if k.startswith('vfx-ga-'))/2**20)
if __name__=='__main__':main()
