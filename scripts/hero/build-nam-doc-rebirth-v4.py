#!/usr/bin/env python3
"""Offline original props, toxic pressure and material textures for Nấm Độc Rebirth V4.
Inputs: the original two OpenAI imagegen RGBA sheets; same source SHA recorded in provenance.
Only edges/packing and original seeded raster textures; native hero art/SFX untouched.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import argparse, hashlib, io, json, math
import numpy as np
from scipy.ndimage import label,binary_dilation,find_objects
TAU=2*np.pi
S=lambda n:np.clip(n,0,1)
def grid(w,h):
 y,x=np.mgrid[:h,:w].astype(np.float32);return 2*x/(w-1)-1,2*y/(h-1)-1

def noise(seed,x,y):
 r=np.random.default_rng(seed);d=np.zeros_like(x)
 for f,a in [(2.1,.31),(5.8,.25),(13,.19),(26,.12),(55,.09),(107,.045)]:
  for _ in range(5):
   phi=r.uniform(0,TAU);q=r.uniform(0,TAU);d+=np.sin((x*np.cos(phi)+y*np.sin(phi))*f+q)*a/5
 return S(.5+d)
def rgba(rgb,alpha,x,y):
 alpha=S(alpha)*S((1-abs(x))/.055)*S((1-abs(y))/.055);a=np.round(alpha*255).astype(np.uint8);rgb=np.uint8(np.clip(rgb,0,225));rgb[a==0]=0
 return Image.fromarray(np.dstack((rgb,a)),'RGBA')
def components(path,n=3):
 im=np.array(Image.open(path).convert('RGBA'));lab,_=label(im[:,:,3]>13);counts=np.bincount(lab.ravel());ids=np.argsort(counts[1:])[-n:]+1;boxes=find_objects(lab);out=[]
 for k in sorted(ids,key=lambda i:boxes[i-1][1].start):
  m=binary_dilation(lab==k,iterations=5);m&=~((lab!=k)&(lab>0));a=im.copy();a[:,:,3]*=m;a[a[:,:,3]==0]=0;pic=Image.fromarray(a,'RGBA');out.append(pic.crop(pic.getbbox()))
 return out

def pad_fit(src,w,h):
 k=min((w-24)/src.width,(h-24)/src.height);nw,nh=round(src.width*k),round(src.height*k);a=src.resize((nw,nh),Image.Resampling.LANCZOS);dst=Image.new('RGBA',(w,h));dst.alpha_composite(a,((w-nw)//2,h-nh-12));return dst

def pad_stretch(src,w,h):
 a=src.resize((w-24,h-24),Image.Resampling.LANCZOS);dst=Image.new('RGBA',(w,h));dst.alpha_composite(a,(12,12));return dst

def ground(i):
 w,h=500,244;x,y=grid(w,h);n=noise(100,x*2,y*2);det=noise(244,x*5,y*6);r=np.hypot(x,y);th=np.arctan2(y,x);p=(i+1)/4
 dist=r+.05*np.sin(th*11)+.11*(n-.5);env=S((.99-dist)/.15)*S((p*.85+.23-dist)/.22)
 branch=abs(np.sin(th*9+dist*5+n*5));small=abs(np.sin(th*21-dist*11+det*6));roots=(np.exp(-(branch/.11)**2)*(.55+.45*n)+.7*np.exp(-(small/.08)**2)*S((dist-.12)/.3))*S((p*.9+.1-dist)/.18)
 creases=S(roots*.82);core=creases*(.4+.6*np.sin(dist*27+th*6+det*4)**2);relief=S(.12+.64*n+.18*det);grain=18*(det-.45);hue=S((n-.42)*2+.2*det)
 rgb=np.stack([13+49*relief+104*core+grain,13+46*relief+124*core+grain,15+33*relief+20*core+15*hue+grain],-1)
 return rgba(rgb,env*(.90+.08*det),x,y)
def shock(i):
 w,h=384,176;x,y=grid(w,h);q=(i+.6)/6.;n=noise(938,x*2-q*.5,y*2+q*.3);det=noise(881,x*6+q*.4,y*7-q*.15)
 r=np.hypot(x,y);th=np.arctan2(y,x);d=r+.035*np.sin(th*15+q*8)+.08*(n-.5);rim=.39+.49*q
 swell=np.exp(-((d-rim)/(.13+.04*q))**2)*S((n-.24)*2.3);tail=np.exp(-((d-(rim-.15))/.23)**2)*.55*S((det-.25)*2.1)
 rift=S((det-.5)*3.5)*swell;front=S((d-rim+.04)/.14);light=S(.25+.5*swell+.25*rift)
 rgb=np.stack([26+105*light+38*rift+22*front,32+116*light+48*rift+26*front,18+32*light+11*rift],-1)
 return rgba(rgb,S(swell*.92+tail*.75)*S((1-r)/.06),x,y)
def atmosphere():
 w,h=400,500;x,y=grid(w,h);n=noise(575,x*1.8,y*1.4);d=noise(699,x*5,y*6);r=np.sqrt((x*.78)**2+((y+.04)*.72)**2);halo=S((r-.38)/.65);top=S((-y+.2)/.8)
 a=(.25+.44*halo+.23*top)*S((n-.15)*1.7);v=S(.22+.45*(n-.25)+.17*d);rgb=np.stack([15+44*v,12+17*v,19+55*v],-1)
 return rgba(rgb,a,x,y)
def flakes(i,caps):
 if i<4:
  a=caps[0 if i<2 else 2];sx,sy=a.size;sz=min(sx,sy)*.20;cx=sx*(.23+.16*i);cy=sy*(.16 if i<2 else .28)
  fr=a.crop(tuple(map(int,(cx-sz/2,cy-sz/2,cx+sz/2,cy+sz/2)))).resize((80,80),Image.Resampling.LANCZOS);m=Image.new('L',(80,80));ImageDraw.Draw(m).polygon([(8,19),(34,5),(68,17),(72,45),(46,71),(14,51)],fill=255);m=m.filter(ImageFilter.GaussianBlur(.65));ar=np.array(fr);ar[:,:,3]=(ar[:,:,3].astype(np.uint16)*np.array(m).astype(np.uint16)//255).astype(np.uint8);return Image.fromarray(ar,'RGBA')
 w=h=80;x,y=grid(w,h);n=noise(616+i,x*4,y*5);th=np.arctan2(y,x);r=np.hypot(x*(1+.04*i),y*(.85+.02*i));boundary=.59+.08*np.sin(th*(4+i%3)+i)+.06*np.sin(th*7+i);a=S((boundary-r)/.13);l=S(.6-.42*x-.4*y);gl=np.exp(-((x+.2)**2+(y+.25)**2)/.10)
 rgb=np.stack([35+96*l+75*gl+15*n,45+123*l+48*gl+15*n,16+48*l+11*gl],-1);return rgba(rgb,a,x,y)
def save(path,key,frames,cols,role,generator):
 w,h=frames[0].size;rows=math.ceil(len(frames)/cols);sheet=Image.new('RGBA',(w*cols,h*rows))
 for i,fr in enumerate(frames):
  ar=np.array(fr.convert('RGBA'));ar[[0,-1],:]=0;ar[:,[0,-1]]=0;ar[:,:,:3]=np.minimum(ar[:,:,:3],225);bad=(ar[:,:,3]>=128)&(np.min(ar[:,:,:3],-1)>200);ar[bad,:3]=np.minimum(ar[bad,:3],190);ar[ar[:,:,3]==0]=0
  assert not ((ar[:,:,3]>=128)&(np.min(ar[:,:,:3],-1)>200)).any();sheet.paste(Image.fromarray(ar,'RGBA'),((i%cols)*w,(i//cols)*h))
 b=io.BytesIO();sheet.save(b,'WEBP',lossless=True,method=6);data=b.getvalue();sha=hashlib.sha256(data).hexdigest();name=f'{key}-{sha[:8]}.webp';(path/name).write_bytes(data)
 return dict(file=name,frames=len(frames),cols=cols,rows=rows,cellW=w,cellH=h,atlasWidth=w*cols,atlasHeight=h*rows,frameMs=100,blend='source-over',pivot=w/2,foot=h/2,generator=generator,role=role,sha256=sha,bytes=len(data))
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--props',type=Path,required=True);ap.add_argument('--eruption',type=Path,required=True);ap.add_argument('--out',type=Path,required=True);ap.add_argument('--preview',type=Path);a=ap.parse_args();caps=components(a.props);gas=components(a.eruption);print('prop sizes',[x.size for x in caps],'pressure sizes',[x.size for x in gas]);assert len(caps)==len(gas)==3
 proc='scripts/hero/build-nam-doc-rebirth-v4.py (original seeded raster material)';ai='OpenAI image generation (original game props/effects, true alpha), packed by scripts/hero/build-nam-doc-rebirth-v4.py'
 specs={
 'vfx-bd-fungus-v4-crown':([pad_fit(x,416,500) for x in caps],3,'Three sculpted purple mushroom crowns, gills and wet roots; centre feet locked.',ai),
 'vfx-bd-fungus-v4-plume':([pad_stretch(x,352,368) for x in gas],3,'Three original toxic pressure sprites: vertical geyser, horizontal roll, radial plume.',ai),
 'vfx-bd-fungus-v4-ground':([ground(i) for i in range(4)],2,'Four-stage branching soil mycelium, organic veins and wet material.',proc),
 'vfx-bd-fungus-v4-shock':([shock(i) for i in range(6)],3,'Six torn volumetric pressure skirts, with feathered edges.',proc),
 'vfx-bd-fungus-v4-atmosphere':([atmosphere()],1,'Plum canopy atmosphere with textured dim peripheral shadow.',proc),
 'vfx-bd-fungus-v4-flakes':([flakes(i,caps) for i in range(8)],4,'Torn original crown folds and solid spore grains.',ai+' + seeded material')}
 a.out.mkdir(parents=True,exist_ok=True);man={}
 for k,(frames,cols,role,generator) in specs.items():
  man[k]=save(a.out,k,frames,cols,role,generator)
  if a.preview:
   a.preview.mkdir(parents=True,exist_ok=True);canvas=Image.new('RGB',(frames[0].width*len(frames),frames[0].height),(22,25,23))
   for i,fr in enumerate(frames):canvas.paste(fr,(frames[0].width*i,0),fr)
   canvas.thumbnail((1500,600));canvas.save(a.preview/(k+'.jpg'),quality=94)
 (a.out/'v4-manifest.json').write_text(json.dumps(man,ensure_ascii=False,indent=2)+'\n');print('decoded MiB',sum(v['atlasWidth']*v['atlasHeight']*4 for v in man.values())/2**20)
if __name__=='__main__':main()
