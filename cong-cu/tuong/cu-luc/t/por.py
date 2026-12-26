import json,hashlib,glob,os
from PIL import Image
D='/home/claude/luc-than/assets/characters/cu-luc/'; m=json.load(open(D+'runtime-meta.json'))['detail']
c=Image.open(D+m['file']).convert('RGBA').crop((0,0,m['cellW'],m['cellH'])); b=c.getchannel('A').point(lambda v:255 if v>1 else 0).getbbox(); t=c.crop(b)
k=min(527/t.width,403/t.height); w,h=round(t.width*k),round(t.height*k); q=t.convert('RGBa').resize((w,h),Image.LANCZOS).convert('RGBA')
o=Image.new('RGBA',(569,446)); L=round((569-w)/2); T=446-21-h; o.paste(q,(L,T)); 
for f in glob.glob(D+'portrait-*.webp'): os.remove(f)
p=D+'t.webp'; o.save(p,lossless=True); s=hashlib.sha256(open(p,'rb').read()).hexdigest()[:8]; n=f'portrait-{s}.webp'; os.rename(p,D+n)
H=json.load(open(D+'hero.json')); H['art']['portrait']='assets/characters/cu-luc/'+n; open(D+'hero.json','w').write(json.dumps(H,ensure_ascii=False,indent=2)+'\n'); print(n,w,h,L,T)
z=Image.new('RGBA',o.size,(60,64,80,255)); z.alpha_composite(o)
from PIL import ImageDraw
d=ImageDraw.Draw(z)
for i in range(1,20): d.line((569*i/20,0,569*i/20,446),fill=(255,255,255,90 if i%2 else 255)); d.line((0,446*i/20,569,446*i/20),fill=(255,255,255))
z.resize((1138,892)).save('/root/cl/por.png')
