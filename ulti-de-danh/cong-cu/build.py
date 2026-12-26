import sys,json,datetime;sys.path.insert(0,'/tmp/ha')
from lib import *
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
SC={'idle':1,'hit':1,'falldie':1,'atk':1.10,'ulti1':1.05,'ulti2':1.0,'ulti3':1.0,'run':1.07}
FT={'idle':671,'hit':671,'falldie':671,'atk':668,'ulti1':668,'ulti2':670,'ulti3':671,'run':671}
S0,CELL_H,FOOT=.60,440,408
def hx1(n):
    o=[];foot=footline(n)
    for i in range(96):
        k=key(n,i); mx=k[...,:3].max(-1); b=body(k); t=(k[...,3]>240)&(mx>25)&(mx<105)&b; m=np.zeros_like(t); m[int(foot-330):int(foot-190)]=1
        x=np.where(t&m)[1]; o.append(float(np.median(x)) if len(x) else np.nan)
    return n,o
def anchors():
    p=Path('/tmp/ha/hx.json')
    if p.exists(): return json.loads(p.read_text())
    with ProcessPoolExecutor(4) as ex: d=dict(ex.map(hx1,list(SC)))
    for n,o in d.items():
        a=np.array(o); a=np.interp(range(96),np.where(~np.isnan(a))[0],a[~np.isnan(a)])
        a=nd.median_filter(a,9 if n!='run' else 15,mode='nearest'); a=nd.gaussian_filter1d(a,1.6 if n!='run' else 4,mode='nearest')
        if n in('idle','hit','falldie'): a[:]=a[0]
        d[n]=[round(float(v),1) for v in a]
    p.write_text(json.dumps(d)); return d
A=anchors()
def solo(k):
    """chỉ giữ thân tướng: bỏ mọi mảnh rời (chữ X, khói cũ) nằm bên trái"""
    m=k[...,3]>150; l,n=nd.label(m); s=nd.sum(m,l,range(1,n+1)); keep=nd.binary_dilation(l==1+int(np.argmax(s)),iterations=5); k=k.copy(); k[~keep]=0; return k
def cell(spec):
    n,i,cw,opt=spec
    if n=='idleloop':
        a,b,B=18,93,8; src=i; k=key('idle',int(src)).astype(np.float32); n='idle'
        if src>b-B:
            w=(src-(b-B))/B; q=key('idle',int(src)-(b-a)).astype(np.float32); al=k[...,3:]*(1-w)+q[...,3:]*w
            rgb=(k[...,:3]*k[...,3:]*(1-w)+q[...,:3]*q[...,3:]*w)/np.maximum(al,1e-3); k=np.dstack([rgb,al])
        k=np.clip(k,0,255).astype(np.uint8); ax=A['idle'][0]
    else: k=key(n,int(i),shadow=n=='run'); ax=A[n][int(i)]
    if n=='run':
        y=np.arange(720)[:,None]; mx=k[...,:3].max(-1); kill=(k[...,3]<236)&(y>FT[n]-45)&(mx<130); k[kill]=0
    if n in('atk','ulti1','ulti2','ulti3'): k=glow(clean(k))
    if opt.get('solo'): k=k.copy(); k[:,:int(ax-182)]=0; k=solo(k)
    s=S0*SC[n]; g=k.astype(np.float32); g[...,:3]*=g[...,3:]/255
    x0=ax-cw/2/s; y0=FT[n]-FOOT/s; P=1400; im=[]
    for c in range(4):
        im.append(np.asarray(Image.fromarray(np.pad(g[...,c],P)).resize((cw,CELL_H),Image.LANCZOS,box=(x0+P,y0+P,x0+P+cw/s,y0+P+CELL_H/s))))
    al=np.clip(im[3],0,255); rgb=[np.clip(c/np.maximum(al,1)*255,0,255) for c in im[:3]]
    # khói tan dần khi gần mép ô
    X=np.arange(cw); fade=np.clip(np.minimum(X,cw-1-X)/46,0,1)
    core=al>250 if not opt.get('hardfade') else np.zeros_like(al,bool)
    al=np.where(core&(np.abs(X-cw/2)<cw/2-8),al,al*fade)
    al=al*np.clip((np.arange(CELL_H)[:,None]+2)/14,0,1)
    o=np.dstack(rgb+[al]).astype(np.uint8); o[o[...,3]<4]=0; return o
def U(n,L,**o): return [(n,i,o) for i in L]
STATES={
 'idle':(480,8,[('idleloop',18+j*75/30,{}) for j in range(30)],75/24*1000),
 'run':(480,6,U('run',[round(34+j*22/18) for j in range(18)]),22/24*1000),
 'atk':(720,5,U('atk',[25,31,38,43,46,48,50,52,54,56,58,60,63,67])+U('ulti2',[61,64,67,71],solo=1),18*84),
 'ultimate':(720,5,U('ulti1',[4,12,26,30,33,35,50,54,56,58,60,62,64])+U('ulti3',[46,47,49,62,64,66])+U('ulti1',[67,69,71,73,76])+U('ulti2',[60,62,64,66,68,71],solo=1)+U('idle',[20,24,28,32,36]),35*90),
 'hit':(480,6,U('hit',[20,27,29,31,33,35,37,39,42,45,48,51,54,57,60,64,69,76]),18*70),
 'fall-die':(720,6,U('falldie',[12,18,22,26,29,32,35,38,41,44,47,50,54,58,62,67,75,92]),4032),
}
def main():
    ver=datetime.datetime.now().strftime('%Y%m%d-%H%M%S'); root=Path('/tmp/ha/out')/f'huyet-anh-6state-{ver}'; jobs=[];ix={}
    for st,(cw,cols,L,dur) in STATES.items():
        ix[st]=(len(jobs),len(L)); jobs+=[(n,i,cw,o) for n,i,o in L]
    with ProcessPoolExecutor(4) as ex: C=list(ex.map(cell,jobs,chunksize=4))
    for st,(cw,cols,L,dur) in STATES.items():
        a,n=ix[st]; rows=-(-n//cols); sh=Image.new('RGBA',(cw*cols,CELL_H*rows)); d=root/st; d.mkdir(parents=True)
        for j in range(n): sh.paste(Image.fromarray(C[a+j]),((j%cols)*cw,j//cols*CELL_H))
        sh.save(d/'atlas-0.png',compress_level=1)
        (d/'metadata.json').write_text(json.dumps(dict(state=st,frameCount=n,sourceDurationSeconds=dur/1000,atlasPages=[dict(file='atlas-0.png',columns=cols,rows=rows,canvas=[cw*cols,CELL_H*rows])],
          crop=dict(method='uniform (dong_goi_6_dong_tac: một tỷ lệ, một đường chân)',cell=[cw,CELL_H],footLineCellY=FOOT,anchor=dict(locked=True),frames=[dict(anchorXSourcePx=A['idle'][0])]*n if st=='idle' else []),
          frames=[dict(source=f'{s}#{i:g}',durationMs=dur/n) for s,i,_ in L]),ensure_ascii=False))
        bg=Image.new('RGBA',sh.size,(92,96,120,255)); bg.alpha_composite(sh); r=1600/sh.size[0]; bg.convert('RGB').resize((1600,int(sh.size[1]*r))).save(f'/tmp/ha/p_{st}.jpg',quality=88)
    (root/'PACK-MANIFEST.json').write_text(json.dumps(dict(version=ver,tool='dong_goi_6_dong_tac'))); print(root)
if __name__=='__main__': main()
