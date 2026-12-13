# Parity ground truth: render ONE enemy's burn frame using the APPROVED demo's exact functions.
# Reuses render_battle_v3.py verbatim (exec its definitions, stop before the render loop).
# Scene = dark bg + enemy sprite (idle) + smoke + tongues(paint+add) + ground fire + body blob
#         + scorch radial + EMB_GOLD, then the demo soft-knee grade. Enemy 0 (khaos), d=20.
import os, json, sys, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
DEMO = r'C:\Users\Admin\aicoworker\openclaw\workspace-main\projects\vfx-battle-phoenix'
V3 = os.path.join(DEMO, 'render_battle_v3.py')
src = open(V3, encoding='utf-8').read()
g = {'__file__': V3, '__name__': 'demo_v3'}
exec(src.split('rows = []')[0], g)  # all functions + E, SIL, HIT_FR, BG, FW, FH, N1/N2/N3, EMB_*
globals().update({k: g[k] for k in ('FW','FH','BG','E','SIL','HIT_FR','N1','N2','N3','EMB_GOLD','EMB_AMB','FONT',
    'ss','sm','radial','noise2','smoke_col','ground_fire','tongues','burn','scorch','pil_np','paste_np','dark_amt','dive_pose','T_FLY','T_PEND')})

n = int(sys.argv[1]) if len(sys.argv) > 1 else 0
d = int(sys.argv[2]) if len(sys.argv) > 2 else 20
f = HIT_FR[n] + d
t = f / 30
px, py = E[n][2]
print('HIT_FR', HIT_FR, 'render enemy', n, 'f', f, 'd', d, 'pos', (px, py))

# camera shake (demo)
sx = sy = 0
for h in HIT_FR:
    if 0 <= f - h < 4:
        a = (4 - (f - h)) / 4 * 2.0; sx += a * math.sin(f * 2.3 + h); sy += a * math.cos(f * 3.1 + h)
import math
ox, oy = int(30 + sx), int(30 + sy)
fr = BG[oy:oy + FH, ox:ox + FW].copy()
dk = dark_amt(f)
fr *= (1 - dk)
# smoke (normal)
b = burn(n, f); d0 = f - HIT_FR[n]
if d0 >= 2:
    sa = sm((d0 - 2) / 10) * (1 - sm((d0 - 30) / 40))
    al = smoke_col(px + 10 + 0.5 * d0, py - 60, 360, 60, t + n, sa * 0.8)[..., None]
    fr = fr * (1 - al) + np.array([0.17, 0.11, 0.08], np.float32) * al
# enemy sprite (idle, darkened) - d=20 is outside the 18-frame hit window
img = Image.fromarray((fr.clip(0, 1) * 255).astype(np.uint8)).convert('RGBA')
(idl, ip, ifo), (hit, hp, hfo), _ = E[n]
j = n
c = idl[((f + 7 * j) // 2) % 30]
if dk > 0:
    a = pil_np(c); rgb = a[..., :3] * (1 - dk * 0.45)
    c = Image.fromarray((np.dstack([rgb, a[..., 3]]).clip(0, 1) * 255).astype(np.uint8), 'RGBA')
img.alpha_composite(c, (int(px - ip + sx), int(py - ifo + sy)))
fr = pil_np(img)[..., :3].copy()
Image.fromarray((fr.clip(0,1)*255).astype(np.uint8)).save(os.path.join(HERE, 'py-base.png'))
add = np.zeros_like(fr)
lay = Image.new('RGB', (FW, FH)); dr = ImageDraw.Draw(lay)
sc_ = scorch(n, f)
if sc_ > 0:
    add += radial(px, py - 8, 170, 38, (0.50, 0.17, 0.03), 1.4) * sc_ * 0.8
if b > 0:
    fl = ground_fire(px, py - 2, 165, t + n * 1.7, b * 1.7)
    fb = ground_fire(px + 6 * math.sin(t * 9 + n), py - 95, 95, t * 1.3 + n, b * 1.25)
    tg, th_ = tongues(n, f, b)
    np.save(os.path.join(HERE, 'py-tg.npy'), tg); np.save(os.path.join(HERE, 'py-th.npy'), th_)
    np.save(os.path.join(HERE, 'py-fl.npy'), fl); np.save(os.path.join(HERE, 'py-fb.npy'), fb)
    fr = fr * (1 - 0.3 * th_[..., None]) + tg * 0.5
    add += fl + fb * 0.15 + tg * 0.35
if f >= HIT_FR[n]:
    ea = max(b, sc_ * 0.6)
    EMB_GOLD.draw(dr, t * 0.8 + n * 0.37, (px - 120, py - 330, px + 120, py), ea * 0.8, col=(1.0, 0.78, 0.3), rise=70, size=2.2)
# --- scene layers the isolated harness originally MISSED vs the demo video (phase 10 fix) ---
# (--isolated skips them: JS fire-core parity compares against the single-enemy scene)
if '--isolated' not in sys.argv:
    # ambient embers (demo: EMB_AMB over the whole lower screen)
    EMB_AMB.draw(dr, t, (0, 300, FW, 720), 0.35, rise=60, size=1.6)
    # phoenix fire ribbon trail (demo render() block, exec'd verbatim; still fading at f165)
    import textwrap
    rib = src.split('    # fire ribbon trail')[1]
    rib = '    # fire ribbon trail' + rib.split('\n    if st:')[0]
    ns = dict(g); ns.update({'f': f, 't': t, 'add': add, 'd': dr, 'lay': lay})
    exec(textwrap.dedent(rib), ns)
    # damage number (demo)
    dd = d
    if 2 <= dd < 32 and FONT:
        al = 1 - sm((dd - 20) / 12)
        txt = ['30 172', '18 640', '21 905'][n]
        img2 = Image.new('RGBA', (220, 50)); dn = ImageDraw.Draw(img2)
        dn.text((2, 2), txt, font=FONT, fill=(255, 196, 70, 255), stroke_width=3, stroke_fill=(70, 15, 5, 255))
        paste_np(fr, pil_np(img2), px - 60, py - 300 - dd * 1.6, 'normal', al)
add += pil_np(lay)
out = fr + add * (1 - 0.35 * fr)
KN, TOP = 0.74, 0.97
out = np.where(out > KN, KN + (1 - np.exp(-(out - KN) / (TOP - KN))) * (TOP - KN), out)
out = out.clip(0, 1)
o8 = (out * 255).astype(np.uint8)
Image.fromarray(o8).save(os.path.join(HERE, 'py-frame.png'))
# intermediates for debugging parity
keep, anchors, bh = SIL[n]
json.dump({'n': n, 'd': d, 'f': int(f), 'px': int(px), 'py': int(py), 'dk': float(dk), 'bh': int(bh),
           'anchors': [[float(a[0]), float(a[1]), float(a[2]), float(a[3])] for a in anchors],
           'HIT_FR': [int(x) for x in HIT_FR]}, open(os.path.join(HERE, 'py-meta.json'), 'w'), indent=1)
np.save(os.path.join(HERE, 'py-keep.npy'), keep)
np.save(os.path.join(HERE, 'py-add.npy'), add)
print('anchors', len(anchors), 'bh', bh, 'mean', round(float(o8.mean()), 2))
print('saved py-frame.png')