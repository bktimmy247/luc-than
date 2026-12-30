"""One compact additive incense atlas; native owner imagery/SFX untouched.
Use: python scripts/hero/build-huong-hoa-full.py /path/to/censer.png [preview.png]
Immutable source: 912245128ed30c9a544be7747ef111fd9ea67a40:scripts/hero/art/huong-hoa-v9-censer-source.png.
All art prepainted offline, deterministic, 2x supersampled, transparent feathered edge.
"""
from pathlib import Path
from hashlib import sha256
from PIL import Image,ImageDraw
import numpy as np
import sys,json,io,math
from ult_backdrops.paint import fbm, smoke, ramp, to_rgba8, ss, grid, rock
ROOT=Path(__file__).resolve().parents[2]; OUT=ROOT/'assets/vfx/huong-hoa-vo-dau-tang'
raw=Path(sys.argv[1]).read_bytes(); expected='d237ad3724b30246f106b7b70f073b470b81b4eb1b62c5f47f900eae540c3dfa'; assert sha256(raw).hexdigest()==expected
censer=Image.open(io.BytesIO(raw)).convert('RGBA'); censer=censer.crop(censer.getbbox())
W,H,C,R,S=240,176,6,4,2; ww,hh=W*S,H*S; xx,yy=grid(ww,hh); X=xx/S;Y=yy/S

def blank():return Image.new('RGBA',(ww,hh))
def put(dst,img,height,x,y,scaleX=1,rot=0):
    img=img.resize((max(1,round(img.width*height/img.height*S*scaleX)),max(1,round(height*S))),Image.Resampling.LANCZOS)
    if rot:img=img.rotate(rot,Image.Resampling.BICUBIC,expand=True)
    dst.alpha_composite(img,(round(x*S-img.width/2),round(y*S-img.height/2)))
def rgba(rgb,a):return to_rgba8(np.minimum(rgb,220/255),a)
def ellipse(cx,cy,rx,ry):return ((X-cx)/rx)**2+((Y-cy)/ry)**2

def cloud(seed,cx,cy,rx,ry,alpha=.78,bright=.4):
    d,sh=smoke(seed,ww,hh,31*S,light=(-.45,-.89),warpamt=19*S); n=fbm(seed+21,ww,hh,9*S,4)
    r=ellipse(cx,cy,rx,ry); m=(1-ss(.62,1.18,r+(d-.5)*.70)); a=ss(.21,.67,d+.08*(1-r))*m*alpha
    t=np.clip(sh*.52+d*.36+bright*.31+(n-.5)*.14,0,1)
    return rgba(ramp(t,[(0,'#171015'),(.28,'#2d2224'),(.5,'#645044'),(.69,'#936247'),(.84,'#bd7c48'),(1,'#d9a269')]),a)

def flame(seed,cx,base,height,width,lean=0,phase=0,alpha=1):
    q=np.clip((base-Y)/height,0,1);n=fbm(seed,ww,hh,20*S,5); n2=fbm(seed+17,ww,hh,7*S,3)
    center=cx+lean*q*q+np.sin(q*7.3+phase)*width*.3*q; r=np.abs(X-center)/(max(width,.1)*(.2+.8*(1-q)**.70)); field=1-r+(n-.5)*1.35+(n2-.5)*.28
    a=ss(.08,.5,field)*ss(0,.09,q)*(1-ss(.74,1,q))*(Y<=base)*alpha; hot=np.clip(.12+.55*field+.4*(n-.5)+.2*(1-q),0,1)
    return rgba(ramp(hot,[(0,'#320e18'),(.24,'#791a0e'),(.52,'#bb390c'),(.77,'#da7d1e'),(1,'#dcb250')]),a)

def grit(dst,seed,cx,cy,phase,power=1,count=22):
    rng=np.random.default_rng(seed);d=ImageDraw.Draw(dst)
    for j in range(count):
        ang=rng.uniform(-math.pi,math.pi);rd=rng.uniform(9,89)*phase*power;x=cx+math.cos(ang)*rd;y=cy+math.sin(ang)*rd*.25-rng.uniform(9,46)*4*phase*(1-phase)
        a=int(240*(1-phase*.65));r=rng.uniform(.6,2.5)*power*(1-.35*phase); fill=[(199,70,21,a),(213,139,47,a),(220,185,89,a),(96,56,36,a)][j%4]
        dx=math.cos(ang)*rng.uniform(1,4)*power;dy=math.sin(ang)*2-1.8
        d.line([(int((x-dx)*S),int((y-dy)*S)),(int(x*S),int(y*S))],fill=(108,40,14,a//2),width=max(1,int(r*S)))
        d.ellipse(((x-r)*S,(y-r*.55)*S,(x+r)*S,(y+r*.55)*S),fill=fill)

def ground(i):
    dst=blank();q=.32+i*.19;cx,cy=120,95;rx,ry=47+40*q,13+14*q
    d0=fbm(852,ww,hh,15*S,5);n=fbm(54,ww,hh,4*S,3);r=ellipse(cx,cy,rx,ry);mask=(1-ss(.6,1.25,r+(d0-.5)*.85))*(1-.36*q)
    dst.alpha_composite(rgba(ramp(np.clip(d0*.52+n*.34,0,1),[(0,'#220e10'),(.38,'#3d251d'),(.65,'#795136'),(1,'#b37335')]),mask*.9))
    rng=np.random.default_rng(862);dr=ImageDraw.Draw(dst)
    for k in range(12):
        a=k*math.tau/12+rng.uniform(-.22,.22);x,y=cx+rng.uniform(-5,5),cy+rng.uniform(-3,3);pts=[]
        for j in range(5):pts.append((round(x*S),round(y*S)));x+=math.cos(a)*rng.uniform(8,21)*q;y+=math.sin(a)*rng.uniform(8,21)*.33*q;a+=rng.uniform(-.38,.38)
        dr.line(pts,fill=(42,22,20,180),width=3*S);dr.line(pts,fill=(163,75,22,max(25,int(174*(1-q)))),width=S)
    dst.alpha_composite(cloud(891+i,120,92,rx,ry*1.1,.37,.48));return dst

def vessel(i):
    dst=blank();q=i/4;dst.alpha_composite(cloud(100+i,120,135,99,28,.78,.28))
    for j,(dx,l) in enumerate([(-38,-13),(0,3),(34,14)]):dst.alpha_composite(flame(71+j*71+i,120+dx,111,80+8*i,15+2*i,l,q*2,.76))
    put(dst,censer,[130,141,129,138,136][i],120+[-4,-1,0,0,0][i],94+[0,0,5,0,1][i],[1,1,1.08,.99,1][i],[-2,0,0,1,0][i]);grit(dst,323,120,140,.21+.11*i,.86,21);return dst

def incense(i):
    dst=blank();q=i/4;cx=120;base=147;dst.alpha_composite(cloud(326+i,cx,136,83,22,.64,.35))
    for j,(dx,h,sl) in enumerate([(-35,79,-10),(2,113,2),(38,89,10)]):
        tipx=cx+dx+sl;tipy=base-h;dst.alpha_composite(flame(1002+j*99+i,tipx,tipy+6,25+8*math.sin(q*2+j),6,sl*.4,q*2,.94));dst.alpha_composite(cloud(141+j*17+i,tipx+sl*.45,tipy-13,18+q*7,23+q*12,.46,.36))
        d=ImageDraw.Draw(dst);a=(int((cx+dx)*S),int(base*S));b=(int(tipx*S),int(tipy*S));d.line([a,b],fill=(59,25,16,255),width=7*S);d.line([(a[0]-S,a[1]),(b[0]-S,b[1])],fill=(142,71,33,255),width=2*S);d.line([(a[0]+S,a[1]),(b[0]+S,b[1])],fill=(84,38,23,255),width=S);d.line([b,(b[0]+round(sl*.024*S),b[1]-4*S)],fill=(213,115,37,255),width=4*S);d.ellipse(((tipx-2.5)*S,(tipy-5)*S,(tipx+2.5)*S,(tipy+.5)*S),fill=(220,161,65,254))
    grit(dst,631,cx,137,.22+q*.46,.78,19);return dst

def burst(i):
    dst=blank();q=i/4;cx,cy=120,134;dst.alpha_composite(cloud(611+i,cx,134-17*q,54+42*q,25+22*q,.93*(1-.48*q),.45))
    if i<=3:
        for j,(dx,l) in enumerate([(-28,-45),(-9,-19),(13,18),(30,46)]):dst.alpha_composite(flame(810+i*19+j*11,cx+dx*(1+.7*q),cy,75+30*math.sin(q*math.pi),18*(1-.25*q),l*(.55+.50*q),q*3,.91*(1-.55*q)))
    rng=np.random.default_rng(447)
    for j in range(10):
        a=j/10*math.tau+rng.uniform(-.2,.2);r=rng.uniform(23,70)*q;h=rng.uniform(8,46)*4*q*(1-q);x=cx+math.cos(a)*r;y=cy+math.sin(a)*r*.28-h
        shard=rock(1300+j,size=42,palette=[(0,'#281511'),(.35,'#62402b'),(.68,'#ae7337'),(1,'#d5a34e')],rimcol='#da9c42');shard.putalpha(shard.getchannel('A').point(lambda z:round(z*(1-.55*q))));put(dst,shard,rng.uniform(5,15)*(1-.2*q),x,y,rot=30+j*37+q*115)
    grit(dst,1220,cx,cy,.24+.7*q,.98,38);return dst

def procession(i):
    dst=blank();q=i/4
    for j,(cx,cy,rw,rh) in enumerate([(46,106,47,22),(92,98,64,31),(145,86,64,38),(192,80,37,25)]):dst.alpha_composite(cloud(300+i*19+j,cx,cy+4*math.sin(q*6+j),rw,rh,.72,.45))
    for j in range(3):dst.alpha_composite(flame(422+i*7+j*31,110+j*28,124-j*8,48+j*6,13,21+5*j,q*7,.67))
    grit(dst,931,128,122,.28+q*.28,1.07,29);return dst

frames=[*[vessel(i) for i in range(5)],*[ground(i) for i in range(4)],*[incense(i) for i in range(5)],*[burst(i) for i in range(5)],*[procession(i) for i in range(5)]];assert len(frames)==C*R
page=Image.new('RGBA',(W*C,H*R))
for i,img in enumerate(frames):
    img=img.resize((W,H),Image.Resampling.LANCZOS);a=np.array(img,dtype=np.uint8);x,y=grid(W,H);m=ss(3,12,np.minimum(np.minimum(x,W-1-x),np.minimum(y,H-1-y)));a[:,:,3]=np.round(a[:,:,3]*m).astype(np.uint8);a[:,:,:3]=np.minimum(a[:,:,:3],220);a[a[:,:,3]==0]=0;page.alpha_composite(Image.fromarray(a,'RGBA'),((i%C)*W,(i//C)*H))
# Re-clamp after PIL alpha compositing (unpremultiply can round low-alpha RGB).
a=np.array(page,dtype=np.uint8);a[:,:,:3]=np.minimum(a[:,:,:3],220);a[a[:,:,3]==0]=0;page=Image.fromarray(a,'RGBA')
stream=io.BytesIO();page.save(stream,format='WEBP',lossless=True,method=6);b=stream.getvalue();digest=sha256(b).hexdigest();name='vfx-hh-full-incense-'+digest[:8]+'.webp';(OUT/name).write_bytes(b)
p=OUT/'provenance.json';v=json.loads(p.read_text());k='vfx-hh-full-incense';assert k not in v['clips'] or v['clips'][k]['sha256']==digest
v['clips'][k]={'file':name,'frames':24,'cols':C,'rows':R,'cellW':W,'cellH':H,'atlasWidth':W*C,'atlasHeight':H*R,'frameMs':80,'blend':'source-over','pivot':W/2,'foot':H/2,'role':'Additive physical incense: bronze censer 0–4, grounded fracture 5–8, incense shafts 9–13, cinder blast 14–18, traveling ash procession 19–23; original ritual unaffected','sha256':digest,'bytes':len(b),'sourceRevision':'912245128ed30c9a544be7747ef111fd9ea67a40','sourceMaterials':[{'file':'scripts/hero/art/huong-hoa-v9-censer-source.png','sha256':expected}],'generator':'scripts/hero/build-huong-hoa-full.py; fixed seed supersampled Numpy/Pillow lit smoke, no runtime procedural art'};p.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n');print(name,len(b),digest,4*W*H*C*R)
if len(sys.argv)>2:
    vis=Image.new('RGB',page.size,(50,47,44));vis.paste(page,mask=page.getchannel('A'));vis.save(sys.argv[2])
