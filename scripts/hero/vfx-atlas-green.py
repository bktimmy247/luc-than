"""VFX atlas from an OWNER GREEN-SCREEN clip, keeping EVERY frame and a real alpha channel.

Same idea as vfx-atlas-black.py, but for a clip shot on green (e.g. the ice shield prop): each
frame is keyed with scripts/hero/key_vfx.py's own difference matte, so the effect keeps its
colour while the backdrop drops out. Frames are never subsampled; pages exist only to stay
inside the 12 MiB decoded-page budget that hero-doctor enforces.

  <pack python> scripts/hero/vfx-atlas-green.py --src C:/lt/packs/<slug>/clips/khien.mp4 \
      --slug bang-lang --key vfx-shield --frame-ms 41.667 --root .

Writes assets/vfx/<slug>/<key>-p<N>-<sha8>.webp and prints the provenance row.
"""
import argparse, hashlib, importlib.util, json, subprocess, tempfile
from pathlib import Path

import numpy as np
from PIL import Image

MAX_PAGE_PX = 3_130_000

spec = importlib.util.spec_from_file_location('key_vfx', Path(__file__).with_name('key_vfx.py'))
key_vfx = importlib.util.module_from_spec(spec)
spec.loader.exec_module(key_vfx)

ap = argparse.ArgumentParser()
ap.add_argument('--src', required=True)
ap.add_argument('--slug', required=True)
ap.add_argument('--key', required=True)
ap.add_argument('--root', default='.')
ap.add_argument('--cols', type=int, default=8)
ap.add_argument('--page-frames', type=int, default=48)
ap.add_argument('--frame-ms', type=float, required=True)
ap.add_argument('--quality', type=int, default=92)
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

keyed = [key_vfx.key(f) for f in files]            # RGBA uint8, same matte as key_vfx.py
alpha = np.stack([k[..., 3] for k in keyed])
ys, xs = np.nonzero(alpha.max(0) > 10)
pad = 6
H, W = alpha.shape[1], alpha.shape[2]
x0, x1 = max(0, int(xs.min()) - pad), min(W, int(xs.max()) + 1 + pad)
y0, y1 = max(0, int(ys.min()) - pad), min(H, int(ys.max()) + 1 + pad)
cw0, ch0 = x1 - x0, y1 - y0
aspect = cw0 / ch0

page_frames = min(a.page_frames, len(files))
area = MAX_PAGE_PX / page_frames
cellW = max(1, int(round((area * aspect) ** .5)))
cellH = max(1, int(round(area / cellW)))
rows = (page_frames + a.cols - 1) // a.cols
if cellW * a.cols > 4096 or cellH * rows > 4096:
    raise SystemExit(f'page {cellW * a.cols}x{cellH * rows} exceeds 4096 edge')

outdir = root / 'assets' / 'vfx' / a.slug
outdir.mkdir(parents=True, exist_ok=True)
pages = []
for start in range(0, len(files), page_frames):
    batch = keyed[start:start + page_frames]
    sheet = Image.new('RGBA', (cellW * a.cols, cellH * rows), (0, 0, 0, 0))
    for i, arr in enumerate(batch):
        im = Image.fromarray(arr, 'RGBA').crop((x0, y0, x1, y1)).resize((cellW, cellH), Image.Resampling.LANCZOS)
        sheet.alpha_composite(im, ((i % a.cols) * cellW, (i // a.cols) * cellH))
    name0 = f'{a.key}-p{len(pages)}-pending.webp'
    sheet.save(outdir / name0, 'WEBP', quality=a.quality, alpha_quality=95, method=6)
    digest = hashlib.sha256((outdir / name0).read_bytes()).hexdigest()[:8]
    name = f'{a.key}-p{len(pages)}-{digest}.webp'
    if (outdir / name).exists():
        (outdir / name).unlink()
    (outdir / name0).replace(outdir / name)
    pages.append({'file': name, 'frames': len(batch), 'cols': a.cols, 'rows': rows,
                  'atlasWidth': cellW * a.cols, 'atlasHeight': cellH * rows})

row = {
    'frames': len(files), 'cols': a.cols, 'rows': rows, 'cellW': cellW, 'cellH': cellH,
    'pageFrames': page_frames, 'pages': pages, 'frameMs': a.frame_ms,
    'blend': 'source-over', 'pivot': cellW // 2, 'foot': cellH // 2,
    'sourceClip': src.name, 'sourceFrames': len(files), 'sourceFps': fps,
    'sourceRect': [int(x0), int(y0), int(x1 - x0), int(y1 - y0)],
    'keying': 'difference matte vs border green (key_vfx.py), every frame kept, alpha ramp 55..150, Gemini corner masked',
    'role': a.key,
}
print(json.dumps(row, ensure_ascii=False, indent=1))
