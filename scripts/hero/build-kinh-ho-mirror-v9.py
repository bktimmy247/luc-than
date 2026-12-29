#!/usr/bin/env python3
"""Kính Hồ Yêu V9: original authored mirror plus seeded 2D water materials.
Pillow/NumPy only. Existing source animation, audio and effects are not replaced.
The mirror source is original ImageGen artwork of this hero's moonlit lake, bronze lotus relief and jade inlay, generated 29 Dec 2026.
"""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter
import numpy as np
import math,io,hashlib,json,argparse
ROOT=Path(__file__).resolve().parents[2];DIR=ROOT/'assets/vfx/kinh-ho-yeu'
SOURCE=ROOT/'asset-sources/kinh-ho-yeu-v9-mirror.png'
TAU=math.tau
S=lambda x:np.clip(x,0,1)
def sm(x):
 p=S(x);return p*p*(3-2*p)
def coord(w,h):
 y,x=np.mgrid[:h,:w].astype(np.float32);return (2*x+1)/w-1,(2*y+1)/h-1
def noise(x,y,seed):
 R=np.random.default_rng(seed);n=np.zeros_like(x)
 for f,a in [(2.3,.32),(5.5,.25),(11,.19),(24,.14),(51,.07),(108,.03)]:
  for _ in range(3):
   th,p=R.uniform(0,TAU,2);n+=a*np.sin(f*(x*np.cos(th)+y*np.sin(th))+p)/3
 return S(n+.5)
def rgba(rgb,a,x,y):
 a=np.uint8(S(a)*S((1-abs(x))/.055)*S((1-abs(y))/.055)*255+.5)
 rgb=np.uint8(np.clip(rgb,0,238));rgb[:,:,0]=np.minimum(rgb[:,:,0],198);rgb[a==0]=0
 return Image.fromarray(np.dstack([rgb,a]),'RGBA')
def mirror(p):
 im=Image.open(SOURCE).convert('RGBA');im=im.crop(im.getbbox());im.thumbnail((462,462),Image.Resampling.LANCZOS)
 frame=Image.new('RGBA',(480,480));frame.paste(im,((480-im.width)//2,(480-im.height)//2))
 arr=np.array(frame);x,y=coord(480,480);r=np.hypot(x,y)
 # Glass breathes under directional moonlight; the heavy rim stays intact, original material remains visible.
 band=np.exp(-((y+.33*x+.16-.14*p)/.13)**2)*sm((.62-r)/.09)
 if p:
  arr[:,:,:3]=np.uint8(np.minimum(arr[:,:,:3].astype(float)+band[:,:,None]*np.array([10,40,32]),238))
 frame=Image.fromarray(arr,'RGBA')
 if p==2:
  d=ImageDraw.Draw(frame);R=np.random.default_rng(26550);cx,cy=244,247
  # A fracture from the target contact point, jagged unequal radial facets, not a glowing geometric outline.
  for i in range(12):
   an=i*TAU/12+R.uniform(-.12,.12);pts=[(cx,cy)]
   for j in range(1,7):
    rad=145*j/6;th=an+R.uniform(-.13,.13);pts.append((cx+rad*math.cos(th),cy+rad*math.sin(th)))
   d.line(pts,fill=(4,23,32,255),width=5);d.line([(x-1,y-1) for x,y in pts],fill=(108,214,207,255),width=2)
   if i%2==0:
    x,y=pts[4];q=(x+26*math.cos(an+.8),y+32*math.sin(an+.8));d.line([(x,y),q],fill=(89,186,180,255),width=2)
 return frame
def pool(p):
 w,h=420,250;x,y=coord(w,h);z=np.hypot(x/.94,y/.86);T=np.arctan2(y/.86,x/.94);n=noise(x*2.4,y*3,733)
 r=z+.025*np.sin(T*9+p*TAU)+.035*(n-.5);edge=sm((.95-r)/.14)
 ca=(np.sin(x*13+y*24+n*7-p*TAU)+np.sin(x*16-y*18+n*5+p*TAU))*.5;veins=S(1-np.abs(ca)*4)**5
 ripple=0
 for j in range(4):
  rr=.36+j*.16+.035*math.sin(p*TAU);ripple+=np.exp(-((r-rr)/.026)**2)*(.3+.55*(.5+.5*np.sin(T*11+p*TAU+j)))
 rim=np.exp(-((r-.85)/.054)**2);k=S(.24+.3*n+.30*veins+.35*ripple+.33*rim)
 rgb=np.stack([4+47*k+33*rim,20+132*k+35*rim,30+150*k+27*rim],-1)
 return rgba(rgb,edge*(.58+.39*k),x,y)
def surge(p):
 w,h=450,270;x,y=coord(w,h);n=noise(x*2.8,y*2.5,888);m=noise(x*5,y*3,126)
 span=sm((x+.88-.14*p)/.19)*sm((.87-.03*p-x)/.18)
 arc=-.34-.32*np.exp(-((x+.18)/.46)**2)+.22*x+.16*np.sin(x*5+p*6)
 arc+=.055*np.sin(x*25+p*9)+.08*(n-.5);base=.60-.16*x*x+.07*np.sin(x*8+p*7)
 v=S((y-arc)/(base-arc+.01));body=sm((y-arc)/.08)*sm((base-y)/.16)*span
 ridges=(.5+.5*np.sin(x*16+v*13+n*7+p*7))**3
 foam=np.exp(-((y-arc)/(.07+.055*n))**2)*span*(.68+.3*m)
 streak=np.exp(-((y-arc-.10)/.09)**2)*span*(.2+.65*ridges)
 spray=sm((n-.41)*3)*np.exp(-((y-arc+.15)/(.23+.09*p))**2)*span*(.36+.3*m)
 light=S(.18+.35*n+.30*ridges+.4*foam+.33*streak)*(.75+.25*np.sin(v*math.pi*.95))
 rgb=np.stack([9+62*light+77*foam,29+141*light+58*foam,40+147*light+52*foam],-1)
 im=rgba(rgb,S(body*(.82+.15*m)+foam*.63+spray*.42),x,y);d=ImageDraw.Draw(im);R=np.random.default_rng(861)
 for _ in range(30):
  xx=R.uniform(-.76,.77);u=R.random();yy=-.35-.31*np.exp(-((xx+.18)/.46)**2)+.22*xx-u*(.12+.31*p);xx+=np.sign(xx)*.15*p*u
  px=(xx+1)/2*w;py=(yy+1)/2*h;rr=R.uniform(1.6,4.4)*(1-.32*p)
  if 9<px<w-9 and 9<py<h-9:d.ellipse((px-rr,py-rr*1.6,px+rr,py+rr*1.6),fill=(40+int(68*u),133+int(70*u),153+int(64*u),int(115+110*u)))
 return im
def veil(p):
 w,h=340,230;x,y=coord(w,h);n=noise(x*2+.05*p,y*3+.1*p,117);m=noise(x*5,y*3+p*.14,181)
 arc=y+.11*np.sin(4*x+2*p)+.09*n;vol=np.exp(-(arc/.53)**2)*sm((n-.28)*2.1)*sm((1-abs(x))/.35)
 l=S((m-n+.45)*1.4);return rgba(np.stack([7+36*l,29+100*l,42+130*l],-1),vol*.70,x,y)
def shard(i):
 # Cut actual mirror surface or bronze relief, clip to an irregular shard and add shaded depth.
 full=mirror(2);R=np.random.default_rng(200+i);cx,cy=240,240;ang=i*TAU/8;rad=100 if i%3 else 185
 x,y=cx+rad*math.cos(ang),cy+rad*math.sin(ang);source=full.crop((int(x-49),int(y-56),int(x+49),int(y+56))).resize((102,114))
 mask=Image.new('L',(102,114));d=ImageDraw.Draw(mask);pts=[]
 for j in range(5):
  a=j*TAU/5+R.uniform(-.2,.2);rr=R.uniform(.30,.45);pts.append((51+math.cos(a)*rr*100,57+math.sin(a)*rr*110))
 d.polygon(pts,fill=255);source.putalpha(mask)
 im=Image.new('RGBA',(112,128));q=ImageDraw.Draw(im);q.polygon([(x+8,y+10) for x,y in pts],fill=(10,34,41,230));im.alpha_composite(source,(4,4));q=ImageDraw.Draw(im)
 q.line([(x+4,y+4) for x,y in pts+[pts[0]]],fill=(82,193,182,245),width=2)
 return im
def save(k,frames,cols,role,ms):
 w,h=frames[0].size;rows=math.ceil(len(frames)/cols);atlas=Image.new('RGBA',(w*cols,h*rows))
 for i,f in enumerate(frames):
  ar=np.array(f);ar[0,:,:]=0;ar[-1,:,:]=0;ar[:,0,:]=0;ar[:,-1,:]=0;ar[:,:,0]=np.minimum(ar[:,:,0],198);ar[:,:,:3]=np.minimum(ar[:,:,:3],238);ar[ar[:,:,3]==0]=0
  atlas.paste(Image.fromarray(ar,'RGBA'),((i%cols)*w,(i//cols)*h))
 out=io.BytesIO();atlas.save(out,'WEBP',lossless=True,method=4);b=out.getvalue();sha=hashlib.sha256(b).hexdigest();name=f'{k}-{sha[:8]}.webp';(DIR/name).write_bytes(b)
 return dict(file=name,frames=len(frames),cols=cols,rows=rows,cellW=w,cellH=h,atlasWidth=w*cols,atlasHeight=h*rows,frameMs=ms,blend='source-over',pivot=w/2,foot=h/2,generator='scripts/hero/build-kinh-ho-mirror-v9.py',role=role,sha256=sha,bytes=len(b))
def main():
 p=DIR/'provenance.json';m=json.loads(p.read_text())
 clips={'vfx-khy-mirror':([mirror(i) for i in range(3)],3,'Gương đồng chạm sen và mặt hồ phản chiếu, rạn kính.',90),'vfx-khy-pool':([pool(i/4) for i in range(4)],2,'Lớp hồ dưới chân địch.',85),'vfx-khy-surge':([surge(i/3) for i in range(4)],2,'Khối nước dày, bọt gãy và giọt bắn.',68),'vfx-khy-veil':([veil(i/3) for i in range(3)],3,'Màn hơi nước theo chiều sâu.',96),'vfx-khy-shard':([shard(i) for i in range(8)],4,'Mảnh vỡ cắt từ chính phù điêu và mặt kính.',70)}
 for k,(frames,cols,role,ms) in clips.items():m['clips'][k]=save(k,frames,cols,role,ms)
 m.setdefault('source',{})['mirrorV9']={'original':'asset-sources/kinh-ho-yeu-v9-mirror.png','prompt':'Ancient mystical bronze mirror of the Jade Water Lake demon with sculpted curling wave and lotus reliefs, jade turquoise inlays, moonlit mountain lake inside reflective glass, transparent isolated high quality fantasy RPG art, no text or characters.','method':'Original image generation and offline seeded material layers; existing VFX and SFX preserved.'}
 p.write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n')
 print('decoded MiB',sum(m['clips'][k]['atlasWidth']*m['clips'][k]['atlasHeight']*4 for k in clips)/2**20)
if __name__=='__main__':main()
