"""khung_vat.py: khuôn trống để tự vẽ VẬT CHÍNH của tướng mình. Chép ra tên khác rồi sửa, đừng nộp nguyên bản này.
Mẫu là một ống cuộn nằm ngang (sóng, khói, rồng mây đều bắt đầu được từ đây). Nó đúng kỹ thuật nhưng CHƯA có chất của tướng nào:
chưa có vật nhận ra được, chưa có màu đối, chưa có đầu đuôi.

  python khung_vat.py <thư mục ra>     -> vat.npz: sau, tr (12 khung), tan (9 khung), manh (3 khung) và thu.jpg để xem

Ba luật của khuôn:
  1. Mọi góc quay cộng đúng 2*pi*p*số_nguyên, nên khung 12 trùng khung 0. Số lẻ là giật ở chỗ nối.
  2. Một nét chỉ thuộc lớp trước hoặc lớp sau, theo dấu của sin(góc); ở ranh giới thì nhạt dần chứ không tắt.
  3. Nét to ít, nét vừa nhiều, nét mảnh rất nhiều, xen nét mực tối. Đều nhau là phẳng.
"""
import os, sys; os.environ.setdefault('KK','1.25'); sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from but_ve import *
from PIL import Image
N=12; XC,YC,RX,RY=195.,560.,150.,78.                               # tâm và bán kính ống, điểm CSS
SANG=bang_mau('#03141c','#0a3a48','#137082','#35a9ae','#86d3c6','#c0e4cc')
TOI_=bang_mau('#020b12','#06222e','#0c4452','#1b6c76','#3a9a98','#7cc4b4')
MUC_=bang_mau('#010508','#03101a','#07222e','#0c3a48','#2a8088','#8ad0c0')
R=np.random.RandomState(7); NET=[]
for j in range(96):
    co=0 if j<10 else 1 if j<44 else 2                               # to, vừa, mảnh
    NET.append(dict(a=R.uniform(0,6.283),dai=(1.5,1.0,.7)[co]*R.uniform(.7,1.25),r=R.uniform(.72,1.12),x=R.uniform(-1,1),w=(R.uniform(24,34),R.uniform(9,17),R.uniform(2.5,6))[co],muc=R.rand()<.22,s=int(R.randint(1,90)),v=1 if co<2 or R.rand()<.6 else 2))
def lop(p,mat,no=0.,F=None):
    """một lớp ở pha p. mat=1 trước, -1 sau. no 0..1: nở ra và rách dần (nhịp tan)"""
    F=F or Khung()
    for d in sorted(NET,key=lambda d:-d['w']):
        a=d['a']+2*math.pi*p*d['v']; k=float(ss(-.25,.25,math.sin(a+d['dai']*.5)*mat))
        if k<.03: continue
        g=1+.75*no*d['r']; pt=[(XC+d['x']*RX*.72*g+RX*.42*d['r']*g*math.cos(a+d['dai']*q),YC+RY*d['r']*g*math.sin(a+d['dai']*q)*.9-RY*.5*math.cos(d['x']*1.4)*(1-no)) for q in (0,.33,.66,1)]
        net(F,pt,d['w']*(1-.35*no),d['s'],cols=MUC_ if d['muc'] else SANG if mat>0 else TOI_,pw=(.9,.8),fray=1.1,slit=.30,both=1 if d['w']<20 else 0,side=-1,dim=0. if mat>0 else .12,er=min(.96,no*1.05),k=k*(.95 if mat>0 else .85))
    return F
def manh(i):
    F=Khung(); net(F,[(150,400),(180,388+6*i),(212,392),(240,404)],15+3*i,11+i,cols=SANG,pw=(1.1,1.2),both=1,slit=.12); a=u8(F,0); y,x=int((400+B)*K),int((195+B)*K); return sach(a[y-60:y+60,x-100:x+100])
if __name__=='__main__':
    RA=sys.argv[1] if len(sys.argv)>1 else '.'; os.makedirs(RA,exist_ok=True)
    sau=[u8(lop(i/N,-1)) for i in range(N)]; tr=[u8(lop(i/N,1)) for i in range(N)]; noi=int(np.abs(u8(lop(1.,1)).astype(int)-tr[0]).max())
    tan=[]
    for i in range(9): n=(i+1)/9.5; F=lop(i*.09,-1,n); tan.append(u8(lop(i*.09,1,n,F)))
    np.savez_compressed(os.path.join(RA,'vat.npz'),sau=np.stack(sau),tr=np.stack(tr),tan=np.stack(tan),manh=np.stack([manh(i) for i in range(3)]))
    def nen(*L):
        c=np.zeros((H_,W_,3))+np.array([18,14,22])
        for a in L: k=a[...,3:]/255.; c=c*(1-k)+a[...,:3]*k
        return cv2.resize(c[int(420*K):int(760*K)].astype(np.uint8),(352,255),interpolation=cv2.INTER_AREA)
    Image.fromarray(np.vstack([np.hstack([nen(sau[i],tr[i]) for i in (0,1,2,3)]),np.hstack([nen(sau[0]),nen(tr[0]),nen(tan[2]),nen(tan[6])])])).save(os.path.join(RA,'thu.jpg'),quality=90); print('chỗ nối lệch',noi,'(phải gần 0)')
