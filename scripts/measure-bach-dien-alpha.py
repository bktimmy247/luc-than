"""Generate Bạch Diện character correction factors from full alpha atlases."""
import json,statistics,sys
from pathlib import Path
from PIL import Image
root=Path(__file__).resolve().parent.parent;base=root/'assets/characters/bach-dien'
meta=json.loads((base/'runtime-meta.json').read_text(encoding='utf8'))
profile=json.loads((base/'presentation.json').read_text(encoding='utf8'))
target=json.loads((root/'tmp-authored-alpha-height.json').read_text(encoding='utf8'))['target']
visual=310/profile['referenceBodyHeight']*profile.get('battleScale',1)
table={}
for key in profile['clips']:
 c=meta['clips'][key];a=Image.open(base/c['file']).getchannel('A');w,h=c['cellW'],c['cellH'];hs=[]
 for i in range(c['frames']):
  x,y=(i%c['cols'])*w,(i//c['cols'])*h
  if x+w>a.width or y+h>a.height:raise ValueError(f'{key} frame exceeds atlas')
  b=a.crop((x,y,x+w,y+h)).getbbox()
  if not b:raise ValueError(f'{key} frame {i} empty')
  hs.append(b[3]-b[1])
 # Battle draws 220px source cells at 440px, then applies registration.scale.
 runtime_scale=440/h*c.get('registration',{}).get('scale',1)
 table[key]=target/(statistics.median(hs)*visual*runtime_scale)
if '--write' in sys.argv:(root/'src/runtime/bach-dien-alpha-scale.json').write_text(json.dumps(table,indent=2)+'\n',encoding='utf8')
print('bach-dien clips',len(table),'idle factor',table['idle'])
