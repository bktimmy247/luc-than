from PIL import Image
from pathlib import Path
base = Path(r"C:\lt\wt-bach-ho-lunge\assets\characters\bach-ho-sat-than")
out = Path(r"C:\lt\wt-bach-ho-lunge\docs\qa\bach-ho-lunge")
for key, f, cols, cw, ch, frames in [
    ("ultimate", "ultimate-0-cc2fc2d8.webp", 6, 248, 220, 18),
    ("basic", "basic-0-a690fbcd.webp", 6, 320, 220, 18),
]:
    im = Image.open(base / f).convert("RGBA")
    sheet = Image.new("RGBA", (cols * cw, ((frames + cols - 1) // cols) * ch), (40, 44, 52, 255))
    for i in range(frames):
        cell = im.crop(((i % cols) * cw, (i // cols) * ch, (i % cols + 1) * cw, (i // cols + 1) * ch))
        sheet.paste(cell, ((i % cols) * cw, (i // cols) * ch), cell)
    sheet.convert("RGB").save(out / f"sheet-{key}.png")
print("ok")