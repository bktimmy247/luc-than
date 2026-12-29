"""Derived, downsampled original legacy layers for the V3 hybrid trial.
Source assets stay intact. Additive black-backed legacy roots/glow become
bounded transparent source-over textures, with the original engraved pattern
and energy ramp, no white flash. No generated gameplay data.
"""
from pathlib import Path
import json, hashlib
import numpy as np
from PIL import Image

root=Path(__file__).resolve().parents[2]
src=root/'assets/vfx/legacy-ult/dang-phat-yeu-co'
dest=root/'assets/vfx/dang-phat-yeu-co'
meta=dest/'provenance.json'
doc=json.loads(meta.read_text())
hero=root/'assets/characters/dang-phat-yeu-co/hero.json'
h=json.loads(hero.read_text())
act=h['battle']['actions']['ultimate']['acting']

def clip(key,filename,w,h,cols,pivot,foot,role,additive=False):
    source=src/filename
    im=Image.open(source).convert('RGBA')
    cols0=cols; cw=im.width//cols0
    atlas=Image.new('RGBA',(cols*w,h))
    for i in range(cols):
        cell=im.crop((cw*i,0,cw*(i+1),im.height)).resize((w,h),Image.Resampling.LANCZOS)
        if additive:
            rgb=np.asarray(cell,dtype=np.float32)[...,:3]
            strength=np.clip(np.max(rgb,axis=2)/255,0,1)
            # Maintain original bright/dark engraved root or mote pixels, convert
            # black backdrop to actual transparency. Violet hue stays luminous.
            alpha=np.round(np.clip(strength*1.32,0,.94)*255).astype(np.uint8)
            color=np.clip(rgb/np.maximum(strength[...,None],.01)*.84,0,218).astype(np.uint8)
            cell=Image.fromarray(np.dstack([color,alpha]),'RGBA')
        rgba=np.array(cell)
        rgba[[0,-1],:,:]=0; rgba[:,[0,-1],:]=0
        cell=Image.fromarray(rgba,'RGBA')
        atlas.paste(cell,(i*w,0))
    import io
    buf=io.BytesIO()
    atlas.save(buf,format='WEBP',lossless=True,method=6,exact=True)
    payload=buf.getvalue()
    sha=hashlib.sha256(payload).hexdigest()
    fn=f'{key}-{sha[:8]}.webp'
    (dest/fn).write_bytes(payload)
    doc['clips'][key]={'file':fn,'frames':cols,'cols':cols,'rows':1,'cellW':w,'cellH':h,'atlasWidth':cols*w,'atlasHeight':h,'frameMs':70,'blend':'source-over','pivot':pivot,'foot':foot,'role':role,'generator':'scripts/hero/build-dang-phat-hybrid.py','sourceAsset':str(source.relative_to(root)),'sourceSha256':hashlib.sha256(source.read_bytes()).hexdigest(),'sha256':sha,'bytes':len(payload)}
    if key not in act['sprites']:act['sprites'].append(key)

clip('vfx-ult-dp3-roots','lu-roots-ededd6f9.webp',320,320,1,160,160,'legacy purple engraved floor sigil, transparent toned source-over',True)
clip('vfx-ult-dp3-vine','lu-vine-bc1a09c0.webp',44,132,3,22,130,'legacy spirit vines, rear layer only')
clip('vfx-ult-dp3-bloom','lu-bloom-456e68df.webp',192,192,1,96,96,'legacy spirit bloom, rear dusk apparition after final contact')
clip('vfx-ult-dp3-glow','lu-glow-6e2da0cc.webp',48,48,2,24,24,'legacy contact energy motes, transparent toned source-over',True)
act['source']='Đằng Phát V3 hybrid trial: existing V2 dense physical thorn grove and authored bite frames, original violet roots sigil/spirit vines/bloom/motes graded into timed depth. No cast or mechanics change; old fallback intact.'
act['hybridLegacy']=True
meta.write_text(json.dumps(doc,ensure_ascii=False,indent=2)+'\n')
hero.write_text(json.dumps(h,ensure_ascii=False,indent=2)+'\n')
