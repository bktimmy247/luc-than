"""dong_trang.py: đóng khung hiệu ứng thành trang ảnh của game, ghi provenance.json và bảng 255 màu.

  python dong_trang.py <repo> <slug> <khai.json>

khai.json:
{ "npz": "ra/loc.npz",
  "clips": { "chinhsau": {"lop": "sau", "goc": [293.75, 1012.5], "ms": 50, "vai": "vật chính, lớp sau"} },
  "bang":  { "chinh": ["chinhsau", "chinhtruoc"] } }

  lop  tên mảng trong npz, dạng [khung, cao, rộng, 4]     goc  điểm neo (x, y) theo điểm ảnh của khung
  bang (nếu có) các clip dùng chung một bảng 255 màu, để game giữ một byte mỗi điểm. Bắt buộc với hình gần toàn màn.
Chỉ thay trang cùng tên clip, không đụng trang khác. Ghi bang-mau.json cạnh khai.json để gan.mjs đọc.
Báo LỖI khi: gần trắng, chạm mép, trang giải nén quá 12 MiB.
"""
import sys, os, json, io, hashlib
import numpy as np, cv2
from pathlib import Path
from PIL import Image
if len(sys.argv)<4: sys.exit(__doc__)
R,slug,KH=Path(sys.argv[1]),sys.argv[2],Path(sys.argv[3]); khai=json.loads(KH.read_text('utf8')); V=R/'assets/vfx'/slug
Z=np.load((KH.parent/khai['npz']) if not os.path.isabs(khai['npz']) else khai['npz']); PV=V/'provenance.json'; P=json.loads(PV.read_text('utf8')); loi=[]; tai=0
def bang(L,n=255):
    """255 màu chung, tính cả độ đục; ô 0 luôn trong suốt"""
    q=np.concatenate([a[a[...,3]>=8] for a in L]).astype(np.float32); z=np.random.RandomState(1); q=q[z.randint(0,len(q),min(len(q),60000))]; w=q[:,3:]/255; W=np.array([.9,1.14,.78],np.float32)
    X=np.hstack([q[:,:3]*w*W,q[:,3:]*1.18]).astype(np.float32); _,_,C=cv2.kmeans(X,n,None,(3,16,.5),1,cv2.KMEANS_PP_CENTERS); a=np.clip(C[:,3]/1.18,9,255); a[a>247]=255; c=np.clip(C[:,:3]/W/(a/255)[:,None],0,255)
    return '00000000'+''.join('%02x%02x%02x%02x'%tuple(int(round(v)) for v in (*x,y)) for x,y in zip(c,a))
for key,c in khai['clips'].items():
    L=Z[c['lop']]; n,h,w=L.shape[:3]; ten='vfx-ult-'+key
    trang=int(((L[...,:3].min(-1)>200)&(L[...,3]>128)).sum()); mep=int((L[:,[0,-1]][...,3]>8).sum()+(L[:,:,[0,-1]][...,3]>8).sum())
    if trang: loi.append(f'{ten}: {trang} điểm gần trắng')
    if mep: loi.append(f'{ten}: {mep} điểm chạm mép, hình sẽ bị cắt thẳng')
    per=max(1,min(n,int(11.5*2**20/4/(w*h)))); cols=min(per,max(1,4096//w)); per=max(cols,min(per,cols*max(1,4096//h))//cols*cols); pages=[]
    if w*h*4*cols>12*2**20: loi.append(f'{ten}: một hàng ô đã quá 12 MiB, thu nhỏ khung')
    for p in V.glob(ten+'-*.webp'): p.unlink()
    for p in range(0,n,per):
        S=L[p:p+per]; k=min(cols,len(S)); r=-(-len(S)//k); A=np.zeros((r*h,k*w,4),np.uint8)
        for j,a in enumerate(S): A[j//k*h:j//k*h+h,j%k*w:j%k*w+w]=a
        A[A[...,3]<4]=0; b=io.BytesIO(); Image.fromarray(A).save(b,'WEBP',quality=c.get('q',84),alpha_quality=90,method=5); d=b.getvalue(); s=hashlib.sha256(d).hexdigest(); f=f'{ten}-{p//per}-{s[:8]}.webp'; (V/f).write_bytes(d); tai+=len(d)
        pages.append(dict(file=f,cols=k,rows=r,frames=len(S),atlasWidth=k*w,atlasHeight=r*h,sha256=s,bytes=len(d)))
    P['clips'][ten]=dict(frames=n,cellW=w,cellH=h,frameMs=c.get('ms',50),blend='source-over',pageFrames=per,pivot=c['goc'][0],foot=c['goc'][1],role=c.get('vai',''),keying='dựng ngoài game, nền trong suốt sẵn',pages=pages)
    print(ten,n,'khung',f'{w}x{h}',len(pages),'trang, gần trắng',trang,'chạm mép',mep)
PV.write_text(json.dumps(P,ensure_ascii=False,indent=2)+'\n','utf8',newline='\n')
M={'bytes':{'vfx-ult-'+k:t for t,L in khai.get('bang',{}).items() for k in L},'palettes':{t:bang([Z[khai['clips'][k]['lop']] for k in L]) for t,L in khai.get('bang',{}).items()}}
M['sprites']=['vfx-ult-'+k for k in khai['clips'] if 'vfx-ult-'+k not in M['bytes']]
(KH.parent/'bang-mau.json').write_text(json.dumps(M)+'\n','utf8'); print('tải thêm',tai//1024,'KB')
if loi: print('LỖI\n  '+'\n  '.join(loi)); sys.exit(1)
