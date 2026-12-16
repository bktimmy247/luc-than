# Cut the flying bone wheel of Cốt Luân Thiết Nữ out of her own painted ATK VFX (owner clip vfxatk, atlas
# vfx-basic) into a 2-frame projectile sprite for the volley ultimate (owner 16/12/2026: Cốt Luân gets the same
# treatment as Thổ A, "dùng chiêu đánh thường ATK để làm thành ulti").
#   vfx-basic-wheel  frames 4 and 5 of vfx-basic: the rune saw-wheel with its painted magenta trail, smoke and
#                    sparks, flying toward +x. Each frame is re-centred on the wheel hub (circle fitted to the
#                    saw-teeth on the leading edge) so the two frames alternate in place and read as spinning.
#                    The target-lock star that frame 5 paints in front of the wheel (a separate blob) is left out.
# No pixel is redrawn: only crop, alignment and dropping that one blob. Lossless webp, content-hashed name.
# Writes the clip row into provenance.json (kept in place when it is already there with the same hash).
# Deterministic. Usage: python3 scripts/hero/build-cot-luan-wheel.py [--preview DIR]
import os, sys, json, hashlib, io
import numpy as np
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SLUG = 'cot-luan-thiet-nu'
VFX = os.path.join(ROOT, 'assets/vfx', SLUG)
KEY = 'vfx-basic-wheel'
SRC_FRAMES = (4, 5)
CELL_W, CELL_H, PIVOT, FOOT = 208, 104, 164, 52   # pivot/foot = the wheel hub

def components(mask):
    h, w = mask.shape
    lab = np.zeros((h, w), np.int32); n = 0
    for y in range(h):
        for x in range(w):
            if mask[y, x] and not lab[y, x]:
                n += 1; st = [(y, x)]; lab[y, x] = n
                while st:
                    a, b = st.pop()
                    for dy in (-1, 0, 1):
                        for dx in (-1, 0, 1):
                            yy, xx = a + dy, b + dx
                            if 0 <= yy < h and 0 <= xx < w and mask[yy, xx] and not lab[yy, xx]:
                                lab[yy, xx] = n; st.append((yy, xx))
    return lab, n

def hub(alpha, main):
    # circle through the leading edge (right contour) of the wheel: the teeth are the only thing there
    pts = []
    for y in range(alpha.shape[0]):
        xs = np.where(main[y])[0]
        if len(xs): pts.append((xs.max(), y))
    pts = np.array(pts, float); sel = pts[pts[:, 0] > pts[:, 0].max() - 22]
    A = np.c_[2 * sel[:, 0], 2 * sel[:, 1], np.ones(len(sel))]
    cx, cy, k = np.linalg.lstsq(A, (sel ** 2).sum(1), rcond=None)[0]
    return cx, cy, float(np.sqrt(k + cx * cx + cy * cy))

def build():
    prov_path = os.path.join(VFX, 'provenance.json')
    prov = json.load(open(prov_path, encoding='utf-8'))
    src = prov['clips']['vfx-basic']
    atlas = np.array(Image.open(os.path.join(VFX, src['file'])).convert('RGBA'))
    cw, ch, cols = src['cellW'], src['cellH'], src['cols']
    out = np.zeros((CELL_H, CELL_W * len(SRC_FRAMES), 4), np.uint8)
    notes = []
    for i, f in enumerate(SRC_FRAMES):
        cell = atlas[(f // cols) * ch:(f // cols + 1) * ch, (f % cols) * cw:(f % cols + 1) * cw].copy()
        a = cell[:, :, 3]
        lab, n = components(a > 40)
        sizes = [(lab == j).sum() for j in range(1, n + 1)]
        big = 1 + int(np.argmax(sizes))
        cx, cy, r = hub(a, (lab == big) & (a > 100))
        # drop every blob that starts in front of the wheel (frame 5: the target-lock star)
        keep = np.ones_like(a, bool)
        for j in range(1, n + 1):
            xs = np.where((lab == j).any(0))[0]
            if xs.min() > cx + r + 2: keep &= lab != j
        faint = (a > 0) & (lab == 0)
        keep &= ~(faint & (np.arange(cw)[None, :] > cx + r + 2))
        cell[~keep] = 0
        ox, oy = int(round(PIVOT - cx)), int(round(FOOT - cy))
        ys, xs = np.where(cell[:, :, 3] > 0)
        assert xs.min() + ox >= 0 and xs.max() + ox < CELL_W and ys.min() + oy >= 0 and ys.max() + oy < CELL_H, (f, ox, oy)
        dst = out[:, i * CELL_W:(i + 1) * CELL_W]
        dst[ys + oy, xs + ox] = cell[ys, xs]
        notes.append(f'frame {f}: hub ({cx:.1f},{cy:.1f}) r {r:.1f}')
    img = Image.fromarray(out, 'RGBA')
    b = io.BytesIO(); img.save(b, 'WEBP', lossless=True, quality=100, method=6); data = b.getvalue()
    sha = hashlib.sha256(data).hexdigest(); name = f'{KEY}-{sha[:8]}.webp'
    for fn in os.listdir(VFX):
        if fn.startswith(KEY + '-') and fn != name: os.remove(os.path.join(VFX, fn))
    open(os.path.join(VFX, name), 'wb').write(data)
    row = {'file': name, 'frames': len(SRC_FRAMES), 'cols': len(SRC_FRAMES), 'rows': 1, 'cellW': CELL_W, 'cellH': CELL_H,
           'atlasWidth': CELL_W * len(SRC_FRAMES), 'atlasHeight': CELL_H, 'frameMs': 70, 'blend': 'source-over',
           'pivot': PIVOT, 'foot': FOOT, 'sourceClip': src.get('sourceClip', 'vfxatk.mp4'), 'sourceAtlas': src['file'],
           'sourceFrames': list(SRC_FRAMES),
           'keying': 'inherited from vfx-basic (no re-key)',
           'role': ('ultimate volley projectile (owner 16/12/2026, Cốt Luân ulti from her ATK): the painted rune saw-wheel '
                    'with its trail, cut from vfx-basic frames 4-5, each frame re-centred on the wheel hub (' + '; '.join(notes) +
                    '), flying toward +x; the target-lock star of frame 5 dropped; no pixel redrawn'),
           'generator': 'scripts/hero/build-cot-luan-wheel.py (numpy + PIL, deterministic)',
           'sha256': sha, 'bytes': len(data)}
    prov['clips'][KEY] = row
    open(prov_path, 'w', encoding='utf-8').write(json.dumps(prov, ensure_ascii=False, indent=2) + '\n')
    return img, name

if __name__ == '__main__':
    img, name = build()
    print('wrote', name)
    if '--preview' in sys.argv:
        d = sys.argv[sys.argv.index('--preview') + 1]; os.makedirs(d, exist_ok=True)
        bg = Image.new('RGBA', img.size, (52, 60, 70, 255)); bg.alpha_composite(img)
        bg.resize((img.width * 3, img.height * 3), Image.NEAREST).convert('RGB').save(os.path.join(d, 'cot-luan-wheel.png'))
