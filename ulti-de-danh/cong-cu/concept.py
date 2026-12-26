import sys;sys.path.insert(0,'/tmp/ha')
from lib import *
from PIL import ImageDraw,ImageFont,ImageFilter
import math,random
A=json.load(open('/tmp/ha/hx.json')) if 0 else __import__('json').load(open('/tmp/ha/hx.json'))
PL=Image.open('/tmp/ha/plA/0000.jpg').convert('RGB').crop((0,104,2530,1120)); W,H=PL.size
T=(1590,790)      # giữa thân mục tiêu (Thiết Thi), chân ở y~968
FOOT_T=968; HOME=(845,740)
def spr(n,i,solo=False,cut=None):
    k=glow(clean(key(n,i))); ax=A[n][i]
    if solo:
        k=k.copy(); m=k[...,3]>200; l,c=nd.label(nd.binary_opening(m,iterations=1)); s=nd.sum(m,l,range(1,c+1)); keep=nd.binary_dilation(l==1+int(np.argmax(s)),iterations=4); k[~keep]=0
    if cut is not None: k=k.copy(); k[:,:int(ax-cut)]=0
    return Image.fromarray(k),ax,footline(n)
def put(im,s,xy,sc=.62,rot=0,flip=False,op=1,tint=None,pivot='foot',blur=0):
    g,ax,ft=s; g=g.copy(); cy=ft if pivot=='foot' else ft-260
    P=700; big=Image.new('RGBA',(1280+2*P,720+2*P)); big.paste(g,(P,P)); cx,cy=ax+P,cy+P
    b=big.crop((int(cx-900),int(cy-900),int(cx+900),int(cy+900)))
    if flip: b=b.transpose(Image.FLIP_LEFT_RIGHT)
    if rot: b=b.rotate(-rot,Image.BICUBIC)
    b=b.resize((int(1800*sc),)*2,Image.LANCZOS); a=np.asarray(b).astype(np.float32).copy()
    if tint is not None:
        L=a[...,:3].mean(-1,keepdims=True)/255; a[...,:3]=np.array(tint,np.float32)*(.25+1.5*L)
    a[...,3]*=op; b=Image.fromarray(np.clip(a,0,255).astype(np.uint8))
    if blur: b=b.filter(ImageFilter.GaussianBlur(blur))
    im.alpha_composite(Image.new('RGBA',im.size)) ; x,y=int(xy[0]-b.width/2),int(xy[1]-b.height/2)
    lay=Image.new('RGBA',im.size); lay.paste(b,(x,y)); im.alpha_composite(lay)
YY,XX=np.mgrid[0:H,0:W].astype(np.float32)
def over(im,rgb,a):
    b=np.asarray(im).astype(np.float32).copy(); a=np.clip(a,0,1)[...,None]; b[...,:3]=b[...,:3]*(1-a)+np.asarray(rgb,np.float32)*a; im.paste(Image.fromarray(np.clip(b,0,255).astype(np.uint8)))
def streak(im,p,q,w,al=1,power=1.0,smoke=True,core=(240,205,208),seed=0):
    """một nhát: lõi bạc hồng, viền đỏ, mép khói đen; nhọn hai đầu, dày lệch về phía cuối"""
    dx,dy=q[0]-p[0],q[1]-p[1]; L=math.hypot(dx,dy); ux,uy=dx/L,dy/L
    t=((XX-p[0])*ux+(YY-p[1])*uy)/L; d=(-(XX-p[0])*uy+(YY-p[1])*ux); tt=np.clip(t,0,1)
    prof=np.where((t>0)&(t<1),(tt**.75)*((1-tt)**.38)*1.9,0)*w+1e-3; ins=(t>0)&(t<1)
    n=np.abs(d)/prof
    if smoke:
        rs=np.random.RandomState(seed); N=nd.zoom(rs.rand(24,60),(H/24,W/60),order=1)[:H,:W]
        over(im,(14,3,6),ins*np.clip(1.9-n/ (1.3+N*1.6),0,1)*.8*al)
    over(im,(110,6,18),ins*np.clip(2.2-n,0,1)*.75*al)
    over(im,(222,26,40),ins*np.clip(1.35-n,0,1)*al)
    over(im,core,ins*np.clip((.5*power-n)*3,0,1)*al)
def crescent(im,c,R,w,a0,a1,al=1,sq=1.0,rot=0):
    x,y=XX-c[0],YY-c[1]; r=math.radians(rot); x,y=x*math.cos(r)+y*math.sin(r),(-x*math.sin(r)+y*math.cos(r))/sq
    th=np.degrees(np.arctan2(y,x)); t=((th-a0)%360)/((a1-a0)%360); ins=t<1; tt=np.clip(t,0,1)
    prof=(tt**.8)*((1-tt)**.25)*1.5*w+1e-3; d=(R-np.hypot(x,y))/prof # dày vào trong
    over(im,(14,3,6),ins*np.clip((d>-.2)*(1.6-d),0,1)*.7*al)
    over(im,(214,22,36),ins*np.clip((d>0)*(1.0-d)*1.6,0,1)*al)
    over(im,(240,205,208),ins*np.clip((d>0)*(.32-d)*5,0,1)*al)
def base(dim=.62,spot=T,rad=330,zoom=None):
    im=PL.convert('RGBA'); over(im,(8,2,5),np.full((H,W),dim,np.float32)*(1-.62*np.exp(-(((XX-spot[0])/rad)**2+((YY-spot[1])/(rad*.9))**2)))); return im
def sparks(im,c,n,r0,r1,seed=1,col=(226,60,66)):
    rs=random.Random(seed); lay=Image.new('RGBA',im.size); d=ImageDraw.Draw(lay)
    for _ in range(n):
        a=rs.uniform(0,math.tau); r=r0+(r1-r0)*rs.random()**.7; l=rs.uniform(10,46)*(1.3-r/r1); x,y=c[0]+r*math.cos(a),c[1]+r*math.sin(a)*.8
        d.line([x,y,x+l*math.cos(a),y+l*math.sin(a)*.8],fill=(*[int(v*rs.uniform(.6,1.05)) if v<240 else v for v in col],rs.randint(150,255)),width=rs.randint(2,6))
    im.alpha_composite(lay)
def shards(im,c,n,r0,r1,seed=3):
    rs=random.Random(seed); lay=Image.new('RGBA',im.size); d=ImageDraw.Draw(lay)
    for _ in range(n):
        a=rs.uniform(0,math.tau); r=r0+(r1-r0)*rs.random(); x,y=c[0]+r*math.cos(a),c[1]+r*math.sin(a)*.8; s=rs.uniform(8,34); b=a+rs.uniform(-.5,.5)
        pts=[(x+s*1.8*math.cos(b),y+s*1.8*math.sin(b)),(x+s*.5*math.cos(b+1.9),y+s*.5*math.sin(b+1.9)),(x-s*math.cos(b),y-s*math.sin(b)),(x+s*.5*math.cos(b-1.9),y+s*.5*math.sin(b-1.9))]
        v=rs.random(); d.polygon(pts,fill=(int(70+150*v),int(8+20*v),int(16+24*v),235))
    im.alpha_composite(lay)
def cracks(im,c,n=13,R=430,seed=5):
    rs=random.Random(seed)
    for w,col in((20,(10,2,4,220)),(8,(190,18,30,255)),(3,(240,150,150,255))):
        r2=random.Random(seed); lay=Image.new('RGBA',im.size); d=ImageDraw.Draw(lay)
        for k in range(n):
            a=math.tau*k/n+r2.uniform(-.2,.2); x,y=c; L=R*r2.uniform(.55,1); N=6
            for j in range(N):
                a2=a+r2.uniform(-.45,.45); nx,ny=x+L/N*math.cos(a2),y+L/N*math.sin(a2)*.36; d.line([x,y,nx,ny],fill=col,width=max(1,int(w*(1-j/N)))); x,y=nx,ny
        im.alpha_composite(lay)
def smoke(im,c,R,al=.9,seed=2,col=(22,4,9)):
    rs=np.random.RandomState(seed); N=sum(nd.zoom(rs.rand(a,b),(H/a+.01,W/b+.01),order=3)[:H,:W]*w for a,b,w in((8,20,.5),(18,45,.3),(40,100,.2)))
    r=np.sqrt(((XX-c[0])/R)**2+((YY-c[1])/(R*.8))**2); over(im,col,np.clip((1.05-r)*2.2+(N-.5)*3.2,0,1)*al*np.clip(2.2-r*1.5,0,1))
def moon(im,c,R):
    r=np.hypot(XX-c[0],YY-c[1]); rs=np.random.RandomState(9); N=sum(nd.zoom(rs.rand(a,b),(H/a+.01,W/b+.01),order=3)[:H,:W]*w for a,b,w in((7,17,.6),(16,40,.4)))
    over(im,(120,8,18),np.clip(1-(r-R)/(R*.9),0,1)**2*.6*(r>R)); m=np.clip(R-r,0,2)/2
    sh=np.clip(1-r/R,0,1)**.4; b=np.asarray(im).astype(np.float32).copy(); c3=np.stack([150+70*sh-70*(N-.5),14+22*sh-20*(N-.5),24+20*sh-20*(N-.5)],-1); b[...,:3]=b[...,:3]*(1-m[...,None])+c3*m[...,None]; im.paste(Image.fromarray(np.clip(b,0,255).astype(np.uint8)))
def speed(im,ang,n=46,al=110,seed=4,box=None):
    rs=random.Random(seed); lay=Image.new('RGBA',im.size); d=ImageDraw.Draw(lay); ux,uy=math.cos(math.radians(ang)),math.sin(math.radians(ang)); x0,y0,x1,y1=box or (0,0,W,H)
    for _ in range(n):
        x,y=rs.uniform(x0,x1),rs.uniform(y0,y1); L=rs.uniform(160,620); d.line([x,y,x+L*ux,y+L*uy],fill=(rs.choice([150,190,90]),20,30,rs.randint(30,al)),width=rs.randint(2,7))
    im.alpha_composite(lay)
F=ImageFont.truetype(subprocess.run(['fc-match','-f','%{file}','DejaVu Sans:bold'],capture_output=True,text=True).stdout,40); F2=F.font_variant(size=54)
def sheet(title,ps,out,w=1500):
    h=[int(w*(b[3]-b[1])/(b[2]-b[0])) for _,b,_ in ps]; S=Image.new('RGB',(w,96+sum(h)+72*len(ps)),(16,10,13)); d=ImageDraw.Draw(S); d.text((28,18),title,font=F2,fill=(240,196,150)); y=96
    for (im,b,t),hh in zip(ps,h):
        S.paste(im.convert('RGB').crop(b).resize((w,hh),Image.LANCZOS),(0,y)); y+=hh; d.text((28,y+12),t,font=F,fill=(236,226,220)); y+=72
    S.save(out,quality=88)
V='@BG@/ulti-de-danh/hieu-ung/'; CL=__import__('json').load(open(V+'clips.json')); _t={}
def tx(n,i):
    c=CL[n]; 
    if n not in _t:_t[n]=Image.open(V+c['file']).convert('RGBA')
    x,y=i%c['cols']*c['cellW'],i//c['cols']*c['cellH']; return _t[n].crop((x,y,x+c['cellW'],y+c['cellH']))
def fx(im,n,i,xy,sc,rot=0,sy=None,op=1):
    g=tx(n,i); g=g.resize((int(g.width*sc),int(g.height*(sy or sc))),Image.LANCZOS)
    if rot: g=g.rotate(-rot,Image.BICUBIC,expand=True)
    if op<1: g.putalpha(g.getchannel('A').point(lambda v:int(v*op)))
    l=Image.new('RGBA',im.size); l.paste(g,(int(xy[0]-g.width/2),int(xy[1]-g.height/2))); im.alpha_composite(l)
def cutl(im,p,q,th,i=0,op=1):
    L=math.hypot(q[0]-p[0],q[1]-p[1]); fx(im,'vfx-ult-cut',i,((p[0]+q[0])/2,(p[1]+q[1])/2),L/480,math.degrees(math.atan2(q[1]-p[1],q[0]-p[0])),th/84,op)
def arc(im,c,R,th,a0,a1,i=0,sq=1.0,rot=0,op=1):
    """uốn chính nét chém của game theo cung tròn"""
    g=np.asarray(tx('vfx-ult-cut',i)).astype(np.float32).copy(); g[...,:3]*=g[...,3:]/255; x,y=XX-c[0],YY-c[1]; r=math.radians(rot); x,y=x*math.cos(r)+y*math.sin(r),(-x*math.sin(r)+y*math.cos(r))/sq
    u=((np.degrees(np.arctan2(y,x))-a0)%360)/((a1-a0)%360); w=th*(.35+1.0*np.clip(u,0,1)); v=(np.hypot(x,y)-R)/w+.5
    o=[nd.map_coordinates(g[...,k],[v*83,u*479],order=1,cval=0) for k in range(4)]; a=o[3]/255*op; b=np.asarray(im).astype(np.float32).copy()
    for k in range(3): b[...,k]=b[...,k]*(1-a)+o[k]*op
    im.paste(Image.fromarray(np.clip(b,0,255).astype(np.uint8)))
def ghost(im,s,xy,sc,rot=0,flip=False,op=.95,pivot='foot'):
    g,ax,ft=s; k=np.asarray(g).astype(np.float32).copy(); L=k[...,:3].mean(-1)/255; a=k[...,3]/255; e=np.clip(nd.gaussian_filter((a>.5).astype(np.float32),5),0,1); rim=np.clip((1-e)*2.2,0,1)*(a>.4)
    for c,(d,r) in enumerate(((58,235),(5,38),(12,48))): k[...,c]=d*(.3+2.0*L)*(1-rim)+r*rim
    put(im,(Image.fromarray(np.clip(k,0,255).astype(np.uint8)),ax,ft),xy,sc,rot,flip,op,pivot=pivot)
def moon(im,c,R):
    r=np.hypot(XX-c[0],YY-c[1]); rs=np.random.RandomState(9); N=sum(nd.zoom(rs.rand(a,b),(H/a+.01,W/b+.01),order=3)[:H,:W]*w for a,b,w in((9,22,.5),(22,55,.3),(60,150,.2)))
    over(im,(150,10,22),np.clip(1-(r-R)/(R*.75),0,1)**2.2*.65*(r>R)); m=np.clip(R-r,0,3)/3; g=np.clip(.55+.55*((XX-c[0])*.5-(YY-c[1])*.85)/R,0.12,1.1)*(1-.75*np.clip((.52-N)*5,0,.75))*(.75+.25*np.sqrt(np.clip(1-(r/R)**2,0,1)))
    b=np.asarray(im).astype(np.float32).copy(); q=np.stack([212*g,38*g**1.3,44*g**1.2],-1); b[...,:3]=b[...,:3]*(1-m[...,None])+q*m[...,None]; im.paste(Image.fromarray(np.clip(b,0,255).astype(np.uint8)))
