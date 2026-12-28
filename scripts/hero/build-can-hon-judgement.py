#!/usr/bin/env python3
"""Cân Hồn Phán Quan: original atmosphere ONLY. Native skull balance atlas is untouched.
Bakes non-white, edge-clear alpha sprites for the two-pass judgement scene.
Usage: python scripts/hero/build-can-hon-judgement.py assets/vfx/can-hon-phan-quan
       --stdout generates JSON + base64 without writing; --preview emits a JPEG in memory.
Requires Python3/numpy/Pillow. Never run in production or per animation frame.
"""
import argparse, base64, hashlib, io, json, math
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

PI=np.pi
def clamp(v): return np.clip(v,0,1)
def smooth(v):
    v=clamp(v); return v*v*(3-2*v)
def grid(w,h):
    y,x=np.mgrid[:h,:w].astype(np.float32)
    return (x-(w-1)*.5)/((w-1)*.5),(y-(h-1)*.5)/((h-1)*.5)
def noise(w,h,seed):
    rng=np.random.default_rng(seed)
    a=np.zeros((h,w),np.float32)
    for n,amp in [(5,.34),(13,.27),(29,.20),(69,.12),(151,.07)]:
        raw=np.uint8(rng.random((n,n))*255)
        a+=np.asarray(Image.fromarray(raw).resize((w,h),Image.Resampling.BICUBIC),np.float32)*amp/255
    return a
def shaded(rgb,alpha,x,y):
    # The two sides and all corners fade to real zero-alpha, not a dark rectangle.
    edge=smooth((1-np.abs(x))/.11)*smooth((1-np.abs(y))/.10)
    a=np.uint8(np.clip(alpha*edge,0,1)*255)
    a[[0,-1],:]=0; a[:,[0,-1]]=0
    c=np.stack(rgb,-1); c=np.uint8(np.clip(c,0,232))
    c[a==0]=0
    return Image.fromarray(np.dstack((c,a)),"RGBA")

def veil(p):
    w,h=420,500; x,y=grid(w,h); th=np.arctan2(y*1.18,x); r=np.hypot(x,y*1.18)
    turn=p*PI/2; n=noise(w,h,143); d=noise(w,h,371)
    # Asymmetric dark underworld vapour: thick turbulent cloud, bright purple rims
    # on folds and deep negative space in the middle. Secondary to native scales.
    distortion=.11*np.sin(th*7+turn)+.12*(n-.5)
    rr=r+distortion
    ring=np.exp(-((rr-.68)/(.20+.04*np.sin(th*5-turn)))**2)
    mist=np.exp(-((rr-.88)/.24)**2)*smooth((n-.29)*2.7)
    folds=.5+.5*np.cos(th*7-r*18+turn+8*n)
    torn=smooth((folds-.18)*1.47)*smooth((d-.18)*1.9)
    arcs=np.exp(-((rr-.65-.09*np.sin(3*th+turn))/.065)**2)*torn
    # Radial streaks are lit vapour inside the dark mass, not primitive rings.
    rays=(.5+.5*np.sin(th*15+turn*.6+n*10))**13*np.exp(-((rr-.50)/.40)**2)
    inner=smooth((.70-r)/.25)*smooth((n-.15)*2)*.30
    a=clamp((ring*(.68+.22*torn)+mist*.35+arcs*.20+inner)*.86)
    glow=clamp(arcs*.72+ring*torn*.18+rays*.17+mist*.06)
    rgb=(12+105*glow+15*ring,7+39*glow+8*mist,27+172*glow+26*ring)
    return shaded(rgb,a,x,y)

def floor(p):
    w,h=420,180; x,y=grid(w,h); th=np.arctan2(y,x); r=np.hypot(x,y);
    n=noise(w,h,771); d=noise(w,h,188); turn=p*PI/2
    rr=r+.045*np.sin(th*11+turn)+.055*(n-.5)
    bed=np.exp(-((rr-.51)/.40)**4)
    ash=np.exp(-((rr-.73)/.14)**2)*smooth((n-.17)*2)*(.50+.50*d)
    # torn violet fissures and smoky pressure rings in a textured elliptical footprint
    cracks=(.5+.5*np.sin(th*19+5*n+turn*.2))**14*np.exp(-((rr-.58)/.29)**2)
    edge=np.exp(-((rr-.72)/.055)**2)*(.35+.65*smooth((d-.25)*2.4))
    coil=(.5+.5*np.sin(th*6-r*12+turn+10*n))**8*bed
    a=clamp(.68*bed+.44*ash+.44*cracks+.30*edge)
    glow=clamp(edge*.72+cracks*.48+coil*.21+ash*.12)
    return shaded((12+107*glow,6+40*glow,24+183*glow),a,x,y)

def soul(p):
    w,h=240,300; x,y=grid(w,h); z=(1-y)*.5; turn=p*PI/3
    n=noise(w,h,826); d=noise(w,h,119)
    # Plume narrows to a hollow tip; S-curve from body towards pan, no rectangular edge.
    center=.15*np.sin(z*8+turn)+.10*np.sin(z*17-turn*.5)*z
    neck=.13+.46*np.maximum(0,np.sin(z*PI))**.65
    q=(x-center)/neck
    edge=clamp((1-np.abs(q))/.36)**.7*smooth(z/.08)*smooth((1-z)/.12)
    flow=.5+.5*np.sin(q*9-z*20+turn+8*n)
    folds=smooth((flow-.19)*1.5)*smooth((d-.18)*1.8)
    rim=clamp((np.abs(q)-.25)/.75)
    a=edge*(.42+.36*folds+.15*rim)
    glow=clamp(folds*.55+rim*.24+.13*n)
    # violet-blue torn soul-smoke; no white/yellow flame sheet
    return shaded((21+132*glow,8+48*glow,42+184*glow),a,x,y)

def shard(p):
    w=h=136; x,y=grid(w,h); n=noise(w,h,177+p)
    rng=np.random.default_rng(719+p)
    angles=np.sort(rng.uniform(0,2*PI,6)); rad=rng.uniform(31,52,6)
    pts=[(int(68+r*np.cos(t)),int(68+r*.80*np.sin(t))) for r,t in zip(rad,angles)]
    mask=Image.new("L",(w,h)); d=ImageDraw.Draw(mask); d.polygon(pts,fill=255)
    a=np.asarray(mask,np.float32)/255
    # Faceted fragments from the former iron balance: distinct dark metal planes,
    # purple scorch in the bevel, no identical star outline.
    metal=np.zeros((h,w),np.float32); gray=Image.new("L",(w,h)); g=ImageDraw.Draw(gray)
    for i,pt in enumerate(pts):
        q=pts[(i+1)%len(pts)]
        g.polygon([pt,q,(65,72)],fill=85+int((i*41+p*17)%100))
    metal=np.asarray(gray,np.float32)/255
    edge=Image.new("L",(w,h)); ed=ImageDraw.Draw(edge); ed.line(pts+[pts[0]],fill=190,width=2); ed.line([pts[1],(65,72),pts[4]],fill=110,width=1)
    bevel=np.asarray(edge,np.float32)/255
    gl=clamp(.20*metal+.19*n+.45*bevel)
    return shaded((25+145*gl,18+81*gl,31+175*gl),a,x,y)

SPECS={
 "vfx-judgement-veil":(veil,4,2,62,(210,250),"Judgement rear cloud folds and dark core, layered behind target"),
 "vfx-judgement-floor":(floor,4,4,62,(210,90),"Judgement dark floor pressure, projected fissures"),
 "vfx-judgement-soul":(soul,6,3,46,(120,150),"Translucent foreground soul plume, torn rim"),
 "vfx-judgement-shard":(shard,6,3,56,(68,68),"Small textured spectral metal fragments"),
}
def bake_balance():
    p=Path(__file__).resolve().parents[2]/'assets/vfx/can-hon-phan-quan/vfx-ultimate-66a16e2c.webp'; data=p.read_bytes(); assert hashlib.sha256(data).hexdigest()=='66a16e2c70c65abc5d939d27e698698ff64bac1dfabfc0b494d56b893ea2d810'
    src=Image.open(io.BytesIO(data)).convert('RGBA');cw,ch=224,176;atlas=Image.new('RGBA',(cw*4,ch*4));preview=Image.new('RGB',(cw*5,ch),(16,9,23))
    for k,f in enumerate(range(6,19)):
        cell=src.crop(((f%8)*456+86,(f//8)*256+9,(f%8)*456+368,(f//8)*256+231)).resize((cw-4,ch-4),Image.Resampling.LANCZOS)
        # Material grade only: keep owner's alpha, geometry and relative texture. Lift narrow metal tones,
        # use source luminance to warm steel skull/engraved brass; purple fire and vortex remain purple.
        pix=np.asarray(cell).astype(np.float32);rgb=pix[:,:,:3]/255;alpha=pix[:,:,3]
        m=rgb.max(axis=-1);mn=rgb.min(axis=-1);sat=(m-mn)/(m+.04);lum=rgb[:,:,0]*.24+rgb[:,:,1]*.62+rgb[:,:,2]*.14
        neutral=np.clip((.40-sat)/.28,0,1)*np.clip(lum*6,0,1)
        warm=np.clip((rgb[:,:,0]-rgb[:,:,2]+.04)*5,0,1)*np.clip(lum*2.7,0,1)
        metal=np.maximum(neutral,warm)*np.clip((.62-lum)*4,0,1)*np.clip((m-.045)*7,0,1)
        # gamma-lift but preserve black depth, local RGB variation and source lighting.
        lifted=np.power(np.clip(rgb,0,1),.72)*.93
        br=np.power(np.clip(lum,0,1),.63)
        bronze=br[:,:,None]*np.array([1.17,.98,.67])+np.array([.10,.045,.006])*br[:,:,None]
        weight=(metal*.66)[:,:,None]
        out=np.clip(lifted*(1-weight)+bronze*weight,0,.78)
        pix[:,:,:3]=out*255
        pix[alpha==0,:3]=0
        framed=Image.new('RGBA',(cw,ch));framed.paste(Image.fromarray(pix.astype(np.uint8),'RGBA'),(2,2));atlas.paste(framed,(k%4*cw,k//4*ch))
        if k in [1,3,6,10,12]: preview.paste(framed,([1,3,6,10,12].index(k)*cw,0),framed)
    buf=io.BytesIO();atlas.save(buf,format='WEBP',lossless=True,method=6);b=buf.getvalue()
    meta={"file":"vfx-judgement-balance-"+hashlib.sha256(b).hexdigest()[:8]+".webp","frames":13,"cols":4,"rows":4,"cellW":224,"cellH":176,"atlasWidth":896,"atlasHeight":704,"frameMs":65,"blend":"source-over","pivot":112,"foot":88,"role":"Original sculpted skull balance, source frames 6–18, alpha-cropped and material grade for readable rear scale","generator":"scripts/hero/build-can-hon-judgement.py","keying":"Alpha preserved from owner original; fixed crop (86,9,368,231), no altered geometry, luminance-based metal polish, transparent two-pixel border; no near-white","sourceClip":"vfx-ultimate-66a16e2c.webp","sourceSha256":"66a16e2c70c65abc5d939d27e698698ff64bac1dfabfc0b494d56b893ea2d810","sourceFrames":[6,7,8,9,10,11,12,13,14,15,16,17,18],"sha256":hashlib.sha256(b).hexdigest(),"bytes":len(b)}
    assert hashlib.sha256(b).hexdigest()=='c1f11e0d6815735019ef520a7cf13aa418046a58565e7c0ef25e53ed01799877'
    return meta,b

def bake(only=None):
    result={}; previews=[]
    for key,(paint,n,cols,ms,pivot,role) in SPECS.items():
        if only and key!=only: continue
        imgs=[paint(i) for i in range(n)]; w,h=imgs[0].size;rows=(n+cols-1)//cols
        sheet=Image.new("RGBA",(w*cols,h*rows))
        for i,img in enumerate(imgs):
            px=np.asarray(img); a=px[:,:,3]
            assert max(int(a[0].max()),int(a[-1].max()),int(a[:,0].max()),int(a[:,-1].max()))==0
            assert not np.any((a>=128)&(px[:,:,:3].min(axis=2)>200))
            sheet.paste(img,((i%cols)*w,(i//cols)*h))
        buf=io.BytesIO(); sheet.save(buf,"WEBP",lossless=True,method=6)
        raw=buf.getvalue(); digest=hashlib.sha256(raw).hexdigest()
        meta=dict(file=f"{key}-{digest[:8]}.webp",frames=n,cols=cols,rows=rows,cellW=w,cellH=h,
            atlasWidth=w*cols,atlasHeight=h*rows,frameMs=ms,blend="source-over",pivot=pivot[0],foot=pivot[1],
            role=role,generator="scripts/hero/build-can-hon-judgement.py",keying="original seeded multi-scale texture; premultiplied-looking colour + true RGBA feather; zero alpha outer edges; no near-white",
            sha256=digest,bytes=len(raw))
        assert meta["atlasWidth"]*meta["atlasHeight"]*4<=12*2**20
        result[key]=(meta,raw)
        previews.append(imgs[1])
    if only in (None,'vfx-judgement-balance'):
        result['vfx-judgement-balance']=bake_balance()
    return result,previews

if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("out",nargs="?");p.add_argument("--stdout",action="store_true");p.add_argument("--preview",action="store_true");p.add_argument("--only",choices=tuple(SPECS)+('vfx-judgement-balance',));a=p.parse_args()
    result,previews=bake(a.only)
    if a.preview:
        if a.only: p.error("--preview uses the full set")
        stage=Image.new("RGBA",(860,680),(13,14,24,255));stage.alpha_composite(previews[0],(220,0));stage.alpha_composite(previews[1],(220,440));stage.alpha_composite(previews[2],(320,120));stage.alpha_composite(previews[3],(585,300))
        buf=io.BytesIO();stage.convert("RGB").save(buf,"JPEG",quality=90)
        print("JPEG:"+base64.b64encode(buf.getvalue()).decode())
    elif a.stdout:
        print(json.dumps({k:{"meta":meta,"base64":base64.b64encode(raw).decode()} for k,(meta,raw) in result.items()},separators=(",",":")))
    else:
        if not a.out: p.error("provide output directory")
        folder=Path(a.out);folder.mkdir(parents=True,exist_ok=True)
        for meta,raw in result.values(): (folder/meta["file"]).write_bytes(raw)
        print(json.dumps({k:v[0] for k,v in result.items()},indent=2))
