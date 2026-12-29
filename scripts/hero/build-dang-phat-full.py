"""Repack the existing #757 physical painted material into one additive native atlas.
Input: the immutable #757 74c6bf17c910f5ae48e8bbf5c969e2afc70fdef4 VFX directory.
Never rewrites source or old art. New sheet cells are centred, nonwhite RGBA.
"""
from PIL import Image, ImageEnhance
from pathlib import Path
from hashlib import sha256
import sys, json, io, math
ROOT=Path(__file__).resolve().parents[2]
SRC=Path(sys.argv[1]); OUT=ROOT/'assets/vfx/dang-phat-yeu-co'
source=json.loads((SRC/'provenance.json').read_text())['clips']
files={}
def cell(key,n):
 c=source['vfx-ult-dp2-'+key]
 if key not in files:
  b=(SRC/c['file']).read_bytes(); assert sha256(b).hexdigest()==c['sha256']
  files[key]=Image.open(io.BytesIO(b)).convert('RGBA')
 x=n%c['cols']*c['cellW']; y=n//c['cols']*c['cellH']
 a=files[key].crop((x,y,x+c['cellW'],y+c['cellH']))
 # Keep the original opaque artwork and remove empty margin, not painted pixels.
 bb=a.getbbox(); assert bb
 a=a.crop(bb)
 rgb=ImageEnhance.Color(a.convert('RGB')).enhance(1.10)
 rgb=ImageEnhance.Brightness(rgb).enhance(1.16)
 # Limit highlights, preserving colour and original transparency.
 rgb=rgb.point(lambda x:min(220,x))
 rgb.putalpha(a.getchannel('A')); return rgb
W,H,C,R=208,156,7,3
def blank():return Image.new('RGBA',(W,H))
def put(dst,im,maxw,maxh,cx,cy,rot=0,mirror=False):
 if mirror:im=im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
 if rot: im=im.rotate(rot,Image.Resampling.BICUBIC,expand=True)
 im.thumbnail((int(maxw),int(maxh)),Image.Resampling.LANCZOS)
 # thumbnail won't upscale small art; source fragments are appropriately small.
 x=int(cx-im.width/2); y=int(cy-im.height/2)
 dst.alpha_composite(im,(x,y))
frames=[]
# 0-3: interlocking dark green thorn branches traverse a row before the bite.
# Recompose the painted canopy and low runners, never synthesize glow primitives.
for i in range(4):
 a=blank()
 put(a,cell('canopy',i+1),194,88,104,72,rot=-9+3*i)
 put(a,cell('floor',(i+2)%6),202,48,104,103)
 frames.append(a)
# 4-6: painful dense rear grove with two sides at the enemy formation.
for i in (0,2,4):
 a=blank();put(a,cell('canopy',i),198,140,104,78);frames.append(a)
# 7-9: low opaque runners behind each target persist at the root.
for i in (1,3,5):
 a=blank();put(a,cell('floor',i),198,67,104,82);frames.append(a)
# 10-15: six authored physical jaw growth/snap/recoil poses.
for i in (0,3,6,9,12,15):
 a=blank();put(a,cell('plant',i),198,146,104,78);frames.append(a)
# 16-20: the existing pink pressure burst and ballistic sharp petals/stone at
# contact, expanding and settling, not a new damage event.
for f,i in enumerate((0,1,3,5,7)):
 a=blank();put(a,cell('eruption',i),198,90,104,89)
 u=f/4
 for k in range(6):
  s=-1 if k%2 else 1
  x=104+s*(14+(58+5*(k%3))*u)
  y=88-33*4*u*(1-u)-7*(k%3)+15*u
  sz=(11+4*(k%3))*(1-.25*u)
  q=cell('frag',(k+f)%8)
  if f==4:q.putalpha(q.getchannel('A').point(lambda z:int(.45*z)))
  put(a,q,sz,sz,x,y,rot=s*(k*35+f*40))
 frames.append(a)
assert len(frames)==C*R
page=Image.new('RGBA',(W*C,H*R))
for i,a in enumerate(frames):
 # Lanczos ringing at edge is never copied into neighbouring cell.
 b=a.crop((3,3,W-3,H-3));page.alpha_composite(b,((i%C)*W+3,(i//C)*H+3))
# Clamp final page after Lanczos resampling (which can overshoot).
alpha=page.getchannel('A');page=page.convert('RGB').point(lambda v:min(220,v));page.putalpha(alpha)
stream=io.BytesIO();page.save(stream,format='WEBP',lossless=True,method=6)
b=stream.getvalue(); digest=sha256(b).hexdigest();name=f'vex-dp-full-material-{digest[:8]}.webp'.replace('vex-','vfx-')
(OUT/name).write_bytes(b)
p=OUT/'provenance.json'; d=json.loads(p.read_text());old=d['clips']; key='vfx-dp-full-material'
assert key not in old
old[key]={'file':name,'frames':21,'cols':C,'rows':R,'cellW':W,'cellH':H,'atlasWidth':W*C,'atlasHeight':H*R,'frameMs':80,'blend':'source-over','pivot':W/2,'foot':H/2,'role':'Full additive physical thorns: directional branches 0-3, grove 4-6, roots 7-9, jaw 10-15, eruption/shards 16-20; no old source replacement','sha256':digest,'bytes':len(b),'sourceRevision':'74c6bf17c910f5ae48e8bbf5c969e2afc70fdef4','sourceMaterials':[{ 'file':source['vfx-ult-dp2-'+k]['file'],'sha256':source['vfx-ult-dp2-'+k]['sha256']} for k in files]}
# Use original formatting via JSON pretty serialization (JS-style UTF8).
p.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
print(name,len(b),4*W*H*C*R,digest)
