"""Pre-bake the OWNER-APPROVED demo v3 flame pixels as transparent sprite atlases.

Source of truth: projects/vfx-battle-phoenix/render_battle_v3.py (tongues / ground_fire / smoke_col / embers),
copied verbatim below (only the canvas is a single local cell instead of the whole arena).

Why: the JS re-invention of the tongues never matched the demo. Here the pixels ARE the demo's, so the runtime
only has to PLACE them along each enemy's own alpha outline. No additive blending: alpha = heat, colour = demo
colour, so nothing blows out on the light arena floor.

Outputs (assets/vfx/chu-tuoc-hoa-than/):
  vfx-fire-tongue-<hash>.webp   3 variants x 16 frames, 160x200 cells, root at pivot (80, foot 20)
  vfx-fire-ground-<hash>.webp   16 frames, 400x160 cells (wide low flare at the feet)
  vfx-fire-smoke-<hash>.webp    12 frames, 200x360 cells (brown column, normal blend)
  vfx-fire-ember-<hash>.webp     6 frames,  24x24 cells (gold spark)

Usage: python build-chu-tuoc-demo-flames.py <outDir>
"""
import hashlib, json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = sys.argv[1] if len(sys.argv) > 1 else '.'
os.makedirs(OUT, exist_ok=True)


def sm(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


# ---------------------------------------------------------------- tongue (verbatim demo v3 maths)
TONGUE_W, TONGUE_H, TONGUE_FRAMES = 160, 200, 16
TONGUE_ROOT_Y = TONGUE_H - 20          # foot = 20 px below the root
BH_REF = 330.0                          # demo body height reference (px)


def tongue_rgba(ph, hot, f):
    """One tongue, exactly the demo's polygons/curves, drawn on a transparent cell."""
    heat = Image.new('L', (TONGUE_W, TONGUE_H))
    cream = Image.new('L', (TONGUE_W, TONGUE_H))
    dh, dcr = ImageDraw.Draw(heat), ImageDraw.Draw(cream)
    ax, ay = TONGUE_W / 2.0, float(TONGUE_ROOT_Y)
    jit = np.random.default_rng(int(f) * 131 + int(ph * 997)).random() - 0.5
    fl1 = math.sin(f * 0.9 + ph * 20) * 0.5 + math.sin(f * 1.7 + ph * 9) * 0.3 + jit * 0.6
    hgt = (0.30 + 0.09 * hot) * BH_REF * (0.75 + 0.3 * fl1)      # amt applied at runtime via globalAlpha
    wid = 10 + 6.5 * ph
    for lvl, sc_w, sc_h, val in [(0, 1.0, 1.0, 120), (1, 0.66, 0.82, 205), (2, 0.44, 0.6, 255)]:
        L_, R_ = [], []
        for i in range(9):
            u = i / 8
            cx_ = ax + 10 * math.sin(f * 0.55 + ph * 13) * u ** 1.4 + 5 * math.sin(u * 6.0 - f * 0.8 + ph * 7) * u
            cy_ = ay - hgt * sc_h * u
            ww = wid * sc_w * (1 - u) ** 0.85 * (0.75 + 0.5 * math.sin(math.pi * min(1, u * 1.6)))
            L_.append((cx_ - ww, cy_)); R_.append((cx_ + ww, cy_))
        dh.polygon(L_ + R_[::-1], fill=val)
        if lvl == 2 and hot:
            dcr.line([((a[0] + b[0]) / 2, a[1]) for a, b in zip(L_[4:], R_[4:])], fill=255, width=2)
    h = np.asarray(heat.filter(ImageFilter.GaussianBlur(2.2))).astype(np.float32) / 255
    c = np.asarray(cream.filter(ImageFilter.GaussianBlur(1.2))).astype(np.float32) / 255
    # demo colour ramp (red-orange rim -> gold core), un-premultiplied: the demo multiplied by heat because it
    # ADDED onto a dimmed frame; as a sprite the heat belongs in alpha so source-over reproduces the same look.
    r = 0.55 + 0.45 * h
    g = 0.20 + 0.60 * h ** 1.4
    b = 0.06 + 0.20 * h ** 2.2
    r = np.maximum(r, 0.86); g = np.maximum(g, 0.36); b = np.maximum(b, 0.10)
    cream_k = np.clip(c / np.maximum(h, 0.25), 0, 1) * np.clip(h * 2.2, 0, 1)
    r = r * (1 - cream_k) + 0.62 * cream_k
    g = g * (1 - cream_k) + 0.56 * cream_k
    b = b * (1 - cream_k) + 0.42 * cream_k
    a = np.clip(np.maximum(h ** 1.25, c * 0.9) * 1.2, 0, 1)
    out = np.dstack([r * 255, g * 255, b * 255, a * 255]).clip(0, 255).astype(np.uint8)
    return out


def build_tongue():
    variants = [(0.18, 1.0), (0.45, 0.0), (0.78, 1.0)]   # (phase, hot) -> widths 10.1 / 11.7 / 13.7
    cols, rows = 8, 6                                     # 48 cells = 3 variants x 16 frames
    atlas = Image.new('RGBA', (cols * TONGUE_W, rows * TONGUE_H), (0, 0, 0, 0))
    k = 0
    for (ph, hot) in variants:
        for f in range(TONGUE_FRAMES):
            atlas.paste(Image.fromarray(tongue_rgba(ph, hot, f), 'RGBA'), ((k % cols) * TONGUE_W, (k // cols) * TONGUE_H))
            k += 1
    return atlas, dict(frames=len(variants) * TONGUE_FRAMES, cols=cols, rows=rows, cellW=TONGUE_W, cellH=TONGUE_H,
                       frameMs=60, blend='source-over', pivot=TONGUE_W // 2, foot=TONGUE_H - TONGUE_ROOT_Y,
                       variants=len(variants), framesPerVariant=TONGUE_FRAMES,
                       role='demo v3 flame tongue (one lick); 3 variants x 16 frames')


# ---------------------------------------------------------------- ground flare (demo ground_fire + scorch)
GW, GH, GFRAMES = 480, 200, 16
GROUND_ROOT_Y = 140


def ground_rgba(f):
    yy, xx = np.mgrid[0:GH, 0:GW].astype(np.float32)
    cx, cy = GW / 2.0, float(GROUND_ROOT_Y)
    w = 138.0
    for i, wwid in enumerate([w, w * 0.62]):     # wide skirt + hot core, both from demo ground_fire maths
        u = (xx - cx) / wwid
        v = (cy - yy) / (wwid * 0.62)
        # fade the skirt out before the cell edge so no rectangular seam appears in game
        edge = np.clip(np.minimum(xx, GW - 1 - xx) / 26.0, 0, 1) * np.clip(np.minimum(yy, GH - 1 - yy) / 22.0, 0, 1)
        flick = 0.5 + 0.5 * math.sin(f * 1.1 + i * 2.0) * math.cos(f * 0.7 + i)
        fld = np.exp(-u ** 2 * 2.2) * np.exp(-np.clip(v, 0, None) * (2.2 + 1.5 * (1 - flick))) * (0.5 + 0.7 * flick)
        fld = fld * (1.0 if i == 0 else 0.85) * edge
        if i == 0:
            acc = fld
        else:
            acc = np.maximum(acc, fld * 0.9)
    acc = np.clip(acc, 0, 1)
    r = acc * 1.0
    g = acc * 0.55 * (0.6 + 0.4 * acc)
    b = acc * 0.12
    a = np.clip(acc * 1.35, 0, 1)
    return np.dstack([r * 255, g * 255, b * 255, a * 255]).clip(0, 255).astype(np.uint8)


def build_ground():
    cols, rows = 8, 2
    atlas = Image.new('RGBA', (cols * GW, rows * GH), (0, 0, 0, 0))
    for f in range(GFRAMES):
        atlas.paste(Image.fromarray(ground_rgba(f), 'RGBA'), ((f % cols) * GW, (f // cols) * GH))
    return atlas, dict(frames=GFRAMES, cols=cols, rows=rows, cellW=GW, cellH=GH, frameMs=80, blend='source-over',
                       pivot=GW // 2, foot=GH - GROUND_ROOT_Y, role='demo v3 ground fire flare at the feet')


# ---------------------------------------------------------------- smoke column (demo smoke_col)
SW, SH, SFRAMES = 240, 400, 12
SMOKE_ROOT_Y = SH - 24


def smoke_rgba(f):
    yy, xx = np.mgrid[0:SH, 0:SW].astype(np.float32)
    cx, base = SW / 2.0, float(SMOKE_ROOT_Y)
    w, h = 58.0, 300.0
    u = (xx - cx) / w
    v = (base - yy) / h
    wob = 0.25 * np.sin(v * 7 - f * 0.5) + 0.15 * (np.sin(xx * 0.11 + f) * 0.5)
    body = np.exp(-((u - wob * v) ** 2) / (0.25 + 0.6 * np.clip(v, 0, None))) * sm(v / 0.15) * (1 - sm((v - 0.7) / 0.4))
    edge = np.clip(np.minimum(xx, SW - 1 - xx) / 30.0, 0, 1) * np.clip(np.minimum(base - yy, yy) / 26.0, 0, 1)
    al = np.clip(body * 0.9, 0, 0.85) * edge
    col = np.array([0.17, 0.11, 0.08], np.float32)
    return np.dstack([col[0] * 255 * np.ones_like(al), col[1] * 255 * np.ones_like(al), col[2] * 255 * np.ones_like(al), al * 255]).clip(0, 255).astype(np.uint8)


def build_smoke():
    cols, rows = 4, 3
    atlas = Image.new('RGBA', (cols * SW, rows * SH), (0, 0, 0, 0))
    for f in range(SFRAMES):
        atlas.paste(Image.fromarray(smoke_rgba(f), 'RGBA'), ((f % cols) * SW, (f // cols) * SH))
    return atlas, dict(frames=SFRAMES, cols=cols, rows=rows, cellW=SW, cellH=SH, frameMs=110, blend='source-over',
                       pivot=SW // 2, foot=SH - SMOKE_ROOT_Y, role='demo v3 brown smoke column')


# ---------------------------------------------------------------- ember spark (demo EMB_GOLD particle)
EW, EH, EFRAMES = 32, 32, 6


def ember_rgba(f):
    yy, xx = np.mgrid[0:EH, 0:EW].astype(np.float32)
    cx, cy = EW / 2.0, EH / 2.0
    r = np.hypot(xx - cx, yy - cy)
    core = np.clip(1 - r / (4.5 + 0.8 * math.sin(f * 1.3)), 0, 1) ** 1.4
    halo = np.clip(1 - r / 11.0, 0, 1) ** 2.6 * 0.55
    a = np.clip(core + halo, 0, 1)
    col = np.array([1.0, 0.78, 0.30], np.float32)
    return np.dstack([col[0] * 255 * np.ones_like(a), col[1] * 255 * np.ones_like(a), col[2] * 255 * np.ones_like(a), a * 255]).clip(0, 255).astype(np.uint8)


def build_ember():
    cols, rows = 6, 1
    atlas = Image.new('RGBA', (cols * EW, rows * EH), (0, 0, 0, 0))
    for f in range(EFRAMES):
        atlas.paste(Image.fromarray(ember_rgba(f), 'RGBA'), (f * EW, 0))
    return atlas, dict(frames=EFRAMES, cols=cols, rows=rows, cellW=EW, cellH=EH, frameMs=70, blend='source-over',
                       pivot=EW // 2, foot=EH // 2, role='demo v3 gold ember spark')


def save(name, img, meta):
    png = os.path.join(OUT, name + '.png')
    img.save(png)
    webp = os.path.join(OUT, name + '.webp')
    img.save(webp, 'WEBP', quality=92, method=6)
    raw = open(webp, 'rb').read()
    meta.update(atlasWidth=img.width, atlasHeight=img.height, file=os.path.basename(webp),
                sha256=hashlib.sha256(raw).hexdigest(), bytes=len(raw),
                source='pre-baked from the approved demo (projects/vfx-battle-phoenix/render_battle_v3.py), own work')
    print(name, img.width, 'x', img.height, len(raw) // 1024, 'KiB', meta['frames'], 'frames')
    return meta


clips = {}
for key, (img, meta) in [('tongue', build_tongue()), ('ground', build_ground()),
                         ('smoke', build_smoke()), ('ember', build_ember())]:
    clips[key] = save('vfx-fire-' + key + '-' + hashlib.sha256(
        np.asarray(img)[..., 3].tobytes()).hexdigest()[:8], img, meta)
json.dump(clips, open(os.path.join(OUT, 'flame-clips.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('ok')