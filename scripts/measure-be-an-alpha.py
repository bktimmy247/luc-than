"""Generate Bé An character-clip alpha corrections; VFX clips are excluded."""
import json, statistics, sys
from pathlib import Path
from PIL import Image
root=Path(__file__).resolve().parent.parent
base=root/'assets/characters/be-an'
meta=json.loads((base/'runtime-meta.json').read_text(encoding='utf8'))
profile=json.loads((base/'presentation.json').read_text(encoding='utf8'))
target=json.loads((root/'tmp-authored-alpha-height.json').read_text(encoding='utf8'))['target']
scale=310/profile['referenceBodyHeight']*profile.get('battleScale',1)
table={}
for key in profile['clips']:
 clip=meta['clips'][key];hs=[]
 for page in clip['pages']:
  a=Image.open(base/page['file']).getchannel('A');w,h=clip['cellW'],clip['cellH'];cols=page['cols']
  for i in range(page['frames']):
   x,y=(i%cols)*w,(i//cols)*h
   if x+w>a.width or y+h>a.height:raise ValueError(f'{key} frame exceeds atlas')
   b=a.crop((x,y,x+w,y+h)).getbbox()
   if not b:raise ValueError(f'{key} frame {i} empty')
   hs.append(b[3]-b[1])
 if len(hs)!=clip['frames']:raise ValueError(f'{key} frame count')
 table[key]=target/(statistics.median(hs)*scale)
if '--write' in sys.argv:(root/'src/runtime/be-an-alpha-scale.json').write_text(json.dumps(table,indent=2)+'\n',encoding='utf8')
print('be-an clips',len(table))
