#!/usr/bin/env python3
"""Standalone Khắc Ấn Lão Tượng heavy sculpted jade stamp visual study. No fake HP/status/damage.
Three source rows use the original size and stage timing formula on a review layout.
"""
from pathlib import Path
import argparse,os,importlib.util,json,math,random,subprocess,io,hashlib
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import numpy as np
P=argparse.ArgumentParser();P.add_argument('--root',required=True);P.add_argument('--out',required=True);P.add_argument('--frames-only',action='store_true');args=P.parse_args()
ROOT=Path(args.root).resolve();OUT=Path(args.out).resolve();OUT.mkdir(parents=True,exist_ok=True)
os.environ['KHACAN_REPO_ROOT']=str(ROOT)
spec=importlib.util.spec_from_file_location('jade_art',Path(__file__).with_name('build-khac-an-jade-review.py'));mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
art,_=mod.bake();artdir=OUT/'assets';artdir.mkdir(exist_ok=True)
for meta,raw in art.values():(artdir/meta['file']).write_bytes(raw)
(artdir/'provenance-concept.json').write_text(json.dumps({k:m for k,(m,_) in art.items()},ensure_ascii=False,indent=2),encoding='utf-8')
HERO=ROOT/'assets/characters/khac-an-lao-tuong';hero=json.loads((HERO/'hero.json').read_text());act=hero['battle']['actions']['ultimate'];stage=act['area']['stageVariant']
assert act['release']==2822 and act['hits']==[3222] and act['vfxEnd']==4032 and act['recovery']==4032
assert act['area']['stage']['impactFrame']==13 and stage['kind']=='waves' and stage['size']==[.75,1.1]
W,H=540,960;FPS=45;DUR=5.3;N=round(DUR*FPS);HIT=3222;REL=2822
fontpath='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';boldpath='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def font(sz,b=False):return ImageFont.truetype(boldpath if b else fontpath,sz)
def sm(x):x=max(0,min(1,x));return x*x*(3-2*x)
def env(d,on,off,end):return sm(d/on)*(1-sm((d-off)/(end-off)))
def clamp(x,a,b):return max(a,min(b,x))
def lerp(a,b,t):return a+(b-a)*t
bg=Image.open(ROOT/'assets/battle/backgrounds-v1/08-co-moc-dinh-lang.png').convert('RGB')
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
body,bmeta=actor_cells('khac-an-lao-tuong','ultimate');idle,imeta=actor_cells('khac-an-lao-tuong','idle')
enemies=['thiet-thi-ma-quan','khiet-dan','hoa-tinh-lan','tieu-linh','khaos','thiet-phien-ke-nu'];enemy_art={s:actor_cells(s,'idle')[0][0] for s in enemies}
allies=['nguyet-diep','lang-nguyet'];ally_art={s:actor_cells(s,'idle')[0][0] for s in allies}
targets=[{'id':'target-'+str(i+1),'x':x,'y':y} for i,(x,y) in enumerate([(322,393),(437,393),(322,575),(437,575),(322,751),(437,751)])]
ally_points=[(118,393),(118,751)];home={'x':136,'y':580};bh=108
# Native authoredStageVariant waves, arranged by three rows, one hit index per target.
seq=sorted(targets,key=lambda t:(t['y'],t['x']));groups=min(3,len(seq));chunk=math.ceil(len(seq)/groups)
step=max(30,min(90,(act['vfxEnd']-HIT-320)/groups));pieces=[]
for j in range(groups):
 grp=seq[j*chunk:(j+1)*chunk]
 if grp:pieces.append({'t':HIT+j*step*2,'x':sum(t['x'] for t in grp)/len(grp),'y':sum(t['y'] for t in grp)/len(grp),'size':lerp(.75,1.1,j/(groups-1)),'ids':[t['id'] for t in grp]})
assert [p['t'] for p in pieces]==[3222,3402,3582] and len({x for p in pieces for x in p['ids']})==6
(OUT/'review-plan.json').write_text(json.dumps({'scope':'Standalone visual layout, source grouping only; no combat or HP','release':REL,'hitIndexSource':HIT,'rowLandings':pieces},ensure_ascii=False,indent=2),encoding='utf-8')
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

def stamp_shadow(dst,x,y,w,a):
 o=Image.new('RGBA',(round(w*1.5)+40,round(w*.60)+40));d=ImageDraw.Draw(o);d.rounded_rectangle((20,20,o.width-21,o.height-21),radius=max(3,round(w*.08)),fill=(12,19,16,round(a*165)));o=o.filter(ImageFilter.GaussianBlur(11));dst.alpha_composite(o,(round(x-o.width/2),round(y-o.height/2)))
def red_imprint(dst,i,x,y,w,a):
 im=cells['vfx-ka-imprint'][i%3]
 sprite(dst,im,x,y,w,w*.34,0,a)
def jade_stamp(dst,t,p,j):
 x,y=p['x'],p['y'];d=t-p['t'];w=148*p['size']/.75;h=w*1.37
 if not -300<=d<1450:return
 if d<0:
  q=clamp((d+300)/300,0,1);fall=.13*q+.87*q*q;bottom=lerp(y-245,y,fall)
  # The growing rectangular shadow is under the actual stone, not another impact.
  stamp_shadow(dst,x,y,w*(.48+.42*q),.52+.43*q)
  asset(dst,'vfx-ka-portal',int(q*6),x,bottom-h*.55,w*1.2,h*1.12,0,sm(q/.25)*.56)
  asset(dst,'vfx-ka-dust',int(q*5),x,bottom-h*.5,w*1.5,h*.90,0,sm(q/.20)*.63)
  # Two faint descending dust bands imply velocity; no second fake stone.
  asset(dst,'vfx-ka-dust',int(q*5)+2,x,bottom-h*.93,w*.95,h*.85,-.04,sm(q)*.44)
  asset(dst,'vfx-ka-seal',0,x,bottom-h*.5,w,h,-.05*(1-q),sm(q/.14)*.98)
  return
 q=sm(d/440);a=1-sm((d-465)/690);foot=1-sm((d-700)/750)
 # Contact freezes the bottom at ground and crushes/presses the square outline. Only one seal survives.
 asset(dst,'vfx-ka-press',min(5,int(d/88)),x,y+9,w*2.05,w*.78,0,foot*.98)
 stamp_shadow(dst,x,y,w*.9,foot*.88)
 # Behind the huge embossed stone, a mineral dust mushroom and original ground shards spread sideways.
 asset(dst,'vfx-ka-dust',int(d/80),x,y-h*.30,w*(1.65+.64*q),h*.91,0,a*.96)
 asset(dst,'vfx-ka-contact',min(6,int(d/80)),x,y-8,w*(1.79+.4*q),w*.65,0,env(d,18,455,1000)*.90)
 compress=1-.06*math.sin(min(1,d/150)*math.pi);sink=3*sm(d/130)
 asset(dst,'vfx-ka-seal',0,x,y-h*compress/2+sink,w*(1+.018*math.sin(min(1,d/150)*math.pi)),h*compress,0,a)
 if d>=500:
  for target in targets:
   if target['id'] in p['ids']:red_imprint(dst,0,target['x'],target['y']+5,95,foot*.81)
def gold_echo(dst,t):
 # Original cosmetic red-gold secondary strike from native artwork. It never creates another damage event.
 for j,p in enumerate(pieces):
  for k,id0 in enumerate(p['ids']):
   T=next(x for x in targets if x['id']==id0);d=t-(p['t']+40);x=T['x'];y=T['y']
   if -180<=d<125:
    q=clamp((d+180)/180,0,1);lift=0 if d>=0 else 76*(1-q*q);a=sm((d+180)/90)*(1-sm(d/125))
    asset(dst,'vfx-ka-gold',0,x,y-18-lift,45,43,.11*(1-q),a*.59)
def shards(dst,t,p,j,front):
 d=t-p['t'];x,y=p['x'],p['y'];w=148*p['size']/.75
 if not 0<=d<1100:return
 for k in range(19 if front else 30):
  R=random.Random(1100+j*102+k+500*int(front));lag=R.uniform(0,100);life=R.uniform(540,1060)
  if not 0<=d-lag<life:continue
  q=(d-lag)/life;ang=R.uniform(0,math.tau);rad=w*(.22+.76*q)*R.uniform(.48,1.2);xx=x+math.cos(ang)*rad;yy=y+math.sin(ang)*rad*.31-(32+R.random()*105)*math.sin(q*math.pi)
  if not 8<xx<W-8 or not 120<yy<875:continue
  # Foreground fragments are confined near feet; the target silhouettes remain readable.
  if front and yy<y-38:continue
  size=(9+R.random()*21)*(1.15 if front else .90);asset(dst,'vfx-ka-shard',k%8,xx,yy,size,size,ang+q*6,(1-sm((q-.48)/.52))*.91)
def frame(t):
 img=bg.copy();amt=env(t-1722,750,2100,2900);img.alpha_composite(Image.new('RGBA',(W,H),(13,35,28,round(161*amt))))
 if amt>0:
  for j,(xx,yy,ww) in enumerate([(60,250,260),(430,240,330),(300,405,330),(80,610,265),(468,697,280)]):
   asset(img,'vfx-ka-dust',int(t/95)+j,xx+20*math.sin(t*.002+j),yy,ww,ww*.73,.09*(-1 if j%2 else 1),amt*(.69 if j<3 else .44))
  charge=env(t-1922,620,775,1060)
  if charge>0:
   # Owner glyph halo and actual seal material gather above caster, before any row contact.
   q=sm((t-1922)/900);x=home['x']+10;y=home['y']-135-35*q;ww=95+45*q
   asset(img,'vfx-ka-portal',int(q*6),x,y,ww*1.66,ww*1.75,0,charge*.75)
   asset(img,'vfx-ka-seal',0,x,y,ww,ww*1.37,-.10*(1-q),charge*.94)
  for j,p in enumerate(pieces):jade_stamp(img,t,p,j);shards(img,t,p,j,False)
  gold_echo(img,t)
 for (x,y),s in zip(ally_points,allies):shadow(img,x,y,30,113);person(img,ally_art[s],x,y,84)
 for target,s in zip(targets,enemies):shadow(img,target['x'],target['y'],30,113);person(img,enemy_art[s],target['x'],target['y'],87,True)
 shadow(img,home['x'],home['y'],37,115);source_body(img,t,home['x'],home['y'])
 if amt>0:
  for j,p in enumerate(pieces):
   d=t-p['t'];x,y=p['x'],p['y']
   if 0<=d<1100:
    q=sm(d/640);a=env(d,30,430,1100)
    asset(img,'vfx-ka-dust',int(d/80)+2,x,y+11,155+74*q,50+18*q,0,a*.45);shards(img,t,p,j,True)
  asset(img,'vfx-ka-dust',int(t/105)+2,39,830,190,105,-.2,amt*.50)
 head=Image.new('RGBA',(W,108),(11,24,22,237));img.alpha_composite(head,(0,0));d=ImageDraw.Draw(img)
 d.text((W/2,23),'KHẮC ẤN LÃO TƯỢNG',font=font(24,True),anchor='mm',fill=(222,234,206,255))
 d.text((W/2,57),'TUYỆT KỸ KHẮC · THIÊN NGỌC TRẤN',font=font(17,True),anchor='mm',fill=(135,210,170,255))
 d.text((W/2,88),'DEMO VFX • CHƯA TÍCH HỢP VÀO GAME',font=font(12,True),anchor='mm',fill=(223,225,206,255))
 foot=Image.new('RGBA',(W,61),(11,24,22,237));img.alpha_composite(foot,(0,H-61));d=ImageDraw.Draw(img)
 phase='Tụ ngọc · Khắc ấn' if t<REL else 'Ấn ngọc giáng xuống' if t<HIT else 'Ba đợt ấn · Từ hàng trên xuống' if t<3900 else 'Dấu ấn đỏ · Dư chấn'
 d.text((W/2,H-31),phase,font=font(18,True),anchor='mm',fill=(185,230,192,255))
 return img.convert('RGB')
for t in [0,1950,2680,3000,3222,3350,3402,3560,3582,3770,4050,4720]:
 frame(t).save(OUT/('concept-%04d.jpg'%t),'JPEG',quality=93)
if not args.frames_only:
 tmp=OUT/'concept-silent.mp4';out=OUT/'Khac-An-DEMO-VFX.mp4'
 proc=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-an','-c:v','libx264','-preset','medium','-crf','21','-pix_fmt','yuv420p','-movflags','+faststart',str(tmp)],stdin=subprocess.PIPE)
 for i in range(N):proc.stdin.write(frame(i*1000/FPS).tobytes())
 proc.stdin.close();assert proc.wait()==0
 cues=[]
 for cue in act['sfx']:
  t=(act['release'] if cue['at']=='release' else act['hits'][cue.get('hit',0)])-cue.get('lead',0);cues.append((t,cue['cue']))
 assert sorted(t for t,c in cues)==[2822,3170,3222]
 command=['ffmpeg','-v','error','-y','-i',str(tmp)];fil=[];maps=[]
 for j,(ms,cue) in enumerate(cues):
  path=ROOT/'assets/audio/sfx/khac-an-lao-tuong'/(cue.removeprefix('khac-an-lao-tuong-')+'.wav');assert path.exists()
  command+=['-i',str(path)];fil.append(f'[{j+1}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,adelay={ms}|{ms}[a{j}]');maps.append(f'[a{j}]')
 fil.append(''.join(maps)+f'amix=inputs={len(maps)}:normalize=0,volume=-3dB,alimiter=limit=0.79,apad[a]')
 subprocess.run(command+['-filter_complex',';'.join(fil),'-map','0:v','-map','[a]','-c:v','copy','-c:a','aac','-b:a','128k','-t',str(DUR),'-movflags','+faststart',str(out)],check=True);tmp.unlink()
 if out.stat().st_size>4_700_000:
  p=OUT/'bounded.mp4';subprocess.run(['ffmpeg','-v','error','-y','-i',str(out),'-c:v','libx264','-b:v','3300k','-maxrate','3400k','-bufsize','6800k','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-movflags','+faststart',str(p)],check=True);p.replace(out)
 subprocess.run(['ffmpeg','-v','error','-i',str(out),'-f','null','-'],check=True)
 print('VIDEO',out,out.stat().st_size,hashlib.sha256(out.read_bytes()).hexdigest())
print('CONCEPT COMPLETE',OUT)
