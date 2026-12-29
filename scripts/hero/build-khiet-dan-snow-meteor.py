"""User approved #758 material hybrid and requested snow-white falling stars.
Recolour only the approved comet atlas, preserving exact alpha and geometry.
No runtime, timing, scene grade, impact, floor, moon or SFX changes.
"""
import argparse
import hashlib
import json
from pathlib import Path
import numpy as np
from PIL import Image

ROOT=Path(__file__).resolve().parents[2]
PACK=ROOT/'assets/vfx/khiet-dan'
SRC='vfx-bd-night-meteor-20c4b9ee.webp'
SHA='20c4b9eebd181124d68713cf716236fba196ec6ca80f4afd30edded0bfd23893'
KEY='vfx-bd-night-meteor'

def main():
    p=argparse.ArgumentParser()
    p.add_argument('--preview',type=Path)
    a=p.parse_args()
    src=PACK/SRC
    assert hashlib.sha256(src.read_bytes()).hexdigest()==SHA
    raw=np.array(Image.open(src).convert('RGBA'))
    assert raw.shape==(864,432,4)
    # Max-channel value preserves the authored texture and luminous tail even
    # where the original blue hue was highly saturated. Lift ice midtones into
    # silver-white and leave soft cool shadows; never generate a white screen.
    v=raw[:,:,:3].astype(np.float64).max(2)/255
    light=26+227*np.power(v,.74)
    rgba=raw.copy()
    rgba[:,:,0]=np.clip(np.rint(light-12*(1-v)),0,250).astype(np.uint8)
    rgba[:,:,1]=np.clip(np.rint(light-4*(1-v)),0,250).astype(np.uint8)
    rgba[:,:,2]=np.clip(np.rint(light+4*(1-v)),0,250).astype(np.uint8)
    rgba[rgba[:,:,3]==0,:3]=0
    assert np.array_equal(raw[:,:,3],rgba[:,:,3])
    for i in range(4):
        y,x=432*(i//2),216*(i%2)
        c=rgba[y:y+432,x:x+216]
        white=(c[:,:,3]>=128)&(c[:,:,:3].min(2)>200)
        snow=(c[:,:,3]>=128)&(c[:,:,:3].min(2)>=225)
        print('tile',i,'white%',round(white.mean()*100,2),'snow%',round(snow.mean()*100,2))
        assert 0.01<=snow.mean()<=.09
        assert white.mean()<=.095
        assert c[:,:,:3].max()<=250
    out=Image.fromarray(rgba,'RGBA')
    if a.preview:
        checker=Image.new('RGBA',out.size,(20,29,46,255))
        checker.alpha_composite(out)
        checker.convert('RGB').save(a.preview,quality=95)
    tmp=PACK/(KEY+'-snow-stage.webp')
    out.save(tmp,'WEBP',lossless=True,method=4)
    digest=hashlib.sha256(tmp.read_bytes()).hexdigest()
    dest=PACK/(KEY+'-'+digest[:8]+'.webp')
    tmp.replace(dest)
    decoded=np.array(Image.open(dest).convert('RGBA'))
    assert np.array_equal(decoded[:,:,3],raw[:,:,3])
    meta=PACK/'provenance.json'
    pack=json.loads(meta.read_text())
    spec=pack['clips'][KEY]
    assert spec['file']==SRC or spec.get('snowSource',{}).get('file')==SRC
    spec.update(file=dest.name,sha256=digest,bytes=dest.stat().st_size,
                role='approved #758 hybrid original comet beam + V3 ice-rock head, now snow-white falling star and silver frost highlights; same 4 variants, six native beats',
                generator='scripts/hero/build-khiet-dan-snow-meteor.py (only hue/value of approved #758 meteor atlas, exact alpha)',
                keying='exact approved alpha/geometry; localized snow-white star highlights, capped RGB250; no scene flash; other five night-scene pages unchanged',
                snowSource={'file':SRC,'sha256':SHA})
    meta.write_text(json.dumps(pack,ensure_ascii=False,indent=2)+'\n')
    print(dest.name,digest,dest.stat().st_size)

if __name__=='__main__':main()
