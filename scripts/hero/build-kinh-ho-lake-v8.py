#!/usr/bin/env python3
"""Kính Hồ Yêu – original 2D lake materials; reflected lotus uses the hero's own approved VFX.
Seeded NumPy/Pillow, offline; original source art and sound never overwritten.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import argparse, hashlib, io, json, math
import numpy as np
ROOT=Path(__file__).resolve().parents[2];DIR=ROOT/'assets/vfx/kinh-ho-yeu';TAU=2*np.pi
S=lambda n:np.clip(n,0,1)
def coords(w,h):
    y,x=np.mgrid[:h,:w].astype(np.float32)
    return 2*x/(w-1)-1,2*y/(h-1)-1
def fbm(seed,x,y):
    R=np.random.default_rng(seed);d=np.zeros_like(x)
    for size,amp in [(2,.32),(5,.26),(12,.19),(28,.14),(61,.09)]:
        for j in range(4):
            a=R.uniform(0,TAU);p=R.uniform(0,TAU)
            d+=np.sin((x*np.cos(a)+y*np.sin(a))*size+p)*amp/4
    return S(.5+d)
def rgba(rgb,a,x,y):
    a=S(a)*S((1-np.abs(x))/.065)*S((1-np.abs(y))/.065)
    a=np.uint8(np.round(a*255));rgb=np.uint8(np.clip(rgb,0,228));rgb[a==0]=0
    return Image.fromarray(np.dstack((rgb,a)),'RGBA')
def lake(phase):
    w,h=700,420;x,y=coords(w,h)
    depth=S((y+1)/2)
    # Narrow ripples in distant rows, wider in foreground: nonuniform perspective coordinates.
    X=x/(.55+.45*depth);Y=y*2.7/(.65+.55*depth)
    n=fbm(172,X*.9+.12*np.sin(phase),Y*.75+.12*np.cos(phase))
    micro=fbm(431,X*3.2+.09*np.cos(phase),Y*2.2-.09*np.sin(phase))
    waveA=np.sin(X*17+Y*9.3+n*4+phase)+np.sin(X*8.6-Y*16.8+n*3-phase)
    waveB=np.sin(X*24+Y*11.5+micro*7-phase*.85)
    waveC=np.sin(X*8.4-Y*23.5+n*5+phase)
    caustic=(S(1-np.abs(waveA)*.9)**8)*(.35+.65*S(waveB*.5+.5))
    caustic2=(S(1-np.abs(waveB+waveC)*.75)**6)*(.32+.68*n)
    ridges=S(caustic*.62+caustic2*.27)
    # Broad reflected bands and dark pools give the lake a physical surface.
    light=np.exp(-((x-.14+.12*np.sin(y*3))/.57)**2)*(.55+.45*depth)
    sheen=S((.38+.62*micro)*(.3+.7*light)*(.45+.55*np.sin(Y*12+n*9+phase)**2))
    edgeR=np.hypot(x/(.94+.04*np.sin(y*11)), y/(.91+.04*np.sin(x*12)))
    boundary=.91+.08*(n-.5)+.035*np.sin(x*18+y*10+phase)
    edge=S((boundary-edgeR)/.18)
    rim=np.exp(-((edgeR-boundary+.055)/.051)**2)
    blue=S(.10+.26*n+.34*sheen+.30*ridges)
    rgb=np.stack([5+104*ridges+18*blue,17+120*blue+52*ridges+20*rim,25+148*blue+50*ridges+21*rim],-1)
    a=edge*(.76+.23*n)
    return rgba(rgb,a,x,y)
def mist(phase):
    w,h=440,180;x,y=coords(w,h)
    n=fbm(74,x*1.2+.12*np.sin(phase),y*1.7+.12*np.cos(phase))
    m=fbm(118,x*4,y*2+.14*np.sin(phase))
    stripe=np.exp(-((y+.22*np.sin(x*4)+.16*(n-.5))/.45)**2)
    mass=S((n-.26)*2.4)*stripe
    rim=S((m-n+.24)*1.8)
    b=S(.35*mass+.55*rim)
    rgb=np.stack([10+59*b,31+128*b,43+168*b],-1)
    return rgba(rgb,mass*.73,x,y)
def ripple(progress):
    w,h=340,150;x,y=coords(w,h);r=np.hypot(x,y);theta=np.arctan2(y,x)
    n=fbm(451,x*2,y*3)
    a2=progress
    # Three broken wave fronts, different radii and thickness. Directional micro-ripples along arcs.
    ring=0
    for j in range(3):
        radius=.19+.58*progress-j*.105
        if radius<=0:continue
        boundary=radius+.021*np.sin(theta*8+progress*6+j)+.025*(n-.5)
        pieces=.38+.62*(.5+.5*np.sin(theta*12+progress*9+n*7+j))**2
        ring+=np.exp(-((r-boundary)/(.045+.02*j))**2)*pieces*(1-j*.18)
    v=S(ring);spray=np.exp(-((r-(.16+.56*progress))/.15)**2)*S((n-.36)*1.8)
    rgb=np.stack([11+98*v+22*spray,42+153*v+25*spray,63+159*v+10*spray],-1)
    return rgba(rgb,S(v*.88+spray*.22)*(1-.42*progress),x,y)
def reflect(original,meta,frame):
    # A physically upside-down reflection, narrower in y, bent by animated water stripes.
    w,h=300,144
    cw,ch=meta['cellW'],meta['cellH'];cols=meta['cols']
    a=original.crop((frame%cols*cw,frame//cols*ch,(frame%cols+1)*cw,(frame//cols+1)*ch)).convert('RGBA')
    a=a.transpose(Image.Transpose.FLIP_TOP_BOTTOM).resize((w-16,h-12),Image.Resampling.LANCZOS)
    A=np.zeros((h,w,4),np.float32)
    A[6:h-6,8:w-8]=np.asarray(a)
    x,y=coords(w,h);Y,X=np.mgrid[:h,:w];p=frame*.43
    sh=(2+5*(Y/h))*np.sin(Y*.31+p)+1.5*np.sin(Y*.72-p)
    xx=np.clip(np.round(X+sh).astype(int),0,w-1);d=A[Y,xx]
    fade=(1-Y/(h-1))**.38
    wave=.78+.22*np.sin(Y*.29+p)**2
    alpha=np.minimum(1,d[:,:,3]/255*fade*wave*1.32)
    # Color refraction keeps the recognizable lotus but removes white washed-out reflection.
    rgb=np.stack([d[:,:,0]*.43+8,d[:,:,1]*.94+23,d[:,:,2]*.9+23],-1)
    return rgba(rgb,alpha,x,y)
def shards(i):
    # Small hand-painted jade glass facets, not flat neon triangles.
    R=np.random.default_rng(730+i); q=3; w=h=112*q
    im=Image.new('RGBA',(w,h));d=ImageDraw.Draw(im)
    cx,cy=w/2,h/2
    # An irregular shard: finite asymmetric outline and split internal facets, with dark back.
    pts=[];n=5
    for j in range(n):
        a=-np.pi/2+j*TAU/n+R.uniform(-.18,.18)
        rad=R.uniform(.30,.44)*w
        pts.append((cx+math.cos(a)*rad*.78,cy+math.sin(a)*rad))
    inner=(cx+R.uniform(-.11,.1)*w,cy+R.uniform(-.09,.12)*w)
    d.polygon([(x+3*q,y+4*q) for x,y in pts],fill=(8,29,49,190))
    palette=[(25,94,118,215),(46,163,168,235),(12,55,85,236),(39,137,155,225),(83,190,193,234)]
    for j in range(n):
        color=palette[(j+i)%len(palette)];d.polygon([pts[j],pts[(j+1)%n],inner],fill=color)
    d.line(pts+[pts[0]],fill=(99,215,218,244),width=2*q)
    d.line([pts[0],inner,pts[3]],fill=(134,218,223,225),width=q)
    d.line([pts[1],inner],fill=(11,69,101,200),width=q*2)
    # Tiny engraved fracture streak makes it read like polished glass.
    d.line([((pts[0][0]+pts[1][0])/2,(pts[0][1]+pts[1][1])/2),
            (inner[0]-11*q,inner[1]+5*q),(pts[2][0],pts[2][1])],fill=(181,222,216,175),width=q)
    return im.resize((112,112),Image.Resampling.LANCZOS)
def save(key,frames,cols,role,ms=90):
    w,h=frames[0].size;rows=math.ceil(len(frames)/cols)
    im=Image.new('RGBA',(w*cols,h*rows))
    for i,fr in enumerate(frames):
        # Clear outermost boundary explicitly even after supersampling.
        ar=np.array(fr.convert('RGBA'));ar[[0,-1],:]=0;ar[:,[0,-1]]=0
        ar[:,:,:3]=np.minimum(ar[:,:,:3],228)
        ar[:,:,0]=np.minimum(ar[:,:,0],185)
        ar[ar[:,:,3]==0]=0
        assert not ((ar[:,:,3]>=128)&(np.min(ar[:,:,:3],-1)>200)).any()
        im.paste(Image.fromarray(ar,'RGBA'),((i%cols)*w,(i//cols)*h))
    b=io.BytesIO();im.save(b,'WEBP',lossless=True,method=6);data=b.getvalue();sha=hashlib.sha256(data).hexdigest();name=f'{key}-{sha[:8]}.webp';(DIR/name).write_bytes(data)
    return dict(file=name,frames=len(frames),cols=cols,rows=rows,cellW=w,cellH=h,atlasWidth=w*cols,atlasHeight=h*rows,frameMs=ms,blend='source-over',pivot=w/2,foot=h/2,
        generator='scripts/hero/build-kinh-ho-lake-v8.py (original seeded offline material; reflect uses the owner lotus clip)',role=role,sha256=sha,bytes=len(data))
def main():
    ap=argparse.ArgumentParser();ap.add_argument('--preview',type=Path);a=ap.parse_args()
    p=DIR/'provenance.json';m=json.loads(p.read_text());v=m['clips']['vfx-ultimate'];source=Image.open(DIR/v['file']).convert('RGBA')
    clips={
      'vfx-bd-lake-v8':([lake(i*TAU/4) for i in range(4)],2,'Mặt hồ sâu, phản quang tự nhiên, lớp vân nước biến thiên.'),
      'vfx-bd-lake-mist':([mist(i*TAU/2) for i in range(2)],2,'Mây nước xanh ngọc ở hai cấp độ xa gần.'),
      'vfx-bd-lake-ripple':([ripple(i/5) for i in range(6)],3,'Vân ba đợt sóng đứt khúc lan trên mặt hồ.'),
      'vfx-bd-lake-reflect':([reflect(source,v,i) for i in [12,14,16,18,20,23]],3,'Phản chiếu sen kính từ 6 khung chính của VFX owner, lật dọc, nén phối cảnh, khúc xạ, nhuộm màu.'),
      'vfx-bd-lake-jade':([shards(i) for i in range(8)],4,'Mảnh kính ngọc vẽ đa diện trong suốt, viền xanh và mặt tối, bay sau lần chạm native.')
    }
    for k,(frames,cols,role) in clips.items():
        old=m['clips'].get(k);m['clips'][k]=save(k,frames,cols,role)
        if old and old['file']!=m['clips'][k]['file']:(DIR/old['file']).unlink(missing_ok=True)
        if a.preview:
            a.preview.mkdir(parents=True,exist_ok=True)
            im=Image.new('RGB',frames[0].size,(12,23,33));c=frames[len(frames)//2];im.paste(c,(0,0),c);im.save(a.preview/(k+'.jpg'),quality=95)
    m['source']['lakeV8']='Original offline painted layered water, reflections derived only from exact owner vfx-ultimate-3e7267cc.webp; script build-kinh-ho-lake-v8.py. Original art, clips, SFX untouched.'
    p.write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n')
    print('new decoded MiB',sum(c['atlasWidth']*c['atlasHeight']*4 for k,c in m['clips'].items() if k.startswith('vfx-bd-lake'))/2**20)
if __name__=='__main__':main()

