# Bakes the result screen v7 reward and tip icons in the bag's gold-framed item-icon style.
# Usage: python3 scripts/result-v7/bake_icons.py <repo> <out-dir>
# Bakes result-screen reward icons in the game's item-icon family (the gold-framed square
# icons that the bag already uses for Tinh Thong and Sach EXP), from art in the repo.
import sys, os, hashlib, json, numpy as np
from PIL import Image, ImageDraw, ImageFilter
REPO, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
N = 256
def load(p, size=None):
    im = Image.open(p if os.path.isabs(p) else os.path.join(REPO, p)).convert('RGBA')
    return im.resize((size, size), Image.LANCZOS) if size else im
ref = load('assets/result-victory-v6/tinh-thong.png', N)
a = np.asarray(ref).astype(np.float32)
R, G, B, A = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
yy, xx = np.mgrid[0:N, 0:N]
edge = np.minimum.reduce([xx, yy, N - 1 - xx, N - 1 - yy]).astype(np.float32)
# corner distance for ornaments
cx = np.minimum(xx, N - 1 - xx); cy = np.minimum(yy, N - 1 - yy)
corner = np.hypot(np.maximum(0, 70 - cx), np.maximum(0, 70 - cy))
gold = (R > 120) & (R > B + 45) & (G > 70) & (R >= G * 0.95) & (G > B * 1.05)
band = (edge < 20) | ((cx < 62) & (cy < 62) & (corner > 8))
fmask = (gold & band) | (edge < 9)
fm = Image.fromarray((fmask * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
fa = np.minimum(np.asarray(fm), A.astype(np.uint8)).astype(np.float32)
fa[(G > R * 0.98) & (edge > 6)] = 0
frame = ref.copy(); frame.putalpha(Image.fromarray(fa.astype(np.uint8)))
# rounded interior shape = the reference alpha shrunk a little
inner = Image.fromarray(A.astype(np.uint8)).filter(ImageFilter.MinFilter(9))
def interior(c0, c1, c2):
    g = np.zeros((N, N, 3), np.float32)
    d = np.hypot(xx - N / 2, yy - N * 0.46) / (N * 0.62)
    d = np.clip(d, 0, 1)[..., None]
    c0, c1, c2 = [np.array(c, np.float32) for c in (c0, c1, c2)]
    g = np.where(d < .5, c0 + (c1 - c0) * (d / .5), c1 + (c2 - c1) * ((d - .5) / .5))
    # soft swirl rings like the reference interiors
    ring = (np.sin(np.hypot(xx - N / 2, yy - N / 2) / 7.5 + np.arctan2(yy - N / 2, xx - N / 2) * 2) * .5 + .5)[..., None]
    g = g * (0.9 + 0.1 * ring)
    im = Image.fromarray(np.clip(g, 0, 255).astype(np.uint8)).convert('RGBA'); im.putalpha(inner); return im
def shadow(art, off=6, blur=6, alpha=.55):
    s = Image.new('RGBA', art.size, (0, 0, 0, 0)); m = art.split()[3].point(lambda v: int(v * alpha))
    s.paste((20, 8, 0, 255), (0, 0), m); s = s.filter(ImageFilter.GaussianBlur(blur))
    out = Image.new('RGBA', art.size, (0, 0, 0, 0)); out.alpha_composite(s, (0, off)); out.alpha_composite(art); return out
def glow(base, color, r=.36):
    g = np.zeros((N, N, 4), np.float32); d = np.hypot(xx - N / 2, yy - N * .5) / (N * r)
    g[..., :3] = color; g[..., 3] = np.clip(1 - d, 0, 1) ** 1.6 * 200
    base.alpha_composite(Image.fromarray(g.astype(np.uint8)))
def make(name, cols, art_path, scale, dy=0, glow_c=None, crop=None):
    im = interior(*cols)
    if glow_c: glow(im, glow_c)
    art = load(art_path)
    if crop: art = art.crop(crop)
    w = int(N * scale); art = art.resize((w, int(w * art.height / art.width)), Image.LANCZOS)
    art = shadow(art)
    im.alpha_composite(art, ((N - art.width) // 2, (N - art.height) // 2 + dy))
    im.putalpha(Image.fromarray(np.minimum(np.asarray(im.split()[3]), np.asarray(inner))))
    im.alpha_composite(frame)
    data = (lambda b: (im.save(b, 'WEBP', quality=92, method=6), b.getvalue())[1])(__import__('io').BytesIO())
    fn = f'{name}-{hashlib.sha1(data).hexdigest()[:8]}.webp'
    open(os.path.join(OUT, fn), 'wb').write(data); return fn
res = {
 'gold': make('icon-vang', ((255, 214, 120), (196, 104, 22), (88, 34, 6)), 'assets/items/materials/gold.png', .78, 6, (255, 236, 160)),
 'goldStage': make('icon-vang-ai', ((236, 96, 70), (150, 28, 20), (62, 8, 6)), 'assets/items/materials/gold.png', .78, 6, (255, 200, 120)),
 'gems': make('icon-ngoc', ((150, 228, 255), (32, 110, 190), (10, 32, 78)), 'assets/ui/menu-v3233/icons/resource-gem-imagen.png', .74, 2, (200, 250, 255)),
 'stamina': make('icon-hoat-luc', ((255, 170, 110), (176, 52, 30), (66, 12, 8)), 'assets/ui/menu-v3233/icons/resource-energy-imagen.png', .8, 2, (255, 214, 140)),
 'shards': make('icon-manh', ((214, 150, 255), (104, 40, 170), (36, 10, 70)), 'assets/result-icons-art/hero-shard-imagen.png', .8, 10, None, (46, 88, 146, 188)),
}
json.dump(res, open(os.path.join(OUT, 'icons.json'), 'w'), indent=1); print(res)
# The bag's own Tinh Thong and Sach EXP icons, resized for the result tiles.
for key, name, src in (('mastery', 'icon-tinh-thong', 'assets/result-victory-v6/tinh-thong.png'), ('exp', 'icon-sach-exp', 'assets/result-victory-v6/sach-exp.png')):
    im = load(src, N); import io; b = io.BytesIO(); im.save(b, 'WEBP', quality=92, method=6); data = b.getvalue()
    fn = f'{name}-{hashlib.sha1(data).hexdigest()[:8]}.webp'; open(os.path.join(OUT, fn), 'wb').write(data); res[key] = fn
json.dump(res, open(os.path.join(OUT, 'icons.json'), 'w'), indent=1); print(res)
# Defeat tips: the same gold frame around the tip glyphs (the slate square they sit on is cut away).
def cutout(path):
    im = load(path); a_ = np.asarray(im).astype(np.float32)
    d = np.sqrt(((a_[..., :3] - np.array([50, 48, 56], np.float32)) ** 2).sum(-1))
    m = Image.fromarray((np.clip((d - 22) / 26, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.7))
    im.putalpha(m); return im
for key, name, src in (('tipIdle', 'tip-treo-may', 'assets/result-defeat-v4/idle-reward.png'), ('tipHero', 'tip-tang-cap', 'assets/result-defeat-v4/upgrade-hero.png'),
                       ('tipSummon', 'tip-chieu-mo', 'assets/result-defeat-v4/summon-hero.png'), ('tipGear', 'tip-trang-bi', 'assets/result-defeat-v4/equip-gear.png')):
    tmp = os.path.abspath(os.path.join(OUT, '_cut.png')); cutout(src).save(tmp)
    res[key] = make(name, ((176, 112, 60), (104, 58, 26), (44, 22, 8)), os.path.relpath(tmp, REPO) if False else tmp, .96, 0, (255, 214, 150))
    os.remove(tmp)
json.dump(res, open(os.path.join(OUT, 'icons.json'), 'w'), indent=1); print(res)
