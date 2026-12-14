"""Soften the hard straight cuts in a keyed VFX atlas (owner 14/12/2026: "ulti chạm mép frame nên nhìn ko tự nhiên").

key_vfx.py crops each owner clip to a source rectangle and blanks the bottom-right sparkle corner. When the effect
in the clip is bigger than that rectangle, every cell ends in a straight line at the cell border and in a square
notch at the corner, and the game shows those lines in the middle of the field. This pass softens only those lines:
a thin alpha ramp (8 px) at each cell border and a 16 px soft, rounded edge around the blanked corner, so the cut
reads as a soft edge while the rest of the effect stays as it was (~98% of the alpha kept).

Do not widen the ramps: a first version used 34 px borders and a 70 px corner fade and the owner rejected it on
14/12/2026 because it erased a large part of the effect ("sao e xoá luôn 1 nửa vậy ... làm mờ mép hay thế nào để
hợp lý chứ ko đc cắt thế"). The art inside the blanked corner is gone from the atlas; only re-keying the owner clip
with a smaller corner mask brings it back.

  python3 scripts/hero/feather-vfx-edges.py <slug> [<slug> ...] [--clip vfx-ultimate] [--edge 8] [--corner-fade 16]

Alpha only (colour untouched), same cells and timing. Writes <clip>-<sha8>.webp, removes the old atlas of that clip
and updates its provenance row (file, sha256, bytes, keying note). Idempotent enough: running it twice fades a little
more, so run it once per atlas.
"""
import argparse, hashlib, io, json
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]


def smooth(x):
    x = np.clip(x, 0.0, 1.0)
    return x * x * (3 - 2 * x)


def cell_mask(w, h, edge, corner, corner_fade):
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32) + 0.5
    d_edge = np.minimum(np.minimum(xs, w - xs), np.minimum(ys, h - ys))
    m = smooth(d_edge / edge)
    if corner > 0:
        # distance to the blanked bottom-right square [w-corner, w] x [h-corner, h]
        dx = np.maximum((w - corner) - xs, 0.0)
        dy = np.maximum((h - corner) - ys, 0.0)
        m *= smooth(np.hypot(dx, dy) / corner_fade)
    return m


def feather(slug, clip, edge, corner_fade):
    vdir = ROOT / 'assets' / 'vfx' / slug
    prov_path = vdir / 'provenance.json'
    prov = json.loads(prov_path.read_text(encoding='utf-8'))
    row = prov['clips'][clip]
    src = vdir / row['file']
    im = Image.open(src).convert('RGBA')
    a = np.asarray(im).copy()
    w, h = row['cellW'], row['cellH']
    corner = 0
    if 'corner masked' in row.get('keying', '') and row.get('sourceRect'):
        x0, y0, x1, y1 = row['sourceRect']
        corner = 250 * w / (x1 - x0)  # key_vfx.py blanks 250 source px
    m = cell_mask(w, h, edge, corner, corner_fade)
    for f in range(row['frames']):
        x, y = (f % row['cols']) * w, (f // row['cols']) * h
        cell = a[y:y + h, x:x + w, 3].astype(np.float32)
        a[y:y + h, x:x + w, 3] = np.round(cell * m).astype(np.uint8)
    out = Image.fromarray(a, 'RGBA')
    buf = io.BytesIO()
    out.save(buf, 'WEBP', quality=88, alpha_quality=95, method=5)
    data = buf.getvalue()
    sha = hashlib.sha256(data).hexdigest()
    name = f'{clip}-{sha[:8]}.webp'
    (vdir / name).write_bytes(data)
    if src.name != name:
        src.unlink()
    note = f'; edges feathered by scripts/hero/feather-vfx-edges.py (edge {edge}px, corner fade {corner_fade}px)'
    row.update(file=name, sha256=sha, bytes=len(data), keying=row.get('keying', '').split('; edges feathered')[0] + note)
    prov_path.write_text(json.dumps(prov, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(f'{slug} {clip}: {src.name} -> {name} ({len(data)} B, corner {corner:.0f}px)')


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('slugs', nargs='+')
    ap.add_argument('--clip', default='vfx-ultimate')
    ap.add_argument('--edge', type=float, default=8.0)
    ap.add_argument('--corner-fade', type=float, default=16.0)
    args = ap.parse_args()
    for s in args.slugs:
        feather(s, args.clip, args.edge, args.corner_fade)
