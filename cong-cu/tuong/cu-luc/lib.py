"""Khung chụp nền xanh (PNG) -> lớp RGBA sạch. Dùng chung cho các tướng quay bằng Flow."""
import numpy as np, glob, json, os
from PIL import Image
from scipy import ndimage as nd
SRC=os.environ.get('CL_SRC','/root/cl/src/')
def raw(st,i): return np.asarray(Image.open(f'{SRC}{st}/{i:03d}.png').convert('RGB'))
def key(st,i,tight=True):
    """khoá màu hiệu tuyến tính: giữ mép trong thật, gỡ ám xanh, bỏ mọi mảnh rời khỏi người (sao, dấu Google, vòng gió)"""
    f=raw(st,i).astype(np.float32); mrb=np.maximum(f[...,0],f[...,2]); dom=f[...,1]-mrb
    e=np.concatenate([f[:6].reshape(-1,3),f[:,:4].reshape(-1,3),f[:,-4:].reshape(-1,3)]); ed=e[:,1]-np.maximum(e[:,0],e[:,2])
    bg=np.median(e[ed>150],0); g=bg[1]-max(bg[0],bg[2])
    a=np.clip(1-dom/g,0,1); a=np.clip((a-.10)/.84,0,1)
    s=np.maximum(a,1e-3)[...,None]; c=np.clip((f-bg*(1-a[...,None]))/s,0,255)
    # tóc và áo xanh lam: lục không vượt trung bình lam/đỏ quá mức trên mép mỏng
    lim=np.maximum(c[...,0],c[...,2]); c[...,1]=np.minimum(c[...,1],lim)
    thin=np.clip((.97-a)/.3,0,1); mid=(c[...,0]+c[...,2])/2+.25*np.abs(c[...,2]-c[...,0]); c[...,1]=np.where(c[...,1]>mid,c[...,1]*(1-thin)+mid*thin,c[...,1])
    l,n=nd.label(nd.binary_opening(a>.45,iterations=1)); z=nd.sum(np.ones_like(l),l,range(1,n+1)); body=l==1+int(np.argmax(z))
    keep=nd.binary_dilation(body,iterations=4); soft=nd.gaussian_filter(nd.binary_dilation(body,iterations=3).astype(np.float32),1.2)
    a=np.where(keep,a*np.clip(soft*1.6,0,1),0); a[a<.03]=0
    return np.dstack([c,a*255]).astype(np.uint8)
def premul(k): f=k.astype(np.float32).copy(); f[...,:3]*=f[...,3:]/255; return f
def unpre(f): a=np.clip(f[...,3:],0,255); return np.dstack([np.clip(f[...,:3]/np.maximum(a,1)*255,0,255),a]).astype(np.uint8)
def show(ims,out,cols=6,w=320,bg=(60,64,84)):
    h=int(ims[0].shape[0]*w/ims[0].shape[1]); rows=-(-len(ims)//cols); W=Image.new('RGB',(cols*w,rows*h))
    for j,k in enumerate(ims):
        b=Image.new('RGBA',(k.shape[1],k.shape[0]),bg+(255,)); b.alpha_composite(Image.fromarray(k)); W.paste(b.convert('RGB').resize((w,h),Image.LANCZOS),((j%cols)*w,j//cols*h))
    W.save(out,quality=90)
