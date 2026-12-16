"""Painted layers for scripts/hero/build-ult-spectacles.py (numpy + PIL only, fixed seeds).
Every pixel is drawn here, except the beast, which is re-lit from Bạch Hổ Sát Thần's own ultimate frame
(the leaping tiger) and turned into ghost light."""
import os, sys, math
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'ult_backdrops'))
from paint import ss, fbm, sample, blur, grid, ramp, to_rgb8, clip01

def _strip(cells):
    """cells: list of float RGB arrays (h,w,3) -> one RGB atlas image, one row"""
    return to_rgb8(np.concatenate(cells, axis=1))

def _streak_tex(seed, w=1100, h=420, cell=7):
    f = fbm(seed, w, h, cell, 4)
    return (f - .5) * 2.2 + .5

# ---------------------------------------------------------------- sparks
def sparks(pal, seed, n=4, c=64):
    xx, yy = grid(c, c); x = (xx - c / 2 + .5) / (c / 2); y = (yy - c / 2 + .5) / (c / 2)
    r = np.sqrt(x * x + y * y); rng = np.random.default_rng(seed); cells = []
    for i in range(n):
        if i == 0:   # four-point glint
            I = np.exp(-np.abs(x) * 26) * np.exp(-np.abs(y) * 2.2) + np.exp(-np.abs(y) * 26) * np.exp(-np.abs(x) * 2.2) + np.exp(-r * 6) * .9
        elif i == 1:   # ember
            I = np.exp(-r * r * 9) * 1.1 + np.exp(-r * 3.5) * .3
        elif i == 2:   # motion streak
            I = np.exp(-np.abs(y) * 20) * np.exp(-np.abs(x) * 1.8) * 1.1 + np.exp(-(x * x * 1.5 + y * y * 30)) * .4
        else:          # cluster of motes
            I = np.zeros_like(x)
            for _ in range(5):
                mx, my, s = rng.uniform(-.55, .55), rng.uniform(-.55, .55), rng.uniform(.10, .22)
                I += np.exp(-((x - mx) ** 2 + (y - my) ** 2) / (s * s * .4)) * rng.uniform(.6, 1.1)
        I = I * (1 - ss(.82, 1.0, r))
        cells.append(ramp(np.clip(I, 0, 1), pal) * clip01(I * 2)[..., None])
    return _strip(cells), c, c

# ---------------------------------------------------------------- ground: light pool + trail band
def ground(pal, seed, kind, cw=512, ch=256):
    xx, yy = grid(cw, ch); x = (xx - cw / 2) / (cw / 2); y = (yy - ch / 2) / (ch / 2); e = np.sqrt(x * x + y * y)
    n = fbm(seed, cw, ch, 26, 4); st = _streak_tex(seed + 4, cw * 2, ch * 2, 9)
    pool = np.exp(-e * e * 3.2) * (.55 + .7 * n)
    pool = pool * (1 - ss(.8, 1.0, e))
    # trail band: long streaks along x that fade at both ends
    s = sample(st, xx * .35 + 40, yy * 2.6 + 60)
    band = np.exp(-(y * y) / .10) * clip01(s * 1.1 - .1) + np.exp(-(y * y) / .006) * .22
    if kind == 'claw':      # three claw gouges
        band = band * .45
        for o in (-.34, 0, .34):
            band += np.exp(-((y - o - x * .06) ** 2) / .0025) * ss(-1, -.6, x) * (1 - ss(.55, 1, x)) * .9
    band = band * ss(-1.0, -.7, x) * (1 - ss(.75, 1.0, x)) * (1 - ss(.75, 1.0, np.abs(y)))
    return _strip([ramp(np.clip(I, 0, 1), pal) * clip01(I * 1.7)[..., None] for I in (pool, band)]), cw, ch

# ---------------------------------------------------------------- spectral beasts (re-lit from the hero's own frames)
def _cell(atlas, i, cols, cw, ch):
    im = Image.open(atlas).convert('RGBA')
    return np.asarray(im.crop(((i % cols) * cw, (i // cols) * ch, (i % cols + 1) * cw, (i // cols + 1) * ch)), np.float32) / 255

def _smear_left(a, length, decay):
    """the trail a body leaves behind it when it moves right: each pixel sees the body s px to its right"""
    out = a.copy()
    for s in range(2, length, 2):
        sh = np.zeros_like(a); sh[:, :-s] = a[:, s:]
        out = np.maximum(out, sh * math.exp(-s / decay))
    return out

def beast(src, kind, pal, seed, frames=4, cw=440, ch=240, gain=1.0):
    """src: (atlas path, index, cols, cellW, cellH). kind 'tiger': a ghost made of light."""
    path, idx, cols, sw, sh = src
    c = _cell(path, idx, cols, sw, sh); rgb, a = c[..., :3], c[..., 3]
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]; L = .3 * r + .59 * g + .11 * b
    yy, xx = np.mgrid[0:sh, 0:sw].astype(np.float32)
    if kind == 'tiger':
        green = (g - b > .10) & (g > r - .08)                     # the green claw streaks and sparks
        blob = (xx > 290) & (yy > 100) & (L < .40)                # the dark victim silhouette at the claws
        a = a * (~green) * (~blob) * ss(.10, .22, L) * (1 - ss(150, 175, yy))   # drop the streaks under the paws
    a = blur(a, .6) * (a > .02)
    # place the body on the right of the cell, room for the trail on the left
    H = np.zeros((ch, cw), np.float32); A = np.zeros((ch, cw), np.float32)
    ox, oy = cw - sw - 10, (ch - sh) // 2 + 6
    A[oy:oy + sh, ox:ox + sw] = a; H[oy:oy + sh, ox:ox + sw] = L
    halo = np.clip(blur(A, 7) * 1.6 - A * .6, 0, 1)
    trail0 = blur(_smear_left(blur(A, 2.5), 170, 70), 1.5)
    cells = []
    for k in range(frames):
        n = fbm(seed + k * 31, cw, ch, 9, 4)
        st = sample(_streak_tex(seed + 3, cw * 2, ch * 2, 8), np.mgrid[0:ch, 0:cw][1].astype(np.float32) * .3 + 40 + k * 22,
                    np.mgrid[0:ch, 0:cw][0].astype(np.float32) + 20)
        rim = np.clip(A - blur(A, 2.2), 0, 1) * 2.2
        body = A * (.10 + .62 * H ** 2.2) * (.85 + .3 * n)
        trail = trail0 * (1 - A) * clip01(st * 1.3 - .25) * .6
        I = body + rim * .75 + halo * .32 + trail
        cells.append(ramp(np.clip(I, 0, 1.1) / 1.1, pal) * clip01(I * 1.7)[..., None] * gain)
    return _strip(cells), cw, ch
