import sys;sys.path.insert(0,'/tmp/ha')
from lib import *
import hashlib,io,json
from pathlib import Path
rng=np.random.default_rng(7)
OUT=Path('/tmp/ha/vfx');OUT.mkdir(exist_ok=True)
CX,CY=490,358; R=330
def premul(k): f=k.astype(np.float32); f[...,:3]*=f[...,3:]/255; return f
def unpre(f): a=np.clip(f[...,3:],0,255); return np.dstack([np.clip(f[...,:3]/np.maximum(a,1)*255,0,255),a]).astype(np.uint8)
def X(i):
    k=glow(clean(key('ulti2',i)),box=np.ones((720,1280),np.float32)); p=np.zeros((2*R,2*R,4),np.uint8); y0,x0=CY-R,CX-R
    p[:]=k[max(0,y0):y0+2*R,max(0,x0):x0+2*R]
    pp=premul(p); q=pp[::-1,::-1]; yy,xx=np.mgrid[0:2*R,0:2*R].astype(np.float32); X_,Y_=xx-R,yy-R
    z=np.clip((X_-95)/70,0,1)*np.clip((Y_+30)/40,0,1); z2=np.clip((X_-150)/60,0,1)*np.clip((30-Y_)/40,0,1) # hai cánh phải lấy đối xứng tâm, trộn mềm
    pp=pp*(1-z[...,None])+q*z[...,None]
    d1=np.abs(X_*.547-Y_*.837); d2=np.abs(X_*.547+Y_*.837); d=np.minimum(d1,d2); band=np.clip((92-d)/60,0,1); r=np.hypot(X_,Y_); pp*=(band*np.clip((345-r)/50,0,1))[...,None]
    return pp
def rs(p,w,h): return np.dstack([np.asarray(Image.fromarray(p[...,c].astype(np.float32)).resize((w,h),Image.LANCZOS)) for c in range(4)])
def over(a,b): return b+a*(1-np.clip(b[...,3:],0,255)/255)
def pale(im):
    """lõi gần trắng của vệt chém ngả hồng bạc, để cả chữ X không thành một nháy trắng"""
    f=im.astype(np.float32); m=f[...,:3].min(-1); k=np.clip((m-110)/90,0,1)[...,None]; t=np.array([226,176,170],np.float32); f[...,:3]=f[...,:3]*(1-.62*k)+t*.62*k; return f.astype(np.uint8)
def save(name,cells,cols,fms,pivot,foot,note):
    h,w=cells[0].shape[:2]; rows=-(-len(cells)//cols); sh=np.zeros((h*rows,w*cols,4),np.uint8)
    for i,c in enumerate(cells): sh[i//cols*h:(i//cols+1)*h,i%cols*w:(i%cols+1)*w]=unpre(c)
    if name in('vfx-ult-x','vfx-ult-burst','vfx-ult-cut'): sh=pale(sh)
    sh[sh[...,3]<4]=0; bio=io.BytesIO(); Image.fromarray(sh).save(bio,'WEBP',quality=88,alpha_quality=95,method=5); d=bio.getvalue(); s=hashlib.sha256(d).hexdigest(); fn=f'{name}-{s[:8]}.webp'
    for o in OUT.glob(name+'-*.webp'): o.unlink()
    (OUT/fn).write_bytes(d); bg=Image.new('RGBA',(w*cols,h*rows),(92,96,120,255)); bg.alpha_composite(Image.fromarray(sh)); bg.convert('RGB').save(f'/tmp/ha/v_{name}.jpg',quality=88)
    wh=(sh[...,3]>200)&(sh[...,:3].min(-1)>236); print(name,fn,len(d)//1024,'KB',sh.shape,'%.1f MiB'%(sh.size/2**20),'trang',round(float(wh.mean()),5))
    return dict(file=fn,frames=len(cells),cols=cols,rows=rows,cellW=w,cellH=h,atlasWidth=w*cols,atlasHeight=h*rows,frameMs=fms,blend='source-over',pivot=pivot,foot=foot,role=note,sha256=s,bytes=len(d),keying='khoá màu hiệu tuyến tính trên nền xanh, quầng đỏ gỡ ám xanh, sáng nhất 232')
P={}
xs={i:X(i) for i in (52,53,54,55,56,57,58,60,62,64,66,69,72,75)}
w,h=460,370
def cut(p,w=w,h=h): return rs(p[R-242:R+242,R-300:R+300],w,h)
P['vfx-ult-x']=save('vfx-ult-x',[cut(xs[i]) for i in (52,53,54,55,56,56,57,56)],4,60,w/2,h/2,'chữ X khổng lồ treo trên mục tiêu; khung 4-7 là lúc giữ')
P['vfx-basic']=save('vfx-basic',[cut(xs[i],300,242) for i in (52,53,54,55,57,60,62,66)],8,55,150,121,'vệt chém X bạc viền đỏ tại mục tiêu')
# một nhát: lấy cánh chéo UL-LR, xoay ngang
ang=np.degrees(np.arctan2(168,260))
def stroke(p):
    im=np.dstack([np.asarray(Image.fromarray(p[...,c].astype(np.float32)).rotate(ang,Image.BICUBIC)) for c in range(4)]); yy=np.abs(np.arange(2*R)-R)[:,None]
    im=im*np.clip((44-yy)/26,0,1)[...,None]; L=im[:,R-318:R-48]; Q=L[::-1,::-1]; O=70; w=np.linspace(1,0,O)[None,:,None]; full=np.concatenate([L[:,:-O],L[:,-O:]*w+Q[:,:O]*(1-w),Q[:,O:]],1) # một cánh rồi đối xứng, trộn mềm ở giữa
    return rs(full[R-48:R+48],480,84)
P['vfx-ult-cut']=save('vfx-ult-cut',[stroke(xs[i]) for i in (53,54,55,56,57,57)],2,60,240,42,'một nhát chém treo trên mục tiêu')
# cụm khói thật cắt từ ulti1, mép tròn mềm, dùng làm hạt khói
puffs=[]
for i in (45,47,49,51,53,55):
    k=premul(clean(key('ulti1',i))); a=k[448:668,24:250]; h0,w0=a.shape[:2]; Y,X_=np.mgrid[0:h0,0:w0]; a=a*np.clip((1-np.hypot((X_-w0/2)/(w0/2),(Y-h0/2)/(h0/2)))/.35,0,1)[...,None]; puffs.append(a)
def put(f,p,cx,cy,sz,ang_,al):
    if al<=.01: return
    n=max(6,int(sz)); im=np.dstack([np.asarray(Image.fromarray(p[...,c].astype(np.float32)).resize((n,n),Image.BILINEAR).rotate(ang_,Image.BILINEAR)) for c in range(4)])*al
    y0,x0=int(cy-n/2),int(cx-n/2); H,W=f.shape[:2]; a0,b0=max(0,-y0),max(0,-x0); a1,b1=min(n,H-y0),min(n,W-x0)
    if a1>a0 and b1>b0: S=(slice(y0+a0,y0+a1),slice(x0+b0,x0+b1)); f[S]=over(f[S],im[a0:a1,b0:b1])
def rim(f,k):
    al=np.clip(f[...,3]/255,0,1); r=al*(1-al)*4*k; f[...,0]+=r*96; f[...,2]+=r*10; f[...,:3]=np.minimum(f[...,:3],np.clip(f[...,3:],0,255)); return f
yy,xx=np.mgrid[0:2*R,0:2*R].astype(np.float32); M=150
u_=rng.uniform(-300,300,M); arm=rng.integers(0,2,M); jit=rng.normal(0,16,M); seeds=np.stack([R+u_*.837-(-1)**arm*jit*.547,R+(-1)**arm*u_*.547+jit*.837],1)
rot_=np.where(arm==0,1,-1)*.579; dx,dy=xx[...,None]-seeds[:,0],yy[...,None]-seeds[:,1]
al_=dx*np.cos(rot_)+dy*np.sin(rot_); ac=-dx*np.sin(rot_)+dy*np.cos(rot_); lab=np.argmin((al_*.55)**2+(ac*1.5)**2,-1); del dx,dy,al_,ac
src=xs[53]*.8+xs[55]*.2; N=14; cells=[]; vel=seeds-R; ln=np.hypot(vel[:,0],vel[:,1])+1; nrm=np.stack([-np.sin(rot_),np.cos(rot_)],1)*rng.choice([-1,1],M)[:,None]
vel=vel/ln[:,None]*rng.uniform(40,170,M)[:,None]+nrm*rng.uniform(30,190,M)[:,None]; rot=rng.uniform(-200,200,M)
mot=np.stack([rng.uniform(0,2*np.pi,150),rng.uniform(120,330,150),rng.uniform(1.6,5,150)],1)
pf=[(rng.uniform(0,2*np.pi),rng.uniform(20,190),rng.uniform(130,260),rng.uniform(0,360),int(rng.integers(0,6))) for _ in range(20)]
for t in range(N):
    u=t/(N-1); e=1-(1-u)**2.6; f=np.zeros((2*R,2*R,4),np.float32)
    for th,rr,sz,an,pi in pf: put(f,puffs[pi],R+np.cos(th)*rr*(.35+.95*e),R+np.sin(th)*rr*.8*(.35+.95*e)-40*u,sz*(.55+.75*e),an+50*u,min(1,t/1.6)*np.clip((1.02-u)/.6,0,1)*.85)
    f=rim(f,.30)
    if t==0: f=over(f,xs[53])
    else:
        f=over(f,xs[53+min(2,t)]*max(0,.55-.28*t))
        for j in range(M):
            m=lab==j
            if src[m,3].sum()<6000: continue
            ys,xq=np.where(m); y0,y1,x0,x1=ys.min(),ys.max()+1,xq.min(),xq.max()+1; pc=src[y0:y1,x0:x1]*m[y0:y1,x0:x1,None]; L=max(pc.shape[:2])+10; bx=np.zeros((L,L,4),np.float32); a,b=(L-pc.shape[0])//2,(L-pc.shape[1])//2; bx[a:a+pc.shape[0],b:b+pc.shape[1]]=pc
            put(f,bx,(x0+x1)/2+vel[j,0]*e,(y0+y1)/2+vel[j,1]*e+70*u*u,L*max(.15,1.05-.75*u),rot[j]*e,float(np.clip((1.05-u)/.5,0,1)))
        dr=np.zeros((2*R,2*R),np.float32)
        for th,v,r in mot:
            px,py=R+np.cos(th)*v*e,R+np.sin(th)*v*.8*e+70*u*u; rr=r*(1-.6*u); X0,Y0=int(px),int(py)
            if 8<X0<2*R-8 and 8<Y0<2*R-8: S=(slice(Y0-7,Y0+8),slice(X0-7,X0+8)); dr[S]=np.maximum(dr[S],np.exp(-((xx[S]-px)**2+(yy[S]-py)**2)/(2*rr)))
        dr*=np.clip((1.02-u)/.5,0,1); f=over(f,np.dstack([dr*205,dr*22,dr*34,dr*255]))
    f*=np.clip((R-6-np.hypot(xx-R,yy-R))/50,0,1)[...,None]; cells.append(rs(f,360,360))
P['vfx-ult-burst']=save('vfx-ult-burst',cells,7,52,180,180,'mọi dấu chém cùng vỡ: mảnh X bay ra, máu và khói đen đỏ')
sc=[]; ps=[(rng.normal(0,48),rng.uniform(0,300),rng.uniform(110,215),rng.uniform(0,360),int(rng.integers(0,6)),rng.uniform(0,.22)) for _ in range(34)]
for t in range(12):
    u=t/11; f=np.zeros((420,340,4),np.float32)
    for dx,hy,sz,an,pi,dl in ps:
        v=np.clip((u-dl*.5)/(1-dl*.5),0,1); put(f,puffs[pi],170+dx*(.7+1.0*v),385-hy-34*v,sz*(.62+.55*v),an+70*v,float(min(1,(v*11+.7)/2.2)*np.clip((1.0-v)/.62,0,1)))
    Y=np.arange(420)[:,None,None]; f*=np.clip((412-Y)/22,0,1)*np.clip(Y/24,0,1); X_=np.arange(340)[None,:,None]; f*=np.clip(np.minimum(X_,339-X_)/30,0,1); sc.append(rs(rim(f,.26),272,336))
P['vfx-ult-smoke']=save('vfx-ult-smoke',sc,6,36,136,320,'khói đen đỏ khi tan biến và hiện ra')
json.dump(P,open('/tmp/ha/vfx/clips.json','w'),ensure_ascii=False,indent=1)
