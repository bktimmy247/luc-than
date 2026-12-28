#!/usr/bin/env python3
"""Standalone Tỏa Liên Tù Nữ forged iron chain visual study. No fake HP/status/damage.
The native fork planner is reproduced on an illustrative six-target layout.
"""
from pathlib import Path
import argparse,os,importlib.util,json,math,random,subprocess,io,hashlib
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import numpy as np
P=argparse.ArgumentParser();P.add_argument('--root',required=True);P.add_argument('--out',required=True);P.add_argument('--frames-only',action='store_true');args=P.parse_args()
ROOT=Path(args.root).resolve();OUT=Path(args.out).resolve();OUT.mkdir(parents=True,exist_ok=True)
os.environ['TOALIEN_REPO_ROOT']=str(ROOT)
spec=importlib.util.spec_from_file_location('chain_art',Path(__file__).with_name('build-toa-lien-chain-review.py'));mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
art,_=mod.bake();artdir=OUT/'assets';artdir.mkdir(exist_ok=True)
for meta,raw in art.values():(artdir/meta['file']).write_bytes(raw)
(artdir/'provenance-concept.json').write_text(json.dumps({k:m for k,(m,_) in art.items()},ensure_ascii=False,indent=2),encoding='utf-8')
HERO=ROOT/'assets/characters/toa-lien-tu-nu';hero=json.loads((HERO/'hero.json').read_text());act=hero['battle']['actions']['ultimate'];stage=act['area']['stageVariant']
assert act['release']==1260 and act['hits']==[1660] and act['vfxEnd']==3420 and act['recovery']==4032
assert act['area']['stage']['impactFrame']==15 and stage['kind']=='fork'
W,H=540,960;FPS=45;DUR=5.1;N=round(DUR*FPS);HIT=1660;REL=1260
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
body,bmeta=actor_cells('toa-lien-tu-nu','ultimate');idle,imeta=actor_cells('toa-lien-tu-nu','idle')
enemies=['thiet-thi-ma-quan','khiet-dan','hoa-tinh-lan','tieu-linh','khaos','thiet-phien-ke-nu'];enemy_art={s:actor_cells(s,'idle')[0][0] for s in enemies}
allies=['nguyet-diep','lang-nguyet'];ally_art={s:actor_cells(s,'idle')[0][0] for s in allies}
targets=[{'id':'target-'+str(i+1),'x':x,'y':y} for i,(x,y) in enumerate([(322,393),(437,393),(322,575),(437,575),(322,751),(437,751)])]
ally_points=[(118,393),(118,751)];home={'x':136,'y':580};bh=108

# Exact native base chain chooses nearest by Euclidean distance; fork continuation ranks y*1.6.
first=min(targets,key=lambda q:math.hypot(q['x']-home['x'],q['y']-home['y']))
def dist(p,q):return math.hypot(p['x']-q['x'],(p['y']-q['y'])*1.6)
room=act['vfxEnd']-HIT-320;step=max(60,min(190,room/3));left=[q for q in targets if q is not first];level=[first];L=1
first['t']=HIT;pieces=[first];links=[{'a':home,'b':first,'t':HIT,'start':REL}]
while left:
 nxt=[];j=0
 for p in level:
  for b in range(2):
   if not left:break
   left.sort(key=lambda c:dist(c,p));c=left.pop(0);at=round(HIT+L*step+j*30*1.4);j+=1
   c['t']=at;nxt.append(c);pieces.append(c);links.append({'a':p,'b':c,'t':at,'start':max(p['t'],at-280)})
 level=nxt;L+=1
assert len(pieces)==len({p['id'] for p in pieces})==6 and [p['t'] for p in pieces]==[1660,1850,1892,2040,2082,2124]
(OUT/'review-plan.json').write_text(json.dumps({'scope':'Standalone illustrative fork, no damage/HP/status','release':REL,'sourceHitIndex0':HIT,'targets':pieces,'links':links},ensure_ascii=False,indent=2),encoding='utf-8')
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


def physical_chain(dst,A,B,p,alpha=1,weight=1,sag=22,t=0,j=0):
 # Follow an arcing heavy chain. Near full extension the sag disappears and the links stop at B.
 ax,ay=A;bx,by=B
 dx,dy=bx-ax,by-ay;length=math.hypot(dx,dy)
 N=max(4,round(length/(27*weight)));q=clamp(p,0,1);p1=.25*q+.75*q*q
 # Draw only the line already paid out. Front acceleration is kept in the actual geometric endpoint.
 def at(u):
  ss=sag*(1-.66*q);w=7*math.sin(t*.018+j)*math.sin(u*math.pi)
  return ax+dx*u,ay+dy*u+math.sin(u*math.pi)*(ss+w)
 for k in range(N+1):
  u=k/N
  if u>p1+.001:break
  x,y=at(u);xx,yy=at(min(1,u+.04))
  ang=math.atan2(yy-y,xx-x) if u<1 else math.atan2(dy,dx)
  ww=48*weight;hh=ww*.72
  # Chain link alternation with in-plane and edge-on orientation; lengths overlap physically.
  asset(dst,'vfx-tl-link',(k%2)+(3 if (j+k)%3==0 else 0),x+2,y+3,ww,hh,ang,alpha*.50)
  asset(dst,'vfx-tl-link',(k%2)+(3 if (j+k)%3==0 else 0),x,y,ww,hh,ang,alpha)
 # Final moving link always at the advancing end (steel object, no lightning point).
 if p1<.995:
  x,y=at(p1);xx,yy=at(min(1,p1+.04));ang=math.atan2(yy-y,xx-x)
  asset(dst,'vfx-tl-link',2,x,y,50*weight,36*weight,ang,alpha)
def branch(dst,t,l,j):
 d=t-l['t'];travel=l['t']-l['start']
 if d<-travel or d>=1160:return
 a=l['a'];b=l['b'];A=(a['x']+(15 if j==0 else 0),a['y']-47);B=(b['x'],b['y']-47)
 if d<0:
  q=clamp((d+travel)/max(1,travel),0,1);al=sm(q/.18);weight=1.13 if j==0 else .92
  # Real material appears along the paid-out trajectory, and a dim moving dust front follows.
  px=lerp(A[0],B[0],q*q);py=lerp(A[1],B[1],q*q)
  asset(dst,'vfx-tl-smoke',int(t/80),px,py,130*weight,65*weight,0,al*.65)
  physical_chain(dst,A,B,q,al*.96,weight,32,t,j)
 else:
  # Tension, sharp recoil at true hit, then drop and slacken (cosmetic only).
  al=1-sm((d-470)/690);z=math.exp(-d/130)*math.sin(d*.035);sag=10+20*sm(d/550)+z*8
  physical_chain(dst,A,B,1,al*.98,1.13 if j==0 else .92,sag,t,j)
def lock_vfx(dst,t,p,j):
 d=t-p['t'];x,y=p['x'],p['y'];heroic=1.21 if j==0 else .94+(y/751)*.10
 if d<-140 or d>1450:return
 size=94*heroic
 if d<0:
  q=sm((d+140)/140);asset(dst,'vfx-tl-smoke',int((d+140)/60),x,y-62,160*heroic,128*heroic,0,q*.65)
  asset(dst,'vfx-tl-lock',0,x,y-61,size*(.72+.28*q),None,-.1*(1-q),q*.91)
  return
 a=1-sm((d-460)/700);q=sm(d/400)
 asset(dst,'vfx-tl-smoke',int(d/80),x,y-42,198*heroic,132*heroic,0,a*.87)
 # Burst is original lock fracture atlas. Layer behind the mask, to keep target face visible.
 asset(dst,'vfx-tl-burst',min(7,int(d/90)),x,y-54,179*heroic,155*heroic,0,env(d,18,520,1050)*.67)
 if d<410:
  # One solid original lock at contact, then the shackle opens and splits (no second damage).
  al=1-sm((d-180)/230);s=1+.06*math.exp(-d/90)*math.sin(d*.045)
  asset(dst,'vfx-tl-lock',0,x,y-63,size*s,None,0,al*.97)
 if d>=350:
  af=1-sm((d-950)/500);asset(dst,'vfx-tl-foot',int(d/60),x,y+4,110*heroic,42*heroic,0,af*.9)
def foot_chain(dst,t,p,j,front):
 # Original lingering purple chain motif made dimensional: half loop behind boots, half at the floor foreground.
 d=t-p['t']-350
 if not 0<=d<1800:return
 a=sm(d/90)*(1-sm((d-1050)/750))*.94;rad=54+6*(p['y']/751);ry=18
 for k in range(12):
  th=math.tau*k/12
  if (math.sin(th)>=0)!=front:continue
  x=p['x']+rad*math.cos(th);y=p['y']+3+ry*math.sin(th)
  ang=math.atan2(ry*math.cos(th),-rad*math.sin(th))
  asset(dst,'vfx-tl-link',k%2,x,y,28,20,ang,a)
def splinters(dst,t,p,j,front):
 d=t-p['t'];x,y=p['x'],p['y'];w=85 if j==0 else 69
 if not 0<=d<900:return
 for k in range(18 if front else 23):
  R=random.Random(920+j*150+k+700*int(front));lag=R.uniform(0,75);life=R.uniform(450,880)
  if not 0<=d-lag<life:continue
  q=(d-lag)/life;th=R.random()*math.tau;rad=w*(.14+.91*q)*R.uniform(.3,1.35);xx=x+math.cos(th)*rad;yy=y+math.sin(th)*rad*.28-(28+R.random()*93)*math.sin(q*math.pi)
  if not 8<xx<W-8 or not 120<yy<873:continue
  if front and yy<y-34:continue
  sz=(7+R.random()*17)*(1.12 if front else .90);a=(1-sm((q-.45)/.55))*.92
  if k%5==0:asset(dst,'vfx-tl-link',2,xx,yy,sz*2.1,sz*1.2,th+q*9,a)
  else:asset(dst,'vfx-tl-fragment',k%8,xx,yy,sz,sz,th+q*7,a)
def frame(t):
 img=bg.copy();amt=env(t-160,970,2450,3550);img.alpha_composite(Image.new('RGBA',(W,H),(31,9,15,round(167*amt))))
 if amt>0:
  for j,(xx,yy,ww) in enumerate([(24,270,290),(430,225,320),(287,401,350),(62,615,277),(468,702,290)]):
   asset(img,'vfx-tl-smoke',int(t/89)+j,xx+21*math.sin(t*.002+j),yy,ww,ww*.76,.1*(-1 if j%2 else 1),amt*(.78 if j<3 else .48))
  # Before native release, the prison chains tighten on caster and snap apart as the original body animation frees itself.
  charge=env(t-360,430,620,970)
  if charge>0:
   q=sm((t-360)/900);x=home['x'];y=home['y']-43
   for k,A in enumerate([(-46,260),(-54,855),(555,147),(558,878)]):
    physical_chain(img,A,(x,y),1,charge*.83,1.05,32*(1-q),t,k)
   asset(img,'vfx-tl-lock',0,x,y,108+30*q,None,.04*math.sin(t*.01),charge*.67)
  # The prison shackles break outward at release: individual actual iron link pieces fly away, no target events.
  br=t-(REL-65)
  if 0<=br<560:
   for k in range(15):
    R=random.Random(9300+k);p=clamp((br-R.uniform(0,50))/(440+R.uniform(0,120)),0,1);ang=R.uniform(0,math.tau);r=(34+122*p)*R.uniform(.55,1.2);xx=home['x']+math.cos(ang)*r;yy=home['y']-43+math.sin(ang)*r*.79-43*math.sin(p*math.pi);a=(1-sm((p-.42)/.58))*.92
    asset(img,'vfx-tl-link',k%3,xx,yy,24+R.uniform(0,14),20,ang+p*7,a)
  # Existing owner three-row basic sweep, never a new event. Original painted chain serves as low-energy red trace.
  for j,y in enumerate([393,575,751]):
   d=t-(1150+j*35)
   if 0<=d<415:
    q=clamp(d/415,0,1);a=env(d,40,280,415);xx=lerp(home['x'],485,.18*q+.82*q*q)
    asset(img,'vfx-tl-sweep',min(3,int(q*4)),xx,y-36,181+50*q,80,0,a*.76)
  for j,l in enumerate(links):branch(img,t,l,j)
  for j,p in enumerate(pieces):lock_vfx(img,t,p,j);splinters(img,t,p,j,False);foot_chain(img,t,p,j,False)
 for (x,y),s in zip(ally_points,allies):shadow(img,x,y,30,113);person(img,ally_art[s],x,y,84)
 for target,s in zip(targets,enemies):shadow(img,target['x'],target['y'],30,113);person(img,enemy_art[s],target['x'],target['y'],87,True)
 shadow(img,home['x'],home['y'],37,115);source_body(img,t,home['x'],home['y'])
 if amt>0:
  for j,p in enumerate(pieces):
   d=t-p['t'];x,y=p['x'],p['y'];foot_chain(img,t,p,j,True)
   if 0<=d<900:
    q=sm(d/640);a=env(d,24,330,900)
    asset(img,'vfx-tl-smoke',int(d/80)+2,x,y+9,126+50*q,42+16*q,0,a*.38);splinters(img,t,p,j,True)
  asset(img,'vfx-tl-smoke',int(t/105)+2,37,828,180,108,-.18,amt*.51)
 head=Image.new('RGBA',(W,108),(27,11,17,237));img.alpha_composite(head,(0,0));d=ImageDraw.Draw(img)
 d.text((W/2,23),'TỎA LIÊN TÙ NỮ',font=font(24,True),anchor='mm',fill=(239,218,220,255))
 d.text((W/2,57),'TUYỆT KỸ TỎA · ĐOẠN XIỀNG PHÂN MẠCH',font=font(16,True),anchor='mm',fill=(213,145,153,255))
 d.text((W/2,88),'DEMO VFX • CHƯA TÍCH HỢP VÀO GAME',font=font(12,True),anchor='mm',fill=(231,212,215,255))
 foot=Image.new('RGBA',(W,61),(27,11,17,237));img.alpha_composite(foot,(0,H-61));d=ImageDraw.Draw(img)
 phase='Xiềng siết · Phá ngục' if t<REL else 'Xích thép vút tới' if t<HIT else 'Hai nhánh xích · Khóa vỡ' if t<2650 else 'Vòng xích tàn dưới chân'
 d.text((W/2,H-31),phase,font=font(18,True),anchor='mm',fill=(235,184,186,255))
 return img.convert('RGB')
for t in [0,420,1000,1300,1515,1660,1860,1892,2082,2220,2500,3020,3850]:
 frame(t).save(OUT/('concept-%04d.jpg'%t),'JPEG',quality=93)
if not args.frames_only:
 tmp=OUT/'concept-silent.mp4';out=OUT/'Toa-Lien-DEMO-VFX.mp4'
 proc=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-an','-c:v','libx264','-preset','medium','-crf','21','-pix_fmt','yuv420p','-movflags','+faststart',str(tmp)],stdin=subprocess.PIPE)
 for i in range(N):proc.stdin.write(frame(i*1000/FPS).tobytes())
 proc.stdin.close();assert proc.wait()==0
 cues=[]
 for cue in act['sfx']:
  t=(act['release'] if cue['at']=='release' else act['hits'][cue.get('hit',0)])-cue.get('lead',0);cues.append((t,cue['cue']))
 assert sorted(t for t,c in cues)==[1260,1260,1660]
 command=['ffmpeg','-v','error','-y','-i',str(tmp)];fil=[];maps=[]
 for j,(ms,cue) in enumerate(cues):
  path=ROOT/'assets/audio/sfx/toa-lien-tu-nu'/(cue.removeprefix('toa-lien-tu-nu-')+'.wav');assert path.exists()
  command+=['-i',str(path)];fil.append(f'[{j+1}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,adelay={ms}|{ms}[a{j}]');maps.append(f'[a{j}]')
 fil.append(''.join(maps)+f'amix=inputs={len(maps)}:normalize=0,volume=-3dB,alimiter=limit=0.79,apad[a]')
 subprocess.run(command+['-filter_complex',';'.join(fil),'-map','0:v','-map','[a]','-c:v','copy','-c:a','aac','-b:a','128k','-t',str(DUR),'-movflags','+faststart',str(out)],check=True);tmp.unlink()
 if out.stat().st_size>4_700_000:
  p=OUT/'bounded.mp4';subprocess.run(['ffmpeg','-v','error','-y','-i',str(out),'-c:v','libx264','-b:v','3300k','-maxrate','3400k','-bufsize','6800k','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-movflags','+faststart',str(p)],check=True);p.replace(out)
 subprocess.run(['ffmpeg','-v','error','-i',str(out),'-f','null','-'],check=True)
 print('VIDEO',out,out.stat().st_size,hashlib.sha256(out.read_bytes()).hexdigest())
print('CONCEPT COMPLETE',OUT)
