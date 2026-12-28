"""ghep_nhip.py: ghép ảnh chụp thành một tấm để soi hoặc gửi chủ game. Mỗi hàng một thư mục ảnh của chup-moc.mjs.

  python ghep_nhip.py <ra.jpg> "Ulti cũ=truoc:200,900,1610,2400" "Bản nâng=sau:200,900,1610,2400"

Hàng trên và hàng dưới nên dùng cùng số mốc. Kèm số đo từng ảnh: phần trăm gần trắng và phần trăm sân có ánh sáng.
"""
import sys
import numpy as np
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
if len(sys.argv)<3: sys.exit(__doc__)
def chu(s):
    for f in ('arialbd.ttf','DejaVuSans-Bold.ttf','NotoSans-Bold.ttf','LiberationSans-Bold.ttf','/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'):
        try: return ImageFont.truetype(f,s)
        except OSError: pass
    return ImageFont.load_default(s)
rows=[]
for a in sys.argv[2:]:
    ten,q=a.split('=',1); d,m=q.rsplit(':',1); L=[]
    for t in m.split(','):
        i=Image.open(Path(d)/f'{int(t):04d}.jpg').convert('RGB'); x=np.asarray(i).astype(int); x=x[int(len(x)*.05):int(len(x)*.92)]
        print(f'{ten} {t} ms: gần trắng {(x.min(-1)>215).mean()*100:.2f}%, sáng {(x.max(-1)>110).mean()*100:.0f}%'); W=330 if i.height>i.width else 620; L.append((t,i.resize((W,i.height*W//i.width),Image.LANCZOS)))
    rows.append((ten,L))
W=max(sum(i.width+8 for _,i in L) for _,L in rows); H=sum(L[0][1].height+66 for _,L in rows); S=Image.new('RGB',(W,H),(18,16,22)); g=ImageDraw.Draw(S); y=0
for ten,L in rows:
    g.text((10,y+6),ten,font=chu(22),fill=(255,214,120)); x=0
    for t,i in L: g.text((x+10,y+38),t+' ms',font=chu(16),fill=(220,220,220)); S.paste(i,(x,y+62)); x+=i.width+8
    y+=L[0][1].height+66
S.save(sys.argv[1],quality=88); print(sys.argv[1],S.size)
