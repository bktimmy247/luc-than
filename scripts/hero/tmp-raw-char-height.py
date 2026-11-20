"""Measure the character's raw height inside each 720p source clip (before packing), to see whether the
Flow clips were generated with the same camera distance. Green-screen background is ignored."""
import subprocess, sys, tempfile
from pathlib import Path
import numpy as np
from PIL import Image

clips = {
    "idle": r"C:\lt\packs\_qa\native720-input\idle.mp4",
    "run": r"C:\lt\packs\_qa\native720-input\run.mp4",
    "atk": r"C:\lt\packs\_qa\native720-input\atk.mp4",
    "ultimate": r"C:\lt\packs\_qa\native720-input\ulti.mp4",
    "hit": r"C:\lt\packs\_qa\native720-input\hit.mp4",
    "fall-die": r"C:\lt\packs\_qa\native720-input\fall.mp4",
}
for name, path in clips.items():
    with tempfile.TemporaryDirectory() as td:
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", path, "-vf", "fps=6", str(Path(td) / "f_%03d.png")], check=True)
        heights = []
        for f in sorted(Path(td).glob("f_*.png")):
            im = np.asarray(Image.open(f).convert("RGB"), dtype=np.int16)
            r, g, b = im[..., 0], im[..., 1], im[..., 2]
            fg = (g - np.maximum(r, b)) < 60          # not green screen
            ys = np.where(fg.any(axis=1))[0]
            if len(ys):
                heights.append(int(ys.max() - ys.min() + 1))
        if heights:
            h = np.array(heights)
            print(f"{name:9s} raw char height: median {int(np.median(h)):4d}  min {h.min():4d}  max {h.max():4d}  frames {len(h)}")
