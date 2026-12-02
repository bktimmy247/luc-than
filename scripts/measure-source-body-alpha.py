"""Measure the four source-body battle renderer families, excluding VFX.
Run after measure-authored-alpha-height.py. PIL is required. --write updates
src/runtime/source-body-alpha-scale.json; idle atlas pages share one factor.
"""
import json, statistics, sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
names = ('hong-thuong', 'ky-van', 'tich-dao', 'tieu-phong')
report = json.loads((ROOT/'tmp-authored-alpha-height.json').read_text(encoding='utf8'))
target = report['target']
table = {}
for slug in names:
    base = ROOT/'assets/characters'/slug
    meta = json.loads((base/'runtime-meta.json').read_text(encoding='utf8'))
    profile = json.loads((base/'presentation.json').read_text(encoding='utf8'))
    clips = dict(meta['clips'])
    idle = meta.get('idleVisual', {})
    for i in range(idle.get('pages', 0)):
        key = f'idle-authored-{i}'
        if key not in clips:
            clips[key] = dict(file=key+'.webp', cols=idle['cols'], cellW=idle['cellW'], cellH=idle['cellH'], frames=min(idle['pageFrames'],idle['frames']-i*idle['pageFrames']))
    entries = {}
    scale = 310/profile['referenceBodyHeight']*profile.get('battleScale', 1)
    for key, clip in clips.items():
        if key not in profile['clips'] or key in profile.get('vfxClips', []): continue
        w, h = clip['cellW'], clip['cellH']
        pages = clip.get('pages') or [dict(file=clip.get('file',key+'.webp'),frames=clip['frames'],cols=clip['cols'])]
        heights=[]
        for page in pages:
            alpha = Image.open(base/page['file']).getchannel('A')
            cols = page.get('cols',clip['cols'])
            for i in range(page['frames']):
                x,y=(i%cols)*w,(i//cols)*h
                if x+w>alpha.width or y+h>alpha.height: raise ValueError(f'{slug}/{key} frame {i} exceeds atlas')
                b=alpha.crop((x,y,x+w,y+h)).getbbox()
                if not b: raise ValueError(f'{slug}/{key} frame {i} has no visible pixels')
                heights.append(b[3]-b[1])
        if len(heights)!=clip['frames']: raise ValueError(f'{slug}/{key}: wrong frame count')
        local=profile['referenceBodyHeight']/profile['clips'][key]['bodyHeight']
        entries[key]=[h*local*scale for h in heights]
    values={k:target/statistics.median(h) for k,h in entries.items()}
    for prefix in ('idle-authored-','idle-'):
        keys=[k for k in entries if k.startswith(prefix) and (prefix!='idle-' or not k.startswith('idle-authored-'))]
        if keys:
            combined=[h for k in keys for h in entries[k]]
            factor=target/statistics.median(combined)
            for key in keys: values[key]=factor
    table[slug]=values
if '--write' in sys.argv:
    (ROOT/'src/runtime/source-body-alpha-scale.json').write_text(json.dumps(table,indent=2)+'\n',encoding='utf8')
print('families',len(table),'clips',sum(len(x) for x in table.values()))
