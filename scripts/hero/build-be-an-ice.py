#!/usr/bin/env python3
"""Bé An ultimate: the ice block that encases an enemy frozen by three seal footprints.

Owner 18/12/2026 ("làm lại ulti bé an", hướng 3: "ai đủ 3 dấu bị bọc trong khối băng xanh").
Built offline from Bé An's OWN water-shield clip (shield-*.webp, Kiếm Thế cy_50_bhcs_a, screen blend):
the first 17 drawings (bubble forming -> full dome) are re-lit with a cold ice ramp. The violet
sparkles of the source become pale frost glints, the cyan rim becomes a hard ice edge. Nothing is
drawn by code at runtime: the battle only plays these frames (screen blend, like the shield).

Usage: python3 scripts/hero/build-be-an-ice.py   (writes assets/characters/be-an/ice-<sha8>.webp,
prints the clip JSON to paste into runtime-meta.json).
"""
import hashlib, io, json, pathlib
from PIL import Image, ImageFilter

ROOT = pathlib.Path(__file__).resolve().parents[2]
DIR = ROOT / 'assets/characters/be-an'
META = json.loads((DIR / 'runtime-meta.json').read_text())
SHIELD = META['clips']['shield']
CELL, COLS, FRAMES = SHIELD['cellW'], 5, 17

# Ice ramp on luminance (screen blend: black stays invisible).
RAMP = [(0.00, (0, 0, 0)), (0.18, (6, 34, 70)), (0.42, (40, 132, 205)),
        (0.68, (138, 214, 246)), (0.86, (214, 244, 255)), (1.00, (246, 253, 255))]


def ramp(v):
    for (a, ca), (b, cb) in zip(RAMP, RAMP[1:]):
        if v <= b:
            t = (v - a) / max(1e-6, b - a)
            return tuple(round(ca[i] + (cb[i] - ca[i]) * t) for i in range(3))
    return RAMP[-1][1]


LUT = [ramp(i / 255) for i in range(256)]


def ice_frame(cell):
    rgb = cell.convert('RGB')
    r, g, b = rgb.split()
    # Luminance with the violet sparkles lifted (they are dim in the source) so they read as frost glints.
    lum = Image.merge('RGB', (r, g, b)).convert('L')
    vio = Image.eval(Image.merge('RGB', (r, g, b)).split()[0], lambda x: x)  # red channel carries the violet
    lum = Image.blend(lum, Image.eval(Image.composite(vio, lum, vio), lambda x: min(255, int(x * 1.25))), 0.35)
    # A touch of edge contrast: ice reads as hard, the source water is soft.
    edges = lum.filter(ImageFilter.FIND_EDGES).filter(ImageFilter.GaussianBlur(0.6))
    lum = Image.eval(Image.blend(lum, edges, 0.22), lambda x: min(255, int(x * 1.18)))
    out = Image.new('RGB', cell.size)
    px, lp = out.load(), lum.load()
    w, h = cell.size
    for y in range(h):
        for x in range(w):
            px[x, y] = LUT[lp[x, y]]
    return out


def main():
    src = Image.open(DIR / SHIELD['pages'][0]['file']).convert('RGBA')
    rows = (FRAMES + COLS - 1) // COLS
    atlas = Image.new('RGB', (COLS * CELL, rows * CELL), (0, 0, 0))
    for i in range(FRAMES):
        sx, sy = i % SHIELD['cols'] * CELL, i // SHIELD['cols'] * CELL
        cell = src.crop((sx, sy, sx + CELL, sy + CELL))
        atlas.paste(ice_frame(cell), (i % COLS * CELL, i // COLS * CELL))
    buf = io.BytesIO()
    atlas.save(buf, 'WEBP', quality=86, method=6)
    data = buf.getvalue()
    name = 'ice-' + hashlib.sha256(data).hexdigest()[:8] + '.webp'
    (DIR / name).write_bytes(data)
    clip = {"frames": FRAMES, "pageFrames": FRAMES, "cols": COLS, "cellW": CELL, "cellH": CELL,
            "pivot": SHIELD['pivot'], "foot": SHIELD['foot'], "durationMs": FRAMES * 60, "blend": "screen",
            "pages": [{"file": name, "frames": FRAMES, "cols": COLS}],
            "source": "derived:shield frames 0-16, ice ramp (scripts/hero/build-be-an-ice.py)"}
    print(json.dumps(clip, ensure_ascii=False))


if __name__ == '__main__':
    main()
