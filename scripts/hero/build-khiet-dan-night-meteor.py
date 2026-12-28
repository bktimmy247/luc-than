#!/usr/bin/env python3
"""Khiết Đan's own ice-meteor visual trial. Original offline sprite art, numpy + Pillow.
Bakes transparent, edge-feathered source-over sheets only. No game rules/timing or hero body edits.
"""
from pathlib import Path
import argparse, hashlib, math, json, io, wave
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'assets/vfx/khiet-dan'
AUDIO=ROOT/'assets/audio/sfx/khiet-dan'
sat=lambda x: np.clip(x,0.,1.)
TAU=2*math.pi
def xy(w,h):
    yy,xx=np.mgrid[0:h,0:w].astype(np.float32)
    return xx/(w-1),yy/(h-1)
def smooth(x):
    x=sat(x);return x*x*(3-2*x)
def noise(w,h,seed,layers=((6,.38),(13,.26),(31,.18),(69,.11),(141,.07))):
    r=np.random.default_rng(seed)
    out=np.zeros((h,w),np.float32)
    for n,a in layers:
        m=max(4,round(n*h/w)); small=np.uint8(r.random((m,n))*255)
        out+=np.asarray(Image.fromarray(small).resize((w,h),Image.Resampling.BICUBIC),np.float32)*(a/255.)
    return sat(out)
def matte(im,pad=12):
    a=np.array(im.convert('RGBA'),dtype=np.uint8);h,w=a.shape[:2]
    Y,X=np.mgrid[0:h,0:w];d=np.minimum.reduce([X,w-1-X,Y,h-1-Y])
    a[:,:,3]=np.uint8(a[:,:,3]*smooth(d/pad));a[a[:,:,3]==0,:3]=0
    return Image.fromarray(a)
def paint(rgb,a):
    a=np.uint8(sat(a)*255)
    rgb=np.uint8(np.clip(rgb,0,255))
    rgb[a==0]=0
    return Image.fromarray(np.dstack((rgb,a)),'RGBA')
def nebula(p):
    w,h=600,272;u,v=xy(w,h);x=(u-.50)/.5;y=(v-.52)/.5;q=p*TAU/6
    n=noise(w,h,2451);f=noise(w,h,89);detail=noise(w,h,157,((21,.5),(49,.3),(101,.2)))
    # Layered star-cloud arc with dark folds. Its arc opens low in the sky and has no vortex eye.
    wave=.13*np.sin(x*5.5+q)+.09*np.sin(x*2.2-.43*q)
    r=np.sqrt((x*.94)**2+((y-wave-.25)*.88)**2)
    bands=np.exp(-((y+.12+.23*x*x-wave)/.23)**2)
    fine=np.exp(-((y+.32+.28*x*x-wave-.06*(n-.5))/.055)**2)
    bank=sat((n-.19)*2.8)*np.exp(-((y+.08+.24*x*x-wave)/.33)**2)
    fold=np.exp(-((y+.40+.23*x*x-wave-.17*(n-.5))/.11)**2)*sat((f-.26)*2.1)
    base=np.exp(-((y+.01+.19*x*x-wave)/.51)**2)*sat((n-.23)*2.1)
    # Light curtains radiate from cold stars, broken by rolling clouds.
    curtains=np.exp(-((y+.22)/.52)**2)*(.5+.5*np.sin(x*28+q+f*7))**5
    a=sat(bank*.95+bands*.40+fine*.46+fold*.48+base*.60+curtains*.17)*(1-smooth((r-.66)/.39))
    light=sat((n-.28)*2.25)*(.55+.45*bands)
    rgb=np.stack((8+48*light+36*fine+19*detail+28*fold,18+101*light+86*fine+39*fold,51+168*light+45*fine+35*fold),axis=-1)
    canvas=paint(rgb,a)
    # Sparse tiny stars and glints baked in the sky; asymmetric, not a flat dotted ring.
    stars=Image.new('RGBA',(w,h));d=ImageDraw.Draw(stars)
    rng=np.random.default_rng(212)
    for i in range(90):
        xx=rng.integers(28,w-28);yy=rng.integers(25,h-28)
        z=((xx-w/2)/(w*.47))**2+((yy-h*.5)/(h*.46))**2
        if z>.94:continue
        tw=.57+.43*math.sin(q+i*1.618)**2
        k=float((1-z)**.55*tw);s=.65+(i%11==0)*1.05
        d.ellipse((xx-s,yy-s,xx+s,yy+s),fill=(137,195,238,int(180*k)))
        if i%17==0:
            d.line((xx-4,yy,xx+4,yy),fill=(113,183,232,int(105*k)),width=1)
            d.line((xx,yy-5,xx,yy+5),fill=(124,194,238,int(100*k)),width=1)
    canvas.alpha_composite(stars)
    return matte(canvas,15)
def meteor(i):
    w,h=216,432;u,v=xy(w,h);x=(u-.5)/.5;yy=v
    n=noise(w,h,144+i);fine=noise(w,h,884+i,((22,.45),(69,.35),(165,.2)))
    # The sprite points vertically down. Transparent padding surrounds the tip at y=.91.
    # A dark, dense blue crystal is wrapped in uneven plasma; the trailing channel opens towards the head.
    bend=.12*np.sin(yy*7+i*.94)*(1-yy);x0=x-bend
    ramp=np.maximum(0,1-np.abs(yy-.69)/.7)
    width=.085+.64*sat((yy-.02)/.86)**1.37
    outer=np.exp(-(np.abs(x0)/np.maximum(.04,width))**1.5)*smooth((yy-.04)/.19)*smooth((.93-yy)/.17)
    plasma=outer*sat(.36+1.15*n+fine*.42)
    # grain ridges cut through the plume rather than a plain tapered line
    ridge=np.exp(-((x0-.06*np.sin(yy*17.0+i))/.082)**2)
    striation=sat(.45+.55*np.sin(yy*73+x*18+10*n))**3
    bright=sat(.29+.66*n+.43*ridge+.23*striation)
    rgb=np.stack((10+83*bright+33*ridge,35+160*bright+35*ridge,107+142*bright),-1)
    im=paint(rgb,plasma)
    # side-branch light torn into two layers of thin, flowing shards (not a white core).
    veil=np.exp(-((np.abs(x0)-width*.78-.07*(fine-.4))/.11)**2)*outer
    rgb2=np.stack((20+67*fine,63+110*fine,158+70*fine),-1)
    im.alpha_composite(paint(rgb2,veil*.74))
    # Old owner's single clean comet supplies the recognizable luminous blue-pressure seam.
    # Rotate its diagonal to the same downward axis; lower the white energy into cyan, use no white RGB.
    old=Image.open(OUT/'vfx-ultimate-d72855eb.webp').convert('RGBA').rotate(-21,resample=Image.Resampling.BICUBIC,expand=True)
    box=old.getbbox()
    if box:
        old=old.crop(box).resize((int(w*.68),int(h*.83)),Image.Resampling.LANCZOS)
        a=np.asarray(old,dtype=np.float32)/255.;L=sat(a[:,:,:3].max(axis=-1)*.9+.10)
        art=paint(np.stack((16+72*L,54+154*L,118+126*L),-1),a[:,:,3]*.68)
        im.alpha_composite(art,(int((w-art.width)/2),max(7,int(h*.85)-art.height)))
    # Bright, irregular cyan envelope in front of the heavy head, shaded to a dark centre.
    gy=.806
    r=np.sqrt((x0/.59)**2+((yy-gy)/.147)**2)
    rim=np.exp(-((r-.73-.027*np.sin(x0*50+i))/.15)**2)*sat((fine-.16)*2)
    A=sat(rim*.83+np.exp(-(r/.68)**2)*.53)
    L=sat(.32+rim*.67+n*.32)
    im.alpha_composite(paint(np.stack((17+98*L,64+153*L,130+110*L),-1),A))
    # actual crystalline head, asymmetric tapered facets, deep blue shadows, bright azure bevels.
    shape=[(1,-50),(-24,-39),(-42,-13),(-36,13),(-23,30),(-4,43),(21,36),(39,16),(41,-11),(20,-35)]
    rng=np.random.default_rng(670+i);cx=w*.5;cy=h*.82
    pts=[(cx+x*(.91+.08*rng.random())+rng.uniform(-4,4),cy+y+rng.uniform(-4,4)) for x,y in shape]
    def poly(pp): return [(int(round(x)),int(round(y))) for x,y in pp]
    # draw shadow edge / bevels, then triangulate in a varied fan.
    d=ImageDraw.Draw(im)
    d.polygon(poly(pts),fill=(10,26,65,255),outline=(75,138,209,255),width=3)
    hub=(cx-6+i*2,cy-6);colors=[(30,84,161),(48,126,207),(87,181,236),(43,112,183),(18,50,117),(13,38,93),(30,80,171),(63,145,215),(57,138,213),(37,86,170)]
    # Texture each facet so it reads like rough transparent blue ice, not a flat polygon.
    for j in range(len(pts)):
        mask=Image.new('L',(w,h));md=ImageDraw.Draw(mask);md.polygon(poly([pts[j],pts[(j+1)%len(pts)],hub]),fill=250)
        al=np.asarray(mask,dtype=np.float32)/255.
        c=np.asarray(colors[(j+i)%len(colors)],np.float32)
        light=.63+.51*n+.30*fine+.17*np.exp(-((x0+.14)/.16)**2)
        C=np.stack((c[0]*light+12*fine,c[1]*light+9*fine,c[2]*light+8*fine),-1)
        im.alpha_composite(paint(C,al))
    d=ImageDraw.Draw(im)
    for j in [0,1,3,7,8]: d.line(poly([pts[j],hub]),fill=(133,192,239,175),width=1)
    # A branching icy vein across the luminous shoulder, with a dark fracture beside it.
    for j in range(3):
        qx=cx-20+j*13;qy=cy-18+j*4
        pp=[(qx,qy),(qx+6,qy+10),(qx+2,qy+21),(qx+10,qy+26)]
        d.line(poly(pp),fill=(18,48,90,225),width=2)
        d.line(poly([(x+1,y) for x,y in pp]),fill=(116,186,239,185),width=1)
    # thin crystalline internal glint, sharp enough to remain visible at mobile size.
    d.line(poly([pts[1],(cx-9,cy-29),(cx+7,cy-3),pts[4]]),fill=(125,198,241,235),width=2)
    # plume fragments and small snow grains, individually phase-static and animated by the flight.
    sp=Image.new('RGBA',(w,h));sd=ImageDraw.Draw(sp)
    for j in range(70):
        y=rng.uniform(60,cy-18);x=cx+rng.normal(0,8+14*y/h);s=rng.uniform(.5,2.1);a=int(rng.uniform(45,160))
        sd.ellipse((x-s,y-s*1.8,x+s,y+s*1.8),fill=(99,177,235,a))
    im.alpha_composite(sp)
    return matte(im)
def pool(p):
    w,h=300,160;u,v=xy(w,h);x=(u-.5)/.5;y=(v-.5)/.5
    q=TAU*p/8;r=np.sqrt(x*x+y*y);th=np.arctan2(y,x)
    n=noise(w,h,2793);f=noise(w,h,4174,((13,.4),(27,.3),(53,.20),(101,.10)))
    # Flattened glacial ripples with jagged crust and darker body.
    rr=r+.032*np.sin(th*13+q)+.02*(n-.5)
    edge=np.exp(-((rr-.72)/.042)**2);inner=np.exp(-((rr-.44-.018*np.sin(th*5-q))/.063)**2)
    crust=np.exp(-((rr-.60)/.12)**2)*sat((n-.29)*2.2)*(.55+.45*np.sin(th*7+q)**2)
    body=np.exp(-(r/.58)**2)*(.19+.37*n)
    rip=.08*(.5+.5*np.sin(r*42-th*3+q))**6*(1-r*smooth(r))
    a=sat(edge*.83+inner*.32+crust*.63+body+rip)*smooth((.98-r)/.14)
    # Fine frozen water caustics; the internal surface is broken, layered blue glass.
    caust=(.5+.5*np.sin(12*x+6*y+16*n+q))**7*(.5+.5*np.sin(9*x-8*y+13*f-q))**2
    caust*=smooth((.66-r)/.17)
    a=sat(a+caust*.29)
    L=sat(.13+edge*.66+inner*.34+crust*.45+f*.18+caust*.52)
    rgb=np.stack((8+96*L,27+141*L,60+171*L),-1)
    im=paint(rgb,a)
    # broken ice etched radial slivers close to outer lip, not crosshair lines.
    dd=ImageDraw.Draw(im);rng=np.random.default_rng(60)
    for j in range(21):
      a0=rng.uniform(0,TAU);rad=rng.uniform(.57,.72);x0=w/2+w*.5*rad*math.cos(a0);y0=h/2+h*.5*rad*math.sin(a0)
      dx=rng.uniform(2,8)*math.cos(a0+.9);dy=rng.uniform(1,5)*math.sin(a0+.9)
      dd.line((x0,y0,x0+dx,y0+dy),fill=(108,174,222,120),width=1)
    return matte(im)
def cloud(i):
    w,h=400,152;u,v=xy(w,h);x=(u-.5)/.5;y=(v-.5)/.5
    n=noise(w,h,503+i*25);f=noise(w,h,86+i)
    r=np.sqrt((x*.86)**2+(y*1.2+.1*np.sin(x*4+i))**2)
    den=sat((n-.25)*2.3)*(.6+.4*f)*smooth((1-r)/.35)
    L=sat(.18+n*.55+f*.26);rgb=np.stack((17+69*L,31+97*L,69+140*L),-1)
    return matte(paint(rgb,den*.86))
def blast(p):
    w,h=300,248;u,v=xy(w,h);x=(u-.5)/.5;y=(v-.70)/.68
    q=p/7;n=noise(w,h,912);f=noise(w,h,908,((13,.5),(35,.3),(91,.2)))
    r=np.sqrt(x*x+(y*.96)**2);ang=np.arctan2(y,x)
    reach=.20+.65*(1-(1-q)**2);rim=np.exp(-((r-reach*(1+.09*np.sin(ang*9)))/(.09+.08*q))**2)
    plume=np.exp(-((x/(.25+.45*q))**2+(y/(.45+.48*q))**2))*sat((n-.23)*2.5)
    # jagged needles climb through dense mist only above the ground plane.
    rays=(.5+.5*np.sin(ang*17+f*3))**7
    spray=rays*np.exp(-((r-.27-.44*q)/.26)**2)*smooth((-y+.10)/.4)
    fade=(1-q*.84)**1.4
    jet=np.exp(-((x/(.11+.23*q))**2+((y+.33)/(.34+.22*q))**2))*sat((f-.21)*2.6)
    coldNeedles=(.5+.5*np.sin(ang*12+f*2.5))**12*np.exp(-((r-.24-.45*q)/.23)**2)*smooth((-y+.03)/.36)
    A=sat(plume*.94+rim*.58+spray*.78+jet*.80+coldNeedles*.79)*fade*smooth((.99-r)/.13)
    L=sat(.15+plume*.72+rim*.55+spray*.67+jet*.76+coldNeedles*.89)
    rgb=np.stack((13+116*L,39+172*L,96+149*L),-1)
    im=paint(rgb,A)
    return matte(im,14)
def shards(i):
    # distinct little semi-translucent glass fragments with dark faces.
    w=h=64;im=Image.new('RGBA',(w,h));rng=np.random.default_rng(75+i)
    pts=[(32+rng.uniform(-7,7),5+rng.uniform(0,7)),(50+rng.uniform(-4,3),31+rng.uniform(-8,8)),(30+rng.uniform(-5,5),59-rng.uniform(0,5)),(13+rng.uniform(-3,3),33+rng.uniform(-8,8))]
    d=ImageDraw.Draw(im);d.polygon(pts,fill=(23,55,112,230))
    hub=(31,29)
    for j,c in enumerate([(99,185,239,245),(44,116,194,230),(25,66,140,220),(75,151,220,235)]):
        d.polygon([pts[j],pts[(j+1)%4],hub],fill=c)
    d.line([pts[0],hub,pts[2]],fill=(152,199,242,220),width=2)
    return matte(im,5)
def wav(name,final=False):
    # New non-musical original SFX, short cold pressure crack. Original three owner cues untouched.
    fs=44100;duration=.49 if final else .31;rng=np.random.default_rng(885 if final else 812)
    t=np.arange(int(fs*duration),dtype=np.float64)/fs;n=rng.normal(size=len(t))
    def band(lo,hi):
        f=np.fft.rfftfreq(len(t),1/fs);sp=np.fft.rfft(n)
        a=np.clip(f/lo-1,0,1)*np.clip(hi*1.5/np.maximum(f,1)-1,0,1)
        y=np.fft.irfft(sp*a,n=len(t));return y/(np.std(y)+1e-9)
    thump=np.sin(TAU*(78*t-45*t*t))*np.exp(-t/(.091 if final else .054))
    bite=(band(1400,7800)*np.exp(-t/.018)+.35*band(540,2300)*np.exp(-t/.071))
    tail=band(120,720)*np.exp(-t/.12)
    out=.28*bite+.27*thump+.17*tail
    for k in range(6 if final else 3):
        start=int(fs*(.04+k*.037));n0=min(len(t)-start,int(fs*.050))
        if n0<=0:continue
        r=band(2500,10000)[:n0]*np.exp(-np.arange(n0)/(fs*.012))
        out[start:start+n0]+=.09*r
    out*=np.minimum(1,t/.002)*smooth((duration-t)/.025)
    target=.36 if final else .19;out*=target/max(1e-8,np.max(np.abs(out)))
    with wave.open(str(AUDIO/name),'wb') as f:f.setparams((1,2,fs,len(out),'NONE','not compressed'));f.writeframes(np.int16(np.clip(out,-1,1)*32767).tobytes())
def make_sheet(clip,frames,cols,role):
    w,h=frames[0].size;rows=math.ceil(len(frames)/cols);im=Image.new('RGBA',(cols*w,rows*h))
    for i,fr in enumerate(frames):im.paste(fr,(i%cols*w,i//cols*h))
    b=io.BytesIO();im.save(b,format='WEBP',lossless=True,method=5,exact=True);data=b.getvalue()
    sha=hashlib.sha256(data).hexdigest();file=f'{clip}-{sha[:8]}.webp'
    (OUT/file).write_bytes(data)
    nwhite=0;edge=0
    raw=np.array(Image.open(io.BytesIO(data)).convert('RGBA'))
    for i in range(len(frames)):
        q=raw[i//cols*h:(i//cols+1)*h,i%cols*w:(i%cols+1)*w]
        nwhite+=int(np.sum((q[:,:,3]>=128)&(q[:,:,:3].min(axis=2)>200)))
        edge=max(edge,int(np.max(q[[0,-1],:,3])),int(np.max(q[:,[0,-1],3])))
    assert not nwhite and not edge,(clip,nwhite,edge)
    assert cols*w<=4096 and rows*h<=4096 and cols*w*rows*h*4<=12*2**20
    return {'file':file,'frames':len(frames),'cols':cols,'rows':rows,'cellW':w,'cellH':h,'atlasWidth':cols*w,'atlasHeight':rows*h,'frameMs':60,'blend':'source-over','pivot':w//2,'foot':h//2,'role':role,'generator':'scripts/hero/build-khiet-dan-night-meteor.py (original fixed-seed art, numpy + Pillow)', 'keying':'true alpha; padded feather; no near-white high-opacity pixels; source-over','sha256':sha,'bytes':len(data)}
def main():
    p=argparse.ArgumentParser();p.add_argument('--preview',type=Path);args=p.parse_args()
    groups=[
      ('vfx-bd-night-sky',[nebula(i) for i in range(6)],3,'distant midnight nebula / torn azure cloud banks'),
      ('vfx-bd-night-meteor',[meteor(i) for i in range(4)],2,'faceted ice meteor, head-first downward, tip at y=.91'),
      ('vfx-bd-night-pool',[pool(i) for i in range(8)],4,'rippled glacial ground pools, foot anchor'),
      ('vfx-bd-night-cloud',[cloud(i) for i in range(3)],3,'cold dust and foreground drifting snow bank'),
      ('vfx-bd-night-blast',[blast(i) for i in range(8)],4,'one-shot angular impact plume (no flash)'),
      ('vfx-bd-night-shards',[shards(i) for i in range(6)],6,'depth-shaded ice chips from meteor impact')
    ]
    pf=OUT/'provenance.json';prov=json.loads(pf.read_text())
    for key,frames,cols,role in groups:
        old=prov['clips'].get(key);row=make_sheet(key,frames,cols,role)
        if old and old['file']!=row['file']:(OUT/old['file']).unlink(missing_ok=True)
        prov['clips'][key]=row
        print(key,row['file'],row['atlasWidth'],row['atlasHeight'],row['bytes'])
        if args.preview:
            args.preview.mkdir(parents=True,exist_ok=True)
            for idx in [0,len(frames)//2]:
                bg=Image.new('RGBA',frames[idx].size,(16,27,47,255));bg.alpha_composite(frames[idx]);bg.convert('RGB').save(args.preview/f'{key}-{idx}.png')
    wav('night-crack.wav');wav('night-finale.wav',True)
    for cue,file in [('khiet-dan-ultimate-night-crack','night-crack.wav'),('khiet-dan-ultimate-night-finale','night-finale.wav')]:
        b=(AUDIO/file).read_bytes();prov['sfx'][cue]={'file':'khiet-dan/'+file,'source':'scripts/hero/build-khiet-dan-night-meteor.py (original synthesized filtered noise + transient/sub/earth ice crack, no music/voice)','sha256':hashlib.sha256(b).hexdigest(),'bytes':len(b)}
    pf.write_text(json.dumps(prov,ensure_ascii=False,indent=2)+'\n')
    print('Decoded MiB',sum(v['atlasWidth']*v['atlasHeight']*4 for k,v in prov['clips'].items() if k.startswith('vfx-bd-night-'))/2**20)
if __name__=='__main__':main()
