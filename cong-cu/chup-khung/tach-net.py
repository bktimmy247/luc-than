# tách khung 1280x720 chụp từng tờ: đọc mã vạch 9 ô ở góc trái trên (id*128+khung) rồi lưu, xoá mã vạch
import glob,sys,os
from PIL import Image
import numpy as np
D,out,names=sys.argv[1],sys.argv[2],sys.argv[3].split(',')
n=0
for f in sorted(glob.glob(D+'/*.png'),key=os.path.getmtime):
    im=Image.open(f)
    if im.size!=(1280,720): continue
    a=np.array(im.convert('RGB')); bits=[a[1,i*8+4].mean() for i in range(9)]
    if any(60<b<195 for b in bits): continue
    v=sum(1<<i for i,b in enumerate(bits) if b>127); k,fr=v>>7,v&127
    if not 1<=k<=len(names): continue
    a[:5,:76]=a[5:10,:76]; d=f'{out}/{names[k-1]}'; os.makedirs(d,exist_ok=True); Image.fromarray(a).save(f'{d}/{fr:03d}.png'); n+=1
print(n,{x:len(os.listdir(f'{out}/{x}')) for x in names if os.path.isdir(f'{out}/{x}')})
