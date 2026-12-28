#!/usr/bin/env python3
"""Selective native atlases from the owner authorized Mộng Diệp study.
Original moonlit ink painting, folded fan, paired refractive bubble planes, silk, leaves.
Use original generated study directory; manifest identifies the exact selected plates.
"""
from pathlib import Path
import argparse,json,hashlib,io
import numpy as np
from PIL import Image
ROOT=Path(__file__).resolve().parents[2];DST=ROOT/'assets/vfx/mong-diep-lang'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def cell(p,w,h):
 im=Image.open(p).convert('RGBA');im.thumbnail((w-12,h-12),Image.Resampling.LANCZOS);out=Image.new('RGBA',(w,h));out.alpha_composite(im,((w-im.width)//2,(h-im.height)//2));a=np.array(out);rgb=a[:,:,:3].astype(float);m=rgb.min(2);mul=np.minimum(1,219/np.maximum(1,m));a[:,:,:3]=np.uint8(rgb*mul[:,:,None]);Y,X=np.mgrid[:h,:w];e=np.minimum(np.minimum(X,w-1-X),np.minimum(Y,h-1-Y));a[:,:,3]=np.uint8(a[:,:,3]*np.clip((e-2)/5,0,1));return Image.fromarray(a,'RGBA')
def pack(k,paths,w,h,cols,fm,role,foot=None):
 rows=(len(paths)+cols-1)//cols;out=Image.new('RGBA',(w*cols,h*rows));
 for i,p in enumerate(paths):
  im=cell(p,w,h);a=np.array(im);assert a[:3,:,3].max()==0 and a[-3:,:,3].max()==0 and a[:,:3,3].max()==0 and a[:,-3:,3].max()==0;assert a[:,:,3].max()>20;assert not np.any((a[:,:,3]>32)&(a[:,:,:3].min(2)>220));out.alpha_composite(im,((i%cols)*w,(i//cols)*h))
 b=io.BytesIO();out.save(b,'WEBP',lossless=True,method=4);raw=b.getvalue();hsh=hashlib.sha256(raw).hexdigest();name=f'{k}-{hsh[:8]}.webp';(DST/name).write_bytes(raw)
 print(k,out.size,len(raw),round(out.width*out.height*4/2**20,2),flush=True)
 return {'file':name,'frames':len(paths),'cols':cols,'rows':rows,'cellW':w,'cellH':h,'atlasWidth':out.width,'atlasHeight':out.height,'frameMs':fm,'blend':'source-over','pivot':w/2,'foot':h/2 if foot is None else foot,'role':role,'sha256':hsh,'bytes':len(raw),'generator':'scripts/hero/paint-mong-diep-dream-bubbles.py; owner study generated source','sourceStudyArchive':'mong-diep-vfx-study-source.zip (owner Library)','sourceStudyCells':[{'file':p.name,'sha256':sha(p)} for p in paths]}
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--study-dir',type=Path,required=True);d=ap.parse_args().study_dir
 seq=lambda name,idx:[d/f'{name}-{i:02d}.png' for i in idx]
 # Genuine articulated fan opening, compact 12 of 21. Runtime closes by reversing these actual poses.
 frames=[0,2,4,6,8,10,12,14,16,17,19,20]
 B=[0,1,3,4,5,6,8,9]
 cfg=[('fan',seq('fan',frames),320,212,6,65,'original hinged fan with moonlit sơn thủy, gold ribs and folding poses',192),('rear',seq('bubble-rear',B),256,256,4,80,'rear spherical optical painting plate, actors in front',None),('front',seq('bubble-front',B),256,256,4,80,'matching thin translucent curved film in front of actors',None),('silk',seq('silk',[0,2,4,6,8,9]),320,112,3,80,'six material silk dream-current poses',None),('caustic',seq('caustic',[0,3,6,9]),224,224,4,85,'soft moonlit caustics under feet',None),('rupture',seq('rupture',[0,2,4,6,8,9]),256,256,3,75,'six contracting and bursting refractive shell poses',None),('mist',seq('mist',[0,1,2]),192,192,3,110,'three feathered dream haze textures',None),('bits',[d/'gold-dream-leaf.png']+seq('glass-shard',[0,1,2,3,4]),72,72,3,75,'gold dream leaf + refractive shards',None)]
 clips={}
 for key,paths,w,h,cols,fm,role,foot in cfg:clips['vfx-dream-'+key]=pack('vfx-dream-'+key,paths,w,h,cols,fm,role,foot)
 meta=json.loads((DST/'provenance.json').read_text());old=meta['clips'];
 for k in list(old):
  if k.startswith('vfx-dream-'):
   o=old.pop(k)
   if o['file']!=clips[k]['file']:(DST/o['file']).unlink(missing_ok=True)
 old.update(clips);(DST/'provenance.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2)+'\n')
 body=json.loads((ROOT/'assets/characters/mong-diep-lang/runtime-meta.json').read_text())['clips']['ultimate'];base=sum(p['atlasWidth']*p['atlasHeight']*4 for p in body['pages']);av=sum(v['atlasWidth']*v['atlasHeight']*4 for k,v in old.items() if k!='vfx-atk-scene');print(f'conservative complete cast {(base+av)/2**20:.3f}MiB');assert base+av<=28*2**20
if __name__=='__main__':main()
