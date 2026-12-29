"""Trial only: composite Khiết Đan's own original comet, whirlpool and impact
onto the V3 moonlit material atlases. No new runtime layer or second rain.

Inputs immutable: df6364a owner's original clip pixels plus #747 V3 pack.
All original and V3 hashed atlases remain in the repo. Only three existing
night-scene clip references are changed, with exactly their prior geometry and
budget. The existing six-marker directional plan supplies launch/tip/impact.
"""
import argparse
import hashlib
import json
import math
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
PACK = ROOT / 'assets/vfx/khiet-dan'
META = PACK / 'provenance.json'
BICUBIC = Image.Resampling.BICUBIC
LANCZOS = Image.Resampling.LANCZOS
SOURCES = {
    'comet': ('vfx-ultimate-d72855eb.webp', 'd72855eb7d280477d728fd20e8a5d197657a3e3cc25d944feadd59ff89a5d639'),
    'vortex': ('vfx-basic-fe105381.webp', 'fe10538169c7468512019ca79c24435b3e54d0963cfe231b707487061d4ee766'),
    'impact': ('vfx-ultimate-impact-96da3d8c.webp', '96da3d8c603e2f36fed87e7f6f722388e5395ba6904183edaa14b2a2365f3647'),
    'meteor': ('vfx-bd-night-meteor-292ade44.webp', '292ade44d3502774dad5a8fe29100a49dad79090aec5eb37668ca12eda26a9bc'),
    'pool': ('vfx-bd-night-pool-0e3eaf69.webp', '0e3eaf695300f9138dab6a93c540c704ca3dff8d13482cc59a4f44a7177867a0'),
    'blast': ('vfx-bd-night-blast-29244746.webp', '29244746c4ee4cbfb5affdc62103289e4cac2f46a48277951a69884903ba0582'),
}

def image(name):
    fname,digest = SOURCES[name]
    p = PACK/fname
    assert hashlib.sha256(p.read_bytes()).hexdigest() == digest, f'original source changed: {fname}'
    return Image.open(p).convert('RGBA')

def cell(im, n, cols, w, h):
    x,y = n % cols*w,n//cols*h
    return im.crop((x,y,x+w,y+h))

def opaque(im, alpha, ceiling=(165,224,247), cool=False, vertical_mask=None):
    a = np.asarray(im,dtype=np.float32).copy()
    if cool:
        # The owner's impact sprite was snow-white; retain its exact alpha silhouette
        # but apply frost-cyan material (never tint with a screen-wide white flash).
        lum = a[:,:,:3].mean(axis=2)/255
        a[:,:,0] = 44 + lum*111
        a[:,:,1] = 112 + lum*110
        a[:,:,2] = 170 + lum*77
    else:
        a[:,:,:3] = np.minimum(a[:,:,:3],np.array(ceiling,dtype=np.float32))
    a[:,:,3] *= alpha
    if vertical_mask is not None: a[:,:,3] *= vertical_mask[:,None]
    return Image.fromarray(np.clip(np.rint(a),0,255).astype(np.uint8),'RGBA')

def crop_alpha(im, threshold=5):
    a=im.getchannel('A').point(lambda v:255 if v>=threshold else 0)
    box=a.getbbox()
    if box is None: raise ValueError('empty source')
    return im.crop(box)

def put_center(dst,im,x,y):
    dst.alpha_composite(im,(round(x-im.width/2),round(y-im.height/2)))

def comet_tip_align(im, scale, y=385):
    # Source star head ~ (166,409) on the locked 250×510 owner sprite. Rotate
    # that actual diagonal comet to +Y so V3's trajectory can orient it exactly.
    th=math.radians(-23.5)
    c,s=math.cos(th)/scale,math.sin(th)/scale
    cx,cy=108,y
    return im.transform((216,432),Image.Transform.AFFINE,
        (c,-s,166-c*cx+s*cy,s,c,409-s*cx-c*cy),
        resample=BICUBIC)

def padded(im):
    a=np.asarray(im,dtype=np.float32).copy()
    h,w=a.shape[:2]
    y,x=np.mgrid[:h,:w]
    dist=np.minimum.reduce([x,w-1-x,y,h-1-y]).astype(float)
    fade=np.clip(dist/7,0,1);fade=fade*fade*(3-2*fade)
    a[:,:,3]*=fade
    a[:,:,0]=np.minimum(a[:,:,0],170)
    a[:,:,1]=np.minimum(a[:,:,1],224)
    a[:,:,2]=np.minimum(a[:,:,2],247)
    a=np.clip(np.rint(a),0,255).astype(np.uint8)
    a[a[:,:,3]==0,:3]=0
    return Image.fromarray(a,'RGBA')

def meteor_cells():
    base,comet=image('meteor'),image('comet')
    for i,(scale,rockScale,alpha) in enumerate([
        (.86,.57,.96),(.82,.52,.94),(.90,.61,.99),(.87,.64,.97)]):
        layer=Image.new('RGBA',(216,432))
        # Owned old comet plasma/particles form the long thrusting tail.
        plasma=opaque(comet_tip_align(comet,scale),alpha)
        layer.alpha_composite(plasma)
        rock=cell(base,i,2,216,432).crop((23,220,193,420))
        # Keep the V3 material head and compression rim, not a second comet;
        # it rides just above the original luminous tip. The tip remains exposed.
        mask=np.clip((np.arange(rock.height)-12)/38,0,1)
        rock=opaque(rock,.92,vertical_mask=mask)
        rock=rock.resize((round(rock.width*rockScale),round(rock.height*rockScale)),LANCZOS)
        put_center(layer,rock,108,350)
        yield padded(layer)

def pool_cells():
    base,old=image('pool'),image('vortex')
    srcs=[0,7,8,9,10,11,12,13]
    for i,n in enumerate(srcs):
        layer=opaque(cell(base,i,4,300,160),.92)
        # Original owner-approved whirlpool, flattened under the target's feet
        # and nested in the V3 cracked-ice pool. No duplicate runtime draw.
        w=224+round(10*math.sin(i*math.pi/4));h=70+round(5*math.cos(i*math.pi/4))
        spiral=crop_alpha(cell(old,n,8,300,169)).resize((w,h),LANCZOS)
        put_center(layer,opaque(spiral,.82),150,80)
        yield padded(layer)

def blast_cells():
    base,old=image('blast'),image('impact')
    for i in range(8):
        tile=cell(base,i,4,300,248)
        # Let V3 dust keep depth but open upper faces; the retained native
        # impact silhouette adds bright, localized cyan splash at the foot.
        mask=.60+.40*np.clip((np.arange(tile.height)-35)/120,0,1)
        layer=opaque(tile,.79,vertical_mask=mask)
        j=min(3,i//2)
        impact=crop_alpha(cell(old,j,4,360,330))
        dims=(round(122+10*i),round(56+5*i))
        impact=impact.resize(dims,LANCZOS)
        al=[.97,.89,.82,.73,.60,.46,.34,.16][i]
        put_center(layer,opaque(impact,al,cool=True),150,180)
        yield padded(layer)

def write_sheet(key,frames,cols,rows,old_names,role,preview):
    frames=list(frames);w,h=frames[0].size
    atlas=Image.new('RGBA',(w*cols,h*rows))
    for i,im in enumerate(frames):
        assert im.size==(w,h)
        atlas.paste(im,(i%cols*w,i//cols*h))
    if preview:
        preview.mkdir(parents=True,exist_ok=True)
        check=Image.new('RGBA',atlas.size,(20,29,46,255));check.alpha_composite(atlas);check.convert('RGB').save(preview/(key+'.jpg'),quality=94)
    path=PACK/(key+'-hybrid-stage.webp')
    atlas.save(path,format='WEBP',lossless=True,method=4)
    digest=hashlib.sha256(path.read_bytes()).hexdigest()
    newpath=PACK/(key+'-'+digest[:8]+'.webp')
    path.replace(newpath)
    return {'file':newpath.name,'sha256':digest,'bytes':newpath.stat().st_size,
            'role':role,'generator':'scripts/hero/build-khiet-dan-night-hybrid.py (immutable original owner pixel composites over V3)',
            'keying':'original alpha retained; offline frost-cyan cap, transparent padded boundaries, source-over; no new bright-white pixels',
            'hybridSources':[{'file':SOURCES[n][0],'sha256':SOURCES[n][1]} for n in old_names]}

def main():
    p=argparse.ArgumentParser();p.add_argument('--preview',type=Path);args=p.parse_args()
    pack=json.loads(META.read_text());clips=pack['clips']
    jobs=[
      ('vfx-bd-night-meteor',meteor_cells(),2,2,['meteor','comet'],'hybrid original cyan comet beam and sparks plus sculpted V3 ice-rock head at the planted tip; same four variants, six native-marker flights'),
      ('vfx-bd-night-pool',pool_cells(),4,2,['pool','vortex'],'hybrid original spinning whirlpool at feet within cracked V3 glacial floor/seepage; lingering pool'),
      ('vfx-bd-night-blast',blast_cells(),4,2,['blast','impact'],'hybrid original contact splash tinted icy cyan, lower localized impact plus V3 rising dust and shards; open upper faces')
    ]
    for key,frames,cols,rows,srcs,role in jobs:
        c=clips[key];assert cols==c['cols'] and rows==c['rows']
        result=write_sheet(key,frames,cols,rows,srcs,role,args.preview);c.update(result)
        print(key,result['file'],result['bytes'])
    META.write_text(json.dumps(pack,ensure_ascii=False,indent=2)+'\n')

if __name__=='__main__': main()
