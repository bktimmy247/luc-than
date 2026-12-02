"""Measure custom battle renderer bodies from final dist assets; --write emits corrections.
Requires a completed build and Pillow. Values are authored atlas frames, not VFX.
"""
import json, statistics, sys
from pathlib import Path
from PIL import Image
R=Path(__file__).resolve().parent.parent
D=R/'dist/assets/characters'
# state: file, cell width/height, columns, frames, stride x/y, padding, destination height, registration scale
S={
'dinh-loi':{
'idle':('idle-atlas.69a993149d6cf055.png',480,270,8,64,480,270,0,348,1),
'run':('run-atlas.c0703b6cb009a7fc.png',480,270,8,64,480,270,0,348,1),
'hurt':('hit-atlas.6f0d7662997d68c2.png',480,270,8,64,480,270,0,348,1),
'defeated':('fall-atlas.f51c95417db515e4.png',480,270,8,64,480,270,0,348,1),
'attack':('basic-cast-atlas.4ff0ac563ac30280.png',480,270,8,64,480,270,0,348,1),
'ultimate':('ultimate-cast-atlas.8deee0cd6a8c1620.png',480,270,8,64,480,270,0,348,1)},
'linh-dong':{
'idle':('idle-atlas.webp',480,440,8,96,480,440,0,440,1),
'run':('run-atlas.webp',480,440,8,96,480,440,0,440,1.0925925925925923),
'hit':('hit-atlas.webp',480,440,8,96,480,440,0,440,1.1419753086419753),
'fall':('fall-atlas.webp',480,440,8,96,480,440,0,440,0.9629629629629629),
'attack':('basic-atlas.webp',480,440,8,44,480,440,0,440,1.0308641975308641),
'ultimate':('ultimate-atlas.webp',480,440,8,60,480,440,0,440,1.308641975308642)},
'luc-anh':{
'idle':('idle-rgba-v1-battle-atlas.webp',240,240,8,96,240,240,0,330,1),
'run':('run-atlas.webp',240,240,8,61,240,240,0,330,1),
'hurt':('hit-atlas.webp',240,240,8,54,240,240,0,330,1),
'defeated':('fall-atlas.webp',240,240,8,64,240,240,0,330,1),
'attack':('basic-atlas.webp',240,240,8,64,240,240,0,330,1.3445945945945945),
'skill1':('skill1-atlas.webp',240,240,8,59,240,240,0,372,1),
'ultimate':('ultimate-atlas.webp',240,240,8,64,240,240,0,372,1)},
'ong-pho':{
'idle':('../../battle-runtime/embedded-12.png',240,135,8,48,240,135,0,348.75,1),
'attack':('../../battle-runtime/embedded-11.png',240,135,10,61,240,135,0,348.75,1),
'hit':('../../battle-runtime/embedded-13.png',240,135,5,10,240,135,0,348.75,1),
'fall':('../../battle-runtime/embedded-14.png',240,135,8,32,240,135,0,348.75,1),
'skill1':('../../battle-runtime/embedded-15.png',240,135,8,74,240,135,0,348.75,1),
'ultimate':('ultimate-sheet-64-alpha-clean-v310.png',240,135,8,64,240,135,0,348.75,1)},
'thay-mo':{
'idle':('idle-v3193-atlas.2e785a43c39c388b.png',235,264,12,96,241,270,3,348,1),
'hit':('hit-v3218-atlas.png',480,270,6,33,488,278,4,348,1),
'basic':('skill1-cast-v3204-atlas.png',340,270,11,56,348,278,4,348,1),
'ultimate':('ultimate-cast-v3210-atlas.png',370,270,8,64,378,278,4,348,1),
'run':('../../owner-refresh-20261018/thay-run.webp',480,440,6,18,480,440,0,348,1),
'fall-die':('../../owner-refresh-20261018/thay-fall-die.webp',480,440,6,18,480,440,0,348,1)}}
target=json.loads((R/'tmp-authored-alpha-height.json').read_text(encoding='utf8'))['target'];rows=[];table={};errors=[]
for slug,states in S.items():
 profile=json.loads((R/'assets/characters'/slug/'presentation.json').read_text(encoding='utf8'))
 visual=310/profile['referenceBodyHeight']*profile.get('battleScale',1);table[slug]={}
 for state,(file,w,h,cols,n,sx,sy,pad,drawh,reg) in states.items():
  try:
   path=D/slug/file;a=Image.open(path).getchannel('A');hs=[]
   for i in range(n):
    x,y=(i%cols)*sx+pad,(i//cols)*sy+pad
    if x+w>a.width or y+h>a.height:raise ValueError(f'frame {i} exceeds {a.size}')
    b=a.crop((x,y,x+w,y+h)).getbbox()
    if b:hs.append(b[3]-b[1])
   if not hs:raise ValueError('all frames are transparent')
   med=statistics.median(hs);effective=med*visual*drawh/h*reg;f=target/effective
   table[slug][state]=f
   rows.append(dict(slug=slug,state=state,path=str(path.relative_to(R)),median=med,frames=n,visibleFrames=len(hs),visualScale=visual,drawScale=drawh/h*reg,correction=f))
  except Exception as e:errors.append(dict(slug=slug,state=state,error=str(e)))
# Runtime aliases route to the exact same body draw, not a second animation.
for slug,aliases in {'dinh-loi':{'skill1':'idle'},'linh-dong':{'skill1':'attack'},'luc-anh':{'hit':'hurt','fall':'defeated','basic':'attack'},'thay-mo':{'skill1':'basic'}}.items():
 for alias,key in aliases.items():
  if key in table[slug]:table[slug][alias]=table[slug][key]
(R/'tmp-custom-alpha-height.json').write_text(json.dumps(dict(target=target,rows=rows,errors=errors),indent=2)+'\n',encoding='utf8')
if '--write' in sys.argv:
 if errors:raise SystemExit('measurement incomplete: '+str(errors))
 (R/'src/runtime/custom-alpha-scale.json').write_text(json.dumps(table,indent=2)+'\n',encoding='utf8')
 (R/'scripts/custom-alpha-specs.json').write_text(json.dumps(S,indent=2)+'\n',encoding='utf8')
print('families',len(table),'clips',len(rows),'errors',errors)
