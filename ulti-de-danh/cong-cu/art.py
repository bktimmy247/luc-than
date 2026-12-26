import sys;sys.path.insert(0,'/tmp/ha')
from concept import *
import hashlib,io
from concurrent.futures import ProcessPoolExecutor
from build import SC,FT
O='/tmp/ha/st/out/';__import__('os').makedirs(O,exist_ok=True)
Z=.7;CW,CH,FOOTY=480,440,408
F=[('idle',20,0),('ulti1',12,0),('ulti1',28,0),('ulti1',30,0),('ulti1',32,1),('ulti1',33,1),('ulti1',38,1),('ulti1',46,1),('ulti1',50,1),('ulti2',25,1),('ulti2',27,1),('ulti2',29,1),('ulti2',30,1),('ulti2',31,1),('ulti2',32,1),
 ('atk',44,1),('atk',46,1),('atk',48,1),('atk',50,1),('atk',52,1),('atk',55,1),('ulti2',48,1),('ulti2',50,1),('ulti2',55,2),('ulti2',57,2),('ulti2',59,1),('ulti2',61,1),('ulti2',63,1),('ulti2',66,1),('ulti2',70,1)]
def cell(a):
    n,i,so=a; k=glow(clean(key(n,i))); ax=A[n][i]
    if so==2: k=k.copy(); k[:,:int(ax-165)]=0
    if so:
        m=k[...,3]>200; l,c=nd.label(nd.binary_opening(m,iterations=1)); s=nd.sum(m,l,range(1,c+1)); keep=nd.binary_dilation(l==1+int(np.argmax(s)),iterations=4); k=k.copy(); k[~keep]=0
    s=.6*SC[n]*Z; w,h=round(CW*Z),round(CH*Z); g=k.astype(np.float32); g[...,:3]*=g[...,3:]/255; x0=ax-CW*Z/2/s; y0=FT[n]-FOOTY*Z/s; P=1400
    im=[np.asarray(Image.fromarray(np.pad(g[...,c],P)).resize((w,h),Image.LANCZOS,box=(x0+P,y0+P,x0+P+w/s,y0+P+h/s))) for c in range(4)]
    al=np.clip(im[3],0,255); rgb=[np.clip(c/np.maximum(al,1)*255,0,255) for c in im[:3]]; X=np.arange(w); al=al*np.clip(np.minimum(X,w-1-X)/8,0,1); o=np.dstack(rgb+[al]).astype(np.uint8); o[o[...,3]<4]=0
    e=(o[:,:3,3]>60).sum()+(o[:,-3:,3]>60).sum(); return o
def shade(o):
    k=o.astype(np.float32).copy(); L=k[...,:3].mean(-1)/255; a=k[...,3]/255; e=nd.gaussian_filter((a>.5).astype(np.float32),3); rim=np.clip((1-e)*2.2,0,1)*(a>.4)
    for c,(d,r) in enumerate(((58,214),(5,34),(12,44))): k[...,c]=d*(.3+2.0*L)*(1-rim)+r*rim
    return np.clip(k,0,255).astype(np.uint8)
C={}
def save(name,cells,cols,fms,pivot,foot,q=88):
    h,w=cells[0].shape[:2]; rows=-(-len(cells)//cols); sh=Image.new('RGBA',(w*cols,h*rows))
    for i,c in enumerate(cells): sh.paste(Image.fromarray(c),(i%cols*w,i//cols*h))
    b=io.BytesIO(); sh.save(b,'WEBP',quality=q,alpha_quality=95,method=4); d=b.getvalue(); fn=f'{name}-{hashlib.sha256(d).hexdigest()[:8]}.webp'; open(O+fn,'wb').write(d)
    a=np.asarray(sh); print(name,fn,len(d)//1024,'KB',sh.size,'%.1f MiB'%(sh.width*sh.height*4/2**20),'gần trắng',round(float(((a[...,3]>200)&(a[...,:3].min(-1)>225)).mean()),4)); C[name]=dict(file=fn,frames=len(cells),cols=cols,rows=rows,cellW=w,cellH=h,atlasWidth=sh.width,atlasHeight=sh.height,frameMs=fms,pivot=pivot,foot=foot)
    bg=Image.new('RGBA',sh.size,(93,97,122,255)); bg.alpha_composite(sh); bg=bg.convert('RGB'); bg.thumbnail((1900,1500)); bg.save(f'/tmp/ha/st/{name}.jpg',quality=86)
def rgba(f): return np.clip(f,0,255).astype(np.uint8)
def moon_():
    n=512; y,x=np.mgrid[0:n,0:n].astype(np.float32); c=n/2; R=150; r=np.hypot(x-c,y-c); rs=np.random.RandomState(9)
    N=sum(nd.zoom(rs.rand(a,a),n/a+.01,order=3)[:n,:n]*w for a,w in((8,.5),(20,.3),(55,.2))); g=np.clip(.55+.55*((x-c)*.5-(y-c)*.85)/R,.12,1.1)*(1-.75*np.clip((.52-N)*5,0,.75))*(.75+.25*np.sqrt(np.clip(1-(r/R)**2,0,1)))
    m=np.clip(R-r,0,2)/2; gl=np.clip(1-(r-R)/(c-R-2),0,1)**2.4*.7*(r>R-2); a=np.maximum(m,gl); f=np.stack([212*g*m+150*(1-m),38*g**1.3*m+10*(1-m),44*g**1.2*m+22*(1-m),a*255],-1); return [rgba(f)]
def crack_():
    W_,H_=900,340; out=[]
    for t in(.35,.7,1,1):
        im=Image.new('RGBA',(W_,H_)); 
        for w,col in((17,(10,2,4,215)),(7,(178,18,30,255)),(2.4,(226,120,120,255))):
            r2=random.Random(5); lay=Image.new('RGBA',(W_,H_)); d=ImageDraw.Draw(lay)
            for k in range(15):
                an=math.tau*k/15+r2.uniform(-.2,.2); x,y=W_/2,H_/2; L=430*r2.uniform(.55,1); N=7
                for j in range(N):
                    a2=an+r2.uniform(-.5,.5); nx,ny=x+L/N*math.cos(a2),y+L/N*math.sin(a2)*.36
                    if j<N*t: d.line([x,y,nx,ny],fill=col,width=max(1,int(w*(1-j/N))))
                    x,y=nx,ny
            im.alpha_composite(lay.filter(ImageFilter.GaussianBlur(.6)))
        out.append(np.asarray(im))
    return out
def cres_():
    n=560; y,x=np.mgrid[0:n,0:n].astype(np.float32); c=n/2; out=[]; R=205
    for u1,u0,i,op in((.35,0,0,1),(.72,0,0,1),(1,.0,0,1),(1,.12,1,1),(1,.3,2,.9),(1,.5,3,.7),(1,.68,4,.45),(1,.82,5,.2)):
        g=np.asarray(tx('vfx-ult-cut',i)).astype(np.float32).copy(); g[...,:3]*=g[...,3:]/255; a0,a1=-150,75
        th=((np.degrees(np.arctan2(y-c,x-c))-a0)%360)/(a1-a0); u=(th-u0)/max(.01,u1-u0); w=95*(.25+1.15*np.clip(th,0,1)); v=(np.hypot(x-c,y-c)-R)/w+.5
        q=[nd.map_coordinates(g[...,k],[v*83,u*479],order=1,cval=0) for k in range(4)]; a=q[3]*op; f=np.stack([q[k]/np.maximum(q[3],1)*255 for k in range(3)]+[a],-1); out.append(rgba(f))
    return out
if __name__=='__main__':
    with ProcessPoolExecutor(4) as ex: cs=list(ex.map(cell,F))
    save('ultimate',cs,6,90,CW*Z/2,FOOTY*Z)
    save('vfx-ult-shade',[shade(cs[i]) for i in(13,8,16,11,17,14)],6,60,CW*Z/2,FOOTY*Z)
    rz=lambda L,w,h:[np.asarray(Image.fromarray(c).resize((w,h),Image.LANCZOS)) for c in L]
    save('vfx-ult-moon',moon_(),1,60,256,256); save('vfx-ult-crack',rz(crack_(),600,228),2,45,300,114); save('vfx-ult-crescent',rz(cres_(),336,336),4,40,168,168)
    import glob as G
    B=__import__('json').load(open('/tmp/ha/st/base.json'))['clips']
    for d in('vfx-ult-x','vfx-ult-burst'):
        h=B[d]; pg=h['pages'][0]; W,H=h['cellW'],h['cellH']; im=np.asarray(Image.open('@REPO@/'+pg['src']).convert('RGBA')).astype(np.float32).copy(); g=im[...,1:3]; k=np.clip((g-70)/150,0,1); im[...,1:3]=g*(1-.42*k); im[...,0]=np.minimum(im[...,0],246); a=rgba(im)
        save(d,[a[i//pg['cols']*H:(i//pg['cols']+1)*H,i%pg['cols']*W:(i%pg['cols']+1)*W] for i in range(h['frames'])],pg['cols'],h['frameMs'],h['pivot'],h['foot'])
    __import__('json').dump(C,open(O+'clips.json','w'),indent=1)
