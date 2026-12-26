"""Xóa chuôi kiếm thừa còn cắm trong vỏ (lỗi của Flow) và nhuộm vệt chém gần trắng sang lam băng."""
import sys;sys.path.insert(0,'@GOC@')
from lib import *
import cv2
H=json.load(open('@GOC@/hilt.json')); OUTSW={'atk':range(36,62),'ulti':range(27,35)}
AD={'ulti29':(472.0,None,None),'ulti30':(472.0,None,None),'ulti31':(472.0,None,None),'ulti32':(471.0,None,None),'ulti28':(467.,None,None)}
def pose(st,i): return H[f'{st}{i}'][:3]
def local(shape,p):
    h,w=shape; Y,X=np.mgrid[0:h,0:w].astype(np.float32); a=np.deg2rad(p[2]); dx,dy=X-p[0],Y-p[1]; return dx*np.cos(a)+dy*np.sin(a),-dx*np.sin(a)+dy*np.cos(a)
def erase(k,st,i,full=True):
    p=pose(st,i); u,v=local(k.shape[:2],p); f=k.astype(np.float32)
    # chắn tay, cán, đốc kiếm: toạ độ dọc cán, đo trên khung atk 40
    g=(u>-7.5)&(u<12)&(np.abs(v)<24); c=(u>=8)&(u<98)&(np.abs(v)<15.5)
    m=nd.gaussian_filter((g|c).astype(np.float32),.7)
    # tay cầm vỏ: giữ các ngón nằm lấn lên mép chắn tay
    r,gg,b=f[...,0],f[...,1],f[...,2]; skin=(r>120)&(r>b*1.18)&(r>gg*1.08)&(u<2); skin=nd.binary_dilation(skin,iterations=1); m=np.where(skin,0,m)
    o=f.copy(); o[...,3]*=1-m
    l,n0=nd.label(o[...,3]>20)
    if n0>1:   # vụn của chuôi còn sót quanh chỗ vừa xóa
        z=nd.sum(np.ones_like(l),l,range(1,n0+1)); near=(u>-4)&(u<104)&(np.abs(v)<34)
        for q in range(1,n0+1):
            if z[q-1]<160 and (near&(l==q)).any(): o[...,3][l==q]=0
        o[...,3]*=~(near&(o[...,3]<=20))
    # miệng vỏ: vành bạc tối ló khỏi nắm tay
    S=4; hh,ww=k.shape[:2]; x0,y0=int(p[0])-24,int(p[1])-24; n=48
    yy,xx=np.mgrid[0:n*S,0:n*S]/S; a=np.deg2rad(p[2]); dx,dy=xx+x0-p[0],yy+y0-p[1]; uu,vv=dx*np.cos(a)+dy*np.sin(a),-dx*np.sin(a)+dy*np.cos(a)
    R=((uu+5)/4.6)**2+((vv-1)/9.5)**2; body=((uu>-12)&(uu<-4.6)&(np.abs(vv-1)<9.6))|(R<1); L=np.zeros((n*S,n*S,4),np.float32)
    L[body]=(74,82,98,255); L[body&(vv<-3)]=(120,132,150,255); L[body&(np.abs(vv-1)>8.6)]=(24,28,38,255); L[R<1]=(150,164,184,255); L[R<.72]=(10,14,26,255); L[(R<1.0)&(R>.86)]=(30,34,46,255)
    L=cv2.resize(L*np.dstack([L[...,3:]/255]*3+[np.ones_like(L[...,3:])]),(n,n),interpolation=cv2.INTER_AREA); sub=o[y0:y0+n,x0:x0+n]; la=L[...,3:]/255; sa=sub[...,3:]/255
    keep=skin[y0:y0+n,x0:x0+n,None]; hand=(sa*(1-m[y0:y0+n,x0:x0+n,None]))  # nắm tay nằm trước miệng vỏ
    A=hand+la*(1-hand); C=(sub[...,:3]*hand+L[...,:3]*(1-hand))/np.maximum(A,1e-3); o[y0:y0+n,x0:x0+n]=np.dstack([C,A*255])
    return np.clip(o,0,255).astype(np.uint8)
RAMP=np.array([[16,34,78],[34,84,150],[70,150,214],[128,204,240],[176,226,246]],np.float32)
def ice(k,L0=30,top=235):
    f=k.astype(np.float32); L=f[...,:3]@np.array([.3,.5,.2],np.float32); t=np.clip((L-L0)/(top-L0),0,1)*4; i=np.minimum(t.astype(int),3); w=(t-i)[...,None]; return RAMP[i]*(1-w)+RAMP[i+1]*w,t/4
REF={}
def bodymask(st,i):
    """người không có vệt chém: hợp của các khung lân cận không vệt"""
    r={'atk':[38,40,58,60]}.get(st,[]); r=[min(r,key=lambda q:abs(q-i))] if r else []
    if not r: return None
    if r[0] not in REF: REF[r[0]]=key(st,r[0]).astype(np.float32)
    return REF[r[0]]
def trail(k,st,i):
    """vệt chém: vùng sáng lam ngọc ngoài người, hoặc đè lên người mà khác hẳn khung chuẩn"""
    f=k.astype(np.float32); C,t=ice(k); ref=bodymask(st,i); sat=f[...,:3].max(-1)-f[...,:3].min(-1); teal=(f[...,1]>f[...,0]+12)&(f[...,2]>f[...,0]+8)
    if ref is not None:
        rb=cv2.erode((ref[...,3]>200).astype(np.uint8),np.ones((3,3)))>0; near=cv2.dilate((ref[...,3]>60).astype(np.uint8),np.ones((5,5)))>0; d=np.abs(f[...,:3]-ref[...,:3]).max(-1)
        Y=np.arange(f.shape[0])[:,None]; onbody=(Y>195)&(44<=i<=52)
        m=np.where(near,onbody&(d>46)&teal&(f[...,:3].max(-1)>ref[...,:3].max(-1)+30),teal|(f[...,3]<235)).astype(np.float32)
    else: m=(teal|(f[...,3]<200)).astype(np.float32)
    Yy,Xx=np.mgrid[0:f.shape[0],0:f.shape[1]]; m[(Xx>172)&(Xx<505)&(Yy<150)]=0
    m=nd.gaussian_filter(nd.median_filter(m,5),.8)[...,None]; o=f.copy(); o[...,:3]=f[...,:3]*(1-m)+C*m; a=f[...,3]; o[...,3]=a*(1-m[...,0])+a*np.clip(.35+t*1.1,0,1)*m[...,0]; return np.clip(o,0,255).astype(np.uint8)
def smear(k):
    f=k.astype(np.float32); C,t=ice(k); Y,X=np.mgrid[0:f.shape[0],0:f.shape[1]]; L=f[...,:3].max(-1); s=L-f[...,:3].min(-1); m=nd.gaussian_filter(((X<262)&(Y<150)&(L>150)&(s<60)).astype(np.float32),1.2)[...,None]; o=f.copy(); o[...,:3]=f[...,:3]*(1-m)+C*m; return np.clip(o,0,255).astype(np.uint8)
def clean(st,i):
    k=key(st,i)
    if st=='ulti' and i in(31,32): k=smear(k)
    if st=='atk' and i in range(36,58): k=trail(k,st,i)
    if st in OUTSW and i in OUTSW[st] and f'{st}{i}' in H: k=erase(k,st,i)
    return k
if __name__=='__main__':
    L=[('atk',i) for i in (44,46,48,58)]+[('ulti',i) for i in (24,28,30,32,38,40,42,48,56,66,82,90)]; S=Image.new('RGB',(4*495,4*400))
    for j,(s,i) in enumerate(L):
        k=Image.fromarray(clean(s,i)).crop((10,20,710,420)); 
        b=Image.new('RGBA',k.size,(120,104,96,255)); b.alpha_composite(k); S.paste(b.convert('RGB').resize((495,283)).crop((0,0,495,283)),(j%4*495,j//4*400)); z=Image.fromarray(clean(s,i)).crop((400,170,580,290)); b=Image.new('RGBA',z.size,(120,104,96,255)); b.alpha_composite(z); S.paste(b.convert('RGB').resize((175,117)),(j%4*495,j//4*400+283))
    S.save('clean.jpg',quality=90)
