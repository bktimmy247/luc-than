import sys,glob,os
from PIL import Image,ImageDraw
d,o,n,cols=sys.argv[1],sys.argv[2],sys.argv[3].split(','),int(sys.argv[4]); F=[f for f in sorted(glob.glob(d+'/*.jpg')) if n==['*'] or any(f[:-4].endswith(k) for k in n)]
I=[Image.open(f) for f in F]; w=int(sys.argv[5]) if len(sys.argv)>5 else 380; h=int(I[0].height*w/I[0].width); W=Image.new('RGB',(cols*w,-(-len(I)//cols)*h)); D=ImageDraw.Draw(W)
for i,im in enumerate(I): W.paste(im.resize((w,h)),(i%cols*w,i//cols*h)); D.text((i%cols*w+6,i//cols*h+4),os.path.basename(F[i])[-8:-4],fill=(255,80,80))
W.save(o,quality=88); print(W.size)
