"""Hải Nhãn Đồng Tử – Hải Nhãn Tam Triều.
Repack only the owner's existing aquatic eye frames. Generate original rear/front
water volumes, foamy whirlpool beds, pressure surges and gold Nộ droplets.
All pictures are visual-only; the native pull/orbit stage scheduler remains unchanged.
Pillow/numpy deterministic, no external assets or downloads.
"""
from pathlib import Path
from PIL import Image
import numpy as np,math,json,hashlib
from functools import lru_cache
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'assets/vfx/hai-nhan-dong-tu';TAU=2*np.pi;S=lambda x:np.clip(x,0,1)
def grid(w,h): y,x=np.mgrid[:h,:w].astype('float32');return x,y
def mix(a,b,p):return np.array(a)[None,None,:]+(np.array(b)-np.array(a))[None,None,:]*p[...,None]
def gauss(q,c,s):return np.exp(-((q-c)/s)**2)
@lru_cache(None)
def noise(seed):
 r=np.random.default_rng(seed);z=np.zeros((512,512),np.float32)
 for n,a in [(8,.30),(17,.23),(33,.19),(63,.13),(127,.10),(251,.05)]:
  b=np.uint8(r.random((n+1,n+1))*255);b[-1]=b[0];b[:,-1]=b[:,0];z+=np.asarray(Image.fromarray(b).resize((512,512),Image.Resampling.BICUBIC),dtype=np.float32)*(a/255)
 return z
def at(u,v,s):
 a=noise(s);x=np.minimum(np.mod(u*511,511),510.99);y=np.minimum(np.mod(v*511,511),510.99);i=x.astype(int);j=y.astype(int);dx=x-i;dy=y-j
 return a[j,i]*(1-dx)*(1-dy)+a[j,i+1]*dx*(1-dy)+a[j+1,i]*(1-dx)*dy+a[j+1,i+1]*dx*dy
def rgba(rgb,alpha,fade=7):
 h,w=alpha.shape;x,y=grid(w,h)
 assert np.isfinite(alpha).all() and np.isfinite(rgb).all()
 aa=np.uint8(S(alpha*S(np.minimum.reduce([x,y,w-1-x,h-1-y])/max(1,fade))) *255+.5);aa[[0,-1],:]=0;aa[:,[0,-1]]=0
 v=np.float32(rgb);v-=np.maximum(v.min(-1)-188,0)[...,None];v=np.uint8(np.clip(v,0,250));v[aa==0]=0
 return Image.fromarray(np.concatenate([v,aa[...,None]],-1))
def polar(w,h,rx=.91,ry=.84):
 x,y=grid(w,h);x=(x-(w-1)/2)/(w/2*rx);y=(y-(h-1)/2)/(h/2*ry);return x,y,np.sqrt(x*x+y*y),np.arctan2(y,x)

def vortex(f,front):
 # Project a twisted, tapered wall of moving liquid. Opposite cylinder halves have different surface depth,
 # making a genuinely dark water core and lit outer lips instead of a flat blue tornado ribbon.
 w,h=204,236;X,Y=grid(w,h);z=Y/(h-1);x=(X-(w-1)/2)/(w/2);p=f/8
 flare=.15+.70*(1-z)**.74;curve=.10*np.sin(6*z+TAU*p)*S(np.sin(np.pi*z))**.7
 n0=at(x*.65+z*.36,z*.66-p,824);rad=flare*(.83+.17*n0+.06*np.sin(TAU*p+z*16))
 q=(x-curve)/(rad+.01);inside=S((1.01-np.abs(q))/.11);th=np.arcsin(np.clip(q,-1,1));th=th if front else np.pi-th
 n=at(th/TAU+p*.29,z*1.7-p,123);m=at(th/TAU+p,z*2.2+z*.6,891)
 # Several helices of transparent, thick water. Sharp light along foam crests, muted wet faces and back navy.
 roll=th*1.9+z*TAU*3.05+TAU*p+2.6*n
 wave=(.5+.5*np.cos(roll));crest=wave**9;belly=wave**2
 foam=crest*S((m-.16)*2.2);stri=(.5+.5*np.cos(roll*2.5+5*m))**8*.56
 edge=gauss(np.abs(q),.91,.12)*(.38+.62*belly)
 shade=S(.11+.40*n+.19*belly+.25*np.sqrt(S(1-q*q)))
 color=mix([1,10,28],[19,102,152],shade)
 light=mix([28,105,171],[126,233,250],S(.40+foam*.59+edge*.35))
 a=inside*S(.51+belly*.39+foam*.55+stri*.38)*S(z/.07)*S((1-z)/.055)
 color=color*(1-S(foam*.82+edge*.81+stri*.64)[...,None])+light*S(foam*.82+edge*.81+stri*.64)[...,None]
 # A darker pressure core with dense blue water mass, sharply delineated revolving lip, and near-black cavity.
 # Preserve the bright owner-painted crest separately so the eye reads through three distinct volumes.
 core=gauss(q,0,.60)*inside*(1-S(foam*.90+edge*.35))*.75
 color=color*(1-core[...,None])+mix([1,9,28],[9,45,80],S(n*.73+belly*.22))*core[...,None]
 a=S(a+core*.40)*S(z/.055)*S((1-z)/.055)
 # broken spray filaments outside the central surface; wet rim of the funnel.
 spray=gauss(np.abs(q),1.06,.11)*S((n-.39)*2.5)*(.4+.60*belly)*S(z/.08)*S((1-z)/.09)
 color=(color*a[...,None]+np.array([72,184,230])*spray[...,None]*.55)/(a[...,None]+spray[...,None]*.55+1e-5)
 a=S(a+spray*.80)*(1 if front else .82)
 if not front:color*=np.array([.68,.78,.92])
 return rgba(color,a,9)
def basin(f):
 # Deep maelstrom floor, concentric torn foam and physically inward winding ridges around a dark tidal hole.
 w,h=300,132;x,y,r,th=polar(w,h,.91,.80);p=f/8
 n=at(th/TAU+p,r*1.22,410);m=at(x*.7,y*.72+p*.33,944)
 spiral=.5+.5*np.cos(th*4+r*24+TAU*p+4*n)
 swirl=spiral**5*S((.88-r)/.12)*S((r-.12)/.2)
 rings=gauss(r,.84+.022*np.sin(th*8+TAU*p),.047)*(.57+.43*m)+gauss(r,.57,.055)*spiral*.68
 hole=S((.65-r)/.13)*(.62+.38*n)
 foam=S(swirl*.95+rings*.80);rgb=mix([1,18,38],[28,130,177],S(.29+.34*n+.25*spiral))
 rgb=rgb*(1-foam[...,None])+mix([34,125,177],[109,231,245],S(.26+.74*m))*foam[...,None]
 a=S(hole*.83+swirl*.95+rings*.96+gauss(r,.73,.23)*.27)
 return rgba(rgb,a,9)
def source_water(c,f,kind):
 # Preserve additional owner-painted wave crests and post-eye breaking water. Whole splash remains intact.
 old=Image.open(OUT/c['file']).convert('RGBA');x=f%c['cols']*c['cellW'];y=f//c['cols']*c['cellH'];cell=old.crop((x,y,x+c['cellW'],y+c['cellH']))
 if kind=='crest':q=cell.crop((125,12,325,230)).resize((188,205),Image.Resampling.LANCZOS);w,h=204,221
 else:q=cell.resize((284,164),Image.Resampling.LANCZOS);w,h=300,180
 z=Image.new('RGBA',(w,h));z.alpha_composite(q,(8,8));a=np.array(z)
 # A few pixels of authentic reflected edge continuation only on original source's thin touching spray,
 # never clone the asymmetric eye or water funnel. Padding and zero-alpha outer border stay intact.
 if kind=='surge':
  q0=np.asarray(q)
  for i in range(6):
   px=q0[i].copy();px[:,3]=np.uint8(px[:,3]*(1-(i+1)/7));a[7-i,8:292]=px
 rgb=np.float32(a[:,:,:3]);m=rgb.mean(-1)[...,None];rgb=(m+(rgb-m)*1.13)*1.07
 return rgba(rgb,a[:,:,3]/255.,4)
def droplet(f):
 w,h=52,52;X,Y=grid(w,h);x=(X-(w-1)/2)/(w*.42);y=(Y-(h-1)/2)/(h*.42);n=at(x*.8+.4,y*.77,710+f)
 # Both water droplets and gold Nộ pearls: round with shaded centers and a sharp crescent glint.
 r=np.sqrt((x*.90)**2+(y*1.09)**2);a=S((.89-r)/.10);shine=gauss(x,-.26,.23)*gauss(y,-.35,.20);rim=gauss(r,.78,.10)
 if f<4:rgb=mix([4,52,104],[73,211,241],S(.30+.44*n+.26*(1-r)))+np.dstack([60*shine,24*shine,12*shine])
 else:rgb=mix([101,62,16],[243,208,66],S(.20+.47*n+.33*(1-r)))+np.dstack([8*shine,12*shine,46*shine])
 rgb=rgb*(1-rim[...,None]*.34)+np.array([135,215,234] if f<4 else [244,215,83])*rim[...,None]*.34
 return rgba(rgb,a,5)
def flow(f):
 # Narrow tapered gold Nộ ribbon; travels only with the once-per-cast actual energy event.
 w,h=288,76;X,Y=grid(w,h);x=X/(w-1);y=(Y-(h-1)/2)/(h/2);p=f/6
 n=at(x*1.8-p,y*.61,432);c=.15*np.sin(x*TAU*1.3+TAU*p)*np.sin(np.pi*x)
 rad=.045+.34*np.sin(np.pi*x)**2;q=(y-c)/(rad+.015)
 body=gauss(q,0,.74)*S(x/.10)*S((1-x)/.04)*(.45+.55*n)
 ridge=gauss(q,-.2,.17)*(.4+.6*n)*S(x/.08)*S((1-x)/.03)
 rgb=mix([102,66,19],[233,190,74],S(body*.77+ridge*.70))
 return rgba(rgb,S(body*.92+ridge*.76),7)
def eye(c,f):
 old=Image.open(OUT/c['file']).convert('RGBA');x=f%c['cols']*c['cellW'];y=f//c['cols']*c['cellH'];cell=old.crop((x,y,x+c['cellW'],y+c['cellH']))
 # Core eye and its falling water and authored floor ring: original source frames 6..15, no fabricated eye.
 q=cell.crop((100,14,342,236)).resize((236,216),Image.Resampling.LANCZOS)
 z=Image.new('RGBA',(252,232));z.alpha_composite(q,(8,8));a=np.asarray(z);rgb=np.float32(a[:,:,:3]);m=rgb.mean(-1)[...,None];rgb=(m+(rgb-m)*1.13)*1.04
 return rgba(rgb,a[:,:,3]/255.,5)
def pack(k,frames,pivot,role,cols):
 w,h=frames[0].size;n=len(frames);cols=min(cols,n);rows=math.ceil(n/cols);a=Image.new('RGBA',(w*cols,h*rows))
 for i,im in enumerate(frames):
  a.alpha_composite(im,(i%cols*w,i//cols*h));q=np.asarray(im);assert q[[0,-1],:,3].max()==q[:,[0,-1],3].max()==0 and not np.any((q[:,:,3]>=128)&(q[:,:,:3].min(-1)>200)),k
 tmp=OUT/f'.{k}.webp';a.save(tmp,lossless=True,method=5);sha=hashlib.sha256(tmp.read_bytes()).hexdigest();p=OUT/f'{k}-{sha[:8]}.webp';tmp.replace(p)
 return {'file':p.name,'frames':n,'cols':cols,'rows':rows,'cellW':w,'cellH':h,'atlasWidth':w*cols,'atlasHeight':h*rows,'frameMs':65,'blend':'source-over','pivot':pivot[0],'foot':pivot[1],'role':role,'generator':'scripts/hero/build-hai-nhan-hai-mat.py','sha256':sha,'bytes':p.stat().st_size}
def main():
 p=OUT/'provenance.json';P=json.loads(p.read_text());C=P['clips']
 for k in list(C):
  if k.startswith('vfx-ult-hn-'):(OUT/C.pop(k)['file']).unlink(missing_ok=True)
 blocks=[('vfx-ult-hn-eye',[eye(C['vfx-ultimate'],f) for f in range(6,16)],(126,215),'exact owner eye/waterfall frames 6 through 15',5),
 ('vfx-ult-hn-vortex-rear',[vortex(i,False) for i in range(8)],(102,223),'rear half of rotating volume of seawater',4),
 ('vfx-ult-hn-vortex-front',[vortex(i,True) for i in range(8)],(102,223),'front liquid surface and sharp foam lips',4),
 ('vfx-ult-hn-basin',[basin(i) for i in range(8)],(150,66),'inward winding sea floor maelstrom',4),
 ('vfx-ult-hn-crest',[source_water(C['vfx-ultimate'],f,'crest') for f in range(1,6)],(102,208),'owner-painted wave crests frames 1..5',5),
 ('vfx-ult-hn-shock',[source_water(C['vfx-ultimate'],f,'surge') for f in range(16,24)],(150,169),'owner-painted localized water surge frames16..23, no extra damage',4),
 ('vfx-ult-hn-drop',[droplet(i) for i in range(8)],(26,26),'blue water drops and gold Nộ pearls',4),
 ('vfx-ult-hn-flow',[flow(i) for i in range(6)],(276,38),'tapered gold Nộ energy ribbon after actual first stage event',3)]
 for k,fs,o,r,c in blocks:C[k]=pack(k,fs,o,r,c)
 p.write_text(json.dumps(P,ensure_ascii=False,indent=2)+'\n')
 mb=sum(x['atlasWidth']*x['atlasHeight']*4/2**20 for k,x in C.items() if k.startswith('vfx-ult-hn-'))
 for k,x in C.items():
  if k.startswith('vfx-ult-hn-'):print(k,x['file'],x['bytes'],round(x['atlasWidth']*x['atlasHeight']*4/2**20,3))
 print('new decoded MiB:',round(mb,3));assert mb<=9.5
if __name__=='__main__':main()
