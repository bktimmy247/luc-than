#!/usr/bin/env python3
"""Repack the authorized Mộng Hoa study, retaining original Khô Lâu pillow/flower art.
No body edit: separate lilac dream echo from exact owner idle cell 0.
Source ZIP has generator and atlas provenance; validate every input hash.
"""
from pathlib import Path
import argparse,json,hashlib,io
import numpy as np
from PIL import Image
ROOT=Path(__file__).resolve().parents[2];DST=ROOT/'assets/vfx/kho-lau-cham-nu'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def cell(im,w,h,fill=False):
 im=im.convert('RGBA')
 if fill:
  sc=min((w-14)/im.width,(h-14)/im.height);im=im.resize((round(im.width*sc),round(im.height*sc)),Image.Resampling.LANCZOS)
 else:im.thumbnail((w-12,h-12),Image.Resampling.LANCZOS)
 out=Image.new('RGBA',(w,h));out.alpha_composite(im,((w-im.width)//2,(h-im.height)//2));a=np.array(out);rgb=a[:,:,:3].astype(float);m=rgb.min(2);mul=np.minimum(1,199/np.maximum(1,m));a[:,:,:3]=np.uint8(rgb*mul[:,:,None]);Y,X=np.mgrid[:h,:w];e=np.minimum(np.minimum(X,w-1-X),np.minimum(Y,h-1-Y));a[:,:,3]=np.uint8(a[:,:,3]*np.clip((e-2)/5,0,1));return Image.fromarray(a,'RGBA')
def pack(k,images,w,h,cols,fm,role,source):
 rows=(len(images)+cols-1)//cols;out=Image.new('RGBA',(w*cols,h*rows));
 for i,im in enumerate(images):
  im=cell(im,w,h,k=='vfx-kl-dreamwoman');a=np.array(im);assert a[:3,:,3].max()==0 and a[-3:,:,3].max()==0 and a[:,:3,3].max()==0 and a[:,-3:,3].max()==0;assert a[:,:,3].max()>20;assert not np.any((a[:,:,3]>32)&(a[:,:,:3].min(2)>200));out.alpha_composite(im,((i%cols)*w,(i//cols)*h))
 b=io.BytesIO();out.save(b,'WEBP',lossless=True,method=4);raw=b.getvalue();hsh=hashlib.sha256(raw).hexdigest();name=f'{k}-{hsh[:8]}.webp';(DST/name).write_bytes(raw);print(k,out.size,len(raw),round(out.width*out.height*4/2**20,2),flush=True)
 return {'file':name,'frames':len(images),'cols':cols,'rows':rows,'cellW':w,'cellH':h,'atlasWidth':out.width,'atlasHeight':out.height,'frameMs':fm,'blend':'source-over','pivot':w/2,'foot':h/2,'role':role,'sha256':hsh,'bytes':len(raw),'generator':'scripts/hero/paint-kho-lau-dream-native.py; owner study generated source','sourceStudyArchive':'Kho-Lau-concept-source.zip (owner Library)',**source}
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--study-dir',type=Path,required=True);d=ap.parse_args().study_dir/'render/assets';src=json.loads((d/'provenance-concept.json').read_text());cfg=[('vfx-kl-cloud',[0,1,3,5],300,212,2),('vfx-kl-veil',[0,1,3],220,360,3),('vfx-kl-pillow',[0,1],224,126,2),('vfx-kl-petal',list(range(8)),72,72,4),('vfx-kl-pulse',list(range(6)),360,170,3),('vfx-kl-owner-orb',[0,1,3,5,7,9,10,11],216,180,4),('vfx-kl-owner-sweep',[0,1,3,5,7,9,10,11],300,170,4),('vfx-kl-owner-lane',list(range(5)),320,136,3)]
 clips={}
 for k,fr,w,h,cols in cfg:
  m=src[k];p=d/m['file'];assert sha(p)==m['sha256'];sheet=Image.open(p).convert('RGBA');cw,ch=m['cellW'],m['cellH'];cells=[sheet.crop((i%m['cols']*cw,i//m['cols']*ch,(i%m['cols']+1)*cw,(i//m['cols']+1)*ch)) for i in fr];origin={q:m[q] for q in ['sourceClip','sourceSha256','sourceFrames'] if q in m}
  if origin and len(origin.get('sourceFrames',[]))==m['frames']:origin['sourceFrames']=[origin['sourceFrames'][i] for i in fr]
  if origin:
   owner=(ROOT/'assets/characters/kho-lau-cham-nu'/origin['sourceClip']) if k=='vfx-kl-pillow' else DST/origin['sourceClip'];assert sha(owner)==origin['sourceSha256']
  clips[k]=pack(k,cells,w,h,cols,m['frameMs'],m['role'],{'sourceStudyFile':p.name,'sourceStudySha256':m['sha256'],'sourceStudyFrames':fr,**origin})
 # Exact original idle cell as a purple-gold dream echo; no additional hero or live animation.
 p=ROOT/'assets/characters/kho-lau-cham-nu/idle-0-903b5688.webp';assert sha(p)=='903b5688c02441a3ccfc4270ef62eb0556dcb34aabb01dd8720d4d8bf50209db';im=Image.open(p).convert('RGBA').crop((0,0,240,220));im=im.crop(im.getbbox());z=np.asarray(im).astype(np.float32);lum=(z[:,:,0]*.25+z[:,:,1]*.5+z[:,:,2]*.25)/255;z[:,:,:3]=np.clip(.72*np.stack((96+125*lum,71+110*lum,118+100*lum),-1)+.28*z[:,:,:3],0,244);z[z[:,:,3]==0,:3]=0;im=Image.fromarray(np.uint8(z),'RGBA')
 clips['vfx-kl-dreamwoman']=pack('vfx-kl-dreamwoman',[im],320,280,1,1000,'original sleeping heroine on real brocade cushion, separate translucent dream echo',{'sourceClip':p.name,'sourceSha256':sha(p),'sourceFrames':[0]})
 meta=json.loads((DST/'provenance.json').read_text());old=meta['clips'];
 for k in list(old):
  if k.startswith('vfx-kl-'):
   o=old.pop(k)
   if o['file']!=clips[k]['file']:(DST/o['file']).unlink(missing_ok=True)
 old.update(clips);(DST/'provenance.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2)+'\n')
 body=json.loads((ROOT/'assets/characters/kho-lau-cham-nu/runtime-meta.json').read_text())['clips']['ultimate'];base=sum(p['atlasWidth']*p['atlasHeight']*4 for p in body['pages']);av=sum(v['atlasWidth']*v['atlasHeight']*4 for k,v in old.items() if k!='vfx-atk-scene');print(f'conservative complete cast {(base+av)/2**20:.3f}MiB');assert base+av<=28*2**20
if __name__=='__main__':main()
