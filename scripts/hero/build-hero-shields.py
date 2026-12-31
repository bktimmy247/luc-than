# Owner 22/12/2026, with two frames from another turn-based game (a glowing blue crescent standing in front of a hero, and
# translucent red bubbles round each guarded hero): "khiên của họ làm rất hay và đúng kiểu e hãy học họ để tuỳ biến cho
# khiên các tướng của mình! trừ khiên Thổ A và Đình Lôi a đã ưng và duyệt". What the reference does, and what we keep:
#   * the shield is glass, not a disc: almost clear in the middle (the hero stays sharp inside), dense and bright at the
#     rim (fresnel), brightest on the side that faces the enemy, with a soft glow just outside the rim;
#   * two forms: a BUBBLE round each guarded hero (team and front-row shields) and a CRESCENT standing in front of a
#     tank that guards himself and taunts (the side view of a dome, so its face points at the enemy: owner 22/12/2026
#     "mặt khiên quay về phía địch");
#   * it lives: the surface flows, sparks drift round it, it shudders and ripples where it is struck, cracks when it is
#     nearly spent and shatters into pieces that fly and fall when it breaks.
# Each hero gets its own glass (colour, what flows in it, its sparks), painted offline by our own renderer (numpy + PIL,
# fixed seeds) into hashed atlases; src/runtime/hero-shields.js only moves, scales, fades and crosses the cells. Straight
# alpha, painted source-over (no additive light, so it stays coloured on the pale stone floors), and never white: every
# colour is tinted and its brightest channel is capped.
# Writes assets/vfx/hero-shields/<look>/hs-<key>-<sha8>.webp and assets/vfx/hero-shields/shields.json (copied by the
# runtime as HERO_SHIELD_ART). Usage: python3 scripts/hero/build-hero-shields.py [--only look,look] [--preview DIR]
import os, sys, json, hashlib, io, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ult_backdrops'))
import numpy as np
from PIL import Image, ImageDraw
import paint as P

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'assets', 'vfx', 'hero-shields')
CAP = .92            # brightest channel of any colour (never white)
A_MAX = .9           # densest alpha anywhere
NB = 320             # bubble cell (square); the sphere's radius is RB of it
RB = .39
AW, AH = 176, 352    # crescent cell
F_LOOP, F_HIT, F_BREAK = 8, 6, 8
F_SHELL = 6          # Quy Giáp's shells are up on five heroes at once: fewer, smaller cells
TAU = 2 * math.pi

# ---------------------------------------------------------------- looks
# deep: the shadowed glass, main: the body, glow: the lit rim (tinted, never white), accent: what flows inside
LOOKS = {
    # Thiết Thi Ma Quân (Kim, guards himself and taunts): a crescent of molten bronze with gold talisman runes rising
    'thiet-thi':  dict(form='arc', deep='#3a2208', main='#c9821c', glow='#ffd36a', accent='#ffbf3c', pattern='rune', mote='rune', seed=11),
    # Dạ Diệp (Mộc / Ma Nhãn, guards herself and taunts): a violet crescent of butterfly wing with eyes that open
    'da-diep':    dict(form='arc', deep='#22083a', main='#8a3ad8', glow='#d39bff', accent='#7ef0a0', pattern='wing', mote='scale', seed=23),
    # Bé An (Thủy, front row): a water bubble with caustic light and rising bubbles
    'be-an':      dict(form='bubble', deep='#06305a', main='#2a8fe0', glow='#9ad8ff', accent='#74e0ff', pattern='caustic', mote='drop', seed=31),
    # Ông Phở (Hỏa, front row): a copper broth bubble with steam curling up
    'ong-pho':    dict(form='bubble', deep='#4a2206', main='#e88a2a', glow='#ffd08a', accent='#fff0c8', pattern='steam', mote='steam', seed=41),
    # Hương Hỏa Vô Đầu Tăng (Hỏa, whole team): a crimson incense bubble with smoke curls and embers
    'huong-hoa':  dict(form='bubble', deep='#4a0612', main='#e02a44', glow='#ff8a8a', accent='#ffb070', pattern='smoke', mote='ember', seed=53),
    # Thạch Thai Mẫu (Thổ, whole team): an amber earth bubble with sand streaming round it
    'thach-thai-mau': dict(form='bubble', deep='#2e2414', main='#8e7448', glow='#e8cc8a', accent='#ffd27a', pattern='sand', mote='grain', seed=61),
    # Thạch Diện Phật Tử (Thổ, whole team): a gold halo bubble, rings of light spreading and slow rays turning
    'thach-dien-phat-tu': dict(form='bubble', deep='#3a2c06', main='#d8b428', glow='#ffe680', accent='#fff0a8', pattern='halo', mote='petal', seed=71),
    # Đào Ngẫu Tướng Quân (Thổ, whole team): a terracotta bubble with a crackle glaze and glints running its seams
    'dao-ngau':   dict(form='bubble', deep='#3a0e0a', main='#a83a2a', glow='#f08a6a', accent='#ffcf9a', pattern='glaze', mote='chip', seed=83),
    # Vạn Tượng Sơn Nhân (Thổ, whole team): a jade-and-ochre bubble with mountain mist and a ridge line at its foot
    'van-tuong':  dict(form='bubble', deep='#1e3010', main='#7aa83a', glow='#d8f09a', accent='#e8e0a0', pattern='mist', mote='mote', seed=97),
    # Quy Giáp (Thủy, one shell for each teammate): a turtle shell of lake water standing upright between the teammate and
    # the enemy, its back to the enemy (owner 30/12/2026: "cái mai khum ko được che mặt mũi tay chân nhân vật hoặc là mai
    # chắn phía trước"). Slimmer and lower than a tank's crescent, and held further out, so it never covers its hero.
    'quy-giap':   dict(form='arc', deep='#07344e', main='#1b9fc2', glow='#a6eef8', accent='#7fe6f2', pattern='shell', mote='drop', seed=101,
                       cell=(112, 264), tall=1.06, ahead=.36, soak=True),
}

def C(h):
    return P.col(h)

def cap_rgb(rgb):
    return np.clip(rgb, 0, CAP)

def ss(a, b, x):
    return P.ss(a, b, x)

def colourise(I, look, accent=None, acc_amt=None):
    """intensity 0..1 -> colour: deep -> main -> glow; accent mixed in where acc_amt"""
    rgb = P.ramp(np.clip(I, 0, 1), [(0, look['deep']), (.45, look['main']), (1, look['glow'])])
    if accent is not None and acc_amt is not None:
        k = np.clip(acc_amt, 0, 1)[..., None]
        rgb = rgb * (1 - k) + C(accent) * k
    return cap_rgb(rgb)

def rgba(rgb, a):
    return P.to_rgba8(cap_rgb(rgb), np.clip(a, 0, A_MAX))

# ---------------------------------------------------------------- periodic noise (loops exactly over the frames)
class PNoise:
    """sum of sinusoids with integer wavenumbers: periodic (2pi) in u and v, smooth, cheap and exactly loopable"""
    def __init__(self, seed, kmax=6, n=28):
        rng = np.random.default_rng(seed)
        self.m = rng.integers(-kmax, kmax + 1, n); self.k = rng.integers(-kmax, kmax + 1, n)
        bad = (self.m == 0) & (self.k == 0); self.m[bad] = 1
        f = np.hypot(self.m, self.k); self.a = 1 / (f ** 1.1); self.a /= self.a.sum()
        self.p = rng.random(n) * TAU
    def __call__(self, u, v):
        acc = np.zeros(np.broadcast(u, v).shape, np.float32)
        for m, k, a, p in zip(self.m, self.k, self.a, self.p):
            acc += a * np.sin(m * u + k * v + p)
        return np.clip(.5 + acc * 1.6, 0, 1).astype(np.float32)

# ---------------------------------------------------------------- patterns: what flows inside each glass
# Each takes (lon, lat, x, y, k) with k the loop frame (phase 2pi*k/F_LOOP, integer multiples only, so frame F == frame 0)
def make_pattern(look):
    sd = look['seed']; kind = look['pattern']
    n1, n2, n3 = PNoise(sd), PNoise(sd + 1, 10, 36), PNoise(sd + 2, 3, 16)
    def sand(lon, lat, x, y, ph):
        flow = n1(lon * 2 - ph, lat * 2)
        band = .5 + .5 * np.sin(lat * 9 + (flow - .5) * 5 + np.sin(lon * 2 - ph) * .6)
        grains = ss(.78, .9, n2(lon * 6 - 2 * ph, lat * 6))
        return ss(.55, .95, band) * .8 + grains * .7
    def halo(lon, lat, x, y, ph):
        r = np.hypot(x, y); th = np.arctan2(y, x)
        rings = .5 + .5 * np.cos(r * 22 - 2 * ph)
        rays = .5 + .5 * np.cos(10 * th + ph + (n3(th, r * 3) - .5) * 2)
        return ss(.72, 1, rings) * .75 + ss(.8, 1, rays) * .55 * ss(.25, .9, r)
    # crackle glaze: a fixed network of seams on the sphere, glints run along them
    rng = np.random.default_rng(sd + 5)
    pts = rng.normal(size=(70, 3)); pts /= np.linalg.norm(pts, axis=1, keepdims=True)
    def glaze(lon, lat, x, y, ph):
        z = np.sqrt(np.clip(1 - x * x - y * y, 0, 1)); q = np.stack([x, -y, z], -1)
        d = q @ pts.T; d.sort(-1); edge = np.exp(-((d[..., -1] - d[..., -2]) / .018) ** 2)
        glint = ss(.75, 1, .5 + .5 * np.cos(lon * 3 + lat * 2 - ph))
        return np.clip(edge * (.45 + .9 * glint), 0, 1)
    def smoke(lon, lat, x, y, ph):
        wu = lon * 2 + (n3(lon * 2, lat * 2 - ph) - .5) * 2.4
        s = n1(wu, lat * 2 - ph)
        return ss(.52, .8, s) * (1 - ss(.85, 1, s)) * 1.6 + ss(.86, .95, n2(lon * 4, lat * 5 - 2 * ph)) * .5
    def mist(lon, lat, x, y, ph):
        bands = n1(lon * 2 - ph, lat * 5 + (n3(lon, lat) - .5) * 2)
        m = ss(.5, .85, bands) * .7
        ridge = -.42 + .13 * np.sin(lon * 5 + .7) + .06 * np.sin(lon * 11 + 2)
        line = np.exp(-((lat - ridge) / .035) ** 2)
        below = ss(.0, .25, ridge - lat) * .35
        return np.clip(m + line * 1.1 + below, 0, 1)
    def steam(lon, lat, x, y, ph):
        wu = lon * 3 + (n3(lon * 2, lat * 3 - ph) - .5) * 3
        s = n1(wu, lat * 3 - ph)
        puffs = ss(.55, .82, s)
        return puffs * (1 - ss(.9, 1, s)) * 1.3
    def caustic(lon, lat, x, y, ph):
        a = np.sin(lon * 5 + lat * 2 + ph) + np.sin(lon * -2 + lat * 5 - ph + 1) + np.sin(lon * 3 - lat * 4 + 2 * ph + 2)
        w = (n3(lon * 2, lat * 2 + ph) - .5) * 2.5
        c = 1 - np.abs(np.sin((a + w) * 1.4))
        return ss(.62, .97, c)
    def rune(u, v, x, y, ph):
        # columns of talisman strokes scrolling upward (period 1 in v -> shift by 1/F per frame)
        return rune_tex(u, v - ph / TAU)
    def wing(u, v, x, y, ph):
        veins = np.exp(-((np.sin(u * 9 + v * 3 + (n3(u * 2, v * 2) - .5) * 3)) / .16) ** 2) * .55
        eyes = np.zeros_like(u)
        for (eu, ev, er) in [(.55, -.45, .2), (.6, .15, .26), (.5, .62, .18)]:
            d = np.hypot((u - eu) / 1.0, (v - ev) / 1.0) / er
            blink = .55 + .45 * np.cos(ph + ev * 4)
            eyes += (np.exp(-((d - .85) / .12) ** 2) * .9 + np.exp(-(d / .35) ** 2) * blink + np.exp(-((d - .5) / .07) ** 2) * .5) * (d < 1.3)
        return np.clip(veins + eyes, 0, 1)
    rune_tex = make_rune_texture(sd) if kind == 'rune' else None
    return dict(sand=sand, halo=halo, glaze=glaze, smoke=smoke, mist=mist, steam=steam, caustic=caustic, rune=rune, wing=wing)[kind]

def make_rune_texture(seed):
    """a vertically tileable strip of talisman glyphs (columns of short strokes), sampled by (u 0..1 across, v 0..1 tiled)"""
    W, H = 96, 384; S = 3
    im = Image.new('L', (W * S, H * S), 0); d = ImageDraw.Draw(im); rng = np.random.default_rng(seed)
    for col in range(2):
        cx = (col + .5) * W / 2
        y = 0
        while y < H - 18:
            gh = rng.integers(24, 40)
            for _ in range(rng.integers(2, 5)):
                kind = rng.integers(0, 3)
                yy = y + rng.random() * gh; x0 = cx - 14 + rng.random() * 6; x1 = cx + 8 + rng.random() * 6
                if kind == 0: d.line([(x0 * S, yy * S), (x1 * S, yy * S)], fill=255, width=3 * S)
                elif kind == 1: d.line([(cx * S, (y + 2) * S), (cx * S, (y + gh - 2) * S)], fill=255, width=3 * S)
                else: d.arc([(x0 * S, yy * S - 9 * S), (x1 * S, yy * S + 9 * S)], 200, 340, fill=255, width=3 * S)
            y += gh + 6
    tex = np.asarray(im.resize((W, H), Image.LANCZOS), np.float32) / 255
    tex = np.clip(tex + P.blur(tex, 2.2) * 1.2, 0, 1)
    def f(u, v):
        uu = np.clip(u, 0, .999) * (W - 1); vv = np.mod(v, 1) * (H - 1)
        return P.sample(tex, uu, vv)
    return f

# ---------------------------------------------------------------- BUBBLE
def bubble_geom(N=NB):
    xx, yy = P.grid(N, N); c = N / 2; R = RB * N
    x = (xx - c) / R; y = (yy - c) / R; r = np.hypot(x, y)
    z = np.sqrt(np.clip(1 - r * r, 0, 1)); th = np.arctan2(y, x)
    lon = np.arctan2(x, np.maximum(z, 1e-3)); lat = np.arcsin(np.clip(-y, -1, 1))
    side = .5 + .5 * np.cos(th)                  # 1 on the side that faces the enemy (+x)
    return dict(x=x, y=y, r=r, z=z, th=th, lon=lon, lat=lat, side=side, inside=(r < 1).astype(np.float32), N=N)

def bubble_front(look, g, k, pat):
    x, y, r, z, th, side, inside = g['x'], g['y'], g['r'], g['z'], g['th'], g['side'], g['inside']
    ph = TAU * k / F_LOOP
    fres = (1 - z) ** 2.0 * inside
    face = .28 + .72 * side ** 1.5
    wr = .03 + .06 * side ** 1.2                                     # rim is thick on the facing side, thin behind
    rim_in = np.exp(-((1 - r) / wr) ** 2) * inside
    rim_out = np.exp(-((r - 1) / .018) ** 2) * (r >= 1)
    rim = np.maximum(rim_in, rim_out)
    glow = np.exp(-np.clip(r - 1, 0, None) / (.035 + .05 * side)) * (r >= 1) * (.35 + .65 * side)
    p = pat(g['lon'], g['lat'], x, y, ph) * inside
    breathe = .85 + .15 * np.cos(ph + th)                            # the rim light crawls slowly round
    hl_ang = np.angle(np.exp(1j * (th + .95)))                       # highlight arc up and towards the enemy
    hl = np.exp(-((r - .83) / .06) ** 2) * np.exp(-(hl_ang / .45) ** 2) * inside
    pv = p * (.2 + .8 * fres) * (.5 + .5 * side)                        # the flow shows most near the rim, facing side
    shell2 = np.exp(-((r - .9) / .022) ** 2) * inside * (.25 + .4 * side)  # the glass has a thickness: a second, inner skin
    I = (fres * .5 * face + rim * (.62 + .38 * side) * breathe + pv * 1.0 + shell2 * .5 + hl * .45)
    A = (.035 * inside + fres * .38 * face + rim * (.42 + .48 * side) + pv * .8 + shell2 * .28 + hl * .35 + glow * .42)
    rgb = colourise(.25 + I * .85, look, look['accent'], pv * .9)
    return rgb, A

def bubble_back(look, g):
    """the far wall of the glass, painted behind the hero: a faint tint, denser low and round the rim"""
    r, z, inside, y = g['r'], g['z'], g['inside'], g['y']
    fres = (1 - z) ** 1.6 * inside
    A = (.06 + .16 * fres + .05 * ss(.0, 1, y)) * inside + np.exp(-((r - 1) / .03) ** 2) * .12
    rgb = colourise(.2 + fres * .5, look)
    return rgb, A

def bubble_hit(look, g, k, pat):
    """a strike on the facing side: a flare at the point and rings racing over the sphere, lighting the hero's pattern"""
    t = k / (F_HIT - 1)
    x, y, z, inside, r = g['x'], g['y'], g['z'], g['inside'], g['r']
    Pp = np.array([.93, .08, .36]); Pp /= np.linalg.norm(Pp)
    q = np.stack([x, -y, z], -1); ang = np.arccos(np.clip(q @ Pp, -1, 1))
    ring_r = .15 + t * 1.75
    ring = np.exp(-((ang - ring_r) / (.07 + .06 * t)) ** 2) * (1 - t) ** 1.1
    ring2 = np.exp(-((ang - ring_r * .6) / .05) ** 2) * (1 - t) ** 1.6 * .6
    flare = np.exp(-(ang / (.18 + .35 * t)) ** 2) * (1 - t) ** 1.8
    p = pat(g['lon'], g['lat'], x, y, 0) * np.exp(-(ang / (.5 + 1.4 * t)) ** 2) * (1 - t) * .9
    shell = (ring + ring2 + p) * inside + flare * (inside + (r < 1.12) * np.exp(-np.clip(r - 1, 0, None) / .04) * (1 - inside))
    out_flare = np.exp(-np.hypot(x - .98, y + .08) / (.12 + .2 * t)) * (1 - t) ** 2 * (r >= .95)
    I = np.clip(shell + out_flare * .8, 0, 1.2)
    A = np.clip(I * .95, 0, 1)
    rgb = colourise(.55 + I * .5, look, look['accent'], p)
    return rgb, A

def crack_lines(N, R, c, seed, origin, n_main=7, length=1.2):
    """glowing cracks spreading from the struck side over the sphere (drawn flat, then masked to the disc)"""
    S = 3; im = Image.new('L', (N * S, N * S), 0); d = ImageDraw.Draw(im); rng = np.random.default_rng(seed)
    ox, oy = c + origin[0] * R, c + origin[1] * R
    def branch(x, y, ang, L, w, depth):
        steps = int(6 + L / 10)
        for _ in range(steps):
            ang += rng.normal(0, .35); seg = L / steps
            nx, ny = x + math.cos(ang) * seg, y + math.sin(ang) * seg
            d.line([(x * S, y * S), (nx * S, ny * S)], fill=255, width=max(1, int(w * S)))
            if depth < 2 and rng.random() < .16:
                branch(nx, ny, ang + rng.choice([-1, 1]) * (.5 + rng.random() * .6), L * .45, w * .65, depth + 1)
            x, y = nx, ny; w *= .93
    for i in range(n_main):
        a = math.pi + (i - (n_main - 1) / 2) * (1.9 / n_main) + rng.normal(0, .12)
        branch(ox, oy, a, R * length * (.6 + .5 * rng.random()), 2.6, 0)
    return np.asarray(im.resize((N, N), Image.LANCZOS), np.float32) / 255

def bubble_crack(look, g):
    N = g['N']; R = RB * N; c = N / 2
    cr = crack_lines(N, R, c, look['seed'] + 9, (.95, -.05))
    cr = cr * g['inside'] * (.35 + .65 * g['side'])
    halo = P.blur(cr, 2.5) * 1.6
    I = np.clip(cr * 1.1 + halo * .5, 0, 1)
    rgb = colourise(.6 + I * .4, look)
    return rgb, np.clip(cr * .95 + halo * .45, 0, 1)

def voronoi_shatter(rgb0, a0, region, seed, frames, n=34, grav=.5, spread=.55, R=None, c=None):
    """split one frame into glass pieces that fly out from the centre (and fall), turning, shrinking and fading;
    the seams light up the instant it gives way"""
    h, w = a0.shape; rng = np.random.default_rng(seed)
    ys, xs = np.nonzero(region > .02)
    pick = rng.choice(len(xs), size=min(n, len(xs)), replace=False)
    seeds = np.stack([xs[pick], ys[pick]], 1).astype(np.float32)
    xx, yy = P.grid(w, h)
    d = ((np.stack([xx, yy], -1)[:, :, None, :] - seeds[None, None]) ** 2).sum(-1); lab = d.argmin(-1)
    ds = np.sort(d, -1); seam = np.exp(-((np.sqrt(ds[..., 1]) - np.sqrt(ds[..., 0])) / 1.6) ** 2) * (region > .02)
    base = rgba(rgb0, a0)
    motion = [(.4 + .6 * rng.random(), R * .25 * rng.random(), (rng.random() - .5) * 140) for _ in seeds]
    out_frames = []
    for f in range(frames):
        t = f / (frames - 1)
        canvas = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        if t < .25:
            canvas = Image.alpha_composite(canvas, rgba(rgb0, seam * (1 - t / .25) * .9))
        for i in range(len(seeds)):
            m = lab == i
            if not m.any(): continue
            ys_, xs_ = np.nonzero(m); x0, x1, y0, y1 = xs_.min(), xs_.max() + 1, ys_.min(), ys_.max() + 1
            pa = np.asarray(base.crop((x0, y0, x1, y1))).copy()
            pa[..., 3] = (pa[..., 3] * m[y0:y1, x0:x1]).astype(np.uint8)
            cxp, cyp = (x0 + x1) / 2, (y0 + y1) / 2
            dx, dy = cxp - c, cyp - c; L = math.hypot(dx, dy) + 1e-3
            sp, up, rot = motion[i]
            px = cxp + dx / L * sp * spread * R * t
            py = cyp + (dy / L * sp * spread * R * .7 - up) * t + grav * R * t * t
            pim = Image.fromarray(pa, 'RGBA').rotate(rot * t, resample=Image.BILINEAR, expand=True)
            sc = max(.05, 1 - .55 * t)
            pim = pim.resize((max(1, int(pim.width * sc)), max(1, int(pim.height * sc))), Image.BILINEAR)
            arr = np.asarray(pim).astype(np.float32); arr[..., 3] *= (1 - t) ** 1.3
            paste_clipped(canvas, Image.fromarray(arr.clip(0, 255).astype(np.uint8), 'RGBA'), int(px - pim.width / 2), int(py - pim.height / 2))
        out_frames.append(cap_alpha(canvas))
    return out_frames

def cap_alpha(im):
    a = np.asarray(im).copy(); a[..., 3] = np.minimum(a[..., 3], int(A_MAX * 255)); return Image.fromarray(a, 'RGBA')

def paste_clipped(canvas, im, x, y):
    w, h = canvas.size; x0, y0 = max(0, x), max(0, y); x1, y1 = min(w, x + im.width), min(h, y + im.height)
    if x1 <= x0 or y1 <= y0: return
    canvas.alpha_composite(im.crop((x0 - x, y0 - y, x1 - x, y1 - y)), (x0, y0))

# ---------------------------------------------------------------- CRESCENT (side view of a dome, face to the enemy)
def arc_geom(W=AW, H=AH):
    xx, yy = P.grid(W, H); v = (yy - H / 2) / (.46 * H)
    p = np.sqrt(np.clip(1 - v * v, 0, 1))
    xb = .2 * W                                   # the base line, next to the hero
    xo = xb + .72 * W * p ** .6                   # outer face (towards the enemy)
    xi = xb + .20 * W * p ** 1.3                  # inner face
    d = (xx - xi) / np.maximum(xo - xi, 1e-3)     # 0 inner .. 1 outer
    inside = ((d >= 0) & (d <= 1) & (np.abs(v) < 1)).astype(np.float32)
    tips = ss(0, .35, p)
    u = np.clip(d, 0, 1)
    return dict(xx=xx, yy=yy, v=v, p=p, xo=xo, xi=xi, d=d, u=u, inside=inside, tips=tips, W=W, H=H)

def arc_front(look, g, k, pat):
    v, d, inside, tips, xo, xx, W, u = g['v'], g['d'], g['inside'], g['tips'], g['xo'], g['xx'], g['W'], g['u']
    ph = TAU * k / F_LOOP
    rim = np.exp(-((1 - d) / .14) ** 2) * inside
    edge = np.exp(-((1 - d) / .035) ** 2) * inside
    rim_out = np.exp(-np.clip(xx - xo, 0, None) / (.06 * W)) * (xx >= xo) * (np.abs(v) < 1) * tips
    inner = np.exp(-(d / .06) ** 2) * inside * .5
    body = (u ** 1.2) * inside
    p = pat(u, v * .5 + .5, xx, g['yy'], ph) * inside * (.25 + .75 * d)
    crawl = .82 + .18 * np.cos(ph - v * 3)
    I = (body * .3 + rim * .55 * crawl + edge * .5 + inner * .4 + p * .75) * tips
    A = ((.10 + body * .5 + rim * .55 + edge * .3 + inner * .35 + p * .5) * inside * tips + rim_out * .55)
    rgb = colourise(.12 + I * .95, look, look['accent'], p * .7)
    return rgb, A

def arc_hit(look, g, k, pat):
    t = k / (F_HIT - 1); v, d, inside, tips, xo, xx, W, u = g['v'], g['d'], g['inside'], g['tips'], g['xo'], g['xx'], g['W'], g['u']
    ring = np.exp(-((np.abs(v - .05) - t * 1.15) / (.08 + .05 * t)) ** 2) * (1 - t) ** 1.1
    flare = np.exp(-(np.hypot((v - .05) / .5, (1 - d) / .6) / (.25 + .5 * t)) ** 2) * (1 - t) ** 1.7
    p = pat(u, v * .5 + .5, xx, g['yy'], 0) * np.exp(-(np.abs(v) / (.3 + .9 * t)) ** 2) * (1 - t)
    out = np.exp(-np.hypot((xx - xo) / (.08 * W), (v - .05) / (.3 + .4 * t))) * (xx >= xo - 2) * (1 - t) ** 2
    I = np.clip((ring * (.4 + .6 * d) + flare + p * .8) * inside * tips + out * .9, 0, 1.2)
    rgb = colourise(.55 + I * .5, look, look['accent'], p)
    return rgb, np.clip(I * .95, 0, 1)

def arc_crack(look, g):
    W, H = g['W'], g['H']; S = 3; im = Image.new('L', (W * S, H * S), 0); dr = ImageDraw.Draw(im)
    rng = np.random.default_rng(look['seed'] + 13)
    # cracks start on the outer face near the middle and run through the glass
    for i in range(6):
        vv = (i - 2.5) * .1 + rng.normal(0, .04); y = H / 2 + vv * .46 * H
        pp = math.sqrt(max(0, 1 - vv * vv)); x = .2 * W + .66 * W * pp ** .75 - 2
        ang = math.pi + rng.normal(0, .25) + vv * 1.5; w = 2.4
        for _ in range(16):
            ang += rng.normal(0, .3); nx, ny = x + math.cos(ang) * 6, y + math.sin(ang) * 9
            dr.line([(x * S, y * S), (nx * S, ny * S)], fill=255, width=max(1, int(w * S))); x, y = nx, ny; w *= .92
    cr = np.asarray(im.resize((W, H), Image.LANCZOS), np.float32) / 255 * g['inside']
    halo = P.blur(cr, 2.5) * 1.6
    I = np.clip(cr + halo * .5, 0, 1)
    return colourise(.6 + I * .4, look), np.clip(cr * .95 + halo * .45, 0, 1)

# ---------------------------------------------------------------- SHELL (a turtle shell on its edge, back to the enemy)
def shell_geom(W, H):
    S = 3; g = arc_geom(W * S, H * S); v = g['v']; xx = g['xx']; w = W * S
    p = g['p']; xo = .14 * w + .78 * w * p ** .72                      # the domed back
    xi = .14 * w + .10 * w * (1 - p) - .07 * w * p ** 2                # the rim flares a little towards the hero
    d = (xx - xi) / np.maximum(xo - xi, 1e-3); inside = ((d >= 0) & (d <= 1) & (np.abs(v) < 1)).astype(np.float32)
    g.update(xo=xo, xi=xi, d=d, u=np.clip(d, 0, 1), inside=inside, tips=ss(0, .12, p), S=S); return g

def shell_plates(g):
    # seams of the plates: a rim of small ones, four broad flank plates, the ridge plates interlocking with them
    v = np.arcsin(np.clip(g['v'], -1, 1)) / (math.pi / 2); d = g['d']; wob = lambda x, a: a * np.abs(((x * 1.) % 1) * 2 - 1)
    b1 = .25 + .03 * np.cos(v * 9); b2 = .64 + wob(v * 2 + .5, .15) - .07
    band = np.where(d < b1, 0, np.where(d < b2, 1, 2)); n = np.array([5.5, 2., 2.])[band]; off = np.array([0., 0., .5])[band]
    t = v * n + off + np.where(band == 0, (d - .12) * .8, np.where(band == 1, (d - .45) * .35 * np.clip(v * 5, -1, 1), 0)); f = t - np.floor(t)
    lo = np.select([band == 0, band == 1], [0 * d, b1], b2); hi = np.select([band == 0, band == 1], [b1, b2], 1 + 0 * d)
    dx = np.minimum(d - lo, np.where(band == 2, 9, hi - d)) * g['W'] * .72; dy = np.minimum(f, 1 - f) / n * g['H'] * .5
    e = np.minimum(dx, dy) / g['S']; c = np.minimum((d - lo) / np.maximum(hi - lo, .05) * 2, 9)
    return e, f, np.clip((d - lo) / np.maximum(hi - lo, .05), 0, 1), band

def build_shell(look):
    W, H = look['cell']; g = shell_geom(W, H); S = g['S']; e, f, q, band = shell_plates(g); d, v, ins = g['d'], g['v'], g['inside']
    nz = PNoise(look['seed'], 7, 34); grain = nz(d * 5, v * 7); seam = np.exp(-(e / 1.15) ** 2); near = np.exp(-(e / 4.2) ** 2)
    rings = .5 + .5 * np.cos(e * 1.55 + grain * 5); lit = np.clip(.30 + .55 * d - .30 * v, 0, 1)         # light from above, on the back
    rim = np.exp(-((1 - d) / .055) ** 2) + .85 * np.exp(-(d / .045) ** 2); glow = P.blur(ins, 5 * S) * (1 - ins)
    def down(rgb, a):
        a = np.clip(a, 0, A_MAX); k = np.dstack([rgb * a[..., None], a]); k = k.reshape(H, S, W, S, 4).mean((1, 3)); return cap_rgb(k[..., :3] / np.maximum(k[..., 3:], 1e-3)), k[..., 3]
    def front(k):
        ph = TAU * k / F_SHELL; run = np.exp(-((((v * .5 + .5 + d * .18 - k / F_SHELL) % 1) - .5) / .13) ** 2)      # a glint of water climbing the back
        I = .10 + lit * .34 + rings * .13 * (1 - near) + near * .12 + seam * (.50 + .30 * run) + rim * .42 + run * .14
        A = (.60 + .16 * lit + seam * .25 + rim * .25 + run * .05) * ins + glow * .42
        return down(colourise(I * np.where(ins > 0, 1, .8), look, look['accent'], seam * .35 * ins), A)
    def hit(k):
        t = k / (F_SHELL - 1); r = np.hypot(v * 1.1, (1 - d) * .55); w = np.exp(-((r - t * 1.1) / (.10 + .08 * t)) ** 2) * (1 - t) ** 1.1
        I = np.clip((w * (.5 + seam * .7) + np.exp(-(r / .3) ** 2) * (1 - t) ** 2 * .8) * ins, 0, 1.1)
        return down(colourise(.55 + I * .5, look), np.clip(I, 0, 1) * .95)
    cr = np.exp(-(e / 1.6) ** 2) * ins * (grain > .5)
    rgb0, a0 = front(0); brk = voronoi_shatter_xy(rgb0, a0, look['seed'] + 3, F_SHELL, n=16, cx=.2 * W, cy=H / 2, R=.46 * H, grav=1.0, push=(.18, -.05))
    return [('front', [rgba(*front(k)) for k in range(F_SHELL)], F_SHELL), ('hit', [rgba(*hit(k)) for k in range(F_SHELL)], F_SHELL), ('crack', [rgba(*down(colourise(.8 + 0 * cr, look), cr))], 1), ('break', brk, F_SHELL), ('mote', mote_cells(look), 4)]

# ---------------------------------------------------------------- motes: the sparks that drift round each glass
def mote_cells(look, n=4, S=40):
    rng = np.random.default_rng(look['seed'] + 31); cells = []
    xx, yy = P.grid(S, S); x = (xx - S / 2) / (S / 2); y = (yy - S / 2) / (S / 2); r = np.hypot(x, y); th = np.arctan2(y, x)
    kind = look['mote']
    for i in range(n):
        rot = rng.random() * math.pi
        xr = x * math.cos(rot) + y * math.sin(rot); yr = -x * math.sin(rot) + y * math.cos(rot)
        if i == 0:      # a soft round spark
            core = np.exp(-(r / .22) ** 2); halo = np.exp(-(r / .55) ** 2) * .5; I = core + halo; A = np.clip(I, 0, 1)
        elif i == 1:    # a four-pointed glint
            arms = np.exp(-(np.abs(xr) / .07)) * np.exp(-(np.abs(yr) / .7)) + np.exp(-(np.abs(yr) / .07)) * np.exp(-(np.abs(xr) / .7))
            I = np.clip(arms + np.exp(-(r / .2) ** 2), 0, 1.2); A = np.clip(I, 0, 1)
        else:           # the hero's own particle
            if kind in ('grain', 'chip', 'rune'):
                poly = np.maximum(np.abs(xr) / .42, np.abs(yr + .1 * xr) / .3); m = ss(1.1, .8, poly)
                I = m * (.7 + .3 * (yr < 0)); A = m * .95
                if kind == 'rune':
                    m = (np.exp(-(np.abs(xr) / .08)) * (np.abs(yr) < .6) + np.exp(-(np.abs(yr - .2) / .08)) * (np.abs(xr) < .4)); m = np.clip(m, 0, 1)
                    I = m + P.blur(m, 1.5) * .8; A = np.clip(I, 0, 1)
            elif kind in ('petal', 'scale'):
                m = ss(1.05, .75, np.hypot(xr / .32, yr / .7)); I = m * (.6 + .4 * (1 - np.abs(xr) / .32)); A = m * .9
            elif kind == 'drop':
                ring = np.exp(-((r - .5) / .09) ** 2); hl = np.exp(-np.hypot(x + .2, y + .25) / .12)
                I = np.clip(ring + hl * .8 + .15 * (r < .5), 0, 1); A = np.clip(ring * .9 + hl * .7 + .12 * (r < .5), 0, 1)
            elif kind == 'ember':
                m = np.exp(-np.hypot(xr / .18, yr / .55) ** 2); I = m * 1.2; A = np.clip(m * 1.1, 0, 1)
            else:           # steam / mote puff
                n = P.fbm(look['seed'] + i, S, S, 8, 3)
                m = np.exp(-(r / .6) ** 2) * ss(.35, .75, n); I = m; A = m * .7
        cells.append(rgba(colourise(.55 + np.clip(I, 0, 1) * .45, look), A))
    return cells

# ---------------------------------------------------------------- assembly
def atlas(cells, cols):
    w, h = cells[0].size; rows = (len(cells) + cols - 1) // cols
    im = Image.new('RGBA', (w * cols, h * rows), (0, 0, 0, 0))
    for i, c in enumerate(cells): im.paste(c, ((i % cols) * w, (i // cols) * h))
    return im, rows

def webp(img):
    b = io.BytesIO(); img.save(b, 'WEBP', quality=88, method=6, alpha_quality=92); return b.getvalue()

def build_bubble(look):
    g = bubble_geom(); pat = make_pattern(look)
    front = [rgba(*bubble_front(look, g, k, pat)) for k in range(F_LOOP)]
    back = [rgba(*bubble_back(look, g))]
    hit = [rgba(*bubble_hit(look, g, k, pat)) for k in range(F_HIT)]
    crack = [rgba(*bubble_crack(look, g))]
    rgb0, a0 = bubble_front(look, g, 0, pat)
    R = RB * NB; c = NB / 2
    brk = voronoi_shatter(rgb0, a0, a0 * (g['r'] < 1.04), look['seed'] + 3, F_BREAK, n=34, grav=.55, spread=.7, R=R, c=c)
    motes = mote_cells(look)
    return [('front', front, 4), ('back', back, 1), ('hit', hit, 3), ('crack', crack, 1), ('break', brk, 4), ('mote', motes, 4)]

def build_arc(look):
    g = arc_geom(); pat = make_pattern(look)
    front = [rgba(*arc_front(look, g, k, pat)) for k in range(F_LOOP)]
    hit = [rgba(*arc_hit(look, g, k, pat)) for k in range(F_HIT)]
    crack = [rgba(*arc_crack(look, g))]
    rgb0, a0 = arc_front(look, g, 0, pat)
    brk = arc_shatter(rgb0, a0, look)
    motes = mote_cells(look)
    return [('front', front, 8), ('hit', hit, 6), ('crack', crack, 1), ('break', brk, 8), ('mote', motes, 4)]

def arc_shatter(rgb0, a0, look):
    """the crescent breaks into heavy pieces that tip forward and fall (more weight than the bubble's pop)"""
    h, w = a0.shape; R = .46 * h
    # pieces fly a little towards the enemy then drop; the centre is the base line
    frames = voronoi_shatter_xy(rgb0, a0, look['seed'] + 3, F_BREAK, n=20, cx=.2 * w, cy=h / 2, R=R, grav=1.1, push=(.18, -.05))
    return frames

def voronoi_shatter_xy(rgb0, a0, seed, frames, n, cx, cy, R, grav, push):
    h, w = a0.shape; rng = np.random.default_rng(seed)
    ys, xs = np.nonzero(a0 > .05); pick = rng.choice(len(xs), size=min(n, len(xs)), replace=False)
    seeds = np.stack([xs[pick], ys[pick]], 1).astype(np.float32)
    xx, yy = P.grid(w, h); d = ((np.stack([xx, yy], -1)[:, :, None, :] - seeds[None, None]) ** 2).sum(-1); lab = d.argmin(-1)
    ds = np.sort(d, -1); seam = np.exp(-((np.sqrt(ds[..., 1]) - np.sqrt(ds[..., 0])) / 1.4) ** 2) * (a0 > .05)
    base = rgba(rgb0, a0); out = []
    vel = [((push[0] + rng.normal(0, .12)) * R, (push[1] + rng.normal(0, .1)) * R, (rng.random() - .5) * 120) for _ in seeds]
    for f in range(frames):
        t = f / (frames - 1); canvas = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        if t < .25: canvas = Image.alpha_composite(canvas, rgba(rgb0, seam * (1 - t / .25)))
        for i in range(len(seeds)):
            m = lab == i
            if not m.any(): continue
            ys_, xs_ = np.nonzero(m); x0, x1, y0, y1 = xs_.min(), xs_.max() + 1, ys_.min(), ys_.max() + 1
            pa = np.asarray(base.crop((x0, y0, x1, y1))).copy(); pa[..., 3] = (pa[..., 3] * m[y0:y1, x0:x1]).astype(np.uint8)
            vx, vy, rot = vel[i]; px = (x0 + x1) / 2 + vx * t; py = (y0 + y1) / 2 + vy * t + grav * R * t * t
            pim = Image.fromarray(pa, 'RGBA').rotate(rot * t, resample=Image.BILINEAR, expand=True)
            sc = max(.1, 1 - .35 * t); pim = pim.resize((max(1, int(pim.width * sc)), max(1, int(pim.height * sc))), Image.BILINEAR)
            arr = np.asarray(pim).astype(np.float32); arr[..., 3] *= (1 - t) ** 1.2
            paste_clipped(canvas, Image.fromarray(arr.clip(0, 255).astype(np.uint8), 'RGBA'), int(px - pim.width / 2), int(py - pim.height / 2))
        out.append(cap_alpha(canvas))
    return out

def main():
    prev = sys.argv[sys.argv.index('--preview') + 1] if '--preview' in sys.argv else None
    only = set(sys.argv[sys.argv.index('--only') + 1].split(',')) if '--only' in sys.argv else None
    meta_path = os.path.join(OUT, 'shields.json')
    meta = json.load(open(meta_path)) if os.path.exists(meta_path) else {}
    for name, look in LOOKS.items():
        if only and name not in only: continue
        rows = build_shell(look) if look['pattern'] == 'shell' else build_arc(look) if look['form'] == 'arc' else build_bubble(look)
        d = os.path.join(OUT, name); os.makedirs(d, exist_ok=True)
        for f in os.listdir(d):
            if f.startswith('hs-') and f.endswith('.webp'): os.remove(os.path.join(d, f))
        clips = {}
        for key, cells, cols in rows:
            img, nrows = atlas(cells, cols); data = webp(img)
            fn = 'hs-%s-%s.webp' % (key, hashlib.sha256(data).hexdigest()[:8])
            open(os.path.join(d, fn), 'wb').write(data)
            clips[key] = {'file': fn, 'cols': cols, 'rows': nrows, 'cellW': cells[0].width, 'cellH': cells[0].height, 'frames': len(cells)}
            if prev:
                os.makedirs(os.path.join(prev, name), exist_ok=True); img.save(os.path.join(prev, name, key + '.png'))
        geo = {'sphere': RB} if look['form'] == 'bubble' else {'base': .14 if look['pattern'] == 'shell' else .2, 'half': .46}
        geo.update({k: look[k] for k in ('tall', 'ahead', 'soak') if k in look})
        meta[name] = {'form': look['form'], **geo, 'clips': clips}
        print(name, {k: v['file'] for k, v in clips.items()}, flush=True)
    json.dump(meta, open(meta_path, 'w'), indent=1, sort_keys=True); open(meta_path, 'a').write('\n')
    # the runtime carries the same table as one compact line (tests/hero-shields.test.mjs compares the two)
    js_path = os.path.join(ROOT, 'src', 'runtime', 'hero-shields.js'); js = open(js_path).read()
    i = js.index('const HERO_SHIELD_ART='); j = js.index('\n', i)
    js = js[:i] + 'const HERO_SHIELD_ART=' + json.dumps(meta, separators=(',', ':'), sort_keys=True) + ';' + js[j:]
    open(js_path, 'w').write(js)

if __name__ == '__main__':
    main()
