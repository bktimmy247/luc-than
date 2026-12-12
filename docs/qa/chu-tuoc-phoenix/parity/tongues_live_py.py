# Python demo tongues() at the LIVE buffer scale (no rescale): same keep, anchors, bh, f, amt as the dump.
import os, sys, json, base64, io
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
V3 = r'C:\Users\Admin\aicoworker\openclaw\workspace-main\projects\vfx-battle-phoenix\render_battle_v3.py'
src = open(V3, encoding='utf-8').read()
g = {'__file__': V3, '__name__': 'demo_v3'}
exec(src.split('rows = []')[0], g)
r = json.load(open(sys.argv[1], encoding='utf-8')); d = r.get('dump') or r
keep = np.asarray(Image.open(io.BytesIO(base64.b64decode(d['keep'].split(',')[1]))).convert('RGBA'), np.float32)[..., 3] / 255
H, W = keep.shape
g['FW'], g['FH'] = W, H
anchors = [[a['x'], a['y'], a['ph'], a['hot']] for a in d['anchors']]
g['SIL'][0] = (keep, anchors, d['bh'])
tg, th = g['tongues'](0, d['f'], d['amt'])
fBX, fBY, bh = d['footOx'] - d['ox0'], d['footOy'] - d['oy0'], d['bh']
cx, cy, h = round(fBX), round(fBY - 0.55 * bh), round(0.18 * bh)
b = tg[cy - h:cy + h, cx - h:cx + h] * 255
o = (b[..., 0] > 160) & (b[..., 1] > 60) & (b[..., 2] < 120)
print('PY tongues @live scale torso tg orange%', round(float(o.mean() * 100), 2), 'tg max', round(float(tg.max()), 3), 'mean', round(float(tg.mean()), 4))
np.save(os.path.join(HERE, 'py-live-tg.npy'), tg)
