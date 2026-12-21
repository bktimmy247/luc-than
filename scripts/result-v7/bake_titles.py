# Bakes the result screen v7 titles "Chiến Thắng" and "Thất Bại" (21/12/2026 font change).
# Usage: python3 scripts/result-v7/bake_titles.py <repo> <out-dir> <font.ttf> [weight] [tracking-em]
# Fonts are SIL OFL 1.1 from github.com/google/fonts (see PROVENANCE.md). Not committed; titles ship baked.
# Replaces the title part of bake.py (Lobster). Same layering: carved metal fill, dark outline,
# thin rim, soft drop shadow and a warm (victory) or dark red (defeat) glow. No white glare:
# the brightest fill tone is pale gold / pale steel, and the bevel highlight is tinted and capped.
import sys, os, io, json, hashlib, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
REPO, OUT, FONT = sys.argv[1], sys.argv[2], sys.argv[3]
WGHT = float(sys.argv[4]) if len(sys.argv) > 4 else 900
TRACK = float(sys.argv[5]) if len(sys.argv) > 5 else 0.03
os.makedirs(OUT, exist_ok=True)

def arr(im): return np.asarray(im, dtype=np.float32) / 255.
def blur(a, r): return arr(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)))
def dilate(mask, r):
    a = blur(mask, r * 0.75); return np.clip((a - 0.04) * 6, 0, 1)

def font(size):
    ft = ImageFont.truetype(FONT, size)
    try:
        ft.set_variation_by_axes([WGHT if a.get('name') in (b'Weight', 'Weight') else a['default'] for a in ft.get_variation_axes()])
    except Exception:
        pass
    return ft

def glyph_mask(text, size, pad):
    ft = font(size); track = size * TRACK
    xs, x = [], 0.0
    for i, ch in enumerate(text):
        xs.append(x)
        nxt = text[i + 1] if i + 1 < len(text) else ''
        # keep the font's own kerning between the pair, add even tracking on top
        x += (ft.getlength(ch + nxt) - ft.getlength(nxt) if nxt else ft.getlength(ch)) + track
    asc, desc = ft.getmetrics()
    W = int(x + pad * 2); H = int(asc + desc + pad * 2)
    im = Image.new('L', (W, H), 0); d = ImageDraw.Draw(im)
    for ch, cx in zip(text, xs): d.text((pad + cx, pad), ch, font=ft, fill=255)
    a = arr(im); ys = np.where(a.max(1) > 0)[0]; xs_ = np.where(a.max(0) > 0)[0]
    y0, y1, x0, x1 = ys.min(), ys.max(), xs_.min(), xs_.max()
    return np.pad(a[y0:y1 + 1, x0:x1 + 1], pad)

def band(h, stops):
    ys = np.linspace(0, 1, h); out = np.zeros((h, 3), np.float32)
    for c in range(3): out[:, c] = np.interp(ys, [s[0] for s in stops], [s[1][c] / 255. for s in stops])
    return out

def title(text, size, stops, outline, outline_r, rim, glow, glow_r, glow_a, hi_tint, hi_cap):
    pad = int(size * 0.5)
    M = glyph_mask(text, size, pad); H, W = M.shape
    # metal fill: one vertical band over the cap height, so every letter shares the same horizon line
    ys = np.where(M.max(1) > 0.5)[0]; y0, y1 = ys.min(), ys.max()
    g = band(y1 - y0 + 1, stops); fill = np.zeros((H, W, 3), np.float32)
    fill[:y0] = g[0]; fill[y1 + 1:] = g[-1]; fill[y0:y1 + 1] = g[:, None, :]
    # carved bevel from a blurred height map; highlight tinted and capped (no white glare)
    hmap = blur(M, size * 0.03)
    gy, gx = np.gradient(hmap)
    shade = (gx * -0.55 + gy * -0.83) * size * 0.2
    hi = np.clip(shade, 0, 1) ** 1.4 * hi_cap; lo = np.clip(-shade, 0, 1) * 0.5
    col = fill * (1 - lo[..., None]) + hi[..., None] * (np.array(hi_tint) / 255. - fill)
    col = np.clip(col, 0, 1)
    O = dilate(M, outline_r)
    out_rgb = np.zeros((H, W, 3), np.float32); out_rgb[:] = np.array(glow) / 255.
    out_a = blur(O, glow_r) * glow_a
    def over(rgb, a):
        nonlocal out_rgb, out_a
        na = a + out_a * (1 - a)
        out_rgb = (rgb * a[..., None] + out_rgb * out_a[..., None] * (1 - a[..., None])) / np.maximum(na[..., None], 1e-6)
        out_a = na
    S = np.roll(blur(dilate(M, outline_r + size * 0.02), size * 0.04), int(size * 0.05), 0) * 0.75
    over(np.zeros((H, W, 3)), S)
    R = dilate(M, outline_r + size * 0.022)
    over(np.broadcast_to(np.array(rim) / 255., (H, W, 3)), R * 0.95)
    over(np.broadcast_to(np.array(outline) / 255., (H, W, 3)), O)
    over(col, M)
    img = Image.fromarray(np.dstack([out_rgb * 255, out_a * 255]).clip(0, 255).astype(np.uint8), 'RGBA')
    return img.crop(img.getbbox())

def save(img, name, q=88):
    b = io.BytesIO(); img.save(b, 'WEBP', quality=q, method=6); data = b.getvalue()
    fn = f'{name}-{hashlib.sha256(data).hexdigest()[:8]}.webp'
    open(os.path.join(OUT, fn), 'wb').write(data); print(fn, img.size, len(data)); return fn

res = {}
GOLD = [(0, (255, 248, 214)), (0.32, (255, 224, 128)), (0.5, (236, 172, 52)), (0.53, (206, 128, 26)), (0.8, (168, 92, 14)), (1, (232, 170, 66))]
STEEL = [(0, (236, 238, 242)), (0.32, (196, 202, 212)), (0.5, (150, 158, 170)), (0.53, (104, 110, 124)), (0.8, (70, 74, 86)), (1, (140, 146, 158))]
v = title('Chiến Thắng', 220, GOLD, (52, 14, 4), 11, (255, 210, 110), (255, 120, 24), 30, 0.5, (255, 240, 196), 0.7)
res['titleVictory'] = save(v, 'title-chien-thang')
d = title('Thất Bại', 200, STEEL, (20, 14, 16), 10, (150, 150, 158), (120, 12, 12), 26, 0.55, (222, 226, 234), 0.5)
# defeat ribbon behind, as bake.py did it (ribbon 1.4x the text, was 1.55x, so the wider caps keep their size)
rib = Image.open(os.path.join(REPO, 'assets/ui/expedition/ribbon-warm.webp')).convert('RGBA')
rw = int(d.width * 1.4); rib = rib.resize((rw, int(rib.height * rw / rib.width)), Image.LANCZOS)
ra = np.asarray(rib).astype(np.float32); lum = (ra[..., :3] @ [0.3, 0.59, 0.11])[..., None]
ra[..., :3] = np.clip(lum * np.array([0.62, 0.40, 0.40]) + ra[..., :3] * 0.18, 0, 255)
rib = Image.fromarray(ra.astype(np.uint8), 'RGBA')
Wc = max(rib.width, d.width); Hc = int(d.height * 1.12)
comp = Image.new('RGBA', (Wc, Hc), (0, 0, 0, 0))
comp.alpha_composite(rib, ((Wc - rib.width) // 2, int(Hc * 0.56 - rib.height / 2)))
comp.alpha_composite(d, ((Wc - d.width) // 2, (Hc - d.height) // 2))
res['titleDefeat'] = save(comp.crop(comp.getbbox()), 'title-that-bai')
json.dump(res, open(os.path.join(OUT, 'titles.json'), 'w'), indent=1)
