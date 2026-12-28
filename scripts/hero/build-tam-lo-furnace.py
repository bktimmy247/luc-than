#!/usr/bin/env python3
"""Offline, original RGBA paint for Tâm Lô Hồng Nữ's heart-bomb salvo.
Rebuild only this hero: python scripts/hero/build-tam-lo-furnace.py
Source: owner's heart-bomb arc motif. No sprites/recordings from another game.
"""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter
import numpy as np
from scipy.ndimage import distance_transform_edt
import math,json,hashlib,random
ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'assets/vfx/tam-lo-hong-nu'
SAT=lambda a: np.clip(a,0,1)
def rgba(col,a):
    arr=np.dstack([np.uint8(np.clip(col,0,235)),np.uint8(SAT(a)*255)])
    arr[[0,-1],:,3]=0;arr[:,[0,-1],3]=0
    return Image.fromarray(arr,'RGBA')
def noise(w,h,seed):
    r=np.random.default_rng(seed);out=np.zeros((h,w),np.float32)
    for n,amp in [(5,.38),(11,.27),(23,.17),(41,.11),(83,.07)]:
        tile=np.uint8(r.random((n,n))*255)
        out+=np.asarray(Image.fromarray(tile).resize((w,h),Image.Resampling.BICUBIC),np.float32)*amp/255
    return out
def maps(w,h,cy=.51,s=.39):
    Y,X=np.mgrid[0:h,0:w].astype(np.float32)
    return (X-w*.5)/(w*s),(h*cy-Y)/(h*s)
def heart(frame,heal=False):
    w,h=(164,176) if heal else (212,228)
    x,y=maps(w,h,.55,.37);p=frame/8*2*math.pi
    # Heart has a three-dimensional stone shell and bevels lit from upper left.
    q=((x*x+y*y-1)**3-x*x*y**3)<0
    dist=distance_transform_edt(q);outside=distance_transform_edt(~q)
    thick=SAT(dist/(w*.13));edge=SAT((dist+.2)/2);n=noise(w,h,2049);m=noise(w,h,4821)
    rim=np.exp(-((dist-2.5)/(w*.043))**2)*q
    height=np.sqrt(thick);dy,dx=np.gradient(height);nx=-dx*19;ny=-dy*19;norm=np.sqrt(1+nx*nx+ny*ny)
    directional=SAT((.60*nx-.48*ny+.64)/norm);specular=directional**7
    light=SAT(.14+.36*thick+.47*directional-.16*x+.12*y+.13*n)
    # Voronoi-like narrow branching fractures between solid uneven lava plates.
    rng=np.random.default_rng(5117);pts=rng.uniform([-1.35,-1.35],[1.35,1.4],(41,2));Ds=np.stack([(x-a)**2+(y-b)**2 for a,b in pts]);D=np.partition(Ds,1,axis=0)
    seam=np.exp(-((D[1]-D[0])/(.017+.013*n))**2)*q*SAT((m-.20)*3)
    inner=SAT((n-.43)*2.5)*thick
    curve=.5+.5*np.sin(8.2*np.arctan2(y,x)+13*np.sqrt(x*x+y*y)+p+n*4)
    hot=SAT(seam*(.7+.3*math.sin(p))+rim*.65+inner*.38)
    if heal:
        # Real recovery uses a distinct jade/gold heart so damage and heal read separately.
        col=np.stack([22+78*light+105*hot,55+120*light+48*hot,38+80*light+6*hot],-1)
        aura=np.exp(-outside**2/(w*.065)**2)*.34
        ar=np.stack([18+90*n,98+104*n,39+67*n],-1)
    else:
        # Burgundy obsidian, blood-red molten seams and copper/gold rim glints.
        plate=SAT((m-.25)*1.8)*(.2+.8*light)
        col=np.stack([12+103*light+105*hot+15*specular,4+18*plate+121*hot+33*specular,9+38*plate+29*hot+14*specular],-1)
        mottled=SAT((n-.3)*1.65)
        col*=np.stack([.84+.16*mottled,.88+.12*mottled,.90+.10*mottled],-1)
        shine=SAT((.45-x)*1.45)*rim*.42
        col+=np.stack([32*shine,41*shine,17*shine],-1)
        aura=np.exp(-(outside/(w*.075))**2)*(.17+.22*n)
        ar=np.stack([110+90*n,14+63*n,20+34*n],-1)
    im=rgba(ar,aura*(~q))
    im.alpha_composite(rgba(col,edge*q))
    if not heal:
        # A physical burning fuse inserted in the notch rather than a floating sticker.
        d=ImageDraw.Draw(im,'RGBA');cx=w*.5;cy=h*.27;endx=cx+14+5*math.sin(p);endy=cy-25
        pts=[(int(cx-1),int(cy+10)),(int(cx+5),int(cy-1)),(int(cx+12),int(cy-11)),(int(endx),int(endy))]
        d.line(pts,fill=(54,22,22,255),width=7,joint='curve')
        d.line(pts,fill=(197,109,46,255),width=3,joint='curve')
        for j in range(5):
            a=j*2.399+p;rr=7+(j%3)*6
            xx=endx+math.cos(a)*rr;yy=endy+math.sin(a)*rr
            d.line([ (endx,endy),(xx,yy)],fill=(235,155+10*(j%4),63,int(195-20*j)),width=max(1,3-j//2))
        d.ellipse((endx-3,endy-3,endx+3,endy+3),fill=(235,186,86,240))
    return im
def trail(frame):
    w,h=286,112;x,y=maps(w,h,.5,.5);p=frame/8*math.tau;q=(x+1)/2
    n=noise(w,h,1690+frame%2);m=noise(w,h,1151);curve=.085*np.sin(q*14-p*1.2)
    r=(.52*(q**.62)+.065)*(.84+.24*n)
    z=np.abs(y-curve)/r
    soft=SAT(1-z)**1.2*SAT(q*7)*SAT((1-q)*7)
    flame=SAT((n-.18)*2.8)*(.61+.39*(.5+.5*np.sin(q*29-p+n*7)))
    hot=SAT((1-z)*2)*(.35+.65*flame)
    col=np.stack([70+165*hot,12+106*hot,24+55*hot],-1)
    return rgba(col,soft*(.27+.73*flame))
def blast(frame):
    w,h=280,268;x,y=maps(w,h,.51,.5);p=frame/10*math.tau
    r=np.sqrt(x*x+y*y);a=np.arctan2(y,x);n=noise(w,h,8214);m=noise(w,h,7725)
    # Irregular boiling lobes, compressed core, hot folds and charred smoke rim.
    shape=.79+.085*np.sin(a*7+p)+.06*np.sin(a*11-p*1.7)+.055*(n-.5)
    edge=SAT((shape-r)/.17)
    ridges=(.5+.5*np.cos(a*8.3+p*.9+n*6))**3
    lobes=np.zeros_like(r)
    for j in range(11):
        angle=j*math.tau/11+.14*math.sin(j*2.1+p)
        rr=.25+.13*math.sin(j*1.7+p)
        cx=rr*math.cos(angle);cy=rr*math.sin(angle)
        spread=.22+.08*math.cos(j*2.1)
        lobes+=np.exp(-((x-cx)**2+(y-cy)**2)/(spread*spread))
    lobes=SAT(lobes*.63)
    cloud=SAT((n-.19)*2.3)*(.53+.47*lobes)
    rim=np.exp(-((r-(shape-.14))/.075)**2)*edge
    core=np.exp(-((r-.20-.08*m)/.36)**2)
    heat=SAT(core*.76+ridges*.31+rim*.24+cloud*.32+lobes*.18)
    # No white pixels; golden core surrounded by ruby-orange and smoky garnet.
    col=np.stack([21+214*heat,5+138*heat**1.5,9+61*heat+35*rim],-1)
    op=edge*SAT(.16+cloud*.70+heat*.45)
    return rgba(col,op)
def ground(frame,heal=False):
    w,h=324,156;Y,X=np.mgrid[0:h,0:w].astype(np.float32)
    x=(X-w*.5)/(w*.5);y=(Y-h*.5)/(h*.5);r=np.sqrt(x*x+y*y);a=np.arctan2(y,x);p=frame/8*math.tau
    n=noise(w,h,9121);m=noise(w,h,3132)
    rr=r-(n-.52)*.12-.023*np.sin(a*13+p)
    ring=np.exp(-((rr-.72)/.052)**2)
    dust=np.exp(-((rr-.57)/.19)**2)*SAT((m-.22)*2.2)
    crack=(.5+.5*np.sin(a*19+rr*29+p+n*5))**12*np.exp(-((rr-.54)/.24)**2)
    A=SAT(ring*.85+dust*.46+crack*.32)*SAT((1-r)/.08)
    hot=SAT(.75*ring+.42*dust+.55*crack)
    if heal:C=np.stack([24+147*hot,51+151*hot,29+53*hot],-1)
    else:C=np.stack([43+192*hot,9+132*hot,17+48*hot],-1)
    return rgba(C,A)
def ember(i):
    w=h=44;r=random.Random(1100+i);im=Image.new('RGBA',(w,h));d=ImageDraw.Draw(im,'RGBA')
    cx,cy=22,22;pts=[(cx+math.cos(2*math.pi*j/7+i)*r.uniform(8,18),cy+math.sin(2*math.pi*j/7+i)*r.uniform(6,15)) for j in range(7)]
    d.polygon(pts,fill=(84,20,20,255));d.polygon([(x,cy+(y-cy)*.65-2) for x,y in pts],fill=(177+5*(i%6),55+10*(i%5),26,255));d.line(pts[:4],fill=(235,126+8*(i%5),41,230),width=2)
    return im
META={}
def pack(name,frames,cols=4,anchor=None):
    ims=frames;w,h=ims[0].size;n=len(ims);cols=min(cols,n);rows=math.ceil(n/cols);a=Image.new('RGBA',(w*cols,h*rows))
    for i,im in enumerate(ims):
        x=np.asarray(im).copy();x[:,:,:3]=np.minimum(x[:,:,:3],235);x[[0,-1],:,3]=0;x[:,[0,-1],3]=0
        a.paste(Image.fromarray(x,'RGBA'),(i%cols*w,i//cols*h))
    tmp=OUT/(name+'.webp');a.save(tmp,lossless=True,method=4);hh=hashlib.sha256(tmp.read_bytes()).hexdigest();f=OUT/(name+'-0-'+hh[:8]+'.webp');tmp.replace(f)
    META[name]={'frames':n,'cellW':w,'cellH':h,'frameMs':65,'blend':'source-over','pageFrames':n,'pivot':(anchor or (w/2,h/2))[0],'foot':(anchor or (w/2,h/2))[1],'role':'owner 28/12/2026 heart-furnace concept: original procedural textured RGBA, no white flash','pages':[{'file':f.name,'cols':cols,'rows':rows,'frames':n,'atlasWidth':a.width,'atlasHeight':a.height,'sha256':hh,'bytes':f.stat().st_size}]}
    print(name,a.size,round(a.width*a.height*4/2**20,3),f.stat().st_size)
pack('vfx-tamlo-heart',[heart(j) for j in range(8)])
pack('vfx-tamlo-trail',[trail(j) for j in range(8)],anchor=(258,56))
pack('vfx-tamlo-blast',[blast(j) for j in range(10)])
pack('vfx-tamlo-ground',[ground(j) for j in range(8)])
pack('vfx-tamlo-heal',[heart(j,True) for j in range(6)])
pack('vfx-tamlo-healground',[ground(j,True) for j in range(6)])
pack('vfx-tamlo-ember',[ember(j) for j in range(8)])
p=OUT/'provenance.json';d=json.loads(p.read_text())
for key in list(d['clips']):
    if key.startswith('vfx-tamlo-'):d['clips'].pop(key)
d['clips'].update(META)
d['furnaceUpgrade']={'source':'owner 28/12/2026: three heart-bomb volleys; upgrade by original layered molten heart, fuse, trail, floor ring, blast, embers, distinct ally recovery response. Native stagePlan, cues and domain unchanged.','generator':'scripts/hero/build-tam-lo-furnace.py','decodedMiB':sum(p['atlasWidth']*p['atlasHeight']*4 for c in META.values() for p in c['pages'])/2**20,'encoding':'lossless RGBA, no near-white frames or hard atlas edges'}
p.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
# Review a clear composite of the offline assets only (NOT gameplay evidence).
preview=Image.new('RGBA',(720,480),(23,14,20,255))
preview.alpha_composite(heart(2).resize((202,217)),(12,20))
preview.alpha_composite(trail(1),(207,50))
preview.alpha_composite(blast(2).resize((235,225)),(475,3))
preview.alpha_composite(ground(3).resize((350,168)),(8,267))
preview.alpha_composite(heart(3,True).resize((135,145)),(380,264))
preview.alpha_composite(ground(2,True).resize((260,125)),(445,345))
preview.convert('RGB').save(ROOT.parent/'tamlo-art-preview.jpg',quality=94)
