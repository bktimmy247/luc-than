# Bake the big hero-art ultimate splash (owner 14/12/2026: "làm thử kiểu tranh tướng to", "cả 2 đi", after the
# Phá Đảo Tam Giới clip he sent) into the hero's VFX pack, same recipe as build-ult-backdrops.py: every pixel comes
# from our own renderer (numpy + PIL, fixed seeds) plus the hero's own portrait for the rim glow.
#   vfx-splash  2x2 cells, each at the portrait's aspect so they line up with it at run time:
#     0 rim glow: the portrait's silhouette, tinted and blurred (drawn 'lighter' just behind the art)
#     1 aura A    fire: a fan of flame tongues behind the hero (lighter) | dust: a lit earth-and-dust burst (over)
#     2 aura B    fire: the same fan, other phase, crossfaded for flicker | dust: golden light burst (lighter)
#     3 streak    a ragged ink-brush swath the art lands on (source-over)
# Writes vfx-splash-<sha8>.webp into assets/vfx/<slug>/, the clip row into provenance.json and the key into
# hero.json battle.actions.ultimate.cinematic.splash.art (the splash block itself is written by hand).
# Usage: python3 scripts/hero/build-ult-splash.py [--preview DIR]
import os, sys, json, hashlib, io, glob, math
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ult_backdrops'))
import paint as P
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CW, CH = 512, 402
HEROES = {
    'chuc-long-hoa-dong': dict(aura='fire', rim='#ff8a2a', core='#ffe2a0',
        ink=[(0, '#0a0202'), (.55, '#2a0704'), (.8, '#7a1606'), (1, '#ff7a1e')]),
    'thach-thai-mau': dict(aura='dust', rim='#ffc65a', core='#fff0c0',
        ink=[(0, '#0a0704'), (.55, '#2a1d10'), (.8, '#6e5232'), (1, '#f0c070')]),
}
def portrait_alpha(slug):
    f = sorted(glob.glob(os.path.join(ROOT, 'assets', 'characters', slug, 'portrait-*.webp')))[0]
    im = Image.open(f).convert('RGBA').resize((CW, CH), Image.LANCZOS)
    return np.asarray(im.getchannel('A')).astype(np.float32) / 255
def rim_glow(a, rimhex, corehex):
    """soft halo outside the silhouette plus a thin hot line on the outline; dim inside (the art covers it)"""
    halo = P.blur(a, 18) * 1.3; near = P.blur(a, 4)
    line = np.clip(near - a, 0, 1) * 2.2 + np.clip(P.blur(a, 1.2) - a, 0, 1) * 1.5
    g = np.clip(halo * (1 - a * .75) * .8 + line, 0, 1)
    rgb = P.col(rimhex)[None, None, :] * np.ones_like(g)[..., None]
    rgb = rgb * (1 - P.ss(.4, 1, line))[..., None] + P.col(corehex) * P.ss(.4, 1, line)[..., None]
    return P.to_rgba8(rgb, g)
def tongue(seed, w, h):
    """one tall flame tongue as (heat) array h x w: stretched noise, hot low, ragged tips"""
    xx, yy = P.grid(w, h); u = (xx - w / 2) / (w * .5); v = yy / h
    n = np.asarray(Image.fromarray(P.fbm(seed, w, h // 4 + 8, max(2, w // 10), 4), 'F').resize((w, h + 32), Image.BICUBIC))[:h]
    n2 = np.asarray(Image.fromarray(P.fbm(seed + 1, w, h // 4 + 8, max(2, w // 20), 3), 'F').resize((w, h + 32), Image.BICUBIC))[:h]
    bend = (n - .5) * 1.4 * (1 - v) ** 1.5 + np.sin(v * 4 + seed) * .14 * (1 - v)
    width = .06 + .6 * v ** .85
    d = np.abs(u - bend) / width
    shape = (1 - P.ss(.3, 1.0, d)) * P.ss(0, .45, v + (n2 - .5) * .5) * (1 - P.ss(.92, 1, v))
    return P.blur(shape * (.3 + .8 * v) * (.8 + .5 * (n2 - .5)), 1.2)
def fire_fan(seed):
    """flame tongues rising and fanning out behind the hero like wings of fire (additive)"""
    W2, H2 = CW * 2, CH * 2; heat = np.zeros((H2, W2), np.float32); acc = np.zeros_like(heat); rng = np.random.default_rng(seed)
    base = (W2 * .5, H2 * .86)
    for k in range(15):
        ang = (k / 14 - .5) * 2 * 1.15 + rng.normal(0, .06)                  # -66..66 degrees from vertical
        L = H2 * (1.02 - .42 * abs(ang) / 1.15) * rng.uniform(.8, 1.05); wd = int(L * rng.uniform(.3, .4))
        t = tongue(int(seed * 31 + k), wd, int(L))
        im = Image.fromarray(t, 'F').rotate(-math.degrees(ang), resample=Image.BICUBIC, expand=True)
        a = np.asarray(im); hh, ww = a.shape
        # the tongue's foot (bottom centre) sits on the base point
        fx = base[0] + math.sin(ang) * L * .5 - ww / 2 + rng.normal(0, W2 * .02); fy = base[1] - math.cos(ang) * L * .5 - hh / 2
        x0, y0 = int(fx), int(fy); xs, ys = max(0, -x0), max(0, -y0); xe, ye = min(ww, W2 - x0), min(hh, H2 - y0)
        if xe > xs and ye > ys:
            t_ = a[ys:ye, xs:xe] * rng.uniform(.7, 1.0); sl = (slice(y0 + ys, y0 + ye), slice(x0 + xs, x0 + xe))
            heat[sl] = np.maximum(heat[sl], t_); acc[sl] += t_   # max keeps each tongue's shape where they overlap
    xx, yy = P.grid(W2, H2); r = np.hypot((xx - base[0]) / (W2 * .5), (yy - base[1]) / (H2 * .55))
    heat = heat * .82 + np.clip(acc - heat, 0, 2) * .06 + np.exp(-(r / .3) ** 2) * .18 * P.ss(1.0, .7, yy / H2)
    heat = np.clip(heat * .9 + P.blur(heat, 10) * .25, 0, 1.2) ** 1.15
    rgb = P.ramp(np.clip(heat, 0, 1), [(0, '#000000'), (.12, '#2a0400'), (.3, '#9a1c08'), (.5, '#ff5210'),
                                       (.72, '#ffa032'), (.9, '#ffe4a0'), (1, '#fffbea')])
    return P.to_rgba8(rgb, P.ss(.01, .3, heat)).resize((CW, CH), Image.LANCZOS)
def dust_burst(seed):
    """a billowing, lit cloud of earth thrown up behind the hero, thick low, thinning upward (source-over)"""
    xx, yy = P.grid(CW, CH); cx, cy = CW * .5, CH * .78
    d, sh = P.smoke(seed, CW, CH, 150, light=(-.45, -.9), warpamt=10)
    dx, dy = (xx - cx) / (CW * .5), (yy - cy) / (CH * .78)
    r = np.hypot(dx * .95, dy * 1.05); th = np.arctan2(dx, -dy)
    m = 1 - P.ss(.6, 1.0, r / (.95 + .12 * np.cos(th * 1.6)))
    a = P.ss(.32, .6, d * (.5 + .7 * m)) * m * .96
    rgb = P.ramp(sh * .75 + d * .3 - .05, [(0, '#140d07'), (.35, '#3e2d1c'), (.6, '#80603c'), (.82, '#c8a06a'), (1, '#f6dcaa')])
    return P.to_rgba8(rgb, a)
def gold_burst(seed):
    """golden light bursting from behind the hero: soft core + uneven rays (additive)"""
    xx, yy = P.grid(CW, CH); cx, cy = CW * .5, CH * .55
    dx, dy = (xx - cx) / (CW * .5), (yy - cy) / (CH * .5)
    r = np.hypot(dx, dy); th = np.arctan2(dy, dx)
    occ = P.fbm(seed, 2048, 4, 40, 4)[1]; k = ((th / math.pi + 1) * .5 * 2047).astype(int)
    ray = P.ss(.5, .78, occ[k]) * np.exp(-r * 1.6) * (1 - P.ss(.8, 1.0, r))
    core = np.exp(-(r / .45) ** 2)
    g = np.clip(core * .85 + ray * .9, 0, 1)
    rgb = P.ramp(g, [(0, '#2a1404'), (.4, '#b8701a'), (.75, '#ffc65a'), (1, '#fff4d0')])
    return P.to_rgba8(rgb, P.ss(.02, .5, g))
def ink_streak(seed, pal):
    """one broad ink-brush stroke: smooth ragged edges, faint bristle grain, coloured bleed on the rims"""
    W2, H2 = CW * 2, CH * 2; xx, yy = P.grid(W2, H2); u = xx / W2; v = (yy - H2 * .5) / (H2 * .5)
    e1 = P.fbm(seed, W2, 8, 180, 4)[3] - .5; e2 = P.fbm(seed + 1, W2, 8, 180, 4)[4] - .5
    f1 = P.fbm(seed + 5, W2, 8, 24, 3)[2] - .5; f2 = P.fbm(seed + 6, W2, 8, 24, 3)[5] - .5
    half = .52 + .08 * np.sin(u * 2.6 + seed)
    top = -half + e1 * .45 + f1 * .08 + (1 - P.ss(0, .25, u)) * .35; bot = half * .9 + e2 * .45 + f2 * .08 - (1 - P.ss(0, .25, u)) * .3
    taper = P.ss(0, .12, u) * (1 - P.ss(.86, 1.0, u))
    inside = P.ss(top, top + .05, v) * (1 - P.ss(bot - .05, bot, v)) * taper
    grain = np.asarray(Image.fromarray(P.fbm(seed + 2, 96, H2 // 2, 4, 3), 'F').resize((W2, H2), Image.BICUBIC))
    dry = P.ss(.25, .55, grain + (1 - u) * .2 + .1)                           # streaks open up toward the end
    a = np.clip(inside * (.7 + .3 * dry), 0, 1)
    rim = np.clip(inside - P.blur(inside, 9), 0, 1) * 1.6 + np.clip(P.blur(inside, 3) - inside, 0, 1) * .8
    t = .1 + .25 * P.fbm(seed + 4, W2, H2, 60, 3) * (1 - dry * .5) + rim * 1.5
    img = P.to_rgba8(P.ramp(np.clip(t, 0, 1), pal), a * .95)
    return img.resize((CW, CH), Image.LANCZOS)
def webp(img):
    b = io.BytesIO(); img.save(b, 'WEBP', quality=90, method=6, exact=True); return b.getvalue()
def main():
    prev = sys.argv[sys.argv.index('--preview') + 1] if '--preview' in sys.argv else None
    for i, (slug, h) in enumerate(HEROES.items()):
        sd = 700 + i * 40
        cells = [rim_glow(portrait_alpha(slug), h['rim'], h['core'])]
        cells += [fire_fan(sd), fire_fan(sd + 7)] if h['aura'] == 'fire' else [dust_burst(sd), gold_burst(sd + 7)]
        cells.append(ink_streak(sd + 13, h['ink']))
        sheet = Image.new('RGBA', (CW * 2, CH * 2))
        for j, c in enumerate(cells): sheet.paste(c, ((j % 2) * CW, (j // 2) * CH))
        vdir = os.path.join(ROOT, 'assets', 'vfx', slug); pfile = os.path.join(vdir, 'provenance.json')
        prov = json.load(open(pfile, encoding='utf8'))
        old = prov['clips'].pop('vfx-splash', None)
        if old and os.path.exists(os.path.join(vdir, old['file'])): os.remove(os.path.join(vdir, old['file']))
        data = webp(sheet); sha = hashlib.sha256(data).hexdigest(); fn = f'vfx-splash-{sha[:8]}.webp'
        open(os.path.join(vdir, fn), 'wb').write(data)
        prov['clips']['vfx-splash'] = {'file': fn, 'frames': 4, 'cols': 2, 'rows': 2, 'cellW': CW, 'cellH': CH,
            'atlasWidth': CW * 2, 'atlasHeight': CH * 2, 'frameMs': 1000, 'blend': 'source-over', 'pivot': CW // 2, 'foot': CH // 2,
            'role': f'ultimate hero-art splash ({h["aura"]}): rim glow, two aura cells, ink streak',
            'generator': 'scripts/hero/build-ult-splash.py (own renderer, numpy + PIL, fixed seeds; rim glow from the hero portrait)',
            'sha256': sha, 'bytes': len(data)}
        json.dump(prov, open(pfile, 'w', encoding='utf8'), ensure_ascii=False, indent=2); open(pfile, 'a').write('\n')
        hfile = os.path.join(ROOT, 'assets', 'characters', slug, 'hero.json'); hj = json.load(open(hfile, encoding='utf8'))
        sp = hj['battle']['actions']['ultimate']['cinematic'].get('splash')
        if sp is not None:
            sp['art'] = ['vfx-splash']
            open(hfile, 'w', encoding='utf8').write(json.dumps(hj, ensure_ascii=False, indent=2) + '\n')
        if prev:
            os.makedirs(prev, exist_ok=True); sheet.save(os.path.join(prev, f'{slug}-splash.png'))
        print(slug, fn, f'{len(data)//1024}k', f'{CW*2*CH*2*4/2**20:.2f} MiB decoded')
main()
