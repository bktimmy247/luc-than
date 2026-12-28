#!/usr/bin/env python3
"""Standalone Triều Cốt Bà Bóng haunted tide visual study. No fake HP/status/damage.
Original ring five converging decorative waves, preserving native pull hit indices.
"""
from pathlib import Path
import argparse,os,importlib.util,json,math,random,subprocess,io,hashlib
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import numpy as np
P=argparse.ArgumentParser();P.add_argument('--root',required=True);P.add_argument('--out',required=True);P.add_argument('--frames-only',action='store_true');args=P.parse_args()
ROOT=Path(args.root).resolve();OUT=Path(args.out).resolve();OUT.mkdir(parents=True,exist_ok=True)
os.environ['TRIEUCOT_REPO_ROOT']=str(ROOT)
spec=importlib.util.spec_from_file_location('tide_art',Path(__file__).with_name('build-trieu-cot-tide-review.py'));mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
art,_=mod.bake();artdir=OUT/'assets';artdir.mkdir(exist_ok=True)
for meta,raw in art.values():(artdir/meta['file']).write_bytes(raw)
(artdir/'provenance-concept.json').write_text(json.dumps({k:m for k,(m,_) in art.items()},ensure_ascii=False,indent=2),encoding='utf-8')
HERO=ROOT/'assets/characters/trieu-cot-ba-bong';hero=json.loads((HERO/'hero.json').read_text());act=hero['battle']['actions']['ultimate'];stage=act['area']['stageVariant']
assert act['release']==2010 and act['hits']==[2410] and act['vfxEnd']==4032 and act['recovery']==4032
assert act['area']['stage']['impactFrame']==14 and stage['kind']=='ring'
W,H=540,960;FPS=45;DUR=5.1;N=round(DUR*FPS);HIT=2410;REL=2010
fontpath='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';boldpath='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def font(sz,b=False):return ImageFont.truetype(boldpath if b else fontpath,sz)
def sm(x):x=max(0,min(1,x));return x*x*(3-2*x)
def env(d,on,off,end):return sm(d/on)*(1-sm((d-off)/(end-off)))
def clamp(x,a,b):return max(a,min(b,x))
def lerp(a,b,t):return a+(b-a)*t
bg=Image.open(ROOT/'assets/battle/backgrounds-v1/13-lang-hai-nhai.png').convert('RGB')
scale=max(W/bg.width,H/bg.height);bg=bg.resize((round(bg.width*scale),round(bg.height*scale)),Image.Resampling.LANCZOS)
bg=bg.crop(((bg.width-W)//2,(bg.height-H)//2,(bg.width+W)//2,(bg.height+H)//2)).convert('RGBA')
def cell(sheet,c,i):
 w,h=c['cellW'],c['cellH'];cols=c['cols'];return sheet.crop((i%cols*w,i//cols*h,(i%cols+1)*w,(i//cols+1)*h))
cells={}
for k,(m,raw) in art.items():
 sheet=Image.open(io.BytesIO(raw)).convert('RGBA');cells[k]=[cell(sheet,m,i) for i in range(m['frames'])]
def actor_cells(slug,kind):
 folder=ROOT/'assets/characters'/slug;m=json.loads((folder/'runtime-meta.json').read_text())['clips'][kind];frames=[]
 for page in m['pages']:
  sheet=Image.open(folder/page['file']).convert('RGBA');d={**m,**page}
  for i in range(page['frames']):frames.append(cell(sheet,d,i))
 return frames,m
body,bmeta=actor_cells('trieu-cot-ba-bong','ultimate');idle,imeta=actor_cells('trieu-cot-ba-bong','idle')
enemies=['thiet-thi-ma-quan','khiet-dan','hoa-tinh-lan','tieu-linh','khaos','thiet-phien-ke-nu'];enemy_art={s:actor_cells(s,'idle')[0][0] for s in enemies}
allies=['nguyet-diep','lang-nguyet'];ally_art={s:actor_cells(s,'idle')[0][0] for s in allies}
targets=[{'id':'target-'+str(i+1),'x':x,'y':y} for i,(x,y) in enumerate([(322,393),(437,393),(322,575),(437,575),(322,757),(437,757)])]
ally_points=[(118,393),(118,757)];home={'x':136,'y':580};bh=108

# Exact source pull planner: nearest to origin first; outer target distances normalized across spread380.
O={'x':sum(q['x'] for q in targets)/len(targets),'y':sum(q['y'] for q in targets)/len(targets)}
dist=lambda q:math.hypot(q['x']-O['x'],(q['y']-O['y'])*1.6)
ks=[dist(q) for q in targets];lo=min(ks);hi=max(ks);room=act['vfxEnd']-HIT-320;spread=min(380,room)
for q,k in zip(targets,ks):q['t']=round(HIT+(k-lo)/(hi-lo)*spread)
assert sorted(q['t'] for q in targets)==[2410,2410,2790,2790,2790,2790]
# Five original source decorative convergence instances: source formula, not additional hits.
box={'x0':min(q['x'] for q in targets)-bh*.55,'x1':max(q['x'] for q in targets)+bh*.55,'y0':min(q['y'] for q in targets)-bh*.22,'y1':max(q['y'] for q in targets)+bh*.12}
seed=(HIT*31+len(targets)*977+REL*7+len('ring')*131)&0xffffffff
def rnd():
 global seed
 seed=(seed*1664525+1013904223)&0xffffffff;return seed/4294967296
waves=[]
for i in range(5):
 th=i*math.tau/5+.3;t=HIT+(i+1)*40
 waves.append({'t':t,'x0':O['x']+math.cos(th)*(box['x1']-box['x0'])*.62,'y0':O['y']+math.sin(th)*(box['y1']-box['y0'])*.7,'start':t-420,'end':t+260,'size':lerp(.42,.52,rnd()),'mirror':math.cos(th)<0,'cosmetic':True})
assert [q['t'] for q in waves]==[2450,2490,2530,2570,2610]
(OUT/'review-plan.json').write_text(json.dumps({'scope':'Standalone source formula, illustrative six targets; no battle/HP/status','release':REL,'sourceHitIndex0':HIT,'nativeTargetTimes':targets,'cosmeticConvergence':waves},ensure_ascii=False,indent=2),encoding='utf-8')
def sprite(dst,im,x,y,ww,hh=None,angle=0,alpha=1,flip=False):
 if alpha<=.003 or ww<2:return
 if flip:im=im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
 if hh is None:hh=ww*im.height/im.width
 im=im.resize((max(1,round(ww)),max(1,round(hh))),Image.Resampling.BICUBIC)
 if angle:im=im.rotate(-angle*180/math.pi,Image.Resampling.BICUBIC,expand=True)
 if alpha<.999:im.putalpha(im.getchannel('A').point(lambda p:int(p*clamp(alpha,0,1))))
 dst.alpha_composite(im,(round(x-im.width/2),round(y-im.height/2)))
def asset(dst,key,i,x,y,w,h=None,ang=0,a=1,flip=False):sprite(dst,cells[key][int(i)%len(cells[key])],x,y,w,h,ang,a,flip)
def person(dst,im,x,y,height,mirror=False):
 a=im.getbbox()
 if not a:return
 im=im.crop(a)
 if mirror:im=im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
 s=height/im.height;ww=round(im.width*s);im=im.resize((ww,round(height)),Image.Resampling.LANCZOS)
 dst.alpha_composite(im,(round(x-ww/2),round(y-height)))
def source_body(dst,t,x,y):
 if t<0 or t>=act['recovery']:
  idx=int(max(0,t-act['recovery'])/80)%len(idle);im,m=idle[idx],imeta
 else:idx=min(len(body)-1,int(t/act['recovery']*len(body)));im,m=body[idx],bmeta
 s=116/m['body'];im=im.resize((round(im.width*s),round(im.height*s)),Image.Resampling.LANCZOS)
 left=round(x-m['pivot']*s);top=round(y-m['foot']*s);bbox=im.getbbox()
 if bbox and left+bbox[0]<14:left+=14-(left+bbox[0])
 if bbox and left+bbox[2]>W-14:left-=left+bbox[2]-(W-14)
 dst.alpha_composite(im,(left,top))
def shadow(dst,x,y,r,a=120):
 o=Image.new('RGBA',(round(r*2.5),round(r*.8)));d=ImageDraw.Draw(o);d.ellipse((3,3,o.width-4,o.height-4),fill=(13,6,4,a));o=o.filter(ImageFilter.GaussianBlur(4));dst.alpha_composite(o,(round(x-o.width/2),round(y-o.height/2)))


def undertow(dst,t):
 d=t-1750
 if not 0<=d<2800:return
 q=sm(d/720);a=env(d,380,1760,2800);x,y=O['x'],O['y']
 asset(dst,'vfx-tc-pool',int(d/85),x,y+19,450+34*q,365+25*q,0,a*.86)
 # Broken layers of water carry the depth in separate near/far pools, not a single flat glowing circle.
 asset(dst,'vfx-tc-pool',int(d/80)+2,x-91,y-175,258+33*q,93+28*q,.14,a*.60)
 asset(dst,'vfx-tc-pool',int(d/80)+4,x+63,y+177,300+22*q,126+24*q,-.08,a*.61)
def roll_wave(dst,t,p,j):
 d=t-p['t'];x0,y0=p['x0'],p['y0']
 if not p['start']<=t<p['end']+740:return
 q=clamp((t-p['start'])/(p['end']-p['start']),0,1);progress=.20*q+.80*q*q
 # Heavy water mass gathers then pours toward the original end; none of these five waves is an extra hit.
 x=lerp(x0,O['x'],progress);y=lerp(y0,O['y'],progress);s=p['size']/.47
 a=sm((t-p['start'])/150)*(1-sm((t-p['end'])/740))
 ww=(145+47*q)*s;hh=ww*.91;flip=p['mirror'];ang=.09*math.sin(j*1.5)*(1-q)
 asset(dst,'vfx-tc-mist',int(t/85)+j,x,y-hh*.28,ww*1.36,hh*.88,ang,a*.63)
 asset(dst,'vfx-tc-swell',int(t/80)+j,x,y-hh*.48,ww*1.12,hh*1.14,ang,a*.62,flip)
 asset(dst,'vfx-tc-owner-wave',min(9,int(q*10)),x,y-hh*.47,ww,hh,ang,a*.94,flip)
 asset(dst,'vfx-tc-pool',int(t/85)+j,x,y+7,ww*1.33,ww*.46,0,a*.76)
 # Original fish-bone silhouette drifts on the turned crest, subordinate to the original curled wave.
 if .20<q<.88:
  h2=hh*.59;asset(dst,'vfx-tc-owner-fish',0,x+(-.21 if flip else .20)*ww,y-hh*.48,h2*.79,h2,.12*math.sin(t*.014+j),a*.67,flip)
def main_wave(dst,t):
 d=t-HIT;x,y=O['x'],O['y']
 if not -400<=d<1450:return
 if d<0:
  q=sm((d+400)/400);w=190+130*q;h=w*.91;a=sm(q/.28)
  asset(dst,'vfx-tc-mist',int(t/80),x,y-h*.42,w*1.46,h*.98,0,a*.81)
  asset(dst,'vfx-tc-swell',int(t/75),x,y-h*.45,w*1.18,h*1.2,0,a*.80)
  asset(dst,'vfx-tc-owner-wave',min(9,int(q*10)),x,y-h*.44,w,h,0,a)
  return
 q=sm(d/510);a=env(d,22,620,1450);w=355+24*q;h=w*.57
 # Original wreckage + fish skeleton at the contact, crashing to a lower water sheet and foamed stone.
 asset(dst,'vfx-tc-mist',int(d/80),x,y-h*.45,w*1.15,h*1.5,0,a*.85)
 asset(dst,'vfx-tc-owner-crash',min(10,int(d/95)),x-12,y-h*.36,w,h,0,a)
 asset(dst,'vfx-tc-pool',int(d/80),x,y+13,w*1.22,w*.45,0,a*.84)
def hand_rise(dst,t,p,j):
 # Original per-target skeletal hand strike as purely cosmetic and original bones underfoot.
 d=t-p['t']-60;x,y=p['x'],p['y']
 if -200<=d<430:
  q=sm((d+200)/200);a=sm((d+200)/65)*(1-sm((d-250)/180));w=116+14*q;h=w*.90
  asset(dst,'vfx-tc-mist',int(t/80)+j,x,y-17,120,75,0,a*.54)
  asset(dst,'vfx-tc-owner-hand',min(5,max(0,int((d+200)/100))),x,y-h/2+45*(1-q),w,h,0,a*.92,flip=bool(j%2))
 d=t-p['t']-300
 if 0<=d<1950:
  a=sm(d/110)*(1-sm((d-1350)/600))
  asset(dst,'vfx-tc-owner-bones',int(d/120),x,y+3,128,70,0,a*.89)
def spray(dst,t,p,j,front):
 d=t-p['t'];x,y=p['x'],p['y'];ww=95 if j==0 else 78
 if not 0<=d<1030:return
 for k in range(20 if front else 27):
  R=random.Random(529+j*177+k+600*int(front));lag=R.uniform(0,85);life=R.uniform(530,1030)
  if not 0<=d-lag<life:continue
  q=(d-lag)/life;th=R.random()*math.tau;rad=ww*(.15+.83*q)*R.uniform(.45,1.45);xx=x+math.cos(th)*rad;yy=y+math.sin(th)*rad*.34-(37+R.random()*104)*math.sin(q*math.pi)
  if not 8<xx<W-8 or not 120<yy<873:continue
  if front and yy<y-38:continue
  sz=(7+R.random()*17)*(1.11 if front else .92);a=(1-sm((q-.48)/.52))*.93
  if k%5==0:asset(dst,'vfx-tc-bonechip',k%8,xx,yy,sz,sz,th+q*8,a)
  else:asset(dst,'vfx-tc-spray',k%8,xx,yy,sz*.72,sz*1.30,th+q*2,a)
def frame(t):
 img=bg.copy();amt=env(t-910,1070,2250,3460);img.alpha_composite(Image.new('RGBA',(W,H),(15,10,41,round(163*amt))))
 if amt>0:
  for j,(xx,yy,ww) in enumerate([(55,245,305),(438,224,340),(272,408,345),(48,625,264),(487,715,295)]):
   asset(img,'vfx-tc-mist',int(t/90)+j,xx+19*math.sin(t*.002+j),yy,ww,ww*.74,.09*(-1 if j%2 else 1),amt*(.77 if j<3 else .49))
  charge=env(t-1110,660,740,1090)
  if charge>0:
   q=sm((t-1110)/900);x=home['x']+10;y=home['y'];ww=112+45*q
   asset(img,'vfx-tc-pool',int(t/85),x,y+8,ww*1.54,ww*.50,0,charge*.86)
   asset(img,'vfx-tc-owner-wave',min(9,int(q*10)),x,y-ww*.54,ww,ww,0,charge*.71)
  undertow(img,t)
  # Owner's existing purple three-row sweep (1850–2400), distinct from the five converging shadows.
  for j,y in enumerate([393,575,757]):
   d=t-(1850+j*34)
   if 0<=d<500:
    q=clamp(d/500,0,1);a=env(d,37,305,500);x=lerp(home['x'],485,.18*q+.82*q*q)
    asset(img,'vfx-tc-owner-wave',min(8,int(q*9)),x,y-70,148+43*q,140,0,a*.79,True)
  for j,p in sorted(enumerate(waves),key=lambda a:a[1]['y0']):
   if p['y0']<O['y']:roll_wave(img,t,p,j)
  main_wave(img,t)
  for j,p in sorted(enumerate(waves),key=lambda a:a[1]['y0']):
   if p['y0']>=O['y']:roll_wave(img,t,p,j)
  for j,p in enumerate(targets):hand_rise(img,t,p,j);spray(img,t,p,j,False)
 for (x,y),s in zip(ally_points,allies):shadow(img,x,y,30,113);person(img,ally_art[s],x,y,84)
 for target,s in zip(targets,enemies):shadow(img,target['x'],target['y'],30,113);person(img,enemy_art[s],target['x'],target['y'],87,True)
 shadow(img,home['x'],home['y'],37,115);source_body(img,t,home['x'],home['y'])
 if amt>0:
  for j,p in enumerate(targets):
   d=t-p['t'];x,y=p['x'],p['y']
   if 0<=d<1000:
    q=sm(d/640);a=env(d,24,400,1000)
    asset(img,'vfx-tc-mist',int(d/80)+2,x,y+9,130+60*q,45+18*q,0,a*.42);spray(img,t,p,j,True)
  asset(img,'vfx-tc-mist',int(t/105)+2,35,835,183,108,-.20,amt*.55)
 head=Image.new('RGBA',(W,108),(15,10,30,237));img.alpha_composite(head,(0,0));d=ImageDraw.Draw(img)
 d.text((W/2,23),'TRIỀU CỐT BÀ BÓNG',font=font(24,True),anchor='mm',fill=(225,217,242,255))
 d.text((W/2,57),'TUYỆT KỸ TRIỀU · NGŨ TRIỀU CỐT HẢI',font=font(16,True),anchor='mm',fill=(184,153,225,255))
 d.text((W/2,88),'DEMO VFX • CHƯA TÍCH HỢP VÀO GAME',font=font(12,True),anchor='mm',fill=(223,218,236,255))
 foot=Image.new('RGBA',(W,61),(15,10,30,237));img.alpha_composite(foot,(0,H-61));d=ImageDraw.Draw(img)
 phase='Gọi triều · Xương biển thức tỉnh' if t<REL else 'Sóng ngầm cuộn vào tâm' if t<HIT else 'Ngũ triều hội tụ · Xương trồi lên' if t<3300 else 'Nước rút · Xương cá lưu lại'
 d.text((W/2,H-31),phase,font=font(18,True),anchor='mm',fill=(203,178,238,255))
 return img.convert('RGB')
for t in [0,1200,1870,2050,2240,2385,2450,2620,2810,3020,3410,4100]:
 frame(t).save(OUT/('concept-%04d.jpg'%t),'JPEG',quality=93)
if not args.frames_only:
 tmp=OUT/'concept-silent.mp4';out=OUT/'Trieu-Cot-DEMO-VFX.mp4'
 proc=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-an','-c:v','libx264','-preset','medium','-crf','21','-pix_fmt','yuv420p','-movflags','+faststart',str(tmp)],stdin=subprocess.PIPE)
 for i in range(N):proc.stdin.write(frame(i*1000/FPS).tobytes())
 proc.stdin.close();assert proc.wait()==0
 cues=[]
 for cue in act['sfx']:
  t=(act['release'] if cue['at']=='release' else act['hits'][cue.get('hit',0)])-cue.get('lead',0);cues.append((t,cue['cue']))
 assert sorted(t for t,c in cues)==[2010,2010,2410]
 command=['ffmpeg','-v','error','-y','-i',str(tmp)];fil=[];maps=[]
 for j,(ms,cue) in enumerate(cues):
  path=ROOT/'assets/audio/sfx/trieu-cot-ba-bong'/(cue.removeprefix('trieu-cot-ba-bong-')+'.wav');assert path.exists()
  command+=['-i',str(path)];fil.append(f'[{j+1}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,adelay={ms}|{ms}[a{j}]');maps.append(f'[a{j}]')
 fil.append(''.join(maps)+f'amix=inputs={len(maps)}:normalize=0,volume=-3dB,alimiter=limit=0.79,apad[a]')
 subprocess.run(command+['-filter_complex',';'.join(fil),'-map','0:v','-map','[a]','-c:v','copy','-c:a','aac','-b:a','128k','-t',str(DUR),'-movflags','+faststart',str(out)],check=True);tmp.unlink()
 if out.stat().st_size>4_700_000:
  p=OUT/'bounded.mp4';subprocess.run(['ffmpeg','-v','error','-y','-i',str(out),'-c:v','libx264','-b:v','3300k','-maxrate','3400k','-bufsize','6800k','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-movflags','+faststart',str(p)],check=True);p.replace(out)
 subprocess.run(['ffmpeg','-v','error','-i',str(out),'-f','null','-'],check=True)
 print('VIDEO',out,out.stat().st_size,hashlib.sha256(out.read_bytes()).hexdigest())
print('CONCEPT COMPLETE',OUT)
