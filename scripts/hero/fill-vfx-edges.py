"""Fill the cut edges of a keyed VFX atlas with the mirrored other side of the same frame (owner 14/12/2026).

key_vfx.py crops each owner clip to a source rectangle and blanks the bottom-right sparkle corner. When the effect in
the clip is bigger than that rectangle, cells end in a straight line at the right border and in a square notch at the
bottom-right corner, and the game shows those lines in the middle of the field ("ulti chạm mép frame nên nhìn ko tự
nhiên"). Fading or cutting those edges was rejected twice (34/70 px and 8/16 px feathers: "đừng làm mờ và cắt đi như
thế"). The owner asked instead to add effect where it is missing, mirrored from the opposite side, so it looks full:

  1. the blanked bottom-right notch gets the same frame mirrored around the effect's vertical axis, laid under the
     original and taking over across a 12 px seam, so the notch holds the other side's waves / ground glow. Only
     frames whose effect actually reaches the notch border are filled;
  2. in rows where the effect then still runs into the left or right border, the cell is widened on that side
     (at most 96 px, a multiple of 8) and the mirrored side carries the effect past the old border until it ends
     the way it ends on the other side. pivot (and biteAnchor) move by the left pad, so the clip stays where it
     was, and the drawn size depends on cellH only, so nothing gets smaller.

The axis is found per hero (alpha-weighted column centre, median over frames) unless --axis is given.
Mirroring a creature, an arrow or a projectile that flies one way makes a second copy facing back, so look at every
hero's result before keeping it and leave those heroes out (14/12/2026: chuc-long-hoa-dong, dang-phat-yeu-co,
hau-tho-dia-mau, kho-lau-cham-nu, toan-ban-thuong-nhan, trung-co-dong-tu). The printed symmetry score (0..1) is only
a hint; --min-sym skips clips below a score.

Nothing is faded to transparent: original pixels stay under or over the mirror, coverage only grows.
Top/bottom cuts are left as they are (filling them would need a taller cell, which changes the clip's drawn size).

  python3 scripts/hero/fill-vfx-edges.py <slug>... [--clip vfx-ultimate] [--axis X] [--pad N] [--dry]

Run it on the atlas as key_vfx.py wrote it (it refuses a clip whose keying note already says the edges were filled).
Writes <clip>-<sha8>.webp, removes the old atlas of that clip and updates its provenance row (file, sha256, bytes,
cellW, atlasWidth, pivot, keying note with the axis, corner and pads used). --dry prints what it would do.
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


def dilate_rows(v, r):
    out = v.copy()
    for k in range(1, r + 1):
        out[k:] = np.maximum(out[k:], v[:-k])
        out[:-k] = np.maximum(out[:-k], v[k:])
    return out


def soft_rows(v, r=6):
    return np.clip(np.convolve(np.pad(v, r, mode='edge'), np.ones(2 * r + 1) / (2 * r + 1), 'valid'), 0, 1)


def mirrored(cell, axis, pad_l, width):
    """Canvas of `width` px with the cell at x=pad_l, holding the cell mirrored around cell column `axis`."""
    h, w, _ = cell.shape
    src = np.round(2 * axis - (np.arange(width) - pad_l)).astype(int)
    ok = (src >= 0) & (src < w)
    m = np.zeros((h, width, 4), np.float32)
    m[:, ok] = cell[:, src[ok]]
    return m


def blend_in(base, mirror, present, dominant):
    """Mirror shows where `present`; it is under the original where dominant=0 and over it where dominant=1."""
    gm = mirror * present[..., None]
    t = dominant[..., None]
    return over(base, gm) * (1 - t) + over(gm, base) * t


def side_rows(base, mirror, border_cols, outer_cols):
    """Rows where the effect runs into a border and the mirrored side ends before the new outer border."""
    touch = (base[:, border_cols, 3].max(1) > 0.25).astype(np.float32)
    still_cut = (mirror[:, outer_cols, 3].max(1) > 0.1).astype(np.float32)
    rows = dilate_rows(touch, 10) * (1 - dilate_rows(still_cut, 10))
    return soft_rows(rows), touch


def fill_notch(cell, axis, corner, seam=12, reach=10):
    h, w, _ = cell.shape
    base = cell.copy()
    mirror = mirrored(cell, axis, 0, w)
    ys, xc = np.mgrid[0:h, 0:w].astype(np.float32)
    if corner > 0:
        x0, y0 = w - corner, h - corner
        # only where the effect reaches the blanked corner: then the key cut it, the art did not end there
        ring = np.concatenate([cell[y0:, max(0, x0 - 3):x0, 3].ravel(), cell[max(0, y0 - 3):y0, x0:, 3].ravel()])
        gate = float(smooth(((ring > 0.3).mean() - 0.02) / 0.13))
        if gate > 0:
            dx, dy = np.maximum(x0 - xc, 0), np.maximum(y0 - ys, 0)
            d = np.where(xc >= x0, dy, np.where(ys >= y0, dx, np.hypot(dx, dy)))
            base = blend_in(base, mirror, (1 - smooth(d / (seam + reach))) * gate, (1 - smooth(d / seam)) * gate)
    return base


def fill_sides(cell, axis, pad_l, pad_r, reach=10, edge_seam=22):
    h, w, _ = cell.shape
    width = pad_l + w + pad_r
    base = np.zeros((h, width, 4), np.float32)
    base[:, pad_l:pad_l + w] = cell
    mirror = mirrored(cell, axis, pad_l, width)
    ys, xs = np.mgrid[0:h, 0:width].astype(np.float32)
    xc = xs - pad_l  # cell coordinates
    for side, pad in (('right', pad_r), ('left', pad_l)):
        if pad <= 0:
            continue
        if side == 'right':
            rows, touch = side_rows(base, mirror, slice(pad_l + w - 3, pad_l + w), slice(width - 3, width))
            inside = smooth((xc - (w - edge_seam)) / edge_seam)
            near = smooth((xc - (w - edge_seam - reach)) / reach)
            beyond = xc >= w
        else:
            rows, touch = side_rows(base, mirror, slice(pad_l, pad_l + 3), slice(0, 3))
            inside = smooth(((edge_seam - 1) - xc) / edge_seam)
            near = smooth(((edge_seam + reach - 1) - xc) / reach)
            beyond = xc < 0
        dominant = np.where(beyond, 1, inside) * rows[:, None]
        present = np.where(beyond, 1, near) * rows[:, None]
        base = blend_in(base, mirror, present, dominant)
    return base


def plan(pm, row, axis):
    """Pick the pads: how far the mirrored side reaches past each border in the rows that run into it."""
    w, h, cols = row['cellW'], row['cellH'], row['cols']
    need = {'left': 0, 'right': 0}
    for f in range(row['frames']):
        x, y = (f % cols) * w, (f // cols) * h
        a = pm[y:y + h, x:x + w, 3]
        for side, border in (('right', a[:, -3:]), ('left', a[:, :3])):
            touch = dilate_rows((border.max(1) > 0.25).astype(np.float32), 10) > 0
            for r in np.nonzero(touch)[0]:
                xs = np.nonzero(a[r] > 0.05)[0]
                if not len(xs):
                    continue
                if side == 'right' and xs.min() > 2:
                    need[side] = max(need[side], 2 * axis - xs.min() - (w - 1))
                if side == 'left' and xs.max() < w - 3:
                    need[side] = max(need[side], xs.max() - 2 * axis)
    pads = {k: min(96, int(np.ceil((v + 6) / 8) * 8)) if v > 0 else 0 for k, v in need.items()}
    return pads['left'], pads['right']


def auto_axis(pm, row, corner):
    w, h, cols = row['cellW'], row['cellH'], row['cols']
    cx = []
    for f in range(row['frames']):
        x, y = (f % cols) * w, (f // cols) * h
        col = pm[y:y + h - corner, x:x + w, 3].sum(0)
        if col.sum() > 200:
            cx.append((col * np.arange(w)).sum() / col.sum())
    return float(round(np.median(cx))) if cx else w / 2


def border_px(img, row, w):
    h, cols = row['cellH'], row['cols']
    a = img[..., 3]
    out = []
    for f in range(row['frames']):
        x, y = (f % cols) * w, (f // cols) * h
        c = a[y:y + h, x:x + w] > 0.5
        out.append(int(c[:, :2].sum() + c[:, -2:].sum()))
    return out


def symmetry(pm, row, axis, corner, band=40):
    """How well the frame matches its own mirror image near the corner and overall (0..1), median over the frames
    that reach the corner. Mirroring a creature, an arrow or a projectile flying one way makes a second copy facing
    back, so those clips score low and are left alone."""
    w, h, cols = row['cellW'], row['cellH'], row['cols']
    scores = []

    def score(o, m):
        iou = np.minimum(o[:, 3], m[:, 3]).sum() / max(1e-6, np.maximum(o[:, 3], m[:, 3]).sum())
        col = 1 - np.abs(o[:, :3] - m[:, :3]).sum() / max(1e-6, (o[:, :3] + m[:, :3]).sum())
        return (iou + col) / 2

    for f in range(row['frames']):
        x, y = (f % cols) * w, (f // cols) * h
        c = pm[y:y + h, x:x + w]
        x0, y0 = w - corner, h - corner
        ring = np.concatenate([c[y0:, max(0, x0 - 3):x0, 3].ravel(), c[max(0, y0 - 3):y0, x0:, 3].ravel()])
        side = max(c[:, :3, 3].max(), c[:, -3:, 3].max())
        if (ring > 0.3).mean() < 0.1 and side < 0.25:
            continue
        m = mirrored(c, axis, 0, w)
        near = np.zeros((h, w), bool)
        near[max(0, y0 - band):y0, x0:] = True
        near[y0:, max(0, x0 - band):x0] = True
        whole = np.ones((h, w), bool)
        whole[y0:, x0:] = False
        lo = int(round(2 * axis - w))
        whole[y0:, max(0, lo):max(0, lo + corner)] = False
        scores.append((score(c[near], m[near]) + score(c[whole], m[whole])) / 2)
    return float(np.median(scores)) if scores else 1.0


def fill(slug, clip, axis, pad, dry=False, min_sym=0.0, force=False):
    vdir = ROOT / 'assets' / 'vfx' / slug
    prov_path = vdir / 'provenance.json'
    prov = json.loads(prov_path.read_text(encoding='utf-8'))
    row = prov['clips'][clip]
    if 'edges filled' in row.get('keying', ''):
        print(f'{slug} {clip}: already filled, skipped')
        return
    src = vdir / row['file']
    rgba = np.asarray(Image.open(src).convert('RGBA')).astype(np.float32) / 255
    pm = np.concatenate([rgba[..., :3] * rgba[..., 3:4], rgba[..., 3:4]], -1)
    w, h, cols = row['cellW'], row['cellH'], row['cols']
    corner = 0
    if 'corner masked' in row.get('keying', '') and row.get('sourceRect'):
        x0, _, x1, _ = row['sourceRect']
        corner = round(250 * w / (x1 - x0))  # key_vfx.py blanks 250 source px
    if axis is None:
        axis = auto_axis(pm, row, corner)
    sym = symmetry(pm, row, axis, corner)
    if sym < min_sym and not force:
        print(f'{slug} {clip}: axis {axis:g}, symmetry {sym:.2f} < {min_sym}: one-sided effect, left as it is')
        return
    notched = pm.copy()
    for f in range(row['frames']):
        x, y = (f % cols) * w, (f // cols) * h
        notched[y:y + h, x:x + w] = fill_notch(pm[y:y + h, x:x + w], axis, corner)
    pad_l, pad_r = plan(notched, row, axis) if pad is None else (0, pad)
    nw = pad_l + w + pad_r
    out = np.zeros((h * row['rows'], nw * cols, 4), np.float32)
    for f in range(row['frames']):
        x, y = (f % cols) * w, (f // cols) * h
        out[y:y + h, (f % cols) * nw:(f % cols + 1) * nw] = fill_sides(notched[y:y + h, x:x + w], axis, pad_l, pad_r)
    before, after = border_px(pm, row, w), border_px(out, row, nw)
    a = out[..., 3:4]
    msg = (f'{slug} {clip}: axis {axis:g}, symmetry {sym:.2f}, pad L{pad_l} R{pad_r}, cell {nw}x{h}, alpha {a.sum() / pm[..., 3].sum():.3f}x, '
           f'side-border px {sum(before)} -> {sum(after)}')
    if dry:
        print(msg)
        return out, nw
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
    note = (f'; edges filled by scripts/hero/fill-vfx-edges.py (mirror axis x={axis:g}, corner {corner}px, '
            f'pad left {pad_l}px right {pad_r}px)')
    row.update(file=name, sha256=sha, bytes=len(data), cellW=nw, atlasWidth=nw * cols,
               pivot=row['pivot'] + pad_l, keying=row.get('keying', '') + note)
    if pad_l and isinstance(row.get('biteAnchor'), dict) and 'x' in row['biteAnchor']:
        row['biteAnchor']['x'] += pad_l
    prov_path.write_text(json.dumps(prov, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(msg + f' -> {name} ({len(data)} B)')


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('slugs', nargs='+')
    ap.add_argument('--clip', default='vfx-ultimate')
    ap.add_argument('--axis', type=float, help='effect centre column in cell px (default: median alpha centroid)')
    ap.add_argument('--pad', type=int, help='fixed right pad (default: measured per side, left and right, max 96)')
    ap.add_argument('--dry', action='store_true')
    ap.add_argument('--min-sym', type=float, default=0.0, help='skip clips scoring below this (the score is only a hint: look at the result)')
    ap.add_argument('--force', action='store_true', help='fill even a one-sided clip (look at it first)')
    args = ap.parse_args()
    for s in args.slugs:
        fill(s, args.clip, args.axis, args.pad, args.dry, args.min_sym, args.force)
