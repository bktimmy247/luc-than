"""Đóng gói 6 động tác Cự Lực Đô Vật từ khung chụp -> thư mục pack cho scripts/import-sixstate-pack.mjs.
Tướng khác: đổi AX (tâm chân/đế từng clip), FT (đường chân), S0 (404 / chiều cao người đo được), danh sách khung."""
import sys,datetime;sys.path.insert(0,'/root/cl')
from lib import *
from pathlib import Path
from concurrent.futures import ProcessPoolExecutor
import cv2
from clean import key2 as key
CELL_H,FOOT,S0=552,520,1.3
AX=dict(idle=246,run=250,hit=246,atk=205,ulti=240,falldie=306); FTL=dict(idle=384,run=389,hit=384,atk=391,ulti=384,falldie=361)
def P(k): return premul(k)
def morph(A,B,w):
    """trộn theo luồng chuyển động: tóc và áo đi tới chỗ mới chứ không chồng mờ"""
    cv2.setNumThreads(1); a,b=P(A),P(B); G=lambda p:np.clip(p[...,:3].mean(-1)*.8+p[...,3]*.2,0,255).astype(np.uint8)
    d=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); d.setFinestScale(0); f1=d.calc(G(a),G(b),None); f2=d.calc(G(b),G(a),None); H,W=a.shape[:2]; Y,X=np.mgrid[0:H,0:W].astype(np.float32)
    wa=cv2.remap(a,X-f1[...,0]*w,Y-f1[...,1]*w,cv2.INTER_CUBIC); wb=cv2.remap(b,X-f2[...,0]*(1-w),Y-f2[...,1]*(1-w),cv2.INTER_CUBIC)
    return unpre(np.clip(wa*(1-w)+wb*w,0,255))
RUN=[24,26,30,32,36,38,42,44,48,50,52,56,58,62,64,68,70,74]   # 52 khung một vòng chạy hai bước (24 tới 76), 18 khung thật
def loopkey(j):   # đứng thở: khung 8 tới 58, cách 2; khung 58 gần trùng 8 nên hoà một khung
    j%=25; return morph(key('idle',58),key('idle',8),.5) if j==0 else key('idle',8+2*j)
def ax(st,i): return AX[st]-62*float(np.interp(i,[22,46],[0,1])) if st=='falldie' else AX[st]   # ngã xong nằm giữa ô
def ft(st,i): return FTL[st]+float(np.interp(i,[36,48],[0,24])) if st=='falldie' else FTL[st]
def cell(spec):
    st,i,cw=spec
    if st=='idle':
        j=int(i); k=loopkey(j)
        if i-j>1e-6: k=morph(k,loopkey(j+1),i-j)
    else: k=key(st,i)
    g=P(k); s=S0*(.7/.65625 if st=='falldie' else 1); x0=ax(st,i)-cw/2/s; y0=ft(st,i)-FOOT/s; Q=500; im=[np.asarray(Image.fromarray(np.pad(g[...,c],Q)).resize((cw,CELL_H),Image.LANCZOS,box=(x0+Q,y0+Q,x0+Q+cw/s,y0+Q+CELL_H/s))) for c in range(4)]
    p=np.dstack(im); bl=nd.gaussian_filter(p[...,:3],(1.3,1.3,0)); p[...,:3]=p[...,:3]+.55*(p[...,:3]-bl)   # bù nét do phóng 30%
    o=unpre(np.clip(p,0,255)); o[o[...,3]<4]=0; return o
R=lambda st,L:[(st,i) for i in L]
STATES={'idle':(480,6,R('idle',[25*j/30 for j in range(30)]),2083),'run':(480,6,R('run',RUN),1350),
 'atk':(760,6,R('atk',[0,6,8,10,14,20,26,28,30,32,38,42,52,56,60,64,68,72]),1500),
 'ultimate':(660,6,R('ulti',[0,8,12,18,28,30,32,34,36,38,52,56,60,72,76,80,86,92]),1800),
 'hit':(520,6,R('hit',[6,10,14,18,20,22,24,26,28,30,32,34,36,40,44,48,52,58]),1100),
 'fall-die':(700,6,R('falldie',[10,12,14,16,18,20,22,36,38,40,42,44,46,48,50,54,58,58]),1700)}
def main():
    ver=datetime.datetime.now().strftime('%Y%m%d-%H%M%S'); root=Path('/root/cl/out')/f'cu-luc-6state-{ver}'; jobs=[];ix={}
    for st,(cw,cols,L,dur) in STATES.items(): ix[st]=len(jobs); jobs+=[(n,i,cw) for n,i in L]
    with ProcessPoolExecutor(4) as ex: C=list(ex.map(cell,jobs,chunksize=4))
    for st,(cw,cols,L,dur) in STATES.items():
        n=len(L); rows=-(-n//cols); sh=Image.new('RGBA',(cw*cols,CELL_H*rows))
        for j in range(n): sh.paste(Image.fromarray(C[ix[st]+j]),((j%cols)*cw,j//cols*CELL_H))
        bg=Image.new('RGBA',sh.size,(60,64,84,255)); bg.alpha_composite(sh); r=1800/sh.size[0]; bg.convert('RGB').resize((1800,int(sh.size[1]*r))).save(f'/root/cl/p_{st}.jpg',quality=86)
        d=root/st; d.mkdir(parents=True); sh.save(d/'atlas-0.png',compress_level=1)
        (d/'metadata.json').write_text(json.dumps(dict(state=st,frameCount=n,sourceDurationSeconds=dur/1000,atlasPages=[dict(file='atlas-0.png',columns=cols,rows=rows,canvas=[cw*cols,CELL_H*rows])],
          crop=dict(method='uniform (một tỷ lệ, một đường chân)',cell=[cw,CELL_H],footLineCellY=FOOT,anchor=dict(locked=True),frames=[dict(anchorXSourcePx=AX[L[0][0]])]*n if st=='idle' else []),
          frames=[dict(source=f'{s}#{i:g}',durationMs=dur/n) for s,i in L]),ensure_ascii=False))
    (root/'PACK-MANIFEST.json').write_text(json.dumps(dict(version=ver,tool='cong-cu/cu-luc/build.py')))
    I=C[ix['idle']:ix['idle']+30]; f=[P(k) for k in I]; s=[float(np.abs(f[i]-f[(i+1)%30]).mean()) for i in range(30)]; print('bước idle',np.round(s,2).tolist()); print(root)
if __name__=='__main__': main()
