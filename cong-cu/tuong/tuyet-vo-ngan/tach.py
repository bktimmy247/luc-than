import glob,os
from PIL import Image
OUT='@GOC@/khung-hinh'
fs=[f for f in glob.glob('/tmp/claude-tool-results/*/*.png') if Image.open(f).size==(1440,840)]
key=lambda f:(int(os.path.basename(f).split('blob-')[1].split('-')[0]),os.path.getmtime(f))
fs=sorted(fs,key=key)
# (tên, kiểu, khung đầu, bước) theo đúng thứ tự chụp
S=[('idle','c',46,2),('idle','c',58,2),('idle','c',70,2),('idle','c',82,2)]+[('run','c',a,2) for a in range(18,79,12)]+[('hit','c',a,2) for a in range(10,47,12)]
S+=[('falldie','w',a,2) for a in range(10,43,8)]+[('atk','w',a,2) for a in range(20,61,8)]+[('atk','w',68,8)]
S+=[('ulti','w',4,4),('ulti','w',20,2),('ulti','w',27,1),('ulti','w',31,1),('ulti','w',35,1),('ulti','w',40,2),('ulti','w',48,4),('ulti','w',66,8)]
S+=[('vfx-ulti','v',0,8),('vfx-ulti','v',27,2),('vfx-ulti','v',35,2),('vfx-ulti','v',43,2),('vfx-ulti','v',51,2),('vfx-ulti','v',59,3),('vfx-ulti','v',71,3),('vfx-ulti','v',83,4)]
print(len(fs),len(S)); assert len(fs)==len(S)
n={}
for f,(k,t,st,step) in zip(fs,S):
    os.makedirs(f'{OUT}/{k}',exist_ok=True); cols,h={'c':(3,420),'w':(2,420),'v':(2,405)}[t]; w=1440//cols; im=Image.open(f).convert('RGB')
    for j in range(cols*2):
        fr=st+j*step
        if fr>95: break
        x,y=(j%cols)*w,(j//cols)*h; im.crop((x,y,x+w,y+h)).save(f'{OUT}/{k}/{fr:03d}.png'); n[k]=n.get(k,0)+1
print(n)
