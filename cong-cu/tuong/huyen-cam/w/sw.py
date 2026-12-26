import sys,struct,json,io
from PIL import Image,ImageColor
Image.MAX_IMAGE_PIXELS=None
I,O=sys.stdin.buffer,sys.stdout.buffer
def rd(n):
    b=b''
    while len(b)<n:
        c=I.read(n-len(b))
        if not c: sys.exit()
        b+=c
    return b
def col(c):
    if isinstance(c,dict): return (c['r'],c['g'],c['b'],int(round(c.get('alpha',1)*255)))
    if isinstance(c,str):
        if len(c)==9 and c[0]=='#': return tuple(int(c[i:i+2],16) for i in(1,3,5,7))
        return ImageColor.getrgb(c)+(255,)
    return (0,0,0,0)
def opn(s,bufs):
    if s.get('create'):
        c=s['create']; im=Image.new('RGBA',(c['width'],c['height']),col(c.get('background'))); return im if c['channels']==4 else im.convert('RGB')
    if s.get('raw'):
        r=s['raw']; return Image.frombuffer({4:'RGBA',3:'RGB',1:'L'}[r['channels']],(r['width'],r['height']),bufs[s['buf']],'raw',{4:'RGBA',3:'RGB',1:'L'}[r['channels']],0,1).copy()
    im=Image.open(io.BytesIO(bufs[s['buf']]) if 'buf' in s else s['path']); im.load()
    if im.mode not in('RGB','RGBA'): im=im.convert('RGBA' if im.mode in('P','LA','PA') or 'transparency' in im.info else 'RGB')
    return im
def rs(im,w,h,o):
    W,H=im.size; fit=o.get('fit','cover')
    if not w: w=round(W*h/H)
    elif not h: h=round(H*w/W)
    else:
        if fit=='contain' or fit=='inside':
            k=min(w/W,h/H); im2=im.resize((max(1,round(W*k)),max(1,round(H*k))),Image.LANCZOS)
            if fit=='inside': return im2
            b=Image.new('RGBA',(w,h),col(o.get('background',{'r':0,'g':0,'b':0,'alpha':1}))); b.paste(im2,((w-im2.width)//2,(h-im2.height)//2)); return b
        if fit=='cover':
            k=max(w/W,h/H); a,b=w/k,h/k; im=im.crop((int((W-a)/2),int((H-b)/2),int((W+a)/2),int((H+b)/2)))
    if o.get('withoutEnlargement') and w>=W and h>=H: return im
    if im.mode=='RGBA':
        return im.convert('RGBa').resize((w,h),Image.LANCZOS).convert('RGBA')
    return im.resize((w,h),Image.LANCZOS)
while 1:
    n,k=struct.unpack('<II',rd(8)); q=json.loads(rd(n)); bufs=[rd(struct.unpack('<I',rd(4))[0]) for _ in range(k)]
    try:
        im=opn(q['src'],bufs); f=im.format if hasattr(im,'format') else None; fmt=('png',{}); info={}
        for op,a in q['ops']:
            if op=='extract': e=a[0]; assert e['left']>=0 and e['left']+e['width']<=im.width and e['top']+e['height']<=im.height,'bad extract'; im=im.crop((e['left'],e['top'],e['left']+e['width'],e['top']+e['height']))
            elif op=='resize':
                if a and isinstance(a[0],dict): im=rs(im,a[0].get('width'),a[0].get('height'),a[0])
                else: im=rs(im,a[0],a[1] if len(a)>1 else None,a[2] if len(a)>2 and a[2] else {})
            elif op=='ensureAlpha': im=im.convert('RGBA')
            elif op=='removeAlpha': im=im.convert('RGB')
            elif op=='flatten': b=Image.new('RGBA',im.size,col(a[0]['background'])); b.alpha_composite(im.convert('RGBA')); im=b.convert('RGB')
            elif op=='extend': e=a[0]; b=Image.new('RGBA',(im.width+e.get('left',0)+e.get('right',0),im.height+e.get('top',0)+e.get('bottom',0)),col(e.get('background'))); b.paste(im,(e.get('left',0),e.get('top',0))); im=b
            elif op=='trim':
                A=im.convert('RGBA').getchannel('A').point(lambda v:255 if v>1 else 0); bb=A.getbbox() or (0,0)+im.size; im=im.crop(bb); info.update(trimOffsetLeft=-bb[0],trimOffsetTop=-bb[1])
            elif op=='composite':
                im=im.convert('RGBA')
                for c in a[0]:
                    t=opn(c['src'],bufs).convert('RGBA'); im.alpha_composite(t,(c.get('left',0),c.get('top',0)))
            elif op in('png','webp','raw','jpeg'): fmt=(op,(a[0] if a and a[0] else {}))
            else: raise Exception('op '+op)
        ch=len(im.getbands()); info.update(width=im.width,height=im.height,channels=ch,format=fmt[0]); out=b''
        if q['do']=='meta': info.update(hasAlpha=ch==4,format=(f or 'raw').lower())
        else:
            if fmt[0]=='raw': out=im.tobytes()
            else:
                b=io.BytesIO(); o=fmt[1]
                if fmt[0]=='png': im.save(b,'PNG',compress_level=1)
                elif fmt[0]=='webp': im.save(b,'WEBP',lossless=bool(o.get('lossless')),quality=(20 if o.get('lossless') else o.get('quality',80)),alpha_quality=o.get('alphaQuality',100),method=0 if o.get('lossless') else 2,exact=bool(o.get('lossless')))
                else: im.convert('RGB').save(b,'JPEG',quality=o.get('quality',80))
                out=b.getvalue()
            info['size']=len(out)
        r=json.dumps({'info':info}).encode()
    except Exception as e: out=b''; r=json.dumps({'err':repr(e)}).encode()
    O.write(struct.pack('<II',len(r),len(out))); O.write(r); O.write(out); O.flush()
