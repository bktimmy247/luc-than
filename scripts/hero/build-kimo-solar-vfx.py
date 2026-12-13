# Bake the scene-fixed layers of the owner-approved Kim O solar ultimate (demo v3b,
# projects/vfx-kimo-demo/render_kimo_v3b.py) into game atlases. All pixels come from our own renderer:
#   vfx-solar-sun   : 16 frames of the layered sun (limb darkening + granulation + corona streamers + front wisps),
#                     additive on black, wide bloom excluded (drawn at runtime as radial gradients).
#   vfx-solar-noise : the demo's own noise fields (CLOUD/CLOUD2/HAZE fbm + OCC/OCC2/STREAM 1-D breakup), lossless,
#                     sampled per frame by the runtime (clouds, god-ray occlusion, haze) at half the demo resolution.
# The ray table (44 rays, seed 34) is printed as JSON for hero.json battle.actions.ultimate.solar.rays.
# Usage: <pack python> scripts/hero/build-kimo-solar-vfx.py
import os, json, math, hashlib, glob
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'assets', 'vfx', 'kim-o-chien-than')
FW = 1280

def ss(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t)

def fbm(seed, w, h, cell, octs=4, pers=0.5):  # identical to render_kimo_v3b.py
    rng = np.random.default_rng(seed); acc = np.zeros((h, w), np.float32); amp = 1.0; tot = 0
    for o in range(octs):
        c = max(2, int(cell / (2 ** o)))
        g = rng.random((h // c + 3, w // c + 3)).astype(np.float32)
        up = np.asarray(Image.fromarray(g, 'F').resize((g.shape[1] * c, g.shape[0] * c), Image.BICUBIC))
        acc += up[c:c + h, c:c + w] * amp; tot += amp; amp *= pers
    acc /= tot
    return ((acc - acc.mean()) / (acc.std() + 1e-6) * 0.18 + 0.5).clip(0, 1).astype(np.float32)

def noise1d(seed, n, cell, octs=4): return fbm(seed, n, 4, cell, octs)[1]

NB = 8192
CLOUD = fbm(21, FW + 900, 420, 150, 5); CLOUD2 = fbm(22, FW + 900, 420, 60, 4)
WISP = fbm(23, 1400, 600, 70, 4)
OCC = noise1d(31, 6 * NB, 260, 5); OCC2 = noise1d(32, 6 * NB, 70, 4); STREAM = noise1d(33, 9000, 120, 4)
rr = np.random.default_rng(34)
RAYS = []
for i in range(44):
    ang = math.radians(rr.uniform(22, 158)); wd = math.radians(rr.uniform(0.35, 4.2) if i % 3 else rr.uniform(0.2, 0.7))
    RAYS.append([round(ang, 5), round(wd, 6), round(rr.uniform(0.25, 1.0) ** 1.3, 4), round(rr.uniform(0.4, 1.1), 4), round(rr.uniform(0, 6.28), 4)])
HAZE = fbm(44, 1500, 800, 90, 4)
GRAN = fbm(41, 1200, 1200, 7, 2, 0.45); GRAN2 = fbm(42, 1200, 1200, 26, 3, 0.5)
rc = np.random.default_rng(43)
CORO = [(kq, rc.uniform(0, 6.28), rc.uniform(-0.25, 0.25), a) for kq, a in [(3, 0.6), (5, 1.0), (7, 0.9), (11, 0.7), (13, 0.6), (19, 0.45), (29, 0.3)]]
SR = 56.0

def sun_core(t, P):
    """render_kimo_v3b.sun_patch without the two wide bloom terms; crop half-size P (2x px)."""
    R = SR * 2
    yy, xx = np.mgrid[-P:P, -P:P].astype(np.float32)
    rho = np.sqrt(xx ** 2 + yy ** 2) / R; th = np.arctan2(yy, xx)
    out = np.zeros((2 * P, 2 * P, 3), np.float32)
    mu = np.sqrt(np.clip(1 - rho ** 2, 0, 1)); I = 0.30 + 0.70 * mu ** 0.85
    cream = np.array([1.0, 0.90, 0.68]); gold = np.array([1.0, 0.68, 0.22]); orng = np.array([0.92, 0.36, 0.07])
    c1 = mu[..., None] ** 1.3; col = orng * (1 - c1) + gold * c1
    c2 = (mu ** 3)[..., None] * 0.7; col = col * (1 - c2) + cream * c2
    P0 = int(R * 5.5)  # demo patch offsets kept so granulation/wisps sample the same texels
    gx = (xx + P0).astype(np.int32); gy = (yy + P0).astype(np.int32)
    sh1 = int(t * 9); sh2 = int(t * 6)
    g1 = GRAN[(gy + sh2) % GRAN.shape[0], (gx + sh1) % GRAN.shape[1]]
    g2 = GRAN2[(gy - sh1) % GRAN2.shape[0], (gx + sh2 * 2) % GRAN2.shape[1]]
    gran = 0.82 + 1.1 * (0.6 * g1 + 0.4 * g2 - 0.5)
    fac = (1 - mu) * np.clip(g2 - 0.58, 0, 1) * 2.5
    disc = ss(1.0, 0.975, rho)
    out += col * (I * gran * 0.92 + fac * 0.35)[..., None] * disc[..., None]
    rot = t * 0.05
    thw = th + 0.22 * np.sin(rho * 3.2 - t * 0.7) + 0.08 * np.sin(rho * 9 + t * 0.4)
    S = np.zeros_like(rho)
    for (kq, ph, om, a) in CORO: S += a * (0.5 + 0.5 * np.sin(kq * (thw - rot) + ph + om * t))
    S = (S / sum(c[3] for c in CORO)) ** 2.2
    rr_ = np.clip(rho - 0.98, 0, None)
    cor = np.exp(-rr_ / (0.12 + 1.6 * S)) * (0.35 + 0.65 * S) * ss(0.9, 1.0, rho)
    cc = np.clip(rr_ / 2.0, 0, 1)[..., None]
    ccol = np.array([1.0, 0.62, 0.20]) * (1 - cc) + np.array([0.75, 0.22, 0.06]) * cc
    out += ccol * (cor * 0.7)[..., None]
    out += np.array([1.0, 0.45, 0.10]) * (np.exp(-((rho - 1.02) / 0.05) ** 2) * 0.10)[..., None]
    wy = (yy + P0 + 40).astype(np.int32) % WISP.shape[0]
    wx = (xx + P0 + int(t * 30)).astype(np.int32) % WISP.shape[1]
    wn = WISP[wy, wx]
    band = np.exp(-((yy * 0.85 + xx * 0.25 - R * 0.35 + 30 * math.sin(t * 0.5)) / (R * 0.55)) ** 2) + \
        0.7 * np.exp(-((yy - xx * 0.12 + R * 1.1) / (R * 0.35)) ** 2)
    wisp = (ss(0.42, 0.72, wn) * band).clip(0, 0.85)
    lining = wisp * (1 - wisp) * 4 * np.exp(-rho / 1.5)
    out = out * (1 - 0.5 * wisp[..., None]) + np.array([1.0, 0.6, 0.2]) * (lining * 0.18)[..., None]
    # demo grade soft knee (0.74 -> 0.97) over the dark sky (~0.1) under the sun, baked in so the additive
    # blit lands on the same values the demo shows.
    base = 0.1; v = out + base; KN, TOP = 0.74, 0.97
    v = np.where(v > KN, KN + (1 - np.exp(-(v - KN) / (TOP - KN))) * (TOP - KN), v)
    return np.clip(v - base, 0, 1)

def save_webp(img, stem, lossless):
    for old in glob.glob(os.path.join(OUT, stem + '-*.webp')): os.remove(old)
    tmp = os.path.join(OUT, stem + '.tmp.webp')
    if lossless: img.save(tmp, 'WEBP', lossless=True, quality=100, method=6)
    else: img.save(tmp, 'WEBP', quality=92, method=6)
    h = hashlib.sha256(open(tmp, 'rb').read()).hexdigest()
    name = f'{stem}-{h[:8]}.webp'; os.replace(tmp, os.path.join(OUT, name))
    return name, h, os.path.getsize(os.path.join(OUT, name))

def main():
    # ---- sun atlas: 16 frames, t = 2.5 + 0.25 i (sun visible demo f76..190 = 2.5..6.3 s) ----
    NF, COLS, CELL = 16, 4, 416
    P = int(SR * 2 * 3.0)   # rho <= 3 (corona + chromosphere); 336 px at 1x
    atlas = Image.new('RGB', (COLS * CELL, (NF // COLS) * CELL))
    for i in range(NF):
        t = 2.5 + 0.25 * i
        a = (sun_core(t, P) * 255).astype(np.uint8)
        im = Image.fromarray(a).resize((CELL, CELL), Image.LANCZOS)
        atlas.paste(im, ((i % COLS) * CELL, (i // COLS) * CELL))
    sun = save_webp(atlas, 'vfx-solar-sun', False)
    # ---- noise atlas (half demo resolution), lossless, opaque ----
    Wn, Hn = (FW + 900) // 2, 400
    R = np.zeros((Hn, Wn), np.float32); G = np.zeros((Hn, Wn), np.float32); B = np.zeros((Hn, Wn), np.float32)
    half = lambda a: np.asarray(Image.fromarray(a, 'F').resize((a.shape[1] // 2, a.shape[0] // 2), Image.BOX))
    R[:210] = half(CLOUD)[:, :Wn]; G[:210] = half(CLOUD2)[:, :Wn]
    hz = half(HAZE); B[:hz.shape[0], :hz.shape[1]] = hz
    occ, occ2 = OCC, OCC2   # full demo resolution (NB=8192 angular bins x6)
    rows = lambda v: np.pad(v, (0, (-len(v)) % Wn)).reshape(-1, Wn)
    o1, o2, st = rows(occ), rows(occ2), rows(STREAM)
    assert 210 + o1.shape[0] <= 260 and 260 + st.shape[0] <= Hn
    # R: CLOUD rows 0-209, OCC rows 210-255, STREAM rows 260-268. G: CLOUD2 0-209, OCC2 210-255. B: HAZE (750x400).
    R[210:210 + o1.shape[0]] = o1; G[210:210 + o2.shape[0]] = o2; R[260:260 + st.shape[0]] = st
    rgb = (np.dstack([R, G, B]).clip(0, 1) * 255 + 0.5).astype(np.uint8)
    noise = save_webp(Image.fromarray(rgb, 'RGB'), 'vfx-solar-noise', True)
    meta = {'sun': {'file': sun[0], 'sha256': sun[1], 'bytes': sun[2], 'frames': NF, 'cols': COLS, 'rows': NF // COLS, 'cellW': CELL, 'cellH': CELL,
                    'atlasWidth': COLS * CELL, 'atlasHeight': (NF // COLS) * CELL, 'demoRadiusPx': P / 2, 't0': 2.5, 'dt': 0.25},
            'noise': {'file': noise[0], 'sha256': noise[1], 'bytes': noise[2], 'atlasWidth': Wn, 'atlasHeight': Hn,
                      'occLen': len(occ), 'occRow': 210, 'streamRow': 260, 'streamLen': len(STREAM)},
            'rays': RAYS}
    print(json.dumps(meta))

if __name__ == '__main__':
    main()
