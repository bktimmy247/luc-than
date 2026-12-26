import sys,glob
from PIL import Image
out,n=sys.argv[1],int(sys.argv[2]);ds=sys.argv[3:]
W=Image.new('RGB',(n*390,len(ds)*560))
for r,d in enumerate(ds):
    for i,f in enumerate(sorted(glob.glob(f'/root/cl/shot/{d}/doc*.jpg'))[:n]):
        im=Image.open(f);w,h=im.size;W.paste(im.crop((0,int(h*.17),w,int(h*.83))).resize((390,560)),(i*390,r*560))
W.save(out,quality=86)
