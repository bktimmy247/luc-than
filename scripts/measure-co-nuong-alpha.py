"""Measure Cổ Nương body clips from its runtime source; --write emits factors."""
import json,re,statistics,sys
from pathlib import Path
from PIL import Image
root=Path(__file__).resolve().parent.parent
source=(root/'src/runtime/splus-battle-bridge.js').read_text(encoding='utf8')
profile=json.loads((root/'assets/characters/co-nuong/presentation.json').read_text(encoding='utf8'))
target=json.loads((root/'tmp-authored-alpha-height.json').read_text(encoding='utf8'))['target']
visual=310/profile['referenceBodyHeight']*profile.get('battleScale',1)
table={}
for key in profile['clips']:
 pattern=r"(?:^|\n)\s*'?"+re.escape(key)+r"'?:\['(assets/characters/co-nuong/[^']+)',([^\]]+)\]"
 match=re.search(pattern,source)
 if not match:raise ValueError(f'missing runtime clip {key}')
 pieces=match.group(2).split(',')
 def number(s):
  a=s.strip().split('/')
  if not all(re.fullmatch(r'\d+(?:\.\d+)?',n) for n in a) or len(a)>2:raise ValueError(f'unsafe number {s}')
  return float(a[0])/(float(a[1]) if len(a)==2 else 1)
 nums=list(map(number,pieces));count,cols,w,h=map(int,nums[:4]);previous=nums[7] if len(nums)>7 else 1
 alpha=Image.open(root/match.group(1)).getchannel('A');hs=[]
 for i in range(count):
  x,y=(i%cols)*w,(i//cols)*h
  if x+w>alpha.width or y+h>alpha.height:raise ValueError(f'{key} frame exceeds atlas')
  b=alpha.crop((x,y,x+w,y+h)).getbbox()
  if not b:raise ValueError(f'{key} frame {i} empty')
  hs.append(b[3]-b[1])
 table[key]=target/(statistics.median(hs)*visual*previous)
if '--write' in sys.argv:(root/'src/runtime/co-nuong-alpha-scale.json').write_text(json.dumps(table,indent=2)+'\n',encoding='utf8')
print('co-nuong clips',len(table))
