# Nghiep Hoa Tu La wheel ultimate (owner 16/12/2026: combine B "several wheels orbit around Tu La" with A "one by
# one each wheel launches from his body, rolls across the enemy line, comes back to Tu La and vanishes").
# Both clips are cut out of the hero's OWN painted ultimate atlas (vfxultimate-... .webp, owner clip vfxulti.mp4):
#   vfx-wheel       one circular cell with the dark iron dharma wheel (rune rim + 10 thorns) from cell 3; the baked
#                   target reticle and the flame tail stay out. The runtime rotates this painted disc: no wheel is
#                   ever drawn by code.
#   vfx-wheel-fire  the burning ground strip under the wheel from cell 10, squashed onto the floor as the rolling
#                   track / scorch (below layer).
# Usage: python scripts/hero/build-tula-wheels.py [--preview DIR]
# Writes vfx-wheel-<sha8>.webp / vfx-wheel-fire-<sha8>.webp, removes older files of those two clips and updates
# assets/vfx/nghiep-hoa-tu-la/provenance.json. Then run: node scripts/hero/resync-authored-runtime.mjs
import sys, json, hashlib
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
BASE = ROOT / 'assets/vfx/nghiep-hoa-tu-la'
PROV = json.loads((BASE / 'provenance.json').read_text(encoding='utf-8'))
SRC_NAME = PROV['clips']['vfx-ultimate']['file']
CELL_W, CELL_H = PROV['clips']['vfx-ultimate']['cellW'], PROV['clips']['vfx-ultimate']['cellH']
atlas = Image.open(BASE / SRC_NAME).convert('RGBA')

def cell(i):
    r, c = divmod(i, 8)
    return atlas.crop((c * CELL_W, r * CELL_H, c * CELL_W + CELL_W, r * CELL_H + CELL_H))

def save(img, key, role, pivot, foot):
    out = BASE / f'{key}-tmp.webp'
    img.save(out, 'WEBP', lossless=False, quality=92, method=6)
    data = out.read_bytes()
    sha = hashlib.sha256(data).hexdigest()[:8]
    final = BASE / f'{key}-{sha}.webp'
    out.replace(final)
    for old in BASE.glob(f'{key}-*.webp'):
        if old.name != final.name:
            old.unlink()
    PROV['clips'][key] = {'file': final.name, 'frames': 1, 'cols': 1, 'rows': 1,
                          'cellW': img.width, 'cellH': img.height, 'atlasWidth': img.width, 'atlasHeight': img.height,
                          'frameMs': 60, 'blend': 'source-over', 'pivot': pivot, 'foot': foot,
                          'sourceClip': 'vfx-ultimate (owner clip vfxulti.mp4)', 'role': role,
                          'generator': 'scripts/hero/build-tula-wheels.py',
                          'sha256': hashlib.sha256(data).hexdigest(), 'bytes': len(data)}
    return final

# ---- vfx-wheel: 192x192 cell, disc centre (95,101) radius 84 of cell 3, soft circular alpha ----
S = 192
src = cell(3)
out = Image.new('RGBA', (S, S), (0, 0, 0, 0))
out.paste(src, (S // 2 - 95, S // 2 - 101))
a = np.asarray(out).astype(np.float64)
yy, xx = np.mgrid[0:S, 0:S]
r = np.hypot(xx - (S / 2 - 0.5), yy - (S / 2 - 0.5))
mask = np.clip((84.0 - r) / 6.0, 0, 1)                 # soft rim: 78..84
mask = mask * mask * (3 - 2 * mask)
a[..., 3] *= mask
wheel = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')
wfile = save(wheel, 'vfx-wheel', 'painted dharma wheel disc (cell 3 of vfx-ultimate), rotated at run time', S // 2, S // 2)

# ---- vfx-wheel-fire: burning ground strip from cell 10 ----
strip = cell(10).crop((8, 150, 150, 192))              # 142x42 band: flames + embers along the floor line (wheel rim cropped out)
sfile = save(strip, 'vfx-wheel-fire', 'burning ground strip (cell 10 of vfx-ultimate): rolling track / scorch',
             strip.width // 2, strip.height)
(BASE / 'provenance.json').write_text(json.dumps(PROV, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')

if '--preview' in sys.argv:
    d = Path(sys.argv[sys.argv.index('--preview') + 1]); d.mkdir(parents=True, exist_ok=True)
    bg = Image.new('RGBA', (S * 2 + 20, S + 60), (46, 44, 50, 255))
    bg.alpha_composite(wheel, (0, 0)); bg.alpha_composite(wheel.rotate(-38, resample=Image.BICUBIC), (S + 20, 0))
    bg.alpha_composite(strip, (0, S + 10))
    bg.convert('RGB').save(d / 'tula-wheels-preview.png')
print('vfx-wheel', wfile.name, wheel.size, 'vfx-wheel-fire', sfile.name, strip.size)
