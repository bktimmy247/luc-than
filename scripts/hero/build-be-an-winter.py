# Bé An's ultimate turns the field to winter (owner 18/12/2026: "nâng cấp làm nền băng đi và hiệu ứng màn hình chuyển
# mùa đông có tuyết mới hợp"). Same recipe as the seven ultimate backdrops (scripts/hero/build-ult-backdrops.py): every
# pixel comes from our own renderer (numpy + PIL, fixed seeds), baked into hashed atlases, moved and faded at run time.
#   bd-cloud   2 cells: snow-storm haze framing the frame (source-over, drifts)
#   bd-light   1 cell : aurora curtains over the sky, cold moonlight, a pale pool on the ice (additive)
#   bd-ground  2 cells: 0 the frozen sea (ice plates, pressure ridges, snow drifts; source-over), 1 its sheen (additive)
#   bd-sprites 6 cells: three painted snow crystals, two soft out-of-focus flakes, one glint
#   bd-frost   4 cells: frost ferns growing in from the screen edges, 25/50/75/100 % grown (screen space)
# Writes assets/characters/be-an/bd-*-<sha8>.webp and the clip rows into runtime-meta.json.
# Usage: python3 scripts/hero/build-be-an-winter.py [--preview DIR]
import os, sys, json, hashlib, io, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ult_backdrops'))
import numpy as np
from PIL import Image, ImageDraw
import paint as P
import themes as T
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'assets', 'characters', 'be-an')
W, H, S = T.W, T.H, T.S          # 800x435 full-frame cells (world 1600x870 at .5)
WG, HG, SG = T.WG, T.HG, T.SG    # 1024x557 ground cells
SNOW = [(0, '#081424'), (.38, '#244866'), (.66, '#6f98ba'), (.88, '#b8d6ea'), (1, '#d6e9f5')]   # never pure white

def cloud():
    out = []
    for s in (211, 212):
        c, a = T.smoke_cell(s, SNOW, light=(-.25, -.95), cell=110, top=300, side=250, bot=150, dens=.98, warpamt=44, alpha=.9)
        # wind-blown snow streaks inside the haze
        xx, yy = P.grid(W, H)
        st = P.fbm(s + 9, W * 4, H // 3, 30, 3)
        st = np.asarray(Image.fromarray(st, 'F').resize((W, H), Image.BICUBIC))
        streak = P.ss(.62, .8, st) * T.frame_mask(xx, yy, S, top=260, side=230)
        c = c * (1 - streak[..., None] * .5) + streak[..., None] * P.col('#c4dcee') * .5
        out.append(P.to_rgba8(c, np.clip(a + streak * .25, 0, 1)))
    return T.stack(out)

def aurora(xx, yy, seed, base, amp, lam, phase, col_lo, col_hi, gain):
    X = xx / S; Y = yy / S
    yc = base + amp * np.sin(X / lam + phase) + amp * .35 * np.sin(X / (lam * .37) + phase * 2.1)
    e = Y - yc
    vert = np.where(e > 0, np.exp(-e / 10), np.exp(e / 95))            # sharp lower hem, soft upward fade
    # vertical rays, sheared with the fold so they follow the curtain
    ray = P.fbm(seed, 4096, 4, 9, 4)[1]
    k = ((X + (Y - yc) * .18) / 1600 * 4095).clip(0, 4095).astype(int)
    rays = .35 + .9 * P.ss(.42, .78, ray[k])
    fold = .6 + .4 * np.sin(X / (lam * .21) + phase * 3)
    t = np.clip(-e / 140, 0, 1)
    rgb = (P.col(col_lo) * (1 - t)[..., None] + P.col(col_hi) * t[..., None])
    return (vert * rays * fold * (1 - P.ss(330, 430, Y)))[..., None] * rgb * gain

def light():
    xx, yy = P.grid(W, H); X = xx / S; Y = yy / S
    # cold moonlight falling in from the top of the frame, broken by the drifting haze (fbm), two pools on the ice
    top = np.exp(-Y / 330) * (.55 + .45 * P.fbm(221, W, H, 90, 4))
    L = top[..., None] * P.col('#3c78c0') * .42
    L += np.exp(-np.hypot(X - 1300, (Y + 40) * 1.4) / 300)[..., None] * P.col('#6aa8ff') * .3
    L += T.pool(1180, 560, 560, 190, '#3c8cd8', .2, seed=223)
    L += T.pool(430, 560, 380, 150, '#2c6cb0', .12, seed=224)
    return P.to_rgb8(L)

def ground():
    xx, yy = P.grid(WG, HG); X = xx / SG; Y = yy / SG
    horizon = P.ss(40, 230, Y)
    # ice plates: warped voronoi in perspective (squashed in y); dark seams, lit lips
    rng = np.random.default_rng(231); pts = rng.uniform((-100, 0), (1700, 950), (34, 2))
    wx = (P.fbm(232, WG, HG, 80, 3) - .5) * 60; wy = (P.fbm(233, WG, HG, 80, 3) - .5) * 30
    Xp = X + wx; Yp = (Y + wy - 300) / .55
    d1 = np.full(X.shape, 1e9, np.float32); d2 = d1.copy()
    for px, py in pts:
        d = np.hypot(Xp - px, Yp - (py - 300) / .55); m = d < d1; d2 = np.where(m, d1, np.minimum(d2, d)); d1 = np.where(m, d, d1)
    edge = d2 - d1
    seam = np.exp(-(edge / 2.2) ** 2) * (.45 + .55 * P.fbm(240, WG, HG, 30, 3))
    ridge = np.exp(-(edge / 14) ** 2) * .5
    lip = np.clip(np.roll(np.roll(seam, -2, 0), -2, 1) - seam, 0, 1)
    depth = P.fbm(234, WG, HG, 120, 4)                 # thick / thin ice
    frost = P.fbm(235, WG, HG, 14, 3)
    t = .32 + .38 * depth + .2 * (frost - .5) + ridge * .35 + (Y / 870) * .12
    rgb = P.ramp(t, [(0, '#0e2a44'), (.4, '#255a80'), (.7, '#5e98bc'), (1, '#a8cce2')])
    # air trapped in the ice: short pale streaks under the surface
    bub = P.ss(.78, .9, P.fbm(241, WG * 3, HG, 6, 2)[:, ::3]) * .35
    rgb = rgb + bub[..., None] * P.col('#9cc8e0') * .5
    rgb = rgb * (1 - seam[..., None] * .35) + lip[..., None] * P.col('#c8e6f6') * .3
    # snow drifts banked in the low corners and along some seams
    drift = P.ss(.5, .74, P.fbm(236, WG, HG, 70, 4) * .85 + ridge * .35 + P.ss(700, 870, Y) * .15) * .9
    snow = P.ramp(P.fbm(237, WG, HG, 10, 3), [(0, '#7fa6c4'), (.6, '#b6d2e6'), (1, '#d8eaf4')])
    rgb = rgb * (1 - drift[..., None]) + snow * drift[..., None]
    a = horizon * (.8 + .12 * depth)
    ice = P.to_rgba8(rgb, a)
    # sheen: glints along the lips, a cold sky reflection band near the horizon, sparkle in the drifts
    sp = P.fbm(238, WG, HG, 3, 2)
    glint = P.ss(.8, .95, sp) * (drift * .7 + .3)
    band = np.exp(-((Y - 360) / 60) ** 2) * (.5 + .5 * P.fbm(239, WG, HG, 40, 3))
    sheen = lip[..., None] * P.col('#9fe0ff') * .3 + glint[..., None] * P.col('#cfeeff') * .7 + band[..., None] * P.col('#2c78b8') * .4
    sheen = sheen * horizon[..., None]
    return T.stack([ice, P.to_rgb8(sheen)])

def crystal(seed, size=64, arms=6):
    """six-armed snow crystal: dendrite branches, faceted, pale ice blue, faint glow"""
    rng = np.random.default_rng(seed); Z = size * 4; im = Image.new('L', (Z, Z), 0); d = ImageDraw.Draw(im); c = Z / 2
    R = Z * .44; w0 = Z * .035
    nb = rng.integers(3, 5); bpos = sorted(rng.uniform(.25, .85, nb)); blen = rng.uniform(.18, .38, nb); tipw = rng.uniform(.6, 1)
    for k in range(arms):
        a = k / arms * 2 * math.pi + seed * .1
        ca, sa = math.cos(a), math.sin(a)
        d.line((c, c, c + ca * R, c + sa * R), fill=255, width=int(w0))
        for p, L in zip(bpos, blen):
            bx, by = c + ca * R * p, c + sa * R * p; ln = R * L * (1.1 - p * .6)
            for sgn in (-1, 1):
                b = a + sgn * math.pi / 3
                d.line((bx, by, bx + math.cos(b) * ln, by + math.sin(b) * ln), fill=255, width=int(w0 * .7))
        # hexagonal plate at the tip
        tx, ty = c + ca * R, c + sa * R; r = w0 * 1.6 * tipw
        d.polygon([(tx + math.cos(a + j * math.pi / 3) * r, ty + math.sin(a + j * math.pi / 3) * r) for j in range(6)], fill=255)
    r = w0 * 2.4
    d.polygon([(c + math.cos(j * math.pi / 3) * r, c + math.sin(j * math.pi / 3) * r) for j in range(6)], fill=255)
    m = np.asarray(im.resize((size, size), Image.LANCZOS)).astype(np.float32) / 255
    xx, yy = P.grid(size, size); rr = np.hypot(xx - size / 2, yy - size / 2) / (size / 2)
    lit = np.clip(m - np.roll(np.roll(m, 1, 0), 1, 1), 0, 1)            # facet edge catching the light
    rgb = P.ramp(.55 + .45 * (1 - rr) + lit * .4, [(0, '#5e94c0'), (.6, '#a8d0ec'), (1, '#e2f2fb')])
    glow = P.blur(m, 2.2) * .35
    return P.to_rgba8(rgb, np.clip(m * .95 + glow, 0, 1))

def bokeh(seed, size=64, sharp=.0):
    xx, yy = P.grid(size, size); c = size / 2; r = np.hypot(xx - c, yy - c) / (c * .82)
    disc = 1 - P.ss(.75 - sharp * .4, 1, r); rim = np.exp(-((r - .86) / .1) ** 2) * .35
    tex = .85 + .15 * P.fbm(seed, size, size, 8, 2)
    rgb = P.ramp(1 - r * .5, [(0, '#8cb8d8'), (1, '#d8ecf8')])
    return P.to_rgba8(rgb, np.clip((disc * .55 + rim) * tex, 0, 1))

def glint(size=64):
    xx, yy = P.grid(size, size); c = size / 2; u = (xx - c) / c; v = (yy - c) / c
    star = np.exp(-(u / .05) ** 2) * np.exp(-np.abs(v) * 4) + np.exp(-(v / .05) ** 2) * np.exp(-np.abs(u) * 4)
    core = np.exp(-(u * u + v * v) * 40)
    g = np.clip(star * .8 + core, 0, 1)
    return P.to_rgba8(np.ones((size, size, 3)) * P.col('#d6eeff'), g)

def sprites():
    cells = [crystal(241), crystal(242), crystal(243), bokeh(244), bokeh(245, sharp=.5), glint()]
    return T.sheet(cells, 6, 64, 64)

def frost():
    """frost ferns growing in from the four edges of the screen; cell k shows (k+1)/4 of the growth"""
    FW, FH = 640, 348; ssx = 3; rng = np.random.default_rng(251)
    segs = []   # (x0,y0,x1,y1,width,s) in cell px, s = arc length from the root (growth order)
    def walk(x, y, a, L, w, s0, depth):
        step = 2.5; s = 0; side = 1
        while s < L and w > .25:
            if depth == 0: a += rng.normal(0, .06)
            nx, ny = x + math.cos(a) * step, y + math.sin(a) * step
            segs.append((x, y, nx, ny, w, s0 + s)); x, y = nx, ny; s += step; w *= .996 if depth == 0 else .985
            # fern: barbs at 60 degrees, alternating sides, shorter toward the tip
            if depth < 2 and rng.random() < (.5 if depth == 0 else .3):
                side = -side
                walk(x, y, a + side * math.pi / 3, (L - s) * rng.uniform(.18, .32) + 3, w * .6, s0 + s, depth + 1)
    def roots(n, pos, ang, depth_px):
        for i in range(n):
            x, y = pos(rng.uniform(0, 1)); a = ang + rng.normal(0, .5)
            walk(x, y, a, depth_px * rng.uniform(.45, 1.0), rng.uniform(.8, 1.2), rng.uniform(0, 30), 0)
    roots(16, lambda u: (u * FW, -2), math.pi / 2, 62)
    roots(16, lambda u: (u * FW, FH + 2), -math.pi / 2, 58)
    roots(12, lambda u: (-2, u * FH), 0, 92)
    roots(12, lambda u: (FW + 2, u * FH), math.pi, 92)
    for cx, cy, a in ((0, 0, .78), (FW, 0, 2.36), (0, FH, -.78), (FW, FH, -2.36)):   # corners grow deepest
        for i in range(6): walk(cx, cy, a + rng.normal(0, .4), rng.uniform(70, 120), 1.3, 0, 0)
    smax = max(s[5] for s in segs)
    xx, yy = P.grid(FW, FH)
    edge = np.minimum(np.minimum(xx, FW - xx) / (FW * .16), np.minimum(yy, FH - yy) / (FH * .2))
    corner = np.hypot(np.minimum(xx, FW - xx) / FW, np.minimum(yy, FH - yy) / FH)
    haze_n = P.fbm(252, FW, FH, 10, 4); sparkle = P.ss(.82, .95, P.fbm(253, FW, FH, 2, 2))
    cells = []
    for k in range(4):
        g = (k + 1) / 4
        im = Image.new('L', (FW * ssx, FH * ssx), 0); d = ImageDraw.Draw(im)
        for x0, y0, x1, y1, w, s in segs:
            if s / smax > g: continue
            d.line((x0 * ssx, y0 * ssx, x1 * ssx, y1 * ssx), fill=255, width=max(1, int(w * ssx)))
        line = np.asarray(im.resize((FW, FH), Image.LANCZOS)).astype(np.float32) / 255
        reach = .35 + .65 * g
        haze = (1 - P.ss(0, reach, edge)) * (.55 + .45 * haze_n) * (1 + .6 * (1 - P.ss(0, .25 * reach, corner)))
        haze = np.clip(haze, 0, 1) * .58
        glow = P.blur(line, 1.6) * .6
        a = np.clip(haze + line * .55 + glow * .4 + sparkle * haze * .6, 0, 1)
        t = np.clip(.45 + line * .45 + haze * .2, 0, 1)
        rgb = P.ramp(t, [(0, '#3a6c94'), (.55, '#8ab8d8'), (.85, '#c6e2f2'), (1, '#e0f0fa')])
        cells.append(P.to_rgba8(rgb, a))
    return T.stack(cells)

def webp(img):
    b = io.BytesIO(); img.save(b, 'WEBP', quality=88, method=6, **({'exact': True} if img.mode == 'RGBA' else {})); return b.getvalue()

def main():
    prev = sys.argv[sys.argv.index('--preview') + 1] if '--preview' in sys.argv else None
    layers = {'bd-cloud': (cloud(), 1, 2), 'bd-light': (light(), 1, 1), 'bd-ground': (ground(), 1, 2),
              'bd-sprites': (sprites(), 6, 1), 'bd-frost': (frost(), 1, 4)}
    mfile = os.path.join(OUT, 'runtime-meta.json'); meta = json.load(open(mfile, encoding='utf8'))
    for key, (img, cols, rows) in layers.items():
        old = meta['clips'].get(key)
        if old:
            for p in old['pages']:
                f = os.path.join(OUT, p['file'])
                if os.path.exists(f): os.remove(f)
        data = webp(img); sha = hashlib.sha256(data).hexdigest(); fn = f'{key}-{sha[:8]}.webp'
        open(os.path.join(OUT, fn), 'wb').write(data)
        cw, ch = img.width // cols, img.height // rows; n = cols * rows
        meta['clips'][key] = {'frames': n, 'pageFrames': n, 'cols': cols, 'cellW': cw, 'cellH': ch, 'pivot': cw // 2,
            'foot': ch // 2, 'durationMs': 1000, 'blend': 'lighter' if img.mode == 'RGB' else 'source-over',
            'pages': [{'file': fn, 'frames': n, 'cols': cols}],
            'source': 'derived:own renderer, numpy + PIL, fixed seeds (scripts/hero/build-be-an-winter.py)'}
        if prev:
            os.makedirs(prev, exist_ok=True); img.save(os.path.join(prev, key + '.png'))
        print(key, f'{img.width}x{img.height}', f'{len(data)//1024}k', fn)
    open(mfile, 'w', encoding='utf8').write(json.dumps(meta, ensure_ascii=False, indent=2) + '\n')
main()
