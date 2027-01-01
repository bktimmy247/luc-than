#!/usr/bin/env python3
"""Builds the battle status-icon atlas from the painted sheets in asset-sources/status-icons/.

Owner 22/12/2026: "bổ sung các icon hiệu ứng cho đầy đủ, icon nào là prototype thì làm lại cho thật và đẹp hơn".
Every sheet is a 2x2 painting on black. Each motif is cut out and set on one of four plates, so the family of an
effect reads from its SHAPE as well as its colour (small screens, colour-blind players):
  buff    round plate, jade rim          debuff  square plate, crimson rim
  control hexagon plate, violet rim      mark    diamond-cut (octagon) plate, amber rim
Stat changes also carry an up / down chevron. Output: assets/ui/status/status-icons-<sha8>.webp and the generated
block in src/render/combat-status-presentation.mjs (then run: node scripts/ui/sync-status-icons.mjs).
Usage: python3 scripts/ui/build-status-icons.py        (needs Pillow + numpy)
"""
import glob, hashlib, io, math, os, re
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SRC = os.path.join(ROOT, 'asset-sources', 'status-icons')
OUT = os.path.join(ROOT, 'assets', 'ui', 'status')
MODULE = os.path.join(ROOT, 'src', 'render', 'combat-status-presentation.mjs')
CELL, COLS, SS = 96, 9, 4

# id: (sheet, quadrant 0..3, family, chevron[, turn in degrees])
ICONS = [
    ('atkUp', 15, 3, 'buff', 'up', -45), ('defUp', 1, 2, 'buff', 'up'), ('magicArmorUp', 10, 3, 'buff', 'up'),
    ('speedUp', 16, 2, 'buff', 'up'), ('critUp', 2, 1, 'buff', 'up'), ('critDamage', 2, 2, 'buff', 'up'),
    ('evasionUp', 2, 3, 'buff', 'up'), ('resistUp', 10, 2, 'buff', 'up'), ('rageUp', 17, 2, 'buff', 'up'),
    ('lifesteal', 3, 0, 'buff', None), ('mitigation', 17, 3, 'buff', None), ('regen', 16, 1, 'buff', None),
    ('guard', 17, 0, 'buff', None), ('shieldLayer', 9, 0, 'buff', None), ('waterShield', 9, 1, 'buff', None),
    ('bubble', 9, 2, 'buff', None), ('controlImmune', 9, 3, 'buff', None), ('stealth', 8, 3, 'buff', None),
    ('counter', 19, 1, 'buff', None), ('taunt', 18, 3, 'buff', None),
    ('diepLac', 21, 0, 'buff', None), ('diepKen', 21, 1, 'buff', None), ('phanDiep', 21, 2, 'buff', 'up'),
    ('nhietAp', 22, 0, 'buff', None), ('ma', 27, 0, 'buff', None),
    ('tinhMong', 23, 1, 'buff', None), ('dieuGio', 44, 0, 'buff', None), ('duoc', 45, 0, 'buff', None), ('nuotDon', 46, 0, 'buff', None), ('moiCau', 51, 0, 'buff', None), ('nhipDong', 55, 0, 'buff', None), ('vaVang', 55, 1, 'buff', None), ('gayThang', 31, 1, 'buff', 'up'), ('aoMuon', 43, 0, 'buff', None), ('vuonVai', 48, 0, 'buff', None), ('nuocThep', 50, 0, 'buff', None), ('maiChe', 52, 0, 'buff', None), ('hinhRom', 53, 0, 'buff', None), ('coDang', 33, 0, 'buff', None),
    ('atkDown', 1, 0, 'debuff', 'down'), ('defDown', 1, 1, 'debuff', 'down'), ('magicArmorDown', 1, 3, 'debuff', 'down'),
    ('speedDown', 2, 0, 'debuff', 'down'), ('accuracyDown', 7, 0, 'debuff', 'down'), ('critDown', 11, 0, 'debuff', 'down'),
    ('resistDown', 8, 1, 'debuff', 'down'), ('damageDown', 8, 2, 'debuff', 'down'), ('healDown', 3, 1, 'debuff', 'down'),
    ('rageSlow', 7, 1, 'debuff', 'down'), ('antiHeal', 3, 2, 'debuff', None), ('shieldBan', 7, 2, 'debuff', None),
    ('buffBan', 7, 3, 'debuff', None), ('rageBan', 11, 1, 'debuff', None), ('cooldownDelay', 8, 0, 'debuff', None),
    ('burn', 4, 0, 'debuff', None), ('brimstone', 4, 1, 'debuff', None), ('poison', 16, 0, 'debuff', None),
    ('viperPoison', 4, 2, 'debuff', None), ('parasite', 4, 3, 'debuff', None), ('bleed', 3, 3, 'debuff', None), ('chiDo', 30, 0, 'debuff', None), ('phaoRoi', 34, 0, 'debuff', None), ('dinhDat', 34, 1, 'debuff', None),
    ('pheHuyetCo', 40, 0, 'debuff', None), ('donCham', 52, 1, 'debuff', None), ('sutHo', 56, 0, 'debuff', None), ('matBong', 55, 2, 'debuff', None),
    ('stun', 16, 3, 'control', None), ('sleep', 5, 0, 'control', None), ('fear', 19, 0, 'control', None),
    ('confusion', 5, 2, 'control', None), ('silence', 18, 0, 'control', None), ('root', 6, 0, 'control', None),
    ('disarm', 19, 2, 'control', None), ('taunted', 6, 2, 'control', None), ('timeFreeze', 6, 3, 'control', None),
    ('paralysis', 11, 2, 'control', None), ('meHoac', 23, 0, 'control', None), ('thachDau', 31, 0, 'control', None),
    ('nemVi', 17, 1, 'mark', None), ('anhDan', 12, 0, 'mark', None), ('anTran', 18, 1, 'mark', None),
    ('spiritMark', 12, 2, 'mark', None), ('hoaAn', 12, 3, 'mark', None), ('hoAn', 19, 3, 'mark', None),
    ('soHo', 13, 1, 'mark', None), ('loDiemYeu', 13, 2, 'mark', None), ('maNhan', 13, 3, 'mark', None),
    ('inkMark', 14, 0, 'mark', None), ('soulRend', 14, 1, 'mark', None), ('sealPaw', 14, 2, 'mark', None),
    ('sealSulks', 14, 3, 'mark', None), ('windSeal', 15, 0, 'mark', None), ('marked', 10, 1, 'mark', None),
    ('joyMask', 15, 1, 'mark', None), ('rageMask', 15, 2, 'mark', None),
    ('huyetAn', 20, 0, 'mark', None), ('toi', 49, 0, 'mark', None),
    ('quanCo', 24, 0, 'mark', None), ('dutChi', 47, 0, 'mark', None), ('congDong', 51, 1, 'mark', None), ('congMo', 51, 2, 'mark', None), ('binhDay', 51, 3, 'mark', None), ('baoDo', 54, 0, 'mark', None), ('baoVang', 54, 1, 'mark', None), ('baoHong', 54, 2, 'mark', None), ('lechThe', 24, 1, 'mark', None),
    ('vetTuyet', 26, 0, 'mark', None),
    ('amPhach', 25, 0, 'mark', None), ('dayCang', 25, 1, 'mark', None),
    ('trangKhuyet', 28, 0, 'mark', None), ('banNguyet', 28, 1, 'mark', None), ('trangTron', 28, 2, 'mark', None),
    ('baNhip', 29, 0, 'mark', None),
    ('statusGeneric', 11, 3, 'mark', None),
]
FAMILY = {  # rim light, rim dark, plate centre, plate edge
    'buff': ((150, 255, 206), (22, 128, 92), (24, 78, 70), (5, 24, 26)),
    'debuff': ((255, 150, 128), (158, 30, 34), (88, 26, 32), (26, 6, 12)),
    'control': ((222, 172, 255), (112, 48, 176), (66, 34, 104), (18, 8, 36)),
    'mark': ((255, 224, 140), (168, 104, 24), (72, 52, 34), (22, 14, 12)),
}


def outline(family, size, inset):
    c, r = size / 2, size / 2 - inset
    if family == 'buff':
        return [(c + r * math.cos(a), c + r * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 96, endpoint=False)]
    if family == 'debuff':  # rounded square
        r *= .955
        k = r * .24
        pts = []
        for sx, sy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
            for a in np.linspace(a0, a0 + 90, 10):
                pts.append((c + sx * (r - k) + k * math.cos(math.radians(a)), c + sy * (r - k) + k * math.sin(math.radians(a))))
        return pts
    if family == 'control':  # pointy hexagon
        return [(c + r * 1.0 * math.cos(math.radians(a)), c + r * math.sin(math.radians(a))) for a in range(-90, 270, 60)]
    r *= .97  # cut-corner octagon
    k = r * .46
    return [(c - k, c - r), (c + k, c - r), (c + r, c - k), (c + r, c + k), (c + k, c + r), (c - k, c + r), (c - r, c + k), (c - r, c - k)]


def mask(family, size, inset):
    m = Image.new('L', (size, size), 0)
    ImageDraw.Draw(m).polygon(outline(family, size, inset), fill=255)
    return m


def radial(size, inner, outer):
    y, x = np.mgrid[0:size, 0:size] / (size - 1) - .5
    t = np.clip(np.hypot(x, y + .06) / .56, 0, 1)[..., None] ** 1.3
    return Image.fromarray((np.array(inner) * (1 - t) + np.array(outer) * t).astype('uint8'), 'RGB')


def vertical(size, top, bottom):
    t = np.linspace(0, 1, size)[:, None, None]
    return Image.fromarray(np.broadcast_to(np.array(top) * (1 - t) + np.array(bottom) * t, (size, size, 3)).astype('uint8'), 'RGB')


def plate(family):
    size = CELL * SS
    light, dark, inner, outer = FAMILY[family]
    im = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    im.paste((6, 6, 10, 255), (0, 0), mask(family, size, 1 * SS))             # dark keyline, separates from any background
    im.paste(vertical(size, light, dark), (0, 0), mask(family, size, 3 * SS))  # rim
    im.paste((8, 6, 12), (0, 0), mask(family, size, 7 * SS))
    im.paste(radial(size, inner, outer), (0, 0), mask(family, size, 8 * SS))
    return im.resize((CELL, CELL), Image.LANCZOS)


def motif(sheet, quadrant, family, turn=0):
    im = Image.open(os.path.join(SRC, f'sheet-{sheet:02d}.png')).convert('RGB')
    w, h = im.width // 2, im.height // 2
    x, y = (quadrant % 2) * w, (quadrant // 2) * h
    im = im.crop((x, y, x + w, y + h))
    if turn:
        im = im.resize((w * 3, h * 3), Image.LANCZOS).rotate(turn, Image.BICUBIC).resize((w, h), Image.LANCZOS)
    a = np.asarray(im).astype(float)
    peak = a.max(axis=2)
    core = peak > 70                                   # the object itself, without its soft glow
    ys, xs = np.where(core)
    x0, x1, y0, y1 = np.percentile(xs, .4), np.percentile(xs, 99.6), np.percentile(ys, .4), np.percentile(ys, 99.6)
    alpha = np.clip((peak - 10) / 70, 0, 1)
    rgb = np.clip(a / np.maximum(alpha, .35)[..., None], 0, 255)
    rgb = 255 * (rgb / 255) ** .80                     # lifted midtones: these are read at 20-35 px
    cut = Image.fromarray(np.dstack([rgb, alpha * 255]).astype('uint8'), 'RGBA')
    room = CELL * {'buff': .78, 'debuff': .82, 'control': .76, 'mark': .80}[family]
    k = room / max(x1 - x0, y1 - y0)
    # premultiplied resize keeps the dark outline clean
    p = np.asarray(cut).astype(float); p[..., :3] *= p[..., 3:] / 255
    chans = [Image.fromarray(p[..., i].astype('float32'), 'F').resize((round(w * k), round(h * k)), Image.LANCZOS) for i in range(4)]
    p = np.clip(np.dstack([np.asarray(c) for c in chans]), 0, 255)
    p[..., :3] = np.clip(p[..., :3] / np.maximum(p[..., 3:] / 255, 1e-3), 0, 255)
    cut = Image.fromarray(p.astype('uint8'), 'RGBA')
    layer = Image.new('RGBA', (CELL, CELL), (0, 0, 0, 0))
    layer.paste(cut, (round(CELL / 2 - (x0 + x1) / 2 * k), round(CELL / 2 - (y0 + y1) / 2 * k)))
    return layer


def chevron(direction):
    size = CELL * SS
    im = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    cx, cy, r = 19 * SS, 75 * SS, 16 * SS
    sign = -1 if direction == 'up' else 1
    arrow = [(0, 1.0), (.98, .02), (.44, .02), (.44, -.92), (-.44, -.92), (-.44, .02), (-.98, .02)]
    pts = [(cx + px * r, cy + sign * py * r) for px, py in arrow]
    d.line(pts + pts[:2], fill=(8, 8, 12, 255), width=9 * SS, joint='curve')
    d.polygon(pts, fill=(8, 8, 12, 255))
    colours = ((210, 255, 160), (52, 208, 88)) if direction == 'up' else ((255, 170, 120), (238, 44, 44))
    m = Image.new('L', (size, size), 0); ImageDraw.Draw(m).polygon(pts, fill=255)
    im.paste(vertical(size, *colours), (0, 0), m)
    return im.resize((CELL, CELL), Image.LANCZOS)


def build(entry):
    _, sheet, quadrant, family, arrow, *turn = entry
    im = plate(family)
    art = motif(sheet, quadrant, family, *turn)
    inside = mask(family, CELL * SS, 5 * SS).resize((CELL, CELL), Image.LANCZOS)
    art.putalpha(Image.fromarray((np.asarray(art.getchannel('A')).astype(float) * np.asarray(inside) / 255).astype('uint8')))
    im.alpha_composite(art)
    if arrow:
        im.alpha_composite(chevron(arrow))
    return im


def main():
    rows = math.ceil(len(ICONS) / COLS)
    atlas = Image.new('RGBA', (COLS * CELL, rows * CELL), (0, 0, 0, 0))
    for i, entry in enumerate(ICONS):
        atlas.paste(build(entry), ((i % COLS) * CELL, (i // COLS) * CELL))
    buffer = io.BytesIO()
    atlas.save(buffer, 'WEBP', quality=90, method=6, alpha_quality=95)
    name = f'status-icons-{hashlib.sha256(buffer.getvalue()).hexdigest()[:8]}.webp'
    for old in glob.glob(os.path.join(OUT, 'status-icons-*.webp')):
        os.remove(old)
    open(os.path.join(OUT, name), 'wb').write(buffer.getvalue())
    groups = {f: [e[0] for e in ICONS if e[3] == f] for f in FAMILY}
    assert [e[0] for e in ICONS] == sum(groups.values(), []), 'ICONS must stay grouped by family'
    lines = '\n'.join(f"    {f}: Object.freeze([{', '.join(repr(i) for i in ids)}])," for f, ids in groups.items())
    block = (f"// <status-icon-atlas> generated by scripts/ui/build-status-icons.py\n"
             f"export const STATUS_ICON_ATLAS = Object.freeze({{\n  src: 'assets/ui/status/{name}', cell: {CELL}, cols: {COLS},\n"
             f"  // cells run left to right, top to bottom, in this order\n"
             f"  families: Object.freeze({{\n{lines}\n  }})\n}});\n// </status-icon-atlas>")
    text = open(MODULE, encoding='utf8').read()
    text, n = re.subn(r'// <status-icon-atlas>.*?// </status-icon-atlas>', lambda _: block, text, flags=re.S)
    if n != 1: raise SystemExit('status-icon-atlas block not found in ' + MODULE)
    open(MODULE, 'w', encoding='utf8').write(text)
    print(name, atlas.size, len(buffer.getvalue()) // 1024, 'KB', len(ICONS), 'icons')


if __name__ == '__main__':
    main()
