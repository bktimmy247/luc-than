#!/usr/bin/env python3
"""Standalone Bách Nhãn Đồng Nhân bronzework eye VFX review, not native combat footage.
No fake HP, crit, execution or status. Uses exact original owner source art and SFX only.
"""
from pathlib import Path
import argparse,os,importlib.util,json,math,random,subprocess,io,hashlib
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import numpy as np
P=argparse.ArgumentParser();P.add_argument('--root',required=True);P.add_argument('--out',required=True);P.add_argument('--frames-only',action='store_true');args=P.parse_args()
ROOT=Path(args.root).resolve();OUT=Path(args.out).resolve();OUT.mkdir(parents=True,exist_ok=True)
os.environ['BACHNHAN_REPO_ROOT']=str(ROOT)
spec=importlib.util.spec_from_file_location('eye_art',Path(__file__).with_name('build-bach-nhan-eye-review.py'));mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
art,_=mod.bake();artdir=OUT/'assets';artdir.mkdir(exist_ok=True)
for meta,raw in art.values():(artdir/meta['file']).write_bytes(raw)
(artdir/'provenance-concept.json').write_text(json.dumps({k:m for k,(m,_) in art.items()},ensure_ascii=False,indent=2),encoding='utf-8')
HERO=ROOT/'assets/characters/bach-nhan-dong-nhan';hero=json.loads((HERO/'hero.json').read_text());act=hero['battle']['actions']['ultimate']
assert act['release']==2290 and act['hits']==[2690] and act['vfxEnd']==4032 and act['recovery']==4032
assert act['area']['stage']['impactFrame']==13 and act['area']['stageVariant']['kind']=='gaze' and act['cinematic']['backdrop']['theme']=='eyes'
W,H=540,960;FPS=45;DUR=5.0;N=round(DUR*FPS);HIT=2690;REL=2290
fontpath='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';boldpath='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def font(sz,b=False):return ImageFont.truetype(boldpath if b else fontpath,sz)
def sm(x):x=max(0,min(1,x));return x*x*(3-2*x)
def env(d,on,off,end):return sm(d/on)*(1-sm((d-off)/(end-off)))
def clamp(x,a,b):return max(a,min(b,x))
def lerp(a,b,t):return a+(b-a)*t
bg=Image.open(ROOT/'assets/battle/backgrounds-v1/12-den-vu-loi.png').convert('RGB')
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
body,bmeta=actor_cells('bach-nhan-dong-nhan','ultimate');idle,imeta=actor_cells('bach-nhan-dong-nhan','idle')
enemies=['thiet-thi-ma-quan','khiet-dan','hoa-tinh-lan','tieu-linh','khaos','thiet-phien-ke-nu'];enemy_art={s:actor_cells(s,'idle')[0][0] for s in enemies}
allies=['nguyet-diep','lang-nguyet'];ally_art={s:actor_cells(s,'idle')[0][0] for s in allies}
target_points=[(326,394),(430,394),(326,574),(432,574),(326,749),(430,749)]
ally_points=[(118,394),(118,751)];home=(130,580);focus=(362,574);main=(326,253)
# Deliberate perspective zones. Larger side eyes and tiny far eyes create a physical cathedral of gaze;
# target silhouettes remain sandwiched between rear and near-field layers.
eyes=[
 (77,180,64,.55),(163,170,66,.60),(258,147,51,.45),(414,171,68,.62),(486,174,75,.62),
 (54,270,92,.72),(486,285,91,.72),(58,390,113,.76),(482,402,107,.76),
 (216,325,72,.48),(454,352,62,.46),(177,442,67,.52),(482,530,102,.70),
 (58,609,108,.73),(220,665,68,.47),(475,688,82,.58),(56,800,105,.71),(484,809,100,.75),
 (204,207,44,.35),(471,225,42,.35),(95,510,50,.34),(313,705,59,.42),(218,850,65,.46),
]
def sprite(dst,im,x,y,ww,hh=None,angle=0,alpha=1,flip=False):
 if alpha<=.003 or ww<2:return
 if flip:im=im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
 if hh is None:hh=ww*im.height/im.width
 im=im.resize((max(1,round(ww)),max(1,round(hh))),Image.Resampling.BICUBIC)
 if angle:im=im.rotate(-angle*180/math.pi,Image.Resampling.BICUBIC,expand=True)
 if alpha<.999:im.putalpha(im.getchannel('A').point(lambda p:int(p*clamp(alpha,0,1))))
 dst.alpha_composite(im,(round(x-im.width/2),round(y-im.height/2)))
def asset(dst,key,i,x,y,w,h=None,ang=0,a=1,flip=False):sprite(dst,cells[key][int(i)%len(cells[key])],x,y,w,h,ang,a,flip)
def floor_relic(dst,x,y,w,h,angle,a):
 # Rotate the original circular source glyph BEFORE projecting it onto the floor plane.
 im=cells['vfx-bn-relic'][0].rotate(-angle*180/math.pi,Image.Resampling.BICUBIC,expand=False)
 sprite(dst,im,x,y,w,h,0,a)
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
 s=118/m['body'];im=im.resize((round(im.width*s),round(im.height*s)),Image.Resampling.LANCZOS)
 left=round(x-m['pivot']*s);top=round(y-m['foot']*s);bbox=im.getbbox()
 if bbox and left+bbox[0]<14:left+=14-(left+bbox[0])
 if bbox and left+bbox[2]>W-14:left-=left+bbox[2]-(W-14)
 dst.alpha_composite(im,(left,top))
def shadow(dst,x,y,r,a=125):
 o=Image.new('RGBA',(round(r*2.5),round(r*.8)));d=ImageDraw.Draw(o);d.ellipse((3,3,o.width-4,o.height-4),fill=(9,7,10,a));o=o.filter(ImageFilter.GaussianBlur(4));dst.alpha_composite(o,(round(x-o.width/2),round(y-o.height/2)))
def thread(dst,x0,y0,x1,y1,phase,a,size=18):
 dx=x1-x0;dy=y1-y0;L=math.hypot(dx,dy)
 if L<8:return
 asset(dst,'vfx-bn-gaze',int(phase/76),x0+dx*.5,y0+dy*.5,L,size,math.atan2(dy,dx),a)
def eye_layer(dst,t,amount,main_xy,near=False):
 # Source eyelids open in staggered waves. Smaller eyes are carved bronze replicas of the actual iris, no vector eyes.
 for j,(x,y,w,z) in enumerate(eyes):
  foreground=j in [8,13,16,17]
  if foreground!=near:continue
  R=random.Random(j+741);delay=(j%7)*53+(j//7)*42;op=sm((t-1630-delay)/460)
  ease=1-sm((t-3500-R.random()*210)/570)
  if op<=.003 or ease<=.003:continue
  blink=max(0,math.sin(t*.003+j*1.9)-.978)*40 if t<REL else 0
  openv=clamp(op-min(1,blink),0,1)*ease
  idx=min(6,round(openv*6)) if ease>.4 else 7
  pulse=math.exp(-max(0,t-HIT)/240)*(t>=HIT)
  xx=x+5*math.sin(t*.0015+j*.9);yy=y+7*math.sin(t*.0018+j*1.3)
  ang=(.11 if x<main_xy[0] else -.11)+.025*math.sin(t*.002+j)
  a=amount*op*ease*z*(.72+.25*pulse)
  # Soft, warm halo in real mist over the dark background preserves the eye's sculpted materials.
  if not near:asset(dst,'vfx-bn-cloud',int(t/115)+j,xx,yy,w*1.48,w*.86,ang,a*.28)
  asset(dst,'vfx-bn-small-eye',idx,xx,yy,w*(.8+.2*op+.08*pulse),w*.57,ang,a,flip=x>main_xy[0])
  if not near and 2040<t<HIT:
   pull=env(t-2040,350,580,650)
   if pull>0 and j%2==0:
    u=sm((t-2040)/650);sx=lerp(xx,main_xy[0],u*.30);sy=lerp(yy,main_xy[1],u*.30)
    thread(dst,sx,sy,main_xy[0],main_xy[1],t+j*37,pull*a*.53,12+z*12)
def frame(t):
 img=bg.copy();amt=env(t-1390,720,2200,2910);openv=sm((t-1670)/630);settle=sm((t-3510)/520);hit=t-HIT
 # Dark blue-black stone and copper-purple mist. Keep roof and lamp texture visible instead of a blank void.
 img.alpha_composite(Image.new('RGBA',(W,H),(23,16,36,round(171*amt))))
 if amt>.002:
  mx=main[0]+7*math.sin(t*.0018);my=main[1]-12*sm((t-1700)/600)
  # Layered smoke cavity, backlight catches bronze eye rims.
  for j,(x,y,w) in enumerate([(145,220,330),(429,245,355),(210,455,375),(415,565,340),(98,718,290),(472,792,300)]):
   drift=30*math.sin(t*.0017+j*1.45);asset(img,'vfx-bn-cloud',int(t/96)+j,x+drift,y+12*math.cos(t*.0018+j),w,w*.70,(-1 if j%2 else 1)*.14,amt*(.88 if j<3 else .62))
  eye_layer(img,t,amt,(mx,my),False)
  # Real owner's engraved ring is rotated behind the actual mechanical eyelid, not a flat line icon.
  if openv>.005:
   spin=t*.00067;ringw=230+145*openv;asset(img,'vfx-bn-relic',0,mx,my,ringw,ringw,spin,amt*.34*(1-settle))
   asset(img,'vfx-bn-relic',0,mx,my,ringw*.73,ringw*.75,-spin*.72,amt*.29*(1-settle))
  # Floor focus under opponent formation; reflection on original wet stone.
  g=sm((t-1900)/500)*(1-sm((t-3610)/560));p=sm((t-HIT)/490)
  if g>0:
   rw=210+140*g+96*p;floor_relic(img,focus[0]-25,focus[1]+27,rw,rw*.42,t*.0005,g*.62)
   asset(img,'vfx-bn-reflection',int((t-1900)/130),focus[0]-25,focus[1]+35,rw*1.12,rw*.48,0,g*.64)
   for i,(x,y) in enumerate(target_points):
    q=sm((t-2150-i*28)/280)
    if q>0:floor_relic(img,x,y+6,70+12*q,28+5*q,-t*.0006+i,q*g*.27)
  # Original source eye opens, focuses with a dark pupil, and strikes only at 2690. One main eye,
  # its real gear/lid texture and source iris retain a stable apparent size through the native contact.
  if openv>.005 and settle<.999:
   if t<HIT:idx=min(11,int(clamp((t-1670)/(HIT-1670),0,1)*12))
   else:idx=min(len(mod.MAIN_FRAMES)-1,12+int(hit/90))
   w=215+210*openv+12*math.exp(-max(0,hit)/240)*(hit>=0)
   # Metallic main sculpture above the field; target bodies are in front of the eye.
   asset(img,'vfx-bn-main-eye',idx,mx,my,w,w*.63,math.sin(t*.0016)*.035,amt*(1-settle)*.98)
  # Gathering threads fall from the original iris to the focus point without indicating separate hits.
  q=env(t-REL,265,340,400)
  if q>0:
   for j in range(3):
    sx=mx+(j-1)*28;sy=my+50
    thread(img,sx,sy,focus[0]-25,focus[1]-20,t+j*70,q*amt*(.69 if j==1 else .40),19+j*8)
  # One actual source vertical strike, lower source crop aligned with iris and projected floor.
  if 0<=hit<1080:
   p=sm(hit/470);ia=env(hit,35,420,1050);iw=340+72*p;ih=252+46*p
   fx=focus[0]-22;fy=focus[1]-ih*.49
   asset(img,'vfx-bn-impact',min(9,int(hit/100)),fx,fy,iw,ih,0,ia*.96)
   for s in [-1,1]:
    asset(img,'vfx-bn-cloud',int((hit+s*45)/92),fx+s*(70+75*p),focus[1]-45-78*p,255+140*p,192+70*p,s*.16,ia*.88)
  # Shields/crit/status are deliberately not drawn; actual characters are only source image scale reference.
 for (x,y),s in zip(ally_points,allies):shadow(img,x,y,30,113);person(img,ally_art[s],x,y,84)
 for (x,y),s in zip(target_points,enemies):shadow(img,x,y,30,113);person(img,enemy_art[s],x,y,87,True)
 shadow(img,home[0],home[1],38,125);source_body(img,t,home[0],home[1])
 if amt>.002:
  eye_layer(img,t,amt,(main[0],main[1]),True)
  # Foreground flecks and reflected impact: no additional eye hits or status.
  if 0<=hit<1150:
   p=sm(hit/780);a=env(hit,45,420,1120)
   for j in range(34):
    R=random.Random(j+1019);lag=R.random()*115;z=clamp((hit-lag)/(570+R.random()*390),0,1)
    if hit<lag or z>=1:continue
    ang=R.random()*math.tau;rad=(55+R.random()*245)*sm(z)
    x=focus[0]-28+math.cos(ang)*rad;y=focus[1]+math.sin(ang)*rad*.53-(35+R.random()*130)*math.sin(z*math.pi)
    if not 8<x<W-8 or not 120<y<875:continue
    sz=8+R.random()*23;asset(img,'vfx-bn-shard',j%6,x,y,sz,sz,ang+z*6,a*(1-sm((z-.67)/.33))*.95)
   asset(img,'vfx-bn-reflection',min(5,int(hit/145)),focus[0]-30,focus[1]+65,270+230*p,(270+230*p)*.31,0,env(hit,50,390,850)*.67)
   for x,y in target_points:
    q=sm(hit/370);asset(img,'vfx-bn-reflection',min(5,int(hit/145)),x,y+10,75+46*q,31+20*q,0,a*.40)
  # Low smoke drift at near edges only, faces remain clear.
  asset(img,'vfx-bn-cloud',int(t/110)+1,35,820,180,109,-.22,amt*.49)
  asset(img,'vfx-bn-cloud',int(t/110)+3,506,840,196,118,.21,amt*.53)
 head=Image.new('RGBA',(W,108),(17,12,12,233));img.alpha_composite(head,(0,0));d=ImageDraw.Draw(img)
 d.text((W/2,23),'BÁCH NHÃN ĐỒNG NHÂN',font=font(22,True),anchor='mm',fill=(244,219,163,255))
 d.text((W/2,57),'TUYỆT KỸ BÁCH · VẠN NHÃN KHAI',font=font(17,True),anchor='mm',fill=(228,180,97,255))
 d.text((W/2,88),'DEMO VFX • CHƯA TÍCH HỢP VÀO GAME',font=font(12,True),anchor='mm',fill=(223,210,184,255))
 foot=Image.new('RGBA',(W,61),(17,12,12,233));img.alpha_composite(foot,(0,H-61));d=ImageDraw.Draw(img)
 phase='Đồng nhân tụ khí' if t<1690 else 'Bách nhãn mở mắt' if t<2290 else 'Vạn nhãn tụ điểm' if t<2690 else 'Kim đồng giáng quang' if t<3150 else 'Dư âm khép mắt'
 d.text((W/2,H-31),phase,font=font(18,True),anchor='mm',fill=(240,211,153,255))
 return img.convert('RGB')
for t in [0,1500,1900,2290,2520,2740,2920,3380,4010]:
 frame(t).save(OUT/('concept-%04d.jpg'%t),'JPEG',quality=93)
if not args.frames_only:
 tmp=OUT/'concept-silent.mp4';out=OUT/'Bach-Nhan-DEMO-VFX.mp4'
 proc=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-an','-c:v','libx264','-preset','medium','-crf','21','-pix_fmt','yuv420p','-movflags','+faststart',str(tmp)],stdin=subprocess.PIPE)
 for i in range(N):proc.stdin.write(frame(i*1000/FPS).tobytes())
 proc.stdin.close();assert proc.wait()==0
 cues=[]
 for cue in act['sfx']:
  t=(act['release'] if cue['at']=='release' else act['hits'][cue.get('hit',0)])-cue.get('lead',0);cues.append((t,cue['cue']))
 assert sorted(t for t,c in cues)==[2290,2290,2690]
 command=['ffmpeg','-v','error','-y','-i',str(tmp)];fil=[];maps=[]
 for j,(ms,cue) in enumerate(cues):
  path=ROOT/'assets/audio/sfx/bach-nhan-dong-nhan'/(cue.removeprefix('bach-nhan-dong-nhan-')+'.wav');assert path.exists()
  command+=['-i',str(path)];fil.append(f'[{j+1}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,adelay={ms}|{ms}[a{j}]');maps.append(f'[a{j}]')
 fil.append(''.join(maps)+f'amix=inputs={len(maps)}:normalize=0,volume=-3dB,alimiter=limit=0.79,apad[a]')
 subprocess.run(command+['-filter_complex',';'.join(fil),'-map','0:v','-map','[a]','-c:v','copy','-c:a','aac','-b:a','128k','-t',str(DUR),'-movflags','+faststart',str(out)],check=True);tmp.unlink()
 if out.stat().st_size>4_700_000:
  p=OUT/'bounded.mp4';subprocess.run(['ffmpeg','-v','error','-y','-i',str(out),'-c:v','libx264','-b:v','3000k','-maxrate','3100k','-bufsize','6200k','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-movflags','+faststart',str(p)],check=True);p.replace(out)
 subprocess.run(['ffmpeg','-v','error','-i',str(out),'-f','null','-'],check=True)
 print('VIDEO',out,out.stat().st_size,hashlib.sha256(out.read_bytes()).hexdigest())
print('CONCEPT COMPLETE',OUT)
