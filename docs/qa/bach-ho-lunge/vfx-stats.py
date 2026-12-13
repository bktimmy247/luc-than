import numpy as np
from PIL import Image
from pathlib import Path
base = Path(r"C:\lt\wt-bach-ho-lunge\assets\vfx\bach-ho-sat-than")
out = Path(r"C:\lt\wt-bach-ho-lunge\docs\qa\bach-ho-lunge")
f, cols, rows, cw, ch, frames = "vfx-ultimate-7912c6a8.webp", 8, 3, 360, 202, 24
im = Image.open(base / f).convert("RGBA")
sheet = Image.new("RGBA", (cols * cw, rows * ch), (40, 44, 52, 255))
arr = np.asarray(im)
for i in range(frames):
    x, y = (i % cols) * cw, (i // cols) * ch
    cell = im.crop((x, y, x + cw, y + ch))
    sheet.paste(cell, (x, y), cell)
    a = arr[y:y + ch, x:x + cw, 3]
    ys, xs = np.nonzero(a > 24)
    if len(xs):
        print(f"f{i:02d} bbox x[{xs.min()},{xs.max()}] y[{ys.min()},{ys.max()}] c=({xs.mean():.0f},{ys.mean():.0f}) area={len(xs)}")
    else:
        print(f"f{i:02d} empty")
sheet.convert("RGB").save(out / "sheet-vfx-ultimate.png")
print("saved")