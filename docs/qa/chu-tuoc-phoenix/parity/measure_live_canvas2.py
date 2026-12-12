import json, os
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
D = os.path.join(HERE, 'livecanvas')
dump = json.load(open(os.path.join(D, 'live-canvas-dump.json'), encoding='utf-8'))
img = Image.open(os.path.join(D, 'live-canvas-d20.png')).convert('RGB')
arr = np.asarray(img, np.uint8)
print('canvas size', img.size)
fx, fy = dump['footDx'], dump['footDy']  # screen px, foot of enemy0
bh = dump['bhDev']  # on-screen body height in device px
cx, cy = int(fx), int(fy - 0.55 * bh)
h = int(0.18 * bh)
box = arr[cy - h:cy + h, cx - h:cx + h].astype(np.int32)
o = (box[..., 0] > 160) & (box[..., 1] > 60) & (box[..., 2] < 120)
print('LIVE CANVAS torso box', (cx, cy), 'half', h, 'orange%', round(float(o.mean() * 100), 2))
print('tgTorsoOrangePct from __HV_BURN_DUMP (fire-buffer only, pre-composite)', dump['tgTorsoOrangePct'])
box_img = Image.fromarray(arr[max(0,cy-3*h):cy+3*h, max(0,cx-3*h):cx+3*h])
box_img.save(os.path.join(D, 'torso-crop.png'))
