# Bakes the result screen v7 art (painted scenes and Vietnamese titles) from repo art.
# Usage: python3 scripts/result-v7/bake.py <repo> <out-dir> <Lobster-Regular.ttf>
# Titles: superseded by bake_titles.py (21/12/2026, Alegreya SC). Font here: Lobster (SIL OFL 1.1), github.com/google/fonts/tree/main/ofl/lobster. Not committed; titles ship baked.
import sys, numpy as np, hashlib, os, json
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance
REPO=sys.argv[1]; OUT=sys.argv[2]; FONT=sys.argv[3]
os.makedirs(OUT,exist_ok=True)
def arr(im): return np.asarray(im,dtype=np.float32)/255.
def dilate(mask,r):
    # round dilation: blur then threshold
    m=Image.fromarray((mask*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r*0.75))
    a=arr(m); return np.clip((a-0.04)*6,0,1)
def blur(a,r): return arr(Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)))
def glyph_mask(text,size,pad):
    ft=ImageFont.truetype(FONT,size)
    l,t,r,b=ft.getbbox(text)
    W=r-l+pad*2; H=b-t+pad*2
    im=Image.new('L',(W,H),0); ImageDraw.Draw(im).text((pad-l,pad-t),text,font=ft,fill=255)
    return arr(im)
def grad(h,stops):
    ys=np.linspace(0,1,h); out=np.zeros((h,3),np.float32)
    ps=[s[0] for s in stops]
    for c in range(3): out[:,c]=np.interp(ys,ps,[s[1][c]/255. for s in stops])
    return out
def title(text,size,fill_stops,outline,outline_r,rim,glow,glow_r,glow_a,spec=0.9):
    pad=int(size*0.5)
    M=glyph_mask(text,size,pad); H,W=M.shape
    # fill colour: vertical gradient within glyph bbox
    ys=np.where(M.max(1)>0.5)[0]; y0,y1=ys.min(),ys.max()
    g=grad(y1-y0+1,fill_stops); fill=np.zeros((H,W,3),np.float32)
    fill[:y0]=g[0]; fill[y1+1:]=g[-1]; fill[y0:y1+1]=g[:,None,:]
    # bevel from blurred height
    hmap=blur(M,size*0.035)
    gy,gx=np.gradient(hmap)
    light=np.array([-0.6,-0.8]); shade=(gx*light[0]+gy*light[1])*size*0.22
    hi=np.clip(shade,0,1)**1.2*spec; lo=np.clip(-shade,0,1)*0.55
    inner=M*(1-blur(M,size*0.012)) # edge band inside glyph
    col=fill*(1-lo[...,None])+hi[...,None]*(np.array([1,.97,.86])-fill)
    # thin bright inner rim near edges (gold leaf look)
    col=col+inner[...,None]*np.array(rim)/255.*0.35
    col=np.clip(col,0,1)
    # outline
    O=dilate(M,outline_r)
    out_rgb=np.zeros((H,W,3),np.float32); out_a=np.zeros((H,W),np.float32)
    # glow
    G=blur(O,glow_r)*glow_a
    out_rgb[:]=np.array(glow)/255.; out_a=G
    def over(rgb,a):
        nonlocal out_rgb,out_a
        na=a+out_a*(1-a)
        out_rgb=(rgb*a[...,None]+out_rgb*out_a[...,None]*(1-a[...,None]))/np.maximum(na[...,None],1e-6)
        out_a=na
    # drop shadow
    S=np.roll(blur(O,size*0.04),int(size*0.05),0)*0.7
    over(np.zeros((H,W,3)),S)
    # thin gold rim outside the dark outline
    R=dilate(M,outline_r+size*0.02)
    over(np.broadcast_to(np.array(rim)/255.,(H,W,3)),R*0.95)
    over(np.broadcast_to(np.array(outline)/255.,(H,W,3)),O)
    over(col,M)
    img=Image.fromarray(np.dstack([out_rgb*255,out_a*255]).clip(0,255).astype(np.uint8),'RGBA')
    return img.crop(img.getbbox())
def save(img,name,q=88):
    import io
    b=io.BytesIO(); img.save(b,'WEBP',quality=q,method=6); data=b.getvalue()
    h=hashlib.sha256(data).hexdigest()[:8]; fn=f'{name}-{h}.webp'
    open(os.path.join(OUT,fn),'wb').write(data); print(fn,img.size,len(data)); return fn
res={}
v=title('Chiến Thắng',220,[(0,(255,244,170)),(0.34,(255,206,58)),(0.66,(255,138,18)),(1,(196,52,6))],(70,8,4),11,(255,206,96),(255,100,10),30,0.8,0.5)
res['titleVictory']=save(v,'title-chien-thang')
d=title('Thất Bại',200,[(0,(246,246,246)),(0.45,(178,186,196)),(1,(84,90,102))],(22,16,18),10,(150,150,158),(120,12,12),26,0.6,0.55)
# defeat ribbon behind
rib=Image.open(os.path.join(REPO,'assets/ui/expedition/ribbon-warm.webp')).convert('RGBA')
rw=int(d.width*1.55); rib=rib.resize((rw,int(rib.height*rw/rib.width)),Image.LANCZOS)
ra=np.asarray(rib).astype(np.float32); lum=(ra[...,:3]@[0.3,0.59,0.11])[...,None]
ra[...,:3]=np.clip(lum*np.array([0.62,0.40,0.40])+ra[...,:3]*0.18,0,255)  # dark crimson-grey
rib=Image.fromarray(ra.astype(np.uint8),'RGBA')
Wc=max(rib.width,d.width); Hc=int(d.height*1.12)
comp=Image.new('RGBA',(Wc,Hc),(0,0,0,0))
comp.alpha_composite(rib,((Wc-rib.width)//2,int(Hc*0.56-rib.height/2)))
comp.alpha_composite(d,((Wc-d.width)//2,(Hc-d.height)//2))
res['titleDefeat']=save(comp.crop(comp.getbbox()),'title-that-bai')
# scenes
src=Image.open(os.path.join(REPO,'assets/hub/background-v3240/vietnamese-cloud-citadel.png')).convert('RGB').resize((1080,1620),Image.LANCZOS)
sv=ImageEnhance.Contrast(ImageEnhance.Color(src).enhance(1.08)).enhance(1.05)
res['sceneVictory']=save(sv,'scene-victory',84)
a=arr(src); lum=(a@np.array([0.3,0.59,0.11]))[...,None]
dd=lum*0.82+a*0.18; dd=dd*np.array([0.78,0.82,0.95])*0.62
yy,xx=np.mgrid[0:1620,0:1080]; r=np.sqrt(((xx-540)/540)**2+((yy-760)/900)**2)
dd=dd*(1-np.clip(r-0.55,0,1)[...,None]*0.75)
res['sceneDefeat']=save(Image.fromarray((np.clip(dd,0,1)*255).astype(np.uint8)),'scene-defeat',82)
json.dump(res,open(os.path.join(OUT,'bake.json'),'w'),indent=1)
