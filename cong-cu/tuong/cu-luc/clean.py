"""Khung sạch của Cự Lực: bỏ vệt gió trắng, tia vàng, đĩa bụi dưới lưng và vòng gió đè lên người (vẽ bù bằng da/áo quanh nó)."""
from lib import *
import cv2
B0=raw
def veil(f):
    """màn trắng đục trên nền xanh: lục vẫn trội hơn đỏ nhưng đỏ và lam đã lên cao"""
    f=f.astype(np.float32); R,G,B=f[...,0],f[...,1],f[...,2]; m=(G>195)&(G>R+12)&(np.abs(R-B)<46)&(np.minimum(R,B)>34)
    core=nd.binary_opening(m,iterations=2); return nd.binary_propagation(core,mask=m|nd.binary_dilation(core,iterations=1)&(G>R+6))
def clean(st,i):
    f=raw(st,i).astype(np.float32).copy(); bg=np.median(f[:6].reshape(-1,3),0); H,W=f.shape[:2]; Y,X=np.mgrid[0:H,0:W]
    v=veil(f)
    if st in('atk','ulti','falldie','hit'): f[nd.binary_dilation(v,iterations=2)&(f[...,1]>f[...,0]+4)]=bg
    if st=='atk' and i in(46,48,50):   # tia vàng dưới tay
        R,G,B=f[...,0],f[...,1],f[...,2]; m=(G>150)&(R>120)&(G>R-34)&(B<215)&(Y>(300 if i==50 else 318 if i==46 else 300))&(X>215); m=nd.binary_dilation(nd.binary_opening(m),iterations=3)&(G>R-44); f[m]=bg
    a=f.astype(np.uint8); return a,v
_key=key
def ring(k,lo=126,sat=66):
    """vòng gió trắng mờ trên thân: dải ngang sáng và nhạt màu"""
    f=k.astype(np.float32); mx=f[...,:3].max(-1); mn=f[...,:3].min(-1); m=(mn>lo)&(mx-mn<sat)&(k[...,3]>200); m=nd.binary_opening(m,np.ones((1,7))); l,n=nd.label(nd.binary_dilation(m,np.ones((3,9)))); o=np.zeros_like(m)
    for s,q in enumerate(nd.find_objects(l),1):
        if q and q[1].stop-q[1].start>34: o|=(l==s)
    return o
import lib
def key2(st,i):
    a,v=clean(st,i); old=lib.raw; lib.raw=lambda *_:a
    try: k=_key(st,i)
    finally: lib.raw=old
    # mép người chạm màn trắng: chỉ giữ phần đục
    if v.any(): near=nd.binary_dilation(v,iterations=4); al=k[...,3].astype(np.float32); k[...,3]=np.where(near,np.clip((al-110)/110,0,1)*255,al).astype(np.uint8)
    if st=='ulti' and 28<=i<=47:
        y0,y1=dict([(28,(0,0)),(30,(185,200)),(32,(0,0)),(34,(155,190)),(36,(0,0)),(38,(215,265)),(40,(225,280)),(42,(0,0)),(44,(150,235)),(46,(225,275))]).get(i,(0,0))
        if y1:   # nhuộm nâu đất: đọc thành vệt bụi quấn quanh, cùng màu với lốc
            f=k[...,:3].astype(np.float32); mx=f.max(-1); mn=f.min(-1); w=np.clip((92-(mx-mn))/40,0,1)*np.clip((mn-78)/46,0,1); w[:y0]=0; w[y1:]=0; w=nd.gaussian_filter(w,1.4)[...,None]*.92
            g=f*np.array([.86,.60,.42]); k[...,:3]=(f*(1-w)+g*w).astype(np.uint8)
    return k
if __name__=='__main__':
    show([key2('ulti',i) for i in (28,30,32,34,36,38,46,44)],'k1.jpg',4,480)
    show([key2('atk',i) for i in (42,46,48,50,52,54)]+[key2('hit',i) for i in (14,16,18,20)]+[key2('falldie',i) for i in (36,38,40,42,44,46,48,58)],'k2.jpg',4,480)
