"""Re-map the reviewed roster portrait landmarks into the new 569x446 avatar frame.

Landmarks are "(eyeX%, eyeY%, faceWidth%) of the portrait image". Re-framing keeps the
artwork identical but moves/resizes it inside the frame, so each reviewed point must be
transported through the same body-bbox transform; leaving the old numbers would move every
face off the roster card.
"""
import glob, json, os, re
import numpy as np
from PIL import Image

BEFORE = r"C:\Users\Admin\aicoworker\openclaw\workspace-main\tmp\size-avatar-1201\portraits-before"
MODULE = "src/domain/hero/roster-portrait.mjs"
W, H = 569, 446


def bbox(path):
    a = np.asarray(Image.open(path).convert("RGBA"))[:, :, 3]
    ys, xs = np.where(a > 8)
    return int(xs.min()), int(ys.min()), int(xs.max()) - int(xs.min()) + 1, int(ys.max()) - int(ys.min()) + 1, a.shape[1], a.shape[0]


src = open(MODULE, encoding="utf-8").read()
pattern = re.compile(r"'assets/characters/([a-z0-9-]+)/portrait-\*\.webp':\[(\d+),(\d+),(\d+)\]")
changed = []
for m in pattern.finditer(src):
    slug, x, y, w = m.group(1), int(m.group(2)), int(m.group(3)), int(m.group(4))
    before = os.path.join(BEFORE, slug + ".webp")
    now = glob.glob(os.path.join("assets/characters", slug, "portrait-*.webp"))
    if not os.path.exists(before) or not now:
        continue
    bx, by, bw, bh, ow, oh = bbox(before)
    px, py, pw = x / 100 * ow, y / 100 * oh, w / 100 * ow
    rx, ry, rw = (px - bx) / bw, (py - by) / bh, pw / bw
    nx, ny, nw, nh, nW, nH = bbox(now[0])
    X = round((nx + rx * nw) / nW * 100)
    Y = round((ny + ry * nh) / nH * 100)
    Wp = round(rw * nw / nW * 100)
    changed.append((slug, m.group(0), f"'assets/characters/{slug}/portrait-*.webp':[{X},{Y},{Wp}]"))
    print(f"{slug:26s} {x},{y},{w} -> {X},{Y},{Wp}")

for slug, old, new in changed:
    src = src.replace(old, new)
open(MODULE, "w", encoding="utf-8", newline="\n").write(src)
print("updated", len(changed))
