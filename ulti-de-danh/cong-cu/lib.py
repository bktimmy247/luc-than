import subprocess, numpy as np
from PIL import Image
from scipy import ndimage as nd
S='/tmp/ha/src/'
_c={}
def raw(n):
    if n not in _c:
        r=subprocess.run(['ffmpeg','-v','error','-i',S+n+'.mp4','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout
        _c[n]=np.frombuffer(r,np.uint8).reshape(-1,720,1280,3)
    return _c[n]
LOGO=(slice(566,636),slice(1125,1196))
def key(n,i,shadow=False):
    """khoá màu hiệu: nền xanh trộn tuyến tính, khói đen giữ đúng độ trong, hết ám xanh"""
    f=raw(n)[i].astype(np.float32); mrb=np.maximum(f[...,0],f[...,2]); dom=f[...,1]-mrb
    b=np.concatenate([f[:10].reshape(-1,3),f[:,:6].reshape(-1,3),f[:,-6:].reshape(-1,3)]); bd=b[:,1]-np.maximum(b[:,0],b[:,2])
    bg=np.median(b[bd>150],0); g=bg[1]-max(bg[0],bg[2])
    a=np.clip(1-dom/g,0,1); a=np.clip((a-.07)/.90,0,1)
    s=np.maximum(a,1e-3)[...,None]; c=np.clip((f-bg*(1-a[...,None]))/s,0,255)
    c[...,1]=np.minimum(c[...,1],np.maximum(c[...,0],c[...,2]))
    L=a[LOGO]; L[L<.62]=0
    if shadow: # bóng đất vẽ sẵn: mờ, đen, sát chân
        y=np.arange(720)[:,None]; foot=footline(n); a=np.where((a<.86)&(c.max(-1)<60)&(y>foot-22),0,a)
        a=np.where(y>foot+5,0,a)
    return np.dstack([c,a*255]).astype(np.uint8)
_f={}
def footline(n):
    if n not in _f:
        ys=[]
        for i in range(0,96,12):
            f=raw(n)[i].astype(int); m=(f[...,1]-np.maximum(f[...,0],f[...,2])<30); ys.append(np.where(m.sum(1)>12)[0].max())
        _f[n]=int(np.median(ys))
    return _f[n]
def body(k):
    m=k[...,3]>225; m&=(k[...,:3].max(-1)>22); l,n=nd.label(m)
    if n==0: return None
    s=nd.sum(m,l,range(1,n+1)); return l==1+int(np.argmax(s))

def clean(k):
    """hết viền vàng ô-liu quanh vệt đỏ; khói xám tím thành đen ánh đỏ"""
    f=k.astype(np.float32); a=f[...,3]/255; r,g,b=f[...,0],f[...,1],f[...,2]
    red=(r>b+25); lim=b+.22*(r-b); w=np.clip((1-a)/.02,0,1)*red; f[...,1]=g*(1-w)+np.minimum(g,lim)*w
    # vệt đỏ/bạc rời khỏi thân: ép tông đỏ, không để vàng
    mx=f[...,:3].max(-1); smoke=(a<.93)&(mx<120)&~(r>b+45); 
    t=np.array([30,7,12],np.float32); l=(mx/120)[...,None]; s=smoke[...,None]*np.clip((.93-a)/.15,0,1)[...,None]
    f[...,:3]=f[...,:3]*(1-s)+(t*(.6+.8*l))*s
    return np.clip(f,0,255).astype(np.uint8)
def olive(k):
    """dải ô-liu đục trong vệt chém: G>B nhiều mà R không trội -> kéo G về giữa"""
    f=k.astype(np.float32); r,g,b=f[...,0],f[...,1],f[...,2]; h=(g>b*1.7)&(g>r*.62)&(g>70)
    m=nd.binary_opening(h,iterations=2); m=nd.binary_dilation(m,iterations=3); lab,n=nd.label(m)
    if n:
        s=nd.sum(m,lab,range(1,n+1)); big=np.isin(lab,1+np.where(np.array(s)>500)[0]); f[...,1]=np.where(big,np.minimum(g,b+.2*np.maximum(r-b,0)),g)
    return f.astype(np.uint8)
def hair(k,foot):
    f=k[...,:3].astype(int); mx=f.max(-1); mn=f.min(-1); m=(k[...,3]>245)&(mx>95)&(mx<232)&(mx-mn<38)
    m[int(foot-300):]=0; m=nd.binary_opening(m,iterations=3); l,n=nd.label(m)
    if not n: return None
    s=nd.sum(m,l,range(1,n+1)); ys,xs=np.where(l==1+int(np.argmax(s))); return float(np.median(xs)),float(np.median(ys)),float(max(s))

def glow(k,box=None):
    """quầng đỏ lẫn xanh nền thành cam/ô-liu: chỉ trong vùng quanh vệt chém, kéo về đỏ; chặn trắng ở 226"""
    f=k.astype(np.float32); r,g,b,a=f[...,0],f[...,1],f[...,2],f[...,3]
    core=(a>120)&(((r>165)&(g<.5*r)&(b<.5*r))|((r>235)&(g>215)&(b>205))); core=nd.binary_opening(core,iterations=1); l,n=nd.label(core)
    if n:
        s=nd.sum(core,l,range(1,n+1)); core=np.isin(l,1+np.where(np.array(s)>260)[0]); z=nd.binary_dilation(core,iterations=26); z=nd.gaussian_filter(z.astype(np.float32),5)
        if box is not None: z=np.maximum(z,box)
        h=(r>b+18)&(g>b+4)|((g>b*1.25)&(g>40)); tgt=np.minimum(g,b+.10*np.maximum(r-b,0)); w=z*h; f[...,1]=g*(1-w)+tgt*w
        ol=z*((g>r*.85)&(g>b*1.25)); f[...,0]=np.maximum(f[...,0],0)*(1-.35*ol)
    f[...,:3]=np.minimum(f[...,:3],np.array([232,222,224],np.float32)); return np.clip(f,0,255).astype(np.uint8)
