#!/usr/bin/env python3
"""Standalone Khô Lâu Chẩm Nữ dream-palace VFX review. No fake damage, status or actual battle claims.
Run with an authorized checkout and pre-existing Pillow/numpy/ffmpeg. No installation or game writes.
"""
from pathlib import Path
import argparse,os,importlib.util,json,math,random,subprocess,io,hashlib
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import numpy as np
P=argparse.ArgumentParser();P.add_argument('--root',required=True);P.add_argument('--out',required=True);P.add_argument('--frames-only',action='store_true');args=P.parse_args()
ROOT=Path(args.root).resolve();OUT=Path(args.out).resolve();OUT.mkdir(parents=True,exist_ok=True)
os.environ['KHOLAU_REPO_ROOT']=str(ROOT)
spec=importlib.util.spec_from_file_location('dream_art',Path(__file__).with_name('build-kho-lau-dream-review.py'));mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
art,_=mod.bake();artdir=OUT/'assets';artdir.mkdir(exist_ok=True)
for meta,raw in art.values():(artdir/meta['file']).write_bytes(raw)
(artdir/'provenance-concept.json').write_text(json.dumps({k:m for k,(m,_) in art.items()},ensure_ascii=False,indent=2),encoding='utf-8')
HERO=ROOT/'assets/characters/kho-lau-cham-nu';hero=json.loads((HERO/'hero.json').read_text());action=hero['battle']['actions']['ultimate'];stage=action['area']['stageVariant']
assert action['release']==2120 and action['hits']==[2520] and action['vfxEnd']==3029 and action['recovery']==3029 and stage['kind']=='pulse'
n=max(2,min(4,stage.get('n',3)));gap=min(stage.get('step',150),(action['hits'][0]-action['release']-60)/(n-1));BEATS=[round(action['hits'][0]-(n-1-i)*gap) for i in range(n)];assert BEATS==[2220,2370,2520]
W,H=540,960;FPS=45;DUR=4.2;N=round(DUR*FPS)
fontpath='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';boldpath='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def font(sz,b=False):return ImageFont.truetype(boldpath if b else fontpath,sz)
def sm(x):x=max(0,min(1,x));return x*x*(3-2*x)
def env(d,on,off,end):return sm(d/on)*(1-sm((d-off)/(end-off)))
def clamp(x,a,b):return max(a,min(b,x))
def lerp(a,b,t):return a+(b-a)*t
bg=Image.open(ROOT/'assets/battle/backgrounds-v1/15-tim-hoang-hon.png').convert('RGB')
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
body,bodymeta=actor_cells('kho-lau-cham-nu','ultimate');idle,idlemeta=actor_cells('kho-lau-cham-nu','idle')
enemies=['thiet-thi-ma-quan','khiet-dan','hoa-tinh-lan','tieu-linh','khaos','thiet-phien-ke-nu']
enemy_art={s:actor_cells(s,'idle')[0][0] for s in enemies}
ally_art={s:actor_cells(s,'idle')[0][0] for s in ['nguyet-diep','lang-nguyet']}
target_points=[(326,394),(430,394),(326,574),(432,574),(326,749),(430,749)]
ally_points=[(115,394),(115,751)];home=(160,580);cx,cy=(378,570)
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
 if t<0 or t>=action['recovery']:
  idx=int(max(0,t-action['recovery'])/96)%len(idle);im,m=idle[idx],idlemeta
 else:
  idx=min(len(body)-1,int(t/action['recovery']*len(body)));im,m=body[idx],bodymeta
 # The original source body's foot and pivot are retained in the standalone layout.
 s=116/m['body'];im=im.resize((round(im.width*s),round(im.height*s)),Image.Resampling.LANCZOS)
 left=round(x-m['pivot']*s);top=round(y-m['foot']*s)
 bbox=im.getbbox()
 if bbox and left+bbox[0]<14:left+=14-(left+bbox[0])
 if bbox and left+bbox[2]>W-14:left-=left+bbox[2]-(W-14)
 dst.alpha_composite(im,(left,top))
def shadow(dst,x,y,r,a=135):
 o=Image.new('RGBA',(round(r*2.5),round(r*.8)));d=ImageDraw.Draw(o);d.ellipse((3,3,o.width-4,o.height-4),fill=(12,6,17,a));o=o.filter(ImageFilter.GaussianBlur(4));dst.alpha_composite(o,(round(x-o.width/2),round(y-o.height/2)))
def ghost(im):
 a=im.getbbox();im=im.crop(a);z=np.asarray(im).astype(np.float32);lum=(z[:,:,0]*.25+z[:,:,1]*.5+z[:,:,2]*.25)/255
 z[:,:,:3]=np.stack((70+113*lum,54+87*lum,106+83*lum),-1);z[z[:,:,3]==0,:3]=0
 return Image.fromarray(z.astype(np.uint8),'RGBA')
dreamwoman=ghost(idle[0])
def petal_stream(dst,t,dream,front):
 # Deterministic petal orbits. Small rear flakes and larger near-field petals create real parallax; no status symbols.
 for j in range(28 if front else 36):
  R=random.Random(j+900+int(front)*900);start=1100+R.random()*1040;life=1400+R.random()*940
  d=t-start
  if d<0 or d>=life:continue
  p=d/life;theta=R.random()*math.tau+(1.2+p*4.8)*(-1 if j%2 else 1)
  rad=(58+R.random()*190)*(1-.25*sm((t-1700)/700)+.45*sm((t-2520)/620));x=cx-33+math.cos(theta)*rad
  y=cy-125+math.sin(theta)*rad*.82-(p-.35)*180
  size=(9+R.random()*15)*(1.0 if front else .58);a=dream*math.sin(p*math.pi)*(.9 if front else .60)
  if x<10 or x>W-10 or y<120 or y>870:continue
  asset(dst,'vfx-kl-petal',j%8,x,y,size,size*(.6+.35*math.sin(theta*1.6)**2),theta+p*2,a)
def pulse_layer(dst,t,front=False):
 for j,at in enumerate(BEATS):
  d=t-at
  if d<0 or d>(470 if j==2 else 265):continue
  dur=470 if j==2 else 265;p=clamp(d/dur,0,1);a=env(d,32,110 if j<2 else 210,dur)
  base=[128,215,325][j];ww=min(W*.92,base*(1+.52*sm(p)));yy=cy+20+15*j
  if not front:
   asset(dst,'vfx-kl-pulse',min(5,int(p*6)),cx-57,yy,ww,ww*.43,0,a*(.82+.05*j))
   # Original flower vortex moves inward and enlarges before the last actual hit.
   oi=min(8,round(1+j*2.6+p*2)) if j<2 else min(11,9+int(d/90))
   oy=cy-180+20*j;ow=base*(.87+sm(p)*.22);asset(dst,'vfx-kl-owner-orb',oi,cx-56,oy,ow,ow*.82,(-1 if j%2 else 1)*(.14+p*.24),a*(.85 if j<2 else .98))
  elif j==2:
   # Low foreground pressure wave after the unique contact, keep each target's face readable.
   asset(dst,'vfx-kl-pulse',min(5,int(p*6)),cx-46,cy+90,ww,ww*.27,0,a*.38)
   for x,y in target_points:
    asset(dst,'vfx-kl-pulse',min(5,int(p*6)),x,y+11,100+40*p,42+12*p,0,a*.62)
def frame(t):
 img=bg.copy();dream=env(t-1010,570,2070,2940);gather=sm((t-1000)/910);after=env(t-2520,55,540,1210)
 # Thick dream palace atmosphere, no white flash. Original environment remains visible.
 img.alpha_composite(Image.new('RGBA',(W,H),(31,15,48,round(185*dream))))
 if dream>0:
  # Back curtains sway in depth, using distinct drape shapes and overlaid edge highlights.
  k=int(t/130);left=-18+46*gather-20*after;right=W+18-46*gather+20*after
  asset(img,'vfx-kl-veil',k,left,380,220,665,.025*math.sin(t/320),dream*.78)
  asset(img,'vfx-kl-veil',k+2,right,380,220,665,-.028*math.sin(t/390),dream*.78,True)
  asset(img,'vfx-kl-veil',k+1,left+56,270,128,365,-.10,dream*.32)
  asset(img,'vfx-kl-veil',k+3,right-56,270,128,365,.10,dream*.32,True)
  # Deep back cloud wall and softer inner folds.
  for j,(x,y,s) in enumerate([(232,272,390),(438,302,350),(288,490,455),(182,658,310),(432,730,330)]):
   drift=24*math.sin(t*.002+j*1.9);asset(img,'vfx-kl-cloud',int(t/98)+j,x+drift,y+9*math.cos(t*.0018+j),s,s*.72,(-1 if j%2 else 1)*.14,dream*(.72 if j<3 else .48))
  # The heroine's real sleeping spirit on her own pillow, hazy but recognizable over the enemy group.
  gw=180+sm((t-1100)/850)*120;gy=295-25*math.sin(t*.0016)
  sprite(img,dreamwoman,270,gy,gw,gw*dreamwoman.height/dreamwoman.width,-.025*math.sin(t*.0022),dream*(.50-.18*after))
  # Real embroidered pillow crops drift in dream depth, rolling softly as echoes rather than projectiles.
  for j,(px,py,s) in enumerate([(179,443,96),(467,229,112),(449,680,87)]):
   offset=35*math.sin(t*.00165+j*2.04);asset(img,'vfx-kl-pillow',j%2,px+offset,py+18*math.cos(t*.002+j*1.4),s*(.82+.18*gather),s*.53,math.sin(t*.0017+j)*.18,dream*(.50-.16*after))
  # Central quiet swirl draws blossom flakes inward until release.
  if t<BEATS[0]:
   q=sm((t-1200)/850);asset(img,'vfx-kl-owner-orb',int((t-1200)/105),cx-64,cy-180,115+110*q,(115+110*q)*.82,t*.00030,dream*.75*q)
  petal_stream(img,t,dream,False)
  pulse_layer(img,t,False)
  # Original pink petal current is staged across the three enemy rows during source sweep 2050–2500.
  if 2030<=t<=2680:
   for j,y in enumerate([394,574,749]):
    local=t-(2050+j*80)
    if 0<=local<=440:
     q=sm(local/370);sx=home[0]+(cx-home[0])*q;al=env(local,80,280,440)
     asset(img,'vfx-kl-owner-lane',min(4,int(local/65)),sx,y-45,190+68*q,(190+68*q)*.43,0,al*.78)
 # Actual hero and source character images between rear and front layers, no fake combat HUD.
 for (x,y),(slug,im) in zip(ally_points,ally_art.items()):shadow(img,x,y,31,110);person(img,im,x,y,83)
 for (x,y),slug in zip(target_points,enemies):shadow(img,x,y,31,110);person(img,enemy_art[slug],x,y,86,True)
 shadow(img,home[0],home[1],38,95);source_body(img,t,home[0],home[1])
 if dream>0:
  pulse_layer(img,t,True)
  # Final single-contact burst uses the actual owner's flower aftermath; it spreads under the line of sight.
  d=t-BEATS[2]
  if 0<=d<1100:
   p=sm(d/780);a=env(d,45,520,1100);ww=min(W*.90,270+150*p)
   asset(img,'vfx-kl-owner-sweep',min(11,int(d/90)),cx-72,cy+44,ww,ww*.55,0,a*.84)
   for j,y in enumerate([394,574,749]):
    dl=d-j*30
    if 0<=dl<800:
     r=sm(dl/640);al=env(dl,60,300,800)
     asset(img,'vfx-kl-cloud',int(dl/90)+j,cx-18,y+5,193+88*r,(193+88*r)*.44,.10*(-1 if j%2 else 1),al*.48)
     asset(img,'vfx-kl-pulse',min(5,int(dl/130)),cx-18,y+14,157+64*r,(157+64*r)*.37,0,al*.48)
   # Rich foreground petal shower out of the last pulse. No fake status / sleep labels.
   for j in range(40):
    R=random.Random(j+749);lag=R.random()*115;z=clamp((d-lag)/(560+R.random()*420),0,1)
    if d<lag or z>=1:continue
    ang=R.random()*math.tau;rad=(55+R.random()*220)*sm(z)
    x=cx-48+math.cos(ang)*rad;y=cy-100+math.sin(ang)*rad*.8-80*math.sin(z*math.pi)
    if not 10<x<W-10 or not 120<y<870:continue
    sz=10+R.random()*20;asset(img,'vfx-kl-petal',j%8,x,y,sz,sz*(.7+.2*math.sin(z*4)),ang+z*5,a*(1-sm((z-.66)/.34))*.88)
  petal_stream(img,t,dream,True)
  # Near silk wisps occupy edges only and never hide target faces.
  asset(img,'vfx-kl-cloud',int(t/110)+2,38,828,180,135,-.22,dream*.55)
  asset(img,'vfx-kl-cloud',int(t/110)+4,510,842,195,115,.21,dream*.44)
 head=Image.new('RGBA',(W,109),(22,12,28,232));img.alpha_composite(head,(0,0));d=ImageDraw.Draw(img)
 d.text((W/2,24),'KHÔ LÂU CHẨM NỮ',font=font(23,True),anchor='mm',fill=(240,208,216,255))
 d.text((W/2,59),'TUYỆT KỸ KHÔ · MỘNG HOA',font=font(18,True),anchor='mm',fill=(226,180,198,255))
 d.text((W/2,89),'DEMO VFX • CHƯA TÍCH HỢP VÀO GAME',font=font(12,True),anchor='mm',fill=(220,209,223,255))
 foot=Image.new('RGBA',(W,61),(22,12,28,232));img.alpha_composite(foot,(0,H-61));d=ImageDraw.Draw(img)
 phase='Mở màn Mộng Cảnh' if t<2220 else 'Nhịp 1 · Hoa ru' if t<2370 else 'Nhịp 2 · Mộng sâu' if t<2520 else 'Nhịp 3 · Hoa mộng tràn sân' if t<2800 else 'Dư âm cánh hoa'
 d.text((W/2,H-31),phase,font=font(18,True),anchor='mm',fill=(239,204,218,255))
 return img.convert('RGB')
for t in [0,1500,2090,2270,2420,2580,2790,3330]:
 frame(t).save(OUT/('concept-%04d.jpg'%t),'JPEG',quality=93)
if not args.frames_only:
 tmp=OUT/'concept-silent.mp4';out=OUT/'Kho-Lau-DEMO-VFX.mp4'
 proc=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-an','-c:v','libx264','-preset','medium','-crf','21','-pix_fmt','yuv420p','-movflags','+faststart',str(tmp)],stdin=subprocess.PIPE)
 for i in range(N):proc.stdin.write(frame(i*1000/FPS).tobytes())
 proc.stdin.close();assert proc.wait()==0
 # Exact three authored sound cues, original user-provided repo only, no BGM.
 cues=[]
 for cue in action['sfx']:
  t=(action['release'] if cue['at']=='release' else action['hits'][cue.get('hit',0)])-cue.get('lead',0)
  cues.append((t,cue['cue']))
 assert sorted(t for t,c in cues)==[2120,2220,2520]
 command=['ffmpeg','-v','error','-y','-i',str(tmp)];fil=[];maps=[]
 for j,(ms,cue) in enumerate(cues):
  path=ROOT/'assets/audio/sfx/kho-lau-cham-nu'/(cue.removeprefix('kho-lau-cham-nu-')+'.wav');assert path.exists()
  command+=['-i',str(path)];fil.append(f'[{j+1}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,adelay={ms}|{ms}[a{j}]');maps.append(f'[a{j}]')
 fil.append(''.join(maps)+f'amix=inputs={len(maps)}:normalize=0,volume=-3dB,alimiter=limit=0.79,apad[a]')
 subprocess.run(command+['-filter_complex',';'.join(fil),'-map','0:v','-map','[a]','-c:v','copy','-c:a','aac','-b:a','128k','-t',str(DUR),'-movflags','+faststart',str(out)],check=True);tmp.unlink()
 if out.stat().st_size>4_700_000:
  p=OUT/'bounded.mp4';subprocess.run(['ffmpeg','-v','error','-y','-i',str(out),'-c:v','libx264','-b:v','3300k','-maxrate','3400k','-bufsize','6800k','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-movflags','+faststart',str(p)],check=True);p.replace(out)
 subprocess.run(['ffmpeg','-v','error','-i',str(out),'-f','null','-'],check=True)
 print('VIDEO',out,out.stat().st_size,hashlib.sha256(out.read_bytes()).hexdigest())
print('CONCEPT COMPLETE',OUT)
