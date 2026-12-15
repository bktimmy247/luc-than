"""Painted layers for scripts/hero/build-ult-spectacles.py (numpy + PIL only, fixed seeds).
Every pixel is drawn here, except the beasts, which are re-lit from the hero's own ultimate frames
(Bạch Hổ's leaping tiger, Hoả Tinh Lân's lion-mane charge) and turned into ghost light or fire."""
import os, sys, math
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'ult_backdrops'))
from paint import ss, fbm, sample, warp, blur, grid, ramp, to_rgb8, clip01

def _strip(cells):
    """cells: list of float RGB arrays (h,w,3) -> one RGB atlas image, one row"""
    return to_rgb8(np.concatenate(cells, axis=1))

def _streak_tex(seed, w=1100, h=420, cell=7):
    f = fbm(seed, w, h, cell, 4)
    return (f - .5) * 2.2 + .5

# ---------------------------------------------------------------- crescent slash
def crescent(pal, seed, frames=6, cw=320, ch=640):
    """A vertical ')' blade of light, leading edge on the right. Frames: forms, burns, dissolves into wisps."""
    xx, yy = grid(cw, ch); cy = ch / 2; R = 560.0; cx = cw * .80 - R
    dx, dy = xx - cx, yy - cy; r = np.sqrt(dx * dx + dy * dy); th = np.arctan2(dy, dx)
    d = R - r                                   # depth behind the leading edge (inside > 0)
    u = th * R                                  # arc length along the blade
    ty = np.clip(np.abs(dy) / (ch * .47), 0, 1)
    taper = np.clip(1 - ty ** 2, 0, 1) ** .75   # thick in the middle, needle tips
    S1 = _streak_tex(seed); S2 = _streak_tex(seed + 9, cell=14); E = fbm(seed + 3, cw, ch, 22, 4)
    T0 = [.42, .82, 1.0, 1.0, .92, .8]; G = [1.0, 1.08, 1.0, .82, .58, .34]; ER = [0, 0, .04, .26, .48, .66]
    cells = []
    for k in range(frames):
        T = 112 * T0[k] * taper + 1e-3
        dpos = np.maximum(d, 0); dneg = np.maximum(-d, 0)
        sharp = 2.2 + k * .5
        edge = (np.exp(-dpos / sharp) * (d > -1.5) + np.exp(-dneg / (5 + k)) * (d <= 0) * .8 + np.exp(-dneg / 22) * (d <= 0) * .25) * np.sqrt(taper)
        erode = 1 if k < 3 else ss(ER[k] - .1, ER[k] + .2, E) * .9 + .1
        edge = edge * ss(-60, -2, d) * np.where(d > 0, erode, erode ** .35) + np.exp(-np.abs(d) / 1.4) * np.sqrt(taper) * .55 * (erode if k >= 3 else 1)
        s1 = sample(S1, u / 5 + 300 + k * 7, d * 1.0 + 60 + k * 3)
        s2 = sample(S2, u / 9 + 120 - k * 5, d * .7 + 30 + k * 6)
        body = (1 - ss(0, 1, d / T)) ** 1.2 * (d > 0) * taper
        body = body * clip01(.55 + s1 * .6) * (1 if k < 3 else ss(ER[k], ER[k] + .3, E * .6 + s2 * .4))
        glow = np.exp(-dpos / (T * .9 + 4)) * (d > 0) * taper * clip01(.6 + s2 * .4)
        wd = d - T * .55
        wisp = ss(.62 + k * .02, .95, s2 * .7 + s1 * .3) * np.exp(-np.maximum(wd, 0) / (60 + 18 * k)) * (wd > -T * .4)
        wisp = wisp * ss(0, 30, d) * taper ** .6 * (.55 + .1 * k)
        core = np.exp(-dpos / (T * .18 + 2)) * (d > -1) * taper * (1.0 if k < 4 else .7)
        I = (edge * 1.05 + body * .78 + glow * .22 + wisp * .75 + core * .45) * G[k]
        rgb = ramp(np.clip(I, 0, 1.15) / 1.15, pal) * clip01(I * 1.8)[..., None]
        cells.append(rgb)
    return _strip(cells), cw, ch

# ---------------------------------------------------------------- sparks / shards
def sparks(pal, seed, n=4, c=64, shards=False):
    xx, yy = grid(c, c); x = (xx - c / 2 + .5) / (c / 2); y = (yy - c / 2 + .5) / (c / 2)
    r = np.sqrt(x * x + y * y); rng = np.random.default_rng(seed); cells = []
    for i in range(n):
        if shards:   # a thin mirror shard: a rhombus with lit edges
            a = .5 + i * .7; ca, sa = math.cos(a), math.sin(a); px, py = x * ca + y * sa, -x * sa + y * ca
            L = .82 - .1 * (i % 2); Wd = .22 + .06 * (i % 3)
            e = np.abs(px) / L + np.abs(py) / Wd
            fill = (1 - ss(.7, 1.0, e)) * (.35 + .4 * ss(-L, L, px)); rim = np.exp(-np.abs(e - .96) * 14) * (e < 1.25)
            I = fill * .55 + rim * 1.0 + np.exp(-r * 5) * .4
        elif i == 0:   # four-point glint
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
    if kind == 'gate':      # concentric ripple rings on a mirror floor
        pool = pool * .8 + np.exp(-((e - .55) ** 2) / .003) * .35 * (1 - ss(.6, 1, e)) + np.exp(-((e - .82) ** 2) / .002) * .22
    pool = pool * (1 - ss(.8, 1.0, e))
    # trail band: long streaks along x that fade at both ends
    s = sample(st, xx * .35 + 40, yy * 2.6 + 60)
    band = np.exp(-(y * y) / .10) * clip01(s * 1.1 - .1) + np.exp(-(y * y) / .006) * .22
    if kind == 'fire':
        band = band * (.6 + .8 * ss(.45, .8, fbm(seed + 7, cw, ch, 10, 3)))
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
    """src: (atlas path, index, cols, cellW, cellH). kind 'tiger' (ghost light) or 'lion' (fire spirit)."""
    path, idx, cols, sw, sh = src
    c = _cell(path, idx, cols, sw, sh); rgb, a = c[..., :3], c[..., 3]
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]; L = .3 * r + .59 * g + .11 * b
    yy, xx = np.mgrid[0:sh, 0:sw].astype(np.float32)
    if kind == 'tiger':
        green = (g - b > .10) & (g > r - .08)                     # the green claw streaks and sparks
        blob = (xx > 290) & (yy > 100) & (L < .40)                # the dark victim silhouette at the claws
        a = a * (~green) * (~blob) * ss(.10, .22, L) * (1 - ss(150, 175, yy))   # drop the streaks under the paws
    elif kind == 'tiger-leap':     # the leaping pose, its swirl and victim taken out; only the shape is kept
        green = (g - b > .10) & (g > r - .08)
        blob = (xx > 228) & (yy > 108) & (L < .35)
        a = a * (~green) * (~blob) * ss(.06, .16, L + .05) * ss(95, 150, xx + (118 - yy) * .2)
    else:
        puff = (xx < 120) & (yy > 150) & (np.max(rgb, -1) - np.min(rgb, -1) < .14)   # the white dust puff
        a = a * (~puff)
    a = blur(a, .6) * (a > .02)
    # place the body on the right of the cell, room for the trail on the left
    H = np.zeros((ch, cw), np.float32); A = np.zeros((ch, cw), np.float32)
    ox, oy = cw - sw - 10, (ch - sh) // 2 + 6
    A[oy:oy + sh, ox:ox + sw] = a; H[oy:oy + sh, ox:ox + sw] = L
    RGB = np.zeros((ch, cw, 3), np.float32); RGB[oy:oy + sh, ox:ox + sw] = rgb * a[..., None]
    halo = np.clip(blur(A, 7) * 1.6 - A * .6, 0, 1)
    trail0 = blur(_smear_left(blur(A, 2.5), 170, 70), 1.5)
    cells = []
    for k in range(frames):
        n = fbm(seed + k * 31, cw, ch, 9, 4); n2 = fbm(seed + 50 + k * 31, cw, ch, 20, 3)
        st = sample(_streak_tex(seed + 3, cw * 2, ch * 2, 8), np.mgrid[0:ch, 0:cw][1].astype(np.float32) * .3 + 40 + k * 22,
                    np.mgrid[0:ch, 0:cw][0].astype(np.float32) + 20)
        rim = np.clip(A - blur(A, 2.2), 0, 1) * 2.2
        if kind == 'tiger':
            body = A * (.10 + .62 * H ** 2.2) * (.85 + .3 * n)
            trail = trail0 * (1 - A) * clip01(st * 1.3 - .25) * .6
            I = body + rim * .75 + halo * .32 + trail
        else:
            # flames lick up and back off the body
            up = warp(blur(A, 3), seed + 90 + k * 7, 9, 18)
            dy = (n2 - .5) * 26 + 10
            fl = sample(up, np.mgrid[0:ch, 0:cw][1].astype(np.float32) + 6 + k * 2, np.mgrid[0:ch, 0:cw][0].astype(np.float32) + dy)
            tongues = clip01(fl * 1.6 - .2) * ss(.38, .72, n) * (1 - A * .5)
            trail = trail0 * (1 - A) * clip01(st * 1.3 - .2) * ss(.35, .7, n2) * .8
            I = tongues * .55 + rim * .5 + halo * .35 + trail + A * .12
            fire = ramp(np.clip(I, 0, 1.1) / 1.1, pal) * clip01(I * 1.7)[..., None]
            if kind == 'lion':
                cells.append(np.clip(fire + RGB * (.62 + .2 * n)[..., None], 0, 1)); continue   # the spirit keeps its own colours
            I = I + A * (.14 + .36 * H ** 1.8) * (.6 + .8 * n)   # a beast made of fire: only its shape and fur light remain
        cells.append(ramp(np.clip(I, 0, 1.1) / 1.1, pal) * clip01(I * 1.7)[..., None] * gain)
    return _strip(cells), cw, ch

# ---------------------------------------------------------------- the mirror gate
def gate(pal, seed, frames=6, cw=300, ch=640):
    xx, yy = grid(cw, ch); rx, ry = 108.0, 282.0; x = xx - cw / 2 + .5; y = yy - ch / 2 + .5
    e = np.sqrt((x / rx) ** 2 + (y / ry) ** 2) + 1e-6
    ge = np.sqrt((x / rx ** 2) ** 2 + (y / ry ** 2) ** 2) / e + 1e-6
    dp = (e - 1) / ge                               # ~ pixels from the rim (outside > 0)
    th = np.arctan2(y / ry, x / rx)
    C = fbm(seed, cw, ch, 60, 3); C2 = fbm(seed + 1, cw, ch, 34, 2)
    cells = []
    for k in range(frames):
        p = k / frames * 2 * math.pi
        rim = np.exp(-np.abs(dp) / 2.6) * 1.15 + np.exp(-np.abs(dp) / 12) * .45 + np.exp(-np.maximum(dp, 0) / 46) * .22 * (dp > 0)
        inner = np.exp(-np.abs(dp + 16) / 1.6) * .55
        band = (dp > 6) & (dp < 18)
        runes = band * ss(.7, .9, np.sin(th * 64 + p)) * (1 - ss(10, 18, dp) * .6) * ss(.3, .7, np.sin(th * 7 - p * .5) * .5 + .5) * .75
        caus = np.abs(np.sin((C * 5 + C2 * 2 + k * .17) * math.pi))
        caus = (1 - ss(0, .12, caus)) * .42 * (.5 + .5 * C2)
        mist = (1 - e ** 2) * .14 * (.6 + .8 * C)
        ripple = (np.sin(e * 34 - p * 2) * .5 + .5) ** 6 * .22 * ss(.1, .4, e)
        sheen_pos = -1.3 + 2.6 * ((k + .5) / frames)
        sheen = np.exp(-((x / rx * .9 + y / ry * .45 - sheen_pos) ** 2) / .02) * .55
        fres = .08 + .5 * e ** 5
        surf = (e < 1) * (fres + mist + caus * (.35 + .6 * e) + ripple + sheen * (1 - e ** 6)) * (1 - ss(.96, 1.0, e))
        star = np.zeros_like(x)
        for sy in (-ry - 8, ry + 8):
            ax, ay = np.abs(x), np.abs(y - sy)
            star += np.exp(-ax / 2.2) * np.exp(-ay / 34) + np.exp(-ay / 2.2) * np.exp(-ax / 22) + np.exp(-(ax * ax + ay * ay) / 60)
        I = rim + inner + runes + surf + star * .9
        I = I * (1 - ss(.86, 1.0, np.maximum(np.abs(x) / (cw / 2), np.abs(y) / (ch / 2))))
        cells.append(ramp(np.clip(I, 0, 1.2) / 1.2, pal) * clip01(I * 1.6)[..., None])
    return _strip(cells), cw, ch
