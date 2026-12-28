#!/usr/bin/env python3
"""Khô Lâu Chẩm Nữ: original dream material + capped original owner flower atlas.
Review-only standalone generator, never modifies game source.
"""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter
import numpy as np
import math,io,base64,hashlib,json,os,argparse
ROOT=Path(os.environ.get('KHOLAU_REPO_ROOT',Path(__file__).resolve().parents[2]))
VP=ROOT/'assets/vfx/kho-lau-cham-nu'
SOURCE=VP/'vfx-ultimate-6d99c4a8.webp';SH='6d99c4a8998fe0b7eae60b6859d9babeac63aea0d267fa4081cf26942b01f564'
BASIC=VP/'vfx-basic-56a0cb5e.webp';BH='56a0cb5e34e6722907fdae5c3ae42a316a03af7509e51b82c1dbdb341ba12fc7'
def grid(w,h): y,x=np.mgrid[-1:1:complex(h),-1:1:complex(w)];return x,y
def sm(v):v=np.clip(v,0,1);return v*v*(3-2*v)
def noise(w,h,seed):
 rng=np.random.default_rng(seed);out=np.zeros((h,w),np.float32)
 for n,k in [(5,.38),(11,.27),(24,.17),(57,.10),(138,.06),(220,.02)]:
  a=(rng.random((n,n))*255).astype(np.uint8);out+=np.asarray(Image.fromarray(a).resize((w,h),Image.Resampling.BICUBIC),dtype=np.float32)/255*k
 return out
def rgba(rgb,a,x,y,feather=.09):
 a=np.clip(a,0,1)*sm((1-np.abs(x))/feather)*sm((1-np.abs(y))/feather)
 z=np.zeros((*x.shape,4),np.uint8);z[:,:,:3]=np.clip(np.stack(rgb,-1),0,198).astype(np.uint8);z[:,:,3]=np.rint(a*255).astype(np.uint8);z[z[:,:,3]==0,:3]=0
 return Image.fromarray(z,'RGBA')
def cloud(i):
 w,h=384,272;x,y=grid(w,h);n=noise(w,h,811);n2=noise(w,h,369+i);q=i/5
 u=x+.15*np.sin(y*4+i*.68)+.26*(n-.5);v=y+.14*np.sin(x*4.5+i*.7)+.17*(n2-.5)
 # Floating silk-coloured cloud folds, multiple dark voids and soft illuminated ridges.
 lobe=np.zeros_like(x)
 for j in range(7):
  px=(j-3)*.19+.08*math.sin(j*1.7+i*.5);py=.04-.23*math.sin(j*1.9+i*.55)
  z=((u-px)/(.23+.07*math.sin(j+1)**2))**2+((v-py)/(.39+.05*math.sin(j+i)))**2
  lobe+=np.exp(-z*2.7)*(.54+.38*math.sin(j*2.3+i*.8)**2)
 density=np.clip(lobe*(.45+.75*n2),0,1)*np.exp(-((x/.88)**6+(y/.88)**6))
 # Pink side and jade side are material colour, not two flat color bands. Deep underside and lit cloud ridges.
 jade=sm((u+.20+.24*np.sin(v*4.7+i*.65))/.76);violet=np.clip(n*.64+n2*.44,0,1)
 ridge=np.clip((density-.20)*1.35,0,1);light=np.clip(.22+.50*violet+.42*ridge-.21*v,0,1)
 r=(70+122*light)*(1-jade*.39);g=(38+89*light)*(1-jade)+ (70+112*light)*jade;b=(80+104*light)*(1-jade)+(91+94*light)*jade
 a=np.clip((density-.025)*1.2,0,.87)
 return rgba((r,g,b),a,x,y)
def veil(i):
 w,h=300,492;x,y=grid(w,h);n=noise(w,h,523);q=i/4
 # Silk curtain with an asymmetrical drape, scalloped lower edge, undulating embroidered hem.
 path=.34+.19*np.sin((y+.8)*2.6+i*.44)+.14*y
 left=-.93+.13*np.sin(y*2.9+i*.32);right=path+.43*(1-y)*.24
 bottom=.88-.22*(1+np.cos((x+.3)*6+i*.32))*.5
 a=sm((x-left)/.08)*sm((right-x)/.16)*sm((bottom-y)/.14)*sm((y+1)/.09)
 folds=.47+.35*np.sin((x+.18*np.sin(y*3+i*.6))*17+2.4*y+i*.35)+.16*np.sin(x*38+y*3.1)
 silk=np.clip(folds*.63+n*.55,0,1)
 gloss=np.exp(-((np.sin((x+.1*np.sin(y*3))*17+2*y+i*.37)-.85)/.35)**2)*.34
 hue=sm((y+.24+.22*np.sin(x*4+i))/1.4)
 r=70+100*silk+40*gloss;g=(28+58*silk+23*gloss)*(1-hue*.3)+(22*silk)*hue;b=81+101*silk+25*gloss
 # Threaded metallic embroidery, subtly repeated glyph-free flowers along the weighted outer edge.
 edge=np.exp(-((right-x-.04)/.028)**2)*a; gold=edge*(.46+.34*np.sin(y*45)**2)
 r=r*(1-gold)+gold*(146+30*silk);g=g*(1-gold)+gold*(94+50*silk);b=b*(1-gold)+gold*(48+28*silk)
 return rgba((r,g,b),a*.82,x,y)
def pillow(i):
 # The actual embroidered cushion from Khô Lâu's own idle pose. Mirror the unobstructed left half
 # into a small dream echo; no other hero's art or invented skull/bell. The waking body remains unchanged.
 path=ROOT/'assets/characters/kho-lau-cham-nu/idle-0-903b5688.webp';raw=path.read_bytes()
 assert hashlib.sha256(raw).hexdigest()=='903b5688c02441a3ccfc4270ef62eb0556dcb34aabb01dd8720d4d8bf50209db'
 a=Image.open(io.BytesIO(raw)).convert('RGBA').crop((0,0,240,220)).crop((50,99,85,143))
 mask=Image.new('L',a.size);d=ImageDraw.Draw(mask);d.polygon([(14,0),(34,0),(34,43),(17,41),(10,35),(9,29),(3,26),(1,20),(2,15),(6,9),(8,5)],fill=255)
 mask=mask.filter(ImageFilter.GaussianBlur(.7));z=np.asarray(a).copy();z[:,:,3]=(z[:,:,3].astype(float)*np.asarray(mask)/255).astype('uint8')
 a=Image.fromarray(z,'RGBA');full=Image.new('RGBA',(70,44));full.paste(a,(0,0));full.paste(a.transpose(Image.Transpose.FLIP_LEFT_RIGHT),(35,0))
 full=full.resize((286,158),Image.Resampling.LANCZOS);z=np.asarray(full).astype(np.float32)
 rgb=z[:,:,:3]/255;mx=rgb.max(axis=-1);scale=np.minimum(1,.775/np.maximum(.001,mx));z[:,:,:3]=rgb*scale[:,:,None]*255
 # second echo cooler, still the same original cushion material; feathered edges and no hard seam.
 if i: z[:,:,:3]*=np.array([.82,.86,1.0])
 out=Image.new('RGBA',(300,170));out.paste(Image.fromarray(z.astype(np.uint8),'RGBA'),(7,6));return out
def petal(i):
 w=h=86;x,y=grid(w,h);n=noise(w,h,112+i);q=i/7
 u=x+.14*np.sin(y*3+i)*(-1 if i%2 else 1)
 # Curled blossom petal, asymmetric taper and a fine midrib.
 widen=.58*np.sqrt(np.clip(1-(y/.89)**2,0,1))*(.83+.23*y)
 m=sm((widen-np.abs(u-.12*y))/.10)*sm((.94-np.abs(y))/.08)
 curl=.45+.32*np.cos((u+.18*y)*5+i*.4)+.22*n
 shine=np.exp(-((u+.10+.14*y)/.14)**2)*.22
 R=119+58*curl+28*shine;G=61+79*curl+33*shine;B=100+76*curl+18*shine
 if i%4==3:R*=.72;G+=23;B+=5
 return rgba((R,G,B),m*.94,x,y)
def pulse(i):
 w,h=440,210;x,y=grid(w,h);r=np.sqrt(x*x+y*y);th=np.arctan2(y,x);n=noise(w,h,411);n2=noise(w,h,917+i)
 q=i/5;R=.25+.61*q
 rr=r*(1+.10*(n-.5)+.055*np.sin(th*9+i*.8))
 wave=np.exp(-((rr-R)/(.055+.028*q))**2)*(.42+.75*n2)
 echo=np.exp(-((rr-R*.69)/(.10+.035*q))**2)*(.33+.37*n)
 hollow=np.exp(-((rr-R*.42)/(.19+.025*q))**2)*.12
 edge=np.exp(-((rr-R*.96)/.030)**2)*(.30+.50*n)
 a=np.clip(wave*.68+echo*.44+hollow*.42+edge*.38,0,.86)
 jade=sm((np.sin(th*2+i*.36)+.35)/1.5);sh=np.clip(.32+.45*n+edge*.6,0,1)
 red=(95+86*sh)*(1-jade*.32);green=(42+88*sh)*(1-jade)+(88+100*sh)*jade;blue=107+84*sh
 return rgba((red,green,blue),a,x,y)
def source_sheet(path,digest):
 raw=path.read_bytes();assert hashlib.sha256(raw).hexdigest()==digest
 return Image.open(io.BytesIO(raw)).convert('RGBA')
def owner_frame(i,kind):
 if kind=='orb':sheet=source_sheet(SOURCE,SH);cw,ch=360,202;f=i;crop=(0,0,242,202);size=(246,206)
 elif kind=='sweep':sheet=source_sheet(SOURCE,SH);cw,ch=360,202;f=i+12;crop=(0,0,360,202);size=(364,206)
 else:sheet=source_sheet(BASIC,BH);cw,ch=396,167;f=i+3;crop=(0,0,396,167);size=(400,171)
 a=sheet.crop((f%8*cw,f//8*ch,(f%8+1)*cw,(f//8+1)*ch)).crop(crop)
 z=np.asarray(a).astype(np.float32);x,y=grid(a.width,a.height)
 # Soft cap of the owner's near-white streaks. Original flower/spiral/silk geometry remains exact.
 rgb=z[:,:,:3]/255;mx=rgb.max(axis=-1)
 scale=np.minimum(1, .775/np.maximum(.001,mx))
 z[:,:,:3]=rgb*scale[:,:,None]*255
 z[:,:,3]*=sm((1-np.abs(x))/.028)*sm((1-np.abs(y))/.028)
 z[z[:,:,3]<=0,:3]=0
 out=Image.new('RGBA',size);out.paste(Image.fromarray(z.astype(np.uint8),'RGBA'),((size[0]-a.width)//2,(size[1]-a.height)//2))
 return out
SPECS={
 'vfx-kl-cloud':(cloud,6,3,90,'Dream palace rose/jade mist, sculpted cloud folds'),
 'vfx-kl-veil':(veil,4,2,120,'Embroidered plum silk curtain, draped translucent dream depth'),
 'vfx-kl-pillow':(pillow,2,2,160,'Actual original heroine brocade pillow half-crop mirrored into a floating dream echo, review only'),
 'vfx-kl-petal':(petal,8,4,72,'Warm rose/jade curled petal, foreground depth'),
 'vfx-kl-pulse':(pulse,6,3,48,'Layered sleepy dream wave ring, no hard edge'),
 'vfx-kl-owner-orb':(lambda i:owner_frame(i,'orb'),12,4,90,'Owner original floral spiral frames 0–11; capped luminance, cropped for readable scale'),
 'vfx-kl-owner-sweep':(lambda i:owner_frame(i,'sweep'),12,4,90,'Owner original flower sweep and aftermath frames 12–23; no white flash added'),
 'vfx-kl-owner-lane':(lambda i:owner_frame(i,'lane'),5,3,60,'Owner original ATK pink petal flow frames 3–7, cropped edges only')
}
def bake():
 out={};previews={}
 for k,(fn,n,cols,ms,role) in SPECS.items():
  images=[fn(i) for i in range(n)];w,h=images[0].size;rows=(n+cols-1)//cols;atlas=Image.new('RGBA',(w*cols,h*rows))
  for i,im in enumerate(images):
   z=np.asarray(im);a=z[:,:,3];assert a[0].max()==a[-1].max()==a[:,0].max()==a[:,-1].max()==0
   assert not np.any((a>=128)&(z[:,:,:3].min(axis=2)>200));assert (a>0).sum()>50
   atlas.paste(im,(i%cols*w,i//cols*h))
  b=io.BytesIO();atlas.save(b,'WEBP',lossless=True,method=6);raw=b.getvalue();sh=hashlib.sha256(raw).hexdigest()
  meta=dict(file=k+'-'+sh[:8]+'.webp',frames=n,cols=cols,rows=rows,cellW=w,cellH=h,atlasWidth=w*cols,atlasHeight=h*rows,frameMs=ms,blend='source-over',role=role,sha256=sh,bytes=len(raw),generator='build-kho-lau-dream-review.py',keying='true alpha, feathered edges, capped near-white; original seeded textures')
  if k.startswith('vfx-kl-owner'):
   meta.update(sourceClip=BASIC.name if k.endswith('lane') else SOURCE.name,sourceSha256=BH if k.endswith('lane') else SH,sourceFrames=list(range(3,8)) if k.endswith('lane') else list(range(0,12)) if k.endswith('orb') else list(range(12,24)),keying='owner existing alpha, original geometry, soft luminance cap and feathered crop')
  if k=='vfx-kl-pillow':meta.update(sourceClip='idle-0-903b5688.webp',sourceSha256='903b5688c02441a3ccfc4270ef62eb0556dcb34aabb01dd8720d4d8bf50209db',sourceFrames=[0],keying='actual owner idle pillow crop x50:85 y99:143, mirrored at center, feathered alpha')
  out[k]=(meta,raw);previews[k]=images[min(n-1,2)]
 return out,previews
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('out',nargs='?');p.add_argument('--preview',action='store_true');p.add_argument('--stdout',action='store_true');a=p.parse_args()
 out,prev=bake()
 if a.preview:
  board=Image.new('RGBA',(900,720),(18,12,30,255));board.alpha_composite(prev['vfx-kl-veil'],(0,0));board.alpha_composite(prev['vfx-kl-veil'].transpose(Image.Transpose.FLIP_LEFT_RIGHT),(600,0));board.alpha_composite(prev['vfx-kl-cloud'],(257,20));board.alpha_composite(prev['vfx-kl-pillow'],(300,200));board.alpha_composite(prev['vfx-kl-owner-orb'],(320,360));board.alpha_composite(prev['vfx-kl-pulse'],(230,505));board.alpha_composite(prev['vfx-kl-petal'],(195,460));board.alpha_composite(prev['vfx-kl-owner-sweep'],(470,350));z=io.BytesIO();board.convert('RGB').save(z,'JPEG',quality=94);print(base64.b64encode(z.getvalue()).decode())
 elif a.stdout:
  for k,(m,b) in out.items():print(json.dumps([k,m,base64.b64encode(b).decode()],separators=(',',':')))
 else:
  if not a.out:p.error('provide review output directory')
  path=Path(a.out);path.mkdir(parents=True,exist_ok=True)
  for m,b in out.values():(path/m['file']).write_bytes(b)
  (path/'provenance-concept.json').write_text(json.dumps({k:m for k,(m,_) in out.items()},ensure_ascii=False,indent=2))
