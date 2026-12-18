# Nghiep Hoa Tu La ultimate, owner 18/12/2026 ("e làm tiếp 545", damage that lands with each wheel): the red flame
# plume that erupts on every wheel's damage beat. Cut out of the hero's OWN painted ultimate atlas (vfx-ultimate,
# owner clip vfxulti.mp4), cell 13: the plume is kept by its red hue (closed so its dark folds stay inside), the
# shadow figure behind it and the floor flames at its foot are left out. No pixel is drawn by code.
# Usage: python scripts/hero/build-tula-plume.py [--preview DIR]
# Writes vfx-wheel-plume-<sha8>.webp, removes older files of that clip and updates
# assets/vfx/nghiep-hoa-tu-la/provenance.json. Then run: node scripts/hero/resync-authored-runtime.mjs
import sys, json, hashlib
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
BASE = ROOT / 'assets/vfx/nghiep-hoa-tu-la'
PROV = json.loads((BASE / 'provenance.json').read_text(encoding='utf-8'))
SRC = PROV['clips']['vfx-ultimate']
atlas = Image.open(BASE / SRC['file']).convert('RGBA')
W, H = SRC['cellW'], SRC['cellH']
r, c = divmod(13, 8)
crop = atlas.crop((c * W + 150, r * H + 22, c * W + 290, r * H + 172))      # 140x150 around the plume
a = np.asarray(crop).astype(np.float64)
R, G, B, A = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
red = np.clip((R - np.maximum(G, B) - 40) / 50, 0, 1) * np.clip((R - 110) / 50, 0, 1)
m = Image.fromarray((red * 255).astype(np.uint8), 'L')
m = m.filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.MinFilter(7)).filter(ImageFilter.GaussianBlur(1.2))
m = np.asarray(m).astype(np.float64) / 255
yy, xx = np.mgrid[0:m.shape[0], 0:m.shape[1]]
m *= 1 - np.clip((yy - 112) / 18, 0, 1) * np.clip((70 - xx) / 25, 0, 1)     # floor flames bottom-left stay out
a[..., 3] = A * m
img = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')
img = img.crop(img.getbbox())

key = 'vfx-wheel-plume'
tmp = BASE / f'{key}-tmp.webp'
img.save(tmp, 'WEBP', lossless=False, quality=92, method=6)
data = tmp.read_bytes()
sha = hashlib.sha256(data).hexdigest()
final = BASE / f'{key}-{sha[:8]}.webp'
tmp.replace(final)
for old in BASE.glob(f'{key}-*.webp'):
    if old.name != final.name:
        old.unlink()
PROV['clips'][key] = {'file': final.name, 'frames': 1, 'cols': 1, 'rows': 1,
                      'cellW': img.width, 'cellH': img.height, 'atlasWidth': img.width, 'atlasHeight': img.height,
                      'frameMs': 60, 'blend': 'source-over', 'pivot': img.width // 2, 'foot': img.height,
                      'sourceClip': 'vfx-ultimate (owner clip vfxulti.mp4)',
                      'role': 'red flame plume (cell 13 of vfx-ultimate): erupts on each wheel damage beat',
                      'generator': 'scripts/hero/build-tula-plume.py', 'sha256': sha, 'bytes': len(data)}
(BASE / 'provenance.json').write_text(json.dumps(PROV, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
if '--preview' in sys.argv:
    d = Path(sys.argv[sys.argv.index('--preview') + 1]); d.mkdir(parents=True, exist_ok=True)
    bg = Image.new('RGBA', img.size, (150, 140, 110, 255)); bg.alpha_composite(img)
    bg.convert('RGB').save(d / 'tula-plume-preview.png')
print(key, final.name, img.size)
