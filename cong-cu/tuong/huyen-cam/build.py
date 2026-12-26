"""Đóng gói 6 động tác Huyền Cầm từ khung chụp -> thư mục pack cho scripts/import-sixstate-pack.mjs.
Tướng khác: đổi AX (tâm chân/đế từng clip), FT (đường chân), S0 (404 / chiều cao người đo được), danh sách khung."""
import sys,datetime;sys.path.insert(0,'@GOC@')
from lib import *
from pathlib import Path
from concurrent.futures import ProcessPoolExecutor
import cv2
CELL_H,FOOT,S0=440,408,404/388
AX=dict(idle=240,run=240,hit=286,atk=240,ulti=263,falldie=369); FT=409
def P(k): return premul(k)
def morph(A,B,w):
    """trộn theo luồng chuyển động: tóc và áo đi tới chỗ mới chứ không chồng mờ"""
    cv2.setNumThreads(1); a,b=P(A),P(B); G=lambda p:np.clip(p[...,:3].mean(-1)*.8+p[...,3]*.2,0,255).astype(np.uint8)
    d=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); d.setFinestScale(0); f1=d.calc(G(a),G(b),None); f2=d.calc(G(b),G(a),None); H,W=a.shape[:2]; Y,X=np.mgrid[0:H,0:W].astype(np.float32)
    wa=cv2.remap(a,X-f1[...,0]*w,Y-f1[...,1]*w,cv2.INTER_CUBIC); wb=cv2.remap(b,X-f2[...,0]*(1-w),Y-f2[...,1]*(1-w),cv2.INTER_CUBIC)
    return unpre(np.clip(wa*(1-w)+wb*w,0,255))
LOOP=dict(idle=(1,21,3,'sau'),run=(20,38,0,'truoc'))   # khung đầu, khung sau cuối, số khung hoà, hoà bằng khung trước hay sau vòng (đơn vị: khung chụp, 12 khung/giây)
def loopkey(st,i):
    a,b,B,m=LOOP[st]; k=key(st,2*i)
    if m=='truoc': return morph(k,key(st,2*(i-(b-a))),(i-(b-B))/B) if B and i>b-B else k
    j=i-a; return morph(key(st,2*(b+j)),k,(j+1)/(B+1)) if j<B else k
def ax(st,i): return AX[st]-24*float(np.interp(i,[22,50],[0,1])) if st=='falldie' else AX[st]   # ngã xong nằm giữa ô
def cell(spec):
    st,i,cw=spec
    if st in LOOP:
        j=int(i); k=loopkey(st,j)
        if i>j: k=morph(k,loopkey(st,LOOP[st][0] if j+1==LOOP[st][1] else j+1),i-j)   # khung lẻ: dáng nằm giữa hai khung chụp
    else: k=key(st,i)
    g=P(k); s=S0; x0=ax(st,i)-cw/2/s; y0=FT-FOOT/s; Q=400; im=[np.asarray(Image.fromarray(np.pad(g[...,c],Q)).resize((cw,CELL_H),Image.LANCZOS,box=(x0+Q,y0+Q,x0+Q+cw/s,y0+Q+CELL_H/s))) for c in range(4)]
    p=np.dstack(im); bl=nd.gaussian_filter(p[...,:3],(1.1,1.1,0)); p[...,:3]=p[...,:3]+.45*(p[...,:3]-bl)   # bù nét do phóng 7%
    o=unpre(np.clip(p,0,255)); o[o[...,3]<4]=0; return o
R=lambda st,L:[(st,i) for i in L]
STATES={'idle':(480,6,R('idle',[1+20*j/30 for j in range(30)]),2200),'run':(480,6,R('run',range(20,38)),1500),
 'atk':(480,6,R('atk',[4,8,12,16,20,24,28,32,36,38,40,42,46,50,58,66,76,88]),1620),
 'ultimate':(480,6,R('ulti',[4,20,24,28,32,36,40,46,50,54,58,62,66,68,70,74,82,92]),1800),
 'hit':(480,6,R('hit',[14,18,20,22,24,26,28,30,32,36,40,44,48,52,58,66,76,88]),1260),
 'fall-die':(660,6,R('falldie',[14,18,22,26,28,30,32,34,36,38,40,42,44,46,48,50,54,62]),2100)}
def main():
    ver=datetime.datetime.now().strftime('%Y%m%d-%H%M%S'); root=Path('@GOC@/out')/f'huyen-cam-6state-{ver}'; jobs=[];ix={}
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
    (root/'PACK-MANIFEST.json').write_text(json.dumps(dict(version=ver,tool='cong-cu/huyen-cam/build.py')))
    I=C[ix['idle']:ix['idle']+30]; f=[P(k) for k in I]; s=[float(np.abs(f[i]-f[(i+1)%30]).mean()) for i in range(30)]; print('bước idle',np.round(s,2).tolist()); print(root)
if __name__=='__main__': main()
