"""vat_cua_toi.py v2 â€” VAT "BICH DIEP THUYEN PHU": MOT LUOT THOI GIAN, KHONG XOAY VONG.

Ban v1 xoay 2*pi*p nen thanh con loc. v2 bo hoan toan so hang xoay: moi clip chay t = f/(n-1)
tu 0 den 1, hinh hoc bien thien theo t.

  4 clip (cung mot khung cat 531x603 px, goc cat px (50,475) <=> CSS (0,340)):
    song    12 khung  song DANG roi DO vo: rh/rt/hw lon dan toi t~.7, hook/curl tang manh t>.6
                      (mao uon/do), vo bot o t .72-1.  band_fields(b, 0.0, no) + net_song2 (bpos p=0)
    thuyen   8 khung  thuyen nhin NGANG: mui phai cong vong len, than dai, duoi trai cong, nhun y +-2px
    vo       9 khung  nuoc tung len cao (BOT_/SANG) + 12 la xanh ban ra (LAS)
    la       4 khung  la rai du am

  python vat_cua_toi.py <thu muc ra>   -> vat.npz: song, thuyen, vo, la (uint8 RGBA) + thu2.jpg
"""
import os, sys, math
os.environ.setdefault('KK', '1.25')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from but_ve import *
from but_ve import _T
from PIL import Image

CX, CY = 195., 572.
PH, SPAN, RH, RT, HW = .66, 2.60, 96., 132., 40.

# --- khung cat chung (diem CSS) -> px
CROP = (0., 340., 425., 800.)
X0, Y0, X1, Y1 = [int(round((v + B) * K)) for v in CROP]

SANG = bang_mau('#03151e', '#07333f', '#0e5a68', '#1d8f9b', '#52bcc0', '#b6e6d8')
TOI_ = bang_mau('#010c12', '#04242e', '#0a4653', '#146f79', '#338f8e', '#7dc0b2')
MUC_ = bang_mau('#010508', '#03101a', '#062230', '#0b3a44', '#1d545c', '#5c9c98')
BOT_ = bang_mau('#1d4653', '#4a7c88', '#8ab4bc', '#c6dedd', '#eaf6f3', '#ffffff')
LA_ = bang_mau('#0f4a1e', '#217a2e', '#3aa63c', '#63c452', '#9ce468', '#e4f8a0')
GO_ = bang_mau('#1d0e05', '#3f1e0a', '#6b3210', '#9b5318', '#c98028', '#f0bc5e')
WL_ = bang_mau('#0a3f4a', '#1a7b84', '#3ea8ac', '#74cfc8', '#a9ebe0', '#ecfdf8')   # mon nuoc xanh nhat
TH_W = np.array([.14, .32, .50, .68, .86], np.float32)


def ssm(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def ramp(v, cols):
    v = np.clip(v, 0, 1)
    xs = np.array([0, .2, .4, .6, .8, 1.], np.float32)
    return np.stack([np.interp(v, xs, cols[:, k]) for k in range(3)], -1).astype(np.float32)


def nz(u, v, s=0., oct=3, g=.55):
    """nhieu gia tri lien tuc"""
    u = np.asarray(u, np.float32) + np.float32(s * 17.31)
    v = np.asarray(v, np.float32) + np.float32(s * 9.77)
    r = 0.; a = 1.; m = 0.
    for _ in range(oct):
        ia = np.floor(u).astype(np.int64); ib = np.floor(v).astype(np.int64)
        fx = (u - ia).astype(np.float32); fy = (v - ib).astype(np.float32)
        fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy)
        ia &= 511; ib &= 511; ia1 = (ia + 1) & 511; ib1 = (ib + 1) & 511
        n = (_T[ib, ia] * (1 - fx) + _T[ib, ia1] * fx) * (1 - fy) + (_T[ib1, ia] * (1 - fx) + _T[ib1, ia1] * fx) * fy
        r = r + a * n; m += a; a *= g; u = u * 2; v = v * 2
    return (r / m).astype(np.float32)


def hwf(u):
    u = np.clip(u, 0, 1)
    return .08 + .92 * np.power(np.maximum(np.cos(u * np.pi * .5), 0.), .90)


def bpos(b, v, p=0.0):
    """truc song tai tham so v: (goc, ban kinh). KHONG co 2*pi*p."""
    s = np.maximum(0., 1 - np.asarray(v, np.float32) / .19) ** 1.8
    ang = b['ph'] - b['span'] * v + b['hook'] * s
    rad = b['rh'] + (b['rt'] - b['rh']) * np.asarray(v, np.float32) ** 1.15 - b['curl'] * s
    return ang, rad


def bhw(b, v, no=0.):
    v = np.asarray(v, np.float32)
    return b['hw'] * hwf(v) * (.40 + .60 * ssm(0, .15, v)) * (1 + b.get('bul', 0.) * np.exp(-((v - .10) / .22) ** 2)) * (1 - .42 * no)


def band_fields(b, p, no=0.):
    """quet khoi song doc truc: tra ve (F px, q -1..1 be ngang, u 0..1 doc truc)"""
    NV = 88
    v = np.linspace(0, 1, NV)
    ang, rad = bpos(b, v, p)
    rad = rad + 38 * no
    hw = bhw(b, v, no)
    PX = (CX + rad * np.cos(ang) + B) * K; PY = (CY - rad * np.sin(ang) + B) * K
    hwk = hw * K
    F = np.full((H_, W_), -1e5, np.float32); Q = np.zeros((H_, W_), np.float32); U = np.zeros((H_, W_), np.float32)
    for i in range(NV - 1):
        ax, ay, bx, by = PX[i], PY[i], PX[i + 1], PY[i + 1]
        w0 = max(hwk[i], hwk[i + 1]) + 6 * K
        x0 = max(0, int(min(ax, bx) - w0)); x1 = min(W_, int(max(ax, bx) + w0) + 1)
        y0 = max(0, int(min(ay, by) - w0)); y1 = min(H_, int(max(ay, by) + w0) + 1)
        if x1 - x0 < 2 or y1 - y0 < 2:
            continue
        Yg, Xg = np.mgrid[y0:y1, x0:x1].astype(np.float32)
        dx, dy = bx - ax, by - ay; L2 = dx * dx + dy * dy
        t = np.clip(((Xg - ax) * dx + (Yg - ay) * dy) / max(L2, 1e-6), 0, 1)
        ex = Xg - ax - dx * t; ey = Yg - ay - dy * t; d = np.hypot(ex, ey)
        hwi = hwk[i] * (1 - t) + hwk[i + 1] * t
        f = hwi - d
        cr = (dx * ey - dy * ex) / (np.sqrt(L2) * np.maximum(d, 1e-3))
        q = cr * d / np.maximum(hwi, 1.)
        u = v[i] * (1 - t) + v[i + 1] * t
        sub = F[y0:y1, x0:x1]; m = f > sub
        if not m.any():
            continue
        sub[m] = f[m]
        Q[y0:y1, x0:x1][m] = q[m]; U[y0:y1, x0:x1][m] = u[m]
    F = np.maximum(F, -20.)
    return F, Q, U


BANDS = [dict(ph=PH, span=SPAN, rh=RH, rt=RT, hw=HW, k=1., dim=0., hook=.52, curl=28., bul=.30),
         dict(ph=PH + .40, span=2.15, rh=98., rt=142., hw=HW * .55, k=.55, dim=.14, hook=.44, curl=20., bul=.20)]


# ---------------------------------------------------------------- sprite: thuyen nhin ngang
def _sm(a, n=17, sg=5.0):
    k = np.exp(-((np.arange(n) - (n - 1) / 2.) / sg) ** 2); k /= k.sum()
    p = np.pad(a, n // 2, mode='edge')
    return np.convolve(p, k, mode='valid')[:len(a)]


# duong bao than thuyen (ty le theo be cao sprite): mui phai (u=1) vot cao + mong, duoi trai (u=0) thap + cut ngan
HP = 270
THCU = np.array([0, .04, .14, .30, .50, .66, .80, .90, .955, 1.0], np.float32)
THGY = np.array([.520, .560, .590, .600, .596, .560, .462, .330, .238, .196], np.float32)   # mieng tren (gunwale)
THKY = np.array([.585, .720, .830, .915, .955, .920, .805, .655, .500, .240], np.float32)   # day (keel)


def thuyen_ngang(Lp=458, Hp=HP, seed=5):
    """CON THUYEN NHIN NGANG (px): BAT DOI XUNG - mui ben PHAI vong cao, nhon (muong thuyen vot len),
    duoi ben TRAI thap va ngan (cut dung). Than dai co bung.
    Van doc than GO_, duong mon nuoc xanh nhat (WL_) chay duoi day than."""
    w, h = Lp, Hp
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (x + .5) / w
    V = y + .5
    # mieng tren (gunwale) va day (keel): hai dau la mu/duoi (cut ngang ngan, khong nhon nhu la)
    cu = THCU
    gy = THGY.astype(np.float32) * h
    ky = THKY.astype(np.float32) * h
    xs = (np.arange(w) + .5) / w
    G = _sm(np.interp(xs, cu, gy))[None, :].astype(np.float32)
    Kk = _sm(np.interp(xs, cu, ky))[None, :].astype(np.float32)
    f1 = np.minimum(V - G, Kk - V)
    fr = np.clip((V - G) / np.maximum(Kk - G, 1e-3), 0, 1.3)
    gn = nz(u * 16., fr * 2.4, seed, 4, .55)
    gn2 = nz(u * 52., fr * 6.0, seed + 4, 3, .5)
    seam = np.zeros_like(f1)
    for sy in (.27, .52, .77):
        seam = np.maximum(seam, np.exp(-((fr - sy) / .045) ** 2) * (f1 > -2))
    gyy, gxx = np.gradient(cv2.GaussianBlur(f1, (0, 0), 1.5))
    lit = np.clip(gyy * 1.25, -1, 1)
    heat = .34 + .22 * (gn - .5) + .12 * (gn2 - .5) + .30 * lit - .38 * seam
    heat = heat + .20 * (1 - np.clip(fr, 0, 1)) - .14 * np.clip(fr, 0, 1)
    heat = heat + .30 * np.exp(-((V - G - .032 * h) / (.028 * h)) ** 2) * (f1 > -3)      # mep son vang
    # ba cai then ngang (ben ngoi co the doc ra la thuyen): bar ngan ngay duoi mieng
    bar = np.zeros_like(f1)
    for uj in (.215, .415, .615):
        bar = np.maximum(bar, ssm(.050, .030, np.abs(u - uj)) * ssm(.045, .105, fr) * ssm(.300, .235, fr))
    heat = heat + .26 * bar - .30 * np.exp(-((fr - .290) / .022) ** 2) * bar
    heat = heat + .26 * np.clip(np.exp(-((f1 - .16 * h) / (.15 * h)) ** 2) * (f1 > 0), 0, 1) * np.clip(-gyy, 0, 1)
    a = ssm(0, 3.0, f1)
    col = ramp(heat, GO_)
    out = np.exp(-(f1 / (h * .021)) ** 2)
    col = col * (1 - .74 * out[..., None]) + np.array([9., 5., 3.]) * (.74 * out[..., None])
    # duong mon nuoc XANH NHAT: vet sang vien day than + dai bam duoi day, tan dan xuong duoi
    d = V - Kk
    nw = nz(u * 26., V / 15., seed + 9, 3, .5)
    uw = ssm(0., .06, u) * ssm(1., .94, u)
    line = np.exp(-((d + 2.5) / 3.2) ** 2)
    band = ssm(-1., 5., d) * ssm(34., 8., d) * (.55 + .90 * (nw - .5))
    sk = np.abs(np.gradient(Kk, axis=1))            # doc day than: chi hien o doan day nam ngang (co nuoc)
    fade = np.exp(-(sk / .34) ** 2)
    Aw = np.clip((.90 * line + .50 * band) * uw * fade, 0, 1)
    Cw = .60 + .44 * (nw - .5) + .20 * line
    wcol = ramp(Cw, WL_)
    col = wcol * Aw[..., None] + col * a[..., None] * (1 - Aw[..., None])
    a = Aw + a * (1 - Aw)
    return np.dstack([col, a]).astype(np.float32)


THUYEN = thuyen_ngang()
TH_X0, TH_Y0 = 65, 616          # goc dat sprite trong trang (px); day thuyen van o y~874 nhu cu
TH_BOW = (TH_X0 + THUYEN.shape[1] - 4, TH_Y0 + int(round(float(THGY[-1]) * HP)))   # dinh mui (cao)
TH_STERN = (TH_X0 + 3, TH_Y0 + int(round(float(THGY[0]) * HP)))                    # mep duoi (thap)
TH_KEEL_Y = TH_Y0 + int(round(float(THKY.max()) * HP))


def la_goc(seed, L=84, W=40):
    """mot chiec la xanh: cuong o goc trai, nhon o ngon, song la sang, ganc cot, mep rang, vien muc"""
    z = np.random.RandomState(seed)
    y, x = np.mgrid[0:W, 0:L].astype(np.float32)
    u = (x + .5) / L
    py = ((y + .5) - W * .5) / W
    bend = z.uniform(-.10, .10)
    py = py - bend * (np.sin(u * np.pi) - .45)
    prof = (u ** .42) * ((1 - u) ** .72); prof = prof / prof.max() * .45
    d = np.abs(py); f = d / np.maximum(prof, 1e-3)
    nn = nz(u * 6., py * 3., seed, 3, .5)
    rib = np.exp(-(d / (prof * .17 + 1e-3)) ** 2)
    g = u * 6.2 - f * 1.25
    vein = np.exp(-((g - np.round(g)) / .085) ** 2) * (f < .93)
    g2 = u * 12. - f * 2.2
    vein2 = np.exp(-((g2 - np.round(g2)) / .09) ** 2) * (f < .80) * .45
    val = .34 + .30 * rib + .20 * vein + .10 * vein2 - .28 * f + .13 * (py < 0) + .16 * (nn - .5)
    val = val - .32 * np.exp(-((1 - f) / .085) ** 2)
    a = ssm(0., .09, (1 - f) + .22 * (nn - .5)) * ssm(0., .05, u) * ssm(1., .95, u)
    col = ramp(val, LA_)
    return np.dstack([col * a[..., None], a]).astype(np.float32)


LAS = [la_goc(i, int(round(L * 1.4)), int(round(W * 1.4))) for i, (L, W) in enumerate(
    [(86, 40), (70, 33), (58, 27), (74, 34), (62, 29), (50, 23), (80, 37), (54, 25)])]


def dan_anh(F, g, x, y, ang, k=1.0):
    h, w = g.shape[:2]
    c, s = math.cos(ang), math.sin(ang)
    X, Y = (x + B) * K, (y + B) * K
    cx, cy = w / 2., h / 2.
    cor = np.array([[-cx, -cy], [cx, -cy], [cx, cy], [-cx, cy]]) @ np.array([[c, s], [-s, c]]) + np.array([X, Y])
    x0 = max(0, int(np.floor(cor[:, 0].min()))); x1 = min(W_, int(np.ceil(cor[:, 0].max())) + 1)
    y0 = max(0, int(np.floor(cor[:, 1].min()))); y1 = min(H_, int(np.ceil(cor[:, 1].max())) + 1)
    if x1 - x0 < 2 or y1 - y0 < 2:
        return
    M = np.array([[c, -s, 0.], [s, c, 0.]], np.float32)
    M[0, 2] = X - c * cx + s * cy - x0
    M[1, 2] = Y - s * cx - c * cy - y0
    p = cv2.warpAffine(g, M, (x1 - x0, y1 - y0), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
    F.dat(p, y0, x0, k)


# ---------------------------------------------------------------- not song (khong xoay)
RS = np.random.RandomState(20261228)
ST = []
for j in range(112):
    co = 0 if j < 9 else 1 if j < 44 else 2
    w0 = (RS.uniform(25, 38), RS.uniform(9, 17), RS.uniform(2.6, 6.2))[co]
    ST.append(dict(v=float(RS.rand() ** 1.0 * .99), off=float(RS.uniform(-.80, .78) * (1 - w0 / 74.)),
                   w=float(w0), dl=float(min(.55, ((2.0 + RS.rand() * 1.6) * w0 + 16) / 126.)),
                   ink=bool(RS.rand() < .2), s=int(RS.randint(1, 90)), cv=float(RS.uniform(-.14, .08))))


def net_song2(F, b, no=0., k0=1.):
    """net tren than song: diem tinh bang bpos(b, v, 0.0), KHONG cong 2*pi*p"""
    for d in sorted(ST, key=lambda q: -q['w']):
        v = min(d['v'], .97)
        aa0, _ = bpos(b, v, 0.)
        s0 = math.sin(float(aa0))
        front = s0 > 0
        k = k0 * (.50 + .50 * float(ssm(-.34, .22, s0)))
        if k < .05:
            continue
        pts = []
        for t in (0, .33, .66, 1):
            vv = min(max(v + (t - .5) * d['dl'] / b['span'], 0.), .995)
            aa, rr = bpos(b, vv, 0.)
            rr = float(rr) + d['off'] * float(bhw(b, vv)) + 38 * no
            pts.append((CX + rr * math.cos(aa), CY - rr * math.sin(aa)))
        cols = MUC_ if d['ink'] else (SANG if front else TOI_)
        net(F, pts, d['w'] * (1 - .3 * no), d['s'], cols=cols, pw=(.88, .78), fray=1.05, slit=.30, rim=.40,
            dim=(0. if front else .12) + d['cv'], both=1 if d['w'] < 20 else 0, side=-1,
            k=k * (.95 if front else .80), er=min(.96, no * 1.05))


def than1(F, b, no=0., a0=.95):
    """ganh song: khoi dac co chuyen sac (numpy -> tomau), mot lop, khong cat theo sin(goc)"""
    Fb, q, u = band_fields(b, 0.0, no)
    n1 = nz(u * 5.5, q * 1.6, 3, 4, .55)
    n2 = nz(u * 14., q * 4.2, 7, 3, .5)
    Fb = Fb + ((n1 - .5) * 9. + (n2 - .5) * 3.5) * K * (1 - .5 * no)
    C = .30 + .38 * np.clip((q + 1.) / 2., 0, 1) + .24 * (n1 - .5) + .14 * (n2 - .5) - b.get('dim', 0.)
    C = C - .10 * np.clip(-q, 0, 1)
    C = C + .22 * np.exp(-((u - .05) / .14) ** 2) * (.4 + .6 * np.clip(q + .2, 0, 1))     # mao sang
    C = C + .16 * np.exp(-((u - .24) / .22) ** 2) * np.clip((q - .1) / .8, 0, 1)
    F.dat(tomau(C, Fb, a0 * b['k'] * (1 - .25 * no) + 0. * n2, n2, TH, SANG, .55), 0, 0, 1.)
    return Fb


def bong_bot(F, x, y, rx, ry, k=1., seed=41, cols=BOT_):
    """mang bot: dam co chuyen sac, vo thanh tung cum (khong phai mot cuc trang dac)"""
    if k <= .02:
        return
    n = nz(GX / 12., GY / 12., seed, 4, .55); n2 = nz(GX / 5.5, GY / 5.5, seed + 3, 3, .5)
    r = np.hypot((GX - x) / max(rx, 1.), (GY - y) / max(ry, 1.))
    ff = 1. - r + .78 * (n - .5) - .46 * (n2 - .5)
    A = np.clip(ssm(-.06, .20, ff), 0, 1) * k * ssm(.28, .70, .55 * n2 + .45 * n)
    C = .58 + .30 * (n - .5) + .22 * (n2 - .5) + .10 * np.clip(1 - r, 0, 1)
    F.dat(tomau(C, ff * 36. + 8., A, n2, TH_W, cols, .55), 0, 0, 1.)


def mua_bot(F, x, y, r, k=1., seed=3, cols=BOT_):
    """dau nhon cot nuoc: dam bot tron mem (nhoe), tan dan o ven, co nhieu xoay"""
    if k <= .02 or r <= .5:
        return
    n = nz(GX / 7., GY / 7., seed, 3, .5)
    rr = np.hypot((GX - x) / max(r, 1.), (GY - y) / max(r * .9, 1.)) - .34 * (n - .5)
    ff = 1. - rr
    A = ssm(-.55, .42, ff) * k
    C = .86 + .30 * (n - .5) + .10 * np.clip(ff, 0, 1)
    F.dat(tomau(C, ff * 26. + 3., A, n, TH_W, cols, .55), 0, 0, 1.)


def mu_bot(F, b, foam, t=0., seed=21):
    """mao bot bam mat ngoai dinh song (theo truc band) + ngon bot quat ra phia truoc; foam 0..1"""
    if foam <= .02:
        return
    no = .30 * foam
    Fb, q, u = band_fields(b, 0.0, no)
    n = nz(u * 10., q * 3.6, seed, 4, .55)
    n2 = nz(u * 26., q * 9., seed + 6, 3, .5)
    top = ssm(.28, .64, q + .45 * (n - .5)) * ssm(.32 + .16 * foam, .05, u + .18 * (n2 - .5))
    A = top * ssm(.06, .46, foam + .55 * (n - .5) - .25 * (n2 - .5)) * ssm(0., 7., Fb)
    C = .58 + .28 * (n - .5) + .20 * (n2 - .5) + .14 * np.clip(q, 0, 1)
    F.dat(tomau(C, Fb + 2. * K, np.clip(A, 0, 1) * .88, n2, TH_W, BOT_, .55), 0, 0, 1.)
    # ngon bot: vai net bot to quat ra tu mao, cuon xuong theo chieu do
    if foam > .18:
        R = np.random.RandomState(seed + 3)
        for j in range(4):
            v = .022 + .030 * j + R.uniform(-.008, .008)
            aa, rr = bpos(b, v, 0.)
            hh = float(bhw(b, v)) * (.35 + .65 * foam)
            sx = CX + (float(rr) + .55 * hh) * math.cos(float(aa))
            sy = CY - (float(rr) + .55 * hh) * math.sin(float(aa))
            L = (24 + 36 * foam) * (.55 + .95 * R.rand())
            dr = R.uniform(-.45, .30)
            pts = [(sx, sy), (sx + .32 * L, sy + (.20 + dr * .6) * L),
                   (sx + .66 * L, sy + (.52 + dr) * L), (sx + .92 * L, sy + (.92 + dr * 1.6) * L)]
            net(F, pts, 7 + 7 * foam, seed + 40 + j, cols=BOT_, pw=(1.05, 1.6), fray=1.15, slit=.16,
                rim=.5, dim=-.02, both=0, side=-1, k=.78, er=float(ssm(.72, 1.0, foam)) * .85 + .15)


def nut(F, x0, y0, t, n=34, seed=5, v=(130., 330.), ang=(-130., -50.), life=(.40, .90),
        size=(6., 15.), b0=(.0, .5), g=430., cols=('#8fc0c8', '#f6fbf8')):
    """giot nuoc ban len theo quy dao cong (nhanh dan vao roi): moi giot co tuoi rieng"""
    R = np.random.RandomState(seed); L = []
    for j in range(n):
        b = R.uniform(*b0); lf = R.uniform(*life); a = math.radians(R.uniform(*ang))
        s = R.uniform(*v); z = R.uniform(0, 1)
        q = t - b
        if q <= 0 or q >= lf:
            continue
        xx = x0 + math.cos(a) * s * q; yy = y0 + math.sin(a) * s * q + .5 * g * q * q
        vx = math.cos(a) * s; vy = math.sin(a) * s + g * q
        uu = q / lf
        L.append((xx, yy, math.atan2(vy, vx), size[0] + (size[1] - size[0]) * uu + 3, max(1.1, (1.6 + 2.4 * z) * (1 - uu) ** .55)))
    if L:
        giot(F, L, cols=cols)


def la_bay(F, x0, y0, t, n=12, seed=11, spread=230., up=250., grav=190., spin=4.5,
           b0=(-.15, .40), life=(.55, 1.0), sc=(.50, .95), k0=.95):
    """la xanh ban ra: moi chiec mot quy dao + xoay, mong dan ve cuoi"""
    R = np.random.RandomState(seed)
    for j in range(n):
        b = R.uniform(*b0); lf = R.uniform(*life); a = math.radians(R.uniform(-165, -15))
        s = R.uniform(.35, 1.1); sg = 1 if R.rand() < .5 else -1; z = R.uniform(); r0 = R.uniform(-.5, .5)
        q = t - b
        if q <= 0 or q >= lf:
            continue
        uu = q / lf
        x = x0 + math.cos(a) * spread * s * q + 26 * sg * uu
        y = y0 + math.sin(a) * up * s * q + grav * q * q
        if abs(x - x0) > 200 or abs(y - y0) > 260:
            continue
        th = a * .6 + r0 + sg * spin * q * 2.0
        g = LAS[int(z * 7) % len(LAS)]
        s_ = (sc[0] + (sc[1] - sc[0]) * z) * (.85 + .2 * ssm(0., .3, q))
        if abs(s_ - 1) > .04:
            g = cv2.resize(g, None, fx=s_, fy=s_, interpolation=cv2.INTER_AREA)
        dan_anh(F, g, x, y, th, k=k0 * min(1., q * 9.) * (1 - uu) ** .55)


def mat_nuoc(F, yw=724., k=1.):
    """mat nuoc ngang: dai sam chan song, mep tren sang + bot vun, cang xuong duoi cang loang"""
    if k <= .02:
        return
    n = nz(GX / 30., GY / 16., 77, 4, .55); n2 = nz(GX / 10., GY / 10., 79, 3, .5)
    top = yw + 7 * np.sin(GX / 74. + .4) + 5 * (n - .5)
    ff = GY - top
    A = ssm(-2.5, 6.0, ff + 3 * (n2 - .5)) * (1 - .40 * ssm(16., 96., ff))
    C = .26 + .16 * (n - .5) + .12 * (n2 - .5) - .12 * ssm(0., 70., ff)
    C = C + .34 * np.exp(-(np.maximum(ff, 0) / 6.5) ** 2)
    F.dat(tomau(C, ff * 26. + 14., A * .93 * k, n2, TH, SANG, .55), 0, 0, 1.)
    # bot vun dua tren mep nuoc
    A2 = np.exp(-((ff - 1.5) / 7.) ** 2) * ssm(.40, .78, n2) * (1 - .35 * ssm(70., 96., GX - 20.))
    F.dat(tomau(.80 + .26 * (n - .5), ff * 30., A2 * .55 * k, n2, TH_W, BOT_, .55), 0, 0, 1.)


# ---------------------------------------------------------------- clip 1: SONG dang roi do vo
def song_b(t):
    t1 = float(ssm(0., .72, t)); t2 = float(ssm(.54, 1., t)); t3 = float(ssm(.72, 1., t))
    hk = .30 + .12 * t1 + 1.10 * t2
    b = dict(BANDS[0])
    b.update(rh=84 + 44 * t1 - 30 * t3,
             rt=130 + 46 * t1 + 12 * t2 - 18 * t3,
             hw=33 + 15 * t1 - 11 * t3,
             hook=hk,
             curl=4 + 8 * t1 + 36 * t2,
             span=2.32 + .30 * t1 - .16 * t3,
             ph=PH - .12 * t1 + .10 * t2,
             bul=.26 + .14 * t3, k=1. - .12 * t3, dim=0.)
    b2 = dict(b)
    b2.update(ph=b['ph'] + .52, span=b['span'] * .82, rh=b['rh'] * .78, rt=b['rt'] * .80, hw=b['hw'] * .52,
              k=.62, dim=.16, hook=hk * .62, curl=b['curl'] * .75, bul=.14)
    return b, b2, t3


def song_frame(t):
    b, b2, foam = song_b(t)
    no = .30 * foam
    F = Khung()
    Bf = than1(F, b2, no)
    than1(F, b, no)
    net_song2(F, b2, no, k0=.60)
    net_song2(F, b, no, k0=1.)
    mat_nuoc(F, 700.)
    mu_bot(F, b, foam, t)
    if foam > .16:
        at, rr = bpos(b, .02, 0.)
        lx = CX + float(rr) * math.cos(float(at)); ly = CY - float(rr) * math.sin(float(at))
        nut(F, lx, ly + 4, t, n=26, seed=9, v=(90., 250.), ang=(-175., -25.), life=(.30, .55),
            size=(5., 12.), b0=(.68, .82), g=520.)
    return F

# ---------------------------------------------------------------- clip 2: THUYEN nhin ngang
def thuyen_frame(t):
    F = Khung()
    dy = 2.0 * math.sin(2 * math.pi * t)                 # nhun +/- 2 px
    F.dat(THUYEN, TH_Y0 + int(round(dy)), TH_X0)
    # moi thuyen: net cong vuong len o mui (phai) va duoi (trai), ve trong toa do diem CSS
    def lp(px, py):
        return (px / K - B, (py + dy) / K - B)
    bx, by = TH_BOW                                          # dinh mui (muong vot len)
    net(F, [lp(bx, by), lp(bx + 8, by - 15), lp(bx + 5, by - 29), lp(bx - 8, by - 37)], 15, 61, cols=GO_,
        pw=(1.2, .38), fray=1.0, slit=.22, rim=.5, dim=-.02, both=0, side=-1, k=.95)
    sx, sy = TH_STERN                                         # duoi thap: vet cong ngan
    net(F, [lp(sx, sy), lp(sx - 7, sy - 10), lp(sx - 5, sy - 21)], 11, 63, cols=GO_,
        pw=(1.2, .38), fray=1.0, slit=.22, rim=.5, dim=-.02, both=0, side=-1, k=.92)
    # vet bot mui nuoc duoi chan thuyen (hai doan ngan, khong phai mang lon)
    for j, (u0, u1, kk) in enumerate([(.26, .48, .78), (.56, .78, .72)]):
        xa = TH_X0 + u0 * THUYEN.shape[1]; xb = TH_X0 + u1 * THUYEN.shape[1]
        ya = TH_KEEL_Y - 8 + dy
        net(F, [lp(xa, ya + 5), lp((xa + xb) / 2, ya - 4), lp(xb, ya + 5)], 8, 71 + j, cols=BOT_,
            pw=(.85, .85), fray=1.0, slit=.18, rim=.45, dim=-.04, both=0, side=-1, k=kk)
    return F


# ---------------------------------------------------------------- clip 3: NUOC TUNG + LA BAN RA
def vo_frame(t):
    F = Khung()
    x0, y0 = CX - 6., 616.
    g0 = float(ssm(0., .30, t)); g1 = float(ssm(.62, 1., t))
    bong_bot(F, x0, y0 + 6, 52 + 78 * g0, 16 + 20 * g0, k=.50 + .48 * g0 - .30 * g1, seed=41)
    R = np.random.RandomState(23)
    for j in range(4):
        s = (j - 1.5) / 1.5
        hh = (52 + 82 * R.rand()) * (.55 + .65 * g0)
        wd = 8.0 + 4.5 * R.rand()                      # cot nuoc mang, khong phai luoi co
        px0 = x0 + s * 22
        sgn = 1. if s >= 0 else -1.
        ln = s * (16 + 16 * R.rand()) + sgn * 8 * R.rand()
        wv = sgn * (12 + 10 * R.rand())
        pts = [(px0, y0), (px0 + ln * .30 + wv * .18, y0 - hh * .30),
               (px0 + ln * .80, y0 - hh * .56), (px0 + ln * 1.18 + wv * .60, y0 - hh * .78),
               (px0 + ln * 1.34 + wv, y0 - hh * .93 + 6 + 8 * R.rand())]      # dau ngua ra roi chuc xuong
        er = min(.95, float(ssm(.28, 1., t)) * (.55 + .45 * R.rand()))
        net(F, pts, wd, 70 + j, cols=BOT_, pw=(1.30, 2.10), fray=.95, slit=.10, rim=.62, dim=-.10,
            both=1, side=-1, k=.95 * (1 - .28 * er), er=er)
        tx, ty = pts[-1]
        mua_bot(F, tx + wv * .25, ty - 4, (5.5 + 4 * R.rand()) * (.80 + .30 * g0),
                k=(.40 + .22 * R.rand()) * (.50 + .50 * g0), seed=90 + j)
        drops = []
        for q in range(4):
            dk = R.uniform(.5, 16)
            drops.append((tx + R.uniform(-.9, .9) * dk, ty - dk * R.uniform(.35, 1.25),
                          math.radians(R.uniform(62, 118)), R.uniform(4.0, 10.0), R.uniform(1.5, 2.9)))
        giot(F, drops, cols=('#9ecbd0', '#f4fbf9'))
    nut(F, x0, y0 - 16, t, n=36, seed=5, v=(150., 400.), ang=(-128., -52.), life=(.40, .92),
        size=(6., 17.), b0=(-.05, .40), g=470.)
    nut(F, x0, y0 - 6, t, n=16, seed=15, v=(60., 190.), ang=(-150., -30.), life=(.30, .60),
        size=(4., 10.), b0=(-.02, .35), g=380., cols=('#6fa9b4', '#dff1ef'))
    la_bay(F, x0 + 8, y0 - 34, t, n=12, seed=11, spread=250., up=270., grav=200., spin=5.0,
           b0=(-.10, .34), life=(.55, 1.0), sc=(.52, .98))
    return F


# ---------------------------------------------------------------- clip 4: LA rai du am
def la_frame(t):
    F = Khung()
    la_bay(F, CX - 4, 604., t, n=6, seed=31, spread=92., up=64., grav=42., spin=1.5,
           b0=(-.45, .05), life=(1.5, 2.2), sc=(.55, .92), k0=.88)
    la_bay(F, CX + 6, 626., t, n=3, seed=37, spread=60., up=40., grav=30., spin=1.1,
           b0=(-.55, -.10), life=(1.5, 2.4), sc=(.45, .70), k0=.80)
    return F


# ---------------------------------------------------------------- ghep
def cat(F):
    return sach(F.ra()[Y0:Y1, X0:X1], mep=12)


def comp(a):
    k = a[..., 3:] / 255.
    return (a[..., :3] * k + np.array([18, 14, 22]) * (1 - k)).astype(np.uint8)


if __name__ == '__main__':
    RA = sys.argv[1] if len(sys.argv) > 1 else '.'; os.makedirs(RA, exist_ok=True)
    CL = [('song', song_frame, 12), ('thuyen', thuyen_frame, 8), ('vo', vo_frame, 9), ('la', la_frame, 4)]
    out = {}
    for key, fn, n in CL:
        fr = []
        for i in range(n):
            a = cat(fn(i / (n - 1) if n > 1 else 0.))
            mep = int((a[0, :, 3] > 8).sum() + (a[-1, :, 3] > 8).sum() + (a[:, 0, 3] > 8).sum() + (a[:, -1, 3] > 8).sum())
            fr.append(a)
        out[key] = np.stack(fr)
        print(key, out[key].shape, out[key].dtype, 'cham mep', mep)
    np.savez_compressed(os.path.join(RA, 'vat.npz'), **out)
    rows = []
    pick = {'song': [0, 4, 7, 9, 11], 'thuyen': [0, 3, 6], 'vo': [1, 3, 5, 8], 'la': [0, 2, 3]}
    for key, _, n in CL:
        rr = [out[key][min(i, n - 1)] for i in pick[key]]
        row = np.hstack([cv2.resize(comp(a), None, fx=.46, fy=.46, interpolation=cv2.INTER_AREA) for a in rr])
        rows.append(row)
    wmax = max(r.shape[1] for r in rows)
    rows = [np.pad(r, ((0, 0), (0, wmax - r.shape[1]), (0, 0)), constant_values=18) for r in rows]
    Image.fromarray(np.vstack(rows)).save(os.path.join(RA, 'thu2.jpg'), quality=88)
    print('thu2', os.path.join(RA, 'thu2.jpg'))
