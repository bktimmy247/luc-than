#!/usr/bin/env python3
"""Standalone Chúc Long Hỏa Đồng dragon-column visual study. No fake HP/status/damage.
The six target slots plus cosmetic filler use the existing deterministic stage-piece formula on a review layout.
"""
from pathlib import Path
import argparse,os,importlib.util,json,math,random,subprocess,io,hashlib
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import numpy as np
P=argparse.ArgumentParser();P.add_argument('--root',required=True);P.add_argument('--out',required=True);P.add_argument('--frames-only',action='store_true');args=P.parse_args()
ROOT=Path(args.root).resolve();OUT=Path(args.out).resolve();OUT.mkdir(parents=True,exist_ok=True)
os.environ['CHUCLONG_REPO_ROOT']=str(ROOT)
spec=importlib.util.spec_from_file_location('fire_art',Path(__file__).with_name('build-chuc-long-fire-review.py'));mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
art,_=mod.bake();artdir=OUT/'assets';artdir.mkdir(exist_ok=True)
for meta,raw in art.values():(artdir/meta['file']).write_bytes(raw)
(artdir/'provenance-concept.json').write_text(json.dumps({k:m for k,(m,_) in art.items()},ensure_ascii=False,indent=2),encoding='utf-8')
HERO=ROOT/'assets/characters/chuc-long-hoa-dong';hero=json.loads((HERO/'hero.json').read_text());act=hero['battle']['actions']['ultimate'];stage=act['area']['stageVariant']
assert act['release']==1130 and act['hits']==[1530] and act['vfxEnd']==3029 and act['recovery']==3029
assert act['area']['stage']['impactFrame']==12 and stage['kind']=='pillars' and act['cinematic']['backdrop']['theme']=='firesky'
W,H=540,960;FPS=45;DUR=4.2;N=round(DUR*FPS);HIT=1530;REL=1130
fontpath='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';boldpath='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def font(sz,b=False):return ImageFont.truetype(boldpath if b else fontpath,sz)
def sm(x):x=max(0,min(1,x));return x*x*(3-2*x)
def env(d,on,off,end):return sm(d/on)*(1-sm((d-off)/(end-off)))
def clamp(x,a,b):return max(a,min(b,x))
def lerp(a,b,t):return a+(b-a)*t
bg=Image.open(ROOT/'assets/battle/backgrounds-v1/04-quan-ai-phong-diep.png').convert('RGB')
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
body,bmeta=actor_cells('chuc-long-hoa-dong','ultimate');idle,imeta=actor_cells('chuc-long-hoa-dong','idle')
enemies=['thiet-thi-ma-quan','khiet-dan','hoa-tinh-lan','tieu-linh','khaos','thiet-phien-ke-nu'];enemy_art={s:actor_cells(s,'idle')[0][0] for s in enemies}
allies=['nguyet-diep','lang-nguyet'];ally_art={s:actor_cells(s,'idle')[0][0] for s in allies}
targets=[{'id':'target-'+str(i+1),'x':x,'y':y} for i,(x,y) in enumerate([(322,393),(437,393),(322,575),(437,575),(322,751),(437,751)])]
ally_points=[(118,393),(118,751)];home={'x':136,'y':580};bh=108
# Existing authoredStageVariant pieces() formula for kind='pillars' on this illustrative layout.
# Native source has one hit index per target. It starts closest, then seeded-shuffles target/filler slots.
# No native battle is constructed and no damage or status is simulated.
seed=(HIT*31+len(targets)*977+REL*7+len('pillars')*131)&0xffffffff
def rnd():
 global seed
 seed=(seed*1664525+1013904223)&0xffffffff;return seed/4294967296
def dist(a,b):return math.hypot(a['x']-b['x'],(a['y']-b['y'])*1.6)
seq=sorted(targets,key=lambda t:dist(t,home));box={'x0':min(t['x'] for t in seq)-bh*.55,'x1':max(t['x'] for t in seq)+bh*.55,'y0':min(t['y'] for t in seq)-bh*.22,'y1':max(t['y'] for t in seq)+bh*.12}
fills=[]
for i in range(12):
 p={'id':None,'x':lerp(box['x0'],box['x1'],rnd()),'y':lerp(box['y0'],box['y1'],rnd())}
 if all(dist(t,p)>bh*.45 for t in seq) and all(dist(t,p)>bh*.5 for t in fills):fills.append(p)
 if len(fills)==2:break
slots=seq+fills;head=slots.pop(0)
for i in range(len(slots)-1,0,-1):
 j=math.floor(rnd()*(i+1));slots[i],slots[j]=slots[j],slots[i]
slots=[head]+slots;room=act['vfxEnd']-HIT-320;step=max(30,min(85,room/(len(seq)+2)));pieces=[]
for i,p in enumerate(slots):
 real=p['id'] is not None;jx=(rnd()-.5)*bh*.30 if real else 0;jy=(rnd()-.5)*bh*.08 if real else 0
 size=.46+(.62-.46)*rnd();mir=rnd()<.35
 pieces.append({'t':round(HIT+i*step),'id':p['id'],'x':p['x']+jx,'y':p['y']+jy,'size':size,'mirror':mir,'cosmetic':not real})
assert len([p for p in pieces if not p['cosmetic']])==6 and all(p['id'] is None for p in pieces if p['cosmetic'])
(OUT/'review-plan.json').write_text(json.dumps({'scope':'Standalone layout, source formula only; no combat state or HP','release':REL,'hitIndexSource':HIT,'step':step,'pieces':pieces},ensure_ascii=False,indent=2),encoding='utf-8')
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
def floor_ring(dst,x,y,w,h,angle,a,i):
 im=cells['vfx-cl-owner-ring'][i%len(cells['vfx-cl-owner-ring'])].rotate(-angle*180/math.pi,Image.Resampling.BICUBIC,expand=False)
 sprite(dst,im,x,y,w,h,0,a)
def embers(dst,t,amt,front):
 for j in range(32 if front else 45):
  R=random.Random(j+711+int(front)*1300);start=460+R.random()*1550;life=950+R.random()*1300
  d=t-start
  if not 0<=d<life:continue
  p=d/life;x=R.uniform(170,530)+35*math.sin(p*5+j);y=R.uniform(430,860)-p*(140+R.random()*330)
  sz=(5+R.random()*14)*(1 if front else .58);a=amt*math.sin(p*math.pi)*(.90 if front else .56)
  if 8<x<W-8 and 120<y<875:asset(dst,'vfx-cl-ember',j%8,x,y,sz,sz,p*6+j,a)
def pillar_back(dst,t,p):
 d=t-p['t'];x,y=p['x'],p['y'];sz=(p['size']/.54);real=not p['cosmetic'];f=p['mirror'];heroic=1.30 if p['t']==HIT and real else .94+.12*(y/750)
 if d<-290 or d>1360:return
 if d<0:
  q=sm((d+290)/290);a=q*.93
  if real:
   # Coiled original dragon physically rises with its source frame sequence. No extra target hit.
   h=(143+66*q)*heroic;w=h*.86
   asset(dst,'vfx-cl-smoke',int((d+290)/80),x,y-80,w*1.68,h*.92,0,a*.88)
   asset(dst,'vfx-cl-owner-dragon',min(5,int(q*6)),x,y-h*.50,w*sz,h*sz,.012*math.sin(t*.03),a,flip=f)
   floor_ring(dst,x,y+4,88+35*q,36+12*q,t*.0008,a*.72,0)
  else:
   # Non-hit filler is only a smaller warm flame/heat plume, no dragon-head strike.
   h=68+35*q;asset(dst,'vfx-cl-flame',int((d+290)/66),x,y-h*.50,h*.70,h,0,a*.47)
  return
 p2=sm(d/500);a=env(d,40,680,1150);fade=env(d,50,830,1360)
 if real:
  # Thick physical layers: cracked hot stone, low ash, rising fire, actual dragon/beam on top.
  w=(155+62*p2)*sz*heroic;h=(189+36*p2)*sz*heroic
  asset(dst,'vfx-cl-crust',min(5,int(d/115)),x,y+8,w*1.20,w*.50,0,fade*.98)
  asset(dst,'vfx-cl-smoke',int(d/85),x,y-h*.39,w*1.66,h*1.25,-.10 if f else .10,a*.96)
  asset(dst,'vfx-cl-smoke',int(d/85)+2,x+(16 if f else -16),y-h*.86,w*1.37,h*.97,.15 if f else -.15,a*.67)
  asset(dst,'vfx-cl-flame',int(d/66),x,y-h*.60,w*.92,h*1.39,0,a*.84,flip=f)
  asset(dst,'vfx-cl-owner-pillar',min(11,int(d/90)),x,y-h*.50,w,h,0,a*.98,flip=f)
  if d>=300:floor_ring(dst,x,y+10,w*.80,w*.34,t*.0006,fade*.64,int(d/100))
 else:
  # Filler intentionally carries less flame mass and never gets a target-oriented source dragon impact.
  h=(90+30*p2)*sz;w=h*.70
  asset(dst,'vfx-cl-smoke',int(d/95),x,y-h*.32,w*1.45,h*.72,0,a*.55)
  asset(dst,'vfx-cl-flame',int(d/66),x,y-h*.51,w,h,0,a*.75,flip=f)
  floor_ring(dst,x,y+5,w*.84,w*.31,0,fade*.34,int(d/100))
def frame(t):
 img=bg.copy();amt=env(t-230,650,2170,2860);gather=sm((t-230)/900)
 # Old owner firesky: dramatic red night canopy, but retain scene material and visible gate.
 img.alpha_composite(Image.new('RGBA',(W,H),(43,7,5,round(189*amt))))
 if amt>0:
  # Flame-lined sky from the owner firesky, purely decorative behind all sprites.
  sky=amt*(.42+.30*sm((t-700)/800))
  for j,(xx,yy,w,h) in enumerate([(5,232,145,270),(535,232,145,270),(528,367,94,170),(12,371,92,166)]):
   asset(img,'vfx-cl-flame',int(t/110)+j,xx,yy,w,h,.17*(-1 if j%2 else 1),sky*.46,flip=bool(j%2))
  for j,(x,y,w) in enumerate([(120,200,355),(420,225,380),(220,410,350),(462,470,320),(140,670,300),(440,805,320)]):
   drift=25*math.sin(t*.002+j*1.6);asset(img,'vfx-cl-smoke',int(t/92)+j,x+drift,y-25*math.sin(t*.001+j),w,w*.73,(-1 if j%2 else 1)*.13,amt*(.94 if j<3 else .64))
  # Grand invocation in the upper mist, purely decorative: the original coiled dragon's material,
  # not an independent dragon attack or additional hit.
  sig=env(t-550,460,875,1300)
  if sig>0:
   h=200+80*gather;w=h*.85
   asset(img,'vfx-cl-smoke',int(t/75),296,290,415,330,0,sig*.88)
   asset(img,'vfx-cl-owner-dragon',min(5,int(gather*6)),294,283,w,h,.05*math.sin(t*.009),sig*.63)
  # Rolling heat wave front sweeps near-to-far cosmetically; per-target/source stagger still unchanged.
  if REL-160<=t<=HIT+7*85:
   q=sm((t-(REL-160))/(HIT+7*85-(REL-160)));x=lerp(175,480,q)
   asset(img,'vfx-cl-smoke',int(t/78),x,570,230,480,.04,amt*.53)
  # Owner's source small fire dragon sweeps across the three rows from 1150 to 1500.
  for j,y in enumerate([393,575,751]):
   local=t-(1150+j*30)
   if 0<=local<350:
    q=.22*(local/350)+.78*(local/350)**2;x=lerp(home['x']+12,484,q)
    a=env(local,50,235,350);asset(img,'vfx-cl-owner-flight',min(5,int(local/55)),x,y-45,172+47*q,(172+47*q)*.56,0,a*.94)
  # Draw all actual source-derived pillar positions behind character silhouettes, far-to-near by y.
  first=t-HIT
  if 0<=first<1250:
   a=env(first,55,630,1250);p=sm(first/540)
   firstpiece=pieces[0];w=210+120*p
   asset(img,'vfx-cl-crust',min(5,int(first/120)),firstpiece['x'],firstpiece['y']+14,w,w*.46,0,a*.92)
  for p in sorted(pieces,key=lambda q:q['y']):pillar_back(img,t,p)
  embers(img,t,amt,False)
 for (x,y),s in zip(ally_points,allies):shadow(img,x,y,30,113);person(img,ally_art[s],x,y,84)
 for target,s in zip(targets,enemies):shadow(img,target['x'],target['y'],30,113);person(img,enemy_art[s],target['x'],target['y'],87,True)
 shadow(img,home['x'],home['y'],37,115);source_body(img,t,home['x'],home['y'])
 if amt>0:
  # Foreground ash is concentrated low or between units; no large foreground layer hides target faces.
  for j,p in enumerate(pieces):
   d=t-p['t'];x,y=p['x'],p['y']
   if not 0<=d<1000:continue
   q=sm(d/640);a=env(d,42,400,1000)
   if not p['cosmetic']:
    w=(106+47*q)*(p['size']/.54)
    asset(img,'vfx-cl-smoke',int(d/85)+2,x,y+11,w,w*.38,0,a*.36)
    for k in range(9):
     R=random.Random(j*100+k+1003);lag=R.random()*85;z=clamp((d-lag)/(560+R.random()*400),0,1)
     if d<lag or z>=1:continue
     ang=R.random()*math.tau;rad=(17+R.random()*90)*sm(z);xx=x+math.cos(ang)*rad;yy=y+math.sin(ang)*rad*.30-(30+R.random()*112)*math.sin(z*math.pi)
     if not 8<xx<W-8 or not 120<yy<875:continue
     size=6+R.random()*16;asset(img,'vfx-cl-ember',k%8,xx,yy,size,size,ang+z*5,a*(1-sm((z-.6)/.4))*.91)
  embers(img,t,amt,True)
  asset(img,'vfx-cl-smoke',int(t/105)+2,36,831,180,115,-.18,amt*.54)
  asset(img,'vfx-cl-smoke',int(t/105)+4,505,842,196,118,.16,amt*.55)
 head=Image.new('RGBA',(W,108),(29,12,9,235));img.alpha_composite(head,(0,0));d=ImageDraw.Draw(img)
 d.text((W/2,23),'CHÚC LONG HỎA ĐỒNG',font=font(24,True),anchor='mm',fill=(246,210,166,255))
 d.text((W/2,57),'TUYỆT KỸ CHÚC · LONG HỎA TRỤ',font=font(17,True),anchor='mm',fill=(242,151,87,255))
 d.text((W/2,88),'DEMO VFX • CHƯA TÍCH HỢP VÀO GAME',font=font(12,True),anchor='mm',fill=(231,207,184,255))
 foot=Image.new('RGBA',(W,61),(29,12,9,235));img.alpha_composite(foot,(0,H-61));d=ImageDraw.Draw(img)
 phase='Tụ hỏa · Long linh thức tỉnh' if t<REL else 'Ba hàng rồng lửa lao tới' if t<HIT else 'Long hỏa trụ · Lần lượt bùng lên' if t<2290 else 'Dư hỏa và tàn tro'
 d.text((W/2,H-31),phase,font=font(18,True),anchor='mm',fill=(247,199,145,255))
 return img.convert('RGB')
for t in [0,720,1120,1350,1560,1735,1950,2200,2650,3190]:
 frame(t).save(OUT/('concept-%04d.jpg'%t),'JPEG',quality=93)
if not args.frames_only:
 tmp=OUT/'concept-silent.mp4';out=OUT/'Chuc-Long-DEMO-VFX.mp4'
 proc=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-an','-c:v','libx264','-preset','medium','-crf','21','-pix_fmt','yuv420p','-movflags','+faststart',str(tmp)],stdin=subprocess.PIPE)
 for i in range(N):proc.stdin.write(frame(i*1000/FPS).tobytes())
 proc.stdin.close();assert proc.wait()==0
 cues=[]
 for cue in act['sfx']:
  t=(act['release'] if cue['at']=='release' else act['hits'][cue.get('hit',0)])-cue.get('lead',0);cues.append((t,cue['cue']))
 assert sorted(t for t,c in cues)==[1130,1130,1530]
 command=['ffmpeg','-v','error','-y','-i',str(tmp)];fil=[];maps=[]
 for j,(ms,cue) in enumerate(cues):
  path=ROOT/'assets/audio/sfx/chuc-long-hoa-dong'/(cue.removeprefix('chuc-long-hoa-dong-')+'.wav');assert path.exists()
  command+=['-i',str(path)];fil.append(f'[{j+1}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,adelay={ms}|{ms}[a{j}]');maps.append(f'[a{j}]')
 fil.append(''.join(maps)+f'amix=inputs={len(maps)}:normalize=0,volume=-3dB,alimiter=limit=0.79,apad[a]')
 subprocess.run(command+['-filter_complex',';'.join(fil),'-map','0:v','-map','[a]','-c:v','copy','-c:a','aac','-b:a','128k','-t',str(DUR),'-movflags','+faststart',str(out)],check=True);tmp.unlink()
 if out.stat().st_size>4_700_000:
  p=OUT/'bounded.mp4';subprocess.run(['ffmpeg','-v','error','-y','-i',str(out),'-c:v','libx264','-b:v','3300k','-maxrate','3400k','-bufsize','6800k','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-movflags','+faststart',str(p)],check=True);p.replace(out)
 subprocess.run(['ffmpeg','-v','error','-i',str(out),'-f','null','-'],check=True)
 print('VIDEO',out,out.stat().st_size,hashlib.sha256(out.read_bytes()).hexdigest())
print('CONCEPT COMPLETE',OUT)
