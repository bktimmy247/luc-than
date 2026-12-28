#!/usr/bin/env python3
"""Selective native raster pack from the owner-authorized Dang Lung visual study.
Source archive provides Blender builders + representative plates + full manifest.
Use complete generated study directory to reproduce. No external or game body art modified.
"""
from pathlib import Path
import argparse,json,hashlib,io
import numpy as np
from PIL import Image
ROOT=Path(__file__).resolve().parents[2];DST=ROOT/'assets/vfx/dang-lung-ngu-nu'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def cell(p,w,h,crop=None,warm=False):
 im=Image.open(p).convert('RGBA');im=im.crop(crop) if crop else im;im.thumbnail((w-14,h-14),Image.Resampling.LANCZOS);out=Image.new('RGBA',(w,h));out.alpha_composite(im,((w-im.width)//2,(h-im.height)//2));a=np.array(out);rgb=a[:,:,:3].astype(float)
 if warm:
  gold=np.clip((rgb[:,:,0]-rgb[:,:,2]-18)/68,0,1)*np.clip((rgb[:,:,1]-rgb[:,:,2]-7)/51,0,1);rgb=rgb*1.12+np.array([8,9,8])+gold[:,:,None]*np.array([17,9,1]);rgb=np.clip(rgb,0,244)
 m=rgb.min(2);mul=np.minimum(1,219/np.maximum(1,m));a[:,:,:3]=np.uint8(rgb*mul[:,:,None]);Y,X=np.mgrid[:h,:w];e=np.minimum(np.minimum(X,w-1-X),np.minimum(Y,h-1-Y));a[:,:,3]=np.uint8(a[:,:,3]*np.clip((e-2)/5,0,1));return Image.fromarray(a,'RGBA')
def pack(k,paths,w,h,cols,fm,role):
 rows=(len(paths)+cols-1)//cols;out=Image.new('RGBA',(w*cols,h*rows));crop=None;warm=k=='vfx-lantern-lantern'
 if warm:
  # Common art bounds retain every fins/tail/tassel pose; same page dimensions, much better texel use.
  b=[Image.open(p).convert('RGBA').getchannel('A').point(lambda n:255 if n>4 else 0).getbbox() for p in paths];W,H=Image.open(paths[0]).size;crop=(max(0,min(x[0] for x in b)-10),max(0,min(x[1] for x in b)-10),min(W,max(x[2] for x in b)+10),min(H,max(x[3] for x in b)+10))
 for i,p in enumerate(paths):
  im=cell(p,w,h,crop,warm);a=np.array(im);assert a[:3,:,3].max()==0 and a[-3:,:,3].max()==0 and a[:,:3,3].max()==0 and a[:,-3:,3].max()==0;assert a[:,:,3].max()>30;assert not np.any((a[:,:,3]>32)&(a[:,:,:3].min(2)>220));out.alpha_composite(im,((i%cols)*w,(i//cols)*h))
 b=io.BytesIO();out.save(b,'WEBP',lossless=True,method=4);raw=b.getvalue();hsh=hashlib.sha256(raw).hexdigest();name=f'{k}-{hsh[:8]}.webp';(DST/name).write_bytes(raw)
 print(k,out.size,len(raw),round(out.width*out.height*4/2**20,2),flush=True)
 return {'file':name,'frames':len(paths),'cols':cols,'rows':rows,'cellW':w,'cellH':h,'atlasWidth':out.width,'atlasHeight':out.height,'frameMs':fm,'blend':'source-over','pivot':w/2,'foot':h/2,'role':role,'sha256':hsh,'bytes':len(raw),'generator':'scripts/hero/paint-dang-lung-lantern-rain.py; owner study generated source','sourceStudyArchive':'dang-lung-vfx-study-source.zip (owner Library)','sourceStudyCells':[{'file':p.name,'sha256':sha(p)} for p in paths]}
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--study-dir',type=Path,required=True);d=ap.parse_args().study_dir
 seq=lambda name,idx:[d/f'{name}-{i:02d}.png' for i in idx]
 cfg=[('lantern',seq('lantern',range(0,16,2)),224,182,4,62,'original physical 3D paper goldfish lantern, bamboo ribs + silk/tassel poses'),('far',seq('water-far',[0,2,4,6,8,9]),256,196,3,85,'six far-side volumetric water crown poses'),('near',seq('water-near',[0,2,4,6,8,9]),256,196,3,85,'six matching near-side crown poses, below actor face'),('pool',seq('wet-pool',[0,4,8]),192,192,3,120,'native wet floor local reflection caustic'),('ring',seq('water-ring',[0,4,8]),160,160,3,120,'water ripple thin, porous non-geometric material'),('reflection',seq('lantern-reflect',[0,4,8]),160,160,3,120,'lantern reflection on ground during descent'),('vapor',seq('water-vapor',[0,2]),152,152,2,120,'volumetric water haze, feathered'),('bits',seq('droplet',[0,2,4])+seq('paper-fragment',[0,2,4]),64,64,3,75,'water droplets and torn gold paper, contact residue'),('halo',[d/'lantern-halo.png'],128,128,1,120,'soft amber lantern glow without white flash')]
 clips={}
 for key,paths,w,h,cols,fm,role in cfg:clips['vfx-lantern-'+key]=pack('vfx-lantern-'+key,paths,w,h,cols,fm,role)
 meta=json.loads((DST/'provenance.json').read_text());old=meta['clips'];
 for k in list(old):
  if k.startswith('vfx-lantern-'):
   o=old.pop(k)
   if o['file']!=clips[k]['file']:(DST/o['file']).unlink(missing_ok=True)
 old.update(clips);(DST/'provenance.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2)+'\n')
 body=json.loads((ROOT/'assets/characters/dang-lung-ngu-nu/runtime-meta.json').read_text())['clips']['ultimate'];base=sum(p['atlasWidth']*p['atlasHeight']*4 for p in body['pages']);allv=sum(v['atlasWidth']*v['atlasHeight']*4 for k,v in old.items() if k!='vfx-atk-scene');print(f'total conservative cast {(base+allv)/2**20:.3f} MiB');assert base+allv<=28*2**20
if __name__=='__main__':main()
