#!/usr/bin/env python3
"""Close-up pictures for the hero list (màn Tướng, Đồ Giám), one per hero, at the size a 3x phone shows them.

Owner 01/01/2027: "làm nét ảnh đại diện toàn bộ tướng trong giao diện tướng". The card zooms in on the face, so the
full-body 569x446 portrait was enlarged about 2 times, 3 at worst,. This script crops head and shoulders around the reviewed face
landmark, enlarges with Real-ESRGAN x4plus (BSD-3, runs on the CPU, nothing is redrawn or uploaded) and writes
assets/characters/<slug>/roster-avatar-<sha8>.webp (408x552, eyes at 204,192, face 145.92 px) plus the ROSTER_AVATARS
table in src/domain/hero/roster-portrait.mjs and its folded copy.

Run after npm run build (portraits are read from dist):
  python3 scripts/hero/roster-avatar.py <slug> [<slug> ...]      rebuild those heroes, keep the others
Needs numpy, scipy, opencv-python-headless, torch, Pillow, and the two files realesrgan-x4plus.param/.bin from the PyPI
wheel realesrgan-ncnn-py 2.0.0 (folder realesrgan_ncnn_py/models) in $REALESRGAN_DIR.

Source per hero, best first: the 1920x1080 master frame sent to the animator, when --masters <dir> holds <slug>.png on a
flat green or magenta background (found by matching the portrait inside it); else the picture in the game. Look at every
result at card size before committing: same face, open eyes, no green or dark rim.
"""
import glob, hashlib, json, os, re, struct, sys
import cv2, numpy as np, torch, torch.nn.functional as F
from PIL import Image
from scipy import ndimage as nd

Image.MAX_IMAGE_PIXELS = None
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
os.chdir(ROOT)
W, CW, CH, EX, EY = 384, 408, 552, 204, 192  # card width the face is measured against, canvas, eye position
FACE = .38 * W
# The master has another expression than the idle the player sees, so these keep the picture in the game.
IN_GAME_LOOK = {'bien-sac', 'thanh-nguu'}


MODEL = os.environ.get('REALESRGAN_DIR', '.')
torch.set_grad_enabled(False)
NETS = {}


class Net:
    """runs the ncnn graph of Real-ESRGAN (Convolution, Split, Concat, BinaryOp, Eltwise, Interp, ReLU) in torch"""
    def __init__(s,name):
        L=[l.split() for l in open(f'{MODEL}/{name}.param').read().split('\n')[2:] if l.strip()]
        b=open(f'{MODEL}/{name}.bin','rb').read();o=0;s.ops=[]
        for l in L:
            t,nm,ni,no=l[0],l[1],int(l[2]),int(l[3]);i=l[4:4+ni];u=l[4+ni:4+ni+no];P={}
            for kv in l[4+ni+no:]:
                k,v=kv.split('=');P[int(k)]=v
            w=None
            if t=='Convolution':
                n,nw,ks=int(P[0]),int(P[6]),int(P[1]);flag=struct.unpack_from('<I',b,o)[0];o+=4
                if flag==0x01306B47: a=np.frombuffer(b,'<f2',nw,o).astype('f4');o+=(nw*2+3)//4*4
                else: assert flag==0,hex(flag);a=np.frombuffer(b,'<f4',nw,o).copy();o+=nw*4
                bi=np.frombuffer(b,'<f4',n,o).copy();o+=n*4
                w=(torch.from_numpy(a.reshape(n,-1,ks,ks)).to(memory_format=torch.channels_last),torch.from_numpy(bi))
            s.ops.append((t,i,u,P,w))
        assert o==len(b),(o,len(b))
        s.types={t for t,*_ in s.ops}
        s.use={}
        for t,i,u,P,w in s.ops:
            for k in i: s.use[k]=s.use.get(k,0)+1
    def __call__(s,x):
        v={'data':x};left=dict(s.use)
        for t,i,u,P,w in s.ops:
            if t=='Input': continue
            a=[v[k] for k in i]
            if t=='Convolution':
                r=F.conv2d(a[0],w[0],w[1],padding=int(P.get(4,0)))
                if P.get(9)=='2': r=F.leaky_relu(r,float(P[-23310].split(',')[1]),inplace=True)
            elif t=='Split': r=a[0]
            elif t=='Concat': r=torch.cat(a,1)
            elif t=='ReLU': r=F.leaky_relu(a[0],float(P.get(0,0)))
            elif t=='BinaryOp':
                op=int(P.get(0,0))
                if int(P.get(1,0)): c=float(P[2]);r=a[0]*c if op==2 else a[0]+c
                else: r=a[0]+a[1] if op==0 else a[0]*a[1]
            elif t=='Eltwise':
                c=[float(z) for z in P[-23301].split(',')[1:]] if -23301 in P else [1,1];r=a[0]*c[0]+a[1]*c[1]
            elif t=='Interp': r=F.interpolate(a[0],scale_factor=float(P[1]),mode='nearest')
            else: raise Exception(t)
            for k in u: v[k]=r
            for k in i:
                left[k]-=1
                if not left[k]: del v[k]
        return v['output']


def _run(chw, name='realesrgan-x4plus'):
    if name not in NETS: NETS[name] = Net(name)
    return NETS[name](torch.from_numpy(np.ascontiguousarray(chw))[None].to(memory_format=torch.channels_last))[0].numpy()


def sr(rgb,t=96,p=12):
    """rgb float HxWx3 0..1 -> 4x, tiled so memory stays small"""
    H,W=rgb.shape[:2];P=np.pad(rgb,((p,p),(p,p),(0,0)),'edge').astype(np.float32).transpose(2,0,1)
    out=np.zeros((H*4,W*4,3),np.float32)
    for y in range(0,H,t):
        for x in range(0,W,t):
            h,w=min(t,H-y),min(t,W-x)
            o=_run(P[:,y:y+h+2*p,x:x+w+2*p])[:,4*p:4*(p+h),4*p:4*(p+w)]
            out[4*y:4*(y+h),4*x:4*(x+w)]=o.transpose(1,2,0)
    return np.clip(out,0,1)
def bleed(im):
    a=np.asarray(im).astype(np.float32)/255;al=a[...,3]
    solid=al>.6
    if not solid.any(): return a[...,:3],al
    idx=nd.distance_transform_edt(~solid,return_distances=False,return_indices=True)
    return a[...,:3][idx[0],idx[1]],al


def warp(im,k,cx,cy,W2=CW,H2=CH,ex=EX,ey=EY):
    """premultiplied resample: output px = (src-c)*k+e"""
    a=np.asarray(im).astype(np.float32)/255;a=a.copy();a[...,:3]*=a[...,3:]
    M=np.float32([[k,0,ex-(cx+.5)*k-.5],[0,k,ey-(cy+.5)*k]])
    if k<1:
        s=1/k;b=cv2.GaussianBlur(a,(0,0),max(.01,.35*(s-1)+.0001)) if s>1.3 else a
    else:b=a
    o=cv2.warpAffine(b,M,(W2,H2),flags=cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_CONSTANT)
    al=np.clip(o[...,3:],0,1);rgb=np.where(al>1/255,o[...,:3]/np.maximum(al,1/255),0)
    return Image.fromarray((np.clip(np.dstack([rgb,al]),0,1)*255).round().astype('uint8'),'RGBA')


def unkey(path,bg,ref,k,ex,ey,px,py):
    a=np.asarray(path.convert('RGB')).astype(np.float32)/255;bg=np.array(bg)/255
    if bg[1]>.5: exc=a[...,1]-np.maximum(a[...,0],a[...,2])
    else: exc=np.minimum(a[...,0],a[...,2])-a[...,1]
    al=1-np.clip((exc-.04)/.86,0,1)
    # in-game alpha in khung space: solid core stays solid, far outside is empty
    M=np.float32([[k,0,ex-px*k],[0,k,ey-py*k]])
    g=cv2.warpAffine(np.asarray(ref.getchannel('A')).astype(np.float32)/255,M,(a.shape[1],a.shape[0]),flags=cv2.INTER_LINEAR)
    core=cv2.erode((g>.97).astype(np.uint8),np.ones((9,9)));al=np.where((core>0)&(exc<.22),1,al)
    near=cv2.dilate((g>.05).astype(np.uint8),np.ones((15,15)));al=al*near
    al=np.clip((al-.08)/.88,0,1)
    rgb=(a-(1-al[...,None])*bg)/np.maximum(al[...,None],.05);rgb=np.clip(rgb,0,1)
    lim=np.maximum(rgb[...,0],rgb[...,2])
    if bg[1]>.5: # despill only on the soft rim
        rim=cv2.dilate((exc>.3).astype(np.uint8),np.ones((11,11)))>0
        rgb[...,1]=np.where(rim,np.minimum(rgb[...,1],lim),rgb[...,1])
    return Image.fromarray((np.dstack([rgb,al])*255).round().astype('uint8'),'RGBA')


def find_in_master(p, lm, im):
    """portrait inside the master frame -> score, scale, eye x, eye y, background"""
    x, y, fw = lm; a = np.asarray(im.convert('RGB')).astype(np.float32)
    bg = np.median(np.concatenate([a[:8].reshape(-1, 3), a[-8:].reshape(-1, 3)]), 0)
    P = np.asarray(p).astype(np.float32); al = P[..., 3:] / 255; P = P[..., :3] * al + bg * (1 - al)
    w = fw * 3.2 / 100 * p.width; cx = x / 100 * p.width; cy = y / 100 * p.height
    x0, x1 = int(max(0, cx - w / 2)), int(min(p.width, cx + w / 2)); y0, y1 = int(max(0, cy - w * .5)), int(min(p.height, cy + w * .8))
    tpl = P[y0:y1, x0:x1]; D = 4; small = cv2.resize(a, None, fx=1 / D, fy=1 / D, interpolation=cv2.INTER_AREA); best = (-1, 1, (0, 0))
    for k in np.arange(.8, 3.2, .05):
        t = cv2.resize(tpl, None, fx=k / D, fy=k / D, interpolation=cv2.INTER_AREA)
        if t.shape[0] >= small.shape[0] or t.shape[1] >= small.shape[1]: continue
        _, v, _, l = cv2.minMaxLoc(cv2.matchTemplate(small, t, cv2.TM_CCOEFF_NORMED)); best = max(best, (v, k, l))
    _, k0, (X, Y) = best; X *= D; Y *= D; best = (-1, k0, (X, Y))
    for k in np.arange(k0 - .05, k0 + .051, .01):
        t = cv2.resize(tpl, None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC); h, w2 = t.shape[:2]; sx, sy = max(0, X - 24), max(0, Y - 24)
        roi = a[sy:sy + h + 48, sx:sx + w2 + 48]
        if roi.shape[0] < h or roi.shape[1] < w2: continue
        _, v, _, l = cv2.minMaxLoc(cv2.matchTemplate(roi, t, cv2.TM_CCOEFF_NORMED)); best = max(best, (v, k, (sx + l[0], sy + l[1])))
    v, k, (X, Y) = best
    return v, k, X + (cx - x0) * k, Y + (cy - y0) * k, bg


def source(slug, path, lm, masters):
    p = Image.open('dist/' + path).convert('RGBA'); x, y, f = lm; px, py, pf = x / 100 * p.width, y / 100 * p.height, f / 100 * p.width
    master = masters and os.path.join(masters, slug + '.png')
    if master and os.path.exists(master) and slug not in IN_GAME_LOOK:
        im = Image.open(master); v, k, ex, ey, bg = find_in_master(p, lm, im)
        if v > .85: return unkey(im, bg, p, k, ex, ey, px, py), ex, ey, pf * k, 'master %.2f' % v
    return p, px, py, pf, 'portrait'


def build(slug, path, lm, masters, mix=.12):
    im, cx, cy, f, kind = source(slug, path, lm, masters); K = FACE / f
    if K <= 1.02: return warp(im, K, cx, cy), K, kind
    L,T=int(cx-EX/K-8),int(cy-EY/K-8);w,h=int(CW/K+17),int(CH/K+17)
    c=im.crop((L,T,L+w,T+h));rgb,al=bleed(c)
    r=sr(rgb);A=cv2.resize(al,None,fx=4,fy=4,interpolation=cv2.INTER_CUBIC);A=np.clip((A-.5)*1.7+.5,0,1)
    low=np.clip(cv2.resize(rgb,None,fx=4,fy=4,interpolation=cv2.INTER_CUBIC),0,1)
    r=r*(1-mix)+low*mix
    big=Image.fromarray((np.dstack([r,A])*255).round().astype('uint8'),'RGBA')
    k=K/4
    return warp(big,k,(cx-L+.5)*4-.5,(cy-T+.5)*4-.5),K,kind


def portraits():
    """slug -> picture the list would show, landmark (from the built game)"""
    import subprocess
    js = """import('./src/domain/hero/roster-portrait.mjs').then(m=>{const h=require('fs').readFileSync('dist/index.html','utf8');
    const s=new Set(Object.values(JSON.parse(h.match(/HV_IDLE_PORTRAIT=(\\{.*?\\});/)[1])).concat(Object.keys(m.ROSTER_AVATARS)));
    console.log(JSON.stringify([...s].map(p=>[p.split('/')[2],p,m.rosterPortraitLandmark(p)])))})"""
    return {s: (p, l) for s, p, l in json.loads(subprocess.check_output(['node', '-e', js])) if os.path.exists('dist/' + p)}


def main():
    args = sys.argv[1:]; masters = None
    if '--masters' in args: i = args.index('--masters'); masters = args[i + 1]; del args[i:i + 2]
    if not args: sys.exit(__doc__)
    have = portraits(); module = 'src/domain/hero/roster-portrait.mjs'; text = open(module, encoding='utf8').read()
    rows = dict(re.findall(r"^  '([^']+)':'([^']+roster-avatar-[^']+)'", text, re.M))
    for slug in args:
        path, lm = have[slug]; im, k, kind = build(slug, path, lm, masters)
        a = np.asarray(im).copy(); a[a[..., 3] < 4] = 0
        for old in glob.glob(f'assets/characters/{slug}/roster-avatar-*.webp'): os.remove(old)
        tmp = f'assets/characters/{slug}/roster-avatar-tmp.webp'; Image.fromarray(a).save(tmp, quality=88, alpha_quality=90, method=6)
        out = tmp.replace('tmp', hashlib.sha256(open(tmp, 'rb').read()).hexdigest()[:8]); os.rename(tmp, out)
        rows = {s: v for s, v in rows.items() if s.split('/')[2] != slug}; rows[path] = out
        print(slug, 'x%.2f' % k, kind, out)
    table = "ROSTER_AVATARS = Object.freeze({\n" + ",\n".join(f"  '{s}':'{v}'" for s, v in sorted(rows.items())) + "\n});"
    for file in (module, 'src/ui/folded/hero-roster-phase-a-v4-body.html'):
        t = open(file, encoding='utf8').read()
        t, n = re.subn(r"ROSTER_AVATARS = Object\.freeze\(\{.*?\n\}\);", lambda m: table, t, count=1, flags=re.S); assert n == 1, file
        open(file, 'w', encoding='utf8').write(t)


if __name__ == '__main__': main()
