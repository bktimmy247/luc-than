"""VFX atlas from an OWNER BLACK-BACKGROUND clip - keeps the original colours.

The green-screen pipeline (key_vfx.py) keys a green backdrop, which strips the effect of its
own colour. A clip that was rendered on pure black does not need keying at all: keep the black
in the pixels and let the battle draw it with an additive blend ('lighter'), where black adds
nothing and the effect keeps its full saturation. Frames become RGB (opaque), so no alpha ramp
can eat the colour.

  <pack python> scripts/hero/vfx-atlas-black.py --src C:/lt/packs/<slug>/clips/vfxsfx-atk.mp4 \
      --slug da-diep --key vfx-basic --frame-ms 10 --root .

Writes assets/vfx/<slug>/<key>-p<N>-<sha8>.webp (one file per page, immutable-cache named) and
prints the provenance row ready to merge into assets/vfx/<slug>/provenance.json.
Every source frame is kept (no sampling): pages exist only to stay inside the 12 MiB
decoded-page budget that iOS enforces (hero-doctor).
"""
import argparse, hashlib, json, os, subprocess, sys, tempfile
from pathlib import Path

import numpy as np
from PIL import Image

MAX_PAGE_PX = 3_130_000  # 12 MiB / 4 bytes, with headroom for the hero-doctor check

ap = argparse.ArgumentParser()
ap.add_argument('--src', required=True)
ap.add_argument('--slug', required=True)
ap.add_argument('--key', required=True, help='vfx-basic / vfx-ultimate')
ap.add_argument('--root', default='.')
ap.add_argument('--cols', type=int, default=8)
ap.add_argument('--page-frames', type=int, default=48)
ap.add_argument('--frame-ms', type=float, required=True)
ap.add_argument('--quality', type=int, default=92)
ap.add_argument('--threshold', type=int, default=18, help='luma above this counts as content')
a = ap.parse_args()

src = Path(a.src)
root = Path(a.root)

tmp = Path(tempfile.mkdtemp())
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(src), str(tmp / 'f_%04d.png')], check=True)
files = sorted(tmp.glob('f_*.png'))
if not files:
    raise SystemExit('no frames decoded')
fps = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=r_frame_rate',
                      '-of', 'csv=p=0', str(src)], capture_output=True, text=True).stdout.strip()
W, H = Image.open(files[0]).size

# ---- pass 1: union content box over every frame (quarter-size so it stays cheap) ----
union = None
for f in files:
    small = Image.open(f).convert('L').resize((W // 4, H // 4), Image.BILINEAR)
    m = np.asarray(small) > a.threshold
    union = m if union is None else (union | m)
ys, xs = np.nonzero(union)
x0, x1 = xs.min() * 4, (xs.max() + 1) * 4
y0, y1 = ys.min() * 4, (ys.max() + 1) * 4
pad = 4
x0, y0 = max(0, x0 - pad), max(0, y0 - pad)
x1, y1 = min(W, x1 + pad), min(H, y1 + pad)
cw, ch = x1 - x0, y1 - y0
aspect = cw / ch

# ---- cell size: all frames of a page must fit the decoded-page budget ----
page_frames = min(a.page_frames, len(files))
area = MAX_PAGE_PX / page_frames
cellW = max(1, int(round((area * aspect) ** .5)))
cellH = max(1, int(round(area / cellW)))
rows = (page_frames + a.cols - 1) // a.cols
if cellW * a.cols > 4096 or cellH * rows > 4096:
    raise SystemExit(f'page {cellW * a.cols}x{cellH * rows} exceeds 4096 edge')

pages = []
for start in range(0, len(files), page_frames):
    batch = files[start:start + page_frames]
    atlas = Image.new('RGB', (cellW * a.cols, cellH * rows), (0, 0, 0))
    for i, f in enumerate(batch):
        cell = Image.open(f).convert('RGB').crop((x0, y0, x1, y1)).resize((cellW, cellH), Image.LANCZOS)
        atlas.paste(cell, ((i % a.cols) * cellW, (i // a.cols) * cellH))
    outdir = root / 'assets' / 'vfx' / a.slug
    outdir.mkdir(parents=True, exist_ok=True)
    digest = hashlib.sha256(atlas.tobytes()).hexdigest()[:8]
    tmpname = outdir / f'{a.key}-p{len(pages)}-pending.webp'
    atlas.save(tmpname, 'WEBP', quality=a.quality, method=6)
    # immutable asset cache: the file name must carry the hash of the BYTES we ship (hero-doctor checks it)
    digest = hashlib.sha256(tmpname.read_bytes()).hexdigest()[:8]
    name = f'{a.key}-p{len(pages)}-{digest}.webp'
    if (outdir / name).exists():
        (outdir / name).unlink()
    tmpname.replace(outdir / name)
    pages.append({'file': name, 'frames': len(batch), 'cols': a.cols, 'rows': rows,
                  'atlasWidth': cellW * a.cols, 'atlasHeight': cellH * rows})

row = {
    'frames': len(files),
    'cols': a.cols,
    'rows': rows,
    'cellW': cellW,
    'cellH': cellH,
    'pageFrames': page_frames,
    'pages': pages,
    'frameMs': a.frame_ms,
    'blend': 'lighter',
    'pivot': cellW // 2,
    'foot': cellH // 2,
    'sourceClip': src.name,
    'sourceFrames': len(files),
    'sourceFps': fps,
    'sourceRect': [int(x0), int(y0), int(cw), int(ch)],
    'keying': 'none - black backdrop kept opaque, drawn additively (lighter); colours untouched',
    'role': a.key,
}
print(json.dumps(row, ensure_ascii=False, indent=1))
