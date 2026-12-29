#!/usr/bin/env python3
"""Repack only the nine existing V3 source-over material pages for complete old+new stack.
First generate original V3 atlases with paint-chi-dien-theatre-v3.py. No legacy or owner-authored
texture is resized. Every new tile is individually resized, keeps transparent 3px guard, and
is hashed from its resulting lossless RGBA WebP. The old pages and generator stay untouched.
"""
from pathlib import Path
from PIL import Image
import json,hashlib,io,numpy as np
ROOT=Path(__file__).resolve().parents[2]
DST=ROOT/'assets/vfx/chi-dien-hon-su'
p=DST/'provenance.json';meta=json.loads(p.read_text())
scales=dict(beam=.75,mask=.85,puppet=.80,broken=.70,silk=.65,curtain=.48,floor=.55,rupture=.51,shards=.65)
for key,scale in scales.items():
    k='vfx-theatre-'+key;d=meta['clips'][k];orig=DST/d['file'];source=Image.open(orig).convert('RGBA')
    w,h=d['cellW'],d['cellH'];W,H=max(12,round(w*scale)),max(12,round(h*scale))
    out=Image.new('RGBA',(W*d['cols'],H*d['rows']))
    for n in range(d['frames']):
        x,y=n%d['cols']*w,n//d['cols']*h
        im=source.crop((x,y,x+w,y+h)).resize((W,H),Image.Resampling.LANCZOS)
        a=np.array(im);a[:3,:,3]=0;a[-3:,:,3]=0;a[:,:3,3]=0;a[:,-3:,3]=0
        rgb=a[:,:,:3];hi=rgb.min(2)>205;rgb[hi]=(rgb[hi]*(205/rgb[hi].min(1))[:,None]).astype('uint8')
        out.alpha_composite(Image.fromarray(a,'RGBA'),(n%d['cols']*W,n//d['cols']*H))
    b=io.BytesIO();out.save(b,'WEBP',lossless=True,method=4);raw=b.getvalue();sha=hashlib.sha256(raw).hexdigest()
    file=k+'-full-'+sha[:8]+'.webp';(DST/file).write_bytes(raw)
    orig.unlink(missing_ok=True)
    d.update(file=file,sha256=sha,bytes=len(raw),cellW=W,cellH=H,atlasWidth=out.width,atlasHeight=out.height,pivot=W//2,foot=H//2,generator='scripts/hero/repack-chi-dien-full-hybrid.py')
    print(k,round(out.width*out.height*4/2**20,3),sha[:8])
n=sum(d['atlasWidth']*d['atlasHeight']*4 for k,d in meta['clips'].items() if k.startswith('vfx-theatre-'))
assert n<=3.3*2**20,n
p.write_text(json.dumps(meta,ensure_ascii=False,indent=2)+'\n');print('new MiB',n/2**20)
