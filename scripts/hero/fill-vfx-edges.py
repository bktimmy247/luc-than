"""Fill the cut edges of a keyed VFX atlas with the mirrored other side of the same frame (owner 14/12/2026).

key_vfx.py crops each owner clip to a source rectangle and blanks the bottom-right sparkle corner. When the effect in
the clip is bigger than that rectangle, cells end in a straight line at the right border and in a square notch at the
bottom-right corner, and the game shows those lines in the middle of the field ("ulti chạm mép frame nên nhìn ko tự
nhiên"). Fading or cutting those edges was rejected twice (34/70 px and 8/16 px feathers: "đừng làm mờ và cắt đi như
thế"). The owner asked instead to add effect where it is missing, mirrored from the opposite side, so it looks full:

  1. the blanked bottom-right notch gets the same frame mirrored around the effect's vertical axis, laid under the
     original and taking over across a 12 px seam, so the notch holds the other side's waves / ground glow;
  2. in rows where the effect then still runs into the right border, the cell is widened by --pad px on the right
     and the mirrored side carries the effect past the old border until it ends the way it ends on the left.
     pivot is measured from the left, so widening on the right keeps the clip where it was, and the drawn size
     depends on cellH only, so nothing gets smaller.

Nothing is faded to transparent: original pixels stay under or over the mirror, coverage only grows.
Top/bottom cuts are left as they are (filling them would need a taller cell, which changes the clip's drawn size).

  python3 scripts/hero/fill-vfx-edges.py <slug> --axis <cell x> [--clip vfx-ultimate] [--pad 64]

Run it on the atlas as key_vfx.py wrote it (not twice). Writes <clip>-<sha8>.webp, removes the old atlas of that clip
and updates its provenance row (file, sha256, bytes, cellW, atlasWidth, keying note). --axis is the effect's centre
line in cell px (the beam / eye column), measured once per hero and recorded in the keying note.
"""
import argparse, hashlib, io, json
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]


def smooth(x):
    x = np.clip(x, 0.0, 1.0)
    return x * x * (3 - 2 * x)


def over(a, b):  # premultiplied a over b
    return a + b * (1 - a[..., 3:4])


def mirrored(cell, axis, width):
    h, w, _ = cell.shape
    src = np.round(2 * axis - np.arange(width)).astype(int)
    ok = (src >= 0) & (src < w)
    m = np.zeros((h, width, 4), np.float32)
    m[:, ok] = cell[:, src[ok]]
    return m


def blend_in(base, mirror, present, dominant):
    """Mirror shows where `present`; it is under the original where dominant=0 and over it where dominant=1."""
    gm = mirror * present[..., None]
    t = dominant[..., None]
    return over(base, gm) * (1 - t) + over(gm, base) * t


def fill_cell(cell, axis, corner, pad, seam=12, reach=10, edge_seam=22):
    h, w, _ = cell.shape
    width = w + pad
    base = np.zeros((h, width, 4), np.float32)
    base[:, :w] = cell
    mirror = mirrored(cell, axis, width)
    ys, xs = np.mgrid[0:h, 0:width].astype(np.float32)
    if corner > 0:
        x0, y0 = w - corner, h - corner
        dx, dy = np.maximum(x0 - xs, 0), np.maximum(y0 - ys, 0)
        d = np.where(xs >= x0, dy, np.where(ys >= y0, dx, np.hypot(dx, dy)))
        d = np.where(xs >= w, 1e9, d)
        base = blend_in(base, mirror, 1 - smooth(d / (seam + reach)), 1 - smooth(d / seam))
    touch = (base[:, w - 3:w, 3].max(1) > 0.25).astype(np.float32)
    rows = np.maximum.reduce([np.roll(touch, k) for k in range(-10, 11)])
    rows = np.clip(np.convolve(np.pad(rows, 6, mode='edge'), np.ones(13) / 13, 'valid'), 0, 1)
    dominant = np.where(xs < w, smooth((xs - (w - edge_seam)) / edge_seam), 1) * rows[:, None]
    present = np.where(xs < w, smooth((xs - (w - edge_seam - reach)) / reach), 1) * rows[:, None]
    return blend_in(base, mirror, present, dominant)


def fill(slug, clip, axis, pad):
    vdir = ROOT / 'assets' / 'vfx' / slug
    prov_path = vdir / 'provenance.json'
    prov = json.loads(prov_path.read_text(encoding='utf-8'))
    row = prov['clips'][clip]
    if 'edges filled' in row.get('keying', ''):
        raise SystemExit(f'{slug} {clip}: already filled, run it on the keyed atlas only')
    src = vdir / row['file']
    rgba = np.asarray(Image.open(src).convert('RGBA')).astype(np.float32) / 255
    pm = np.concatenate([rgba[..., :3] * rgba[..., 3:4], rgba[..., 3:4]], -1)
    w, h, cols = row['cellW'], row['cellH'], row['cols']
    corner = 0
    if 'corner masked' in row.get('keying', '') and row.get('sourceRect'):
        x0, _, x1, _ = row['sourceRect']
        corner = round(250 * w / (x1 - x0))  # key_vfx.py blanks 250 source px
    nw = w + pad
    out = np.zeros((h * row['rows'], nw * cols, 4), np.float32)
    for f in range(row['frames']):
        x, y = (f % cols) * w, (f // cols) * h
        out[y:y + h, (f % cols) * nw:(f % cols + 1) * nw] = fill_cell(pm[y:y + h, x:x + w], axis, corner, pad)
    a = out[..., 3:4]
    rgb = np.where(a > 1e-4, out[..., :3] / np.maximum(a, 1e-4), 0)
    img = Image.fromarray(np.clip(np.concatenate([rgb, a], -1) * 255 + 0.5, 0, 255).astype(np.uint8), 'RGBA')
    buf = io.BytesIO()
    img.save(buf, 'WEBP', quality=88, alpha_quality=95, method=5)
    data = buf.getvalue()
    sha = hashlib.sha256(data).hexdigest()
    name = f'{clip}-{sha[:8]}.webp'
    (vdir / name).write_bytes(data)
    if src.name != name:
        src.unlink()
    note = (f'; edges filled by scripts/hero/fill-vfx-edges.py (mirror axis x={axis}, corner {corner}px, '
            f'right pad {pad}px)')
    row.update(file=name, sha256=sha, bytes=len(data), cellW=nw, atlasWidth=nw * cols,
               keying=row.get('keying', '') + note)
    prov_path.write_text(json.dumps(prov, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    edge = [int((out[(f // cols) * h:(f // cols + 1) * h, (f % cols + 1) * nw - 2:(f % cols + 1) * nw, 3] > .5).sum())
            for f in range(row['frames'])]
    print(f'{slug} {clip}: {src.name} -> {name} ({len(data)} B, cell {nw}x{h}, '
          f'alpha {a.sum() / pm[..., 3].sum():.3f}x, opaque px on new right border {sum(edge)})')


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('slugs', nargs='+')
    ap.add_argument('--clip', default='vfx-ultimate')
    ap.add_argument('--axis', type=float, required=True)
    ap.add_argument('--pad', type=int, default=64)
    args = ap.parse_args()
    for s in args.slugs:
        fill(s, args.clip, args.axis, args.pad)
