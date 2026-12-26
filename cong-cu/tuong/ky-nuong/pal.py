# Bảng màu 255 màu cho từng hiệu ứng lớn: game giữ mỗi điểm ảnh một byte (acting.bytes/palettes).
import json,sys,numpy as np
from PIL import Image
R='@REPO@/assets/vfx/ky-nuong/';P=json.load(open(R+'provenance.json'))['clips'];out={}
rng=np.random.default_rng(7);W=np.sqrt(np.array([.8,1.3,.6]))
for k in ['board','wave','cross','fang','burst']:
    a=np.concatenate([np.array(Image.open(R+p['file']).convert('RGBA')).reshape(-1,4)[::2] for p in P['vfx-ult-'+k].get('pages') or [P['vfx-ult-'+k]]]);a=a[a[:,3]>=8].astype(np.float32)
    a=a[(a[:,3]>=250)|(rng.random(len(a))<.3)]
    s=a[rng.choice(len(a),min(len(a),36000),False)]
    al=s[:,3:]/255;f=np.hstack([s[:,:3]*W*al,s[:,3:]*1.18]);c=f[rng.choice(len(f),255,False)].copy()
    for _ in range(14):
        d=(f**2).sum(1)[:,None]+(c**2).sum(1)[None]-2*f@c.T;i=d.argmin(1)
        for n in range(255):
            m=i==n
            c[n]=f[m].mean(0) if m.any() else f[d.min(1).argmax()]
    A=np.clip(c[:,3:]/1.18,1,255);rgb=np.clip(c[:,:3]/W/(A/255),0,255);q=np.hstack([rgb,A]).round().astype(int)
    q=q[np.argsort(q[:,3]*1000+q[:,:3].sum(1))]
    out[k]='00000000'+''.join('%02x%02x%02x%02x'%tuple(r) for r in q);print(k,len(a),'sai số tb',round(float(np.sqrt(d.min(1)).mean()),1))
json.dump(out,open('@GOC@/t/palettes.json','w'))
