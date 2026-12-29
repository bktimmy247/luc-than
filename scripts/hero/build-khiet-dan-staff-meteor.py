"""Recolour the rejected-white #761 meteor head/trail to Khiết Đan's actual staff crystal.
The only new visible pixels are RGB replacements; all alpha, geometry and other pages stay exact.
"""
import argparse, hashlib, json
from pathlib import Path
import numpy as np
from PIL import Image
ROOT=Path(__file__).resolve().parents[2]
PACK=ROOT/'assets/vfx/khiet-dan'
KEY='vfx-bd-night-meteor'
SRC='vfx-bd-night-meteor-11d1fc31.webp'
SHA='11d1fc31e25cb7c3fc6f82d6739aa3513f4937c316839dd5a65133df2053e02b'
STAFF='assets/characters/khiet-dan/idle-0-abd64cc3.webp'
STAFF_SHA='abd64cc3867377cc0feb60203a5362ca8e044a503f7576023bb7835345363bb9'
ROI=[169,60,194,80]
def digest(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def main():
 p=argparse.ArgumentParser();p.add_argument('--staff',type=Path,default=ROOT/STAFF);p.add_argument('--preview',type=Path);a=p.parse_args()
 assert digest(a.staff)==STAFF_SHA
 actual=np.array(Image.open(a.staff).convert('RGBA'))
 x0,y0,x1,y1=ROI;r=actual[y0:y1,x0:x1]
 rgb=r[:,:,:3].astype(int)
 c=rgb[(r[:,:,3]>240)&(rgb[:,:,2]>rgb[:,:,0]+25)&(rgb[:,:,1]>rgb[:,:,0]+10)]
 assert len(c)==247
 v=c.max(1);palette=[]
 for lo,hi in [(0,20),(20,45),(45,70),(70,90),(90,100)]:
  low,high=np.percentile(v,[lo,hi]);q=c[(v>=low)&(v<=high)]
  palette.append(np.median(q,axis=0).astype(int).tolist())
 assert palette==[[28,73,146],[54,110,180],[86,145,205],[140,184,233],[175,214,254]]
 src=PACK/SRC;assert digest(src)==SHA
 raw=np.array(Image.open(src).convert('RGBA'));assert raw.shape==(864,432,4)
 # Original white intensity determines crystal shade and trail brightness;
 # chromatic ramp taken directly from the sampled dark/medium/bright staff gemstone.
 t=raw[:,:,:3].astype(float).max(2)/250
 stops=[0,.22,.42,.63,.81,1]
 ramps=np.array([[0,9,28],*palette])
 rgba=raw.copy()
 for i in range(3):rgba[:,:,i]=np.rint(np.interp(t,stops,ramps[:,i])).astype(np.uint8)
 rgba[rgba[:,:,3]==0,:3]=0
 assert np.array_equal(raw[:,:,3],rgba[:,:,3])
 visible=rgba[:,:,3]>=128
 assert np.all(rgba[visible,2]>rgba[visible,1])
 assert np.all(rgba[visible,1]>rgba[visible,0])
 assert not np.any(visible&(rgba[:,:,:3].min(2)>200))
 out=Image.fromarray(rgba,'RGBA')
 if a.preview:
  sheet=Image.new('RGBA',(1104,864),(19,28,45,255))
  staff=Image.fromarray(actual[:220,:240],'RGBA').resize((240,220))
  sheet.alpha_composite(staff,(0,0));sheet.alpha_composite(Image.fromarray(raw,'RGBA'),(240,0));sheet.alpha_composite(out,(672,0))
  sheet.convert('RGB').save(a.preview,quality=95)
 tmp=PACK/(KEY+'-staff-stage.webp');out.save(tmp,'WEBP',lossless=True,method=4)
 sha=digest(tmp);dest=PACK/(KEY+'-'+sha[:8]+'.webp');tmp.replace(dest)
 decoded=np.array(Image.open(dest).convert('RGBA'));assert np.array_equal(decoded[:,:,3],raw[:,:,3])
 meta=PACK/'provenance.json';pack=json.loads(meta.read_text());s=pack['clips'][KEY]
 assert s['file']==SRC or s.get('staffSource',{}).get('file')==SRC
 s.update(file=dest.name,sha256=sha,bytes=dest.stat().st_size,
 role='approved #758 comet/hybrid ice-rock head and tail, snow variant recoloured to exact Khiết Đan idle staff crystal sapphire; same 4 variants, six native beats',
 generator='scripts/hero/build-khiet-dan-staff-meteor.py (RGB only, exact original alpha)',
 keying='existing meteor silhouette; sapphire crystal palette sampled from native staff; no near-white visible pixels, other five pages unchanged',
 staffSource={'file':SRC,'sha256':SHA,'paletteSource':STAFF,'paletteSha256':STAFF_SHA,'roi':ROI,'pixels':len(c),'rgb':palette})
 meta.write_text(json.dumps(pack,ensure_ascii=False,indent=2)+'\n')
 print(dest.name,sha,dest.stat().st_size,'sample',palette)
if __name__=='__main__':main()
