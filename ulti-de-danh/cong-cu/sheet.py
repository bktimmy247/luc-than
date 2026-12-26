import sys,glob
from PIL import Image,ImageDraw
d,out,c,w=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]); crop=[float(x) for x in sys.argv[5].split(',')] if len(sys.argv)>5 else [0,0,1,1]
F=sorted(glob.glob(d+'/*.jpg')); ims=[]
for f in F:
    i=Image.open(f); W,H=i.size; i=i.crop((int(W*crop[0]),int(H*crop[1]),int(W*crop[2]),int(H*crop[3]))); i=i.resize((w,int(i.height*w/i.width))); ImageDraw.Draw(i).text((4,2),f[-8:-4],fill=(255,255,0)); ims.append(i)
h=ims[0].height; S=Image.new('RGB',(w*c,h*(-(-len(ims)//c))))
for k,i in enumerate(ims): S.paste(i,(k%c*w,k//c*h))
S.save(out,quality=84)
