import sys,glob
from PIL import Image
o,cols,w,*fs=sys.argv[1:];cols=int(cols);w=int(w);ims=[Image.open(f).convert('RGB') for f in fs];ims=[i.resize((w,int(i.height*w/i.width)),Image.LANCZOS) for i in ims];h=ims[0].height
S=Image.new('RGB',(cols*w,-(-len(ims)//cols)*h))
for j,i in enumerate(ims):S.paste(i,(j%cols*w,j//cols*h))
S.save(o,quality=86);print(S.size)
