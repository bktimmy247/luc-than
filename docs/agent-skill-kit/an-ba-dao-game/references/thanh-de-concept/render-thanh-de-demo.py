#!/usr/bin/env python3
"""Standalone Thanh Đế Xuân Thần living spring wall visual study. No fake HP/status/damage.
Three native source lanes advance in daylight, source hit clock and no fake healing.
"""
from pathlib import Path
import argparse,os,importlib.util,json,math,random,subprocess,io,hashlib
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import numpy as np
P=argparse.ArgumentParser();P.add_argument('--root',required=True);P.add_argument('--out',required=True);P.add_argument('--frames-only',action='store_true');args=P.parse_args()
ROOT=Path(args.root).resolve();OUT=Path(args.out).resolve();OUT.mkdir(parents=True,exist_ok=True)
os.environ['THANHDE_REPO_ROOT']=str(ROOT)
spec=importlib.util.spec_from_file_location('spring_art',Path(__file__).with_name('build-thanh-de-spring-review.py'));mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
art,_=mod.bake();artdir=OUT/'assets';artdir.mkdir(exist_ok=True)
for meta,raw in art.values():(artdir/meta['file']).write_bytes(raw)
(artdir/'provenance-concept.json').write_text(json.dumps({k:m for k,(m,_) in art.items()},ensure_ascii=False,indent=2),encoding='utf-8')
HERO=ROOT/'assets/characters/thanh-de-xuan-than';hero=json.loads((HERO/'hero.json').read_text());act=hero['battle']['actions']['ultimate'];stage=act['area']['stageVariant']
assert act['release']==1450 and act['hits']==[1850] and act['vfxEnd']==3610 and act['recovery']==4032
assert act['area']['stage']['impactFrame']==8 and stage['kind']=='wall' and act['cinematic']['backdrop']['theme']=='spring'
W,H=540,960;FPS=45;DUR=4.7;N=round(DUR*FPS);HIT=1850;REL=1450
fontpath='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';boldpath='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def font(sz,b=False):return ImageFont.truetype(boldpath if b else fontpath,sz)
def sm(x):x=max(0,min(1,x));return x*x*(3-2*x)
def env(d,on,off,end):return sm(d/on)*(1-sm((d-off)/(end-off)))
def clamp(x,a,b):return max(a,min(b,x))
def lerp(a,b,t):return a+(b-a)*t
bg=Image.open(ROOT/'assets/battle/backgrounds-v1/01-thanh-truc-suong-lam.png').convert('RGB')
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
body,bmeta=actor_cells('thanh-de-xuan-than','ultimate');idle,imeta=actor_cells('thanh-de-xuan-than','idle')
enemies=['thiet-thi-ma-quan','khiet-dan','hoa-tinh-lan','tieu-linh','khaos','thiet-phien-ke-nu'];enemy_art={s:actor_cells(s,'idle')[0][0] for s in enemies}
allies=['nguyet-diep','lang-nguyet'];ally_art={s:actor_cells(s,'idle')[0][0] for s in allies}
targets=[{'id':'target-'+str(i+1),'x':x,'y':y} for i,(x,y) in enumerate([(322,393),(437,393),(322,575),(437,575),(322,751),(437,751)])]
ally_points=[(118,393),(118,751)];home={'x':136,'y':580};bh=108

# Exact wall source staging. Three lanes y = box.y0+h*.1 ... box.y1, t=hit0+j*45,
# size [.78,.9] from source and motion speed span / default wave spread560.
front=min(p['x'] for p in targets);far=max(p['x'] for p in targets);spread=560;v=(far-front)/spread
y0=min(p['y'] for p in targets)-bh*.22;y1=max(p['y'] for p in targets)+bh*.12
lanes=[{'t':HIT+j*45,'y':y0+bh*.1+(y1-y0-bh*.1)*j/2,'size':lerp(.78,.9,j/2)} for j in range(3)]
for p in targets:
 l=min(lanes,key=lambda q:abs(q['y']-p['y']));p['t']=round(l['t']+(p['x']-front)/v)
assert sorted(p['t'] for p in targets)==[1850,1895,1940,2410,2455,2500]
(OUT/'review-plan.json').write_text(json.dumps({'scope':'Standalone native wall formula, no battle damage or heal simulated','release':REL,'sourceHitIndex0':HIT,'sourceLanes':lanes,'sourceHitTimes':targets},ensure_ascii=False,indent=2),encoding='utf-8')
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
 o=Image.new('RGBA',(round(r*2.5),round(r*.8)));d=ImageDraw.Draw(o);d.ellipse((3,3,o.width-4,o.height-4),fill=(13,6,4,round(a)));o=o.filter(ImageFilter.GaussianBlur(4));dst.alpha_composite(o,(round(x-o.width/2),round(y-o.height/2)))


def daylight(dst,t,a):
 if a<=0:return
 # Existing owner spring canopy and sun rays: foreground upper rim and soft naturally warm shafts.
 for j,(xx,yy,ww) in enumerate([(95,160,275),(318,151,300),(512,163,264)]):
  asset(dst,'vfx-td-owner-canopy',j,xx+8*math.sin(t*.001+j),yy,ww,190,0,a*.82)
 asset(dst,'vfx-td-owner-ray',0,270,337,600,560,0,a*.77)
 # Natural patchy warm light, only under the main scene.
 tint=Image.new('RGBA',(W,H),(149,127,44,round(25*a)));dst.alpha_composite(tint)
def grove(dst,t,p,j):
 d=t-p['t'];y=p['y'];x=front+v*d
 if t<REL or d<-550 or d>1300:return
 a=sm((t-REL)/150)*(1-sm((d-810)/490));q=sm((d+430)/430);s=p['size']/.84
 # Wall is a line of living wooden culms which grows upward, leans with the source sweep, then opens.
 # A few large stalk clusters at differing depths, not a duplicate giant tree.
 h=136+116*q;w=143+48*q;lean=.06+.20*sm((d+80)/580);foot=y+11
 # The wall separates around the contact while its original flowering source tree remains on the lane axis.
 opening=sm(d/350)
 asset(dst,'vfx-td-moss',int(t/80)+j,x-17,foot+4,w*1.8,w*.64,0,a*.92)
 for k,off in enumerate([-60,-9]):
  Hh=h*(.84 if k==0 else 1.0);Ww=w*(.76 if k==0 else .86)
  shadow(dst,x+off,foot,40,a*100)
  asset(dst,'vfx-td-bamboo',(j+k)%4,x+off+(-18 if k==0 else 12)*opening,foot-Hh*.5-13*k,Ww*1.12,Hh,-lean*(1 if k==0 else -.75),a*(.94 if k==0 else 1))
 # Source tree remains original rather than replacing its blooming trunk; smaller component between culms.
 idx=min(9,max(0,int((d+420)/105)))
 htree=(98+45*q)*s
 asset(dst,'vfx-td-owner-tree',idx,x+5,foot-htree*.43,htree*1.42,htree,0,a*.95)
 if y<575:asset(dst,'vfx-td-owner-canopy',j%3,x+4,foot-h*.78,w*.80,h*.54,-lean,a*.62)
def ground_bloom(dst,t,p,j):
 d=t-p['t'];x,y=p['x'],p['y']
 if not 0<=d<1130:return
 q=sm(d/450);a=env(d,30,690,1130)
 asset(dst,'vfx-td-moss',int(d/80),x,y+5,118+38*q,46+20*q,0,a*.87)
 # Source spring waves imply contact at the existing event only. A few real leaves spread low rather than fake damage.
 for k in range(16):
  R=random.Random(450+j*96+k);lag=R.uniform(0,60);life=R.uniform(600,1120)
  if not 0<=d-lag<life:continue
  z=(d-lag)/life;th=R.uniform(0,math.tau);rad=(14+R.random()*75)*sm(z);xx=x+math.cos(th)*rad;yy=y+math.sin(th)*rad*.32-(20+R.random()*55)*math.sin(z*math.pi)
  sz=(9+R.random()*13);alpha=(1-sm((z-.52)/.48))*.86
  if k%5==0:asset(dst,'vfx-td-owner-petal',k%4,xx,yy,sz,sz,th+z*5,alpha)
  else:asset(dst,'vfx-td-leaf',k%6,xx,yy,sz*.64,sz,th+z*6,alpha)
def light_motes(dst,t,amt,front):
 for j in range(25 if front else 46):
  R=random.Random(340+j+400*int(front));start=720+R.uniform(0,2250);life=1350+R.uniform(0,950);d=t-start
  if not 0<=d<life:continue
  q=d/life;xx=R.uniform(15,525)+q*(42+R.uniform(-10,35));yy=R.uniform(160,850)-q*(45+R.uniform(0,70))+math.sin(q*6+j)*11
  if not 5<xx<535 or not 115<yy<875:continue
  size=(8+R.random()*11)*(1.07 if front else .88);a=amt*math.sin(q*math.pi)*(.77 if front else .65)
  if j%4==0:asset(dst,'vfx-td-pollen',j%4,xx,yy,size,size,0,a)
  elif j%4==1:asset(dst,'vfx-td-owner-petal',j%4,xx,yy,size,size,math.sin(q*4)*3,a)
  else:asset(dst,'vfx-td-leaf',j%6,xx,yy,size*.7,size,math.sin(q*4)*3,a)
def frame(t):
 img=bg.copy();amt=env(t-350,750,2500,3500)
 # The original backdrop is spring daylight. A gentle green-warm ambient tint, no dark blackout.
 if amt>0:
  img.alpha_composite(Image.new('RGBA',(W,H),(92,111,36,round(23*amt))));daylight(img,t,amt)
  charge=env(t-550,610,830,1180)
  if charge>0:
   q=sm((t-550)/900);x=home['x'];y=home['y'];hh=125+75*q
   asset(img,'vfx-td-moss',int(t/85),x,y+7,hh*1.2,hh*.48,0,charge*.89)
   asset(img,'vfx-td-bamboo',1,x-16,y-hh*.46,hh*.94,hh,0,charge*.75)
   asset(img,'vfx-td-owner-tree',min(3,int(q*4)),x+15,y-hh*.4,hh*.87,hh*.65,0,charge*.74)
  for j,p in enumerate(lanes):grove(img,t,p,j)
  for j,p in enumerate(targets):ground_bloom(img,t,p,j)
  light_motes(img,t,amt,False)
 for (x,y),s in zip(ally_points,allies):shadow(img,x,y,30,113);person(img,ally_art[s],x,y,84)
 for target,s in zip(targets,enemies):shadow(img,target['x'],target['y'],30,113);person(img,enemy_art[s],target['x'],target['y'],87,True)
 shadow(img,home['x'],home['y'],37,115);source_body(img,t,home['x'],home['y'])
 if amt>0:
  # Low petals and drifting sunlight show spring's restorative mood; no HP/status number or heal trigger.
  light_motes(img,t,amt,True)
  # Frame the very lower edges with a touch of foliage, without covering actors.
  asset(img,'vfx-td-owner-canopy',1,42,868,150,83,math.pi,amt*.50)
 head=Image.new('RGBA',(W,108),(23,34,17,235));img.alpha_composite(head,(0,0));d=ImageDraw.Draw(img)
 d.text((W/2,23),'THANH ĐẾ XUÂN THẦN',font=font(24,True),anchor='mm',fill=(231,238,198,255))
 d.text((W/2,57),'TUYỆT KỸ THANH · TAM LỘ XUÂN MỘC',font=font(16,True),anchor='mm',fill=(191,216,123,255))
 d.text((W/2,88),'DEMO VFX • CHƯA TÍCH HỢP VÀO GAME',font=font(12,True),anchor='mm',fill=(230,232,208,255))
 foot=Image.new('RGBA',(W,61),(23,34,17,235));img.alpha_composite(foot,(0,H-61));d=ImageDraw.Draw(img)
 phase='Nắng xuân · Mầm xanh trỗi dậy' if t<REL else 'Tam lộ mộc trận tiến lên' if t<HIT else 'Tường gỗ xuân · Ba làn nở' if t<2800 else 'Mầm lá và ánh nắng lưu lại'
 d.text((W/2,H-31),phase,font=font(18,True),anchor='mm',fill=(213,232,166,255))
 return img.convert('RGB')
for t in [0,650,1160,1450,1725,1850,1940,2150,2410,2500,2800,3350,3950]:
 frame(t).save(OUT/('concept-%04d.jpg'%t),'JPEG',quality=93)
if not args.frames_only:
 tmp=OUT/'concept-silent.mp4';out=OUT/'Thanh-De-DEMO-VFX.mp4'
 proc=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-an','-c:v','libx264','-preset','medium','-crf','21','-pix_fmt','yuv420p','-movflags','+faststart',str(tmp)],stdin=subprocess.PIPE)
 for i in range(N):proc.stdin.write(frame(i*1000/FPS).tobytes())
 proc.stdin.close();assert proc.wait()==0
 cues=[]
 for cue in act['sfx']:
  t=(act['release'] if cue['at']=='release' else act['hits'][cue.get('hit',0)])-cue.get('lead',0);cues.append((t,cue['cue']))
 assert sorted(t for t,c in cues)==[1450,1450,1850]
 command=['ffmpeg','-v','error','-y','-i',str(tmp)];fil=[];maps=[]
 for j,(ms,cue) in enumerate(cues):
  path=ROOT/'assets/audio/sfx/thanh-de-xuan-than'/(cue.removeprefix('thanh-de-xuan-than-')+'.wav');assert path.exists()
  command+=['-i',str(path)];fil.append(f'[{j+1}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,adelay={ms}|{ms}[a{j}]');maps.append(f'[a{j}]')
 fil.append(''.join(maps)+f'amix=inputs={len(maps)}:normalize=0,volume=-3dB,alimiter=limit=0.79,apad[a]')
 subprocess.run(command+['-filter_complex',';'.join(fil),'-map','0:v','-map','[a]','-c:v','copy','-c:a','aac','-b:a','128k','-t',str(DUR),'-movflags','+faststart',str(out)],check=True);tmp.unlink()
 if out.stat().st_size>4_700_000:
  p=OUT/'bounded.mp4';subprocess.run(['ffmpeg','-v','error','-y','-i',str(out),'-c:v','libx264','-b:v','3300k','-maxrate','3400k','-bufsize','6800k','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-movflags','+faststart',str(p)],check=True);p.replace(out)
 subprocess.run(['ffmpeg','-v','error','-i',str(out),'-f','null','-'],check=True)
 print('VIDEO',out,out.stat().st_size,hashlib.sha256(out.read_bytes()).hexdigest())
print('CONCEPT COMPLETE',OUT)
