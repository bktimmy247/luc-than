import os, json, base64, io, math
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
V3 = r'C:\Users\Admin\aicoworker\openclaw\workspace-main\projects\vfx-battle-phoenix\render_battle_v3.py'
src = open(V3, encoding='utf-8').read()
g = {'__file__': V3, '__name__': 'demo_v3'}
exec(src.split('rows = []')[0], g)
FW, FH = g['FW'], g['FH']
tongues = g['tongues']; pil_np = g['pil_np']; sm = g['sm']
d = json.load(open(os.path.join(HERE, 'live-dump.json'), encoding='utf-8'))
keep_img = Image.open(io.BytesIO(base64.b64decode(d['keep'].split(',')[1]))).convert('RGBA')
bh = d['bh']; s = 247.0 / bh
footBufX = d['footOx'] + d['bw'] / 2.0
footBufY = d['footOy'] + (d['bhh'] - d['bhW'] * 0.4)
# map live buffer -> demo frame: foot at (690,540), scale s
def mapx(x): return 690 + (x - footBufX) * s
def mapy(y): return 540 + (y - footBufY) * s
# resize live keep to demo scale and paste into a 1280x720 mask
kw, kh = keep_img.size
nk = keep_img.resize((int(kw * s), int(kh * s)), Image.BICUBIC)
ox = int(mapx(0)); oy = int(mapy(0))
canvas = Image.new('RGBA', (FW, FH), (0, 0, 0, 0))
canvas.alpha_composite(nk, (ox, oy))
keep_demo = np.asarray(canvas, np.float32)[..., 3] / 255
anchors_demo = [[mapx(a['x']), mapy(a['y']), a['ph'], a['hot']] for a in d['anchors']]
# reference: demo's own SIL
keep_ref, anch_ref, bh_ref = g['SIL'][0]
def torso_orange(tg, th, n, f, amt):
    base = pil_np(Image.open(os.path.join(HERE, 'py-base.png')).convert('RGB'))
    px, py = 690, 540; t = f / 30
    fl = g['ground_fire'](px, py - 2, 165, t + n * 1.7, amt * 1.7)
    fb = g['ground_fire'](px + 6 * math.sin(t * 9 + n), py - 95, 95, t * 1.3 + n, amt * 1.25)
    fr = base * (1 - 0.3 * th[..., None]) + tg * 0.5
    add = fl + fb * 0.15 + tg * 0.35
    out = (fr + add * (1 - 0.35 * fr)).clip(0, 1)
    KN, TOP = 0.74, 0.97
    out = np.where(out > KN, KN + (1 - np.exp(-(out - KN) / (TOP - KN))) * (TOP - KN), out).clip(0, 1)
    o8 = (out * 255).astype(np.uint8)
    cx, cy = 690, int(540 - 0.55 * 247); h = int(0.18 * 247)
    box = o8[cy - h:cy + h, cx - h:cx + h].astype(np.float32)
    o = (box[..., 0] > 160) & (box[..., 1] > 60) & (box[..., 2] < 120)
    return round(float(o.mean() * 100), 2)
(keep_demo.astype(np.float32)).tofile(os.path.join(HERE, 'live-keep-demo.f32'))
json.dump({'anchors': anchors_demo, 'W': FW, 'H': FH}, open(os.path.join(HERE, 'live-anchors-demo.json'), 'w'))
for name, keep, anch in [('DEMO-SIL', keep_ref, anch_ref), ('LIVE-inputs', keep_demo, anchors_demo)]:
    g['SIL'][0] = (keep, anch, 247)
    tg, th = tongues(0, 165, 0.953)
    cx, cy = 690, int(540 - 0.55 * 247); h = int(0.18 * 247)
    tb = (tg[cy - h:cy + h, cx - h:cx + h] * 255)
    tgo = ((tb[..., 0] > 160) & (tb[..., 1] > 60) & (tb[..., 2] < 120)).mean() * 100
    print(name, 'torso orange%', torso_orange(tg, th, 0, 165, 0.953), 'TG-only torso orange%', round(float(tgo), 2), 'tg max', round(float(tg.max()), 3), 'tg mean', round(float(tg.mean()), 4))
