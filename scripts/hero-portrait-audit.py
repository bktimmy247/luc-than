import glob, json, os
from PIL import Image
import numpy as np
rows = []
for p in sorted(glob.glob("assets/characters/*/portrait-*.webp")):
    slug = p.split(os.sep)[-2]
    im = Image.open(p)
    arr = np.asarray(im.convert("RGBA"))
    a = arr[:, :, 3]
    ys = np.where((a > 8).any(1))[0]
    xs = np.where((a > 8).any(0))[0]
    h, w = arr.shape[:2]
    body_h = int(ys[-1] - ys[0] + 1) if len(ys) else 0
    body_w = int(xs[-1] - xs[0] + 1) if len(xs) else 0
    rows.append(dict(slug=slug, w=w, h=h, ar=round(w / h, 4), bodyW=body_w, bodyH=body_h,
                     fillH=round(body_h / h, 3), fillW=round(body_w / w, 3), bytes=os.path.getsize(p)))
ref = next(r for r in rows if r["slug"] == "tieu-linh")
print(f"{'slug':24s} {'px':>11s} {'ar':>6s} {'body':>11s} {'fillH':>6s} {'fillW':>6s} {'KB':>6s}  dev")
for r in rows:
    dev = f"{r['fillH'] - ref['fillH']:+.3f}/{r['fillW'] - ref['fillW']:+.3f} ar{r['ar'] - ref['ar']:+.3f}"
    print(f"{r['slug']:24s} {str(r['w']) + 'x' + str(r['h']):>11s} {r['ar']:>6.3f} "
          f"{str(r['bodyW']) + 'x' + str(r['bodyH']):>11s} {r['fillH']:>6.3f} {r['fillW']:>6.3f} {r['bytes']/1024:>6.0f}  {dev}")
print()
print("REF tieu-linh:", ref)
