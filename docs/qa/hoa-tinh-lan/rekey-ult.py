# Ultimate atlas cells 13-17 (source frames ~104-143) kept the clip's darkened backdrop as opaque pixels:
# the Blender key was tuned for bright green, the clip dims the screen to ~rgb(3,54,9) there, so those cells
# render as a dark rectangle (visible frame edge). Re-key only those cells: near-black despilled backdrop -> alpha 0,
# soft ramp so smoke/embers keep their edges. Pixels of the owner's frames are not repainted, only alpha changes.
import numpy as np, hashlib, json, pathlib
from PIL import Image
D = pathlib.Path(r'C:\lt\wt-hoa-tinh-lan\assets\characters\hoa-tinh-lan')
meta_p = D / 'runtime-meta.json'
meta = json.loads(meta_p.read_text(encoding='utf-8'))
page = meta['clips']['ultimate']['pages'][0]
src = D / page['file']
a = np.array(Image.open(src).convert('RGBA')).astype(np.float32)
W, H, cols = meta['clips']['ultimate']['cellW'], meta['clips']['ultimate']['cellH'], page['cols']
LO, HI = 26.0, 70.0
for k in range(13, 18):
    r, c = divmod(k, cols)
    t = a[r*H:(r+1)*H, c*W:(c+1)*W]
    v = t[..., :3].max(axis=2)
    ramp = np.clip((v - LO) / (HI - LO), 0, 1)
    ramp = ramp * ramp * (3 - 2 * ramp)
    t[..., 3] = t[..., 3] * ramp
    # explosion reaches the cell border -> feather the last 28 px (sides) / 10 px (top, bottom) so no straight cut line shows
    fx = np.minimum(np.arange(W), np.arange(W)[::-1]) / 28.0
    fy = np.minimum(np.arange(H), np.arange(H)[::-1]) / 10.0
    t[..., 3] *= np.clip(fy, 0, 1)[:, None] * np.clip(fx, 0, 1)[None, :]
    print(k, 'opaque% after', round(float((t[..., 3] > 200).mean() * 100), 1))
out = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')
tmp = D / '_tmp.webp'
out.save(tmp, 'WEBP', quality=90, alpha_quality=100, method=6)
h = hashlib.sha256(tmp.read_bytes()).hexdigest()[:8]
dst = D / f'ultimate-0-{h}.webp'
tmp.replace(dst)
print('new', dst.name, dst.stat().st_size, 'old', src.name, src.stat().st_size)
old = page['file']; page['file'] = dst.name
meta_p.write_text(json.dumps(meta, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')
print('OLD', old)
