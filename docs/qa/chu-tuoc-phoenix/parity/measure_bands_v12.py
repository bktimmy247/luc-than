import json, os
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
D = os.path.join(HERE, 'livecanvas')
dump = json.load(open(os.path.join(D, 'live-canvas-dump.json'), encoding='utf-8'))
img = Image.open(os.path.join(D, 'live-canvas-d20.png')).convert('RGB')
arr = np.asarray(img, np.int32)
fx, fy = dump['footDx'], dump['footDy']
bh = dump['bhDev']  # device-px body height on screen
def orange_pct(y0, y1, x0, x1):
    box = arr[y0:y1, x0:x1]
    o = (box[..., 0] > 160) & (box[..., 1] > 60) & (box[..., 2] < 120)
    return round(float(o.mean() * 100), 2)
half_w = int(bh * 0.5)
x0, x1 = int(fx - half_w), int(fx + half_w)
top_y0, top_y1 = int(fy - 1.3 * bh), int(fy - 0.9 * bh)
mid_y0, mid_y1 = int(fy - 0.75 * bh), int(fy - 0.25 * bh)
bot_y0, bot_y1 = int(fy - 0.15 * bh), int(fy + 0.1 * bh)
print('LIVE GAME CANVAS bands (device px, enemy0, d=20 freeze):')
print('top   ', orange_pct(top_y0, top_y1, x0, x1))
print('mid   ', orange_pct(mid_y0, mid_y1, x0, x1))
print('bottom', orange_pct(bot_y0, bot_y1, x0, x1))
print('(demo targets from PROGRESS phase10/11: top ~1.46(video)/0.47(flame-only), mid ~4.07, bottom ~19.1)')
