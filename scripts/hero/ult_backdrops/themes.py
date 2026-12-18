"""Painted layers for the six ultimate backdrops (owner 14/12/2026). Own renderer, numpy + PIL only."""
import numpy as np, math
from PIL import Image, ImageDraw
import paint as P
W,H=800,435;S=.5            # full-frame cells (world 1600x870 at 0.5)
WG,HG=1024,557;SG=WG/1600   # ground cells
def frame_mask(xx,yy,S,top=260,side=230,bot=0,sidek=.85):
    X=xx/S;Y=yy/S;m=1-P.ss(0,top,Y)
    m=np.maximum(m,(1-P.ss(0,side,X))*sidek);m=np.maximum(m,P.ss(1600-side,1600,X)*sidek)
    if bot:m=np.maximum(m,P.ss(870-bot,870,Y)*.7)
    return m
def smoke_cell(seed,pal,light=(-.5,-.85),cell=120,top=300,side=260,bot=160,dens=1.0,warpamt=36,alpha=.95):
    xx,yy=P.grid(W,H);d,sh=P.smoke(seed,W,H,cell,light=light,warpamt=warpamt)
    F=frame_mask(xx,yy,S,top=top,side=side,bot=bot);U=P.unit_mask(xx,yy,S)
    a=P.ss(.36,.72,(d*(.45+.75*F)+.1*F)*dens)*(1-.85*U)
    c=P.ramp(sh*.85+d*.2-.08,pal)
    return c,a*alpha
def stack(imgs):
    w=max(i.width for i in imgs);h=sum(i.height for i in imgs);mode='RGBA' if any(i.mode=='RGBA' for i in imgs) else 'RGB'
    out=Image.new(mode,(w,h));y=0
    for i in imgs:out.paste(i.convert(mode),(0,y));y+=i.height
    return out
def sheet(cells,cols,cw,ch,mode='RGBA'):
    rows=(len(cells)+cols-1)//cols;out=Image.new(mode,(cols*cw,rows*ch))
    for i,c in enumerate(cells):out.paste(c.convert(mode),((i%cols)*cw,(i//cols)*ch))
    return out
def glow_sprite(size,colhex,core=18,halo=3,hal_a=.3):
    xx,yy=P.grid(size,size);c=size/2;r=np.hypot(xx-c+.5,yy-c+.5)/c
    g=np.exp(-r*r*core)+np.exp(-r*r*halo)*hal_a;g*=1-P.ss(.85,1,r)
    return P.to_rgb8(g[...,None]*P.col(colhex))
def rays(src,ang0,ang1,seed,width_cell=60,thr=(.58,.8),reach=(500,900),col='#ffffff',gain=.5,yfade=(300,870)):
    xx,yy=P.grid(W,H);X=xx/S;Y=yy/S;sx,sy=src;ang=np.arctan2(Y-sy,X-sx);dist=np.hypot(X-sx,Y-sy)
    occ=P.fbm(seed,4096,4,width_cell,5)[1];occ2=P.fbm(seed+1,4096,4,width_cell/4,3)[1]
    k=((ang-ang0)/(ang1-ang0)*4095).clip(0,4095).astype(int);inside=(ang>ang0)&(ang<ang1)
    r=P.ss(thr[0],thr[1],occ[k])*(.45+.55*P.ss(.4,.7,occ2[k]))*inside
    r*=np.exp(-((dist-reach[0])/reach[1])**2)*(1-.6*P.ss(yfade[0],yfade[1],Y))
    r*=.6+.8*P.fbm(seed+2,W,H,40,3)
    return r[...,None]*P.col(col)*gain
def pool(cx,cy,rx,ry,colhex,gain,seed=0):
    xx,yy=P.grid(W,H);X=xx/S;Y=yy/S;e=((X-cx)/rx)**2+((Y-cy)/ry)**2
    return (np.exp(-e*2.2)*(.6+.6*P.fbm(seed+40,W,H,50,3)))[...,None]*P.col(colhex)*gain

# ---------------------------------------------------------------- rockfall
def cracks():
    Wg,Hg=1024,557;Sg=Wg/1600;xx,yy=P.grid(Wg,Hg);X=xx/Sg;Y=yy/Sg
    cx,cy=1150,560;r=np.hypot(X-cx,(Y-cy)/.42)
    st=P.crack_strokes(7,n_main=11,L=640,w0=26,cx=cx,cy=cy)
    line=P.draw_strokes(st,Wg,Hg,Sg)
    core=P.draw_strokes(st,Wg,Hg,Sg,wmul=.35)
    crev=line;lip=np.clip(P.blur(line,2.2)*1.6-line,0,1)
    # lip lit from upper-left: shift
    lit=np.roll(np.roll(lip,-1,0),-1,1)
    rgb=np.ones((Hg,Wg,1),np.float32)*P.col('#0d0704')
    rgb=rgb*(1-lit[...,None])+lit[...,None]*P.col('#c49a62')
    a=np.clip(crev*.95+lit*.55,0,1)
    scorch=np.exp(-(r/260)**2)*(.55+.45*P.fbm(55,Wg,Hg,22,4))*.55
    rgb=(rgb*a[...,None]+P.col('#1c1008')*(scorch*(1-a))[...,None]);a=np.clip(a+scorch*(1-a),0,1);rgb=rgb/np.maximum(a,1e-3)[...,None]
    glow=P.blur(core,2)*2.2+P.blur(line,7)*1.1+P.blur(line,24)*.6
    grgb=np.clip(glow[...,None]*P.col('#ff8a2a')*.9+(core**1.5)[...,None]*P.col('#ffd890')*.8,0,1)
    return P.to_rgba8(rgb,a),P.to_rgb8(grgb)
def rockfall():
    pal=[(0,'#120b07'),(.35,'#33221a'),(.6,'#664528'),(.85,'#b07e46'),(1,'#e9b878')]
    cl=[P.to_rgba8(*smoke_cell(s,pal)) for s in (3,4)]
    light=rays((220,-420),.2,1.8,31,col='#ffb35c',gain=.42)+pool(1150,560,470,190,'#ff9a3a',.32)
    ga,gg=cracks()
    def puff(seed,size=128):
        xx,yy=P.grid(size,size);c=size/2;r=np.hypot(xx-c,yy-c)/c
        d=P.fbm(seed,size,size,22,4);a=np.clip((1-P.ss(.15,1,r+(d-.5)*.5))*1.2,0,1)*P.ss(.15,.6,d+.25)
        sh=np.clip(.45+(c-yy)/size*.9,0,1);rgb=P.ramp(sh*.75+d*.25,[(0,'#2e2016'),(.5,'#7a5a3c'),(1,'#d6b080')])
        return P.to_rgba8(rgb,a*.8)
    sp=[P.rock(s) for s in (11,12,13,14,15,16)]+[puff(21),puff(22)]
    return dict(cloud=stack(cl),light=P.to_rgb8(light),ground=stack([ga,gg]),sprites=sheet(sp,4,128,128),
                grade=(.5,.38,.3),ground_cells=('over','lighter'))

# ---------------------------------------------------------------- lantern-night
def moon_disc(size=256):
    xx,yy=P.grid(size,size);c=size/2;u=(xx-c)/(c*.5);v=(yy-c)/(c*.5);r=np.hypot(u,v)
    mu=np.sqrt(np.clip(1-r*r,0,1));inside=P.ss(1.0,.97,r)
    maria=P.fbm(61,size,size,40,4);crat=P.fbm(62,size,size,9,3)
    t=.62+.38*mu**.6-.28*P.ss(.5,.68,maria)+(crat-.5)*.25
    rgb=P.ramp(t,[(0,'#2a3450'),(.5,'#7d8aa6'),(.8,'#bcc6da'),(1,'#e8ecf6')])*inside[...,None]*.85
    halo=np.exp(-((r-1)*1.0)**2*3)*(r>.9)*.0
    glow=np.exp(-np.maximum(r-1,0)*3.2)*(r>=.97)*.35*P.ss(.97,1.0,r)
    rgb=rgb+glow[...,None]*P.col('#9fb8ff')
    return P.to_rgb8(rgb)
def lantern(seed,size=128,body='#ff6a2a',top='#ffcf6a'):
    xx,yy=P.grid(size,size);c=size/2;u=(xx-c)/(size*.5);v=(yy-size*.48)/(size*.5)
    halfw=.30+.06*(-v)                       # wider at the top
    inside=(np.abs(v)<.62)*P.ss(0,.03,halfw-np.abs(u))
    edgeT=P.ss(-.62,-.56,v);edgeB=1-P.ss(.56,.62,v);m=inside*edgeT*edgeB
    lum=np.clip(1-np.abs(u)/halfw,0,1)**.6*(.45+.55*P.ss(-.6,.6,v))     # flame low inside
    ribs=.85+.15*np.cos(u/halfw*np.pi*3.2)
    paper=P.fbm(seed,size,size,6,3)
    t=lum*ribs*(.85+.3*(paper-.5))
    rgb=P.ramp(t*1.1+.08,[(0,'#4a1206'),(.3,'#b8361a'),(.55,body),(.8,top),(1,'#fff4cc')])
    rim=(P.ss(-.62,-.6,v)*(1-P.ss(-.58,-.55,v)))*inside;rgb=rgb*(1-rim[...,None]*.7)
    flame=np.exp(-((u/.07)**2+((v-.5)/.08)**2))
    rgb=rgb+flame[...,None]*P.col('#fff0b0')*1.2
    return P.to_rgba8(rgb,np.clip(m+flame*.8,0,1))
def lantern_night():
    pal=[(0,'#070b18'),(.4,'#1a2440'),(.65,'#3a4a70'),(.85,'#8a9cc4'),(1,'#dfe8ff')]
    cl=[]
    for s in (71,72):
        c,a=smoke_cell(s,pal,light=(.7,-.7),cell=150,top=260,side=180,bot=120,dens=.95,warpamt=50,alpha=.85)
        xx,yy=P.grid(W,H);fog=P.fbm(s+5,W,H,90,4)*P.ss(500,870,yy/S)*.55*(1-.6*P.unit_mask(xx,yy,S))
        a2=np.maximum(a,P.ss(.35,.8,fog)*.6);c=np.where((a2>a)[...,None],P.ramp(fog,[(0,'#18203a'),(1,'#7a8cb8')]),c)
        cl.append(P.to_rgba8(c,a2))
    xx,yy=P.grid(W,H);X=xx/S;Y=yy/S
    halo=np.exp(-np.hypot(X-1290,Y-110)/260)*.55+np.exp(-np.hypot(X-1290,Y-110)/90)*.35
    light=halo[...,None]*P.col('#7f9cff')*.6
    light+=rays((1290,110),1.4,2.6,73,width_cell=40,thr=(.62,.85),reach=(200,700),col='#9fb4ff',gain=.25)
    # floor reflection of the moon: shimmering vertical streak + ripple breakup
    jit=(P.fbm(74,4,H,6,3)[1]-.5)*60;xo=X-1290-jit[None,:].T if False else X-1290-np.interp(Y,np.arange(H)/S,(P.fbm(74,H,4,5,3)[1]-.5)*70)
    band=np.exp(-(xo/(40+Y*.07))**2)*P.ss(320,430,Y)*(1-P.ss(620,860,Y))
    rip=np.asarray(Image.fromarray(P.fbm(77,W,H//8+4,6,3),'F').resize((W,H+32),Image.BICUBIC))[:H];stripes=P.ss(.4,.75,rip)*.9+.1
    light+=(band*stripes)[...,None]*P.col('#c9d6ff')*.22
    # ground: wet sheen cell (over) + lantern-glow pool (lighter)
    xg,yg=P.grid(WG,HG);Xg=xg/SG;Yg=yg/SG
    wet=P.fbm(75,WG,HG,90,3);sheen=P.ss(.35,.8,wet)*P.ss(290,400,Yg)*.22
    ga=P.to_rgba8(np.ones((HG,WG,3))*P.col('#0a1020'),sheen)
    warm=np.exp(-(((Xg-1150)/520)**2+((Yg-520)/230)**2)*2)*(.5+.6*P.fbm(76,WG,HG,40,3))
    gg=P.to_rgb8(warm[...,None]*P.col('#ff8a3a')*.35)
    sp=[lantern(1),lantern(2,body='#ff8c2a',top='#ffe08a'),glow_sprite(128,'#ff9a48',core=14,halo=2.6,hal_a=.5),
        glow_sprite(128,'#cfe0ff',core=60,halo=8,hal_a=.25)]
    return dict(cloud=stack(cl),light=P.to_rgb8(light),moon=moon_disc(),ground=stack([ga,gg]),sprites=sheet(sp,4,128,128),
                grade=(.3,.38,.62),ground_cells=('over','lighter'))

# ---------------------------------------------------------------- eyes
def eye_cell(w,h,open_,gaze=0.0,seed=0,iris_col=('#3a1a02','#b8620e','#ffc23a','#fff0a0'),glowing=True):
    """almond eye, lids at openness open_ (0..1), pupil shifted by gaze (-1..1)"""
    xx,yy=P.grid(w,h);u=(xx-w/2)/(w*.46);v=(yy-h/2)/(h*.46)
    lid=np.clip(1-u*u,0,1)**.75                      # half-height of the opening
    opening=lid*max(open_,1e-3)
    eye=P.ss(0,.06,opening-np.abs(v))*(np.abs(u)<1)
    # sclera: warm off-white, darker toward corners, veins
    corner=P.ss(.4,1,np.abs(u));sc=P.ramp(.85-.55*corner-.25*np.abs(v),[(0,'#0c0608'),(.5,'#2e1a18'),(1,'#6e4c36')])
    vein=P.ss(.0,.04,np.abs(P.fbm(seed+1,w,h,10,3)-.5))<1
    vn=(1-P.ss(0,.03,np.abs(P.fbm(seed+1,w,h,14,3)-.5)))*corner*.6
    sc=sc*(1-vn[...,None])+vn[...,None]*P.col('#8a1a10')
    # iris
    R=.62;ix=u-gaze*.35;iv=v*(h/w)*2.0*.46/0.46
    ir=np.hypot(ix,v*(h*.46)/(w*.46));th=np.arctan2(v,ix)
    stri=P.fbm(seed+2,512,4,6,4)[1];k=((th+np.pi)/(2*np.pi)*511).astype(int)
    t=.35+.65*(1-ir/(R*.42))+(stri[k]-.5)*.9
    irc=P.ramp(np.clip(t,0,1),[(0,iris_col[0]),(.4,iris_col[1]),(.75,iris_col[2]),(1,iris_col[3])])*1.15
    limb=P.ss(R*.33,R*.42,ir);irc=irc*(1-limb[...,None]*.85)
    irm=1-P.ss(R*.41,R*.43,ir)
    pup=(1-P.ss(.06,.09,np.abs(ix)*(1+0*v)+0))*(np.abs(v)<.9)   # vertical slit
    pup=(1-P.ss(0.05,0.08,np.abs(ix)/(1-np.clip(np.abs(v)*.9,0,.95))*.6))*irm
    rgb=sc*(1-irm[...,None])+irc*irm[...,None];rgb=rgb*(1-pup[...,None])+pup[...,None]*P.col('#050200')
    # lid shadow on top of the eyeball
    shadow=P.ss(-1,.2,-(v+opening*.2))*.0+P.ss(.0,.5,(-v)/(opening+1e-3))*.45
    rgb*= (1-shadow[...,None])
    spec=np.exp(-(((u+.18)/.06)**2+((v+.35*open_)/.12)**2))*irm*1.0
    rgb+=spec[...,None]*P.col('#fff4d0')*.7
    # lids: dark bronze skin with a thin lit rim
    rim=P.ss(-.08,0,opening-np.abs(v))*(1-P.ss(0,.08,opening-np.abs(v)))*(np.abs(u)<1)
    skin=np.clip(np.exp(-(np.abs(v)-opening).clip(0)*6)*(np.abs(u)<1.15)*np.clip(1.15-np.abs(u),0,1)*2,0,1)
    a=np.clip(eye+P.blur(skin,1.5)*.55,0,1)
    out=rgb*eye[...,None]+(1-eye[...,None])*P.ramp(.3+rim*.7,[(0,'#08040c'),(.6,'#2a1418'),(1,'#a06a30')])
    return P.to_rgba8(out,a)
def rune_circle(size=1024,col_='#ffcf5a'):
    xx,yy=P.grid(size,size);c=size/2;u=(xx-c)/c;v=(yy-c)/c;r=np.hypot(u,v);th=np.arctan2(v,u)
    ring=lambda r0,w:np.exp(-((r-r0)/w)**2)
    g=ring(.95,.008)+ring(.9,.004)*.8+ring(.62,.006)+ring(.57,.003)*.7+ring(.3,.005)*.8
    ticks=(np.cos(th*72)>.92)*P.ss(.905,.915,r)*(1-P.ss(.935,.945,r))
    g+=ticks*.8
    # 8 eye glyphs between the middle rings
    for i in range(8):
        a=i*np.pi/4;ex,ey=np.cos(a)*.76,np.sin(a)*.76;du=(u-ex);dv=(v-ey)
        ca,sa=np.cos(-a),np.sin(-a);lu=du*ca-dv*sa;lv=du*sa+dv*ca      # local frame, eye axis tangent
        lu,lv=lv,lu
        al=np.abs(lv)-(.075*np.clip(1-(lu/.12)**2,0,1)**.7)
        g+=np.exp(-(al/.006)**2)*(np.abs(lu)<.12)*1.0
        g+=np.exp(-((np.hypot(lu,lv))/.025)**2)*1.2
    # hexagram-ish chords
    for i in range(6):
        a0=i*np.pi/3;a1=a0+2*np.pi/3;x0,y0=np.cos(a0)*.57,np.sin(a0)*.57;x1,y1=np.cos(a1)*.57,np.sin(a1)*.57
        dx,dy=x1-x0,y1-y0;L=np.hypot(dx,dy);t=np.clip(((u-x0)*dx+(v-y0)*dy)/L**2,0,1);d=np.hypot(u-x0-t*dx,v-y0-t*dy)
        g+=np.exp(-(d/.004)**2)*.6
    g=np.clip(g,0,1.4)
    glow=P.blur(g,size*.006)*1.2+P.blur(g,size*.02)*.6
    out=np.clip((g*.9)[...,None]*P.col('#fff2c0')+glow[...,None]*P.col(col_),0,1)*(r<1.02)[...,None]
    return P.to_rgb8(out)
def eyes():
    pal=[(0,'#06030a'),(.4,'#1c0f26'),(.65,'#3e2240'),(.85,'#8a5a3a'),(1,'#e0a85a')]
    cl=[P.to_rgba8(*smoke_cell(s,pal,light=(.3,-.9),cell=110,top=320,side=300,bot=200,dens=1.05,warpamt=80,alpha=.95)) for s in (81,82)]
    xx,yy=P.grid(W,H);X=xx/S;Y=yy/S
    light=(np.exp(-np.hypot(X-1150,(Y-120)*1.4)/240)*.7)[...,None]*P.col('#ffb040')*.55
    light+=rays((1150,120),.3,2.8,83,width_cell=30,thr=(.66,.86),reach=(250,600),col='#ffc060',gain=.3)
    light+=pool(1150,540,480,200,'#c08030',.22,seed=3)
    big=[eye_cell(384,192,o,0,seed=5) for o in (0,.35,.7,1)]
    small=[eye_cell(128,64,o,g,seed=7) for g in (-1,0,1) for o in (0,.35,.7,1)]
    return dict(cloud=stack(cl),light=P.to_rgb8(light),ground=rune_circle(512),bigeye=sheet(big,2,384,192),
                sprites=sheet(small,4,128,64),grade=(.36,.28,.42),ground_cells=('lighter',))

# ---------------------------------------------------------------- firesky
def flame(seed,w=96,h=160):
    """one licking flame tongue on black (drawn additively): vertically stretched noise, hot core low, ragged tips"""
    W2,H2=w*2,h*2;xx,yy=P.grid(W2,H2);u=(xx-W2/2)/(W2*.5);v=yy/H2          # v 0 top..1 bottom
    st=lambda sd,cell,o:np.asarray(Image.fromarray(P.fbm(sd,W2,H2//4+8,cell,o),'F').resize((W2,H2+32),Image.BICUBIC))[:H2]
    n=st(seed,10,4);n2=st(seed+1,5,3)
    bend=(n-.5)*1.5*(1-v)**1.6+np.sin(v*5+seed)*.12*(1-v)
    width=.08+.62*v**.9*(1-.25*P.ss(.85,1,v))
    d=np.abs(u-bend)/width
    shape=(1-P.ss(.35,1.0,d))*P.ss(.0,.5,v+(n2-.5)*.55)*(1-P.ss(.9,1,v))
    heat=shape*(.35+.75*v)*(.8+.45*(n2-.5))
    heat=P.blur(heat,1.4)
    rgb=P.ramp(np.clip(heat*1.15,0,1),[(0,'#000000'),(.18,'#3a0600'),(.4,'#b8280a'),(.62,'#ff6a12'),(.82,'#ffb43a'),(1,'#fff2c0')])
    rgb=rgb*P.ss(0,.12,heat)[...,None]
    return P.to_rgb8(rgb).resize((w,h),Image.LANCZOS)
def firesky():
    pal=[(0,'#050202'),(.35,'#1e0a06'),(.55,'#4a1608'),(.75,'#c0400c'),(.9,'#ff8a20'),(1,'#ffd070')]
    cl=[P.to_rgba8(*smoke_cell(s,pal,light=(0,1),cell=130,top=330,side=260,bot=180,dens=1.0,warpamt=45,alpha=.97)) for s in (91,92)]
    xx,yy=P.grid(W,H);X=xx/S;Y=yy/S
    sky=(1-P.ss(0,330,Y))*(.6+.6*P.fbm(93,W,H,80,4))
    light=sky[...,None]*P.col('#ff5a14')*.55
    light+=rays((1150,820),-2.8,-.35,94,width_cell=50,thr=(.6,.85),reach=(250,600),col='#ff7a20',gain=.32,yfade=(900,1000))
    light+=pool(1150,560,520,210,'#ff6a18',.42,seed=5)+pool(450,560,420,170,'#ff4a10',.12,seed=6)
    xg,yg=P.grid(WG,HG);Xg=xg/SG;Yg=yg/SG
    r=np.hypot(Xg-1150,(Yg-560)/.42)
    emb=P.fbm(95,WG,HG,7,3);burn=np.exp(-(r/380)**2)
    ga=P.to_rgba8(np.ones((HG,WG,3))*P.col('#0e0503'),np.clip(burn*(.4+.5*P.fbm(96,WG,HG,30,3)),0,.75))
    glow=P.ss(.6,.75,emb)*burn*(.5+.5*P.fbm(97,WG,HG,20,3));glow=glow+P.blur(glow,4)*.8
    gg=P.to_rgb8(np.clip(glow[...,None]*P.col('#ff6a14')+(P.ss(.7,.8,emb)*burn)[...,None]*P.col('#ffd080')*.6,0,1))
    sp=[glow_sprite(64,'#ffb040',core=40,halo=6,hal_a=.3),glow_sprite(64,'#ff7020',core=30,halo=5,hal_a=.35),
        glow_sprite(64,'#ffe0a0',core=80,halo=10,hal_a=.2),glow_sprite(64,'#ff5010',core=12,halo=2.5,hal_a=.4)]
    fl=[flame(s) for s in (101,102,103)]
    return dict(cloud=stack(cl),light=P.to_rgb8(light),ground=stack([ga,gg]),sprites=sheet(sp,4,64,64,'RGB'),
                flames=sheet(fl,3,96,160,'RGB'),grade=(.62,.3,.2),ground_cells=('over','lighter'))

# ---------------------------------------------------------------- abyss
def caustic_tile(seed,size=512,cells=14):
    """tileable caustic web: bright thin lines along warped voronoi edges"""
    rng=np.random.default_rng(seed);pts=rng.uniform(0,size,(cells*cells//2,2))
    xx,yy=P.grid(size,size)
    wx=(P.fbm(seed+1,size,size,90,3)-.5)*30;wy=(P.fbm(seed+2,size,size,90,3)-.5)*30
    X=xx+wx;Y=yy+wy;d1=np.full(X.shape,1e9,np.float32);d2=d1.copy()
    for px,py in pts:
        for ox in (-size,0,size):
            for oy in (-size,0,size):
                d=np.hypot(X-px-ox,Y-py-oy);m=d<d1;d2=np.where(m,d1,np.minimum(d2,d));d1=np.where(m,d,d1)
    e=d2-d1;line=np.exp(-(e/2.2)**2)+np.exp(-(e/7)**2)*.35
    return np.clip(line,0,1.2)
def jelly(seed,size=128):
    """glowing translucent jellyfish (drawn additively): fresnel-lit bell with ribs and a scalloped skirt, oral arms, thin tentacles"""
    Z=size*3;xx,yy=P.grid(Z,Z);c=Z/2;hw=Z*.3;apex=Z*.1;rim=Z*.4
    sc=np.sin((xx-c)/hw*np.pi*4.5+seed)*Z*.012
    sc=sc*P.ss(-.6,-.15,(yy-rim)/(rim-apex))
    u=(xx-c)/hw;v=(yy-rim-sc)/(rim-apex)
    rr=np.hypot(u,v);inside=(v<=0)*(rr<1)
    bell=P.blur(inside.astype(np.float32),Z*.006)
    fres=P.ss(.55,1.0,rr)*bell
    th=np.arctan2(v,u);ribs=np.exp(-((np.cos(th*9)-1)/.04)**2)*bell*P.ss(.2,.9,rr)*.5
    skirt=np.exp(-((v+.02)/.05)**2)*(np.abs(u)<1.02)*bell*.6
    gonad=np.exp(-((u/.35)**2+((v+.45)/.22)**2))*.3
    glow=P.blur(bell,Z*.05)*.12
    n=P.fbm(seed,Z,Z,Z//10,3)
    arms=np.zeros_like(u)
    for i in range(4):
        x0=c+(i-1.5)*Z*.055;ph=seed+i*1.7
        cx_=x0+np.sin((yy-rim)/Z*8+ph)*Z*.03+np.sin((yy-rim)/Z*19+ph)*Z*.008
        wd=Z*.012*(1+.8*np.sin((yy-rim)/Z*30+ph)**2)
        arms+=np.exp(-((xx-cx_)/wd)**2)*P.ss(rim-4,rim+Z*.04,yy)*(1-P.ss(rim+Z*.2,rim+Z*.5,yy))*(.5+.6*n)
    tent=np.zeros_like(u)
    for i in range(9):
        x0=c+(i-4)*hw*.22;ph=seed*3+i
        cx_=x0+np.sin((yy-rim)/Z*7+ph)*Z*.04*(yy-rim).clip(0)/Z*3
        tent+=np.exp(-((xx-cx_)/(Z*.0035))**2)*P.ss(rim,rim+Z*.03,yy)*(1-P.ss(rim+Z*.2,rim+Z*.58,yy))
    g=fres*.75+ribs*.4+skirt+gonad*bell+glow+arms*.35+tent*.28+bell*.06
    rgb=g[...,None]*P.col('#58d4ff')*.8+(np.clip(fres*.8+skirt,0,1)**2.5)[...,None]*P.col('#e8ffff')*.45
    return P.to_rgb8(rgb).resize((size,size),Image.LANCZOS)
def bubble(size=64):
    xx,yy=P.grid(size,size);c=size/2;r=np.hypot(xx-c,yy-c)/(c*.9)
    rim=np.exp(-((r-.92)/.07)**2)*.8+np.exp(-((r-.85)/.2)**2)*.1
    spec=np.exp(-(((xx-c*.7)/(c*.16))**2+((yy-c*.65)/(c*.12))**2))
    g=np.clip(rim+spec*1.2,0,1.3)*(r<1.05)
    return P.to_rgb8(g[...,None]*P.col('#bff6ff'))
def abyss():
    xx,yy=P.grid(W,H);X=xx/S;Y=yy/S
    cl=[]
    for s in (111,112):
        d,sh=P.smoke(s,W,H,140,light=(0,-1),warpamt=40)
        F=frame_mask(xx,yy,S,top=320,side=240,bot=150,sidek=.9);U=P.unit_mask(xx,yy,S)
        a=P.ss(.3,.75,d*(.45+.8*F)+.1*F)*(1-.85*U)*.85
        c=P.ramp(sh*.7+d*.3-(Y/870)*.3,[(0,'#010810'),(.4,'#04283a'),(.7,'#0f5a70'),(1,'#5ac8d8')])
        # surface band: bright rippled ceiling at the very top
        surf=(1-P.ss(0,90,Y))
        ct=caustic_tile(s+5,512,10);cx=np.asarray(Image.fromarray(ct.astype(np.float32),'F').resize((W,H)))
        c=c*(1-surf[...,None])+surf[...,None]*(P.col('#1a6a80')+cx[...,None]*P.col('#bff6ff')*.8)
        a=np.maximum(a,surf*.9)
        # kelp silhouettes at the edges
        kelp=np.zeros_like(X)
        rng=np.random.default_rng(s)
        for side_ in (0,1):
            for i in range(5):
                x0=(rng.uniform(10,170) if side_==0 else rng.uniform(1430,1590));top_=rng.uniform(380,640);wd=rng.uniform(9,18)
                cxk=x0+np.sin(Y/90+i)*25+np.sin(Y/37+i*2)*8
                kelp=np.maximum(kelp,np.exp(-((X-cxk)/wd)**2)*P.ss(top_,top_+60,Y))
        c=c*(1-kelp[...,None]*.9)+kelp[...,None]*P.col('#02120c')*.9;a=np.maximum(a,kelp*.95)
        cl.append(P.to_rgba8(c,a))
    light=rays((900,-700),1.1,2.0,113,width_cell=26,thr=(.55,.85),reach=(800,900),col='#9ff0ff',gain=.4,yfade=(500,900))
    light+=pool(1150,560,500,200,'#40c0e0',.2,seed=8)
    ct=caustic_tile(121,512,12)
    sp=[bubble(64),glow_sprite(64,'#bff6ff',core=60,halo=10,hal_a=.25),glow_sprite(64,'#60e0ff',core=20,halo=3,hal_a=.4),bubble(64)]
    return dict(cloud=stack(cl),light=P.to_rgb8(light),ground=P.to_rgb8(ct[...,None]*P.col('#9ff6ff')),
                jelly=sheet([jelly(1),jelly(2)],2,128,128,'RGB'),sprites=sheet(sp,4,64,64,'RGB'),grade=(.2,.42,.56),ground_cells=('lighter',))

# ---------------------------------------------------------------- spring
def leaf_poly(cx,cy,L,Wd,a,n=10):
    t=np.linspace(0,np.pi,n);xs=np.concatenate([np.cos(t)*L, np.cos(t[::-1])*L]);ys=np.concatenate([np.sin(t)*Wd,-np.sin(t[::-1])*Wd])
    ca,sa=math.cos(a),math.sin(a);return [(cx+x*ca-y*sa,cy+x*sa+y*ca) for x,y in zip(xs,ys)]
def canopy(seed,sun=(170,-30)):
    """foliage band along the top and upper corners, backlit by the sun"""
    ssx=3;Wc,Hc=W*ssx//2,H*ssx//2;Sc=S*ssx/2
    rng=np.random.default_rng(seed);im=Image.new('RGBA',(Wc,Hc),(0,0,0,0));d=ImageDraw.Draw(im)
    xx,yy=P.grid(W,H);dens=P.fbm(seed,W,H,70,4)
    F=frame_mask(xx,yy,S,top=230,side=220,sidek=.8)*(1-P.ss(0,1,(xx/S-200)/1400*0))
    target=P.ss(.25,.7,dens*(.3+.9*F)+F*.25)
    ys,xs=np.nonzero(target>rng.random(target.shape)*1.3)
    order=rng.permutation(len(xs))[:9000]
    pts=sorted(zip(xs[order],ys[order]),key=lambda p:-p[1])     # far (low) first
    for x,y in pts:
        X,Y=x/S,y/S;depth=np.clip(1-Y/320,0,1)
        dsun=math.hypot(X-sun[0],Y-sun[1]);back=max(0,1-dsun/1400)
        tone=rng.uniform(.2,1)*(.4+.6*depth)
        g=np.array([.10,.20,.05])*(1-tone)+np.array([.55,.78,.2])*tone
        g=g+np.array([.9,.85,.3])*back*rng.uniform(0,.5)*depth
        if rng.random()<.11:g=np.array([1.0,.72,.82])*rng.uniform(.75,1.05)    # blossom
        g=np.clip(g,0,1)
        L=rng.uniform(9,17)*Sc;Wd=L*rng.uniform(.32,.45);a=rng.uniform(0,6.28)
        d.polygon(leaf_poly(X*Sc,Y*Sc,L,Wd,a),fill=tuple(int(c*255) for c in g)+(int(255*rng.uniform(.85,1)),))
    im=im.resize((W,H),Image.LANCZOS)
    return im
def petal(seed,size=48):
    xx,yy=P.grid(size,size);c=size/2;u=(xx-c)/(size*.42);v=(yy-c)/(size*.3)
    m=(u*u+v*v<1)*1.0;notch=np.exp(-(((u-.95)/.18)**2+(v/.18)**2));m=np.clip(m-notch*1.5,0,1);m=P.blur(m,.7)
    t=.55+.45*(1-np.hypot(u,v))+(P.fbm(seed,size,size,5,2)-.5)*.3
    rgb=P.ramp(np.clip(t,0,1),[(0,'#d86a9a'),(.6,'#ffb6cf'),(1,'#fff0f6')])
    return P.to_rgba8(rgb,m)
def spring():
    cl=[canopy(s) for s in (131,132)]
    xx,yy=P.grid(W,H);X=xx/S;Y=yy/S
    sun=(np.exp(-np.hypot(X-170,Y+30)/220)*.9+np.exp(-np.hypot(X-170,Y+30)/700)*.35)
    light=sun[...,None]*P.col('#fff0b0')*.6
    light+=rays((170,-30),.15,1.5,133,width_cell=34,thr=(.6,.82),reach=(400,900),col='#fff2b0',gain=.45,yfade=(500,900))
    # ground: dappled sunlight (lighter) + soft leaf shade (over)
    xg,yg=P.grid(WG,HG);Xg=xg/SG;Yg=yg/SG
    shade=P.fbm(134,WG,HG,60,4);sh=P.ss(.45,.65,shade)*P.ss(290,380,Yg)*.5
    rng=np.random.default_rng(135);spots=np.zeros((HG,WG),np.float32)
    for i in range(260):
        x0,y0=rng.uniform(0,1600),rng.uniform(300,870);rr=rng.uniform(5,16)
        spots+=np.exp(-(((Xg-x0)/rr)**2+((Yg-y0)/(rr*.45))**2))*rng.uniform(.4,1)
    spots=np.clip(spots,0,1)*(1-sh*1.2).clip(0,1)
    ga=P.to_rgba8(np.ones((HG,WG,3))*P.col('#14240a'),sh)
    gg=P.to_rgb8(np.clip(spots[...,None]*P.col('#ffe8a0')*.55+P.blur(spots,6)[...,None]*P.col('#ffd070')*.25,0,1))
    sp=[petal(s) for s in (141,142,143,144)]+[glow_sprite(48,'#fff6c0',core=50,halo=7,hal_a=.25)]
    return dict(cloud=stack(cl),light=P.to_rgb8(light),ground=stack([ga,gg]),sprites=sheet(sp,5,48,48),
                grade=(.9,.92,.74),ground_cells=('over','lighter'))

# ---------------------------------------------------------------- ink void (Khaos, owner 18/12/2026)
def ink_hole(G=640,seed=171):
    """the ink black hole seen from above: a dark core and spiral ink arms (RGBA, edges fade to nothing) and the
    violet glow of its rim and arm edges (RGB, drawn additively; held well below white)"""
    xx,yy=P.grid(G,G);c=G/2;u=(xx-c)/c;v=(yy-c)/c;r=np.hypot(u,v)+1e-4;th=np.arctan2(v,u)
    lr=np.log(r)
    # texture in spiral coordinates, so the grain runs along the arms like brush hairs
    tex=P.fbm(seed,1024,256,10,4);tex2=P.fbm(seed+5,1024,256,40,3)
    sa=((th/(2*np.pi)+.5+lr*.35)%1)*1023;sb=np.clip((lr+5)/5.2,0,1)*255
    hair=P.sample(tex,sa,sb);hair2=P.sample(tex2,sa,sb)
    ph=th*3-lr*3.2+(hair2-.5)*1.4
    arms=np.clip(.5+.5*np.cos(ph),0,1)**1.8
    core=1-P.ss(.11,.24,r)
    fade=1-P.ss(.5,.96,r)
    a=np.clip(core+arms*P.ss(.25,.65,hair*.7+arms*.4)*fade*P.ss(.06,.2,r)*1.1,0,1)
    a=P.blur(a,.8)
    rgb=P.ramp(np.clip(arms*.55+hair*.3-core*.8+(1-r)*.15,0,1),[(0,'#020107'),(.45,'#0e0519'),(.75,'#251048'),(1,'#4a22a8')])
    ring=np.exp(-((r-.19)/.022)**2)*.85+np.exp(-((r-.2)/.07)**2)*.25
    edge=np.clip(P.blur(arms,1.5)-P.blur(arms,7),0,1)*4*fade*P.ss(.12,.3,r)*(.4+.8*hair)
    g=np.clip(ring*(.75+.35*hair2)+edge,0,1)
    glow=g[...,None]*P.col('#8a50ff')*.8+(g**4)[...,None]*P.col('#c070ff')*.25
    return P.to_rgba8(rgb,a),P.to_rgb8(glow)
def ink_drop(seed,size=96,kind='drop'):
    """an ink drop or splat (RGBA): near-black ink, a violet wet sheen on the lit side"""
    Z=size*2;xx,yy=P.grid(Z,Z);c=Z/2;u=(xx-c)/(Z*.5);v=(yy-c)/(Z*.5);rng=np.random.default_rng(seed)
    if kind=='drop':
        m=((u/.42)**2+((v+.05)/.55)**2<1)*1.0
        m=np.maximum(m,((u/(.16*P.ss(-1,-.2,v)+.02))**2<1)*(v<-.3)*(v>-.95))
    else:
        th=np.arctan2(v,u);r=np.hypot(u,v);lobe=.42+.12*np.cos(th*7+seed)+.08*np.cos(th*13+seed*2)
        spikes=np.zeros_like(r)
        for k in range(9):
            a=rng.uniform(0,6.28);L=rng.uniform(.6,.95);w=rng.uniform(.04,.08)
            d=np.abs(np.sin(th-a))*r;spikes=np.maximum(spikes,(d<w*(1-r/L))*(np.cos(th-a)>0)*(r<L))
        m=np.maximum((r<lobe)*1.0,spikes)
        for k in range(7):
            a=rng.uniform(0,6.28);R=rng.uniform(.68,.92);s=rng.uniform(.03,.07)
            m=np.maximum(m,(np.hypot(u-R*np.cos(a),v-R*np.sin(a))<s)*1.0)
    m=P.blur(m,1.3)
    sheen=np.exp(-(((u+.15)/.22)**2+((v+.2)/.16)**2))*.8
    rgb=np.ones(m.shape+(3,),np.float32)*P.col('#050209')+sheen[...,None]*P.col('#7a4ae0')*m[...,None]
    return P.to_rgba8(rgb,m).resize((size,size),Image.LANCZOS)
def brush_stroke(seed,w=1024,h=192):
    """one calligraphy stroke of the ink brush: a round heavy press at the start, a slight bow, bristle streaks
    all along that open into dry gaps towards the tail (RGBA); a violet wet rim along its edges"""
    Z=2;Wz,Hz=w*Z,h*Z;xx,yy=P.grid(Wz,Hz);t=xx/Wz;rng=np.random.default_rng(seed)
    mid=Hz*(.5+.1*np.sin(t*np.pi*1.1+seed)-.05*t)
    prof=(.62+.38*(1-P.ss(0,.14,t)))*(1-.5*P.ss(.1,1,t))*(1-P.ss(.84,.99,t))*P.ss(0,.035,t)**.5
    width=Hz*.4*prof+1
    wob=(P.fbm(seed+3,Wz,8,120,3)[4]-.5)*Hz*.06
    d=(yy-mid-wob)/width
    body=np.clip(1-np.abs(d),0,1)
    hair=np.asarray(Image.fromarray(P.fbm(seed+1,48,Hz,4,3),'F').resize((Wz,Hz),Image.BICUBIC))
    rough=P.fbm(seed+2,Wz,Hz,30,4)
    dry=.12+P.ss(.35,1,t)*.9
    a=P.ss(0,.12+.1*rough,body)*P.ss(dry*.5,dry*.5+.18,hair*.75+rough*.25+(body-.5)*.2+.1)
    a=P.blur(np.clip(a,0,1),.8)
    rim=np.exp(-((np.abs(d)-.88)/.1)**2)*P.ss(0,.08,t)*(1-P.ss(.7,.95,t))
    rgb=np.ones(a.shape+(3,),np.float32)*P.col('#04020a')+rim[...,None]*P.col('#6a36e0')*.75
    return P.to_rgba8(rgb,a).resize((w,h),Image.LANCZOS)

# the four words of the ulti's name, written large in the game's own brush font (assets/fonts/comforter-brush-*, SIL OFL
# 1.1, the face the cut-in banner uses), thickened like a loaded brush, dry streaks through the ink and a violet wet glow.
# Owner 18/12/2026: "thêm chữ gì đó to to xong rơi liên tục vài lần xuống team địch" - one word lands on each hit.
WORDS=('Vạn','Tượng','Thủy','Mặc')
_VI=set(list(range(0x102,0x104))+list(range(0x110,0x112))+list(range(0x128,0x12a))+list(range(0x168,0x16a))
        +list(range(0x1a0,0x1a2))+list(range(0x1af,0x1b1))+list(range(0x1ea0,0x1efa)))
def ink_word(word,seed,cw=448,chh=280):
    # owner 18/12/2026: "chữ phải là khối nét rõ ràng ko mờ ảo ... mực đen": a solid black slab of ink with a thick
    # extruded side and one hard lavender rim so it reads on the dark void; no glow, no dry-brush holes.
    import os
    from PIL import ImageFont, ImageFilter
    fd=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','..','assets','fonts')
    Z=3;size=340*Z;fl=ImageFont.truetype(os.path.join(fd,'comforter-brush-latin.woff2'),size)
    fv=ImageFont.truetype(os.path.join(fd,'comforter-brush-vietnamese.woff2'),size)
    m=Image.new('L',(1500*Z,600*Z),0);d=ImageDraw.Draw(m);x=60*Z
    for c in word:
        f=fv if ord(c) in _VI else fl
        d.text((x,40*Z),c,font=f,fill=255);x+=f.getlength(c)*1.08
    m=m.filter(ImageFilter.MaxFilter(37)).filter(ImageFilter.GaussianBlur(3))
    m=m.point(lambda v:255 if v>110 else 0).filter(ImageFilter.GaussianBlur(1.2))
    m=m.crop(m.getbbox())
    W2,H2=cw*Z,chh*Z;E=int(.06*H2);rim=int(.016*H2);pad=rim*2+2
    k=min((W2-2*pad-E*.7)/m.width,(H2-2*pad-E)/m.height)
    m=m.resize((max(1,int(m.width*k)),max(1,int(m.height*k))),Image.LANCZOS)
    M=Image.new('L',(W2,H2),0);ox=int((W2-m.width-E*.7)/2);oy=int((H2-m.height-E)/2);M.paste(m,(ox,oy))
    face=np.asarray(M,np.float32)/255
    ext=face.copy()  # the slab's side, pushed down-right
    for t in range(1,E+1):
        sh=np.zeros_like(face);dx=int(round(t*.7));sh[t:,dx:]=face[:H2-t,:W2-dx];ext=np.maximum(ext,sh)
    body=np.maximum(face,ext)
    out=np.asarray(Image.fromarray((body*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(2*rim+1)),np.float32)/255
    bev=np.zeros_like(face);bev[2*Z:,2*Z:]=face[:-2*Z,:-2*Z]  # inner top-left edge of the face catches the light
    hi=np.clip(face-bev,0,1)
    yy=np.linspace(0,1,H2)[:,None]*np.ones((1,W2))
    side=P.col('#1c0c38')*(1-yy[...,None])+P.col('#0a0418')*yy[...,None]
    top=P.col('#0d0618')*(1-yy[...,None])*.5+P.col('#020104')*(.5+.5*yy[...,None])
    rgb=P.col('#b49cf2')*np.ones_like(side)
    rgb=rgb*(1-ext[...,None])+side*ext[...,None]
    rgb=rgb*(1-face[...,None])+top*face[...,None]
    rgb=rgb*(1-hi[...,None]*.85)+P.col('#6a4aa8')*hi[...,None]*.85
    return P.to_rgba8(rgb,np.clip(out,0,1)).resize((cw,chh),Image.LANCZOS)
def ink_void():
    xx,yy=P.grid(W,H);X=xx/S;Y=yy/S
    pal=[(0,'#020106'),(.45,'#0c0718'),(.72,'#22143e'),(.9,'#45307a'),(1,'#7a62b8')]
    cl=[P.to_rgba8(*smoke_cell(s,pal,light=(.2,-.95),cell=130,top=300,side=280,bot=190,dens=1.0,warpamt=60,alpha=.93)) for s in (161,162)]
    light=pool(1150,560,560,230,'#6a2cff',.3,seed=17)
    light+=rays((1150,620),-2.35,-.8,163,width_cell=22,thr=(.6,.86),reach=(250,520),col='#a27aff',gain=.26,yfade=(700,870))
    light+=(np.exp(-np.hypot(X-1150,(Y-560)*2.2)/170)*.32)[...,None]*P.col('#8a50ff')
    g0,g1=ink_hole()
    sp=[ink_drop(1),ink_drop(2),ink_drop(3),ink_drop(4,kind='splat'),
        glow_sprite(96,'#a070ff',core=40,halo=6,hal_a=.3).convert('RGBA'),glow_sprite(96,'#d080ff',core=60,halo=10,hal_a=.25).convert('RGBA'),
        ink_drop(5,kind='splat'),ink_drop(6,kind='splat')]
    return dict(cloud=stack(cl),light=P.to_rgb8(light).resize((W//2,H//2),Image.LANCZOS),ground=stack([g0,g1.convert('RGBA')]),
                strokes=sheet([brush_stroke(7),brush_stroke(11)],1,1024,192),words=sheet([ink_word(w,181+i) for i,w in enumerate(WORDS)],2,448,280),sprites=sheet(sp,4,96,96),
                grade=(.34,.27,.47),ground_cells=('source-over','lighter'))
