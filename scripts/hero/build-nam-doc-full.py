#!/usr/bin/env python3
"""Nấm Độc full additive: recompose the original V5 painted material offline.
The six original source pages are from the unmerged archive #750 at exact
61d0ffc04fa76656063f27689c8473c3387b6a32; their hashes are checked. This script
never touches the original hero sprites, VFX, SFX or gameplay.
"""
from pathlib import Path
import argparse, hashlib, io, json, math
from PIL import Image, ImageFilter
import numpy as np

ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'assets/vfx/nam-doc-tieu-vu'
W,H,C,R=304,240,8,4
S=2
CW,CH=W*S,H*S
KEY='vfx-nd-full-grove'
REV='61d0ffc04fa76656063f27689c8473c3387b6a32'
M={
 'crown':('vfx-bd-fungus-v4-crown-8aaf8068.webp','8aaf80681365871db97020fd25c542fa9adf35a2b10676f56d2710a724a04f5f',416,500,3,3),
 'plume':('vfx-bd-fungus-v4-plume-4692e1ec.webp','4692e1ecabb0eac3d27cdb05e5f6036667f31368615342228c2b32bf407eed65',352,368,3,3),
 'ground':('vfx-bd-fungus-v4-ground-ed7b4f93.webp','ed7b4f9373781cfe0c2e225de3d7afb37454ddaa4af3137b20db1917a6a81249',500,244,2,4),
 'shock':('vfx-bd-fungus-v4-shock-d1abf98f.webp','d1abf98fde95eefeaa2ac54e1ca5b377152978c351cf16f040c33fb7e6be827c',384,176,3,6),
 'atmo':('vfx-bd-fungus-v4-atmosphere-ee57dd68.webp','ee57dd6814354e482990bb7b1bb9d00633817c1ab230e132f840d187ed1d653a',400,500,1,1),
 'flakes':('vfx-bd-fungus-v4-flakes-b969da11.webp','b969da1171adfd7f01826eac8cd33d490690014e9afb93c96185d046efd2f276',80,80,4,8),
}
sat=lambda x:max(0.,min(1.,float(x)))
def sm(x):
 x=sat(x);return x*x*(3-2*x)
def load_materials(src):
 out={}
 for name,(f,sha,w,h,n,frames) in M.items():
  p=src/f;assert hashlib.sha256(p.read_bytes()).hexdigest()==sha,p
  im=Image.open(p).convert('RGBA');out[name]=[]
  for i in range(frames):
   cell=im.crop((i%n*w,i//n*h,(i%n+1)*w,(i//n+1)*h));box=cell.getbbox();assert box
   pic=cell.crop(box)
   if name=='atmo':
    ar=np.array(pic);hh,ww=ar.shape[:2];yy,xx=np.mgrid[:hh,:ww];edge=np.minimum.reduce([xx,ww-1-xx,yy,hh-1-yy]);z=np.clip(edge/min(ww*.16,hh*.13),0,1);ar[:,:,3]=np.round(ar[:,:,3]*z*z*(3-2*z)).astype(np.uint8);pic=Image.fromarray(ar)
   out[name].append(pic)
 return out
def plane():return Image.new('RGBA',(CW,CH))
def draw(im,src,x,y,w,h=None,alpha=1.,angle=0.,bottom=False,mirror=False,grade=None):
 if w<1 or alpha<=0:return
 if h is None:h=w*src.height/src.width
 p=src.resize((max(1,round(w*S)),max(1,round(h*S))),Image.Resampling.LANCZOS)
 if mirror:p=p.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
 if grade:
  a=np.array(p);a[:,:,:3]=(a[:,:,:3]*np.array(grade)[None,None,:]).clip(0,220).astype(np.uint8);p=Image.fromarray(a)
 if angle:p=p.rotate(angle,Image.Resampling.BICUBIC,expand=True)
 if alpha<1:p.putalpha(p.getchannel('A').point(lambda a:round(a*sat(alpha))))
 px=round(x*S-p.width/2);py=round(y*S-p.height*(1 if bottom else .5));im.alpha_composite(p,(px,py))
def finalize(im):
 arr=np.asarray(im.resize((W,H),Image.Resampling.LANCZOS)).copy()
 Y,X=np.mgrid[:H,:W];edge=np.minimum.reduce([X,W-1-X,Y,H-1-Y]);alpha=np.clip((edge-3)/6,0,1)
 arr[:,:,3]=np.round(arr[:,:,3]*alpha).astype(np.uint8);arr[:,:,:3]=np.minimum(arr[:,:,:3],220);m=(arr[:,:,3]>=128)&(arr[:,:,:3].min(axis=2)>200);arr[m,2]=np.minimum(arr[m,2],174);arr[arr[:,:,3]==0]=0
 assert np.count_nonzero(arr[:,:,3]>=112)>55
 return Image.fromarray(arr,'RGBA')
def soil(i,a):
 q=i/7;g=sm((q+.07)/.44);f=1-.12*sm((q-.72)/.28);im=plane()
 # Two ragged mycelium skins overlap naturally; opaque dirt at centre,
 # peripheral roots fade into the existing stone rather than rectangular mattes.
 draw(im,a['ground'][min(3,i//2)],152,174,140+145*g,60+46*g,.90*f)
 draw(im,a['ground'][min(3,(i+1)//2)],152,184,150+110*g,52+32*g,.55*f,mirror=True)
 draw(im,a['atmo'][0],152,170,290,116,.45*g,grade=(.84,1.03,.78))
 rng=np.random.default_rng(482)
 for j in range(26):
  x=152+rng.uniform(-1,1)*122;y=176+rng.uniform(-1,1)*27
  sz=rng.uniform(3,11)*(0.58+.42*g)
  if (abs(x-152)+5)<128*g+15:draw(im,a['flakes'][4+j%4],x,y,sz,sz*.64,.73*f,angle=rng.uniform(-40,40))
 return finalize(im)
def grove(i,a):
 q=i/7;g=sm((q+.02)/.62);settle=math.sin(math.pi*sm((q-.40)/.60))
 im=plane()
 draw(im,a['atmo'][0],152,119,268,211,.58+.20*g,grade=(.91,.74,1.))
 draw(im,a['ground'][min(3,i//2)],152,199,278,67,.66)
 # The genuine V5 sculpted caps are separate objects. Layer back/left/right
 # then the tall central cap, growing from anchored roots with slight overshoot.
 props=[(0,67,205,105,127,0),(2,239,200,101,113,.12),(1,154,205,103,184,.18),(2,105,220,63,69,.27),(0,204,220,60,77,.32)]
 for n,x,y,w,h,delay in props:
  p=sm((q+0.17-delay)/.55);visible=.13+.87*p
  hh=h*(.15+.85*p)*(1+.05*settle);ww=w*(.32+.68*p)*(1+.035*settle)
  draw(im,a['crown'][n],x,y,ww,hh,visible,angle=(1.6 if n==1 else -1.8)*settle,bottom=True,mirror=(n==2),grade=(.95,.93,1.))
 # Subtle green-edged vapor from actual source plumes behind canopy, not a cover over heroes.
 draw(im,a['plume'][1],152,190,290,86,.18+.24*g,grade=(.9,.93,.74))
 rng=np.random.default_rng(1828)
 for j in range(15):
  x=152+rng.uniform(-110,110);y=80+rng.uniform(0,100)-22*g;sz=rng.uniform(2.4,6.0)
  draw(im,a['flakes'][4+j%4],x,y,sz,sz,.34+.27*g)
 return finalize(im)
def pressure(i,a):
 q=i/7;g=sm((q+.10)/.43);decay=1-sm((q-.43)/.57)
 im=plane()
 # Fast first material impulse; physical dust skirts roll out with the hit,
 # then the central vertical toxic geyser collapses immediately into spores.
 draw(im,a['shock'][min(5,i)],152,169,120+157*g,46+50*g,.93*max(.15,decay),grade=(.96,1.,.82))
 draw(im,a['plume'][0],152,125,73+148*g,75+105*g,(.48+.42*g)*max(.14,decay),grade=(.89,1.,.84))
 draw(im,a['plume'][1],152,180,105+170*g,48+52*g,(.52+.39*g)*max(.28,decay),grade=(.91,.95,.80))
 draw(im,a['plume'][2],152,143,60+181*g,52+80*g,.42*max(.08,decay),grade=(.85,.94,.77))
 # Solid pieces first, smaller spores follow. Ballistic arcs flatten towards
 # the original ground plane, with a late dust trail, not vertical free fall.
 rng=np.random.default_rng(1773)
 for j in range(36):
  theta=rng.uniform(0,math.pi*2);speed=rng.uniform(28,116);z=1-(1-q)**2
  x=152+math.cos(theta)*speed*z;y=178+math.sin(theta)*speed*.28*z-(25+53*rng.random())*math.sin(math.pi*q)
  sz=rng.uniform(3.5,13.)*(.92-.34*q)
  if j<12:idx=j%4;op=.88*(1-.4*q)
  else:idx=4+j%4;op=.64*(1-.36*q)
  draw(im,a['flakes'][idx],x,y,sz,sz*.86,op,angle=theta*90+q*180)
 return finalize(im)
def debris(i,a):
 q=i/7;im=plane();decay=1-sm((q-.35)/.65)
 draw(im,a['ground'][3],152,186,228,67,.48*(.48+.52*decay))
 draw(im,a['plume'][1],152,178,230+27*q,62+23*q,.42*max(.22,decay),grade=(.72,.86,.69))
 rng=np.random.default_rng(216)
 for j in range(34):
  ang=rng.uniform(0,math.pi*2);v=rng.uniform(36,132);g=1-(1-q)**2
  arc=math.sin(math.pi*q)*rng.uniform(15,74);x=152+math.cos(ang)*v*g;y=186+math.sin(ang)*v*.25*g-arc
  sz=rng.uniform(4,10.5)*(1-.18*q)
  draw(im,a['flakes'][j%8],x,y,sz,sz*.78,.74*(1-.27*q),angle=q*145+ang*45)
 return finalize(im)
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--source',type=Path,required=True);ap.add_argument('--preview',type=Path);args=ap.parse_args();a=load_materials(args.source)
 frames=[f(i,a) for f in [soil,grove,pressure,debris] for i in range(8)]
 sheet=Image.new('RGBA',(W*C,H*R))
 for i,f in enumerate(frames):sheet.paste(f,(i%C*W,i//C*H))
 b=io.BytesIO();sheet.save(b,'WEBP',lossless=True,method=6);raw=b.getvalue();sha=hashlib.sha256(raw).hexdigest();fn=f'{KEY}-{sha[:8]}.webp';(OUT/fn).write_bytes(raw)
 pv=OUT/'provenance.json';prov=json.loads(pv.read_text())
 prov['clips'][KEY]=dict(file=fn,frames=32,cols=C,rows=R,cellW=W,cellH=H,atlasWidth=W*C,atlasHeight=H*R,frameMs=90,blend='source-over',pivot=W//2,foot=H//2,
 role='Full additive mushroom grove: wet soil mycelium 0–7; staggered solid purple cap forest 8–15; toxic pressure and torn matter at native contact 16–23; settled spore and soil debris 24–31. Original stage, old strikes, wash, linger and bloom unchanged.',
 generator='scripts/hero/build-nam-doc-full.py (fixed seed offline recompose of six original V5 painted pages; no new dependencies)',sourceRevision=REV,
 sourceMaterials=[dict(file=v[0],sha256=v[1]) for v in M.values()],sha256=sha,bytes=len(raw))
 pv.write_text(json.dumps(prov,ensure_ascii=False,indent=2)+'\n')
 if args.preview:
  args.preview.mkdir(parents=True,exist_ok=True);board=Image.new('RGB',(W*4,H*4),(37,42,32))
  for row in range(4):
   for col,frame in enumerate([1,3,5,7]):
    f=frames[row*8+frame];board.paste(f,(col*W,row*H),f)
  board.save(args.preview/'nam-doc-full-atlas.jpg',quality=94)
 print(fn,len(raw),'decoded bytes',W*H*C*R*4)
if __name__=='__main__':main()
