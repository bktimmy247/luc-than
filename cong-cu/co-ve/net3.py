from net import *
import net
from concurrent.futures import ThreadPoolExecutor
LUA=['#24040a','#6e0c10','#c81e08','#fb5608','#ff9a1c','#ffd873']
MUC=['#050204','#12060a','#2a0a0c','#5a120c','#c03a0a','#ff9a30']
def ramp(h,th,cols):
    xs=[0]+[ (a+b)/2 for a,b in zip(th[:-1],th[1:])]+[min(1.2,th[-1]+.12)]; xs=[th[0]-.12]+[(a+b)/2 for a,b in zip(th[:-1],th[1:])]+[th[-1]+.12]; C=np.array([hx(c) for c in cols]); return np.stack([np.interp(h,xs,C[:,k]) for k in range(3)],-1).astype(np.float32)
def son(h,th,cols=LUA,m=.5,tex=None,soft=1.0):
    c=cel(h,th,cols,soft)*(1-m)+ramp(h,th,cols)*m
    if tex is not None: c=np.clip(c*(1+.34*(tex[...,None]-.5)),0,255)
    return c
class Khung:
    def __init__(s): s.c=np.zeros((HB*K,WB*K,3),np.float32); s.a=np.zeros((HB*K,WB*K),np.float32)      # nhân sẵn alpha
    def dat(s,c,a,box,k=1.0):
        y0,y1,x0,x1=box; a=np.clip(a*k,0,1); s.c[y0:y1,x0:x1]=s.c[y0:y1,x0:x1]*(1-a[...,None])+c*a[...,None]; s.a[y0:y1,x0:x1]=s.a[y0:y1,x0:x1]*(1-a)+a; return s
    def ra(s): return np.dstack([s.c/np.maximum(s.a,1e-3)[...,None],s.a*255])
def hop(x0,y0,x1,y1): return (max(0,int((y0+B)*K)),min(HB*K,int((y1+B)*K)),max(0,int((x0+B)*K)),min(WB*K,int((x1+B)*K)))
def nchem(F,path,W,seed,pw=(.55,.35),fray=.9,side=1,cols=LUA,th=(.16,.34,.52,.72,.90),slit=.28,k=1.0,rag=.14,rim=.42,dim=0.0,both=0,mask=None,m=.5):
    P,Ln=bez(path); w0=W*1.35+4; bx=hop(P[:,0].min()-w0,P[:,1].min()-w0,P[:,0].max()+w0,P[:,1].max()+w0); y0,y1,x0,x1=bx
    if y1-y0<4 or x1-x0<4: return
    yy_,xx_=np.mgrid[2*y0:2*y1,2*x0:2*x1].astype(np.float32); x=(xx_+.5)/(2*K)-.5/K-B; y=(yy_+.5)/(2*K)-.5/K-B; T=np.gradient(P,axis=0); T=nd.gaussian_filter1d(T,14,axis=0,mode='nearest'); T/=np.linalg.norm(T,axis=1)[:,None]+1e-6; q=np.stack([x.ravel(),y.ravel()],1); d,i=cKDTree(P).query(q,distance_upper_bound=w0*1.1); bad=i>=NP; i=np.where(bad,0,i); e=q-P[i]; t=T[i]; al=(e*t).sum(1); out=bad|((i==0)&(al<0))|((i==NP-1)&(al>0))
    st_=Ln/(NP-1); z=np.clip(i+al/st_,0,NP-1)
    for _ in range(2):
        j0=np.minimum(z.astype(int),NP-2); fz=(z-j0)[:,None]; Pc=P[j0]*(1-fz)+P[j0+1]*fz; t=T[j0]*(1-fz)+T[j0+1]*fz; e=q-Pc; al=(e*t).sum(1); z=np.clip(z+al/st_,0,NP-1)
    d=(e[:,0]*t[:,1]-e[:,1]*t[:,0])*side; u=z/(NP-1)
    sh=x.shape; u=u.reshape(sh).astype(np.float32); d=d.reshape(sh).astype(np.float32); out=out.reshape(sh)
    a,b=pw; um=a/(a+b); w=(np.clip(u,1e-4,1)**a*np.clip(1-u,1e-4,1)**b)/(um**a*(1-um)**b)*W; w=np.where(out,0,w)
    U=u*Ln/60; dv=d+(fbm(U*.9,d*0+3,seed+1,3)-.5)*rag*W*np.clip(w/W*1.4,0,1); v=dv/np.maximum(w,.05); v=np.clip(v,-3,3)
    kv=max(1.6,W/11); s1=fbm(U*.5+v*.25,v*kv,seed+2,4,.62); s2=fbm(U*.7,v*kv*2.4,seed+3,3,.6); s3=fbm(U*.40,v*kv*.8,seed+4,3)
    lo=-1+fray*2.1*np.clip(s1-.34,0,1)*(1+.5*(1-u))+fray*.9*np.clip(s2-.52,0,1); hi=1-(fray*.9*np.clip(s1-.40,0,1)+.5*fray*np.clip(s2-.5,0,1) if both else fray*.10*s2)
    ff=np.minimum(v-lo,hi-v); al=aa(ff,0)*np.clip((w-.25)*2,0,1); edge=np.clip((v-lo)/np.maximum(hi-lo,.05),0,1)
    if both: edge=1-np.abs(edge*2-1)*.9
    g1=aa(s3+.10*(edge<.65),1-slit)*(edge<.88); al=al*(1-g1*.95)
    h=edge*.70+.75*(s1-.5)+.42*(s2-.5)+.14-dim
    h=h+rim*np.exp(-((edge-.93)/.06)**2)-.50*np.exp(-((edge-.72+.30*(s3-.5))/.05)**2)*(s1>.44)
    c=son(h,th,cols,m,s2); al=al if mask is None else al*mask(x,y)
    al=al.astype(np.float32); p2=lambda q:cv2.resize(q,(x1-x0,y1-y0),interpolation=cv2.INTER_AREA); A_=p2(al); C_=p2(c*al[...,None])/np.maximum(A_,1e-3)[...,None]; F.dat(np.where(A_[...,None]>1e-3,C_,0),A_,bx,k)
def dai(F,path,W,seed,n=9,**o):
    """một cú quét: nền đỏ sẫm rộng + dải chính + sợi mảnh chạy song song hai bên"""
    R=np.random.RandomState(seed); P=np.array(path,float); C=P.mean(0); mk=o.get('mask'); sd=o.get('side',1)
    q=C+(P-C)*(1-.10*W/40); nchem(F,q,W*1.05,seed+50,fray=1.25,side=sd,dim=.40,slit=.34,rim=.1,k=.92,mask=mk,pw=o.get('pw',(.55,.35)))
    nchem(F,P,W*.86,seed,**o)
    for i in range(n):
        s=1+R.uniform(-.24,.16); p=C+(P-C)*s+R.uniform(-5,5,2); i0=R.randint(0,max(1,len(p)-3)); p=p[i0:i0+R.randint(3,len(p)+1)]
        nchem(F,p,R.uniform(1.0,3.8),seed+100+i,fray=.5,side=sd,slit=.12,dim=R.uniform(-.25,.15),mask=mk,both=1,pw=(.8,.6))
def kim(F,p0,p1,W,col='#070203',hot=None,pk=.45,k=1.0,hw=.36,sd=1):
    p0,p1=np.array(p0,float),np.array(p1,float); L=np.hypot(*(p1-p0)); t=(p1-p0)/L; m=np.minimum(p0,p1)-W-3; M=np.maximum(p0,p1)+W+3; bx=hop(m[0],m[1],M[0],M[1]); y0,y1,x0,x1=bx; x,y=X[y0:y1,x0:x1],Y[y0:y1,x0:x1]
    u=((x-p0[0])*t[0]+(y-p0[1])*t[1])/L; d=-(x-p0[0])*t[1]+(y-p0[1])*t[0]; ins=(u>0)&(u<1); w=np.where(ins,np.where(u<pk,np.clip(u/pk,0,1),np.clip((1-u)/(1-pk),0,1))**1.1,0)*W; a=np.clip((w-np.abs(d))*K+.5,0,1)*(w>.05); c=np.zeros(x.shape+(3,),np.float32)+hx(col)
    if hot: e=np.clip((d*sd-w*(1-2*hw))*K+.5,0,1)[...,None]; c=c*(1-e)+hx(hot)*e
    F.dat(c,a,bx,k)
FULL=(0,HB*K,0,WB*K)
def bung(F,cx,cy,R,seed,a0=-90,sp=60,n=9,squ=1.0,cols=LUA,th=(.10,.26,.44,.64,.84),hole=.5,lean=0,k=1.0,dim=0,rag=.62,m=.5,sty=1.0,hh=2.6):
    x=X-cx; y=(Y-cy)/squ; r=np.hypot(x,y)+1e-3; a=np.degrees(np.arctan2(y,x))-a0; a=(a+180)%360-180; q=(a+lean*(r/R)**1.4)/sp; rr=r/R
    wv=fbm(q*3+seed,rr*2.4,seed+5,3)-.5; st=fbm(q*n*2.6+wv*2,rr*1.3,seed+6,4,.62); st2=fbm(q*n*6+wv*3,rr*2.0,seed+7,3)
    rs=np.random.RandomState(seed+77); ph=rs.uniform(-.5,.5,64); uq=q*n*.5+wv*1.1*sty; i=np.floor(uq); f=uq-i; H=rs.uniform(.45,1.0,256)
    # mỗi lưỡi: đỉnh nhọn, thung lũng tròn, cao thấp khác nhau
    ii=(i.astype(int)%256); hA=H[ii]; hB=H[(ii+1)%256]; dA,dB=f,1-f; env=np.clip(1-np.abs(q)**2.2,0,1)
    top=np.maximum(hA*np.clip(1-dA**.52*rag*1.5,0,1),hB*np.clip(1-dB**.52*rag*1.5,0,1))*(.45+.55*env)
    Fd=top-rr+.10*(st-.5)*(rr>.1); al=aa(Fd,0)*(env>0)
    h1,_,_=voro(uq*1.35+wv*1.2+9,np.log(rr+.10)*hh,seed+2,.95); ho=aa(-h1,-(.34*hole*np.clip((rr-.14)*2.4,0,1))); al*=1-ho*.96
    t=np.clip(Fd*1.5,0,1)**.75*.46+.62*(h1-.42)+.50*(st-.5)+.26*(st2-.5)+.40*np.exp(-rr*3.0)+.20-dim+.28*np.exp(-(Fd/.022)**2)*(st>.52)
    F.dat(son(t,th,cols,m,st2),al,FULL,k); return Fd
def vung(F,cx,cy,rx,ry,seed,cols=LUA,th=(.12,.30,.50,.68,.86),swirl=1.6,sc=1.0,cov=1.0,dim=0,k=1.0,lo=0,m=.35):
    x=(X-cx)/rx; y=(Y-cy)/ry; r=np.hypot(x,y); a=np.arctan2(y,x)+swirl*np.log(r+.25); w1=fbm(x*2.4+5,y*2.4,seed,4)-.5; w2=fbm(x*2.4,y*2.4+9,seed+1,4)-.5
    pu=np.cos(a)*r+w1*.55; pv=np.sin(a)*r+w2*.55; f1,f2,_=voro(pu*4.2/sc,pv*4.2/sc,seed+2); f1=cv2.GaussianBlur(f1,(0,0),2.6*K); g1,_,_=voro(pu*8.5/sc+w1*2,pv*8.5/sc+w2*2,seed+3)
    E=(1-r)*1.15*cov+(w1+w2)*1.1; body=aa(E+.55*(f1-.42),.02); tone=.16+.62*np.clip(E,0,.8)+1.15*(f1-.46)+.45*(g1-.42)-dim; al=body*(.25+.75*aa(tone,lo,3)); F.dat(son(tone,th,cols,m),al,FULL,k); return tone
def giot(F,n,seed,cx,cy,R0,ang,spr,L=(6,26),W=(1.2,4),sq=1.0,cols=('#f4500a','#ffb040'),grav=0):
    R=np.random.RandomState(seed)
    for _ in range(n):
        g=ang+R.normal(0,spr); r=R.uniform(*R0); x=cx+math.cos(math.radians(g))*r; y=cy+math.sin(math.radians(g))*r*sq; l=R.uniform(*L); w=R.uniform(*W)*min(1,l/14); gg=g+grav*r/100
        bx=hop(x-l,y-l,x+l,y+l); y0,y1,x0,x1=bx
        if y1-y0<2 or x1-x0<2: continue
        xs,ys=X[y0:y1,x0:x1]-x,Y[y0:y1,x0:x1]-y; c,s=math.cos(math.radians(gg)),math.sin(math.radians(gg)); u=(xs*c+ys*s)/l+.5; d=-xs*s+ys*c; ww=np.where((u>0)&(u<1),np.clip(u,0,1)**.9*np.clip(1-u,0,1)**.3*1.75,0)*w; a=np.clip((ww-np.abs(d))*K+.5,0,1)*(ww>0); a2=np.clip((ww*.5-np.abs(d+w*.15))*K+.5,0,1)[...,None]; F.dat(hx(cols[0])*(1-a2)+hx(cols[1])*a2,a,bx)
def cot(F,x0,x1,y0,seed,k=.9,cols=LUA,th=(.14,.32,.52,.74,.94)):
    """cột lửa mềm phía sau: vệt dọc, mép trái phải sắc, tan dần lên trên"""
    c=(x0+x1)/2; w=(x1-x0)/2; fl=1+.22*np.clip((Y-y0)/-400,0,2); v=(X-c)/(w*fl); wv=fbm(v*1.5,Y/210,seed,3)-.5; s1=fbm(v*4+wv*1.5,Y/260,seed+1,4,.6); s2=fbm(v*13+wv*3,Y/190,seed+2,3); s3,_,_=voro(v*2.6+wv*1.6,Y/150+wv,seed+3)
    e=1-np.abs(v)+(s1-.5)*.36; al=aa(e,0)*ss(y0+10,y0-60,Y); t=.36+.55*(s1-.5)+.30*(s2-.5)+.62*(s3-.42)+.22*ss(-40,700,Y)-.10*np.abs(v); F.dat(son(t,th,cols,.72,s2),al*(.62+.38*aa(t,.30,6)),FULL,k)
def san(F,cx,cy,rx,ry,col,k):
    r=np.hypot((X-cx)/rx,(Y-cy)/ry); a=np.clip(1-r,0,1)**1.4; F.dat(np.zeros(X.shape+(3,),np.float32)+hx(col),a,FULL,k)
def quang(l,g=1.0,rs=(4,14,44),ws=(.22,.26,.34),tint=(1,.50,.20),lo=90):
    A=l[...,:3]*(l[...,3:]/255); lu=np.clip((A.max(-1,keepdims=True)-lo)/165,0,1)*np.clip(l[...,3:]/255,0,1); s=cv2.resize(A*lu,None,fx=.25,fy=.25,interpolation=cv2.INTER_AREA); o=0
    for r,w in zip(rs,ws): o=o+w*cv2.GaussianBlur(s,(0,0),r*K/4)
    o=np.clip(cv2.resize(o,(WB*K,HB*K),interpolation=cv2.INTER_CUBIC),0,None)*np.array(tint,np.float32)*g; m=np.maximum(o.max(-1),1e-3); return np.dstack([np.clip(o/m[...,None]*255,0,255),np.clip(m,0,235)])
def comp(bg,l,k=1): a=l[...,3:]/255*k; return bg*(1-a)+l[...,:3]*a
def add(bg,l,k=1): return np.clip(bg+l[...,:3]*(l[...,3:]/255)*k,0,255)
def save(f,im): cv2.imwrite(f,np.clip(im[...,:3],0,255).astype(np.uint8)[...,::-1])
def ngon(F,xc,w,yb,H,seed,n=5,cols=LUA,th=(.10,.26,.44,.64,.84),dim=0,k=1.0,hole=.6,lean=0,m=.45,curl=1.0,base=.0,pt=.55,mask=None,tron=0):
    """rèm lửa: mỗi lưỡi một đỉnh nhọn uốn cong, thung lũng tròn, khoét lỗ giọt, giọt rời ở ngọn"""
    h=(yb-Y)/H; hp=np.clip(h,0,1.4); wv=fbm(X/w*1.6+seed,hp*1.7,seed+5,3)-.5; wb=fbm(X/w*3.2+seed*2,hp*3.2,seed+8,3)-.5
    v=(X-xc)/w-lean*hp**1.5+curl*(.55*wv+.22*wb)*hp**.8*1.2; q=v; env=np.clip(1-np.abs(q)**2.6,0,1); uq=(q+1)*n*.5; rs=np.random.RandomState(seed+3); Hs=rs.uniform(.50,1.0,64); i=np.floor(uq); f=uq-i; ii=i.astype(int)%64; hA=Hs[ii]; hB=Hs[(ii+1)%64]
    top=np.maximum(hA*np.clip(1-(f*1.55)**pt,0,1),hB*np.clip(1-((1-f)*1.55)**pt,0,1))*env**.6+.16*env
    st=fbm(q*n*1.6+wv*3,hp*2.4,seed+6,4,.6); st2=fbm(q*n*4+wv*5,hp*5,seed+7,3)
    G=top-hp+.07*(st-.5); h1,_,_=voro(uq*1.15+wv*1.6+7,h*H/(w*2/n)*.62,seed+2,.95); al=aa(G,0)*(env>0)*(h>-base); ho=aa(-h1,-(.33*hole*np.clip((hp-.10)*3.5,0,1))); al*=1-ho*.97
    al*=ss(0,.05,h) if not tron else ss(-.02,.10,h-.10*np.abs(q)**2+.16*(st-.5))
    t=np.clip(G*2.0,0,1)**.7*.50+.62*(h1-.42)+.42*(st-.5)+.22*(st2-.5)+.16-dim+.22*np.exp(-(G/.03)**2)*(st>.5)
    F.dat(son(t,th,cols,m,st2),al if mask is None else al*mask,FULL,k)
KHOI=['#060307','#170a16','#2c1226','#4d1a28','#8a2c1a','#e0641a']
def khoi(F,cx,cy,rx,ry,seed,k=.9,sc=1.0,dim=0,cols=KHOI,rise=.6):
    """khói mực: cuộn tròn chồng lớp, mép cháy đỏ"""
    x=(X-cx)/rx; y=(Y-cy)/ry; w1=fbm(x*1.8+seed,y*1.8,seed+4,4)-.5; w2=fbm(x*1.8,y*1.8+seed,seed+5,4)-.5; f1,f2,_=voro((x+w1*.9)*2.6/sc,(y+w2*.9)*2.6/sc,seed); g1,_,_=voro((x+w1*1.2)*5.4/sc,(y+w2*1.2)*5.4/sc,seed+1); r=np.hypot(x,y); E=(1-r)+(w1+w2)*.9+.42*(.42-f1); al=ss(.0,.10,E); sh=.40+.75*(.5-f1)+.35*(.42-g1)-.30*(y)-.20-dim+.55*np.exp(-(E/.07)**2)*(w1>-.05); F.dat(son(sh,(.10,.28,.46,.66,.86),cols,.42),al,FULL,k)
def tan(F,n,seed,x0,x1,y0,y1,s=(.8,2.6),cols=('#ff7a1c','#ffc860')):
    R=np.random.RandomState(seed); giotL=[]
    for _ in range(n):
        x,y=R.uniform(x0,x1),R.uniform(y0,y1)**1.0; giot(F,1,R.randint(1<<30),x,y,(0,1),-90,22,L=(3,11),W=s,cols=cols)
def tua(F,path,W,n,seed,side=-1,L=(40,95),out=1,mask=None,u=(.15,.85),dim=0):
    """lưỡi lửa bật khỏi mép ngoài của cú quét, cong theo chiều vung"""
    P,Ln=bez(path); T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]+1e-6; N=np.stack([T[:,1],-T[:,0]],1)*side; R=np.random.RandomState(seed)
    for j in range(n):
        i=int(R.uniform(*u)*(NP-1)); l=R.uniform(*L); s=out if R.rand()<.75 else -out*.6; p=P[i]+N[i]*W*.62*s; t,nn=T[i],N[i]*s; c=R.uniform(.35,.8)
        q=[p-t*l*.35-nn*4,p+t*l*.15+nn*l*.06*c,p+t*l*.55+nn*l*.30*c,p+t*l*.85+nn*l*.72*c]; nchem(F,q,R.uniform(5,12)*l/70,seed+300+j,fray=.8,side=side*s,both=0,dim=dim+R.uniform(-.1,.12),pw=(.7,.95),mask=mask,slit=.16)
