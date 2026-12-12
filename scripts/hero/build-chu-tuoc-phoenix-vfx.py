# Builds the Chu Tuoc Hoa Than phoenix-sweep ultimate atlases (owner-approved 12/12/2026).
# Art: our own AI-generated phoenix (v3-side sprite, owner style); trail / burn / impact are procedural.
# Usage: python scripts/hero/build-chu-tuoc-phoenix-vfx.py <sprite_dir> <out_dir>
import sys, json, hashlib, math
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

SRC, OUT = Path(sys.argv[1]), Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(1212)

def edge_ok(cell):
    a = np.asarray(cell)[..., 3]
    return max(a[:4].max(), a[-4:].max(), a[:, :4].max(), a[:, -4:].max()) <= 8

def save_atlas(key, cells, cols, frame_ms, blend, pivot, foot, role):
    w, h = cells[0].size
    rows = math.ceil(len(cells) / cols)
    atlas = Image.new('RGBA', (cols * w, rows * h), (0, 0, 0, 0))
    for i, c in enumerate(cells):
        assert edge_ok(c), f'{key} frame {i} touches the cell edge'
        atlas.paste(c, ((i % cols) * w, (i // cols) * h))
    assert atlas.width <= 4096 and atlas.height <= 4096
    tmp = OUT / f'{key}.webp'
    atlas.save(tmp, 'WEBP', quality=88, method=6, exact=True)
    data = tmp.read_bytes(); sha = hashlib.sha256(data).hexdigest()
    name = f'{key}-{sha[:8]}.webp'
    (OUT / name).write_bytes(data); tmp.unlink()
    return key, {"file": name, "frames": len(cells), "cols": cols, "rows": rows, "cellW": w, "cellH": h,
                 "atlasWidth": atlas.width, "atlasHeight": atlas.height, "frameMs": frame_ms, "blend": blend,
                 "pivot": pivot, "foot": foot, "role": role, "sha256": sha, "bytes": len(data)}

def rgba(r, g, b, a):
    return Image.fromarray(np.dstack([r, g, b, a]).clip(0, 255).astype(np.uint8), 'RGBA')

def fire_colour(t):
    # t 0..1 heat -> deep red .. orange .. cream core (glow keeps colour, never pure white)
    r = 120 + 135 * np.clip(t * 1.6, 0, 1)
    g = 20 + 200 * np.clip(t - .25, 0, 1) ** 1.1
    b = 10 + 150 * np.clip(t - .7, 0, 1) * 2
    return r, g, b

# ---- phoenix-fly: 3 hard poses (up, key, down), shared crop so the body never jumps ----
poses = [Image.open(SRC / f'side_{p}.png').convert('RGBA') for p in ('up', 'key', 'down')]
bb = [p.getbbox() for p in poses]
box = (min(b[0] for b in bb), min(b[1] for b in bb), max(b[2] for b in bb), max(b[3] for b in bb))
CW = 560; sc = (CW - 2 * 40) / (box[2] - box[0])
CH = int((box[3] - box[1]) * sc) + 80
fly = []
for p in poses:
    c = p.crop(box).resize((CW - 80, CH - 80), Image.LANCZOS)
    cell = Image.new('RGBA', (CW, CH), (0, 0, 0, 0)); cell.paste(c, (40, 40), c); fly.append(cell)
meta = [save_atlas('vfx-phoenix-fly', fly, 3, 85, 'source-over', CW // 2, CH // 2, 'phoenix body, 3-pose flap (up/key/down), flown by area.sweep')]

# ---- phoenix-trail: horizontal flame ribbon, head at the right, fades to the left ----
TW, TH, N = 480, 120, 8
yy, xx = np.mgrid[0:TH, 0:TW].astype(float)
trail = []
for f in range(N):
    u = xx / TW  # 0 tail .. 1 head
    ph = f / N * 2 * math.pi
    wob = 10 * np.sin(u * 9 + ph) * u + 6 * np.sin(u * 23 - ph * 2) * u
    d = np.abs(yy - TH / 2 - wob) / (8 + 26 * u ** .7)
    noise = 0.75 + 0.25 * np.sin(xx * .09 + ph * 3) * np.sin(yy * .21 - ph)
    heat = np.clip(1 - d, 0, 1) ** 1.4 * np.clip(u * 1.3, 0, 1) ** 1.2 * noise
    heat *= np.clip((TW - 20 - xx) / 40, 0, 1) * np.clip((xx - 8) / 60, 0, 1)
    r, g, b = fire_colour(heat)
    trail.append(rgba(r, g, b, heat * 255 * 1.2).filter(ImageFilter.GaussianBlur(1.2)))
meta.append(save_atlas('vfx-phoenix-trail', trail, 4, 60, 'lighter', TW - 30, TH // 2, 'flame ribbon behind the phoenix'))

# ---- burn-loop: flame tongues licking up a body-shaped column (silhouette-agnostic, 12 frame loop) ----
# Phase 2: source-over (additive washed out on the light arena floor), dense tongues climbing torso->head,
# clipped by a feathered body-shaped mask (narrow column, slightly wider at the feet) so flames stay inside
# a generic silhouette; a short ground-fire band sits at the feet.
BW, BH, N = 220, 320, 12
FOOT = BH - 22
yy, xx = np.mgrid[0:BH, 0:BW].astype(float)
lift = (FOOT - yy) / (FOOT - 24)  # 0 feet .. 1 head top
half = BW * (0.27 + 0.08 * np.clip(1 - lift * 3, 0, 1)) * np.clip(1 - np.clip(lift - .78, 0, 1) * 3, .45, 1)
body_mask = np.clip((half - np.abs(xx - BW / 2)) / 14, 0, 1) * np.clip((lift + .06) / .06, 0, 1) * np.clip((1.0 - lift) / .12, 0, 1)
tongues = [(rng.uniform(.2, .8), rng.uniform(.35, .9), rng.uniform(0, 2 * math.pi), rng.uniform(.10, .17)) for _ in range(22)]
burn = []
for f in range(N):
    ph = f / N * 2 * math.pi
    heat = np.zeros((BH, BW))
    for cx, hgt, p0, wd in tongues:
        flick = hgt * (0.8 + 0.2 * math.sin(ph + p0))
        x0 = cx * BW + 9 * np.sin(lift * 8 + ph * 2 + p0) * lift
        width = wd * BW * np.clip(1 - lift / flick, 0, 1) ** .55
        heat = np.maximum(heat, np.clip(1 - np.abs(xx - x0) / (width + 1e-3), 0, 1) * np.clip(lift * .6 + .45, 0, 1) * (lift < flick) * (lift > -0.05))
    heat *= body_mask
    # ground fire: wide short tongues hugging the feet (ellipse, outside the body mask on purpose)
    gx = np.abs(xx - BW / 2) / (BW * .42); gy = (FOOT - yy) / 34
    ground = np.clip(1 - gx ** 2, 0, 1) * np.clip(1 - gy, 0, 1) * (gy > -.15) * (0.7 + 0.3 * np.sin(xx * .19 + ph * 3)) * np.clip((FOOT + 6 - yy) / 6, 0, 1) * np.clip((BH - 8 - yy) / 6, 0, 1)
    heat = np.maximum(heat, ground * .9)
    r, g, b = fire_colour(np.clip(heat * 1.15, 0, 1) ** .7)
    burn.append(rgba(r, g, b, np.clip(heat * 1.4, 0, 1) * 200).filter(ImageFilter.GaussianBlur(1.2)))
meta.append(save_atlas('vfx-phoenix-burn', burn, 6, 70, 'source-over', BW // 2, FOOT, 'burn loop on an enemy body (status burn), body-masked'))

# ---- phoenix-impact: small cream flash, 3 frames ----
IS = 200
yy, xx = np.mgrid[0:IS, 0:IS].astype(float)
rr = np.hypot(xx - IS / 2, yy - IS / 2)
imp = []
for f, (rad, a) in enumerate([(38, 1.0), (62, .8), (84, .45)]):
    core = np.clip(1 - rr / rad, 0, 1) ** 1.5
    ang = np.arctan2(yy - IS / 2, xx - IS / 2)
    rays = np.clip(1 - rr / (rad * 1.15), 0, 1) * (0.5 + 0.5 * np.cos(ang * 8 + f)) ** 6
    heat = np.clip(core + .6 * rays, 0, 1) * a
    imp.append(rgba(255 * np.ones_like(heat), 225 + 25 * heat, 170 + 60 * heat, heat * 255))
meta.append(save_atlas('vfx-phoenix-impact', imp, 3, 55, 'lighter', IS // 2, IS // 2, 'cream hit flash where the phoenix passes'))

json.dump(dict(meta), open(OUT / 'atlases.json', 'w'), indent=2)
print(json.dumps({k: (v['file'], v['atlasWidth'], v['atlasHeight'], v['bytes']) for k, v in meta}))
