import sys,glob,os
from PIL import Image,ImageDraw,ImageChops,ImageStat
o=sys.argv[1]; rows=[]
for d in sorted(glob.glob(o+'/*/')):
    f=sorted(glob.glob(d+'*.png')); ims=[Image.open(x).convert('RGB') for x in f]
    df=[sum(ImageStat.Stat(ImageChops.difference(a,b)).mean) for a,b in zip(ims,ims[1:])]
    m=sorted(df)[len(df)//2]; print(os.path.basename(d[:-1]),len(f),'tb',round(m,1),'nhảy', [(os.path.basename(f[i+1])[:3],round(v,1)) for i,v in enumerate(df) if v>max(4*m,12)][:6])
    pick=[ims[int(i*(len(ims)-1)/9)] for i in range(10)]; r=Image.new('RGB',(1600,130)); x=0
    for p in pick: p=p.resize((int(p.width*130/p.height),130)); p=p.crop((max(0,(p.width-158)//2),0,max(0,(p.width-158)//2)+158,130)); r.paste(p,(x,0)); x+=160
    ImageDraw.Draw(r).text((4,4),os.path.basename(d[:-1]),fill='red'); rows.append(r)
s=Image.new('RGB',(1600,132*len(rows)))
for i,r in enumerate(rows): s.paste(r,(0,i*132))
s.save(sys.argv[2])
