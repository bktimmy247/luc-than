#!/usr/bin/env python3
"""Measure how each hero's idle moves and tune src/runtime/idle-sway.js (owner 22/12/2026: every hero idles on bé An's rhythm).

Input: a folder of sheets, one per hero, 60 evenly spaced samples of one 2833 ms loop in 320 px cells (10 per row), drawn by
the real drawUnit with the body 200 px tall and the soles at y=270, plus meta-*.json {hero:{src,team,ph}} (ph = where on the
hero's own loop sample 0 sits). Prints % of body height moved by hips and head; with --tune writes the TUNE table.
Usage: measure-idle-sway.py <sheets> [--tune]   (needs numpy, opencv-python-headless)
"""
import glob, json, os, re, sys
from concurrent.futures import ProcessPoolExecutor
import cv2, numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
C, G, N, BODY, FOOT = 320, 10, 60, 200., 270
HEIGHTS = [.05, .3, .55, .85]
OWN_CLOCK = {'hero_splus_thiet_hac_dao_nhan'}  # flaps its wings three times a loop: faster would look frantic

def trace(path):
    im = cv2.imread(path, cv2.IMREAD_UNCHANGED); cv2.setNumThreads(1)
    f = [im[k // G * C:(k // G + 1) * C, k % G * C:(k % G + 1) * C] for k in range(N)]
    a = [x[..., 3].astype(np.float32) / 255 for x in f]
    g = [np.clip(cv2.cvtColor(x[..., :3], cv2.COLOR_BGR2GRAY) * al + 128 * (1 - al), 0, 255).astype(np.uint8) for x, al in zip(f, a)]
    dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
    m = a[0] > .6; yy, xx = np.mgrid[:C, :C]; u = (FOOT - yy) / BODY; out = np.zeros((N, len(HEIGHTS), 2))
    bands = []
    for h in HEIGHTS:
        q = m & (abs(u - h) < .08)
        if q.sum() > 40: q &= abs(xx - np.median(xx[q])) < .3 * BODY
        bands.append(q)
    for i in range(N):
        fl = dis.calc(g[0], g[i], None)
        for j, q in enumerate(bands):
            if q.sum() > 40: out[i, j] = [np.median(fl[..., 0][q]) / BODY * 100, np.median(fl[..., 1][q]) / BODY * 100]
    return out - out.mean(0)

def main():
    d = sys.argv[1]; meta = {}
    for p in glob.glob(d + '/meta-*.json'): meta.update(json.load(open(p)))
    names = sorted(meta)
    with ProcessPoolExecutor(4) as ex: T = dict(zip(names, ex.map(trace, [f'{d}/{n}.png' for n in names])))
    src = open(ROOT + '/src/runtime/idle-sway.js', encoding='utf8').read()
    nodes = json.loads(re.search(r'NODES=(\[[^\]]*\])', src)[1].replace('[.', '[0.').replace(',.', ',0.'))
    num = re.sub(r'(?<![\d])\.', '0.', re.search(r'PATH=(\[\[.*?\]\]);', src, re.S)[1]); path = np.array(json.loads(num))
    ph = np.arange(N) / N * 2 * np.pi; basis = np.stack([f(k * ph) for k in (1, 2, 3) for f in (np.cos, np.sin)], 1)
    ref = np.stack([np.stack([basis @ np.array([np.interp(h, nodes, path[:, o + j]) for j in range(6)]) for o in (0, 6)], 1) for h in HEIGHTS], 1)
    rows, tune = [], {}
    for n in names:
        t, face = T[n].copy(), -1 if meta[n]['team'] == 'enemy' else 1
        t[..., 0] *= face
        rows.append((n, np.ptp(T[n], axis=0)))
        if n == 'be_an' or meta[n].get('ph') is None: continue
        own = np.roll(t, int(round(meta[n]['ph'] * N)), 0)[:, 2:]; R = ref[:, 2:]   # sample k = phase k/N of the own loop
        best = None
        for s in range(N):
            r = np.roll(R, -s, 0); c = (own * r).sum()
            if best is None or c > best[0]: best = (c, s, r)
        c, s, r = best; own_e, ref_e = (own ** 2).sum(), (R ** 2).sum()
        # strength g so that own + g*path carries as much motion as bé An: g²·ref + 2g·c + own = ref
        disc = c * c - ref_e * (own_e - ref_e); g = (-c + disc ** .5) / ref_e if disc > 0 else 0
        tune[meta[n]['src']] = [round(float(np.clip(g, .35, 1)), 2), round(s / N, 2)]
    for n, p in sorted(rows, key=lambda r: -r[1][3].sum()):
        print(f'{n:24s} feet {p[0][0]:4.1f},{p[0][1]:4.1f}  hips {p[2][0]:4.1f},{p[2][1]:4.1f}  head {p[3][0]:4.1f},{p[3][1]:4.1f}  ', tune.get(meta[n]['src'], ''))
    p = np.array([r[1] for r in rows if r[0] != 'be_an']); print('median of the others      ', np.round(np.median(p, 0).ravel(), 1))
    if '--tune' in sys.argv:
        body = ','.join(f'{k}:[{v[0]:g},{v[1]:g}' + (',1]' if k in OWN_CLOCK else ']') for k, v in sorted(tune.items()))
        open(ROOT + '/src/runtime/idle-sway.js', 'w', encoding='utf8').write(re.sub(r'TUNE=\{.*?\};', lambda _: 'TUNE={' + body + '};', src, flags=re.S))

if __name__ == '__main__': main()
