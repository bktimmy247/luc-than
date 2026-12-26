import sys;sys.path.insert(0,'/root/cl')
from lib import *
from concurrent.futures import ThreadPoolExecutor,ProcessPoolExecutor
def m(a):
    st,i=a;k=key(st,i);al=k[...,3]>128;ys,xs=np.where(al);b=al[max(0,ys.max()-26):ys.max()+1];fx=np.where(b.any(0))[0]
    return st,i,xs.min(),xs.max(),ys.min(),ys.max(),fx.min(),fx.max(),k.shape
if __name__=='__main__':
    J=[(st,int(f[-7:-4])) for st in ['idle','run','hit','atk','ulti','falldie'] for f in sorted(glob.glob(SRC+st+'/*.png'))]
    with ProcessPoolExecutor(4) as e: R=list(e.map(m,J,chunksize=4))
    for r in R:
        if r[0] in('run','falldie') or r[1]%8==0: print(*r[:8])
    # loop closeness
    T=lambda st,i:np.asarray(Image.open(f'{SRC}{st}/{i:03d}.png').convert('RGB').resize((240,210))).astype(np.float32)
    for st in('idle','run'):
        fs=[int(f[-7:-4]) for f in sorted(glob.glob(SRC+st+'/*.png'))];X=[T(st,i) for i in fs];out=[]
        for a in range(len(fs)):
            for b in range(a+(16 if st=='idle' else 6),len(fs)):
                out.append((round(float(np.abs(X[a]-X[b]).mean()),2),fs[a],fs[b]))
        print(st,sorted(out)[:14])
