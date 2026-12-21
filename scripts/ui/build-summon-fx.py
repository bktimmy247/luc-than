#!/usr/bin/env python3
"""Bake the summon-altar VFX atlas (owner 21/12/2026: "phần triệu hồi vfx chưa đẹp cần làm lại").

Every shape the summon screen draws at run time comes from this atlas: the runtime only moves, scales, rotates,
tints and fades these cells (docs/VFX-HUONG-DAN-CHI-TIET.md 0.4: no bare canvas geometry, no ctx.filter, no
per-pixel work while playing). Masks are white + alpha and are tinted once per palette at run time; the jade shards
and the smoke are baked in colour. Fixed seed, so a rebuild gives the same bytes.

Usage: python3 scripts/ui/build-summon-fx.py
Writes assets/ui/summon/summon-fx-<sha8>.webp and prints the cell table for src/ui/summon-fx.js.
"""
import hashlib, io, json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT_DIR = os.path.join(ROOT, 'assets', 'ui', 'summon')
RNG = np.random.default_rng(20261221)


# ---------- helpers ----------
def blur(a, s):
    """Gaussian blur (sigma s px) with FFT; edges wrap but every cell has an empty margin."""
    if s <= 0:
        return a
    h, w = a.shape
    fy = np.fft.fftfreq(h)[:, None]
    fx = np.fft.fftfreq(w)[None, :]
    k = np.exp(-2 * (math.pi ** 2) * (s ** 2) * (fx ** 2 + fy ** 2))
    return np.real(np.fft.ifft2(np.fft.fft2(a) * k))


def value_noise(h, w, cells_y, cells_x, rng, wrap_x=False):
    gy, gx = cells_y + 2, cells_x + (0 if wrap_x else 2)
    g = rng.random((gy, gx))
    ys = np.linspace(0, cells_y, h, endpoint=False)
    xs = np.linspace(0, cells_x, w, endpoint=False)
    y0 = np.floor(ys).astype(int); x0 = np.floor(xs).astype(int)
    ty = ys - y0; tx = xs - x0
    ty = ty * ty * (3 - 2 * ty); tx = tx * tx * (3 - 2 * tx)
    x1 = (x0 + 1) % gx if wrap_x else x0 + 1
    a = g[y0][:, x0]; b = g[y0][:, x1]; c = g[y0 + 1][:, x0]; d = g[y0 + 1][:, x1]
    ty = ty[:, None]; tx = tx[None, :]
    return a * (1 - tx) * (1 - ty) + b * tx * (1 - ty) + c * (1 - tx) * ty + d * tx * ty


def fbm(h, w, base_y, base_x, octaves, rng, wrap_x=False):
    out = np.zeros((h, w)); amp = 1.0; tot = 0.0
    for o in range(octaves):
        out += amp * value_noise(h, w, base_y * 2 ** o, base_x * 2 ** o, rng, wrap_x)
        tot += amp; amp *= 0.5
    return out / tot


def polar_fbm(r, th, ang_cells, rad_cells, octaves, rng):
    """fbm sampled in (radius, angle) so streaks run around or out of a ring, wrapping cleanly at +-pi."""
    R, A = 256, 2048
    grid = fbm(R, A, rad_cells, ang_cells, octaves, rng, wrap_x=True)
    ri = np.clip((r * (R - 1)).astype(int), 0, R - 1)
    ai = (((th + math.pi) / (2 * math.pi)) * A).astype(int) % A
    return grid[ri, ai]


def smooth(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def polar(n):
    y, x = np.mgrid[0:n, 0:n].astype(float)
    c = (n - 1) / 2
    dx = (x - c) / (n * 0.49); dy = (y - c) / (n * 0.49)
    return np.hypot(dx, dy), np.arctan2(dy, dx)


def band(r, at, width, soft=1.0):
    return np.exp(-((r - at) / (width * soft)) ** 2)


def with_glow(line, n, s1, s2, k1=0.55, k2=0.3):
    g = line + k1 * blur(line, n * s1) + k2 * blur(line, n * s2)
    return np.clip(g, 0, 1)


def seg_dist(px, py, ax, ay, bx, by):
    vx, vy = bx - ax, by - ay
    wx, wy = px - ax, py - ay
    t = np.clip((wx * vx + wy * vy) / max(1e-9, vx * vx + vy * vy), 0, 1)
    return np.hypot(wx - t * vx, wy - t * vy)


# ---------- cells ----------
def rune_inner(n=512):
    """Jade summoning seal for the altar's top disc: rim with ticks, sixteen seal-script glyph cells, eight
    trigrams, a cloud-scroll wave and a small centre ring. Drawn flat; the runtime squashes it onto the altar."""
    r, th = polar(n)
    rng = np.random.default_rng(11)
    line = np.zeros_like(r)
    px = 1.0 / (n * 0.49)  # one pixel in r units
    for at, w in ((0.965, 2.2), (0.905, 1.4), (0.635, 1.8), (0.585, 1.1), (0.235, 1.6), (0.11, 1.4)):
        line = np.maximum(line, band(r, at, w * px))
    # ticks between the two outer rims
    k = 72
    a = (th % (2 * math.pi / k)) / (2 * math.pi / k)
    tick = np.exp(-((a - 0.5) * (2 * math.pi / k) * r / (1.3 * px)) ** 2)
    long = (np.floor((th + math.pi) / (2 * math.pi / k)).astype(int) % 3 == 0)
    tick *= np.where(long, smooth(0.905, 0.915, r) * (1 - smooth(0.955, 0.962, r)), smooth(0.925, 0.93, r) * (1 - smooth(0.955, 0.96, r)))
    line = np.maximum(line, tick)
    # sixteen glyph cells between 0.65 and 0.88
    cells = 16
    cw = 2 * math.pi / cells
    ci = np.floor((th + math.pi) / cw).astype(int) % cells
    u = ((th + math.pi) % cw) / cw  # 0..1 across the cell
    v = (r - 0.66) / 0.21           # 0..1 across the band
    U = (u - 0.5) * cw * 0.775 / 0.21 + 0.5  # keep strokes square-ish
    glyph = np.zeros_like(r)
    pts = [(x, y) for y in (0.12, 0.5, 0.88) for x in (0.2, 0.5, 0.8)]
    for c in range(cells):
        m = ci == c
        if not m.any():
            continue
        strokes = []
        for _ in range(rng.integers(4, 7)):
            a_, b_ = rng.choice(len(pts), 2, replace=False)
            strokes.append((pts[a_], pts[b_]))
        d = np.full(m.sum(), 9.0)
        uu, vv = U[m], v[m]
        for (ax, ay), (bx, by) in strokes:
            d = np.minimum(d, seg_dist(uu, vv, ax, ay, bx, by))
        if rng.random() < 0.6:  # a dot like a seal-script accent
            dx_, dy_ = pts[rng.integers(0, 9)]
            d = np.minimum(d, np.hypot(uu - dx_, vv - dy_) - 0.03)
        glyph[m] = np.exp(-(np.maximum(d, 0) / 0.055) ** 2)
    glyph *= smooth(0.64, 0.655, r) * (1 - smooth(0.875, 0.89, r))
    line = np.maximum(line, glyph)
    # eight trigrams (bagua) on r 0.30..0.52, bars tangential
    tri = np.zeros_like(r)
    for i in range(8):
        ang = -math.pi + i * math.pi / 4
        da = np.angle(np.exp(1j * (th - ang)))
        tang = da * r
        bits = [(i >> b) & 1 for b in range(3)]
        for b_i, rad in enumerate((0.33, 0.405, 0.48)):
            bar = band(r, rad, 0.016) * (np.abs(tang) < 0.085)
            if not bits[b_i]:
                bar *= np.abs(tang) > 0.018
            tri = np.maximum(tri, bar * smooth(0.0, 0.004, 0.085 - np.abs(tang)))
    line = np.maximum(line, tri)
    # cloud-scroll wave between the trigrams and the centre
    wave_r = 0.17 + 0.03 * np.sin(8 * th)
    line = np.maximum(line, band(r, wave_r, 1.5 * px) * 0.9)
    # ink breakup so the strokes are not machine-clean
    noise = fbm(n, n, 6, 6, 4, rng)
    line *= 0.62 + 0.38 * smooth(0.25, 0.75, noise)
    line *= 1 - smooth(0.98, 1.0, r)
    return with_glow(line, n, 0.008, 0.03)


def rune_outer(n=512):
    """Second seal for the altar's stone rim: dotted circle, six arcs with gaps, twelve diamonds."""
    r, th = polar(n)
    rng = np.random.default_rng(12)
    px = 1.0 / (n * 0.49)
    line = band(r, 0.975, 1.4 * px)
    k = 60
    a = (th % (2 * math.pi / k)) / (2 * math.pi / k)
    dots = np.exp(-(((a - 0.5) * (2 * math.pi / k) * r) ** 2 + (r - 0.935) ** 2) / (2.4 * px) ** 2)
    line = np.maximum(line, dots)
    arc_ok = ((th + math.pi) % (math.pi / 3)) > (math.pi / 3) * 0.16
    line = np.maximum(line, band(r, 0.86, 2.2 * px) * arc_ok)
    line = np.maximum(line, band(r, 0.82, 1.0 * px) * arc_ok)
    for i in range(12):
        ang = -math.pi + (i + 0.5) * math.pi / 6
        da = np.angle(np.exp(1j * (th - ang))) * r
        dia = (np.abs(da) / 0.03 + np.abs(r - 0.895) / 0.026) < 1
        line = np.maximum(line, dia * 1.0)
    noise = fbm(n, n, 5, 5, 4, rng)
    line *= 0.6 + 0.4 * smooth(0.3, 0.7, noise)
    line = blur(line, 0.6)
    return with_glow(line, n, 0.01, 0.035)


def ring_glow(n=384):
    """Living jade ring that sits on the altar's carved ring: a flickering annulus, not a clean stroke."""
    r, th = polar(n)
    rng = np.random.default_rng(13)
    flick = polar_fbm(np.minimum(r, 1), th, 28, 3, 4, rng)  # streaky along the ring
    body = band(r, 0.8, 0.075) * (0.45 + 0.75 * flick) + 0.35 * band(r, 0.8, 0.2)
    core = band(r, 0.8, 0.022) * (0.4 + 0.8 * smooth(0.35, 0.75, flick))
    return np.clip(body, 0, 1) * (1 - smooth(0.97, 1, r)), np.clip(core, 0, 1)


def pillar(h=768, w=128):
    y, x = np.mgrid[0:h, 0:w].astype(float)
    rng = np.random.default_rng(14)
    t = 1 - y / (h - 1)  # 0 at the bottom, 1 at the top
    X = (x - (w - 1) / 2) / (w / 2)
    width = 0.32 + 0.22 * np.exp(-t * 9)  # flares where it leaves the altar
    streak = fbm(h, w, 3, 10, 5, rng)
    streak = blur(streak, 1.2)
    body = np.exp(-(X / width) ** 2) * (0.5 + 0.8 * smooth(0.3, 0.8, streak))
    body += 0.35 * np.exp(-(X / (width * 2.2)) ** 2)
    fade = (1 - smooth(0.55, 1.0, t)) * smooth(0.0, 0.035, t)
    core = np.exp(-(X / (width * 0.28)) ** 2) * (0.75 + 0.35 * streak) * (1 - smooth(0.4, 0.95, t)) * smooth(0, 0.03, t)
    return np.clip(body * fade, 0, 1), np.clip(core, 0, 1)


def shock(n=384):
    r, th = polar(n)
    rng = np.random.default_rng(15)
    edge = 0.86 + 0.06 * (polar_fbm(np.minimum(r, 1), th, 14, 1, 3, rng) - 0.5)
    inner = np.exp(-np.maximum(edge - r, 0) / 0.11) * (r < edge)
    outer = np.exp(-(np.maximum(r - edge, 0) / 0.02) ** 2) * (r >= edge)
    tex = polar_fbm(np.minimum(r, 1), th, 48, 2, 4, rng)
    a = (inner + outer) * (0.45 + 0.7 * smooth(0.25, 0.8, tex))
    return np.clip(a * (1 - smooth(0.95, 1.0, r)), 0, 1)


def orb(n=192):
    r, th = polar(n)
    rng = np.random.default_rng(16)
    rays = polar_fbm(np.minimum(r, 1), th, 22, 1, 3, rng)
    flame = np.exp(-r / (0.18 + 0.22 * smooth(0.4, 0.9, rays)))
    body = np.clip(flame * (1 - smooth(0.7, 1.0, r)) + 0.6 * np.exp(-(r / 0.3) ** 2), 0, 1)
    core = np.exp(-(r / 0.13) ** 2)
    return body, core


def ember(n=48):
    r, _ = polar(n)
    return np.clip(np.exp(-(r / 0.42) ** 2) * 0.55 + np.exp(-(r / 0.13) ** 2), 0, 1) * (1 - smooth(0.9, 1, r))


def streak(h=24, w=128):
    y, x = np.mgrid[0:h, 0:w].astype(float)
    X = x / (w - 1)  # head at the right
    Y = (y - (h - 1) / 2) / (h / 2)
    thick = 0.12 + 0.55 * X ** 2
    a = np.exp(-(Y / thick) ** 2) * X ** 1.6 * (1 - smooth(0.93, 1.0, X))
    head = np.exp(-(((X - 0.9) / 0.06) ** 2 + (Y / 0.45) ** 2))
    return np.clip(a + head, 0, 1)


def wisp(h=128, w=64, seed=0):
    """Spirit flame (ma troi): a teardrop that curls, with a ragged tail."""
    y, x = np.mgrid[0:h, 0:w].astype(float)
    rng = np.random.default_rng(100 + seed)
    t = y / (h - 1)  # 0 top (tail tip) .. 1 bottom (head)
    curl = 0.18 * np.sin(t * math.pi * (1.4 + 0.5 * seed) + seed)
    X = (x / (w - 1) - 0.5) - curl * (1 - t)
    rad = 0.06 + 0.36 * t ** 1.8
    n = fbm(h, w, 6, 3, 4, rng)
    a = np.exp(-(X / (rad + 1e-3)) ** 2) * smooth(0.0, 0.5, t) * (1 - smooth(0.88, 1.0, t))
    a *= 0.55 + 0.6 * smooth(0.3, 0.75, n)
    head = np.exp(-(((x / (w - 1) - 0.5) / 0.2) ** 2 + ((t - 0.8) / 0.11) ** 2))
    return np.clip(a + head * 0.9, 0, 1)


def rays(n=384):
    r, th = polar(n)
    rng = np.random.default_rng(17)
    ang = polar_fbm(np.minimum(r, 1), th, 56, 1, 2, rng)
    ang = np.clip((ang - 0.35) / 0.65, 0, 1) ** 2.2
    a = ang * smooth(0.04, 0.2, r) * (1 - smooth(0.45, 1.0, r))
    return np.clip(blur(a, 1.0) * 1.6, 0, 1)


def seal(n=512):
    """Thien Menh sun seal for an SSR: twelve flame petals drawn as light outlines with a faint inner glow,
    a crescent ring, a rune band and a sun disc."""
    r, th = polar(n)
    rng = np.random.default_rng(18)
    px = 1.0 / (n * 0.49)
    k = 12
    a = ((th + math.pi) % (2 * math.pi / k)) / (2 * math.pi / k) - 0.5  # -0.5..0.5 inside a petal
    # flame petal: wide at the base (r .62), curling to a tip (r .99)
    rr = np.clip((r - 0.62) / 0.37, 0, 1)
    centre = 0.16 * np.sin(rr * 3.4) * rr
    half = 0.4 * (1 - rr) ** 0.75 + 0.012
    inside = (np.abs(a - centre) < half) & (r > 0.62) & (r < 0.99)
    soft = blur(inside.astype(float), 1.8)
    outline = np.clip(1 - np.abs(soft - 0.5) / 0.3, 0, 1)
    inner_vein = np.exp(-((a - centre) / 0.018) ** 2) * (rr > 0.05) * (rr < 0.8) * 0.6
    fill = soft * (0.03 + 0.09 * rr)
    line = np.maximum(outline, np.maximum(inner_vein * inside, fill))
    for at, w in ((0.615, 2.6), (0.575, 1.2), (0.3, 2.0), (0.245, 1.2)):
        line = np.maximum(line, band(r, at, w * px))
    # rune band between .33 and .54: short radial strokes like engraved script
    kk = 36
    b = ((th + math.pi) % (2 * math.pi / kk)) / (2 * math.pi / kk) - 0.5
    marks = np.exp(-((b * (2 * math.pi / kk) * r) / (1.6 * px)) ** 2) * (np.abs(r - 0.44) < 0.07 + 0.03 * np.sign(np.sin(th * 18)))
    line = np.maximum(line, marks * 0.8)
    k2 = 8
    c = ((th + math.pi) % (2 * math.pi / k2)) / (2 * math.pi / k2) - 0.5
    cres = (np.hypot(c * 1.6, (r - 0.53) / 0.035) < 1) & ~(np.hypot((c - 0.1) * 1.6, (r - 0.54) / 0.032) < 1)
    line = np.maximum(line, blur(cres.astype(float), 0.8))
    sun = np.exp(-(r / 0.15) ** 2) * 0.85 + band(r, 0.19, 1.6 * px)
    line = np.maximum(line, sun)
    noise = fbm(n, n, 6, 6, 4, rng)
    line *= 0.72 + 0.28 * smooth(0.3, 0.7, noise)
    line *= 1 - smooth(0.985, 1.0, r)
    return with_glow(line, n, 0.007, 0.028, 0.5, 0.22)


def bolt(h=512, w=160, seed=0):
    rng = np.random.default_rng(200 + seed)
    img = Image.new('L', (w * 4, h * 4), 0)
    d = ImageDraw.Draw(img)

    def branch(x0, y0, x1, y1, depth, width):
        pts = [(x0, y0), (x1, y1)]
        for _ in range(6):
            nxt = [pts[0]]
            for (ax, ay), (bx, by) in zip(pts, pts[1:]):
                mx, my = (ax + bx) / 2, (ay + by) / 2
                L = math.hypot(bx - ax, by - ay)
                off = (rng.random() - 0.5) * L * 0.34
                nx, ny = -(by - ay) / max(L, 1), (bx - ax) / max(L, 1)
                nxt += [(mx + nx * off, my + ny * off), (bx, by)]
            pts = nxt
        d.line(pts, fill=255, width=max(2, int(width)))
        if depth > 0:
            for _ in range(rng.integers(1, 3)):
                i = rng.integers(len(pts) // 5, len(pts) * 3 // 4)
                bx, by = pts[i]
                ang = math.atan2(y1 - y0, x1 - x0) + (rng.random() - 0.5) * 0.9
                L = (h * 4) * (0.12 + 0.18 * rng.random())
                branch(bx, by, bx + math.cos(ang) * L, by + math.sin(ang) * L, depth - 1, width * 0.55)

    branch(w * 2 + (rng.random() - 0.5) * w, 8, w * 2 + (rng.random() - 0.5) * w * 0.6, h * 4 - 24, 2, 9)
    a = np.asarray(img.resize((w, h), Image.LANCZOS)).astype(float) / 255
    a[:, :6] = 0; a[:, -6:] = 0
    a *= smooth(0, 10, np.minimum(np.arange(w), w - 1 - np.arange(w)))[None, :]
    core = np.clip(a * 1.6, 0, 1)
    return np.clip(core * 0.9 + 0.7 * blur(core, 3) + 0.4 * blur(core, 10), 0, 1)


def petal(n=40, seed=0):
    y, x = np.mgrid[0:n, 0:n].astype(float)
    X = (x - (n - 1) / 2) / (n / 2); Y = (y - (n - 1) / 2) / (n / 2)
    if seed == 0:  # pointed petal
        shape = (X / (0.42 * (1 - Y ** 2) ** 0.8 + 1e-3)) ** 2 + (Y / 0.95) ** 2
    else:  # gold leaf with a notch
        shape = (X / 0.55) ** 2 + ((Y + 0.15 * np.abs(X)) / 0.9) ** 2
    a = np.clip(1.2 - shape, 0, 1)
    vein = np.exp(-(X / 0.06) ** 2) * (np.abs(Y) < 0.8) * 0.35
    return np.clip(a * (0.75 + 0.25 * (1 - Y) / 2) + vein * a, 0, 1)


def shard(n=56, seed=0):
    """Jade chip from the altar, coloured, faceted, with a dark rim: real weight when it falls."""
    rng = np.random.default_rng(300 + seed)
    S = 4
    img = Image.new('RGBA', (n * S, n * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    k = rng.integers(5, 8)
    angs = np.sort(rng.random(k) * 2 * math.pi)
    rx = n * S * (0.26 + 0.1 * rng.random()); ry = n * S * (0.42 + 0.05 * rng.random())
    cx = cy = n * S / 2
    rot = rng.random() * math.pi
    pts = []
    for a_ in angs:
        rr = 0.75 + 0.25 * rng.random()
        px_, py_ = math.cos(a_) * rx * rr, math.sin(a_) * ry * rr
        pts.append((cx + px_ * math.cos(rot) - py_ * math.sin(rot), cy + px_ * math.sin(rot) + py_ * math.cos(rot)))
    d.polygon(pts, fill=(28, 70, 58, 255))
    ccx = cx + (rng.random() - 0.5) * n * 0.3; ccy = cy + (rng.random() - 0.5) * n * 0.3
    for i in range(len(pts)):
        a, b = pts[i], pts[(i + 1) % len(pts)]
        light = 0.35 + 0.65 * rng.random()
        col = (int(50 + 120 * light), int(150 + 95 * light), int(120 + 95 * light), 255)
        inset = 0.86
        A = (ccx + (a[0] - ccx) * inset, ccy + (a[1] - ccy) * inset)
        B = (ccx + (b[0] - ccx) * inset, ccy + (b[1] - ccy) * inset)
        d.polygon([(ccx, ccy), A, B], fill=col)
    out = img.resize((n, n), Image.LANCZOS)
    return np.asarray(out).astype(float) / 255


def smoke(n=192, seed=0):
    rng = np.random.default_rng(400 + seed)
    r, _ = polar(n)
    wx = fbm(n, n, 3, 3, 3, rng); wy = fbm(n, n, 3, 3, 3, rng)
    yy, xx = np.mgrid[0:n, 0:n].astype(float)
    yy = np.clip(yy + (wy - 0.5) * n * 0.25, 0, n - 1).astype(int)
    xx = np.clip(xx + (wx - 0.5) * n * 0.25, 0, n - 1).astype(int)
    base = fbm(n, n, 4, 4, 5, rng)[yy, xx]
    dens = smooth(0.32, 0.8, base) * (1 - smooth(0.35, 0.95, r))
    dens = blur(dens, 2)
    shade = np.clip(0.55 + 0.9 * (dens - blur(dens, 10))[::-1, ::-1] * 0 + 0.6 * (blur(dens, 6) - np.roll(np.roll(blur(dens, 6), 6, 0), 6, 1)), 0, 1)
    rgb = np.stack([110 + 70 * shade, 140 + 70 * shade, 138 + 62 * shade], -1) / 255
    a = np.clip(dens * 0.85, 0, 1)
    return np.concatenate([rgb, a[..., None]], -1)


def mask_rgba(a):
    a = np.clip(a, 0, 1)
    return np.concatenate([np.ones(a.shape + (3,)), a[..., None]], -1)


# ---------- pack ----------
def main():
    cells = {}
    cells['runeA'] = mask_rgba(rune_inner())
    cells['runeB'] = mask_rgba(rune_outer())
    rb, rc = ring_glow(); cells['ringB'] = mask_rgba(rb); cells['ringC'] = mask_rgba(rc)
    pb, pc = pillar(); cells['pillarB'] = mask_rgba(pb); cells['pillarC'] = mask_rgba(pc)
    cells['shock'] = mask_rgba(shock())
    ob, oc = orb(); cells['orbB'] = mask_rgba(ob); cells['orbC'] = mask_rgba(oc)
    cells['ember'] = mask_rgba(ember())
    cells['streak'] = mask_rgba(streak())
    for i in range(3):
        cells['wisp%d' % i] = mask_rgba(wisp(seed=i))
    cells['rays'] = mask_rgba(rays())
    cells['seal'] = mask_rgba(seal())
    for i in range(2):
        cells['bolt%d' % i] = mask_rgba(bolt(seed=i))
    for i in range(2):
        cells['petal%d' % i] = mask_rgba(petal(seed=i))
    for i in range(4):
        cells['shard%d' % i] = shard(seed=i)
    for i in range(2):
        cells['smoke%d' % i] = smoke(seed=i)

    # skyline packer (bottom-left), tallest first, 2 px gutter
    W = 1536
    order = sorted(cells, key=lambda k: (-cells[k].shape[0], -cells[k].shape[1]))
    sky = np.zeros(W, int)
    rects = {}
    for k in order:
        h, w = cells[k].shape[:2]
        best = None
        for x0 in range(0, W - w + 1, 2):
            y0 = int(sky[x0:x0 + w].max())
            if best is None or y0 < best[1]:
                best = (x0, y0)
        x0, y0 = best
        rects[k] = (x0, y0, w, h)
        sky[x0:min(W, x0 + w + 2)] = y0 + h + 2
    H = int(sky.max())
    H = (H + 3) // 4 * 4
    atlas = np.zeros((H, W, 4))
    for k, (x0, y0, w, h) in rects.items():
        atlas[y0:y0 + h, x0:x0 + w] = cells[k]
    img = Image.fromarray((np.clip(atlas, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGBA')
    buf = io.BytesIO()
    img.save(buf, 'WEBP', quality=86, alpha_quality=90, method=6)
    data = buf.getvalue()
    sha = hashlib.sha256(data).hexdigest()[:8]
    for f in os.listdir(OUT_DIR):
        if f.startswith('summon-fx-') and f.endswith('.webp'):
            os.remove(os.path.join(OUT_DIR, f))
    name = 'summon-fx-%s.webp' % sha
    with open(os.path.join(OUT_DIR, name), 'wb') as fh:
        fh.write(data)
    if '--preview' in sys.argv:
        prev = Image.new('RGBA', img.size, (14, 22, 22, 255))
        prev.alpha_composite(img)
        prev.convert('RGB').save('/tmp/summon-fx-preview.jpg', quality=85)
    print(json.dumps({'src': 'assets/ui/summon/' + name, 'w': W, 'h': H, 'bytes': len(data),
                      'cells': {k: list(v) for k, v in sorted(rects.items())}}, separators=(',', ':')))


if __name__ == '__main__':
    main()
