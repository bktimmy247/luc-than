#!/usr/bin/env python3
"""Standalone visual concept for An Bá Đạo, not native battle footage or simulated damage.
Run: python render-tho-a-demo.py --root /path/to/authorized/luc-than --out ./tho-a-review
Requires pre-existing Python Pillow/numpy and ffmpeg, no package installer.
"""
from pathlib import Path
import argparse, os, sys, importlib.util, json, math, random, subprocess, io, hashlib, zipfile
from PIL import Image, ImageDraw, ImageFont, ImageEnhance, ImageFilter
import numpy as np
P=argparse.ArgumentParser();P.add_argument('--root',required=True);P.add_argument('--out',required=True);P.add_argument('--frames-only',action='store_true');args=P.parse_args()
ROOT=Path(args.root).resolve();OUT=Path(args.out).resolve();OUT.mkdir(parents=True,exist_ok=True)
os.environ['THOA_REPO_ROOT']=str(ROOT)
spec=importlib.util.spec_from_file_location('thoa_material',Path(__file__).with_name('build-tho-a-material-review.py'));mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
art,_=mod.bake(); artdir=OUT/'assets';artdir.mkdir(exist_ok=True)
for meta,raw in art.values():(artdir/meta['file']).write_bytes(raw)
(artdir/'provenance-concept.json').write_text(json.dumps({k:m for k,(m,_) in art.items()},ensure_ascii=False,indent=2),encoding='utf-8')
HERO=ROOT/'assets/characters/tho-a'; hero=json.loads((HERO/'hero.json').read_text()); action=hero['battle']['actions']['ultimate']; V=action['volley']
assert action['release']==1300 and action['hits']==[1620,2120,2280,2780,3820]
W,H=540,960;FPS=30;DUR=5.7;N=round(FPS*DUR)
fontpath='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';boldpath='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def font(sz,b=False): return ImageFont.truetype(boldpath if b else fontpath,sz)
def smooth(x):x=max(0,min(1,x));return x*x*(3-2*x)
def env(d,on,off,end):return smooth(d/on)*(1-smooth((d-off)/(end-off)))
def lerp(a,b,t):return a+(b-a)*t
bg=Image.open(ROOT/'assets/battle/backgrounds-v1/18-co-thanh-da.png').convert('RGB')
scale=max(W/bg.width,H/bg.height);bg=bg.resize((round(bg.width*scale),round(bg.height*scale)),Image.Resampling.LANCZOS)
bg=bg.crop(((bg.width-W)//2,(bg.height-H)//2,(bg.width+W)//2,(bg.height+H)//2))
bg=bg.convert('RGBA')
def cell(sheet,c,i):
 w,h=c['cellW'],c['cellH'];cols=c['cols'];return sheet.crop((i%cols*w,i//cols*h,(i%cols+1)*w,(i//cols+1)*h))
cells={}
for k,(m,raw) in art.items():
 sheet=Image.open(io.BytesIO(raw)).convert('RGBA');cells[k]=[cell(sheet,m,i) for i in range(m['frames'])]
source=json.loads((ROOT/'assets/vfx/tho-a/provenance.json').read_text())
for k in ['vfx-ultimate','vfx-passive']:
 m=source['clips'][k];sheet=Image.open(ROOT/'assets/vfx/tho-a'/m['file']).convert('RGBA');cells[k]=[cell(sheet,m,i) for i in range(m['frames'])]
def actor_cells(slug,kind):
 folder=ROOT/'assets/characters'/slug;m=json.loads((folder/'runtime-meta.json').read_text())['clips'][kind]; frames=[]
 for p in m['pages']:
  sheet=Image.open(folder/p['file']).convert('RGBA');d={**m,**p}
  for i in range(p['frames']):frames.append(cell(sheet,d,i))
 return frames
body=actor_cells('tho-a','basic');idle=actor_cells('tho-a','idle')
enemy_slugs=['thiet-thi-ma-quan','khiet-dan','hoa-tinh-lan','tieu-linh','khaos','thiet-phien-ke-nu']
targets=[(328,390),(432,390),(328,575),(432,575),(328,758),(432,758)]
enemies={s:actor_cells(s,'idle')[0] for s in enemy_slugs}
allies={s:actor_cells(s,'idle')[0] for s in ['nguyet-diep','lang-nguyet']};ally_points=[(116,390),(116,758)]
center=(sum(x for x,y in targets)/6,sum(y for x,y in targets)/6);home=(132,590);bh=112
shots=[];hits=[];rng=random.Random(378)
for j,w in enumerate(V['waves']):
 if w['pattern'] in ('fan','twin'):
  for i,(x,y) in enumerate(targets):
   launch=w['throw']+i*w.get('stagger',0);land=launch+w['flight'];shots.append(('line',launch,land,x,y,w['hit'],0.0));hits.append((land,x,y,w['hit']))
   if 'ghost' in w:
    g=w['ghost'];gl=launch+g['delay'];gt=gl+g['flight'];shots.append(('arc',gl,gt,x,y,g['hit'],g['arc']));hits.append((gt,x,y,g['hit']))
 elif w['pattern']=='rain':
  for j2 in range(min(12,len(targets)+w['decoys'])):
   at=w['throw']+j2*22;shots.append(('rise',at,at+w['rise'],center[0],center[1],-1, (j2/(11)-.35)*.5))
  for i,(x,y) in enumerate(targets):
   land=w['land']+i*w['stagger'];shots.append(('fall',land-w['fall'],land,x,y,w['hit'],0));hits.append((land,x,y,w['hit']))
  for d in range(min(12-len(targets),w['decoys'])):
   land=w['land']-50+round((len(targets)*w['stagger']+120)*(d+.5)/min(12-len(targets),w['decoys']))
   x=rng.uniform(260,500);y=rng.uniform(365,770);shots.append(('fall',land-w['fall'],land,x,y,-1,0))
 else:
  land=w['throw']+w['flight'];shots.append(('giant',w['throw'],land,*center,4,w['arc']))
  dm=max(math.hypot(x-center[0],y-center[1]) for x,y in targets)
  for x,y in targets:hits.append((land+round(w['ripple']*math.hypot(x-center[0],y-center[1])/dm),x,y,4))
hits.sort()
def sprite(dst,im,x,y,ww,hh=None,angle=0,alpha=1):
 if alpha<=.003 or ww<2:return
 if hh is None:hh=ww*im.height/im.width
 im=im.resize((max(1,round(ww)),max(1,round(hh))),Image.Resampling.BICUBIC)
 if angle:im=im.rotate(-angle*180/math.pi,Image.Resampling.BICUBIC,expand=True)
 if alpha<.999:
  a=im.getchannel('A').point(lambda p:int(p*max(0,min(1,alpha))));im.putalpha(a)
 dst.alpha_composite(im,(round(x-im.width/2),round(y-im.height/2)))
def asset(dst,key,i,x,y,w,h=None,ang=0,a=1):sprite(dst,cells[key][i%len(cells[key])],x,y,w,h,ang,a)
def person(dst,im,x,y,height,mirror=False):
 a=im.getbbox()
 if not a:return
 im=im.crop(a)
 if mirror:im=im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
 s=height/im.height;ww=round(im.width*s);im=im.resize((ww,round(height)),Image.Resampling.LANCZOS)
 dst.alpha_composite(im,(round(x-ww/2),round(y-height)))
def shadow(dst,x,y,r,alpha=160):
 sh=Image.new('RGBA',(round(r*2.4),round(r*.7)));d=ImageDraw.Draw(sh);d.ellipse((0,0,sh.width-1,sh.height-1),fill=(14,10,4,alpha));sh=sh.filter(ImageFilter.GaussianBlur(4));dst.alpha_composite(sh,(round(x-sh.width/2),round(y-sh.height/2)))
def blade(dst,x,y,dx,dy,size,age,alpha=1):
 ang=math.atan2(dy,dx);L=math.hypot(dx,dy) or 1
 asset(dst,'vfx-thoa-wind',int(age/72),x-dx/L*size*.46,y-dy/L*size*.46,size*1.34,size*.23,ang,alpha*.88)
 asset(dst,'vfx-thoa-javelin',0,x,y,size,size/2.71,ang,alpha)
def frame(t):
 img=bg.copy();dim=smooth((t-150)/520)*(1-smooth((t-4400)/600))
 img.alpha_composite(Image.new('RGBA',(W,H),(23,15,6,round(dim*154))))
 hy=105*smooth((t-450)/650)*(1-smooth((t-4320)/550))
 ax,ay=home[0],home[1]-hy; hand=(ax+36,ay-85)
 charge=env(t-100,630,1280,1740)
 if charge>0:
  asset(img,'vfx-thoa-terrain',int(t/140),home[0],home[1]+10,225,95,0,charge*.72)
  asset(img,'vfx-thoa-dust',int(t/100),home[0],home[1]-52,260,180,-.1,charge*.85)
 # Rear native-wave material; source contact times only.
 for at,x,y,h in hits:
  z=t-at
  if h<4 and 0<=z<680:
   a=env(z,75,280,680);sz=90+45*smooth(z/400)
   asset(img,'vfx-thoa-terrain',min(5,int(z/90)),x,y+4,sz,sz*.42,0,a*.74)
   if h in (2,3):asset(img,'vfx-thoa-dust',int(z/100),x,y-23,sz*1.2,sz*.77,0,a*.67)
 rain=env(t-2180,310,780,1250)
 if rain>.005:
  for i,(sx,sy) in enumerate([(295,255),(398,390),(260,545)]):asset(img,'vfx-thoa-dust',int(t/76+i*2),sx,sy,330,220,i*.24-.24,rain*.54)
 final=t-3820;g=env(t-2870,360,860,1050)
 if g>0:
  asset(img,'vfx-thoa-dust',int(t/95),center[0]-22,center[1]-100,470,245,.14,g*.93)
  asset(img,'vfx-thoa-dust',int(t/95+2),center[0]-92,center[1]-190,370,245,-.24,g*.75)
  asset(img,'vfx-thoa-wind',int(t/80),center[0]-40,center[1]-170,360,65,-.34,g*.60)
 if 0<=final<1150:
  p=smooth(final/440);a=env(final,35,700,1150);cx=center[0]-36;cy=center[1]+15;sz=320+186*p
  asset(img,'vfx-thoa-terrain',min(5,int(final/115)),cx,cy,sz,sz*.42,0,a)
  for s in [-1,1]:
   asset(img,'vfx-thoa-dust',int((final+s*45)/100),cx+s*90*p,cy-60-125*p,sz*.89,sz*.70,s*.18,a*.99)
   asset(img,'vfx-thoa-dust',int((final+s*95)/100),cx+s*(82+70*p),cy-45-75*p,sz*.70,sz*.60,-s*.23,a*.70)
 # Native source art, not UI combat or HP. Characters only used to give visual scale.
 for (x,y),(s,im) in zip(ally_points,allies.items()):
  shadow(img,x,y,30,120)
  if t>=1620:asset(img,'vfx-passive',int((t-1620)/95),x,y-44,104,114,0,.64*smooth((t-1620)/170))
  person(img,im,x,y,82)
 for (x,y),s in zip(targets,enemy_slugs):
  shadow(img,x,y,30);person(img,enemies[s],x,y,85,True)
 shadow(img,home[0],home[1],38,max(55,int(150-hy*.65)))
 if t>=1620:asset(img,'vfx-passive',int((t-1620)/95),ax,ay-52,136,144,0,.62*smooth((t-1620)/170))
 idx=0
 for at,i in V['frames']:
  if t>=at:idx=i
  else:break
 person(img,body[min(idx,len(body)-1)] if t>0 else idle[0],ax,ay,116)
 # Four native shot waves as visual demo.
 for kind,launch,land,ex,ey,h,arc in shots:
  if kind in ('line','arc'):
   if launch<=t<land:
    p=(t-launch)/(land-launch);e=.32*p+.68*p*p
    tx=lerp(hand[0],ex,e);ty=lerp(hand[1],ey-43,e)-(105*arc*4*e*(1-e) if kind=='arc' else 0)
    dx=ex-hand[0];dy=ey-43-hand[1]-(105*arc*4*(1-2*e) if kind=='arc' else 0)
    for j in [2,1,0]:
     z=max(0,e-j*.075);xx=lerp(hand[0],ex,z);yy=lerp(hand[1],ey-43,z)-(105*arc*4*z*(1-z) if kind=='arc' else 0);blade(img,xx,yy,dx,dy,126 if j==0 else 118,t,(.73 if kind=='arc' else 1) if j==0 else .19)
  elif kind=='rise' and launch<=t<land:
   p=(t-launch)/(land-launch);e=p*p;ang=-math.pi/2+arc;y=hand[1]-(hand[1]+140)*e;x=hand[0]+math.tan(arc)*(hand[1]-y);blade(img,x,y,math.cos(ang),math.sin(ang),125,t,.85)
  elif kind=='fall' and launch<=t<land:
   p=(t-launch)/(land-launch);e=.26*p+.74*p*p;d=max(300,ey+40);dx=.54;dy=.842
   # Head-first diagonal or near-vertical descent, tip reaches the actual contact plane.
   tx=ex-dx*d*(1-e);ty=ey-dy*d*(1-e);size=135 if h>=0 else 96
   for j in [2,1,0]:blade(img,tx-dx*(size*.45+j*35),ty-dy*(size*.45+j*35),dx,dy,size,t,1 if j==0 else .20)
  elif kind=='giant':
   if launch-440<=t<launch:
    p=smooth((t-(launch-440))/440);blade(img,hand[0]-17,hand[1]-60,1,-.42,145+220*p,t,p*.98)
   if launch<=t<land:
    p=(t-launch)/(land-launch);e=.20*p+.80*p*p;sx=hand[0]-17;sy=hand[1]-60;tx=lerp(sx,ex,e);ty=lerp(sy,ey,e)-130*4*e*(1-e);dx=ex-sx;dy=ey-sy-130*4*(1-2*e);L=math.hypot(dx,dy) or 1
    for j in [3,2,1,0]:
     size=355;blade(img,tx-dx/L*(size*.45+j*45),ty-dy/L*(size*.45+j*45),dx,dy,size,t,1 if j==0 else .18)
 # True contact art, not damage simulation. Linear/twin burst and planted rain use original source clip.
 for at,x,y,h in hits:
  z=t-at
  if z<0 or z>=720:continue
  start=15 if h<3 else 8 if h==3 else 9
  i=start+int(z/90)
  if i<24:asset(img,'vfx-ultimate',i,x,y-27,120 if h<3 else 148,74 if h<3 else 86,0,env(z,45,320,720)*.90)
 if 0<=final<950:
  i=min(23,7+int(final/90));asset(img,'vfx-ultimate',i,center[0]-20,center[1]-58,390,201,0,env(final,35,450,950))
  a=env(final,45,380,1030)
  for j in range(34):
   r=random.Random(900+j);lag=r.random()*110;p=max(0,min(1,(final-lag)/(550+r.random()*380)))
   if final<lag or p>=1:continue
   s=(-1 if j%2 else 1);x=center[0]-30+s*(35+r.random()*215)*smooth(p);y=center[1]+(r.random()-.4)*120*p-(35+r.random()*150)*math.sin(p*math.pi);sz=12+r.random()*22
   asset(img,'vfx-thoa-shard',j%6,x,y,sz,sz,p*5*s,a*(1-p*.4))
  asset(img,'vfx-thoa-dust',int(final/90),center[0]-25,center[1]+35,min(W*.96,260+255*smooth(final/520)),118,0,env(final,45,440,850)*.70)
 # This is explicitly a standalone concept, not a fake native battle screenshot.
 header=Image.new('RGBA',(W,110),(18,12,9,225));img.alpha_composite(header,(0,0));d=ImageDraw.Draw(img)
 d.text((W/2,26),'THỔ A',font=font(28,True),anchor='mm',fill=(237,213,166,255))
 d.text((W/2,62),'SA TRƯỜNG THIẾT BÍCH',font=font(18,True),anchor='mm',fill=(228,185,112,255))
 d.text((W/2,91),'DEMO VFX • CHƯA TÍCH HỢP VÀO GAME',font=font(12,True),anchor='mm',fill=(220,208,180,255))
 footer=Image.new('RGBA',(W,61),(18,12,9,225));img.alpha_composite(footer,(0,H-61));d=ImageDraw.Draw(img)
 phase='Gom gió' if t<1300 else 'Loạt 1 · Lao thẳng' if t<1780 else 'Loạt 2 · Lao đôi' if t<2360 else 'Loạt 3 · Mưa lao' if t<3340 else 'Loạt 4 · Trường thương' if t<4250 else 'Dư chấn'
 d.text((W/2,H-31),phase,font=font(19,True),anchor='mm',fill=(237,213,166,255))
 return img.convert('RGB')
for t in [0,1550,2270,2830,3660,3980,4330]:
 frame(t).save(OUT/('concept-%04d.jpg'%t),'JPEG',quality=93)
if not args.frames_only:
 tmp=OUT/'concept-silent.mp4';out=OUT/'Tho-A-DEMO-VFX.mp4'
 proc=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-an','-c:v','libx264','-preset','medium','-crf','21','-pix_fmt','yuv420p','-movflags','+faststart',str(tmp)],stdin=subprocess.PIPE)
 for i in range(N):proc.stdin.write(frame(i*1000/FPS).tobytes())
 proc.stdin.close();assert proc.wait()==0
 cues=[(action['release'],'tho-a-basic')]
 for wi,w in enumerate(V['waves']):
  if w.get('cue') and w['throw']>action['release']:cues.extend((w['throw'],c) for c in ([w['cue']] if isinstance(w['cue'],str) else w['cue']))
  at=min(a for a,x,y,h in hits if h==w['hit'])
  if w.get('landCue'):cues.extend((at,c) for c in ([w['landCue']] if isinstance(w['landCue'],str) else w['landCue']))
 command=['ffmpeg','-v','error','-y','-i',str(tmp)];fil=[];maps=[]
 for j,(ms,cue) in enumerate(cues):
  path=ROOT/'assets/audio/sfx/tho-a'/(cue.removeprefix('tho-a-')+'.wav');assert path.exists()
  command+=['-i',str(path)];fil.append(f'[{j+1}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,adelay={ms}|{ms}[a{j}]');maps.append(f'[a{j}]')
 fil.append(''.join(maps)+f'amix=inputs={len(maps)}:normalize=0,volume=-3dB,alimiter=limit=0.79,apad[a]')
 subprocess.run(command+['-filter_complex',';'.join(fil),'-map','0:v','-map','[a]','-c:v','copy','-c:a','aac','-b:a','128k','-t',str(DUR),'-movflags','+faststart',str(out)],check=True);tmp.unlink()
 if out.stat().st_size>4_700_000:
  p=OUT/'bounded.mp4';subprocess.run(['ffmpeg','-v','error','-y','-i',str(out),'-c:v','libx264','-b:v','3000k','-maxrate','3100k','-bufsize','6200k','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-movflags','+faststart',str(p)],check=True);p.replace(out)
 subprocess.run(['ffmpeg','-v','error','-i',str(out),'-f','null','-'],check=True)
 print('VIDEO',out,out.stat().st_size,hashlib.sha256(out.read_bytes()).hexdigest())
print('CONCEPT COMPLETE',OUT)
