# dùng: tach3.py <ra> <mã blob nhỏ nhất (mili giây)> k=tên [k=tên ...]; đọc mã 20 ô ở góc trái trên mỗi tờ: 1,k(6),khung đầu(7),bước(3),cột(2),1
import glob,sys,os
from PIL import Image
import numpy as np
D='/tmp/claude-tool-results/*/'
out,since=sys.argv[1],int(sys.argv[2]); names=dict(a.split('=') for a in sys.argv[3:]); cnt={}
for f in sorted(glob.glob(D+'mcp-claude-in-chrome-blob-*.png')):
    if int(f.split('blob-')[1].split('-')[0])<since: continue
    im=Image.open(f)
    if im.size!=(1440,840): continue
    a=np.array(im.convert('RGB')); b=[a[1,i*8+4].mean() for i in range(20)]
    if any(60<x<195 for x in b): continue
    b=[x>127 for x in b]
    if not(b[0] and b[19]): continue
    g=lambda s,n:sum(1<<i for i in range(n) if b[s+i])
    k,st,step,cols=g(1,6),g(7,7),g(14,3),g(17,2)
    if str(k) not in names: continue
    a[:5,:162]=a[5:10,:162]; w=1440//cols; n=names[str(k)]; os.makedirs(f'{out}/{n}',exist_ok=True)
    for j in range(cols*2):
        fr=st+j*step
        if fr>95: break
        x,y=(j%cols)*w,(j//cols)*420; Image.fromarray(a[y:y+420,x:x+w]).save(f'{out}/{n}/{fr:03d}.png'); cnt[n]=cnt.get(n,0)+1
for n in sorted(cnt): fs=sorted(os.listdir(f'{out}/{n}')); print(n,cnt[n],len(fs),fs[0][:3],fs[-1][:3])
