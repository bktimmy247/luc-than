# Owner 19/12/2026, after the first pass on the ten SSR heroes on the older runtimes (dim, shake, split numbers):
# "sao tự dưng e làm vfx kém thế? ... vfx ko biết cho trí tưởng tượng bay xa chút à? nhìn đơn điệu quá vậy? ...
# hãy sáng tạo đi". Each of the ten gets its own ultimate scene, painted the same way as the ultimate backdrops
# (scripts/hero/build-ult-backdrops.py) and Bé An's winter: every pixel comes from our own renderer (numpy + PIL,
# fixed seeds), baked into hashed atlases, and src/runtime/legacy-ult-scene.js only moves, scales, fades and crosses
# the cells. No ctx.filter, no shadowBlur, no per-pixel work at run time. Never pure white (owner 17/12/2026: no white
# flashes): every bright core is tinted and capped.
#   cloud    2 full-frame cells (800x435 = world 1600x870 at .5): smoke / mist / steam drifting over the frame edges
#   light    1 full-frame cell, additive: the scene's light (rays, sky glow, a pool under the foes)
#   ground   floor layers under the foes (square sigils drawn squashed, or 1024x557 floor cells)
#   sprites  painted particles and the scene's key pieces (see each theme)
# Writes assets/vfx/legacy-ult/<hero>/lu-<key>-<sha8>.webp and assets/vfx/legacy-ult/scenes.json (the clip table the
# runtime copies as LEGACY_ULT_SCENE_ART). Usage: python3 scripts/hero/build-legacy-ult-scenes.py [--preview DIR]
import os, sys, json, hashlib, io, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ult_backdrops'))
import numpy as np
from PIL import Image, ImageDraw
import paint as P
import themes as T
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'assets', 'vfx', 'legacy-ult')
W, H, S = T.W, T.H, T.S
WG, HG, SG = T.WG, T.HG, T.SG
CAP = .9   # brightest channel of any additive core (never white)

def cap(rgb):
    return np.clip(rgb, 0, CAP)

# ---------------------------------------------------------------- shared painters
def tinted_flame(seed, w, h, pal):
    W2, H2 = w * 2, h * 2; xx, yy = P.grid(W2, H2); u = (xx - W2 / 2) / (W2 * .5); v = yy / H2
    st = lambda sd, cell, o: np.asarray(Image.fromarray(P.fbm(sd, W2, H2 // 4 + 8, cell, o), 'F').resize((W2, H2 + 32), Image.BICUBIC))[:H2]
    n = st(seed, 10, 4); n2 = st(seed + 1, 5, 3)
    bend = (n - .5) * 1.5 * (1 - v) ** 1.6 + np.sin(v * 5 + seed) * .12 * (1 - v)
    width = .08 + .62 * v ** .9 * (1 - .25 * P.ss(.85, 1, v))
    d = np.abs(u - bend) / width
    shape = (1 - P.ss(.35, 1.0, d)) * P.ss(.0, .5, v + (n2 - .5) * .55) * (1 - P.ss(.9, 1, v))
    heat = P.blur(shape * (.35 + .75 * v) * (.8 + .45 * (n2 - .5)), 1.4)
    rgb = P.ramp(np.clip(heat * 1.15, 0, 1), pal) * P.ss(0, .12, heat)[..., None]
    return P.to_rgb8(cap(rgb)).resize((w, h), Image.LANCZOS)

def glow(size, colhex, core=18, halo=3, hal_a=.3):
    xx, yy = P.grid(size, size); c = size / 2; r = np.hypot(xx - c + .5, yy - c + .5) / c
    g = (np.exp(-r * r * core) + np.exp(-r * r * halo) * hal_a) * (1 - P.ss(.85, 1, r))
    return P.to_rgb8(cap(g[..., None] * P.col(colhex)))

def poly_mask(w, h, polys, ss=3):
    im = Image.new('L', (w * ss, h * ss), 0); d = ImageDraw.Draw(im)
    for pts in polys: d.polygon([(x * ss, y * ss) for x, y in pts], fill=255)
    return np.asarray(im.resize((w, h), Image.LANCZOS)).astype(np.float32) / 255

def line_mask(w, h, lines, ss=3):
    """lines: list of (points, width) in pixel units"""
    im = Image.new('L', (w * ss, h * ss), 0); d = ImageDraw.Draw(im)
    for pts, wd in lines:
        q = [(x * ss, y * ss) for x, y in pts]; ww = max(1, int(wd * ss))
        d.line(q, fill=255, width=ww, joint='curve')
        for x, y in q[:1] + q[-1:]: d.ellipse((x - ww / 2, y - ww / 2, x + ww / 2, y + ww / 2), fill=255)
    return np.asarray(im.resize((w, h), Image.LANCZOS)).astype(np.float32) / 255

def bolt(seed, w=128, h=512, core='#e8dcff', halo='#8a5cff', branch=True):
    """lightning from the top edge to the bottom centre: midpoint-displaced, forked, lilac core, violet halo"""
    rng = np.random.default_rng(seed)
    def path(x0, y0, x1, y1, rough, depth):
        pts = [(x0, y0), (x1, y1)]
        for _ in range(depth):
            nxt = [pts[0]]
            for (ax, ay), (bx, by) in zip(pts, pts[1:]):
                L = math.hypot(bx - ax, by - ay); mx = (ax + bx) / 2 + rng.normal(0, rough * L * .5); my = (ay + by) / 2 + rng.normal(0, rough * L * .08)
                nxt += [(mx, my), (bx, by)]
            pts = nxt
        return pts
    main = path(w * .5 + rng.normal(0, w * .12), 0, w * .5, h * .985, .32, 7)
    lines = [(main, 3.2)]
    if branch:
        for k in range(4):
            i = rng.integers(len(main) // 6, len(main) * 3 // 4); x, y = main[i]
            ex = np.clip(x + rng.choice([-1, 1]) * rng.uniform(.2, .45) * w, 4, w - 4); ey = y + rng.uniform(.1, .28) * h
            lines.append((path(x, y, ex, ey, .35, 5), 1.6))
    m = line_mask(w, h, lines)
    g = P.blur(m, 2.5) * 1.6 + P.blur(m, 8) * .9 + P.blur(m, 22) * .45
    rgb = g[..., None] * P.col(halo) + (m ** 1.2)[..., None] * P.col(core)
    fade = (P.ss(0, .06, np.arange(h) / h) * (1 - P.ss(.97, 1, np.arange(h) / h)))[:, None, None]
    return P.to_rgb8(cap(rgb * fade))

def crescent(seed, w=512, h=192, core='#ffd0e0', col='#ff3a78', thick=.16, streaks=7):
    """a blade crescent sweeping left to right (additive): sharp tinted edge, hot thin core, speed streaks behind"""
    xx, yy = P.grid(w * 2, h * 2); u = (xx - w) / w; v = (yy - h * 2) / (h * 2)
    R = 1.05; r = np.hypot(u, (v + .02) * 1.6); th = np.arctan2(v, u)
    t = np.clip((th + math.pi) / math.pi, 0, 1)            # 0 left .. 1 right along the upper arc
    wid = thick * np.sin(t * math.pi) ** .8
    edge = R - r
    band = (edge > 0) * (edge < wid) * 1.0
    band = P.blur(band, 1.2)
    rim = np.exp(-(edge / .012) ** 2) * np.sin(t * math.pi) ** .6
    n = P.fbm(seed, w * 2, h * 2, 14, 3)
    st = np.zeros_like(u)
    rng = np.random.default_rng(seed)
    for k in range(streaks):
        rr = R - rng.uniform(.02, thick * 1.4); a0 = rng.uniform(.05, .5); a1 = a0 + rng.uniform(.25, .5)
        st += np.exp(-((r - rr) / .006) ** 2) * P.ss(a0, a0 + .1, t) * (1 - P.ss(a1 - .1, a1, t)) * rng.uniform(.3, .8)
    g = band * (.35 + .5 * n) * (.4 + .6 * t) + st * .6
    rgb = g[..., None] * P.col(col) + rim[..., None] * P.col(core) * .95 + P.blur(band + rim, 10)[..., None] * P.col(col) * .5
    return P.to_rgb8(cap(rgb)).resize((w, h), Image.LANCZOS)

def sigil(size, col, accent, seed, petals=0, star=0, trigrams=False, spokes=0, runes=24, rings=((.95, .008), (.9, .004), (.62, .006), (.57, .003), (.3, .005))):
    """a magic circle (additive, drawn squashed on the floor): rings, ticks, rune glyphs, optional petals/star/trigrams"""
    rng = np.random.default_rng(seed)
    xx, yy = P.grid(size, size); c = size / 2; u = (xx - c) / c; v = (yy - c) / c; r = np.hypot(u, v); th = np.arctan2(v, u)
    g = np.zeros_like(r)
    for r0, wd in rings: g += np.exp(-((r - r0) / wd) ** 2)
    g += (np.cos(th * 96) > .9) * P.ss(.905, .912, r) * (1 - P.ss(.935, .942, r)) * .8
    lines = []
    for i in range(runes):   # small glyphs between the outer rings
        a = i / runes * 2 * math.pi; cx, cy = c + math.cos(a) * c * .765, c + math.sin(a) * c * .765; s = c * .045
        for _ in range(3):
            p0 = (cx + rng.uniform(-s, s), cy + rng.uniform(-s, s)); p1 = (cx + rng.uniform(-s, s), cy + rng.uniform(-s, s))
            lines.append(([p0, p1], size * .0035))
    if star:
        k = star; step = 3 if star == 8 else 2
        pts = [(c + math.cos(i * 2 * math.pi / k - math.pi / 2) * c * .57, c + math.sin(i * 2 * math.pi / k - math.pi / 2) * c * .57) for i in range(k)]
        for i in range(k): lines.append(([pts[i], pts[(i + step) % k]], size * .004))
    if trigrams:
        for i in range(8):
            a = i * math.pi / 4; ca, sa = math.cos(a), math.sin(a); code = rng.integers(0, 8)
            for j in range(3):
                rr = c * (.4 + j * .045); half = c * .07
                bx, by = c + ca * rr, c + sa * rr; tx, ty = -sa, ca
                if (code >> j) & 1:
                    lines.append(([(bx - tx * half, by - ty * half), (bx + tx * half, by + ty * half)], size * .009))
                else:
                    lines.append(([(bx - tx * half, by - ty * half), (bx - tx * half * .25, by - ty * half * .25)], size * .009))
                    lines.append(([(bx + tx * half * .25, by + ty * half * .25), (bx + tx * half, by + ty * half)], size * .009))
    if spokes:
        for i in range(spokes):
            a = i * 2 * math.pi / spokes + rng.uniform(-.02, .02)
            lines.append(([(c + math.cos(a) * c * .3, c + math.sin(a) * c * .3), (c + math.cos(a) * c * .57, c + math.sin(a) * c * .57)], size * .003))
    if lines: g += line_mask(size, size, lines) * 1.1
    if petals:
        for i in range(petals):
            a = i * 2 * math.pi / petals - math.pi / 2; lu = u * math.cos(-a) - v * math.sin(-a); lv = u * math.sin(-a) + v * math.cos(-a)
            e = (((lu - .3) / .26) ** 2 + (lv / .11) ** 2)
            g += np.exp(-((np.sqrt(e) - 1) / .05) ** 2) * .9
    g = np.clip(g, 0, 1.4) * (r < 1.02)
    gl = P.blur(g, size * .006) * 1.1 + P.blur(g, size * .022) * .55
    return P.to_rgb8(cap(g[..., None] * P.col(accent) * .85 + gl[..., None] * P.col(col)))

def puff(seed, size, pal, alpha=.9):
    """a soft lit cloud puff (RGBA) for steam, mist and smoke particles"""
    xx, yy = P.grid(size, size); c = size / 2; r = np.hypot(xx - c, yy - c) / c
    d, sh = P.smoke(seed, size, size, size / 4, light=(-.4, -.9), warpamt=size * .06)
    a = P.ss(.35, .7, d * (1 - P.ss(.45, 1, r)) * 1.6) * alpha
    return P.to_rgba8(P.ramp(sh * .8 + d * .25, pal), a)

def mist_cells(seeds, pal, light=(0, 1), cell=120, top=300, side=250, bot=160, dens=1.0, alpha=.9, streak=None):
    out = []
    for s in seeds:
        c, a = T.smoke_cell(s, pal, light=light, cell=cell, top=top, side=side, bot=bot, dens=dens, warpamt=40, alpha=alpha)
        if streak:
            xx, yy = P.grid(W, H); st = P.fbm(s + 9, W * 4, H // 3, 30, 3)
            st = np.asarray(Image.fromarray(st, 'F').resize((W, H), Image.BICUBIC))
            k = P.ss(.6, .8, st) * T.frame_mask(xx, yy, S, top=top, side=side) * .7
            c = c * (1 - k[..., None] * .5) + k[..., None] * P.col(streak) * .5; a = np.clip(a + k * .25, 0, 1)
        out.append(P.to_rgba8(c, a))
    return T.stack(out)

def floor_cell(fn):
    """a 1024x557 floor cell baked around world (1150,560)"""
    xx, yy = P.grid(WG, HG); X = xx / SG; Y = yy / SG
    return fn(X, Y, np.hypot(X - 1150, (Y - 560) / .42))

# ---------------------------------------------------------------- the ten scenes
def ky_van():
    """Thiên Lôi Châm Trận: a thunderstorm closes over the field, a golden thunder array turns under the foes, and every
    needle of the array calls a bolt down from the storm onto its foe; the needles stay planted, crackling"""
    pal = [(0, '#03030c'), (.4, '#0d0c26'), (.66, '#2a2160'), (.86, '#6a52c8'), (1, '#b8a4ff')]
    cloud = mist_cells((501, 502), pal, light=(0, 1), cell=130, top=360, side=240, bot=120, dens=1.05, alpha=.96)
    xx, yy = P.grid(W, H); X = xx / S; Y = yy / S
    sky = (1 - P.ss(0, 360, Y)) * (.5 + .7 * P.fbm(503, W, H, 70, 4))
    light = sky[..., None] * P.col('#5a3ad0') * .55 + T.pool(1150, 560, 560, 220, '#7a5cff', .32, seed=504) + T.pool(1150, 560, 300, 120, '#d8a84a', .18, seed=505)
    light += T.rays((1150, -60), .6, 2.5, 506, width_cell=46, thr=(.62, .86), reach=(300, 700), col='#8a70ff', gain=.28, yfade=(500, 900))
    array = sigil(1024, '#9a6cff', '#ffd27a', 507, trigrams=True, star=8, runes=32)
    def scorch(X, Y, r):
        return r
    sc = [bolt(510 + i) for i in range(3)]
    sprites = [glow(64, '#b48cff', 26, 4, .35), glow(64, '#ffc86a', 40, 6, .3), glow(64, '#8a6cff', 10, 2.2, .45), glow(64, '#e0c8ff', 80, 9, .2)]
    # the golden needle: a long tapered spike with a lit edge (RGBA, drawn upright, tip at the bottom)
    nw, nh = 48, 384; xx2, yy2 = P.grid(nw, nh); u = (xx2 - nw / 2) / (nw / 2); v = yy2 / nh
    prof = .5 * (1 - v) ** .7 * P.ss(0, .04, v) + .02; body = np.clip(1 - np.abs(u) / prof, 0, 1)
    m = P.ss(0, .25, body); lit = P.ss(.2, .9, body) * (u < .1)
    rgb = P.ramp(.3 + .6 * lit + .1 * P.fbm(520, nw, nh, 6, 2), [(0, '#4a2a08'), (.5, '#b8801e'), (.8, '#ffd070'), (1, '#ffeab0')])
    head = np.exp(-(((u) / .9) ** 2 + ((v - .08) / .05) ** 2)); m = np.clip(m + head * .9, 0, 1); rgb = rgb + head[..., None] * P.col('#ffd890') * .4
    needle = P.to_rgba8(cap(rgb), m)
    # a scorch star where a bolt lands (RGBA)
    s = 256; xx3, yy3 = P.grid(s, s); c = s / 2; uu = (xx3 - c) / c; vv = (yy3 - c) / c; rr = np.hypot(uu, vv); th = np.arctan2(vv, uu)
    rays_ = np.zeros_like(rr)
    rng = np.random.default_rng(521)
    for k in range(11):
        a = rng.uniform(0, 6.28); L = rng.uniform(.5, .95); d = np.abs(np.sin(th - a)) * rr
        rays_ = np.maximum(rays_, (d < .045 * (1 - rr / L)) * (np.cos(th - a) > 0) * (rr < L) * 1.0)
    blot = np.exp(-(rr / .32) ** 2) * (.6 + .5 * P.fbm(522, s, s, 10, 3))
    a = np.clip(P.blur(rays_, 1.5) * .9 + blot, 0, .92) * (rr < 1)
    scorch = P.to_rgba8(np.ones((s, s, 3)) * P.col('#08050e') + (P.blur(rays_, 3) * .6)[..., None] * P.col('#6a3ad0'), a)
    return dict(cloud=cloud, light=P.to_rgb8(cap(light)), ground=[('array', array, 1, 1)],
                sprites=[('bolt', T.sheet(sc, 3, 128, 512, 'RGB'), 3, 1), ('glow', T.sheet(sprites, 4, 64, 64, 'RGB'), 4, 1),
                         ('needle', needle, 1, 1), ('scorch', scorch, 1, 1)])

def linh_dong():
    """Hồn quét ba lượt: the field turns into a ghost river at night; will-o'-wisps with hollow eyes stream across the
    foes on each sweep, pulling their souls up; on the last sweep a silence seal flares under every foe"""
    pal = [(0, '#010608'), (.42, '#06161c'), (.68, '#12404a'), (.88, '#2e8a90'), (1, '#7ad8d0')]
    cloud = mist_cells((531, 532), pal, light=(0, 1), cell=110, top=300, side=260, bot=200, dens=1.0, alpha=.9)
    xx, yy = P.grid(W, H); X = xx / S; Y = yy / S
    light = T.pool(1150, 560, 620, 200, '#2ad0c8', .3, seed=533) + T.pool(450, 560, 420, 150, '#1a8a90', .1, seed=534)
    light += (1 - P.ss(0, 300, Y))[..., None] * P.col('#0a4a5a') * .35 * (.6 + .6 * P.fbm(535, W, H, 60, 4))[..., None]
    # spirit river: a flowing band of glyph-water across the floor (additive)
    def river(X, Y, r):
        band = np.exp(-((Y - 560 - 30 * np.sin(X / 260)) / 120) ** 2)
        flow = P.fbm(536, WG, HG, 26, 4); flow2 = P.fbm(537, WG, HG, 8, 3)
        lines = np.exp(-((np.sin(X / 18 + flow * 9 + Y / 40) - .96) / .03) ** 2)
        g = band * (lines * .7 + P.ss(.55, .8, flow) * .5 + P.ss(.7, .8, flow2) * .4) * (1 - P.ss(400, 900, np.abs(X - 1150)))
        return P.to_rgb8(cap(g[..., None] * P.col('#3ae0d0') * .8 + (P.blur(g, 6) * .5)[..., None] * P.col('#2a7aff')))
    seal = sigil(512, '#5ae8e0', '#c8b4ff', 538, petals=0, star=6, spokes=12, runes=12, rings=((.95, .012), (.82, .006), (.5, .01)))
    wisps = []
    for i, pal2 in enumerate([[(0, '#000000'), (.25, '#062a30'), (.5, '#0f8a8a'), (.75, '#3ae0d0'), (1, '#c8fff6')],
                              [(0, '#000000'), (.25, '#0a1a3a'), (.5, '#2a5ad0'), (.75, '#6aa8ff'), (1, '#d0e8ff')],
                              [(0, '#000000'), (.25, '#1a0a30'), (.5, '#6a3ad0'), (.75, '#a88aff'), (1, '#ead8ff')]]):
        f = np.asarray(tinted_flame(540 + i, 96, 160, pal2)).astype(np.float32) / 255
        # two hollow eyes and a mouth in the head of the flame: the ghost looks back at you
        xx4, yy4 = P.grid(96, 160)
        for ex in (36, 60):
            f *= (1 - .85 * np.exp(-(((xx4 - ex) / 6) ** 2 + ((yy4 - 104) / 8.5) ** 2)))[..., None]
        f *= (1 - .7 * np.exp(-(((xx4 - 48) / 9) ** 2 + ((yy4 - 126) / 4) ** 2)))[..., None]
        wisps.append(Image.fromarray((f * 255).astype(np.uint8), 'RGB'))
    orbs = [glow(64, '#5ae8e0', 30, 5, .35), glow(64, '#8ab4ff', 30, 5, .35), glow(64, '#c8fff4', 90, 10, .2), glow(64, '#2a8aff', 12, 2.5, .45)]
    return dict(cloud=cloud, light=P.to_rgb8(cap(light)), ground=[('river', floor_cell(river), 1, 1), ('seal', seal, 1, 1)],
                sprites=[('wisp', T.sheet(wisps, 3, 96, 160, 'RGB'), 3, 1), ('glow', T.sheet(orbs, 4, 64, 64, 'RGB'), 4, 1)])

def co_nuong():
    """Cổ Độc: a poison bog opens under the foes, the gu moths swarm out of her sleeves and dive onto them two by two,
    the bog boils, and on the last pair it bursts into venom geysers"""
    pal = [(0, '#040208'), (.42, '#140a1c'), (.66, '#2e1a3e'), (.86, '#5a8a2a'), (1, '#a8e05a')]
    cloud = mist_cells((551, 552), pal, light=(0, 1), cell=120, top=320, side=250, bot=170, dens=1.0, alpha=.92)
    light = T.pool(1150, 580, 560, 200, '#6ae02a', .3, seed=553) + T.pool(1150, 560, 320, 120, '#b04ae0', .2, seed=554)
    xx, yy = P.grid(W, H); Y = yy / S
    light += (1 - P.ss(0, 320, Y))[..., None] * P.col('#3a1a5a') * .35 * (.6 + .6 * P.fbm(555, W, H, 60, 4))[..., None]
    def bog(X, Y, r):
        n = P.fbm(556, WG, HG, 30, 4); edge = 1 - P.ss(.75, 1.0, r / 520 + (n - .5) * .5)
        tex = P.fbm(557, WG, HG, 9, 3); spots = P.ss(.66, .74, P.fbm(558, WG, HG, 14, 3))
        rgb = P.ramp(.25 + .5 * tex + .3 * spots, [(0, '#05020a'), (.4, '#1a0a24'), (.7, '#3a1a4a'), (.9, '#4a7a1a'), (1, '#8ad02a')])
        rim = np.exp(-((r / 520 + (n - .5) * .5 - .78) / .05) ** 2) * .8
        rgb = rgb + rim[..., None] * P.col('#6ad02a') * .6
        return P.to_rgba8(cap(rgb), np.clip(edge * .92 + rim * .3, 0, 1))
    def sheen(X, Y, r):
        n = P.fbm(559, WG, HG, 30, 4); inside = 1 - P.ss(.7, .95, r / 520 + (n - .5) * .5)
        b = P.ss(.74, .8, P.fbm(560, WG, HG, 12, 3)) + P.ss(.8, .86, P.fbm(561, WG, HG, 5, 2)) * .6
        return P.to_rgb8(cap((b * inside)[..., None] * P.col('#8ae03a') * .7 + (P.blur(b * inside, 5) * .5)[..., None] * P.col('#c04ae0')))
    # gu moth, wings up and wings down (RGBA)
    moths = []
    for f in (0, 1):
        s = 72; xx5, yy5 = P.grid(s, s); c = s / 2; u = (xx5 - c) / c; v = (yy5 - c) / c
        span = .95 if f == 0 else .55; lift = -.25 if f == 0 else .25
        wings = np.zeros_like(u)
        for sgn in (-1, 1):
            for (ox, oy, rx, ry) in ((.45, -.12 + lift * .5, .5, .34), (.3, .2 + lift * .3, .32, .24)):
                wings = np.maximum(wings, (((u - sgn * ox * span) / (rx * span)) ** 2 + ((v - oy) / ry) ** 2 < 1) * 1.0)
        body = ((u / .09) ** 2 + (v / .42) ** 2 < 1) * 1.0
        m = P.blur(np.maximum(wings, body), .8)
        eye = sum(np.exp(-(((u - sgn * .5 * span) / .11) ** 2 + ((v + .1 - lift * .5) / .1) ** 2)) for sgn in (-1, 1))
        tex = P.fbm(570 + f, s, s, 4, 2)
        rgb = P.ramp(.3 + .4 * tex + .5 * np.abs(u), [(0, '#1a0a24'), (.5, '#5a2a7a'), (.8, '#9a5ac0'), (1, '#c8f06a')])
        rgb = rgb * (1 - body[..., None] * .7) + eye[..., None] * P.col('#a8f04a') * .9
        moths.append(P.to_rgba8(cap(rgb), m))
    bub = np.asarray(T.bubble(64)).astype(np.float32) / 255 * P.col('#a8ff80') / P.col('#bff6ff').max()
    sp = [moths[0], moths[1], P.to_rgba8(np.ones((64, 64, 3)) * P.col('#3a1a4a'), np.zeros((64, 64)))]
    drop = T.ink_drop(575, 64, 'drop')
    dd = np.asarray(drop).astype(np.float32) / 255
    drop = P.to_rgba8(cap(P.ramp(dd[..., 0] * 0 + .5 + .4 * (1 - dd[..., 3]), [(0, '#2a0a3a'), (1, '#8ad02a')])), dd[..., 3])
    geyser = [tinted_flame(580 + i, 96, 256, [(0, '#000000'), (.2, '#140620'), (.45, '#4a1a6a'), (.7, '#6ad02a'), (.9, '#b8f06a'), (1, '#e0ffb0')]) for i in range(3)]
    glows = [glow(64, '#8ae03a', 30, 5, .35), glow(64, '#c04ae0', 30, 5, .35), Image.fromarray((np.clip(bub, 0, CAP) * 255).astype(np.uint8), 'RGB'), glow(64, '#e0ffa0', 90, 10, .2)]
    return dict(cloud=cloud, light=P.to_rgb8(cap(light)), ground=[('bog', floor_cell(bog), 1, 1), ('sheen', floor_cell(sheen), 1, 1)],
                sprites=[('moth', T.sheet(moths, 2, 72, 72, 'RGBA'), 2, 1), ('drop', drop, 1, 1), ('geyser', T.sheet(geyser, 3, 96, 256, 'RGB'), 3, 1),
                         ('glow', T.sheet(glows, 4, 64, 64, 'RGB'), 4, 1)])

def tieu_phong():
    """Tam Điệp Phong Bạo: a gale tears across the field, leaves streaming; wave one is crescent wind blades through
    every row, wave two raises a tornado on every foe, wave three is one giant cyclone over the whole formation"""
    pal = [(0, '#06100c'), (.42, '#123024'), (.68, '#3a7a5a'), (.88, '#8ad0aa'), (1, '#d0f0e0')]
    cloud = mist_cells((591, 592), pal, light=(-.4, -.9), cell=140, top=300, side=230, bot=140, dens=.95, alpha=.86, streak='#c8f0dc')
    xx, yy = P.grid(W, H); X = xx / S; Y = yy / S
    light = T.rays((150, -80), .1, 1.3, 593, width_cell=60, thr=(.6, .84), reach=(400, 900), col='#b8f0d0', gain=.3, yfade=(400, 900))
    light += T.pool(1150, 560, 560, 210, '#4ae0a0', .26, seed=594)
    # the swirl the wind cuts into the dust under the foes (additive, square, drawn squashed and spun)
    s = 1024; xx6, yy6 = P.grid(s, s); c = s / 2; u = (xx6 - c) / c; v = (yy6 - c) / c; r = np.hypot(u, v); th = np.arctan2(v, u)
    arms = np.exp(-((np.sin(th * 3 + np.log(r + .05) * 5.5) - .9) / .1) ** 2)
    n = P.fbm(595, s, s, 30, 4)
    g = arms * P.ss(.08, .3, r) * (1 - P.ss(.7, 1, r)) * (.4 + .9 * n) + np.exp(-((r - .92) / .02) ** 2) * .5
    swirl = P.to_rgb8(cap(g[..., None] * P.col('#7af0b8') * .7 + P.blur(g, 10)[..., None] * P.col('#2aa07a') * .6))
    blades = [crescent(596 + i, 512, 192, '#e0fff0', '#3ae0a0', thick=.13, streaks=9) for i in range(2)]
    # tornado column (additive): helix bands round a funnel, wide at the top
    tw, th_ = 192, 512; xx7, yy7 = P.grid(tw * 2, th_ * 2); u = (xx7 - tw) / tw; v = yy7 / (th_ * 2)
    rad = .14 + .8 * (1 - v) ** 1.3; inside = np.clip(1 - np.abs(u) / rad, 0, 1)
    nn = P.fbm(598, tw * 2, th_ * 2, 20, 4)
    ph = np.arcsin(np.clip(u / rad, -1, 1)) + v * 34 + nn * 3
    bands = np.exp(-((np.sin(ph) - .8) / .25) ** 2) * inside ** .5 + inside ** 3 * .25
    edge = np.exp(-((inside - .06) / .07) ** 2) * .5 * (inside > 0)
    g = (bands * .7 + edge) * P.ss(0, .08, v) * (1 - P.ss(.9, 1, v)) * (.5 + .8 * nn)
    torn = P.to_rgb8(cap(g[..., None] * P.col('#8af0c0') * .8 + P.blur(g, 8)[..., None] * P.col('#2ab088') * .5)).resize((tw, th_), Image.LANCZOS)
    leaves = []
    for i, colh in enumerate(['#4aa83a', '#8ac83a', '#c8b83a', '#2a7a4a']):
        z = 48; im = Image.new('RGBA', (z * 3, z * 3), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
        rng = np.random.default_rng(600 + i); L = z * 1.25; Wd = L * rng.uniform(.3, .42)
        cc = np.array(P.col(colh)) * 255; d.polygon(T.leaf_poly(z * 1.5, z * 1.5, L, Wd, rng.uniform(0, 3.14)), fill=tuple(int(x) for x in cc) + (255,))
        a = rng.uniform(0, 3.14); d.line((z * 1.5 - math.cos(a) * L * .9, z * 1.5 - math.sin(a) * L * .9, z * 1.5 + math.cos(a) * L * .9, z * 1.5 + math.sin(a) * L * .9), fill=tuple(int(x * .55) for x in cc) + (255,), width=3)
        leaves.append(im.resize((z, z), Image.LANCZOS))
    glows = [glow(64, '#8af0c0', 30, 5, .35), glow(64, '#d0ffe8', 90, 10, .2)]
    return dict(cloud=cloud, light=P.to_rgb8(cap(light)), ground=[('swirl', swirl, 1, 1)],
                sprites=[('blade', T.sheet(blades, 1, 512, 192, 'RGB'), 1, 2), ('tornado', torn, 1, 1), ('leaf', T.sheet(leaves, 4, 48, 48, 'RGBA'), 4, 1),
                         ('glow', T.sheet(glows, 2, 64, 64, 'RGB'), 2, 1)])

def tich_dao():
    """Tam Ảnh Đoạt Mệnh: a blood moon rises, petals fall; a flower mark opens under each foe and fills with every
    strike, three crescent shadows cut through them, and the execution blooms into a great crimson flower"""
    pal = [(0, '#040106'), (.42, '#16061a'), (.66, '#3a0a2e'), (.86, '#8a1a4a'), (1, '#e05a8a')]
    cloud = mist_cells((611, 612), pal, light=(0, 1), cell=120, top=320, side=250, bot=150, dens=1.0, alpha=.92)
    xx, yy = P.grid(W, H); X = xx / S; Y = yy / S
    light = np.exp(-np.hypot(X - 1200, Y - 120) / 240)[..., None] * P.col('#ff3a5a') * .55 + np.exp(-np.hypot(X - 1200, Y - 120) / 700)[..., None] * P.col('#8a1a4a') * .4
    light += T.pool(1150, 560, 560, 200, '#ff3a78', .25, seed=613)
    moon = np.asarray(T.moon_disc(256)).astype(np.float32) / 255
    moon = moon.mean(2, keepdims=True) * P.col('#ff5a5a') * 1.1 + P.blur(moon.mean(2), 6)[..., None] * P.col('#8a0a2a') * .5
    mark = sigil(512, '#ff3a78', '#ffb0c8', 614, petals=5, runes=15, rings=((.95, .01), (.88, .004), (.2, .008)))
    slashes = [crescent(615 + i, 512, 160, '#ffc8d8', '#d01a5a', thick=.11, streaks=6) for i in range(2)]
    # the execution bloom: a five-petal flower of light (additive)
    s = 384; xx8, yy8 = P.grid(s, s); c = s / 2; u = (xx8 - c) / c; v = (yy8 - c) / c; r = np.hypot(u, v); th = np.arctan2(v, u)
    pet = np.clip(np.cos(th * 5 / 2) ** 2, 0, 1) ** 1.5; shape = r < (.25 + .7 * pet)
    g = P.blur(shape * 1.0, 3) * (.3 + .7 * (1 - r)) + np.exp(-((r - (.25 + .7 * pet)) / .03) ** 2) * .9 * (r < 1)
    veins = np.exp(-((np.sin(th * 15) ) / .1) ** 2) * shape * .25
    bloom = P.to_rgb8(cap((g + veins)[..., None] * P.col('#ff2a6a') * .85 + P.blur(g, 12)[..., None] * P.col('#a01a8a') * .6))
    petals = []
    for i, cols in enumerate([('#5a0a2a', '#c01a4a', '#ff6a8a'), ('#3a0a3a', '#8a1a7a', '#e06ac0'), ('#6a0a1a', '#e02a3a', '#ff8a8a'), ('#4a0a2a', '#b02a6a', '#ff9ac0')]):
        xx9, yy9 = P.grid(48, 48); cc = 24; u = (xx9 - cc) / 20; v = (yy9 - cc) / 14
        m = (u * u + v * v < 1) * 1.0; m = np.clip(m - np.exp(-(((u - .95) / .2) ** 2 + (v / .2) ** 2)) * 1.5, 0, 1); m = P.blur(m, .7)
        t = .5 + .5 * (1 - np.hypot(u, v)) + (P.fbm(620 + i, 48, 48, 5, 2) - .5) * .3
        petals.append(P.to_rgba8(P.ramp(np.clip(t, 0, 1), [(0, cols[0]), (.6, cols[1]), (1, cols[2])]), m))
    glows = [glow(64, '#ff3a78', 30, 5, .35), glow(64, '#ffb0c8', 90, 10, .2)]
    return dict(cloud=cloud, light=P.to_rgb8(cap(light)), ground=[('mark', mark, 1, 1)],
                sprites=[('moon', P.to_rgb8(cap(moon)), 1, 1), ('slash', T.sheet(slashes, 1, 512, 160, 'RGB'), 1, 2), ('bloom', bloom, 1, 1),
                         ('petal', T.sheet(petals, 4, 48, 48, 'RGBA'), 4, 1), ('glow', T.sheet(glows, 2, 64, 64, 'RGB'), 2, 1)])

def hong_thuong():
    """Kinh Hồng Phá Trận: a crimson dusk over a battlefield, red feathers drifting; a golden war formation glows on
    the ground, and every thrust from above rains crimson lances onto all the foes (no shake, no flash: owner 26/10)"""
    pal = [(0, '#060202'), (.42, '#1e0806'), (.66, '#4a140a'), (.86, '#a0381a'), (1, '#f08a4a')]
    cloud = mist_cells((631, 632), pal, light=(.3, -.95), cell=130, top=320, side=250, bot=140, dens=.95, alpha=.88)
    xx, yy = P.grid(W, H); X = xx / S; Y = yy / S
    light = (1 - P.ss(0, 320, Y))[..., None] * P.col('#c03a1a') * .45 * (.6 + .6 * P.fbm(633, W, H, 70, 4))[..., None]
    light += T.rays((1500, -100), 1.9, 2.9, 634, width_cell=60, thr=(.6, .84), reach=(400, 900), col='#ff8a3a', gain=.3, yfade=(500, 900))
    light += T.pool(1150, 560, 560, 210, '#ff5a2a', .24, seed=635)
    form = sigil(1024, '#ff6a2a', '#ffd08a', 636, star=0, spokes=36, runes=36, rings=((.96, .006), (.9, .012), (.6, .004), (.56, .01), (.18, .01)))
    # a crimson lance falling point-down (additive): a hot gold tip, a long red trail
    lw, lh = 64, 512; xx2, yy2 = P.grid(lw, lh); u = (xx2 - lw / 2) / (lw / 2); v = yy2 / lh
    wid = .06 + .5 * v ** 3; core = np.exp(-(u / (wid * .35)) ** 2); body = np.exp(-(u / wid) ** 2)
    g = body * v ** 1.6 * .8 + core * v ** 2.5
    tip = np.exp(-((u / .3) ** 2 + ((v - .96) / .035) ** 2))
    lance = P.to_rgb8(cap(g[..., None] * P.col('#e01a2a') + (core * v ** 6)[..., None] * P.col('#ffb05a') * .8 + tip[..., None] * P.col('#ffd08a') * .9))
    feathers = []
    for i, cols in enumerate([('#3a0604', '#b0181a', '#ff5a3a'), ('#4a0a04', '#d0301a', '#ffa05a')]):
        fw, fh = 48, 128; xx3, yy3 = P.grid(fw * 2, fh * 2); u = (xx3 - fw) / fw; v = yy3 / (fh * 2)
        rach = .06 * np.sin(v * 3 + i); vane = .55 * np.sin(np.clip(v, 0, 1) * math.pi) ** .7 * (1 - .3 * v)
        d = (u - rach); m = (np.abs(d) < vane) * (v > .04) * (v < .97) * 1.0
        barbs = .6 + .4 * np.sin((v * 90 - np.abs(d) * 30))
        nick = (np.sin(v * 13 + i * 2) > .93) * (np.abs(d) > vane * .5)
        m = P.blur(m * (1 - nick), 1)
        rgb = P.ramp(np.clip(.2 + .6 * (1 - np.abs(d) / np.maximum(vane, 1e-3)) * barbs, 0, 1), [(0, cols[0]), (.6, cols[1]), (1, cols[2])])
        rgb = rgb + np.exp(-(d / .03) ** 2)[..., None] * P.col('#ffd0a0') * .5
        feathers.append(P.to_rgba8(cap(rgb), m).resize((fw, fh), Image.LANCZOS))
    glows = [glow(64, '#ff6a2a', 30, 5, .35), glow(64, '#ffc06a', 60, 8, .25), glow(64, '#e01a2a', 14, 3, .45)]
    return dict(cloud=cloud, light=P.to_rgb8(cap(light)), ground=[('form', form, 1, 1)],
                sprites=[('lance', lance, 1, 1), ('feather', T.sheet(feathers, 2, 48, 128, 'RGBA'), 2, 1), ('glow', T.sheet(glows, 3, 64, 64, 'RGB'), 3, 1)])

def bach_dien():
    """Bạch Diện: the field drops into a void of masks; pale masks open their eyes in the dark around the frame, a giant
    mask rises behind the target, shadow hands climb its legs, and at the hit the mask cracks and shatters"""
    pal = [(0, '#020206'), (.45, '#0a0a1a'), (.7, '#1e1e3a'), (.88, '#3a3a6a'), (1, '#7a7ab0')]
    cloud = mist_cells((651, 652), pal, light=(0, 1), cell=120, top=320, side=270, bot=180, dens=1.05, alpha=.95)
    xx, yy = P.grid(W, H); X = xx / S; Y = yy / S
    light = T.pool(1150, 560, 360, 150, '#4a5aff', .3, seed=653) + T.rays((1150, -120), 1.35, 1.8, 654, width_cell=30, thr=(.5, .8), reach=(500, 700), col='#6a7aff', gain=.35, yfade=(700, 900))
    def mask(cracked, size=384):
        s = size * 2; xx2, yy2 = P.grid(int(s * .86), s); c = s * .43; u = (xx2 - c) / (s * .4); v = (yy2 - s * .5) / (s * .48)
        hw = .82 * np.sqrt(np.clip(1 - ((v + .08) / 1.0) ** 2, 0, 1)) * (1 - .42 * P.ss(.05, 1, v))
        m = (np.abs(u) < hw) * 1.0
        eye = np.zeros_like(u); pupil = np.zeros_like(u)
        for sgn in (-1, 1):
            lu = (u - sgn * .33); lv = (v + .1) - sgn * lu * .5
            eye = np.maximum(eye, np.clip(1 - (lu / .19) ** 2 - (lv / (.06 * np.clip(1 - (lu / .19) ** 2, 0, 1) ** .5 + 1e-3)) ** 2, 0, 1) ** .3 * ((np.abs(lu) < .19) * 1.0))
            pupil = np.maximum(pupil, np.exp(-((lu / .045) ** 2 + (lv / .035) ** 2)))
        mouth = np.exp(-((u / .1) ** 2 + ((v - .56 + .25 * u * u) / .022) ** 2))
        holes = P.blur(eye, 1.0)
        shade = .5 + .5 * np.clip(1 - np.hypot(u / .9, (v + .2) / 1.1), 0, 1) ** .6 + (P.fbm(655, xx2.shape[1], s, 10, 3) - .5) * .18
        rgb = P.ramp(np.clip(shade, 0, 1), [(0, '#2e2c38'), (.45, '#7e7a8a'), (.75, '#b2acba'), (1, '#cec8d2')])
        blush = sum(np.exp(-(((u - sg * .42) / .14) ** 2 + ((v - .2) / .1) ** 2)) for sg in (-1, 1)) * .35
        rgb = rgb * (1 - blush[..., None]) + blush[..., None] * P.col('#8a2a3a')
        dot = np.exp(-((u / .035) ** 2 + ((v + .55) / .035) ** 2))
        rgb = rgb * (1 - mouth[..., None]) + mouth[..., None] * P.col('#a0141e') + dot[..., None] * P.col('#c01a2a') * .9
        brow = np.exp(-(((np.abs(u) - .33) / .17) ** 2 + ((v + .3 + np.abs(u) * .25) / .025) ** 2)) * .8
        rgb = rgb * (1 - brow[..., None]) + brow[..., None] * P.col('#3a0a14')
        glow_ = P.blur(pupil, 5) * 1.4
        rgb = rgb * (1 - holes[..., None]) + holes[..., None] * P.col('#0c0306') + pupil[..., None] * P.col('#ff2a3a') * .9 + glow_[..., None] * P.col('#c0101a') * .6
        a = np.clip(P.blur(m, 1.2), 0, 1)
        if cracked:
            st = P.crack_strokes(656, n_main=7, L=s * .5, w0=s * .012, cx=c * 1.05, cy=s * .38, squash=1.0)
            cm = P.draw_strokes(st, xx2.shape[1], s, 1.0)
            rgb = rgb * (1 - cm[..., None]) + cm[..., None] * P.col('#ff3a4a') * .85 + P.blur(cm, 4)[..., None] * P.col('#a0101a') * .5
            a = np.clip(a - cm * .3, 0, 1)
        return P.to_rgba8(cap(rgb), a).resize((int(size * .86), size), Image.LANCZOS)
    masks = [mask(False), mask(True)]
    shards = []
    rng = np.random.default_rng(657)
    for i in range(4):
        pts = [(32 + rng.uniform(-28, 28), 32 + rng.uniform(-28, 28)) for _ in range(3 + i % 2)]
        m = poly_mask(64, 64, [pts]); sh = .55 + .4 * P.fbm(658 + i, 64, 64, 8, 2)
        rgb = P.ramp(sh, [(0, '#5a5668'), (1, '#c8c2d0')]); rim = np.clip(m - P.blur(m, 1.5), 0, 1) * 3
        shards.append(P.to_rgba8(cap(rgb + rim[..., None] * P.col('#ff3a4a') * .6), m))
    # shadow hand / tendril reaching up (RGBA, base at the bottom)
    tend = []
    for i in range(2):
        tw, th_ = 96, 256; rng = np.random.default_rng(660 + i); pts = []; x = tw / 2; y = th_ - 4
        for k in range(14):
            pts.append((x, y)); x += rng.normal(0, 6) + math.sin(k * .7 + i) * 4; y -= th_ / 15
        m = line_mask(tw, th_, [(pts[j:j + 2], 22 * (1 - j / 15) + 2) for j in range(13)])
        for f in range(4):   # fingers at the top
            a = -math.pi / 2 + (f - 1.5) * .35; fx, fy = pts[-1]
            m = np.maximum(m, line_mask(tw, th_, [([(fx, fy), (fx + math.cos(a) * 26, fy + math.sin(a) * 30)], 5)]))
        rgb = np.ones((th_, tw, 3)) * P.col('#05040c') + (P.blur(m, 3) - m).clip(0, 1)[..., None] * P.col('#4a3aa0')
        tend.append(P.to_rgba8(rgb, np.clip(m * .95, 0, 1)))
    glows = [glow(64, '#ff2a3a', 40, 6, .3), glow(64, '#5a6aff', 20, 4, .4)]
    return dict(cloud=cloud, light=P.to_rgb8(cap(light)), ground=[],
                sprites=[('mask', T.sheet(masks, 2, int(384 * .86), 384, 'RGBA'), 2, 1), ('shard', T.sheet(shards, 4, 64, 64, 'RGBA'), 4, 1),
                         ('hand', T.sheet(tend, 2, 96, 256, 'RGBA'), 2, 1), ('glow', T.sheet(glows, 2, 64, 64, 'RGB'), 2, 1)])

def luc_anh_inkfall(px=48, py=40, scale=.75):
    """Owner 19/12/2026: "sửa 1 chút xíu ở lục ảnh ulti mực trên trời rớt xuống đang dính 4 mép frame nặng".
    The authored ink cloud of Lục Anh's ultimate was painted inside a paper rectangle in each 320x220 cell: a faint
    dark wash fills the rectangle and the ink is cut straight at its four sides. Lift the wash off, then let the ink go
    on past the old cut by mirroring the rim outward and dissolving it along a ragged, fixed edge."""
    src = os.path.join(ROOT, 'assets', 'characters', 'luc-anh', 'ultimate_vfx-atlas.webp')
    im = Image.open(src).convert('RGBA'); a = np.asarray(im).astype(np.float32) / 255
    cw, ch, cols, rows = 320, 220, 8, 8
    al = a[..., 3]; ys, xs = np.nonzero(al > 0)
    # the painted rectangle (same in every cell)
    cx0 = min(x % cw for x in xs[::97]); cx1 = max(x % cw for x in xs[::97]) + 1
    cy0 = min(y % ch for y in ys[::97]); cy1 = max(y % ch for y in ys[::97]) + 1
    cx0, cy0, cx1, cy1 = cx0 + 3, cy0 + 3, cx1 - 3, cy1 - 3      # drop the anti-aliased rim of the old cut
    NW, NH = cw + 2 * px, ch + 2 * py
    rx0, ry0, rx1, ry1 = cx0 + px, cy0 + py, cx1 + px, cy1 + py
    yy, xx = np.mgrid[0:NH, 0:NW].astype(np.float32)
    dx = np.maximum(np.maximum(rx0 - xx, xx - (rx1 - 1)), 0); up = np.maximum(ry0 - yy, 0); dn = np.maximum(yy - (ry1 - 1), 0)
    n = P.fbm(731, NW, NH, 26, 4)
    side = min(rx0, NW - rx1) - 2; top = ry0 - 2; bot = 30
    # how far the ink may run past the cut: far upward (smoke rises), well out to the sides, barely below (the floor)
    reach = np.where(up > 0, top, np.where(dn > 0, bot, side)).astype(np.float32)
    d = np.hypot(dx, up + dn)
    fade = (1 - P.ss(0, reach * (.3 + .7 * n), d)) * (1 - P.ss(reach * .85, reach, d))
    # nearest point on the old cut, to read how dense the ink was there
    nx = np.clip(xx, rx0, rx1 - 1).astype(int) - rx0; ny = np.clip(yy, ry0, ry1 - 1).astype(int) - ry0
    out = np.zeros((rows * NH, cols * NW, 4), np.float32)
    for f in range(64):
        c = a[(f // cols) * ch:(f // cols + 1) * ch, (f % cols) * cw:(f % cols + 1) * cw][cy0:cy1, cx0:cx1]
        t = c[..., 3]
        t = t * P.ss(.06, .2, t)             # the paper wash (alpha ~.06-.09) goes, the ink stays
        c = np.dstack([c[..., :3], t])
        big = np.pad(c, ((ry0, NH - ry1), (rx0, NW - rx1), (0, 0)), mode='reflect')
        dense = P.ss(.02, .28, P.blur(t, 5)[ny, nx])   # only where the ink was thick at the cut does it run on
        outside = (d > 0).astype(np.float32)
        big[..., 3] *= (1 - outside) + outside * fade * dense
        out[(f // cols) * NH:(f // cols + 1) * NH, (f % cols) * NW:(f % cols + 1) * NW] = big
    img = P.to_rgba8(out[..., :3], out[..., 3])
    sw, sh = int(round(NW * scale)), int(round(NH * scale))
    img = img.resize((sw * cols, sh * rows), Image.LANCZOS)
    return img

def luc_anh():
    """Lục Anh: the field becomes a sumi-e painting: ink mountains rise in the distance, ink rain falls on the foes,
    two great brush strokes cross them and an ensō closes round the formation; gold leaf drifts. Camera stays still."""
    pal = [(0, '#0a0908'), (.45, '#2a2722'), (.7, '#5a554a'), (.88, '#8a8274'), (1, '#b8ae9a')]
    cloud = mist_cells((671, 672), pal, light=(-.3, -.9), cell=130, top=330, side=250, bot=170, dens=.95, alpha=.85)
    xx, yy = P.grid(W, H); X = xx / S; Y = yy / S
    light = T.pool(1150, 560, 560, 210, '#d0a44a', .16, seed=673) + (1 - P.ss(0, 300, Y))[..., None] * P.col('#6a5a3a') * .18
    # distant ink mountains along the top of the frame (RGBA, full width)
    mw, mh = 800, 260; xx2, yy2 = P.grid(mw, mh); Xm = xx2 / mw * 1600; Ym = yy2
    mnt = np.zeros((mh, mw), np.float32); rgb = np.zeros((mh, mw, 3), np.float32)
    for layer, (base, amp, dark, sd) in enumerate([(150, 90, .45, 674), (190, 70, .7, 675), (225, 40, .95, 676)]):
        ridge = base - amp * (P.fbm(sd, mw, 4, 60, 4)[1] - .3) * 2.2 - amp * .5 * np.sin(Xm[0] / 380 + sd)
        body = P.ss(-6, 6, Ym - ridge[None, :]) * (1 - P.ss(mh * .6, mh, Ym) * .3)
        wash = P.ss(0, 70, Ym - ridge[None, :]); tone = dark * (1 - .55 * wash) * (.8 + .4 * P.fbm(sd + 10, mw, mh, 20, 3))
        a = body * (.55 + .45 * (1 - wash)) * (1 - P.ss(mh * .7, mh, Ym))
        rgb = rgb * (1 - a[..., None]) + (np.ones((mh, mw, 3)) * P.col('#0c0a08') * (1 - tone)[..., None] * 0 + P.col('#141210') * tone[..., None] + P.col('#6a6458') * (1 - tone)[..., None]) * a[..., None]
        mnt = mnt + a * (1 - mnt)
    mountains = P.to_rgba8(rgb / np.maximum(mnt, 1e-3)[..., None], mnt * .92)
    # the ensō: one brush circle, heavy start, dry open end (RGBA)
    s = 1024; xx3, yy3 = P.grid(s, s); c = s / 2; u = (xx3 - c) / c; v = (yy3 - c) / c; r = np.hypot(u, v); th = (np.arctan2(v, u) + math.pi * 1.25) % (2 * math.pi) / (2 * math.pi)
    width = .07 * (1 - .65 * th) * P.ss(0, .03, th) * (1 - P.ss(.9, .97, th)) + .004
    hair = P.fbm(677, s, s, 6, 3); dry = .1 + .9 * P.ss(.4, 1, th)
    body = np.clip(1 - np.abs(r - .86 - .015 * np.sin(th * 9)) / width, 0, 1)
    a = P.ss(0, .15, body) * P.ss(dry * .5, dry * .5 + .2, hair * .8 + body * .3)
    enso = P.to_rgba8(np.ones((s, s, 3)) * P.col('#06050a'), np.clip(P.blur(a, .8), 0, 1))
    strokes = [T.brush_stroke(678 + i, 1024, 192) for i in range(2)]
    st2 = []
    for im in strokes:   # recolour the violet wet rim of Khaos's brush to warm ink
        arr = np.asarray(im).astype(np.float32) / 255; g = arr[..., :3].mean(2, keepdims=True)
        st2.append(P.to_rgba8(np.clip(g * P.col('#8a6a3a') * 1.6 + .01, 0, 1), arr[..., 3]))
    drops = [T.ink_drop(680, 96, 'drop'), T.ink_drop(681, 96, 'splat'), T.ink_drop(682, 96, 'splat')]
    dr2 = []
    for im in drops:
        arr = np.asarray(im).astype(np.float32) / 255; g = arr[..., :3].mean(2, keepdims=True)
        dr2.append(P.to_rgba8(np.clip(g * P.col('#7a6440') * 1.4, 0, 1), arr[..., 3]))
    gold = [glow(64, '#e0b04a', 60, 8, .25), glow(64, '#ffd27a', 120, 14, .15)]
    return dict(cloud=cloud, light=P.to_rgb8(cap(light)), ground=[('enso', enso, 1, 1)],
                sprites=[('mountains', mountains, 1, 1), ('stroke', T.sheet(st2, 1, 1024, 192, 'RGBA'), 1, 2), ('drop', T.sheet(dr2, 3, 96, 96, 'RGBA'), 3, 1),
                         ('glow', T.sheet(gold, 2, 64, 64, 'RGB'), 2, 1),
                         ('inkfall', luc_anh_inkfall(), 8, 8)])

def ong_pho():
    """Ông Phở: the arena fills with the steam of a night kitchen; a pool of golden broth spreads under the foes, then a
    giant wave of broth rolls over them with star anise, chilli and noodles flying, and the steam bursts up after it"""
    pal = [(0, '#0a0604'), (.42, '#2a1a10'), (.66, '#6a4a2a'), (.86, '#c0905a'), (1, '#e8c898')]
    cloud = mist_cells((691, 692), pal, light=(0, 1), cell=110, top=300, side=250, bot=150, dens=.95, alpha=.85)
    xx, yy = P.grid(W, H); X = xx / S; Y = yy / S
    light = T.pool(1150, 560, 580, 220, '#ff9a2a', .3, seed=693) + (1 - P.ss(0, 300, Y))[..., None] * P.col('#8a4a1a') * .3 * (.6 + .6 * P.fbm(694, W, H, 60, 4))[..., None]
    light += T.rays((1150, 900), -2.6, -.55, 695, width_cell=50, thr=(.62, .85), reach=(200, 500), col='#ffb04a', gain=.25, yfade=(1000, 1100))
    def broth(X, Y, r):
        n = P.fbm(696, WG, HG, 30, 4); edge = 1 - P.ss(.75, 1.0, r / 520 + (n - .5) * .4)
        fat = P.ss(.7, .76, P.fbm(697, WG, HG, 7, 3)); swirl = P.fbm(698, WG, HG, 40, 4)
        rgb = P.ramp(.35 + .4 * swirl + .4 * fat, [(0, '#2a1004'), (.4, '#7a3a0a'), (.7, '#c0701a'), (.9, '#f0a83a'), (1, '#ffd88a')])
        return P.to_rgba8(cap(rgb), np.clip(edge * .9, 0, 1))
    # the wave crest (RGBA): rolling body of broth, foam lip, droplets thrown forward
    ww, wh = 768, 320; xx2, yy2 = P.grid(ww, wh); u = xx2 / ww; v = yy2 / wh
    crest = .25 + .35 * np.sin(u * math.pi) ** 1.2 - .12 * np.sin(u * 7 + 1)
    curl = np.exp(-(((u - .78) / .1) ** 2 + ((v - crest - .05) / .08) ** 2))
    body = P.ss(-.02, .02, v - crest) * (1 - P.ss(.85, 1, v)) * P.ss(0, .08, u) * (1 - P.ss(.92, 1, u))
    n = P.fbm(699, ww, wh, 16, 4)
    rgb = P.ramp(np.clip(.3 + .5 * (1 - (v - crest)) + .3 * (n - .5), 0, 1), [(0, '#3a1604'), (.5, '#a0500e'), (.8, '#e09a32'), (1, '#ffd078')])
    foam = np.exp(-((v - crest) / .03) ** 2) * P.ss(.05, .2, u) * (.5 + .6 * P.fbm(700, ww, wh, 5, 2))
    rgb = rgb + foam[..., None] * P.col('#ffe0a8') * .6
    rng = np.random.default_rng(701); dm = np.zeros_like(u)
    for k in range(60):
        px, py = rng.uniform(.6, 1.0), rng.uniform(.0, .6) + .1; rr = rng.uniform(.004, .014)
        dm = np.maximum(dm, ((u - px) ** 2 / (rr * 1.6) ** 2 + (v - py) ** 2 / (rr * 3) ** 2 < 1) * 1.0)
    a = np.clip(body * (.85 + .15 * n) + foam * .5 + dm * .9 + curl * .2, 0, 1)
    wave = P.to_rgba8(cap(rgb), P.blur(a, .8))
    # star anise, a chilli ring, a noodle ribbon, a steam puff
    s = 64; xx3, yy3 = P.grid(s, s); c = s / 2; uu = (xx3 - c) / c; vv = (yy3 - c) / c; rr = np.hypot(uu, vv); th = np.arctan2(vv, uu)
    arm = .25 + .65 * np.abs(np.cos(th * 4)) ** 3; m = P.blur((rr < arm) * 1.0, .8)
    anise = P.to_rgba8(P.ramp(.3 + .5 * (1 - rr / np.maximum(arm, .01)) + .2 * P.fbm(702, s, s, 4, 2), [(0, '#2a0e04'), (.6, '#7a3410'), (1, '#c0702a')]), m)
    ring = np.exp(-((rr - .62) / .2) ** 2); seeds = sum(np.exp(-((uu - .3 * math.cos(a)) ** 2 + (vv - .3 * math.sin(a)) ** 2) / .006) for a in np.linspace(0, 6, 6))
    chili = P.to_rgba8(cap(np.ones((s, s, 3)) * P.col('#c0180a') * (.7 + .4 * P.fbm(703, s, s, 6, 2))[..., None] + seeds[..., None] * P.col('#ffd07a')), np.clip(P.blur((rr < .9) * 1.0, .8) * (ring * .9 + .1) + seeds, 0, 1))
    nw, nh = 256, 64; pts = [(x, 32 + 18 * math.sin(x / 22) + 6 * math.sin(x / 7)) for x in range(4, 252, 4)]
    m = line_mask(nw, nh, [(pts, 5)]); m2 = line_mask(nw, nh, [([(x, y - 9) for x, y in pts[6:]], 4)])
    mm = np.maximum(m, m2)
    noodle = P.to_rgba8(P.ramp(.5 + .5 * (mm - P.blur(mm, 1.2)), [(0, '#c8a870'), (1, '#f0dcb0')]) * .9, mm)
    puffs = [puff(704 + i, 128, [(0, '#5a4a3a'), (.6, '#a89880'), (1, '#d8ccb8')], .75) for i in range(2)]
    glows = [glow(64, '#ffa03a', 30, 5, .35), glow(64, '#ffd08a', 80, 10, .2)]
    return dict(cloud=cloud, light=P.to_rgb8(cap(light)), ground=[('broth', floor_cell(broth), 1, 1)],
                sprites=[('wave', wave, 1, 1), ('bits', T.sheet([anise, chili], 2, 64, 64, 'RGBA'), 2, 1), ('noodle', noodle, 1, 1),
                         ('puff', T.sheet(puffs, 2, 128, 128, 'RGBA'), 2, 1), ('glow', T.sheet(glows, 2, 64, 64, 'RGB'), 2, 1)])

def thay_mo():
    """Thầy Mo: incense smoke and a red ritual circle under the foes; talismans fly out of the shaman's hand, circle the
    formation and slap onto each foe, then all ignite at once into pillars of fire, embers raining, ash drifting"""
    pal = [(0, '#060202'), (.42, '#1e0a06'), (.66, '#3e160c'), (.86, '#7a3a1e'), (1, '#c08a5a')]
    cloud = mist_cells((711, 712), pal, light=(0, 1), cell=120, top=320, side=250, bot=150, dens=1.0, alpha=.9)
    xx, yy = P.grid(W, H); X = xx / S; Y = yy / S
    light = T.pool(1150, 560, 580, 220, '#ff3a1a', .3, seed=713) + T.rays((1150, 700), -2.4, -.75, 714, width_cell=50, thr=(.6, .85), reach=(200, 600), col='#ff6a2a', gain=.25, yfade=(900, 1000))
    light += (1 - P.ss(0, 300, Y))[..., None] * P.col('#5a1a0a') * .3
    circle = sigil(1024, '#ff3a1a', '#ffb05a', 715, star=8, runes=40, spokes=0, rings=((.96, .007), (.92, .012), (.62, .005), (.58, .009), (.25, .006)))
    # talisman: yellow paper, cinnabar glyph strokes, burnt edge (RGBA)
    tal = []
    for i in range(2):
        tw, th_ = 48, 112; rng = np.random.default_rng(716 + i)
        n = P.fbm(718 + i, tw, th_, 6, 3); xx2, yy2 = P.grid(tw, th_)
        m = P.ss(1, 3, np.minimum.reduce([xx2, tw - 1 - xx2, yy2, th_ - 1 - yy2]) + (n - .5) * 4)
        rgb = P.ramp(.55 + .35 * n, [(0, '#8a6a1a'), (.6, '#d8b44a'), (1, '#f0d47a')])
        lines = [([(8, 10), (40, 10)], 3), ([(24, 6), (24, 104)], 3)]
        for k in range(6):
            y0 = 20 + k * 13; lines.append(([(rng.uniform(8, 16), y0), (rng.uniform(30, 40), y0 + rng.uniform(-4, 6))], 2.4))
            lines.append(([(rng.uniform(12, 20), y0 - 4), (rng.uniform(14, 34), y0 + 6)], 2))
        g = line_mask(tw, th_, lines)
        rgb = rgb * (1 - g[..., None]) + g[..., None] * P.col('#b0140a')
        burn = 1 - P.ss(1.5, 5, np.minimum.reduce([xx2, tw - 1 - xx2, yy2, th_ - 1 - yy2]) + (n - .5) * 6)
        rgb = rgb * (1 - burn[..., None] * .6)
        tal.append(P.to_rgba8(cap(rgb), m))
    flames = [tinted_flame(720 + i, 96, 224, [(0, '#000000'), (.18, '#3a0600'), (.4, '#b8200a'), (.62, '#ff5a12'), (.82, '#ffa83a'), (1, '#ffe0a0')]) for i in range(3)]
    ash = []
    for i in range(2):
        s = 24; rng = np.random.default_rng(724 + i); pts = [(12 + rng.uniform(-9, 9), 12 + rng.uniform(-9, 9)) for _ in range(5)]
        m = poly_mask(s, s, [pts]); ash.append(P.to_rgba8(np.ones((s, s, 3)) * P.col('#3a3430') * (.7 + .5 * P.fbm(726 + i, s, s, 4, 2))[..., None], m * .9))
    glows = [glow(64, '#ff6a1a', 30, 5, .35), glow(64, '#ffb05a', 70, 9, .22)]
    return dict(cloud=cloud, light=P.to_rgb8(cap(light)), ground=[('circle', circle, 1, 1)],
                sprites=[('talisman', T.sheet(tal, 2, 48, 112, 'RGBA'), 2, 1), ('flame', T.sheet(flames, 3, 96, 224, 'RGB'), 3, 1),
                         ('ash', T.sheet(ash, 2, 24, 24, 'RGBA'), 2, 1), ('glow', T.sheet(glows, 2, 64, 64, 'RGB'), 2, 1)])

# ---------------------------------------------------------------- authored heroes, second set (owner 21/12/2026)
# "1 và 2 nhé": after the audit of the ultimates made 14-18/12 that only flash once and go out, ten authored heroes get a
# scene of their own too: Đằng Phát (man-eater vines), Khắc Ấn (a jade seal from the sky), Chỉ Diện (paper effigies and
# ghost lanterns), Mộng Diệp (an underwater dream of bubbles), Tàm Ti (silk, cocoons, pale moths), Cân Hồn (a golden
# scale of judgement and verdict tablets), Thiết Hạc (a flock of iron cranes), Thiết Thi (a graveyard: tombs and hands),
# Xích Nhật (a red sun and an eclipse), Trúc Nhân (a bamboo grove that closes into a cage).

def rgba_sheet(cells, cols, cw, ch):
    return T.sheet(cells, cols, cw, ch, 'RGBA')

def vine(seed, w=128, h=384):
    """a thorny curling vine rising from the floor (RGBA): dark green-violet, a lit edge, hooked thorns"""
    rng = np.random.default_rng(seed); Z = 2; pts = []; ph = rng.uniform(0, 6.28); amp = rng.uniform(.14, .24)
    for i in range(60):
        t = i / 59; y = h * (.99 - .93 * t); x = w * (.5 + amp * math.sin(t * 5.2 + ph) * (.3 + t) + .12 * t * math.sin(ph))
        pts.append((x, y))
    lines = [(pts[i:i + 2], 15 * (1 - (i / 59) ** .8) + 2.2) for i in range(59)]
    for k in range(9):   # thorns along the stem
        i = int(rng.uniform(6, 52)); x, y = pts[i]; s = rng.choice([-1, 1]); L = rng.uniform(10, 18) * (1 - i / 70)
        lines.append(([(x, y), (x + s * L, y - L * .6)], 3.2 * (1 - i / 80)))
    curl = []   # the tip curls into a hook
    x0, y0 = pts[-1]
    for i in range(14):
        a = i / 13 * 4.2 + ph; r = 14 * (1 - i / 16); curl.append((x0 + math.cos(a) * r - 10, y0 + math.sin(a) * r * .9))
    lines.append((curl, 3.5))
    m = line_mask(w, h, lines)
    xx, yy = P.grid(w, h); n = P.fbm(seed + 1, w, h, 8, 3)
    edge = np.clip(m - P.blur(m, 2.2), 0, 1) * 2.2
    rgb = P.ramp(.25 + .5 * n + .25 * (1 - yy / h), [(0, '#0a0410'), (.45, '#2a0e3a'), (.75, '#3e5a1a'), (1, '#7a9a2a')])
    rgb = rgb + edge[..., None] * P.col('#c070ff') * .5
    return P.to_rgba8(cap(rgb), m)

def maw_bloom(seed, size=512):
    """a giant man-eater flower opening (RGBA): seven fleshy magenta petals with veins, a dark maw ringed by fangs"""
    Z = 2; s2 = size * Z; xx, yy = P.grid(s2, s2); c = s2 / 2; u = (xx - c) / c; v = (yy - c) / c; r = np.hypot(u, v); th = np.arctan2(v, u)
    n = P.fbm(seed, s2, s2, 24, 4); petals = np.zeros_like(r); vein = np.zeros_like(r)
    for i in range(7):
        a = i * 2 * math.pi / 7 + .2; lu = u * math.cos(-a) - v * math.sin(-a); lv = u * math.sin(-a) + v * math.cos(-a)
        e = ((lu - .52) / .44) ** 2 + (lv / (.26 * (1 - .4 * np.clip(lu, 0, 1)))) ** 2
        petals = np.maximum(petals, (1 - P.ss(.8, 1, e)) * (lu > .05))
        vein += np.exp(-(lv / .012) ** 2) * (lu > .12) * (e < 1) * .7 + np.exp(-((np.abs(lv) - .25 * lu * .6) / .01) ** 2) * (e < .8) * .3
    maw = 1 - P.ss(.16, .22, r)
    fangs = np.zeros_like(r)
    for i in range(14):
        a = i * 2 * math.pi / 14; d = np.abs(((th - a + math.pi) % (2 * math.pi)) - math.pi)
        fangs = np.maximum(fangs, (d < .11 * (1 - (r - .14) / .12)) * (r > .14) * (r < .27))
    a = np.clip(np.maximum(petals, P.ss(.3, .2, r)), 0, 1)
    base = P.ramp(.3 + .45 * n + .35 * np.clip(r, 0, 1), [(0, '#3a0420'), (.4, '#8a0a4a'), (.7, '#d03a7a'), (1, '#ff8aa0')])
    rgb = base * (1 - vein[..., None] * .45) + vein[..., None] * P.col('#ffb0c8') * .25
    rgb = rgb * (1 - maw[..., None] * .9) + maw[..., None] * P.col('#14020a')
    rgb = rgb * (1 - fangs[..., None]) + fangs[..., None] * P.ramp(1 - r * 2, [(0, '#8a7a5a'), (1, '#e8d8b0')])
    shade = P.ss(.3, 1, r) * .35; rgb = rgb * (1 - shade[..., None])
    a = np.maximum(a, maw * (r < .3)); a = np.maximum(a, fangs)
    return P.to_rgba8(cap(rgb), P.blur(a, 1.2)).resize((size, size), Image.LANCZOS)

def dang_phat():
    """Đằng Phát Yêu Cơ: a violet jungle dusk closes in; seed pods glow under the foes and thorn vines coil up round
    each of them; on the hit the vines snap shut on every foe and a giant man-eater flower opens behind the formation;
    spores drift long after"""
    pal = [(0, '#05020a'), (.42, '#140a20'), (.66, '#2c1a3e'), (.86, '#5a3a70'), (1, '#a07ab8')]
    cloud = mist_cells((801, 802), pal, light=(0, 1), cell=120, top=320, side=260, bot=160, dens=1.0, alpha=.9, streak='#3a5a1a')
    xx, yy = P.grid(W, H); X = xx / S; Y = yy / S
    light = T.pool(1150, 560, 560, 210, '#a03ad0', .26, seed=803) + T.pool(1150, 600, 320, 120, '#6ac03a', .16, seed=804)
    light += (1 - P.ss(0, 300, Y))[..., None] * P.col('#3a1a5a') * .3 * (.6 + .6 * P.fbm(805, W, H, 60, 4))[..., None]
    roots = sigil(1024, '#7a2aa0', '#a0e05a', 806, petals=9, runes=0, spokes=27, rings=((.95, .01), (.6, .006), (.3, .008)))
    vines = [vine(810 + i) for i in range(3)]
    bloom = maw_bloom(814)
    pod = [glow(64, '#b05aff', 26, 4, .35), glow(64, '#9ad04a', 40, 6, .3)]
    return dict(cloud=cloud, light=P.to_rgb8(cap(light)), ground=[('roots', roots, 1, 1)],
                sprites=[('vine', rgba_sheet(vines, 3, 128, 384), 3, 1), ('bloom', bloom, 1, 1), ('glow', T.sheet(pod, 2, 64, 64, 'RGB'), 2, 1)])

def jade_seal(seed, size=384):
    """a great jade seal in three-quarter view (RGBA): a coiled-beast knob on a square block; the top face lit, the
    front face mid, the side face in shade, gold band, carved edges"""
    Z = 2; s2 = size * Z; n = P.fbm(seed, s2, s2, 30, 5); n2 = P.fbm(seed + 1, s2, s2, 8, 3); xx, yy = P.grid(s2, s2)
    q = lambda pts: [(x * s2, y * s2) for x, y in pts]
    top = poly_mask(s2, s2, [q([(.14, .5), (.62, .5), (.86, .38), (.38, .38)])], ss=1)
    front = poly_mask(s2, s2, [q([(.14, .5), (.62, .5), (.62, .94), (.14, .94)])], ss=1)
    side = poly_mask(s2, s2, [q([(.62, .5), (.86, .38), (.86, .82), (.62, .94)])], ss=1)
    knob = np.clip(((((xx / s2 - .5) / .2) ** 2 + ((yy / s2 - .3) / .14) ** 2) < 1) * 1.0 + (((xx / s2 - .5) / .12) ** 2 + ((yy / s2 - .41) / .06) ** 2 < 1), 0, 1)
    knob = knob * (yy / s2 < .46)
    jade = lambda t: P.ramp(t, [(0, '#062016'), (.4, '#145a3c'), (.7, '#2e9068'), (1, '#7ad0a8')])
    tex = .35 + .45 * n + .2 * n2
    rgb = jade(tex * 1.05 + .15) * top[..., None] + jade(tex * .85) * front[..., None] + jade(tex * .55) * side[..., None]
    coil = np.exp(-((np.hypot((xx / s2 - .5) / .2, (yy / s2 - .3) / .14) - .55) / .1) ** 2) * knob
    rgb = rgb * (1 - knob[..., None]) + knob[..., None] * jade(tex * .9 + .2 - coil * .5)
    band = np.exp(-((yy / s2 - .56) / .012) ** 2) * front + np.exp(-((yy / s2 - .56 + (xx / s2 - .62) * .5) / .012) ** 2) * side
    rgb = rgb * (1 - band[..., None]) + band[..., None] * P.col('#c89a3a') * (.7 + .3 * n2[..., None])
    m = np.clip(top + front + side + knob, 0, 1)
    edge = np.clip(m - P.blur(m, 3), 0, 1); rgb = rgb + edge[..., None] * P.col('#a8f0c8') * .25
    return P.to_rgba8(cap(rgb), P.blur(m, 1.2)).resize((size, size), Image.LANCZOS)

def seal_print(seed, size=1024):
    """the red imprint the seal leaves on the floor (RGBA, drawn squashed): a cinnabar square, a frame, carved strokes"""
    rng = np.random.default_rng(seed); xx, yy = P.grid(size, size); u = xx / size; v = yy / size; n = P.fbm(seed, size, size, 20, 4)
    sq = (np.abs(u - .5) < .4) * (np.abs(v - .5) < .4) * 1.0
    frame = sq * (1 - ((np.abs(u - .5) < .35) * (np.abs(v - .5) < .35)))
    lines = []
    for col_ in range(2):
        for k in range(5):
            x0 = size * (.22 + col_ * .3 + rng.uniform(0, .08)); y0 = size * (.2 + k * .12)
            lines.append(([(x0, y0), (x0 + size * rng.uniform(.12, .22), y0 + size * rng.uniform(-.02, .03))], size * .025))
            lines.append(([(x0 + size * rng.uniform(0, .15), y0 - size * .04), (x0 + size * rng.uniform(0, .15), y0 + size * .07)], size * .022))
    carve = line_mask(size, size, lines) * sq
    ink = np.clip(frame + carve, 0, 1) * P.ss(.25, .45, n + .2)
    return P.to_rgba8(np.ones((size, size, 3)) * P.col('#a8140e') * (.8 + .4 * n[..., None]), P.blur(ink, 1.5) * .92)

def floor_cracks(seed, size=1024, col_='#ffb05a'):
    """cracks radiating from the centre of a slam (RGBA, drawn squashed): dark splits with a warm glow inside"""
    rng = np.random.default_rng(seed); c = size / 2; lines = []
    for k in range(14):
        a = k / 14 * 2 * math.pi + rng.uniform(-.15, .15); x, y = c, c; pts = [(x, y)]
        for j in range(9):
            a += rng.normal(0, .25); L = size * rng.uniform(.03, .06); x += math.cos(a) * L; y += math.sin(a) * L; pts.append((x, y))
            if rng.random() < .25: lines.append(([(x, y), (x + math.cos(a + rng.choice([-.8, .8])) * L * 1.5, y + math.sin(a + rng.choice([-.8, .8])) * L * 1.5)], size * .004))
        lines.append((pts, size * .009))
    m = line_mask(size, size, lines); r = np.hypot(*(np.array(P.grid(size, size)) - c)) / c
    a = m * (1 - P.ss(.7, 1, r)); g = P.blur(m, size * .006) * (1 - P.ss(.3, .8, r))
    rgb = np.ones((size, size, 3)) * P.col('#140c06') * (1 - g[..., None]) + g[..., None] * P.col(col_) * .7
    return P.to_rgba8(cap(rgb), np.clip(a + g * .5, 0, 1))

def rock_chips(seed, n=3, s=40):
    out = []
    for i in range(n):
        rng = np.random.default_rng(seed + i); pts = [(s / 2 + math.cos(a) * s * rng.uniform(.25, .48), s / 2 + math.sin(a) * s * rng.uniform(.25, .48)) for a in np.linspace(0, 6.28, 7)[:-1]]
        m = poly_mask(s, s, [pts]); n_ = P.fbm(seed + 9 + i, s, s, 5, 2)
        out.append(P.to_rgba8(P.ramp(.3 + .6 * n_, [(0, '#1a2a20'), (.6, '#3a6a4e'), (1, '#8ac0a0')]), m))
    return out

def khac_an():
    """Khắc Ấn Lão Tướng: the sky greys over, a great jade seal sinks out of the clouds above the formation while its
    shadow grows on the floor; on the hit it slams down, the floor cracks, a red seal print stays, and a small seal
    stamps each foe in turn while stone chips fly and dust rolls out"""
    pal = [(0, '#040605'), (.42, '#121a16'), (.66, '#2a3a32'), (.86, '#5a6a5e'), (1, '#a8b8a8')]
    cloud = mist_cells((821, 822), pal, light=(0, 1), cell=130, top=340, side=240, bot=150, dens=1.0, alpha=.92)
    xx, yy = P.grid(W, H); X = xx / S; Y = yy / S
    light = T.rays((1150, -120), 1.3, 1.85, 823, width_cell=60, thr=(.6, .84), reach=(400, 900), col='#8ad0a0', gain=.3, yfade=(700, 900))
    light += T.pool(1150, 560, 540, 200, '#3aa07a', .22, seed=824)
    seal = jade_seal(825)
    prn = seal_print(826)
    crk = floor_cracks(827, col_='#7ad8a0')
    dust = [puff(828 + i, 128, [(0, '#2a2a22'), (.5, '#6a6a5a'), (1, '#b0a890')], .8) for i in range(2)]
    gl = [glow(64, '#3ad08a', 24, 4, .35), glow(64, '#d0a040', 40, 6, .3)]
    return dict(cloud=cloud, light=P.to_rgb8(cap(light)), ground=[('print', prn, 1, 1), ('cracks', crk, 1, 1)],
                sprites=[('seal', seal, 1, 1), ('dust', rgba_sheet(dust, 2, 128, 128), 2, 1), ('chip', rgba_sheet(rock_chips(830), 3, 40, 40), 3, 1),
                         ('glow', T.sheet(gl, 2, 64, 64, 'RGB'), 2, 1)])

def paper_lantern(seed, size=128):
    """a white paper funeral lantern (RGBA) lit cold from inside: ribbed, a black band and a red tassel"""
    xx, yy = P.grid(size, size); c = size / 2; u = (xx - c) / (size * .5); v = (yy - size * .5) / (size * .5)
    shape = (u / .5) ** 2 + (v / .62) ** 2 < 1; m = P.blur(shape.astype(np.float32), 1)
    ribs = .8 + .2 * np.cos(np.arcsin(np.clip(u / .5, -1, 1)) * 9)
    lum = np.clip(1 - np.hypot(u / .5, v / .62), 0, 1) ** .5
    rgb = P.ramp(lum * ribs, [(0, '#2a3a44'), (.5, '#7ab0b8'), (1, '#c8e8e0')])
    band = ((np.abs(v + .52) < .07) | (np.abs(v - .52) < .07)) * shape; rgb = rgb * (1 - band[..., None] * .9)
    tassel = (np.abs(u) < .04) * (v > .6) * (v < .98); m = np.maximum(m, tassel * 1.0); rgb = np.where(tassel[..., None], P.col('#a01a1a'), rgb)
    return P.to_rgba8(cap(rgb), m)

def effigy(seed, w=96, h=160):
    """a paper effigy (hình nhân) cut from white paper (RGBA): round head, painted face, spread arms, folded robe"""
    rng = np.random.default_rng(seed); Z = 2
    head = [(w * .5 + math.cos(a) * w * .16, h * .16 + math.sin(a) * w * .16) for a in np.linspace(0, 6.28, 20)]
    body = [(w * .5, h * .28), (w * .96, h * .42), (w * .9, h * .5), (w * .7, h * .45), (w * .8, h * .98), (w * .2, h * .98), (w * .3, h * .45), (w * .1, h * .5), (w * .04, h * .42)]
    m = poly_mask(w, h, [head, body]); n = P.fbm(seed, w, h, 6, 3); xx, yy = P.grid(w, h)
    rgb = P.ramp(.55 + .35 * n, [(0, '#8a9a96'), (.6, '#c8d4cc'), (1, '#dce6dc')])
    fold = (np.abs(xx - w * .5) < 1) * (yy > h * .5); rgb = rgb * (1 - fold[..., None] * .2)
    face = line_mask(w, h, [([(w * .42, h * .15), (w * .46, h * .15)], 2), ([(w * .54, h * .15), (w * .58, h * .15)], 2), ([(w * .46, h * .22), (w * .54, h * .22)], 1.6)])
    cheek = np.exp(-(((xx - w * .4) / 3) ** 2 + ((yy - h * .19) / 2) ** 2)) + np.exp(-(((xx - w * .6) / 3) ** 2 + ((yy - h * .19) / 2) ** 2))
    rgb = rgb * (1 - face[..., None]) + face[..., None] * P.col('#141414'); rgb = rgb * (1 - cheek[..., None] * .6) + cheek[..., None] * P.col('#c02a2a') * .6
    sash = (np.abs(yy - h * .55) < 3) * m; rgb = rgb * (1 - sash[..., None]) + sash[..., None] * P.col('#a01a1a')
    return P.to_rgba8(cap(rgb), m)

def chi_dien():
    """Chỉ Diện Hồn Sư: a night of white funeral lanterns: they sink on threads over the enemy field, paper effigies
    rise out of the floor in front of each foe as a ghostly guard; on each hit the effigy wraps its foe and goes up in
    cold cyan ghost fire, paper ash and joss flakes float up"""
    pal = [(0, '#020406'), (.42, '#0a1418'), (.66, '#18303a'), (.86, '#3a6a70'), (1, '#80b0b0')]
    cloud = mist_cells((841, 842), pal, light=(0, 1), cell=120, top=330, side=250, bot=150, dens=1.0, alpha=.9)
    xx, yy = P.grid(W, H); X = xx / S; Y = yy / S
    light = T.pool(1150, 560, 560, 210, '#2ad0c0', .22, seed=843) + (1 - P.ss(0, 320, Y))[..., None] * P.col('#0a3a44') * .3
    circle = sigil(1024, '#1ab0a0', '#9af0e0', 844, star=0, runes=48, spokes=12, rings=((.95, .006), (.9, .006), (.62, .004), (.3, .004)))
    lan = [paper_lantern(845 + i) for i in range(2)]
    eff = [effigy(847 + i) for i in range(2)]
    fire = [tinted_flame(849 + i, 96, 224, [(0, '#000000'), (.2, '#021a1e'), (.45, '#0a6a6a'), (.7, '#2ac0b0'), (.88, '#7ae8d0'), (1, '#b0f0e0')]) for i in range(3)]
    ash = []
    for i in range(2):
        s = 24; rng = np.random.default_rng(852 + i); pts = [(12 + rng.uniform(-9, 9), 12 + rng.uniform(-9, 9)) for _ in range(4)]
        ash.append(P.to_rgba8(np.ones((s, s, 3)) * P.col('#b8c8c0') * (.7 + .4 * P.fbm(854 + i, s, s, 4, 2))[..., None], poly_mask(s, s, [pts]) * .85))
    gl = [glow(64, '#2ad0c0', 26, 4, .35), glow(64, '#7af0d8', 50, 8, .22)]
    return dict(cloud=cloud, light=P.to_rgb8(cap(light)), ground=[('circle', circle, 1, 1)],
                sprites=[('lantern', rgba_sheet(lan, 2, 128, 128), 2, 1), ('effigy', rgba_sheet(eff, 2, 96, 160), 2, 1),
                         ('fire', T.sheet(fire, 3, 96, 224, 'RGB'), 3, 1), ('ash', rgba_sheet(ash, 2, 24, 24), 2, 1), ('glow', T.sheet(gl, 2, 64, 64, 'RGB'), 2, 1)])

def soap_bubble(seed, size=128):
    """a big dream bubble (RGB, additive): a thin iridescent rim, a soft highlight, nothing in the middle"""
    xx, yy = P.grid(size, size); c = size / 2; u = (xx - c) / (c * .92); v = (yy - c) / (c * .92); r = np.hypot(u, v); th = np.arctan2(v, u)
    rim = np.exp(-((r - .96) / .045) ** 2) + np.exp(-((r - .88) / .14) ** 2) * .12
    iri = P.ramp(.5 + .5 * np.sin(th * 2 + seed + r * 6), [(0, '#3a8aff'), (.33, '#3ae0c0'), (.66, '#e07aff'), (1, '#3a8aff')])
    hi = np.exp(-(((u + .4) / .2) ** 2 + ((v + .45) / .13) ** 2)) * .7
    rgb = rim[..., None] * iri * .85 + hi[..., None] * P.col('#c0e8f0')
    return P.to_rgb8(cap(rgb * (r < 1.05)[..., None]))

def mong_diep():
    """Mộng Diệp Lang: the field sinks into a dream under water: light shafts and caustics from above, jellyfish
    drifting, rising bubbles; big dream bubbles swell round each foe and burst one after another on the hits, a ring
    of water spray each time"""
    pal = [(0, '#01060a'), (.42, '#062030'), (.66, '#0e4a5a'), (.86, '#2a8a96'), (1, '#7ad0d0')]
    cloud = mist_cells((861, 862), pal, light=(0, -1), cell=130, top=320, side=240, bot=140, dens=.95, alpha=.88)
    xx, yy = P.grid(W, H); X = xx / S; Y = yy / S
    caus = T.caustic_tile(863, 512, 12); ct = np.tile(caus, (2, 2))[:H, :W]
    light = T.rays((900, -200), 1.2, 1.95, 864, width_cell=50, thr=(.58, .84), reach=(500, 900), col='#3ad0e0', gain=.35, yfade=(600, 900))
    light += ct[..., None] * P.col('#2ab0c8') * .14 * (.4 + .6 * P.ss(300, 700, Y))[..., None] + T.pool(1150, 560, 560, 210, '#1a90b0', .22, seed=865)
    ring = sigil(1024, '#1a90c0', '#8ae8f0', 866, petals=6, runes=0, rings=((.95, .008), (.7, .004), (.45, .006)))
    bub = [soap_bubble(867 + i) for i in range(2)]
    jel = [T.jelly(869 + i, 128) for i in range(2)]
    gl = [glow(64, '#3ad0f0', 30, 5, .35), glow(64, '#a0f0ff', 70, 10, .2)]
    spray = []
    for i in range(2):
        rng = np.random.default_rng(871 + i); s = 128; xx2, yy2 = P.grid(s, s); g = np.zeros((s, s), np.float32)
        for k in range(26):
            a = rng.uniform(0, 6.28); rr = rng.uniform(.35, .9) * s / 2; px, py = s / 2 + math.cos(a) * rr, s / 2 + math.sin(a) * rr
            g += np.exp(-(((xx2 - px) / 2.2) ** 2 + ((yy2 - py) / 2.2) ** 2))
        spray.append(P.to_rgb8(cap(g[..., None] * P.col('#7ae0f0'))))
    return dict(cloud=cloud, light=P.to_rgb8(cap(light)), ground=[('ring', ring, 1, 1)],
                sprites=[('bubble', T.sheet(bub, 2, 128, 128, 'RGB'), 2, 1), ('jelly', T.sheet([j.convert('RGB') for j in jel], 2, 128, 128, 'RGB'), 2, 1),
                         ('spray', T.sheet(spray, 2, 128, 128, 'RGB'), 2, 1), ('glow', T.sheet(gl, 2, 64, 64, 'RGB'), 2, 1)])

def cocoon(seed, w=112, h=176):
    """a silk cocoon wound round a foe (RGBA): pale silver silk wrapped in crossing strands, translucent at the rim"""
    xx, yy = P.grid(w, h); u = (xx - w / 2) / (w * .46); v = (yy - h / 2) / (h * .48); r = np.hypot(u, v)
    m = P.blur((r < 1).astype(np.float32), 1.5); n = P.fbm(seed, w, h, 6, 3)
    wrap = np.sin(v * 26 + u * 7 + n * 3) * .5 + .5; wrap2 = np.sin(v * 21 - u * 9 + n * 2) * .5 + .5
    t = .35 + .35 * np.maximum(wrap, wrap2) ** 3 + .2 * (1 - r)
    rgb = P.ramp(t, [(0, '#5a5a62'), (.5, '#a8aab0'), (1, '#d8d6cc')])
    return P.to_rgba8(cap(rgb), m * (.75 + .25 * (1 - r)))

def silk_moth(seed, s=72, up=True):
    xx, yy = P.grid(s, s); u = (xx - s / 2) / (s / 2); v = (yy - s / 2) / (s / 2); au = np.abs(u)
    k = 1.0 if up else .55
    wing = (((au - .45) / .45) ** 2 + ((v + .15 * k) / (.42 * k)) ** 2 < 1) | (((au - .35) / .32) ** 2 + ((v - .35 * k) / (.28 * k)) ** 2 < 1)
    body = ((u / .07) ** 2 + (v / .45) ** 2) < 1; m = P.blur((wing | body).astype(np.float32), .8)
    eye = np.exp(-(((au - .5) / .1) ** 2 + ((v + .12 * k) / .1) ** 2))
    rgb = P.ramp(.4 + .5 * (1 - au), [(0, '#7a7060'), (.6, '#c8c0a8'), (1, '#e0d8c0')]) * (1 - eye[..., None] * .4) + eye[..., None] * P.col('#d09a4a') * .4
    rgb = np.where(body[..., None], P.col('#5a4a3a'), rgb)
    return P.to_rgba8(cap(rgb), m)

def tam_ti():
    """Tàm Ti Lão Mẫu: silk webs hang in the corners of a pale moonlit field; silk threads shoot from the old mother to
    every foe and wind each one into a cocoon; on each hit the cocoon bursts into silk shreds and a swarm of pale moths
    that flutter up and away"""
    pal = [(0, '#040406'), (.42, '#141418'), (.66, '#2e2e36'), (.86, '#6a6a74'), (1, '#b8b8c0')]
    cloud = mist_cells((881, 882), pal, light=(0, 1), cell=120, top=320, side=250, bot=150, dens=1.0, alpha=.9)
    xx, yy = P.grid(W, H); X = xx / S; Y = yy / S
    light = T.rays((300, -150), .6, 1.4, 883, width_cell=60, thr=(.6, .85), reach=(500, 900), col='#c8c0a0', gain=.25, yfade=(600, 900))
    light += T.pool(1150, 560, 540, 200, '#a8a080', .18, seed=884)
    # a hanging web for the corners (RGBA): radial strands, spiral, sagging, dew
    s = 512; xx2, yy2 = P.grid(s, s); lines = []; rng = np.random.default_rng(885)
    for i in range(14):
        a = i / 14 * math.pi * .5 + rng.uniform(-.03, .03); lines.append(([(0, 0), (math.cos(a) * s * 1.2, math.sin(a) * s * 1.2)], 1.6))
    for ring_ in range(12):
        R = s * (.12 + ring_ * .07); pts = []
        for i in range(15):
            a = i / 14 * math.pi * .5; sag = R * .06 * math.sin(i * 1.3 + ring_)
            pts.append((math.cos(a) * (R + sag), math.sin(a) * (R + sag)))
        lines.append((pts, 1.1))
    wm = line_mask(s, s, lines) * (1 - P.ss(.6, 1, np.hypot(xx2, yy2) / s))
    web = P.to_rgba8(np.ones((s, s, 3)) * P.col('#c8c8c0'), wm * .8)
    thread = np.zeros((16, 512), np.float32); yy3 = np.arange(16)[:, None]; xx3 = np.arange(512)[None, :]
    thread = np.exp(-((yy3 - 8) / 1.4) ** 2) * (.6 + .4 * np.sin(xx3 / 9.0) ** 2) + np.exp(-((yy3 - 8) / 4) ** 2) * .25
    thr = P.to_rgb8(cap(thread[..., None] * P.col('#d8d0b0') * .8))
    coc = [cocoon(886 + i) for i in range(2)]
    moths = [silk_moth(888, up=True), silk_moth(889, up=False)]
    shreds = []
    for i in range(2):
        s4 = 48; rng = np.random.default_rng(890 + i); lines4 = [([(rng.uniform(4, 44), rng.uniform(4, 44)) for _ in range(4)], 1.6)]
        shreds.append(P.to_rgba8(np.ones((s4, s4, 3)) * P.col('#d0ccc0'), line_mask(s4, s4, lines4) * .9))
    gl = [glow(64, '#d8c890', 26, 4, .3), glow(64, '#a8a8c0', 50, 8, .2)]
    return dict(cloud=cloud, light=P.to_rgb8(cap(light)), ground=[],
                sprites=[('web', web, 1, 1), ('thread', thr, 1, 1), ('cocoon', rgba_sheet(coc, 2, 112, 176), 2, 1), ('moth', rgba_sheet(moths, 2, 72, 72), 2, 1),
                         ('shred', rgba_sheet(shreds, 2, 48, 48), 2, 1), ('glow', T.sheet(gl, 2, 64, 64, 'RGB'), 2, 1)])

def gold_ramp(t):
    return P.ramp(t, [(0, '#2a1604'), (.35, '#7a4a0e'), (.65, '#c08a2a'), (.85, '#e8c060'), (1, '#f0d898')])

def balance(seed, size=512):
    """the golden scale of judgement (RGBA): a post, a beam, two pans hanging on three chains each"""
    Z = 2; s2 = size * Z; lines = [([(s2 * .5, s2 * .18), (s2 * .5, s2 * .9)], s2 * .028), ([(s2 * .1, s2 * .24), (s2 * .9, s2 * .24)], s2 * .02),
                                   ([(s2 * .36, s2 * .92), (s2 * .64, s2 * .92)], s2 * .03)]
    for cx in (.14, .86):
        for dx in (-.09, 0, .09): lines.append(([(s2 * cx, s2 * .25), (s2 * (cx + dx), s2 * .56)], s2 * .006))
    m = line_mask(s2, s2, lines); xx, yy = P.grid(s2, s2)
    for cx in (.14, .86):
        pan = (((xx - s2 * cx) / (s2 * .12)) ** 2 + ((yy - s2 * .57) / (s2 * .035)) ** 2 < 1) * (yy > s2 * .55); m = np.maximum(m, pan * 1.0)
    orb = np.hypot(xx - s2 * .5, yy - s2 * .17) < s2 * .045; m = np.maximum(m, orb * 1.0)
    n = P.fbm(seed, s2, s2, 20, 3); lit = P.blur(m, s2 * .004)
    rgb = gold_ramp(.45 + .4 * n + .25 * (lit - P.blur(m, s2 * .012)) * 4)
    return P.to_rgba8(cap(rgb), P.blur(m, 1.5)).resize((size, size), Image.LANCZOS)

def verdict_tablet(seed, w=96, h=224):
    """a black lacquer command tablet (lệnh bài) with a gold rim and a red verdict glyph (RGBA)"""
    rng = np.random.default_rng(seed); xx, yy = P.grid(w, h); u = (xx - w / 2) / (w * .42); v = yy / h
    shape = (np.abs(u) < 1) * (v > .1) * (v < .98) * 1.0; top = (np.hypot(u, (v - .14) / .1 * .42) < 1) * 1.0
    m = P.blur(np.maximum(shape, top), 1); rim = m - P.blur((np.abs(u) < .82) * (v > .14) * (v < .95) * 1.0, 1)
    n = P.fbm(seed, w, h, 8, 3); rgb = np.ones((h, w, 3)) * P.col('#0e0a0a') * (.8 + .4 * n[..., None])
    rgb = rgb + np.clip(rim, 0, 1)[..., None] * gold_ramp(.7 + .2 * n)
    lines = [([(w * .5, h * .25), (w * .5, h * .85)], 5)] + [([(w * .3, h * (.32 + k * .14)), (w * .7, h * (.3 + k * .14 + rng.uniform(-.02, .02)))], 4) for k in range(4)]
    g = line_mask(w, h, lines); rgb = rgb * (1 - g[..., None]) + g[..., None] * P.col('#c01a10')
    return P.to_rgba8(cap(rgb), m)

def can_hon():
    """Cân Hồn Phán Quan (single target): the underworld court: a blood-red gloom, a golden scale of judgement rises
    behind the accused and its pans swing; verdict tablets fall and plant themselves round the target; on the hit the
    scale tips down hard, a pillar of red light judges the target and the tablets flare"""
    pal = [(0, '#050102'), (.42, '#180408'), (.66, '#38080e'), (.86, '#6a1a1a'), (1, '#b05a3a')]
    cloud = mist_cells((901, 902), pal, light=(0, 1), cell=120, top=320, side=250, bot=160, dens=1.0, alpha=.92)
    xx, yy = P.grid(W, H); X = xx / S; Y = yy / S
    light = T.pool(1150, 560, 520, 200, '#c01a1a', .24, seed=903) + (1 - P.ss(0, 320, Y))[..., None] * P.col('#4a0a0a') * .3
    seal = sigil(1024, '#c01a1a', '#e8b050', 904, star=0, trigrams=True, runes=32, rings=((.95, .008), (.9, .005), (.6, .007), (.25, .006)))
    # a pillar of red judgement light (additive, tall)
    pw, ph = 192, 512; xx2, yy2 = P.grid(pw, ph); u = (xx2 - pw / 2) / (pw / 2); v = yy2 / ph
    pil = np.exp(-(u / .22) ** 2) * (.4 + .6 * v) + np.exp(-(u / .07) ** 2) * .6
    pil = pil * (.7 + .5 * P.fbm(905, pw, ph, 16, 3)) * P.ss(0, .2, v)
    pillar = P.to_rgb8(cap(pil[..., None] * P.col('#e02a1a') * .8 + (np.exp(-(u / .05) ** 2) * v)[..., None] * P.col('#ffb070') * .5))
    gl = [glow(64, '#ff3a1a', 26, 4, .35), glow(64, '#e8b050', 50, 8, .22)]
    return dict(cloud=cloud, light=P.to_rgb8(cap(light)), ground=[('seal', seal, 1, 1)],
                sprites=[('scale', balance(906), 1, 1), ('tablet', rgba_sheet([verdict_tablet(907), verdict_tablet(908)], 2, 96, 224), 2, 1),
                         ('pillar', pillar, 1, 1), ('glow', T.sheet(gl, 2, 64, 64, 'RGB'), 2, 1)])

def iron_crane(seed, w=192, h=112, up=True):
    """an iron crane in flight seen from below (RGBA): long neck and bill, broad wings, steel blue with a cold rim"""
    Z = 2; W2, H2 = w * Z, h * Z; c = (W2 * .5, H2 * .5)
    body = [(W2 * .3, H2 * .52), (W2 * .55, H2 * .45), (W2 * .72, H2 * .48), (W2 * .55, H2 * .58)]
    neck = [(W2 * .7, H2 * .47), (W2 * .9, H2 * .4), (W2 * .99, H2 * .42), (W2 * .9, H2 * .44), (W2 * .72, H2 * .51)]
    tail = [(W2 * .32, H2 * .5), (W2 * .12, H2 * .45), (W2 * .14, H2 * .55)]
    k = -1 if up else 1
    wy = lambda y: H2 * (.5 + k * (.5 - y))
    wing1 = [(W2 * .4, H2 * .5), (W2 * .6, H2 * .5), (W2 * .56, wy(.3)), (W2 * .48, wy(.14)), (W2 * .4, wy(.02)), (W2 * .37, wy(.1)),
             (W2 * .33, wy(.04)), (W2 * .32, wy(.14)), (W2 * .27, wy(.1)), (W2 * .3, wy(.24)), (W2 * .26, wy(.24)), (W2 * .34, wy(.36))]
    wing2 = [(W2 * .44, H2 * .52), (W2 * .58, H2 * .52), (W2 * .52, H2 * (.5 - k * .1)), (W2 * .42, H2 * (.5 - k * .12))]
    m = poly_mask(W2, H2, [body, neck, tail, wing1, wing2], ss=2); xx, yy = P.grid(W2, H2); n = P.fbm(seed, W2, H2, 10, 3)
    feath = .5 + .5 * np.sin((xx - yy * .3) / 7)
    rgb = P.ramp(.45 + .3 * n + .2 * feath * m, [(0, '#1a222c'), (.5, '#5a6a7a'), (.8, '#98a8b8'), (1, '#c0ccd8')])
    edge = np.clip(m - P.blur(m, 2.5), 0, 1) * 2; rgb = rgb + edge[..., None] * P.col('#8ac0e0') * .5
    crown = np.exp(-(((xx - W2 * .86) / 5) ** 2 + ((yy - H2 * .41) / 4) ** 2)); rgb = rgb * (1 - crown[..., None]) + crown[..., None] * P.col('#c0201a')
    return P.to_rgba8(cap(rgb), m).resize((w, h), Image.LANCZOS)

def iron_feather(seed, w=32, h=112):
    xx, yy = P.grid(w, h); u = (xx - w / 2) / (w / 2); v = yy / h
    vane = .7 * np.sin(np.clip(v, 0, 1) * math.pi) ** .6; m = (np.abs(u) < vane) * (v > .02) * (v < .9) * 1.0
    m = np.maximum(m, (np.abs(u) < .08) * (v > .85) * 1.0); m = P.blur(m, .7)
    rgb = P.ramp(.3 + .5 * (1 - np.abs(u)) + .1 * np.sin(v * 60), [(0, '#141a22'), (.6, '#5a6a7a'), (1, '#a8b4c0')])
    return P.to_rgba8(cap(rgb), m)

def thiet_hac():
    """Thiết Hạc Đạo Nhân (single target): a steel-grey storm sky; a flock of iron cranes wheels high over the target,
    closing in lap after lap with their shadows sweeping the floor; on the hit the whole flock dives onto the target
    at once, iron feathers rain and stay planted round it like blades"""
    pal = [(0, '#030406'), (.42, '#0e1218'), (.66, '#222a34'), (.86, '#4e5a68'), (1, '#9aa6b4')]
    cloud = mist_cells((921, 922), pal, light=(.2, 1), cell=140, top=360, side=240, bot=140, dens=1.05, alpha=.94)
    xx, yy = P.grid(W, H); X = xx / S; Y = yy / S
    light = T.rays((1200, -150), 1.4, 2.0, 923, width_cell=60, thr=(.6, .85), reach=(500, 900), col='#8ab0d0', gain=.28, yfade=(600, 900))
    light += T.pool(1150, 560, 500, 190, '#5a8ab0', .2, seed=924)
    ring = sigil(1024, '#4a7aa0', '#b8d0e8', 925, star=0, spokes=24, runes=0, rings=((.95, .006), (.75, .004), (.5, .006), (.2, .005)))
    cr = [iron_crane(926, up=True), iron_crane(926, up=False)]
    shadow = [P.to_rgba8(np.zeros((112, 192, 3)), np.asarray(c.split()[3]).astype(np.float32) / 255 * .5) for c in cr]
    fe = [iron_feather(928 + i) for i in range(2)]
    gl = [glow(64, '#6ab0e0', 26, 4, .35), glow(64, '#c0d8f0', 60, 9, .2)]
    return dict(cloud=cloud, light=P.to_rgb8(cap(light)), ground=[('ring', ring, 1, 1)],
                sprites=[('crane', rgba_sheet(cr, 2, 192, 112), 2, 1), ('shadow', rgba_sheet(shadow, 2, 192, 112), 2, 1),
                         ('feather', rgba_sheet(fe, 2, 32, 112), 2, 1), ('glow', T.sheet(gl, 2, 64, 64, 'RGB'), 2, 1)])

def tombstone(seed, w=96, h=128):
    rng = np.random.default_rng(seed); xx, yy = P.grid(w, h); u = (xx - w / 2) / (w * .4); v = yy / h
    m = ((np.abs(u) < 1) * (v > .3) * (v < .98)) | (np.hypot(u, (v - .32) / .25 * .4 / .4) < 1) * (v <= .32)
    m = P.blur(m.astype(np.float32), 1); n = P.fbm(seed, w, h, 8, 4)
    rgb = P.ramp(.3 + .6 * n + .1 * (1 - v), [(0, '#14181a'), (.5, '#3a4440'), (1, '#7a8a80')])
    moss = P.ss(.6, .75, P.fbm(seed + 1, w, h, 6, 3)) * (v > .5); rgb = rgb * (1 - moss[..., None] * .7) + moss[..., None] * P.col('#3a5a1a') * .7
    lines = [([(w * .5, h * .4), (w * .5, h * .7)], 3), ([(w * .38, h * .5), (w * .62, h * .5)], 3)]
    g = line_mask(w, h, lines); rgb = rgb * (1 - g[..., None] * .7)
    crk = line_mask(w, h, [([(w * .3, h * .3), (w * .4, h * .45), (w * .35, h * .6)], 1.4)]); rgb = rgb * (1 - crk[..., None] * .8)
    return P.to_rgba8(cap(rgb), m)

def ghoul_hand(seed, w=96, h=160):
    """a rotten hand clawing up out of the ground (RGBA): grey-green skin, long nails"""
    rng = np.random.default_rng(seed); lines = [([(w * .5, h), (w * .5, h * .55)], w * .3)]
    for k, (dx, L) in enumerate([(-.3, .4), (-.12, .5), (.06, .52), (.24, .46)]):
        x0 = w * (.5 + dx * .6); pts = [(x0, h * .58)]; a = -math.pi / 2 + dx * 1.2
        for j in range(3):
            a += rng.uniform(.1, .3) * (1 if dx > 0 else -1) * .5; pts.append((pts[-1][0] + math.cos(a) * h * L / 3, pts[-1][1] + math.sin(a) * h * L / 3))
        lines.append((pts, w * .09))
    lines.append(([(w * .32, h * .7), (w * .12, h * .55), (w * .1, h * .45)], w * .1))
    m = line_mask(w, h, lines); n = P.fbm(seed, w, h, 6, 3); xx, yy = P.grid(w, h)
    rgb = P.ramp(.3 + .5 * n, [(0, '#141a10'), (.6, '#4a5a3a'), (1, '#8a9a6a')])
    fade = 1 - P.ss(.85, 1, yy / h)
    return P.to_rgba8(cap(rgb), m * fade)

def thiet_thi():
    """Thiết Thi Ma Quân (single target): a graveyard in green fog; tombstones heave up out of the floor round the
    target and rotten hands claw out of the earth and grab it; on the hit a geyser of green hellfire bursts out under
    it, bone shards fly, and the tombs sink back as the fog clears"""
    pal = [(0, '#020402'), (.42, '#0a140a'), (.66, '#1a2e16'), (.86, '#3a5a2a'), (1, '#7a9a5a')]
    cloud = mist_cells((941, 942), pal, light=(0, 1), cell=120, top=320, side=250, bot=180, dens=1.05, alpha=.92, streak='#4a7a2a')
    xx, yy = P.grid(W, H); X = xx / S; Y = yy / S
    light = T.pool(1150, 600, 520, 200, '#5ad03a', .22, seed=943) + (1 - P.ss(0, 300, Y))[..., None] * P.col('#1a3a12') * .3
    ring = sigil(1024, '#3aa02a', '#b0f07a', 944, star=5, runes=30, rings=((.95, .008), (.6, .006), (.56, .004)))
    tombs = [tombstone(945 + i) for i in range(3)]
    hands = [ghoul_hand(948 + i) for i in range(2)]
    fire = [tinted_flame(950 + i, 96, 256, [(0, '#000000'), (.2, '#041a02'), (.45, '#1a6a0a'), (.68, '#5ac01a'), (.86, '#a8e85a'), (1, '#d0f0a0')]) for i in range(3)]
    bones = []
    for i in range(2):
        s = 40; rng = np.random.default_rng(953 + i); lines = [([(8, 20 + rng.uniform(-6, 6)), (32, 20 + rng.uniform(-6, 6))], 5)]
        m = line_mask(s, s, lines); xx2, yy2 = P.grid(s, s)
        for ex in (8, 32): m = np.maximum(m, (np.hypot(xx2 - ex, yy2 - 20) < 5) * 1.0)
        bones.append(P.to_rgba8(np.ones((s, s, 3)) * P.col('#c8c0a0') * (.8 + .3 * P.fbm(955 + i, s, s, 4, 2))[..., None], P.blur(m, .8)))
    gl = [glow(64, '#5ad03a', 26, 4, .35), glow(64, '#b0f07a', 60, 9, .22)]
    return dict(cloud=cloud, light=P.to_rgb8(cap(light)), ground=[('ring', ring, 1, 1)],
                sprites=[('tomb', rgba_sheet(tombs, 3, 96, 128), 3, 1), ('hand', rgba_sheet(hands, 2, 96, 160), 2, 1),
                         ('fire', T.sheet(fire, 3, 96, 256, 'RGB'), 3, 1), ('bone', rgba_sheet(bones, 2, 40, 40), 2, 1), ('glow', T.sheet(gl, 2, 64, 64, 'RGB'), 2, 1)])

def xich_nhat():
    """Xích Nhật Đạo Đồng (single target): the sky turns crimson, a giant red sun rises behind the target; a black moon
    slides across it and at the hit the eclipse closes into a ring of fire that pours a flare down onto the target,
    the floor round it scorches in a burning ring and embers rise"""
    pal = [(0, '#060200'), (.42, '#1e0804'), (.66, '#4a1408'), (.86, '#a0401a'), (1, '#e8904a')]
    cloud = mist_cells((961, 962), pal, light=(0, -1), cell=130, top=320, side=250, bot=140, dens=.95, alpha=.88)
    xx, yy = P.grid(W, H); X = xx / S; Y = yy / S
    light = (1 - P.ss(0, 380, Y))[..., None] * P.col('#c0301a') * .4 * (.6 + .6 * P.fbm(963, W, H, 70, 4))[..., None] + T.pool(1150, 560, 540, 200, '#ff5a1a', .24, seed=964)
    s = 512; xx2, yy2 = P.grid(s, s); c = s / 2; r = np.hypot(xx2 - c, yy2 - c) / (s * .5); n = P.fbm(965, s, s, 20, 4)
    disc = (1 - P.ss(.6, .64, r)); granule = .75 + .35 * n
    corona = np.exp(-((r - .64) / .1) ** 2) * (.6 + .6 * P.fbm(966, s, s, 12, 3)) + np.exp(-((r - .64) / .3) ** 2) * .3
    sun = P.to_rgb8(cap(disc[..., None] * P.ramp(granule * (1 - r * .4), [(0, '#5a0a02'), (.5, '#c0300a'), (.8, '#f06a1a'), (1, '#ff9a3a')]) + corona[..., None] * P.col('#ff5a1a') * .8))
    ring_c = np.exp(-((r - .62) / .035) ** 2) + np.exp(-((r - .64) / .14) ** 2) * .55 * (.6 + .7 * P.fbm(967, s, s, 10, 3))
    ring_ = P.to_rgb8(cap(ring_c[..., None] * P.col('#ff6a1a') * .85 + (np.exp(-((r - .615) / .012) ** 2))[..., None] * P.col('#ffc070') * .6))
    moon = P.to_rgba8(np.ones((s, s, 3)) * P.col('#0a0202'), 1 - P.ss(.58, .61, r))
    scorch = sigil(1024, '#ff4a1a', '#ffb05a', 968, star=0, spokes=48, runes=0, rings=((.95, .02), (.85, .008), (.5, .004)))
    flare = [tinted_flame(969 + i, 128, 384, [(0, '#000000'), (.2, '#3a0600'), (.45, '#c0280a'), (.68, '#ff6a1a'), (.86, '#ffa84a'), (1, '#ffd08a')]) for i in range(2)]
    gl = [glow(64, '#ff6a1a', 26, 4, .35), glow(64, '#ffb05a', 60, 9, .22)]
    return dict(cloud=cloud, light=P.to_rgb8(cap(light)), ground=[('scorch', scorch, 1, 1)],
                sprites=[('sun', sun, 1, 1), ('ring', ring_, 1, 1), ('moon', moon, 1, 1), ('flare', T.sheet(flare, 2, 128, 384, 'RGB'), 2, 1),
                         ('glow', T.sheet(gl, 2, 64, 64, 'RGB'), 2, 1)])

def bamboo_stalk(seed, w=64, h=512):
    rng = np.random.default_rng(seed); xx, yy = P.grid(w, h); u = (xx - w / 2) / (w * .32); v = yy / h
    m = (np.abs(u) < 1) * 1.0; n = P.fbm(seed, w, h, 10, 3)
    nodes = np.zeros_like(v); y = rng.uniform(.04, .1)
    while y < 1: nodes += np.exp(-((v - y) / .006) ** 2); y += rng.uniform(.14, .2)
    shade = 1 - np.abs(u) ** 2 * .6 - (u > 0) * .25
    rgb = P.ramp((.35 + .4 * n) * shade, [(0, '#0a1a06'), (.4, '#2a5a12'), (.7, '#5a9a2a'), (1, '#9ac85a')])
    rgb = rgb * (1 - nodes[..., None] * .5) + nodes[..., None] * P.col('#c8d890') * .3
    m = m * (1 - P.ss(.0, .02, -v + .02))
    return P.to_rgba8(cap(rgb), m * (1 - P.ss(.96, 1, v)))

def bamboo_leaf(seed, w=96, h=24):
    xx, yy = P.grid(w, h); u = xx / w; v = (yy - h / 2) / (h / 2)
    wid = np.sin(np.clip(u, 0, 1) * math.pi) ** .6 * (1 - .3 * u); m = P.blur(((np.abs(v) < wid) * 1.0), .6)
    rgb = P.ramp(.4 + .4 * (1 - np.abs(v)) + .1 * u, [(0, '#0a2206'), (.6, '#2a6a14'), (1, '#7ab03a')])
    rgb = rgb + (np.exp(-(v / .08) ** 2) * (u > .05))[..., None] * P.col('#b0d070') * .2
    return P.to_rgba8(cap(rgb), m)

def truc_nhan():
    """Trúc Nhân Võ Cốt (single target): a misty green bamboo grove grows out of the field round the target, stalk after
    stalk shooting up; leaves whirl like knives round it; on the hit the stalks bend in and lock into a cage over the
    target, a burst of leaves and a jade ring on the floor"""
    pal = [(0, '#020402'), (.42, '#081408'), (.66, '#163016'), (.86, '#3a6a3a'), (1, '#8ab08a')]
    cloud = mist_cells((981, 982), pal, light=(0, 1), cell=120, top=320, side=250, bot=160, dens=1.0, alpha=.9)
    xx, yy = P.grid(W, H); X = xx / S; Y = yy / S
    light = T.rays((1100, -150), 1.3, 1.9, 983, width_cell=40, thr=(.62, .86), reach=(400, 900), col='#a0d07a', gain=.28, yfade=(600, 900))
    light += T.pool(1150, 560, 520, 200, '#4ab03a', .2, seed=984)
    ring = sigil(1024, '#3ab05a', '#b0f0a0', 985, petals=0, spokes=16, runes=20, rings=((.95, .01), (.88, .005), (.5, .006)))
    stalks = [bamboo_stalk(986 + i) for i in range(3)]
    leaves = [bamboo_leaf(989 + i) for i in range(2)]
    gl = [glow(64, '#5ad05a', 26, 4, .3), glow(64, '#b0f0a0', 60, 9, .2)]
    return dict(cloud=cloud, light=P.to_rgb8(cap(light)), ground=[('ring', ring, 1, 1)],
                sprites=[('stalk', rgba_sheet(stalks, 3, 64, 512), 3, 1), ('leaf', rgba_sheet(leaves, 2, 96, 24), 2, 1), ('glow', T.sheet(gl, 2, 64, 64, 'RGB'), 2, 1)])

SCENES = {'ky-van': ky_van, 'linh-dong': linh_dong, 'co-nuong': co_nuong, 'tieu-phong': tieu_phong, 'tich-dao': tich_dao,
          'hong-thuong': hong_thuong, 'bach-dien': bach_dien, 'luc-anh': luc_anh, 'ong-pho': ong_pho, 'thay-mo': thay_mo,
          'dang-phat-yeu-co': dang_phat, 'khac-an-lao-tuong': khac_an, 'chi-dien-hon-su': chi_dien, 'mong-diep-lang': mong_diep,
          'tam-ti-lao-mau': tam_ti, 'can-hon-phan-quan': can_hon, 'thiet-hac-dao-nhan': thiet_hac, 'thiet-thi-ma-quan': thiet_thi,
          'xich-nhat-dao-dong': xich_nhat, 'truc-nhan-vo-cot': truc_nhan}

def webp(img):
    b = io.BytesIO(); img.save(b, 'WEBP', quality=88, method=6, **({'exact': True} if img.mode == 'RGBA' else {})); return b.getvalue()

def main():
    prev = sys.argv[sys.argv.index('--preview') + 1] if '--preview' in sys.argv else None
    only = set(sys.argv[sys.argv.index('--only') + 1].split(',')) if '--only' in sys.argv else None
    meta_path = os.path.join(OUT, 'scenes.json')
    meta = json.load(open(meta_path)) if os.path.exists(meta_path) else {}
    for slug, fn in SCENES.items():
        if only and slug not in only: continue
        d = fn(); clips = {}
        rows = [('cloud', d['cloud'], 1, 2), ('light', d['light'], 1, 1)] + list(d['ground']) + list(d['sprites'])
        os.makedirs(os.path.join(OUT, slug), exist_ok=True)
        for f in os.listdir(os.path.join(OUT, slug)):
            if f.startswith('lu-') and f.endswith('.webp'): os.remove(os.path.join(OUT, slug, f))
        for key, img, cols, nrows in rows:
            data = webp(img); name = 'lu-%s-%s.webp' % (key, hashlib.sha256(data).hexdigest()[:8])
            open(os.path.join(OUT, slug, name), 'wb').write(data)
            clips[key] = {'file': name, 'cols': cols, 'rows': nrows, 'cellW': img.width // cols, 'cellH': img.height // nrows,
                          'additive': img.mode == 'RGB'}
            if prev:
                os.makedirs(os.path.join(prev, slug), exist_ok=True); img.save(os.path.join(prev, slug, key + '.png'))
        meta[slug] = clips
        print(slug, {k: v['file'] for k, v in clips.items()})
    json.dump(meta, open(meta_path, 'w'), indent=1, sort_keys=True); open(meta_path, 'a').write('\n')

if __name__ == '__main__':
    main()
