#!/usr/bin/env python3
"""Khiết Đan's own ice-meteor visual trial. Original offline sprite art, numpy + Pillow.
Bakes transparent, edge-feathered source-over sheets only. No game rules/timing or hero body edits.
"""
from pathlib import Path
import argparse, hashlib, math, json, io
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'assets/vfx/khiet-dan'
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
    w,h=600,272;u,v=xy(w,h);x=(u-.52)/.48;y=(v-.49)/.55;ph=p*TAU/6
    n=noise(w,h,543);f=noise(w,h,651,((12,.4),(31,.3),(67,.2),(131,.1)));m=noise(w,h,667)
    X=x/.93;Y=(y+.08+.17*np.sin(x*3.4+ph*.18))/.82;R=np.sqrt(X*X+Y*Y)
    den=smooth((1-R)/.24)*sat((n*.65+m*.35-.26)*2.8);sw=(.5+.5*np.sin(9*x+8*y+n*9+ph))**3;den*=.69+.31*sw
    light=sat((n-.30)*1.7+sw*.20);im=paint(np.stack((5+34*light,12+58*light,31+99*light),-1),den*.93)
    X=(x-.05)/.48;Y=(y+.02)/.88;a=np.arctan2(Y,X);r=np.sqrt(X*X+Y*Y);rr=r/(1+.005*np.sin(a*11)+.007*np.sin(a*17+1.6)+.007*(f-.5))
    alpha=smooth((1-rr)/.04);z=np.sqrt(sat(1-rr**2));relief=np.zeros_like(z);rng=np.random.default_rng(1701)
    for j in range(34):
        cx,cy=rng.uniform(-.85,.85,2);s=rng.uniform(.035,.27);q=np.sqrt((X-cx)**2+(Y-cy)**2)/s
        relief-=np.exp(-(q/.80)**4)*s*.85;relief+=np.exp(-((q-.93)/.19)**2)*s*.32
    height=(z+.39*(n-.45)+.19*(f-.42)+relief)*smooth((1-rr)/.06);dy,dx=np.gradient(height)
    illum=sat(.12+z*.65-.68*X-.43*Y-dx*8-dy*9);surface=sat(.42+.39*n+.37*f)
    fault=np.zeros_like(z)
    for t in [-2.6,-1.6,-.35,.95,2.1]:
        d=np.abs(np.angle(np.exp(1j*(a-t-.17*np.sin(r*21+t)-.06*np.sin(r*51+t)-.20*(n-.5)))))
        fault=np.maximum(fault,np.exp(-(d/(.019+.021*(1-r)))**2)*smooth((r-.10)/.26)*smooth((.98-r)/.20))
    rim=np.exp(-((rr-.955)/.041)**2)*smooth((-.6*X-.40*Y+.40)/.9);L=sat(illum*surface)
    rgb=np.stack((7+151*L+23*f,17+186*L+27*f,38+193*L+25*f),-1);rgb*=1-.82*fault[...,None];rgb+=np.stack((67*rim+16*fault,125*rim+126*fault,132*rim+153*fault),-1)
    im.alpha_composite(paint(rgb,alpha*.99))
    corona=np.exp(-((rr-1.10)/.19)**2)*sat((f-.24)*2.6)*(.6+.4*np.sin(a*8+ph)**2)
    im.alpha_composite(paint(np.stack((7+38*corona,28+104*corona,72+139*corona),-1),corona*smooth((1.46-rr)/.15)*.61))
    stars=Image.new('RGBA',(w,h));d=ImageDraw.Draw(stars);rng=np.random.default_rng(911)
    for j in range(136):
        xx=rng.integers(16,w-16);yy=rng.integers(12,h-12)
        if rr[yy,xx]<1.01 or R[yy,xx]>.91:continue
        k=int((1-R[yy,xx])**.5*(75+80*math.sin(ph+j*1.26)**2));s=.4+(j%13==0)*.8
        d.ellipse((xx-s,yy-s,xx+s,yy+s),fill=(100,179,235,k))
    im.alpha_composite(stars);im=matte(im,14);arr=np.array(im);arr[arr[:,:,:3].min(axis=2)>200,0]=200;return Image.fromarray(arr)
def meteor(i):
    w,h=216,432;u,v=xy(w,h);x=(u-.5)/.5;n=noise(w,h,386+i);f=noise(w,h,912+i,((18,.35),(52,.33),(107,.2),(201,.12)));q=noise(w,h,941+i,((5,.53),(13,.27),(37,.2)))
    gy=.748;rx=[.59,.67,.52,.63][i];ry=[.174,.174,.155,.168][i];dx=(x-[-.025,.02,-.06,.06][i])/rx;dy=(v-gy)/ry
    a=np.arctan2(dy,dx);r=np.sqrt(dx*dx+dy*dy);rr=r/(1+.105*np.sin(a*3+i*.85)+.09*np.sin(a*5+1.9*i)+.042*np.cos(a*11+i)+.18*(q-.5));rock=smooth((1-rr)/.026)
    rng=np.random.default_rng(53+i);ds=[];plates=[]
    for j in range(24):
        cx,cy=rng.uniform(-1.1,1.1,2);ds.append((dx-cx)**2+(dy-cy)**2+.065*np.sin(dx*11+dy*7+j)+.03*np.cos(dx*39-dy*25+j));plates.append(rng.uniform(-.20,.24))
    ds=np.stack(ds);ids=np.argmin(ds,axis=0);two=np.partition(ds,1,axis=0);cracks=np.exp(-((two[1]-two[0])/.028)**2)
    z=np.sqrt(sat(1-rr**2));hl=(z+q*.35+f*.21+np.take(plates,ids)*(1-cracks)*.48)*smooth((1-rr)/.13);Y,X=np.gradient(hl)
    illum=sat(.20+.47*z-.23*dx-.15*dy-4*X-6*Y+.19*n);ice=smooth((illum-.39)/.44)*sat((f-.23)*1.6)
    seam=cracks*smooth((rr-.36)/.3)*smooth((1-rr)/.035)*sat((n-.18)*1.55);ember=seam*smooth((dy+.35)/1.15)*smooth((f-.41)/.16);rim=np.exp(-((rr-.94)/.07)**2)*smooth((dy+.25)/.82)*sat(.46+f);br=sat(.05+illum*(.60+.32*n))
    rgb=np.stack((8+95*br+51*ice+62*rim+101*ember,16+132*br+55*ice+78*rim+40*ember,37+156*br+55*ice+64*rim-9*ember),-1);rgb*=1-.64*cracks[...,None]*(1-ice[...,None]);rgb+=np.stack((seam*23,seam*74,seam*103),-1)
    p=sat((v-.02)/(gy-.02));xc=x-.12*np.sin(v*9+i)*(1-p)-.062*np.sin(v*18+i);width=.035+.52*p**.92
    edge=np.exp(-(np.abs(xc)/(width+.01))**2.35)*smooth((v-.02)/.14)*smooth((gy+.11-v)/.17);turb=.56+.44*np.sin(xc*35+v*22+n*9+i)**2
    im=paint(np.stack((7+37*n,19+60*n,55+116*n),-1),edge*sat((q-.18)*1.62)*turb*.94)
    veins=(.5+.5*np.sin(xc*31+v*29+n*9+i))**5;side=np.exp(-((np.abs(xc)-width*.78-.08*(f-.5))/(.034+.069*p))**2);jet=np.exp(-((xc-.06*np.sin(v*11+i))/(.028+.125*p))**2)
    lit=sat(.24+.35*veins+.38*jet+.48*side)
    im.alpha_composite(paint(np.stack((13+152*lit,36+181*lit,94+154*lit),-1),edge*sat(veins*.51+jet*.65+side*.77)*(.55+.45*f)))
    bow=np.sqrt((dx/1.27)**2+(dy/1.13)**2);shock=np.exp(-((bow-1.13)/.105)**2)*smooth((dy+.65)/.78)*sat((f-.15)*1.65);halo=np.exp(-((bow-1.28)/.24)**2)*smooth((dy+.89)/.85)*sat((n-.16)*1.8);hot=smooth((dy-.18)/.69)*shock
    im.alpha_composite(paint(np.stack((24+112*shock+70*hot,43+142*shock+39*hot,85+136*shock-31*hot),-1),sat(halo*.70+shock*.92)));im.alpha_composite(paint(rgb,rock*.99))
    bits=Image.new('RGBA',(w,h));d=ImageDraw.Draw(bits)
    for j in range(50):
        sy=rng.uniform(18,gy*h-18);sx=w*.5+rng.normal(0,8+14*sy/h);s=rng.uniform(.8,4.7)*(.7+sy/h)
        if j%7==0:
            poly=[(sx-s,sy-s*.55),(sx+s*.37,sy-s*.81),(sx+s,sy+s*.58),(sx-.3*s,sy+s*.9)];d.polygon(poly,fill=(31,74,118,210));d.line(poly[:2],fill=(118,188,230,205),width=max(1,round(s*.27)))
        else:d.line((sx-.5*s,sy-6*s,sx,sy+s),fill=(88,164,233,140),width=max(1,round(s*.3)))
    im.alpha_composite(bits);im=matte(im,10);arr=np.array(im);arr[arr[:,:,:3].min(axis=2)>200,0]=200;return Image.fromarray(arr)
def pool(p):
    w,h=300,160;u,v=xy(w,h);x=(u-.5)/.5;y=(v-.50)/.5;q=TAU*p/8;r=np.sqrt(x*x+(y*1.02)**2);a=np.arctan2(y,x)
    n=noise(w,h,2242);f=noise(w,h,156,((11,.34),(29,.28),(66,.21),(132,.17)));rr=r+.062*np.sin(a*11+.7)+.045*np.sin(a*19-.6)+.09*(n-.5)
    bowl=np.exp(-(rr/.49)**3);ridge=np.exp(-((rr-.71)/.11)**2)*sat((n-.26)*2.22);glaze=np.exp(-((rr-.56)/.23)**2)*(.48+.52*n);rim=np.exp(-((rr-.73)/.024)**2)*sat((f-.22)*2.4);fiss=np.zeros_like(r)
    for i,t in enumerate([-.2,.44,1.03,1.62,2.28,2.94,-2.7,-1.9,-1.2,-.75]):
        dt=np.abs(np.angle(np.exp(1j*(a-t-.20*np.sin(r*13+i)-.13*(n-.5)))))
        fiss=np.maximum(fiss,np.exp(-(dt/(.022+.022*r))**2)*smooth((r-.15)/.25)*smooth((.94-r)/.1))
    wet=(.5+.5*np.sin(12*x+9*y+n*10+q))**6*glaze*.67;al=sat(bowl*.93+ridge*.88+glaze*.43+fiss*.76+rim*.8)*smooth((1-r)/.15);L=sat(.13+.32*f+ridge*.49+rim*.56+wet*.55)
    rgb=np.stack((8+72*L,16+132*L,38+170*L),-1);rgb*=1-.8*fiss[...,None];rgb+=np.stack((fiss*11,fiss*39,fiss*67),-1);im=paint(rgb,al)
    d=ImageDraw.Draw(im);rng=np.random.default_rng(76)
    for i in range(16):
        t=i*TAU/16+rng.uniform(-.1,.1);r0=rng.uniform(.64,.81);px=w/2+w*.5*r0*np.cos(t);py=h/2+h*.5*r0*np.sin(t);s=rng.uniform(2,8)
        d.polygon([(px-s,py),(px-.4*s,py-s*.65),(px+s*.7,py-s*.25),(px+s,py+s*.15)],fill=(25,57,89,174));d.line([(px-.4*s,py-s*.65),(px+s*.7,py-s*.25)],fill=(93,162,210,133),width=1)
    return matte(im,12)
def cloud(i):
    w,h=400,152;u,v=xy(w,h);x=(u-.5)/.5;y=(v-.48)/.5
    n=noise(w,h,923+i*35);m=noise(w,h,173+i*7,((10,.48),(25,.28),(61,.15),(115,.09)));den=np.zeros_like(x);L=np.zeros_like(x);rng=np.random.default_rng(50+i)
    for j in range(11):
        cx=rng.uniform(-.8,.8);cy=rng.uniform(-.24,.31);rx=rng.uniform(.17,.37);ry=rng.uniform(.21,.48);z=np.sqrt(((x-cx)/rx)**2+((y-cy)/ry)**2)+.11*(n-.4)
        den=np.maximum(den,smooth((1-z)/.45)*sat((m-.17)*1.6));L=np.maximum(L,np.exp(-((z-.70)/.22)**2)*smooth((cy-y+.21)/.32))
    B=sat(.17+.43*n+.33*L-.19*y);return matte(paint(np.stack((12+72*B,21+105*B,54+137*B),-1),den*smooth((1-np.sqrt(x*x+y*y))/.17)*.96),14)
def blast(p):
    w,h=300,248;u,v=xy(w,h);x=(u-.5)/.5;y=(v-.74)/.73;q=p/7;n=noise(w,h,829);f=noise(w,h,219,((10,.48),(29,.27),(67,.17),(143,.08)))
    den=np.zeros_like(x);L=np.zeros_like(x);rng=np.random.default_rng(838)
    for j in range(12):
        a=rng.uniform(-.95,.95);y0=rng.uniform(-.64,.05);cx=a*(.19+.62*q);cy=y0*(.33+.56*q)-.09+q*q*.13;rx=rng.uniform(.12,.25)*(.70+.77*q);ry=rng.uniform(.17,.30)*(.81+.47*q)
        r=np.sqrt(((x-cx)/rx)**2+((y-cy)/ry)**2)+.16*(n-.42);den=np.maximum(den,smooth((1-r)/.34)*sat((f-.16)*1.7));L=np.maximum(L,np.exp(-((r-.62)/.29)**2)*smooth((cy-y+.29)/.40))
    core=np.exp(-((x/(.11+.32*q))**2+((y+.2)/(.21+.21*q))**2))*np.exp(-q*5);den=sat(den*(.40+.60*(1-q*q))+core*.45)*smooth((1-abs(x))/.13)
    b=sat(.11+den*.22+L*.49+f*.23+core*.45);return matte(paint(np.stack((6+111*b,19+152*b,54+171*b),-1),den*.96),14)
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
      ('vfx-bd-night-sky',[nebula(i) for i in range(6)],3,'fractured winter moon: sculpted sphere, craters, dark terminator, corona'),
      ('vfx-bd-night-meteor',[meteor(i) for i in range(4)],2,'thick fractured ice-rock mass, torn plasma ropes, directional compression shell, tip at y=.91'),
      ('vfx-bd-night-pool',[pool(i) for i in range(8)],4,'crushed glacial pools, fragmented ice and residual seepage, foot anchor'),
      ('vfx-bd-night-cloud',[cloud(i) for i in range(3)],3,'volumetric clumped smoke, illuminated shoulders'),
      ('vfx-bd-night-blast',[blast(i) for i in range(8)],4,'ice impact plume: overlapping rising clumps, dense cold dust (no flash)'),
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
    pf.write_text(json.dumps(prov,ensure_ascii=False,indent=2)+'\n')
    print('Decoded MiB',sum(v['atlasWidth']*v['atlasHeight']*4 for k,v in prov['clips'].items() if k.startswith('vfx-bd-night-'))/2**20)
if __name__=='__main__':main()

