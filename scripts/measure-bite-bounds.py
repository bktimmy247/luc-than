"""Measure the idle torso width of authored heroes for the Bach Ho bite anchor.

Pixels are relative to each hero's native foot anchor (pivot). Full alpha bboxes include weapons, ribbons
and auras (Khaos' brush staff doubled his width), so the edge used for the bite is the torso: in the chest
band (40-70% of height above the feet) keep the contiguous run of columns, around the pivot, that are at
least half filled, and cap each side at 0.4 x height.
"""
from pathlib import Path
import json
import numpy as np
from PIL import Image
root=Path(__file__).resolve().parents[1]
result={}
for f in sorted((root/'assets/characters').glob('*/hero.json')):
    hero=json.loads(f.read_text(encoding='utf-8'))
    meta_path=f.parent/hero.get('clipsMeta','runtime-meta.json')
    if not meta_path.exists(): continue
    idle=json.loads(meta_path.read_text(encoding='utf-8')).get('clips',{}).get('idle')
    if not idle or not idle.get('pages'): continue
    page=f.parent/idle['pages'][0]['file']
    if not page.exists(): continue
    im=Image.open(page).convert('RGBA').crop((0,0,idle['cellW'],idle['cellH']))
    a=np.asarray(im.getchannel('A'))>=64  # reject lossy alpha fringes
    ys,xs=np.where(a)
    if not len(ys): continue
    top,bot=int(ys.min()),int(ys.max())+1; h=bot-top
    pivot=idle['pivot']; pivot=pivot.get('x',idle['cellW']/2) if isinstance(pivot,dict) else pivot
    band=a[int(bot-h*.70):int(bot-h*.40)+1]; full=band.sum(0)>=band.shape[0]*.5
    on=np.where(full)[0]
    if not len(on): continue
    c=int(on[np.argmin(abs(on-pivot))])  # nearest torso column to the foot anchor
    x0=c
    while x0>0 and full[x0-1]: x0-=1
    x1=c+1
    while x1<len(full) and full[x1]: x1+=1
    cap=h*.4
    result[hero['sourceId']]={'leftPx':round(max(x0-pivot,-cap),3),'rightPx':round(min(x1-pivot,cap),3),'heightPx':h}
(root/'src/runtime/body-alpha-bbox.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',newline='\n')
print('measured',len(result),'authored heroes')
