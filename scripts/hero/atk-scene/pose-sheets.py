"""python3 scripts/hero/atk-scene/pose-sheets.py <slug>...   after install-legacy.mjs (needs Pillow)
A painted basic of an old-code hero uses a dozen poses out of sheets that decode to 15-33 MB each; loading them beside the
sheets his own runtime holds pushed the other fighters' pictures out of the shared image budget (they blinked). This cuts just
the poses the scene shows into one small sheet per clip (same cell box, so seats and cuts stay) and renumbers the scene."""
import hashlib,json,os,re,sys
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
for slug in sys.argv[1:]:
    A=f'assets/characters/{slug}/';V=f'assets/vfx/{slug}/';J=json.load(open(A+'basic-scene.json'));sc=J['battle']['actions']['basic']['scene'];S=json.load(open(sc['src']))
    for f in os.listdir(V):
        if re.match(r'atk-pose-',f):os.remove(V+f)
    use={'idle':{0}}
    for f in S['frames']:use.setdefault(f[1],set()).add(f[2])
    for k,fr in use.items():
        c=J['clips'][k];fr=sorted(fr);w,h=c['cellW'],c['cellH'];cols=min(len(fr),max(1,2048//w));rows=-(-len(fr)//cols);out=Image.new('RGBA',(cols*w,rows*h))
        for i,n in enumerate(fr):
            p=c['pages'][n//c['pageFrames']];m=n%c['pageFrames'];im=Image.open(p['src']).convert('RGBA');x,y=m%p['cols']*w,m//p['cols']*h;out.paste(im.crop((x,y,x+w,y+h)),(i%cols*w,i//cols*h))
        t=V+f'atk-pose-{k}.webp';out.save(t,quality=92,alpha_quality=100,method=6);b=open(t,'rb').read();src=V+f'atk-pose-{k}-{hashlib.sha256(b).hexdigest()[:8]}.webp';os.replace(t,src)
        c.update(frames=len(fr),pageFrames=len(fr),pages=[dict(src=src,frames=len(fr),cols=cols,rows=rows,atlasWidth=cols*w,atlasHeight=rows*h)]);c['poses']=fr
        for f in S['frames']:
            if f[1]==k:f[2]=-1-fr.index(f[2])
        print(slug,k,fr,out.size,len(b)//1024,'KB')
    for f in S['frames']:f[2]=-1-f[2]
    b=json.dumps(S,ensure_ascii=False,separators=(',',':')).encode();n=V+f'atk-scene-{hashlib.sha256(b).hexdigest()[:8]}.json'
    if n!=sc['src']:os.remove(sc['src']);open(n,'wb').write(b);sc['src']=n
    J['sha256']['scene']=hashlib.sha256(b).hexdigest();open(A+'basic-scene.json','w').write(json.dumps(J,ensure_ascii=False,indent=1)+'\n')
