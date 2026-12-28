#!/usr/bin/env python3
"""Hương Hỏa: deep bronze incense storm, hand-painted branching lightning, scorched floor and shield seals.
Offline seeded NumPy/Pillow material. Existing native censer clip and live glass shield stay untouched.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance
import argparse, hashlib, io, json, math
import numpy as np
ROOT=Path(__file__).resolve().parents[2];DIR=ROOT/'assets/vfx/huong-hoa-vo-dau-tang';TAU=2*np.pi
S=lambda n:np.clip(n,0,1)
def coords(w,h):
 y,x=np.mgrid[:h,:w].astype(np.float32);return 2*x/(w-1)-1,2*y/(h-1)-1
def noise(seed,x,y):
 r=np.random.default_rng(seed);a=np.zeros_like(x)
 for f,amp in [(2,.32),(5,.25),(13,.2),(29,.15),(59,.09)]:
  for _ in range(5):
   t=r.uniform(0,TAU);p=r.uniform(0,TAU);a+=np.sin((x*np.cos(t)+y*np.sin(t))*f+p)*amp/5
 return S(.5+a)
def rgba(rgb,a,x,y):
 a=S(a)*S((1-abs(x))/.05)*S((1-abs(y))/.05);A=np.uint8(np.round(a*255));C=np.uint8(np.clip(rgb,0,229));C[A==0]=0
 return Image.fromarray(np.dstack((C,A)),'RGBA')
def cloud(i):
 w,h=220,420;x,y=coords(w,h);p=i*TAU/3
 # Short broken incense billows curl around a moving axis; dense pockets separated by clear gaps, not a solid pole.
 n=noise(813+i,x*2.8+.09*np.cos(p),y*5+.08*np.sin(p));m=noise(431+i,x*5,y*8+.08*np.cos(p));q=noise(197,x*8,y*12)
 mass=np.zeros_like(x);rim=np.zeros_like(x)
 for j,(cy,rx,ry) in enumerate([(-.68,.48,.25),(-.27,.44,.29),(.11,.39,.26),(.48,.30,.26),(.77,.22,.18)]):
  cx=.16*np.sin(j*2.1+p)+.13*np.sin(y*9+p+j)
  radius=np.hypot((x-cx)/rx,(y-cy)/ry)
  puff=S((1.09-radius+.22*(n-.5))/.55)*(.58+.29*m)
  mass=1-(1-mass)*(1-puff)
  curls=np.exp(-((radius-.76-.08*np.sin(np.arctan2(y-cy,x-cx)*5+p))/ .21)**2)*S((q-.30)*1.9)
  rim=np.maximum(rim,curls*(.62+.38*np.sin(y*19+x*9+p+j)**2))
 swirl=S(.5+.5*np.sin(y*25+x*8+n*6+p));v=S(.44*rim+.44*mass+.22*swirl*mass)
 hot=S((v-.33)*1.9)
 rgb=np.stack([18+104*v+101*hot,13+65*v+63*hot,10+34*v+22*hot],-1)
 alpha=S(mass*.91+rim*.45)*(.52+.48*swirl)
 return rgba(rgb,alpha,x,y)
def vessel(meta):
 # Derive only the exact bronze vessel from the owner's frame zero, before the lightning appears.
 src=Image.open(DIR/meta['file']).convert('RGBA');cw,ch=meta['cellW'],meta['cellH']
 f=src.crop((0,0,cw,ch));bbox=f.getbbox();f=f.crop(bbox)
 ratio=min(166/f.width,154/f.height);f=f.resize((round(f.width*ratio),round(f.height*ratio)),Image.Resampling.LANCZOS)
 # Exact owner silhouette; minor tonal relief/contrast to remain legible under a storm, no invented object.
 rgb=f.convert('RGB');rgb=ImageEnhance.Contrast(rgb).enhance(1.25);rgb=ImageEnhance.Brightness(rgb).enhance(1.26);ar=np.asarray(rgb,dtype=np.float32)*np.array([1.055,1.015,.94],dtype=np.float32);rgb=Image.fromarray(np.uint8(np.clip(ar,0,229)),'RGB');rgb=rgb.filter(ImageFilter.UnsharpMask(radius=1,percent=105,threshold=2))
 f=rgb.convert('RGBA');f.putalpha(src.crop((0,0,cw,ch)).crop(bbox).resize(rgb.size,Image.Resampling.LANCZOS).getchannel('A'))
 out=Image.new('RGBA',(180,164));out.alpha_composite(f,((180-f.width)//2,(164-f.height)//2));return out
def ground(i):
 w,h=360,180;x,y=coords(w,h);r=np.hypot(x,y);th=np.arctan2(y,x);n=noise(613,x*2,y*3);m=noise(341,x*5,y*7);p=(i+1)/3
 edge=S((.94-r+.11*(n-.5))/.24);k=S((p+.20-r)/.22)
 crack=(np.exp(-(np.sin(th*10+r*9+n*5)/.063)**2)+.45*np.exp(-(np.sin(th*17-r*12+m*5)/.075)**2))*k
 # old carved bronze ring, darkened earth and brightened copper cracks on the rim
 ring=np.exp(-((r-(.36+.36*p))/.052)**2)*(.35+.65*np.sin(th*8.5+n*4)**2)
 grains=S((m-.52)*3);v=S(.4*r*0+crack*.82+ring*.51)
 rgb=np.stack([15+39*n+107*v+22*grains,10+23*n+67*v+15*grains,8+17*n+21*v+8*grains],-1)
 return rgba(rgb,edge*(.80+.17*n),x,y)
def bolt(i):
 # Fractal, irregular branching channel with a narrow molten core, not one clean zig-zag outline.
 w,h=146,290;scale=2;W,H=w*scale,h*scale;r=np.random.default_rng(1713+i)
 im=Image.new('RGBA',(W,H))
 def fractal(pts, levels=2, variance=12):
  cur=pts
  for level in range(levels):
   nxt=[cur[0]]
   for (x0,y0),(x1,y1) in zip(cur,cur[1:]):
    dx=x1-x0;dy=y1-y0;length=max(1,math.hypot(dx,dy));j=r.uniform(-1,1)*min(length*.42,variance)/(level+1)
    q=(max(8,min(W-8,(x0+x1)*.5-dy/length*j)),max(8,min(H-8,(y0+y1)*.5+dx/length*j)))
    nxt.extend([q,(x1,y1)])
   cur=nxt
  return cur
 ys=np.linspace(18,H-20,10);xs=[W*.5]
 for j in range(1,len(ys)-1):xs.append(W*.5+r.uniform(-.16,.16)*W+math.sin(j*1.4+i)*W*.08)
 xs.append(W*.5);coarse=[(float(x),float(y)) for x,y in zip(xs,ys)];pts=fractal(coarse,3,29)
 def branchline(points,width,cool=False):
  glow=Image.new('RGBA',(W,H));g=ImageDraw.Draw(glow)
  g.line(points,fill=(49,135,143,180) if cool else (135,69,11,203),width=max(2,int(width*7)),joint='curve')
  im.alpha_composite(glow.filter(ImageFilter.GaussianBlur(max(2,width*3))))
  g=ImageDraw.Draw(im)
  for j,(a,b) in enumerate(zip(points,points[1:])):
   q=j/max(1,len(points)-2);p=width*(.92+.20*math.sin(j*1.44+i))*(1-.36*q)
   g.line([a,b],fill=(45,116,131,185) if cool else (157,81,16,220),width=max(1,int(p*3.8)))
   g.line([a,b],fill=(77,177,185,215) if cool else (230,161,33,247),width=max(1,int(p*1.9)))
   g.line([a,b],fill=(114,215,190,230) if cool else (229,208,85,255),width=max(1,int(p*.8)))
 branchline(pts,5)
 # Secondary channels fork asymmetrically and taper toward the weak tips.
 for k,j in enumerate([1,2,3,4,5,6,7,8]):
  sign=-1 if ((j+i)%3) else 1;x,y=coarse[j]
  L=r.uniform(.15,.30)*W;dy=r.uniform(.08,.19)*H
  anchors=[(x,y),(x+sign*L*.42,y+dy*.31),(x+sign*L*.55+r.uniform(-12,12),y+dy*.59),(x+sign*L,y+dy)]
  anchors=[(float(np.clip(a,12,W-12)),float(np.clip(b,12,H-12))) for a,b in anchors]
  points=fractal(anchors,2,15);branchline(points,2.8,k in [2,6])
  if k%2==0:
   x0,y0=points[len(points)//3]
   sub=fractal([(x0,y0),(x0-sign*L*.17,y0+dy*.27),(x0+sign*L*.08,y0+dy*.62)],2,8)
   branchline(sub,1.4,k%4==0)
 d=ImageDraw.Draw(im)
 for j in range(25):
  q=int(r.integers(1,len(pts)-1));x,y=pts[q];x+=r.uniform(-18,18);y+=r.uniform(-14,14);z=r.uniform(1.4,3.7)
  d.ellipse((x-z,y-z,x+z,y+z),fill=(199,139+r.integers(5,46),40,195))
 return im.resize((w,h),Image.Resampling.LANCZOS)
def seal(i):
 w,h=220,110;x,y=coords(w,h);r=np.hypot(x,y);th=np.arctan2(y,x);p=i/3;n=noise(771,x*4,y*4)
 # Bronze relief with concentric carved rings, eight lotus petals and embossed rivets.
 ring=np.exp(-((r-.80)/.038)**2)+.77*np.exp(-((r-.65)/.028)**2)+.52*np.exp(-((r-.49)/.026)**2)
 petalEdge=np.exp(-((r-(.42+.125*np.cos(th*8+p*.24)))/.027)**2)*S((.64-r)/.16)
 petalFill=np.exp(-((r-.43)/.13)**2)*(.5+.5*np.cos(th*8+p*.24))**3
 signs=(.5+.5*np.cos(th*40))**7*np.exp(-((r-.72)/.036)**2)
 rivet=(.5+.5*np.cos(th*8))**22*np.exp(-((r-.75)/.025)**2)
 curl=np.exp(-((r-.59-.024*np.sin(th*16))/ .025)**2)*(.5+.5*np.sin(th*8))**2
 pr=S(.64*ring+.67*petalEdge+.40*petalFill+.57*signs+.92*rivet+.65*curl)
 relief=np.exp(-((r-.73)/.17)**2)*(.48+.52*n);ink=np.exp(-((r-.66)/.25)**2)*.26
 l=S(.47+.53*np.sin(th-p*.45+.65));glow=S(pr*(.66+.34*l))
 rgb=np.stack([34+78*relief+108*glow+28*ink,18+47*relief+86*glow+15*ink,7+22*relief+32*glow+8*ink],-1)
 return rgba(rgb,S(relief*.60+pr*.91+ink),x,y)
def embers(i):
 w=h=80;x,y=coords(w,h);n=noise(721+i,x*4,y*5);th=np.arctan2(y,x);r=np.hypot(x,y)
 edge=S((.65+.07*np.sin(th*(3+i%4)+i)+.05*np.sin(th*9)-r)/.12)
 shade=S(.50-.38*x-.25*y);gl=np.exp(-((x+.22)**2+(y+.18)**2)/.15)
 rgb=np.stack([45+114*shade+53*gl+13*n,25+73*shade+45*gl+9*n,9+25*shade+19*gl],-1)
 return rgba(rgb,edge*(.72+.28*shade),x,y)
def save(key,frames,cols,role,ms=90):
 w,h=frames[0].size;rows=math.ceil(len(frames)/cols);im=Image.new('RGBA',(w*cols,h*rows))
 for i,fr in enumerate(frames):
  ar=np.array(fr.convert('RGBA'));ar[[0,-1],:]=0;ar[:,[0,-1]]=0;ar[:,:,:3]=np.minimum(ar[:,:,:3],229);ar[:,:,2]=np.minimum(ar[:,:,2],190);ar[ar[:,:,3]==0]=0
  assert not ((ar[:,:,3]>=128)&(np.min(ar[:,:,:3],-1)>200)).any()
  im.paste(Image.fromarray(ar,'RGBA'),((i%cols)*w,(i//cols)*h))
 b=io.BytesIO();im.save(b,'WEBP',lossless=True,method=6);data=b.getvalue();sha=hashlib.sha256(data).hexdigest();name=f'{key}-{sha[:8]}.webp';(DIR/name).write_bytes(data)
 return dict(file=name,frames=len(frames),cols=cols,rows=rows,cellW=w,cellH=h,atlasWidth=w*cols,atlasHeight=h*rows,frameMs=ms,blend='source-over',pivot=w/2,foot=h/2,generator='scripts/hero/build-huong-hoa-loi-khien-v8.py (seed-painted original material)',role=role,sha256=sha,bytes=len(data))
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--preview',type=Path);a=ap.parse_args();p=DIR/'provenance.json';m=json.loads(p.read_text())
 specs={
 'vfx-bd-huong-vessel':([vessel(m['clips']['vfx-ultimate'])],1,'Lư hương đồng chính xác khung 0 owner, cắt sát alpha và nâng tương phản nhẹ; không thay clip gốc.'),
 'vfx-bd-huong-cloud':([cloud(i) for i in range(3)],3,'Khối khói hương nâu đồng cuộn tầng, vùng thẫm sâu và ánh hổ phách.'),
 'vfx-bd-huong-ground':([ground(i) for i in range(3)],3,'Đất cháy, vòng lễ đồng đục và vết nứt nóng sau lần sét thật.'),
 'vfx-bd-huong-bolt':([bolt(i) for i in range(4)],2,'Luồng sét vàng phân nhánh thật, dây nhỏ đồng xanh; đầu cắm đúng điểm va chạm.'),
 'vfx-bd-huong-seal':([seal(i) for i in range(4)],2,'Ấn đồng hoa sen đặt dưới khiên thực tế của đồng đội; không tạo thêm khiên.'),
 'vfx-bd-huong-ember':([embers(i) for i in range(6)],3,'Tàn hương/mảnh đồng nhỏ rơi sau đòn thật.')}
 for k,(frames,cols,role) in specs.items():
  old=m['clips'].get(k);m['clips'][k]=save(k,frames,cols,role)
  if old and old['file']!=m['clips'][k]['file']:(DIR/old['file']).unlink(missing_ok=True)
  if a.preview:
   a.preview.mkdir(parents=True,exist_ok=True);fr=frames[len(frames)//2];im=Image.new('RGB',fr.size,(21,19,17));im.paste(fr,(0,0),fr);im.save(a.preview/(k+'.jpg'),quality=94)
 m['source']['thunderV8']='Original offline bronze incense storm plus the exact source vessel frame zero with mild contrast; native source clip and existing live shield renderer remain untouched.'
 p.write_text(json.dumps(m,ensure_ascii=False,indent=2)+'\n');print('new decoded MiB',sum(c['atlasWidth']*c['atlasHeight']*4 for k,c in m['clips'].items() if k.startswith('vfx-bd-huong'))/2**20)
if __name__=='__main__':main()
