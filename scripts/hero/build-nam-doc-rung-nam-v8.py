#!/usr/bin/env python3
"""Nấm Độc Tiểu Vu: seed-painted dark fungal grove, moss, bodies, spore clouds and debris.
Original independent material, no source owner frame or sound replaced. NumPy/Pillow offline.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import argparse, hashlib, io, json, math
import numpy as np
ROOT=Path(__file__).resolve().parents[2];DIR=ROOT/'assets/vfx/nam-doc-tieu-vu';TAU=2*np.pi
S=lambda n:np.clip(n,0,1)
def coords(w,h):
    y,x=np.mgrid[:h,:w].astype(np.float32);return 2*x/(w-1)-1,2*y/(h-1)-1
def noise(seed,x,y):
    r=np.random.default_rng(seed);d=np.zeros_like(x)
    for freq,amp in [(2,.31),(5,.25),(11,.19),(26,.15),(61,.10),(103,.045)]:
        for j in range(5):
            a=r.uniform(0,TAU);p=r.uniform(0,TAU);d+=np.sin((x*np.cos(a)+y*np.sin(a))*freq+p)*amp/5
    return S(.5+d)
def rgba(rgb,a,x,y):
    a=S(a)*S((1-abs(x))/.04)*S((1-abs(y))/.04);ar=np.uint8(np.round(a*255));rgb=np.uint8(np.clip(rgb,0,225));rgb[ar==0]=0
    return Image.fromarray(np.dstack((rgb,ar)),'RGBA')
def layer(rgb,a,x,y):return rgba(rgb,a,x,y)
def ground(i):
    w,h=650,390;x,y=coords(w,h);p=(i+1)/4
    n=noise(71,x*2,y*2.7);micro=noise(172,x*4,y*5)
    r=np.hypot(x/(.95+.035*np.sin(y*18)),y/.85);theta=np.arctan2(y,x)
    edge=S((.95-r+.12*(n-.5)+.02*np.sin(theta*17))/.19)*S((p*.85+.28-r)/.35)
    # root paths: branching radial mycelium, blunt uneven edges, never single crisp circles.
    f1=abs(np.sin(theta*11+r*8+n*3));f2=abs(np.sin(theta*19-r*15+micro*4))
    veins=np.exp(-(f1/.065)**2)*S((p+.13-r)/.17)*( .45+.55*n)
    veins+=np.exp(-(f2/.045)**2)*S((p*.8+.05-r)/.18)*S((r-.20)/.25)*.58
    cracks=S(veins)*( .55+.3*np.sin(r*33+theta*7+n*3)**2)
    damp=S(.10+.54*n+.22*micro);leaf=S((micro-n+.06)*2)
    spot=S(.25+.5*np.sin(theta*5+n*7)**2)*np.exp(-((r-.55)/.36)**2)
    rgb=np.stack([8+22*damp+100*cracks+7*spot,15+36*damp+132*cracks+12*spot,10+24*damp+26*cracks+3*spot],-1)
    return rgba(rgb,edge*(.88+.12*leaf),x,y)
def mushroom(i):
    w,h=256,288;xx,yy=coords(w,h);x=xx;y=(yy+1)/2
    r=np.random.default_rng(362+i)
    capW=[.74,.71,.78,.63,.77,.71][i];cy=[.39,.46,.36,.51,.43,.42][i];ry=[.27,.22,.24,.20,.26,.22][i]
    twist=[-.09,.11,.03,-.12,.075,.01][i];base=.87
    n=noise(91+i,x*3,y*7);fine=noise(180+i,x*8,y*11);tex=36*(n-.5)+25*(fine-.5);gy,gx=np.gradient(n);bump=18*np.tanh((gx+gy)*25)
    out=Image.new('RGBA',(w,h))
    # Root contact, damp green moss at the feet.
    rad=np.hypot(x/.61,(y-base)/.065);a=np.exp(-rad**2)*.66
    rgb=np.stack([13+n*28,23+n*47,10+n*21],-1);out.alpha_composite(layer(rgb,a,xx,yy))
    # stalk, flared weighted root and narrow shaded neck; bent fibres follow axis.
    q=S((y-cy)/(base-cy));stemx=twist*np.sin(q*np.pi)*.9+twist*.3*(1-q)
    sw=.115+.09*q**4+.060*(1-q)**3;local=(x-stemx)/sw
    edge=S((1-np.abs(local))/.13)*S((y-cy+.03)/.045)*S((base-y)/.03)
    shade=S(np.sqrt(S(1-local**2))*.72+.27*(1-local)+.06)
    striae=.5+.5*np.sin((x-stemx)*123+q*8+n*3)
    r1=47+111*shade+tex+striae*22+bump;g1=29+77*shade+tex*.75+striae*14+bump*.5;b1=21+47*shade+tex*.45+striae*9
    out.alpha_composite(layer(np.stack([r1,g1,b1],-1),edge,xx,yy))
    # underside: ellipse projected downward; ribs converge at centre, cap overlaps upper half.
    u=(x-twist*.21)/capW;circle=S(1-u*u);bottom=cy+.096*np.sqrt(circle)
    top=cy-.070*np.sqrt(circle)
    gillA=S((1-abs(u))/.05)*S((y-top)/.014)*S((bottom-y)/.014)
    phi=np.arctan2((y-cy)*12,u);ribs=(.5+.5*np.cos(phi*32+fine*2))**6
    rim=np.exp(-((y-bottom+.013)/.012)**2)
    gl=S(.3+.4*circle+.22*n)
    grgb=np.stack([29+46*gl+68*ribs+42*rim,17+35*gl+42*ribs+58*rim,28+35*gl+24*ribs+12*rim],-1)
    out.alpha_composite(layer(grgb,gillA,xx,yy))
    # Rounded velvety purple cap: light gradient from upper-left, cool rim along lower edge.
    top=cy-ry*np.sqrt(circle)+.013*np.sin(u*18+i)*circle
    low=cy+.018*np.sqrt(circle)+.009*np.sin(u*14+i)
    aa=S((1-abs(u))/.04)*S((y-top)/.014)*S((low-y)/.018)
    vy=S((y-top)/np.maximum(.001,low-top))
    normal=S(np.sqrt(S(1-u*u))*(.98-vy*.79)+.15-.16*u)
    gloss=np.exp(-((u+.31)/.36)**2-((vy-.22)/.24)**2)
    lower=np.exp(-((vy-.87)/.075)**2)*.55
    coarse=S((n-.39)*1.8); fleck=S((fine-.57)*3.3)
    # Pigment varieties remain related to the original plum and moss-green mushrooms.
    pigment=[(52,26,96),(67,27,94),(46,27,84),(67,30,93),(57,25,98),(60,28,84)][i]
    R=pigment[0]+77*normal+49*gloss+32*lower+tex+34*fleck+bump
    G=pigment[1]+39*normal+43*gloss+27*lower+tex*.62+22*fleck+bump*.7
    B=pigment[2]+80*normal+46*gloss+37*lower+tex+39*fleck+bump
    # Small raised pale-green lichen scales grown into the cap, not pure glow.
    for j in range(32):
        sx=r.uniform(-capW*.8,capW*.8)+twist*.21;sy=r.uniform(cy-ry*.78,cy-.025);sz=r.uniform(.011,.034)
        rr=np.hypot((x-sx)/sz,(y-sy)/(sz*.65))
        sc=S((1-rr)/.22)*S(1-vy*.65)*.88;edgeSc=np.exp(-((rr-1.04)/.20)**2)*.44;shine=np.exp(-(((x-sx+sz*.17)/(sz*.38))**2+((y-sy+sz*.12)/(sz*.24))**2))
        R+=sc*103-edgeSc*31+shine*39;G+=sc*103-edgeSc*27+shine*40;B+=sc*11-edgeSc*28+shine*5
    out.alpha_composite(layer(np.stack([R,G,B],-1),aa,xx,yy))
    # Thin light of the gill rim, warm olive near base, dark occlusion on cap elsewhere.
    rim2=np.exp(-((y-low+.006)/.010)**2)*S((1-abs(u))/.13)
    out.alpha_composite(layer(np.stack([105+58*n,87+52*n,35+21*n],-1),rim2*.57,xx,yy))
    return out
def cloud(i):
    w,h=400,236;x,y=coords(w,h);p=(i+1)/4
    n=noise(393,x*2+i*.11,y*3);m=noise(821,x*5,y*5+i*.09)
    density=np.zeros_like(x)
    for j,(cx,cy,sx,sy) in enumerate([(-.48,.16,.34,.28),(-.17,-.04,.34,.47),(.17,.10,.41,.35),(.52,.07,.30,.28),(.13,-.34,.36,.29)]):
        X=(x-cx*(.6+.4*p))/(sx*(.67+.33*p));Y=(y-cy+.05*p)/(sy*(.72+.28*p));r=np.hypot(X,Y)
        puff=S((1.04-r+.25*(n-.5))/.60)
        density=1-(1-density)*(1-puff*(.60+.22*m))
    density=S(density*1.30);flow=S(density*(.68+.64*n));light=S(.25+.58*n+.24*(m-n))
    rim=S((density-flow+.11)*2.4)
    R=23+104*flow+48*light+29*rim;G=27+112*flow+52*light+35*rim;B=10+48*flow+18*light+11*rim
    alpha=S(density*.90+flow*.19)*(.84+.16*p)
    return rgba(np.stack([R,G,B],-1),alpha,x,y)
def moss(i):
    w,h=280,144;x,y=coords(w,h);n=noise(1720+i,x*3,y*3);m=noise(121+i,x*7,y*5)
    radius=np.hypot(x,y);phi=np.arctan2(y,x)
    p=(i+1)/6
    # Green spores clustered onto a wet mat; polygonal lichens and winding veins.
    edge=S((.92-radius+.18*(n-.5))/.30)
    fleck=S((m-.43)*3.5);thread=np.exp(-(np.sin(phi*9+radius*12+n*4)/.09)**2)*S((.95-radius)/.25)
    v=S((.39*n+.48*fleck+.25*thread)*p)
    rgb=np.stack([14+79*v,21+121*v,12+43*v],-1)
    return rgba(rgb,edge*(.45+.48*fleck+.12*thread),x,y)
def flake(i):
    w=h=96;x,y=coords(w,h);n=noise(851+i,x*5,y*5)
    th=np.arctan2(y,x);r=np.hypot(x*(.9+i*.02),y*(1.1-i*.02))
    boundary=.62+.07*np.sin(th*(4+i%3)+i)+.05*np.sin(th*9)
    edge=S((boundary-r)/.095);L=S(.5-.43*x-.28*y);gl=np.exp(-((x+.23)**2+(y+.19)**2)/.14)
    if i<5:rgb=np.stack([36+89*L+52*gl+12*n,55+102*L+47*gl+18*n,13+45*L+24*gl+12*n],-1)
    else:rgb=np.stack([47+72*L+28*gl,21+37*L+15*gl,54+58*L+34*gl],-1)
    return rgba(rgb,edge*(.75+.25*L),x,y)
def save(key,frames,cols,role,ms=100):
    w,h=frames[0].size;rows=math.ceil(len(frames)/cols);im=Image.new('RGBA',(w*cols,h*rows))
    for i,fr in enumerate(frames):
        ar=np.array(fr.convert('RGBA'));ar[[0,-1],:]=0;ar[:,[0,-1]]=0;ar[:,:,:3]=np.minimum(ar[:,:,:3],225);ar[:,:,0]=np.minimum(ar[:,:,0],190);ar[ar[:,:,3]==0]=0
        assert not ((ar[:,:,3]>=128)&(np.min(ar[:,:,:3],-1)>200)).any()
        im.paste(Image.fromarray(ar,'RGBA'),((i%cols)*w,(i//cols)*h))
    b=io.BytesIO();im.save(b,'WEBP',lossless=True,method=6);data=b.getvalue();sha=hashlib.sha256(data).hexdigest();name=f'{key}-{sha[:8]}.webp';(DIR/name).write_bytes(data)
    return dict(file=name,frames=len(frames),cols=cols,rows=rows,cellW=w,cellH=h,atlasWidth=w*cols,atlasHeight=h*rows,frameMs=ms,blend='source-over',pivot=w/2,foot=h/2,generator='scripts/hero/build-nam-doc-rung-nam-v8.py (seed-painted original material)',role=role,sha256=sha,bytes=len(data))
def main():
    ap=argparse.ArgumentParser();ap.add_argument('--preview',type=Path);a=ap.parse_args()
    p=DIR/'provenance.json';m=json.loads(p.read_text())
    specs={
      'vfx-bd-fungus-ground':([ground(i) for i in range(4)],2,'Lớp đất ẩm và mạng sợi nấm lan theo từng nhịp.'),
      'vfx-bd-fungus-bodies':([mushroom(i) for i in range(6)],3,'Thân nấm và mũ tím đa diện tự nhiên, chiếu sáng mềm, chân và gân nấm có chiều sâu.'),
      'vfx-bd-fungus-cloud':([cloud(i) for i in range(4)],2,'Khối bào tử vàng lục mềm, có lớp tối và sáng.'),
      'vfx-bd-fungus-moss':([moss(i) for i in range(6)],3,'Dấu sợi nấm và thảm rêu dính đất, còn sót lại sau khi nấm mọc.'),
      'vfx-bd-fungus-flakes':([flake(i) for i in range(8)],4,'Hạt bào tử và mảnh mũ nấm, sắc vàng lục/tím, bay có hướng.')}
    for k,(frames,cols,role) in specs.items():
        old=m['clips'].get(k);m['clips'][k]=save(k,frames,cols,role)
        if old and old['file']!=m['clips'][k]['file']:(DIR/old['file']).unlink(missing_ok=True)
        if a.preview:
            a.preview.mkdir(parents=True,exist_ok=True);fr=frames[len(frames)//2];im=Image.new('RGB',fr.size,(18,24,20));im.paste(fr,(0,0),fr);im.save(a.preview/(k+'.jpg'),quality=94)
    m['source']['fungusV8']='Original seed-painted offline fungal forest: darker purple caps, green-gold spores, damp ground. No replacement of native art or audio and no added gameplay condition.'
    p.write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n')
    print('new decoded MiB',sum(c['atlasWidth']*c['atlasHeight']*4 for k,c in m['clips'].items() if k.startswith('vfx-bd-fungus'))/2**20)
if __name__=='__main__':main()
