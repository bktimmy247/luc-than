# Flame-only band densities: exclude damage-number text (demo: gold "30 172" box at px-60, py-300-dd*1.6,
# 220x50; game: its floating damage number) before measuring orange per band. Saves top-band crops to inspect.
import sys, json
import numpy as np
from PIL import Image
def oranges(a): return (a[..., 0] > 160) & (a[..., 1] > 60) & (a[..., 2] < 120)
def bands(o):
    h = o.shape[0]
    return [round(float(o[:int(h * .4)].mean() * 100), 2), round(float(o[int(h * .4):int(h * .78)].mean() * 100), 2), round(float(o[int(h * .78):].mean() * 100), 2)]
def crop_box(fx, fy, bh): return int(fx - 1.0 * bh), int(fy - 1.6 * bh), int(fx + 1.0 * bh), int(fy + 0.2 * bh)
def measure(img, fx, fy, bh, text_boxes, tag):
    a = np.asarray(img.convert('RGB'), np.float32)
    x0, y0, x1, y1 = crop_box(fx, fy, bh)
    c = a[y0:y1, x0:x1]; o = oranges(c); m = np.zeros_like(o)
    for (tx0, ty0, tx1, ty1) in text_boxes:
        m[max(0, ty0 - y0):max(0, ty1 - y0), max(0, tx0 - x0):max(0, tx1 - x0)] = True
    raw = bands(o); flame = bands(o & ~m)
    h = c.shape[0]
    Image.fromarray(c[:int(h * .4)].astype(np.uint8)).resize((int(c.shape[1] * 2), int(h * .4) * 2)).save(f'top-band-{tag}.png')
    return raw, flame
# demo (video frame 165, enemy0)
px, py, bh, dd = 690, 540, 247, 20
demo_txt = [(px - 64, int(py - 300 - dd * 1.6) - 4, px - 60 + 224, int(py - 300 - dd * 1.6) + 54)]
dr, df = measure(Image.open('video-f165.png'), px, py, bh, demo_txt, 'demo')
# game (live d20 frame, e-0)
rep = json.load(open(sys.argv[2], encoding='utf-8')); e = [x for x in rep['d20'] if x['id'] == 'e-0'][0]; R = e['rect']
gx, gy, gb = R['x'] + e['footDx'] * R['sx'], R['y'] + e['footDy'] * R['sy'], e['bhDev'] * R['sy']
# game floating damage number + HP bar sit above the head: band 1.25..1.6 bh above foot (HUD, not fire)
game_txt = [(int(gx - 1.0 * gb), int(gy - 1.6 * gb), int(gx + 1.0 * gb), int(gy - 1.22 * gb))]
gr, gf = measure(Image.open(sys.argv[1]), gx, gy, gb, game_txt, 'game')
# apply the SAME HUD band exclusion to the demo too (fair comparison)
demo_hud = demo_txt + [(int(px - 1.0 * bh), int(py - 1.6 * bh), int(px + 1.0 * bh), int(py - 1.22 * bh))]
_, df2 = measure(Image.open('video-f165.png'), px, py, bh, demo_hud, 'demo-hud')
print(json.dumps({'demo_raw': dr, 'demo_flameOnly': df, 'demo_flameOnly_sameHUDband': df2, 'game_raw': gr, 'game_flameOnly': gf}))
