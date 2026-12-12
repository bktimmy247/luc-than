"""glare_check - "Đẹp mà không chói" budget check on a folder of frames.

Usage: python glare_check.py <frames_dir> [--csv out.csv] [--max-highlight 11] [--max-mean 200]
       [--max-jump 60] [--min-creature-mean 22] [--creature a:b] [--glob *.png]
Writes per-frame CSV and prints PASS/FAIL. Exit code 0 = PASS, 1 = FAIL.
"""
import argparse, csv, glob, os, sys
import numpy as np
from PIL import Image


def frame_stats(path):
    a = np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    mx, mn = a.max(2), a.min(2)
    luma = a @ np.array([0.299, 0.587, 0.114], np.float32)
    sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1), 0)
    eff = mx > 90  # "effect" pixels = reasonably lit
    white = (mn > 235)
    return dict(mean=float(luma.mean()), highlight=float((mx > 240).mean() * 100),
                white=float(white.mean() * 100), sat_eff=float(sat[eff].mean()) if eff.any() else 0.0,
                full_white=float((luma > 230).mean() * 100))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('frames')
    ap.add_argument('--glob', default='*.png')
    ap.add_argument('--csv')
    ap.add_argument('--max-highlight', type=float, default=11.0, help='% px with max channel >240')
    ap.add_argument('--max-mean', type=float, default=200.0, help='mean luma above this = full-screen flash')
    ap.add_argument('--max-fullwhite', type=float, default=30.0, help='% px luma>230 allowed per frame')
    ap.add_argument('--max-jump', type=float, default=60.0, help='max mean-luma jump between frames (non-flash)')
    ap.add_argument('--max-white', type=float, default=3.0, help='% near-white px (min ch>235) - white only in tiny cores')
    ap.add_argument('--creature', help='frame range a:b (0-based) of creature beats to check mean 22..120')
    ap.add_argument('--min-mean', type=float, default=22.0)
    ap.add_argument('--creature-max-mean', type=float, default=120.0)
    a = ap.parse_args()
    files = sorted(glob.glob(os.path.join(a.frames, a.glob)))
    if not files:
        print('no frames'); sys.exit(2)
    rows = []
    for i, f in enumerate(files):
        s = frame_stats(f); s['frame'] = i; s['file'] = os.path.basename(f)
        s['jump'] = abs(s['mean'] - rows[-1]['mean']) if rows else 0.0
        rows.append(s)
    if a.csv:
        with open(a.csv, 'w', newline='', encoding='utf-8') as fh:
            w = csv.DictWriter(fh, ['frame', 'file', 'mean', 'jump', 'highlight', 'white', 'full_white', 'sat_eff'])
            w.writeheader()
            for r in rows:
                w.writerow({k: (round(v, 3) if isinstance(v, float) else v) for k, v in r.items()})
    fails = []
    hl = max(r['highlight'] for r in rows); mm = max(r['mean'] for r in rows)
    fw = max(r['full_white'] for r in rows); jp = max(r['jump'] for r in rows); wh = max(r['white'] for r in rows)
    if hl > a.max_highlight: fails.append('highlight %.2f%% > %.1f' % (hl, a.max_highlight))
    if mm > a.max_mean: fails.append('full-screen flash: mean %.1f > %.0f' % (mm, a.max_mean))
    if fw > a.max_fullwhite: fails.append('white-out %.1f%% px > %.0f' % (fw, a.max_fullwhite))
    if jp > a.max_jump: fails.append('brightness jump %.1f > %.0f' % (jp, a.max_jump))
    if wh > a.max_white: fails.append('near-white %.2f%% > %.1f (white must stay in tiny cores)' % (wh, a.max_white))
    sat = [r['sat_eff'] for r in rows if r['sat_eff'] > 0]
    sat_m = float(np.mean(sat)) if sat else 0
    warn = []
    if sat and not (0.6 <= sat_m <= 0.9): warn.append('effect saturation %.2f (target ~0.7-0.8)' % sat_m)
    if a.creature:
        s, e = map(int, a.creature.split(':'))
        cm = [r['mean'] for r in rows[s:e + 1]]
        if cm and min(cm) < a.min_mean: fails.append('too dark: creature-beat mean %.1f < %.0f' % (min(cm), a.min_mean))
        if cm and max(cm) > a.creature_max_mean: fails.append('creature-beat mean %.1f > %.0f' % (max(cm), a.creature_max_mean))
        if cm and np.mean(cm) < 30: warn.append('creature beats average %.1f - looks murky (old failure was 23-29)' % np.mean(cm))
    print('frames=%d highlight_max=%.2f%% mean_max=%.1f mean_min=%.1f jump_max=%.1f white_max=%.2f%% sat_eff=%.2f'
          % (len(rows), hl, mm, min(r['mean'] for r in rows), jp, wh, sat_m))
    for w_ in warn: print('WARN', w_)
    if fails:
        for f_ in fails: print('FAIL', f_)
        sys.exit(1)
    print('PASS')


if __name__ == '__main__':
    main()
