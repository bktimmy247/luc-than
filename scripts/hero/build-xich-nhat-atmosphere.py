#!/usr/bin/env python3
"""Offline, deterministic textures for Xích Nhật – Nhật Thực Trảm.
Original procedural RGBA; no external art, AI, or extra sound. New assets
only add atmospheric mass around the chosen original eclipse and impact.
"""
from pathlib import Path
from PIL import Image, ImageDraw
import hashlib, math, json, argparse
import numpy as np
ROOT = Path(__file__).resolve().parents[2]
DIR = ROOT/'assets/vfx/xich-nhat-dao-dong'
S = lambda x: np.clip(x,0,1)
TAU=2*np.pi
def maps(w,h):
    y,x=np.mgrid[:h,:w].astype(np.float32)
    return x/(w-1)*2-1,y/(h-1)*2-1
def field(seed, x,y):
    r=np.random.default_rng(seed)
    out=np.zeros_like(x)
    # Multi-scale, phase-coherent turbulence. No white or hard atlas edges.
    for d,amp in [(2,.31),(4,.27),(9,.19),(18,.12),(39,.075),(77,.035)]:
        for k in range(4):
            a=r.uniform(0,TAU); phase=r.uniform(0,TAU)
            out+=np.sin(d*(np.cos(a)*x + np.sin(a)*y)+phase)*amp/4
    return S(out+.5)
def rgba(rgb,alpha,x,y):
    alpha=S(alpha)*S((1-np.abs(x))/.09)*S((1-np.abs(y))/.09)
    a=np.uint8(np.round(alpha*255))
    # Explicitly clear all RGB below alpha=1, clamp colored energy; no nearly-white pixels.
    rgb=np.clip(rgb,0,230).astype(np.uint8)
    rgb[a==0]=0
    return Image.fromarray(np.dstack([rgb,a]),'RGBA')
def crown(phase):
    w=h=320;x,y=maps(w,h);r=np.hypot(x,y);t=np.arctan2(y,x)
    # Twisted coronal magnetic strands and broad roiling orange-red envelope.
    turbulence=field(11,x*np.cos(phase)-y*np.sin(phase),x*np.sin(phase)+y*np.cos(phase))
    granular=field(41,x*2+np.cos(phase)*.18,y*2+np.sin(phase)*.18)
    # Irregular jets / prominences at different angles; coherence across frames.
    jets=np.zeros_like(r)
    for a,amp,width in [(-2.5,.22,.29),(-1.38,.29,.17),(-.26,.13,.35),(1.08,.24,.33),(2.5,.15,.24)]:
        da=np.arctan2(np.sin(t-a-.09*np.sin(phase+a)), np.cos(t-a-.09*np.sin(phase+a)))
        jets+=amp*np.exp(-(da/width)**2)
    wall=.55+.17*jets+.026*np.sin(5*t+phase)
    limit=.79+jets+.055*(turbulence-.5)
    noise=S((turbulence-.16)*1.7)
    strands=(.5+.5*np.sin(7*t+r*45+granular*9+phase))**2
    structure=(.4+.6*noise)*(.35+.65*strands)
    magnetic=(.5+.5*np.sin(15*t+23*r+granular*11+phase))**5
    density=S((r-wall)/.035)*S((limit-r)/.12)*structure
    redhot=np.exp(-((r-wall-.045)/.08)**2)
    heat=S(density*.9+redhot*.40+granular*.15+magnetic*.42)
    rgb=np.stack([50+178*heat,8+101*heat**2,7+23*heat**3],-1)
    return rgba(rgb,S(density*.95+magnetic*.18*S((r-wall)/.08)*S((limit-r)/.08)),x,y)
def cloudbank(phase):
    w,h=420,260;x,y=maps(w,h)
    driftx=.07*np.cos(phase);drifty=.07*np.sin(phase)
    f=field(83,x*1.1+driftx,y*1.8+drifty)
    detail=field(103, x*3+drifty,y*4+driftx)
    broad=np.exp(-((y-.06+.18*np.cos(x*3.3)+.16*(f-.5))/.58)**2)
    upper=.35+.65*np.sin(3.2*x+2.2*y+f*5+phase)**2
    density=S((f-.27)*2.4)*broad*(.64+.36*detail)
    rim=S((detail-f+.2)*2.6)*upper
    vein=(.5+.5*np.sin(9*x-10*y+detail*8+phase))**5
    fire=S((rim*.55+density*.2+vein*.37)*(.8+.2*np.sin(x*4+y*3+phase)**2))
    heat=S((fire*.85+density*.25))
    # Magmatic dust seen through smoke, not a translucent LED cloud shape.
    rgb=np.stack([22+198*heat,7+91*heat**1.7,10+17*heat],-1)
    return rgba(rgb,S(density*.98),x,y)
def impact(phase):
    w,h=384,160;x,y=maps(w,h)
    r=np.hypot(x,y)
    t=np.arctan2(y,x)
    n=field(36,x*2.2,y*2.7); detail=field(74,x*6.2,y*5.2)
    # Textured wavefront with irregular broken cracks of molten stone, interior charcoal.
    rad=.55+.13*phase
    boundary=rad+.035*np.sin(11*t)+.06*(n-.5)
    wave=np.exp(-((r-boundary)/(.075+.045*phase))**2)
    tendril=(.5+.5*np.sin(t*17+n*11+r*5))**12
    tendril*=S((field(47,np.cos(t)*2,np.sin(t)*2)-.29)*2.2)
    lava=S((1-r/rad)*2.8)*tendril
    crater=np.exp(-(r/(.27+.12*phase))**2)
    rubble=S((detail-.43)*2.6)*(wave*.72+crater*.70)
    ash=S((n-.35)*2.6)*S((1-r/rad)*1.6)
    heat=S(wave*.74+tendril*wave*.17+lava*.54+rubble*.35)
    dark=crater*.6
    a=S(wave*.75+rubble*.62+lava*.68+dark*.65+ash*.35)
    rgb=np.stack([24+205*heat+17*ash,10+131*heat**2+9*ash,8+27*heat**3],-1)
    return rgba(rgb,a,x,y)
def pack(name,frames,cols,role,frame_ms=100):
    W,H=frames[0].size; rows=math.ceil(len(frames)/cols)
    atlas=Image.new('RGBA',(W*cols,H*rows))
    for i,im in enumerate(frames):
        ar=np.asarray(im)
        assert (ar[[0,-1],:,3]==0).all() and (ar[:,[0,-1],3]==0).all()
        assert not ((ar[:,:,3]>128)&(np.min(ar[:,:,:3],axis=-1)>200)).any()
        atlas.paste(im,((i%cols)*W,(i//cols)*H))
    from io import BytesIO
    b=BytesIO();atlas.save(b,'WEBP',lossless=True,method=6); data=b.getvalue()
    sha=hashlib.sha256(data).hexdigest()
    file=f'{name}-{sha[:8]}.webp'
    (DIR/file).write_bytes(data)
    return dict(file=file,frames=len(frames),cols=cols,rows=rows,cellW=W,cellH=H,
               atlasWidth=W*cols,atlasHeight=H*rows,frameMs=frame_ms,blend='source-over',pivot=W/2,foot=H/2,
               role=role,sha256=sha,bytes=len(data))
def main():
    ap=argparse.ArgumentParser();ap.add_argument('--preview',type=Path); a=ap.parse_args()
    data=json.loads((DIR/'provenance.json').read_text())
    plans={
      'vfx-ult-v8-corona':([crown(i*TAU/4) for i in range(4)],2,'Bổ sung: quầng nhật thực có vật chất và dòng lửa cong quanh đĩa nguyên bản.'),
      'vfx-ult-v8-ashsky':([cloudbank(i*TAU/3) for i in range(3)],3,'Bổ sung: mây tro nhiều tầng đỏ, phía sau nhân vật.'),
      'vfx-ult-v8-pressure':([impact(i/3) for i in range(4)],2,'Bổ sung: sóng ép mặt đất, viền dung nham, nền than đỏ; xoá dần sau hit.')
    }
    for n,(frames,cols,role) in plans.items():
        old=data['clips'].get(n)
        data['clips'][n]=pack(n,frames,cols,role)
        if old and old['file']!=data['clips'][n]['file']:(DIR/old['file']).unlink(missing_ok=True)
        if a.preview:
            a.preview.mkdir(parents=True,exist_ok=True)
            im=Image.new('RGB',frames[0].size,(23,14,16))
            im.paste(frames[len(frames)//2],(0,0),frames[len(frames)//2]);im.save(a.preview/(n+'.jpg'),quality=95)
    data['source']['v8Atmosphere']='Original offline numpy/Pillow material, scripts/hero/build-xich-nhat-atmosphere.py; added only, original eclipse, body and SFX unchanged. Seeded turbulence + native prop timeline.'
    (DIR/'provenance.json').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
    print('added MB',sum(c['atlasWidth']*c['atlasHeight']*4 for k,c in data['clips'].items() if 'v8-' in k)/2**20)
if __name__=='__main__':main()

