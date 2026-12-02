"""Diagnostic alpha-size contact boards at desktop/mobile battle scales.
Requires the measurement reports and a built dist. First frame only; these are
not browser/gameplay screenshots. Each tile uses one shared display scale.
"""
import json,re,math
from pathlib import Path
from PIL import Image,ImageDraw
R=Path(__file__).resolve().parent.parent
J=lambda p:json.loads((R/p).read_text(encoding='utf8'))
auth=J('src/runtime/authored-alpha-scale.json');src=J('src/runtime/source-body-alpha-scale.json');be=J('src/runtime/be-an-alpha-scale.json');co=J('src/runtime/co-nuong-alpha-scale.json');bach=J('src/runtime/bach-dien-alpha-scale.json');custom=J('src/runtime/custom-alpha-scale.json');spec=J('scripts/custom-alpha-specs.json')
tiles=[]
def add(slug,key,path,w,h,x,y,pivot,foot,world):tiles.append((slug,key,R/path,w,h,x,y,pivot,foot,world))
def profile(slug):return J(f'assets/characters/{slug}/presentation.json')
def vscale(p):return 310/p['referenceBodyHeight']*p.get('battleScale',1)
for slug,table in auth.items():
 m=J(f'assets/characters/{slug}/runtime-meta.json');p=profile(slug)
 for key,f in table.items():
  c=m['clips'][key];page=c['pages'][0]
  add(slug,key,f'assets/characters/{slug}/{page["file"]}',c['cellW'],c['cellH'],0,0,c['pivot'],c['foot'],vscale(p)*f)
for slug,table in src.items():
 m=J(f'assets/characters/{slug}/runtime-meta.json');p=profile(slug);idle=m['idleVisual'];clips=dict(m['clips'])
 for i in range(idle['pages']):
  k=f'idle-authored-{i}'
  if k not in clips:clips[k]=dict(file=k+'.webp',cols=idle['cols'],cellW=idle['cellW'],cellH=idle['cellH'],frames=min(idle['pageFrames'],idle['frames']-i*idle['pageFrames']))
 for key,f in table.items():
  c=clips[key];page=(c.get('pages') or [dict(file=c['file'])])[0];body=p['clips'][key]
  add(slug,key,f'assets/characters/{slug}/{page["file"]}',c['cellW'],c['cellH'],0,0,body['footX'],body['footY'],vscale(p)*p['referenceBodyHeight']/body['bodyHeight']*f)
p=profile('be-an');m=J('assets/characters/be-an/runtime-meta.json')
for key,f in be.items():
 c=m['clips'][key];add('be-an',key,'assets/characters/be-an/'+c['pages'][0]['file'],c['cellW'],c['cellH'],0,0,c['pivot'],c['foot'],vscale(p)*f)
p=profile('co-nuong');s=(R/'src/runtime/splus-battle-bridge.js').read_text(encoding='utf8')
for key,f in co.items():
 q=re.search(r"(?:^|\n)\s*'?"+re.escape(key)+r"'?:\['(assets/characters/co-nuong/[^']+)',([^\]]+)\]",s);parts=q.group(2).split(',');num=lambda z:math.prod([1]) * (float(z.split('/')[0])/float(z.split('/')[1]) if '/' in z else float(z));n=list(map(num,parts));count,cols,w,h=map(int,n[:4]);old=n[7] if len(n)>7 else 1
 add('co-nuong',key,q.group(1),w,h,0,0,n[5],n[6],vscale(p)*old*f)
p=profile('bach-dien');m=J('assets/characters/bach-dien/runtime-meta.json')
for key,f in bach.items():
 c=m['clips'][key];add('bach-dien',key,'assets/characters/bach-dien/'+c['file'],c['cellW'],c['cellH'],0,0,c['cellW']/2,c['cellH'],vscale(p)*(440/c['cellH'])*c.get('registration',{}).get('scale',1)*f)
for slug,states in spec.items():
 p=profile(slug)
 for key,item in states.items():
  file,w,h,cols,n,sx,sy,pad,drawh,reg=item
  add(slug,key,f'dist/assets/characters/{slug}/{file}',w,h,pad,pad,w/2,h,vscale(p)*drawh/h*reg*custom[slug][key])
output=R/'tmp-alpha-boards';output.mkdir(exist_ok=True)
cols,rows=8,6;tw,th=150,185
for label,viewport in [('desktop',.74),('mobile',.34)]:
 for page in range(math.ceil(len(tiles)/(cols*rows))):
  board=Image.new('RGB',(cols*tw,rows*th+30),(28,31,36));d=ImageDraw.Draw(board);d.text((8,8),f'{label} - first frame per body clip - {page+1} - diagnostic, not browser',fill='white')
  for j,(slug,key,path,w,h,x,y,pivot,foot,world) in enumerate(tiles[page*cols*rows:(page+1)*cols*rows]):
   ox=(j%cols)*tw;oy=30+(j//cols)*th;d.line((ox,oy+151,ox+tw,oy+151),fill=(100,105,108));d.text((ox+2,oy+154),slug[:23],fill='white');d.text((ox+2,oy+168),key[:23],fill=(170,200,200))
   im=Image.open(path).convert('RGBA').crop((x,y,x+w,y+h));scale=world*viewport*.58
   image=im.resize((max(1,round(w*scale)),max(1,round(h*scale))),Image.Resampling.LANCZOS)
   canvas=Image.new('RGBA',(tw,152));canvas.alpha_composite(image,(round(tw/2-pivot*scale),round(151-foot*scale)));board.paste(canvas,(ox,oy),canvas)
  board.save(output/f'{label}-{page+1:02}.png')
print('clips',len(tiles),'families',len(set(x[0] for x in tiles)),'boards',2*math.ceil(len(tiles)/(cols*rows)),'directory',output)
