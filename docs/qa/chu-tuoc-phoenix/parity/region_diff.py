# Region diff: demo enemy0 (py-frame.png, foot 690,540, sil bh 247) vs live game e-0 at d=20
# (foot device px + bhDev from report.d20). Both crops normalized to the silhouette height -> 256 px tall.
# usage: python region_diff.py <game.png> <report.json> <out-prefix>
import sys, json, numpy as np
from PIL import Image
HERE = __file__.rsplit('\\', 1)[0].rsplit('/', 1)[0]
def crop(img, fx, fy, bh, N=256):
    # box: 1.2 bh wide each side, 1.5 bh above foot, 0.15 bh below
    x0, x1, y0, y1 = fx - 1.0 * bh, fx + 1.0 * bh, fy - 1.6 * bh, fy + 0.2 * bh
    c = img.crop((int(x0), int(y0), int(x1), int(y1))).resize((int(N * 2 / 1.8), N), Image.BICUBIC)
    return np.asarray(c.convert('RGB'), np.float32)
demo = Image.open(sys.argv[4] if len(sys.argv) > 4 else HERE + '/py-frame.png'); meta = json.load(open(HERE + '/py-meta.json'))
D = crop(demo, meta['px'], meta['py'], meta['bh'])
rep = json.load(open(sys.argv[2], encoding='utf-8'))
e0 = [x for x in rep['d20'] if x['id'] == 'e-0'][0]
R = e0.get('rect') or {'x': 0, 'y': 0, 'sx': 1, 'sy': 1}
G = crop(Image.open(sys.argv[1]), R['x'] + e0['footDx'] * R['sx'], R['y'] + e0['footDy'] * R['sy'], e0['bhDev'] * R['sy'])
diff = np.abs(D - G)
def stats(a):
    lum = a @ np.array([.299, .587, .114], np.float32)
    hot = lum > 150
    rows = np.where(hot.any(1))[0]
    return dict(meanLum=round(float(lum.mean()), 2), peakLum=round(float(np.percentile(lum, 99.5)), 1),
                hotPct=round(float(hot.mean() * 100), 2),
                hotTopFracOfH=round(float(1 - rows.min() / a.shape[0]), 3) if len(rows) else 0,
                orange=round(float(((a[..., 0] > 160) & (a[..., 1] > 60) & (a[..., 2] < 120)).mean() * 100), 2))
def flamemask(a):
    return (a[..., 0] > 140) & (a[..., 1] > 45) & (a[..., 0] > a[..., 2] + 25)
fm = flamemask(D) | flamemask(G)
def bands(a):
    o = (a[..., 0] > 160) & (a[..., 1] > 60) & (a[..., 2] < 120); h = a.shape[0]
    return [round(float(o[:int(h * .4)].mean() * 100), 2), round(float(o[int(h * .4):int(h * .78)].mean() * 100), 2), round(float(o[int(h * .78):].mean() * 100), 2)]
out = dict(meanAbsDiff=round(float(diff.mean()), 2),
           flameMaskedDiff=round(float(diff[fm].mean()), 2) if fm.any() else 0,
           flameMaskPct=round(float(fm.mean() * 100), 2), demo=stats(D), game=stats(G),
           orangeBandsDemo=bands(D), orangeBandsGame=bands(G), e0=e0)
Image.fromarray(np.concatenate([D, G, np.clip(diff * 2, 0, 255)], 1).astype(np.uint8)).save(sys.argv[3] + '-region.png')
json.dump(out, open(sys.argv[3] + '-region.json', 'w'), indent=1)
print(json.dumps({k: v for k, v in out.items() if k != 'e0'}))
