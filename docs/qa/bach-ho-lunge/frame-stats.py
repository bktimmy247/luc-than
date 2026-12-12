import numpy as np
from PIL import Image
from pathlib import Path
base = Path(r"C:\lt\wt-bach-ho-lunge\assets\characters\bach-ho-sat-than")
for key, f, cols, cw, ch, frames in [
    ("ultimate", "ultimate-0-cc2fc2d8.webp", 6, 248, 220, 18),
    ("basic", "basic-0-a690fbcd.webp", 6, 320, 220, 18),
    ("idle", "idle-0-a02c33cd.webp", 8, 240, 220, 30),
]:
    im = np.asarray(Image.open(base / f).convert("RGBA"))
    print(key)
    for i in range(frames):
        cell = im[(i // cols) * ch:(i // cols + 1) * ch, (i % cols) * cw:(i % cols + 1) * cw]
        a = cell[:, :, 3]
        ys, xs = np.nonzero(a > 24)
        if len(xs) == 0:
            print(f"  f{i:02d} empty"); continue
        cx = float(xs.mean()); cy = float(ys.mean())
        print(f"  f{i:02d} bbox x[{xs.min()},{xs.max()}] y[{ys.min()},{ys.max()}] centroid=({cx:.0f},{cy:.0f}) area={len(xs)}")