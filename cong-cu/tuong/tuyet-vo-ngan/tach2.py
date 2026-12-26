import glob,os,numpy as np
from PIL import Image
O='@GOC@/khung-hinh/vfx-ulti-1280';os.makedirs(O,exist_ok=True)
F=[0,16,29,31,33,35,37,39,41,43,45,47,49,51,53,55,57,59,62,65,68,71,74,77,80,83,87,91]
fs=[]
for f in glob.glob('/tmp/claude-tool-results/*/*.png'):
    if int(os.path.basename(f).split('blob-')[1].split('-')[0])<1798259590000: continue
    im=Image.open(f).convert('RGB')
    if im.size!=(1280,720): continue
    r,g,b=im.getpixel((1255,708)); fr=min(F,key=lambda k:abs(k*2-r)); assert abs(fr*2-r)<=1 and g>250,(f,r,g,b)
    a=np.asarray(im).copy(); a[696:720,1236:1274]=0; Image.fromarray(a).save(f'{O}/{fr:03d}.png'); fs.append(fr)
print(sorted(fs)==F,len(fs))
