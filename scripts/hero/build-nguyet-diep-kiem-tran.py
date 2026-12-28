"""Nguyệt Diệp – Nhân Kiếm Hợp Nhất: owner sword from frame 0; original jade gate,
lunar mist, pressured wake, rippling pools and water-crystal shards. Deterministic.
Requires Python 3, numpy + Pillow, no external downloads.
Builds only named vfx-ult-nd-* aliases in Nguyệt Diệp's own provenance. Runtime draws
at the original 18 hit markers; these atlases have no combat behavior.
"""
from pathlib import Path
from PIL import Image, ImageDraw
import numpy as np
import json, math, hashlib
from functools import lru_cache
ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'assets/vfx/nguyet-diep'
M=12
PI=np.pi
TAU=2*PI
S=lambda a: np.clip(a,0.,1.)
def grid(w,h):
    y,x=np.mgrid[:h,:w].astype('float32')
    return x,y
@lru_cache(None)
def noise(seed):
    rng=np.random.default_rng(seed)
    z=np.zeros((512,512),np.float32)
    for n,a in [(7,.32),(13,.24),(27,.18),(61,.13),(121,.09),(233,.04)]:
        v=np.uint8(rng.random((n+1,n+1))*255)
        v[-1]=v[0];v[:,-1]=v[:,0]
        z += np.array(Image.fromarray(v).resize((512,512),Image.Resampling.BICUBIC),np.float32)*(a/255)
    return z
def at(u,v,seed):
    a=noise(seed)
    x=np.minimum(np.mod(u*511,511),510.9999); y=np.minimum(np.mod(v*511,511),510.9999)
    i=x.astype(int);j=y.astype(int);dx=x-i;dy=y-j
    return a[j,i]*(1-dx)*(1-dy)+a[j,i+1]*dx*(1-dy)+a[j+1,i]*(1-dx)*dy+a[j+1,i+1]*dx*dy
def gauss(q,c,s):return np.exp(-((q-c)/s)**2)
def color(a,b,t):return np.array(a)[None,None,:]+(np.array(b)-np.array(a))[None,None,:]*t[...,None]
def rgba(rgb,alpha,fade=10):
    # alpha feather inside EVERY cell. Clip near-white from the highest glints, preserving color hue;
    # a warm/Jade glow is not a white-out. Transparent pixels are RGB=0.
    h,w=alpha.shape; x,y=grid(w,h)
    feather=S(np.minimum.reduce([x,y,w-1-x,h-1-y])/max(1,fade))**1.45
    aa=np.uint8(S(alpha*feather)*255+.5)
    aa[0,:]=0;aa[-1,:]=0;aa[:,0]=0;aa[:,-1]=0
    v=np.float32(rgb);mn=v.min(axis=-1);v -= np.maximum(mn-197,0)[...,None]
    v=np.uint8(np.clip(v,0,250));v[aa==0]=0
    return Image.fromarray(np.concatenate([v,aa[...,None]],axis=-1))
def polar(w,h,rx=.90,ry=.88):
    x,y=grid(w,h);x=(x-(w-1)/2)/(w/2*rx);y=(y-(h-1)/2)/(h/2*ry)
    return x,y,np.sqrt(x*x+y*y),np.arctan2(y,x)

def gate(f):
    # Deep, faceted celestial disc: outer antique gold teeth, jade-metal tiers and a translucent taiji-like lunar lens.
    # Rotating detail phase is periodic; broad volumetric swirls inside, not a copied lightning ring.
    w,h=392,204;x,y,r,th=polar(w,h,.91,.87);p=f/M
    n=at(th/TAU+p*0.33,r*.9,317);m=at(th/TAU-p,r*1.33,519)
    turn=th-TAU*p
    wave=.5+.5*np.sin(turn*2 + r*9 + 4*n)
    fine=.5+.5*np.sin(turn*14-r*30+5*m)
    pulse=.82+.18*np.cos(TAU*p)
    # inner lens split in two interlocking jade-black currents
    swirl=S((np.sin(turn+2.8*r*np.pi+2.4*n)+.68)/1.5)
    lens=S((.78-r)/.07)*S(r/.06)*(.55+.38*n)
    ca=color([4,25,31],[32,145,109],swirl*.68+wave*.18)
    ca += (fine*wave*.22)[...,None]*np.array([42,90,51])
    haze=gauss(r,.86,.14)*(0.35+.65*wave)*pulse
    # Raised ring dark green stone with gold edge, alternating blade-shaped clasps.
    band=S((r-.685)/.018)*S((.91-r)/.024)
    tilt=S((.7+.3*np.cos(th+0.85))*(.43+.57*n))
    metal=color([6,44,47],[47,169,112],tilt)
    edge=gauss(r,.708,.012)+gauss(r,.896,.012)+gauss(r,.805,.009)*.55
    tooth=(S((np.cos(turn*24)-.38)/.5)**2)*gauss(r,.842+.018*np.sin(turn*24),.027)
    line=(S((np.cos(turn*12+.35)-.78)/.22))*gauss(r,.755,.037)
    gold=np.clip(.69*edge+.62*tooth+.35*line,0,1)
    metal=metal*(1-gold[...,None])+color([98,77,29],[231,184,78],.42+.45*tilt)*gold[...,None]
    aa=S(lens*.78+band*.98+haze*.37)
    rgb=(ca*lens[...,None]+metal*band[...,None]+np.array([34,171,115])*haze[...,None]*.42)/(lens[...,None]+band[...,None]+.42*haze[...,None]+1e-5)
    return rgba(rgb,aa,12)


def moon(f):
    # The actual moon formation: a carved, stone-dark outer disc, a heavy jade crescent cut from light,
    # gold veins/inscribed bronze ribs, and six luminous sword *seals* on the outer ring. No extra attack.
    w,h=428,324;x,y,r,th=polar(w,h,.92,.90);p=f/4
    n=at(x*.61+.23,y*.61+.5,741);m=at(x*1.2+.3,y*.8,859)
    halo=gauss(r,.85,.18)*(.35+.65*m)
    disk=S((.84-r)/.065)
    shadowR=np.sqrt((x-.295)**2+(y+.17)**2)
    rock=S((.78-r)/.025)*S((shadowR-.66)/.05)
    top=S(.42-y*.57+x*.30+n*.51)
    ridges=(.5+.5*np.sin(23*r+4*th+10*n))**5
    base=color([3,16,24],[24,73,68],S(.25+.44*n+.13*np.cos(th*2+TAU*p)))
    jewel=color([7,62,59],[98,220,140],S(.15+.62*top+.18*ridges))
    # Thin gold/green rim on moon's convex and concave sides, with depth from dark under-rims.
    brim=gauss(r,.762,.018)*S((shadowR-.62)/.07)
    cut=gauss(shadowR,.673,.024)*S((.81-r)/.07)
    vein=gauss(np.sin(7.6*x+6.3*y+12*n),0,.092)*rock*(.3+.7*m)
    glint=S(brim*.96+cut*.88+vein*.45)
    jewel=jewel*(1-glint[...,None])+color([123,177,67],[235,222,98],top)*glint[...,None]
    rr=S((r-.825)/.012)*S((.93-r)/.014)
    ribs=gauss(r,.842,.009)+gauss(r,.92,.010)+gauss(r,.886,.006)*.7
    rune=S((np.cos(th*32+TAU*p)-.74)/.26)*gauss(r,.895,.023)
    metal=color([9,33,39],[35,117,87],.24+.5*n)
    gold=S((ribs*.73+rune*.94))
    metal=metal*(1-gold[...,None])+color([117,120,53],[231,204,89],top)*gold[...,None]
    core=base*(1-rock[...,None])+jewel*rock[...,None]
    alpha=S(disk*.72+rock*.95+rr*.99+halo*.52)
    rgb=(core*disk[...,None]+metal*rr[...,None]+np.array([45,184,111])*halo[...,None]*.37)/(disk[...,None]+rr[...,None]+halo[...,None]*.37+1e-5)
    # Six tiny sword-shaped carved lantern seals; different silhouette from the physical falling blade.
    z=rgba(rgb,alpha,13);overlay=Image.new('RGBA',(w*2,h*2));d=ImageDraw.Draw(overlay)
    cx,cy=w,h
    for j in range(6):
        ang=j*TAU/6-PI*.5+(p-.5)*.16
        X=cx+math.cos(ang)*w*.746;Y=cy+math.sin(ang)*h*.718
        vx,vy=math.cos(ang),math.sin(ang);nx,ny=-vy,vx
        def q(r,a):return (X+vx*r+nx*a,Y+vy*r+ny*a)
        # Bronze plate, luminous jade center ridge and recessed engraved crosspiece.
        pts=[q(-30,0),q(-10,9),q(17,7),q(23,0),q(17,-7),q(-10,-9)]
        d.polygon(pts,fill=(6,31,35,250));d.line(pts+[pts[0]],fill=(221,188,75,240),width=3)
        d.polygon([q(-22,0),q(-8,3),q(15,3),q(19,0),q(15,-3),q(-8,-3)],fill=(111,239,160,254))
        d.line([q(9,-12),q(9,12)],fill=(214,184,80,250),width=4)
    z.alpha_composite(overlay.resize((w,h),Image.Resampling.LANCZOS));a=np.asarray(z)
    return rgba(a[:,:,:3],a[:,:,3]/255.,9)

def pool(f):
    # Low watery marked ground, a thick jade glazed rim, inner dark reflecting ripple, visible real gap between targets.
    w,h=264,112;x,y,r,th=polar(w,h,.89,.78);p=f/M
    n=at(th/TAU+p,r*.8,731)
    wave=.5+.5*np.sin(th*5+r*24-TAU*p+4*n)
    fill=S((.78-r)/.10)*(0.24+.42*n)
    ring=gauss(r,.77+.015*np.sin(th*8+TAU*p),.042)*(0.45+.55*wave)
    rim=gauss(r,.64,.026)*(0.5+.5*np.cos(th*12-TAU*p)**2)
    glow=gauss(r,.80,.12)*.34
    alpha=S(fill+ring*.9+rim*.65+glow)
    rgb=color([7,39,45],[56,168,116],S(fill+wave*.3))+np.dstack([96*ring+50*rim,52*ring+22*rim,22*ring+18*rim])
    return rgba(rgb,alpha,9)

def mist(f):
    # Material, not vector strokes: wide broken jade/cloud wash below the gate, horizontal billowing ribbons;
    # transparent at both ends/edges. All frames use circular phase offset.
    w,h=320,124;x,y=grid(w,h);x=(x-(w-1)/2)/(w/2);y=(y-(h-1)/2)/(h/2);p=f/M
    a=at(.5*x+p, .28*y+.14*np.sin(TAU*p),123)
    b=at(.9*x+.3+p, .8*y+.055*np.cos(TAU*p),431)
    curl=.5+.5*np.sin(8*x+4.2*y+4.2*a+np.sin(TAU*p))
    core=gauss(y,.12*np.sin(6*x+TAU*p),.46+.15*curl)*S((1-np.abs(x))/.28)
    body=S((a-.25)*2.3)*S((b-.20)*1.8)
    density=S(core*(.3+.65*body)*(.55+.45*curl))
    rgb=color([7,37,41],[62,170,127],S(body*.82+curl*.15))
    return rgba(rgb,density,10)

def wake(f):
    # Directional, tapered sleeve above sword tip. Axial velocity ribbons, dark on the inside, lit jade edges.
    # y=tip, so the complete wake remains behind the leading point while descending. No front shadow box.
    w,h=104,348;x,y=grid(w,h);x=(x-(w-1)/2)/(w/2);z=y/(h-1);p=f/8
    n=at(x*.52+z*.4,z*1.44-p,431);m=at(x*.75,z*2.3-p*2,685)
    rad=.08+.64*(S(np.sin(np.pi*z))**.85)*(.45+.55*z)
    c=.09*np.sin(z*12+TAU*p)*S(np.sin(np.pi*z))**.7
    q=(x-c)/(rad+.01)
    torn=S((1-np.abs(q))/.20)
    streak=(.5+.5*np.sin(16*x+6*n-z*5))**4
    flow=(.5+.5*np.sin(z*24+3*m-TAU*p))
    a=torn*(.56+.28*m+.28*flow+.22*streak)*S(z/.07)*S((1-z)/.045)
    b=S(.08+streak*.44+flow*.19+m*.30)
    edge=S((np.abs(q)-.3)/.7)
    rgb=color([3,18,31],[101,235,138],S(b+edge*.41))+np.dstack([76*streak,17*streak,15*streak])
    return rgba(rgb,a,8)
def pressure(f):
    # Local impact: heavy radial pressure, ripped jade wave and particulate spray; begins compact, blooms then dissipates.
    # One-use frames from impact through aftermath, not loop. Lens center anchored to target foot.
    w,h=280,174;x,y=grid(w,h);x=(x-(w-1)/2)/(w/2*.90);v=(y-(h-1)*.66)/(h*.35)
    p=f/(M-1);q=1-(1-p)**2.4
    n=at(x*.53+.31,v*.49+.23,826);m=at(x*.8-.2,v*.68+.35,919)
    r=np.sqrt(x*x+v*v);th=np.arctan2(v,x)
    rip=.016*np.sin(th*9+p*6+n*8)
    rr=.06+.84*q
    ring=gauss(r,rr+rip,.035+.035*p)*(0.75+.25*m)
    inner=gauss(r,rr*.56,.075+.032*p)*(0.35+.65*n)*.8
    skirt=gauss(r,rr*.77,.13+.068*p)*S((m-.18)*2.2)
    bloom=gauss(x,0,.20+.3*q)*gauss(v,-.12,.22+.14*q)*(.35+.65*n)*(1-p)**1.4
    # water-shards fan above the contact, with broken tapered, not straight, shapes
    dz=S(-v/.9);spike=S((.5+.5*np.cos(13*th+5*n)-.54)*3.0)**2
    spike *= S((-v-.04)/.1) * S((1.3+v)/.4) * gauss(r,.12+.60*q,.15+.1*p)
    a=S(ring*1.25+inner*.73+skirt*.95+bloom*.94+spike*1.25)*(.99-p*.90)
    light=S(ring*.85+bloom+.6*spike+inner*.2)
    rgb=color([2,30,40],[91,230,137],light)+np.dstack([91*ring+76*bloom,20*ring,2*ring])
    return rgba(rgb,a,9)

def shard(f):
    w,h=60,68;rng=np.random.default_rng(600+f)
    z=Image.new('RGBA',(w*3,h*3));d=ImageDraw.Draw(z);x,y=w*1.5,h*1.5
    a=np.sort(rng.uniform(0,TAU,6));R=rng.uniform(13,23,6)*3
    P=[(x+math.cos(v)*r,y+math.sin(v)*r*.65) for v,r in zip(a,R)]
    d.polygon(P,fill=(12,62,61,225));d.polygon([P[0],P[1],P[2],(x+5,y-5)],fill=(55,161,117,240))
    d.polygon([P[2],P[3],P[4],(x+5,y-5)],fill=(26,99,91,237))
    d.polygon([P[4],P[5],P[0],(x+5,y-5)],fill=(31,119,102,227))
    d.line(P[:3],fill=(141,208,143,245),width=3)
    z=z.resize((w,h),Image.Resampling.LANCZOS);a=np.asarray(z).copy()/1.;return rgba(a[:,:,:3],a[:,:,3]/255.,5)

def blade():
    # Exact owner's sword silhouette; padded crop from old vfx-ultimate frame 0, pointer at source (100,251).
    old=Image.open(OUT/'vfx-ultimate-c2b7a3bd.webp').convert('RGBA').crop((0,0,202,360))
    cell=old.crop((52,0,148,267))
    a=np.array(cell)
    # no border cut: original starts at row 1; top margin must be transparent, so place on new cell.
    z=Image.new('RGBA',(116,291));z.alpha_composite(cell,(10,11));a=np.asarray(z)
    return rgba(a[:,:,:3],a[:,:,3]/255.,7)

def pack(key,frames,origin,role,cols,frameMs=65):
    w,h=frames[0].size;n=len(frames);cols=min(cols,n);rows=math.ceil(n/cols)
    atlas=Image.new('RGBA',(cols*w,rows*h))
    for i,I in enumerate(frames):
        atlas.alpha_composite(I,(i%cols*w,i//cols*h))
        a=np.asarray(I)
        assert np.max(a[[0,-1],:,3])==0 and np.max(a[:,[0,-1],3])==0,(key,i,'edge')
        assert not np.any((a[:,:,3]>=128)&(a[:,:,:3].min(-1)>200)),(key,i,'near-white')
    tmp=OUT/f'.{key}.webp'
    atlas.save(tmp,lossless=True,method=5)
    digest=hashlib.sha256(tmp.read_bytes()).hexdigest()
    p=OUT/f'{key}-{digest[:8]}.webp';tmp.replace(p)
    return {'file':p.name,'frames':n,'cols':cols,'rows':rows,'cellW':w,'cellH':h,'atlasWidth':cols*w,'atlasHeight':rows*h,'frameMs':frameMs,'blend':'source-over','pivot':origin[0],'foot':origin[1],'role':role,'generator':'scripts/hero/build-nguyet-diep-kiem-tran.py','sha256':digest,'bytes':p.stat().st_size}

def main():
    f=OUT/'provenance.json';P=json.loads(f.read_text());C=P['clips']
    for k in list(C):
        if k.startswith('vfx-ult-nd-'):
            old=OUT/C[k]['file']
            if old.exists():old.unlink()
            del C[k]
    blocks=[('vfx-ult-nd-moon',[moon(i) for i in range(4)],(214,162),'carved jade lunar sword formation, 6 inscribed seals',2),('vfx-ult-nd-gate',[gate(i) for i in range(M)],(196,102),'Linh Kính nguyệt trận, twelve cyclic jewel frames',4),('vfx-ult-nd-pool',[pool(i) for i in range(M)],(132,56),'jade ground seal, behind the target',4),('vfx-ult-nd-mist',[mist(i) for i in range(M)],(160,62),'thin cloud bank with circular phase, no rectangle',4),('vfx-ult-nd-wake',[wake(i) for i in range(8)],(52,334),'tip-aligned descending current behind owner sword',4),('vfx-ult-nd-pressure',[pressure(i) for i in range(M)],(140,115),'one-shot jade ground-pressure splash',4),('vfx-ult-nd-shard',[shard(i) for i in range(8)],(30,34),'water-jade shards: different silhouettes',4),('vfx-ult-nd-sword',[blade()],(58,262),'exact owner sword from frame 0, tip at 58,262 after padding',1)]
    for key,frames,pivot,role,cols in blocks:
        C[key]=pack(key,frames,pivot,role,cols)
    f.write_text(json.dumps(P,ensure_ascii=False,indent=2)+'\n')
    count=0
    for key,c in C.items():
        if key.startswith('vfx-ult-nd-'):
            mb=c['atlasWidth']*c['atlasHeight']*4/2**20;count+=mb
            print(key,c['file'],c['bytes'],f'{mb:.2f} MiB')
    print('Total decoded new',round(count,2),'MiB')
    assert count<=16
if __name__=='__main__': main()
