# Sun v2: bake the Kim O solar-ultimate sun by CALLING the owner-approved demo renderer's own
# sun_patch() (projects/vfx-kimo-demo/render_kimo_v3b.py): limb darkening + colour ramp + animated
# granulation + faculae + corona streamers + chromosphere + front cloud wisps. The two wide bloom
# terms are removed by subtracting them analytically (drawn at runtime as radial gradients, they
# extend past the cell). Output: additive-on-black frames (the demo adds the patch to its light
# layer), 672 px cells = 2x the in-game display (336 px at 720p), 24 frames t = 2.5 .. 6.18 s
# (the demo's whole visible-sun span), packed 3x2 per page (2016x1344, ~10.3 MiB decoded).
# Usage: <pack python> scripts/hero/bake-kimo-sun-flipbook.py [--demo DIR] [--frames-dir DIR]
import os, sys, json, glob, hashlib, importlib.util, argparse
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'assets', 'vfx', 'kim-o-chien-than')
ap = argparse.ArgumentParser()
ap.add_argument('--demo', default=r'C:\Users\Admin\aicoworker\openclaw\workspace-main\projects\vfx-kimo-demo')
ap.add_argument('--frames-dir', default=None)
a = ap.parse_args()

spec = importlib.util.spec_from_file_location('kimo_demo', os.path.join(a.demo, 'render_kimo_v3b.py'))
demo = importlib.util.module_from_spec(spec); spec.loader.exec_module(demo)

NF, COLS, ROWS, CELL, T0, DT = 24, 3, 2, 672, 2.5, 0.16
PER = COLS * ROWS

def frame(t):
    patch, P = demo.sun_patch(0, t, 1.0)                 # the demo's exact function
    R = demo.SR * 2
    yy, xx = np.mgrid[-P:P, -P:P].astype(np.float32)
    rho = np.sqrt(xx ** 2 + yy ** 2) / R
    # same wisp attenuation the demo applies after the bloom, so subtract bloom*(1-0.5*wisp)
    wy = (yy + P + 40).astype(np.int32) % demo.WISP.shape[0]
    wx = (xx + P + int(t * 30)).astype(np.int32) % demo.WISP.shape[1]
    wn = demo.WISP[wy, wx]
    band = np.exp(-((yy * 0.85 + xx * 0.25 - R * 0.35 + 30 * np.sin(t * 0.5)) / (R * 0.55)) ** 2) + \
        0.7 * np.exp(-((yy - xx * 0.12 + R * 1.1) / (R * 0.35)) ** 2)
    wisp = (demo.ss(0.42, 0.72, wn) * band).clip(0, 0.85)
    bloom = np.array([0.55, 0.26, 0.07]) * (np.exp(-(rho / 3.6) ** 2) * 0.40)[..., None] + \
        np.array([0.75, 0.48, 0.16]) * (np.exp(-(rho / 1.6) ** 2) * 0.22)[..., None]
    out = np.clip(patch - bloom * (1 - 0.5 * wisp[..., None]), 0, None)
    h = CELL // 2; c = out[P - h:P + h, P - h:P + h]       # rho <= 3 (cell = 3x disc diameter)
    # demo grade soft knee over the dark sky under the sun (as the v1 bake)
    base = 0.1; v = c + base; KN, TOP = 0.74, 0.97
    v = np.where(v > KN, KN + (1 - np.exp(-(v - KN) / (TOP - KN))) * (TOP - KN), v)
    return Image.fromarray((np.clip(v - base, 0, 1) * 255 + 0.5).astype(np.uint8))

def save(img, stem):
    for old in glob.glob(os.path.join(OUT, stem + '-*.webp')): os.remove(old)
    tmp = os.path.join(OUT, stem + '.tmp.webp'); img.save(tmp, 'WEBP', quality=90, method=6)
    h = hashlib.sha256(open(tmp, 'rb').read()).hexdigest(); name = f'{stem}-{h[:8]}.webp'
    os.replace(tmp, os.path.join(OUT, name)); return name, h, os.path.getsize(os.path.join(OUT, name))

for old in glob.glob(os.path.join(OUT, 'vfx-solar-sun-*.webp')): os.remove(old)
frames = []
for i in range(NF):
    im = frame(T0 + DT * i); frames.append(im)
    if a.frames_dir: os.makedirs(a.frames_dir, exist_ok=True); im.save(os.path.join(a.frames_dir, f'sun_{i:02d}.png'))
    print('frame', i, flush=True)
pages = []
for p in range(NF // PER):
    atlas = Image.new('RGB', (COLS * CELL, ROWS * CELL))
    for j in range(PER): atlas.paste(frames[p * PER + j], ((j % COLS) * CELL, (j // COLS) * CELL))
    n, h, b = save(atlas, f'vfx-solar-sun-p{p}')
    pages.append({'file': n, 'sha256': h, 'bytes': b, 'cols': COLS, 'rows': ROWS, 'frames': PER,
                  'atlasWidth': COLS * CELL, 'atlasHeight': ROWS * CELL})
print(json.dumps({'frames': NF, 'pageFrames': PER, 'cellW': CELL, 'cellH': CELL, 't0': T0, 'dt': DT, 'pages': pages}))
