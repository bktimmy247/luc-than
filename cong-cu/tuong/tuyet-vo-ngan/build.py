"""Đóng gói 6 động tác Tuyết Vô Ngân từ khung chụp -> thư mục pack cho scripts/import-sixstate-pack.mjs.
Tướng khác: đổi AX (tâm chân/đế từng clip), FT (đường chân), S0 (404 / chiều cao người đo được), danh sách khung."""
import sys,datetime;sys.path.insert(0,'@GOC@')
from lib import *
from pathlib import Path
from concurrent.futures import ProcessPoolExecutor
import cv2
from hilt import clean as key
CELL_H,FOOT,S0=440,410,1.03
AX=dict(idle=254,run=260,hit=260,atk=363,ulti=363,falldie=376); FT=404
def P(k): return premul(k)
def morph(A,B,w):
    """trộn theo luồng chuyển động: tóc và áo đi tới chỗ mới chứ không chồng mờ"""
    cv2.setNumThreads(1); a,b=P(A),P(B); G=lambda p:np.clip(p[...,:3].mean(-1)*.8+p[...,3]*.2,0,255).astype(np.uint8)
    d=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); d.setFinestScale(0); f1=d.calc(G(a),G(b),None); f2=d.calc(G(b),G(a),None); H,W=a.shape[:2]; Y,X=np.mgrid[0:H,0:W].astype(np.float32)
    wa=cv2.remap(a,X-f1[...,0]*w,Y-f1[...,1]*w,cv2.INTER_CUBIC); wb=cv2.remap(b,X-f2[...,0]*(1-w),Y-f2[...,1]*(1-w),cv2.INTER_CUBIC)
    return unpre(np.clip(wa*(1-w)+wb*w,0,255))
RUN=[19+round(j*23/18) for j in range(18)]   # 23 khung một vòng chạy (19 tới 41), lấy đúng 18 khung thật
def loopkey(j):   # đứng thở: khung 46 tới 90, cách 2; khung 92 gần trùng 46 nên hoà một khung
    j%=23; return morph(key('idle',92),key('idle',46),.5) if j==0 else key('idle',46+2*j)
def ax(st,i): return AX[st]-36*float(np.interp(i,[20,44],[0,1])) if st=='falldie' else AX[st]   # ngã xong nằm giữa ô
def cell(spec):
    st,i,cw=spec
    if st=='idle':
        j=int(i); k=loopkey(j)
        if i-j>1e-6: k=morph(k,loopkey(j+1),i-j)
    else: k=key(st,i)
    g=P(k); s=S0; x0=ax(st,i)-cw/2/s; y0=FT-FOOT/s; Q=400; im=[np.asarray(Image.fromarray(np.pad(g[...,c],Q)).resize((cw,CELL_H),Image.LANCZOS,box=(x0+Q,y0+Q,x0+Q+cw/s,y0+Q+CELL_H/s))) for c in range(4)]
    p=np.dstack(im); bl=nd.gaussian_filter(p[...,:3],(1.1,1.1,0)); p[...,:3]=p[...,:3]+.45*(p[...,:3]-bl)   # bù nét do phóng 7%
    o=unpre(np.clip(p,0,255)); o[o[...,3]<4]=0; e=np.clip(np.minimum(np.arange(cw),np.arange(cw)[::-1])/26,0,1) if cw>600 else 1; o[...,3]=(o[...,3]*e).astype(np.uint8); return o
R=lambda st,L:[(st,i) for i in L]
STATES={'idle':(480,6,R('idle',[23*j/30 for j in range(30)]),1917),'run':(480,6,R('run',RUN),958),
 'atk':(660,6,R('atk',[20,28,34,36,38,40,42,44,46,48,50,52,56,58,60,62,66,84]),1500),
 'ultimate':(660,6,R('ulti',[4,8,12,16,20,24,28,29,30,32,40,44,48,52,60,66,74,90]),1800),
 'hit':(480,6,R('hit',[10,14,16,18,20,22,24,26,28,30,32,34,36,40,44,48,52,56]),1100),
 'fall-die':(660,6,R('falldie',[10,14,16,18,20,22,24,26,28,30,32,42,44,46,48,48,48,48]),1700)}
def main():
    ver=datetime.datetime.now().strftime('%Y%m%d-%H%M%S'); root=Path('@GOC@/out')/f'tuyet-vo-ngan-6state-{ver}'; jobs=[];ix={}
    for st,(cw,cols,L,dur) in STATES.items(): ix[st]=len(jobs); jobs+=[(n,i,cw) for n,i in L]
    with ProcessPoolExecutor(4) as ex: C=list(ex.map(cell,jobs,chunksize=4))
    for st,(cw,cols,L,dur) in STATES.items():
        n=len(L); rows=-(-n//cols); sh=Image.new('RGBA',(cw*cols,CELL_H*rows))
        for j in range(n): sh.paste(Image.fromarray(C[ix[st]+j]),((j%cols)*cw,j//cols*CELL_H))
        bg=Image.new('RGBA',sh.size,(60,64,84,255)); bg.alpha_composite(sh); r=1800/sh.size[0]; bg.convert('RGB').resize((1800,int(sh.size[1]*r))).save(f'@GOC@/p_{st}.jpg',quality=86)
        d=root/st; d.mkdir(parents=True); sh.save(d/'atlas-0.png',compress_level=1)
        (d/'metadata.json').write_text(json.dumps(dict(state=st,frameCount=n,sourceDurationSeconds=dur/1000,atlasPages=[dict(file='atlas-0.png',columns=cols,rows=rows,canvas=[cw*cols,CELL_H*rows])],
          crop=dict(method='uniform (một tỷ lệ, một đường chân)',cell=[cw,CELL_H],footLineCellY=FOOT,anchor=dict(locked=True),frames=[dict(anchorXSourcePx=AX[L[0][0]])]*n if st=='idle' else []),
          frames=[dict(source=f'{s}#{i:g}',durationMs=dur/n) for s,i in L]),ensure_ascii=False))
    (root/'PACK-MANIFEST.json').write_text(json.dumps(dict(version=ver,tool='cong-cu/tuyet-vo-ngan/build.py')))
    I=C[ix['idle']:ix['idle']+30]; f=[P(k) for k in I]; s=[float(np.abs(f[i]-f[(i+1)%30]).mean()) for i in range(30)]; print('bước idle',np.round(s,2).tolist()); print(root)
if __name__=='__main__': main()
