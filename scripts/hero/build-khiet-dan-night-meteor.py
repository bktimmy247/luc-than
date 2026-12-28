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
    w,h=600,272;u,v=xy(w,h);x=(u-.50)/.5;y=(v-.48)/.5;q=p*TAU/6
    n=noise(w,h,2451);f=noise(w,h,89);detail=noise(w,h,157,((21,.5),(49,.3),(101,.2)))
    # Frozen celestial gate: a massive irregular elliptical ice fracture in
    # the night sky. The open centre is dark and deep; blue pressure arcs and
    # refracted light converge around the rim. No rotating tornado body.
    # Phase variation is deliberately slight, preserving a stable silhouette.
    rad=np.sqrt((x/.93)**2+(y/.71)**2)
    th=np.arctan2(y/.71,x/.93)
    r=rad+.03*np.sin(th*11+q)+.025*np.sin(th*19-q*.75)+.075*(n-.5)
    mantle=np.exp(-((r-.73)/.235)**2)*sat((n-.14)*2.05)
    rim=np.exp(-((r-.71)/.047)**2)*(.55+.45*sat((f-.25)*2.1))
    frost=np.exp(-((r-.78-.035*np.sin(th*9+q))/.095)**2)*sat((detail-.22)*2.5)
    deep=np.exp(-((r-.47)/.29)**2)*sat((f-.18)*1.8)
    inner=np.exp(-((r-.57-.018*np.sin(th*7-q))/.038)**2)*sat((n-.23)*2.8)
    outer=np.exp(-((r-.87-.037*np.sin(th*8+q))/.055)**2)*sat((n-.22)*2.8)
    # broken concentric glacial pressure ridges, dense azure glow in the frost
    caust=(.5+.5*np.sin(th*21+r*24+f*8+q))**8
    chips=np.exp(-((r-.74)/.17)**2)*caust*sat((detail-.27)*2.2)
    trough=smooth((.63-r)/.23)*(.47+.34*n)
    # Light rays flow away from the ring. The asymmetrical blurred shoulders
    # disappear into the canvas margin, so no rectangular sky tile appears.
    rays=(.5+.5*np.sin(th*13+f*4+q*.8))**5*np.exp(-((r-.80)/.18)**2)*smooth((y+.69)/.35)
    A=sat(mantle*.65+rim*.86+frost*.55+deep*.48+inner*.53+outer*.54+chips*.71+trough*.79+rays*.40)*(1-smooth((rad-.88)/.18))
    L=sat(.15+.20*n+.59*rim+.47*frost+.21*inner+.40*outer+.46*chips+.25*rays)
    rgb=np.stack((5+94*L+13*frost,14+156*L+26*rim,38+201*L),-1)
    rgb*=1-.62*trough[...,None]
    canvas=paint(rgb,A)
    stars=Image.new('RGBA',(w,h));d=ImageDraw.Draw(stars);rng=np.random.default_rng(212)
    for i in range(117):
        xx=rng.integers(28,w-28);yy=rng.integers(25,h-28)
        z=((xx-w/2)/(w*.47))**2+((yy-h*.5)/(h*.46))**2
        if z>.94:continue
        tw=.57+.43*math.sin(q+i*1.618)**2;k=float((1-z)**.55*tw)
        s=.55+(i%11==0)*1.16
        d.ellipse((xx-s,yy-s,xx+s,yy+s),fill=(117,181,235,int(170*k)))
        if i%17==0:
            d.line((xx-4,yy,xx+4,yy),fill=(113,183,232,int(105*k)),width=1)
            d.line((xx,yy-5,xx,yy+5),fill=(124,194,238,int(100*k)),width=1)
    canvas.alpha_composite(stars)
    return matte(canvas,12)
def meteor(i):
    w,h=216,432;u,v=xy(w,h);x=(u-.5)/.5;yy=v
    n=noise(w,h,144+i);fine=noise(w,h,884+i,((22,.45),(69,.35),(165,.2)))
    coarse=noise(w,h,366+i,((7,.48),(17,.31),(43,.21)))
    # Four separate ice-covered bodies. Uneven mass, chipped shoulder, packed
    # frost and sharp fractured seams, rather than a synthetic polygon fan.
    gy=.791;rx=[.40,.52,.44,.36][i];ry=[.113,.092,.119,.128][i]
    dx=(x-[-.018,.055,-.045,.07][i])/rx
    dy=(yy-gy)/ry
    th=np.arctan2(dy,dx);r=np.sqrt(dx*dx+dy*dy)
    relief=1+.13*np.sin(th*3+i*.7)+.09*np.sin(th*5+2.8*i)+.067*np.cos(th*9+i)+.21*(coarse-.5)
    rr=r/relief
    rock=smooth((1-rr)/.038)
    # Simulate rounded, broken stone/ice depth with lit crags and compressed
    # fissures; Voronoi boundary distortions are sparse veins, not full facets.
    H0=np.sqrt(sat(1-rr*rr))+.32*(coarse-.5)+.12*(fine-.5)
    H0*=smooth((1-rr)/.14)
    dY,dX=np.gradient(H0)
    light=sat(.47-4.0*dX-9.8*dY+.42*H0+coarse*.27)
    rng=np.random.default_rng(656+i)
    distances=[]
    for k in range(15):
        xx=rng.uniform(-1.0,1.0);y0=rng.uniform(-.95,.95)
        distances.append((dx-xx)**2+(dy-y0)**2+.11*np.sin(dx*16+dy*11+k*.7)+.06*np.sin(dy*31-k))
    near=np.partition(np.stack(distances),1,axis=0)
    vein=np.exp(-((near[1]-near[0])/.045)**2)*sat((coarse-.28)*2.1)
    frost=sat((n*.55+fine*.45-.44)*2.8)*smooth((light-.36)/.52)
    edge=smooth((rr-.73)/.27)*smooth((1.04-rr)/.045)
    rimLight=edge*smooth((-(dx+.47*dy)+.48)/1.4)*sat(.4+.9*fine)
    pits=smooth((.33-fine)/.19)
    bodyColor=np.stack((8+42*light+57*frost+76*rimLight+29*vein-17*pits,
                        23+82*light+94*frost+88*rimLight+56*vein-25*pits,
                        48+130*light+74*frost+38*rimLight+61*vein-32*pits),-1)
    bodyColor*= (1-.62*vein[...,None]*smooth((.56-light)/.35)[...,None])
    # Trailing pressure cone: fragmented curved ribbons run along velocity,
    # taper behind the heavy head and split into smoky side wisps. The clear
    # negative spaces keep the direction readable between multiple bodies.
    v1=sat((yy-.035)/(gy-.035));bend=.16*np.sin(yy*6+i*.98)*(1-v1)+.09*np.sin(yy*12+i)
    xx=x-bend
    width=.052+(rx+.36)*v1**1.62
    outer=np.exp(-(np.abs(xx)/np.maximum(.025,width))**2.15)*smooth((yy-.02)/.13)*smooth((gy+.1-yy)/.13)
    stria=.35+.65*(.5+.5*np.sin(xx*49+(yy**.72)*18+n*7+i))**5
    knot=.52+.48*(.5+.5*np.sin(yy*35+coarse*7+i))**2
    den=outer*sat(.42+.88*n+.38*stria)*(.72+.28*knot)
    jet=np.exp(-((xx-.043*np.sin(yy*14+i))/(.032+.19*v1**1.17))**2)*outer
    torn=np.exp(-((np.abs(xx)-width*.76-.065*(coarse-.5))/(.042+.10*v1))**2)*outer
    drift=np.exp(-((np.abs(xx)-width*1.32-.065*np.sin(yy*25+i))/.065)**2)*smooth((yy-.19)/.24)*smooth((.86-yy)/.17)*sat((fine-.33)*1.9)
    luminous=sat(.27+.50*n+.43*stria+.37*jet)
    im=paint(np.stack((10+108*luminous,30+174*luminous,86+169*luminous),-1),den*.96)
    im.alpha_composite(paint(np.stack((20+82*fine+44*jet,50+154*fine+50*jet,118+123*fine),-1),sat(jet*.91+torn*.86+drift*.43)))
    # Plasma bow shock hugs the head and fans backward, leaving a broken
    # blue/cyan rim, not a continuously glowing vertical beam.
    R=np.sqrt((dx/(1.26+.13*np.sin(th*5+i)))**2+(dy/1.18)**2)
    hot=np.exp(-((R-1.08)/.14)**2)*sat((fine-.19)*2.05)
    mantle=np.exp(-((R-1.24)/.37)**2)*sat((coarse-.24)*2.3)*smooth((1.35-dy)/.6)
    L=sat(.24+.69*hot+.44*fine)
    im.alpha_composite(paint(np.stack((17+89*L,56+143*L,127+111*L),-1),sat(hot*.96+mantle*.65)))
    im.alpha_composite(paint(bodyColor,rock*.99))
    # Rough luminous erosion at the leading lower edge and tiny crystalline
    # chips trailing away. Pixel noise and crack branches persist at game size.
    bdy=rock*edge*smooth((dy+.4)/.7)*sat((n-.45)*2.4)
    im.alpha_composite(paint(np.stack((47+64*fine,117+95*fine,190+49*fine),-1),bdy*.77))
    sp=Image.new('RGBA',(w,h));sd=ImageDraw.Draw(sp)
    for j in range(87):
        sy=rng.uniform(28,gy*h-7);sx=w*.5+rng.normal(0,8+16*(sy/h));size=rng.uniform(.45,2.2);a=int(rng.uniform(48,180))
        if j%16==0:
            sd.polygon([(sx,sy-size*3),(sx+size,sy+size),(sx-size,sy+size*2)],fill=(80,155,218,a))
        else:
            sd.line((sx,sy-size*6,sx-.62*size,sy+size*1.3),fill=(91,174,235,a),width=max(1,round(size*.68)))
    im.alpha_composite(sp)
    return matte(im,10)
def pool(p):
    w,h=300,160;u,v=xy(w,h);x=(u-.5)/.5;y=(v-.5)/.5
    q=TAU*p/8;r=np.sqrt(x*x+y*y);th=np.arctan2(y,x)
    n=noise(w,h,2793);f=noise(w,h,4174,((13,.4),(27,.3),(53,.20),(101,.10)))
    # Flattened glacial ripples with jagged crust and darker body.
    rr=r+.044*np.sin(th*13+q)+.023*np.sin(th*19-q*.5)+.055*(n-.5)
    edge=np.exp(-((rr-.72)/.042)**2);inner=np.exp(-((rr-.44-.018*np.sin(th*5-q))/.063)**2)
    crust=np.exp(-((rr-.60)/.12)**2)*sat((n-.29)*2.2)*(.55+.45*np.sin(th*7+q)**2)
    body=np.exp(-(r/.58)**2)*(.18+.42*n)
    rip=.08*(.5+.5*np.sin(r*42-th*3+q))**6*(1-r*smooth(r))
    a=sat(edge*.91+inner*.44+crust*.72+body+rip)*smooth((.98-r)/.14)
    # Fine frozen water caustics; the internal surface is broken, layered blue glass.
    caust=(.5+.5*np.sin(12*x+6*y+16*n+q))**7*(.5+.5*np.sin(9*x-8*y+13*f-q))**2
    caust*=smooth((.66-r)/.17)
    a=sat(a+caust*.44)
    L=sat(.11+edge*.73+inner*.38+crust*.46+f*.22+caust*.70)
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
    plume=np.exp(-((x/(.31+.52*q))**2+(y/(.25+.42*q))**2))*sat((n-.23)*2.5)
    # jagged needles climb through dense mist only above the ground plane.
    rays=(.5+.5*np.sin(ang*17+f*3))**7
    spray=rays*np.exp(-((r-.27-.44*q)/.26)**2)*smooth((-y+.10)/.4)
    fade=(1-q*.84)**1.4
    jet=np.exp(-((x/(.09+.17*q))**2+((y+.14)/(.22+.16*q))**2))*sat((f-.21)*2.6)
    coldNeedles=(.5+.5*np.sin(ang*12+f*2.5))**12*np.exp(-((r-.24-.45*q)/.23)**2)*smooth((-y+.03)/.36)
    A=sat(plume*.81+rim*.63+spray*.77+jet*.65+coldNeedles*.79)*fade*smooth((.99-r)/.13)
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
      ('vfx-bd-night-sky',[nebula(i) for i in range(6)],3,'frozen celestial gate, fractured elliptical rim and star-cloud pressure'),
      ('vfx-bd-night-meteor',[meteor(i) for i in range(4)],2,'irregular eroded ice-meteor rock, fractured frost crust, dense tapered ion-tail, tip at y=.91'),
      ('vfx-bd-night-pool',[pool(i) for i in range(8)],4,'rippled glacial ground pools, foot anchor'),
      ('vfx-bd-night-cloud',[cloud(i) for i in range(3)],3,'cold dust and foreground drifting snow bank'),
      ('vfx-bd-night-blast',[blast(i) for i in range(8)],4,'low pressure plume and splintered frost blast (no flash)'),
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
