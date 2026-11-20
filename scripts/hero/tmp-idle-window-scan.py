"""Scan every legal idle window on one clip and score it exactly like the packager does.

Why: the seam gate (`qa-idle-loop-seam.mjs`) compares the wrap against the median step of the PACKED frames and
fails above 1.6x. `pack-idle-fixed-loop.py` only packs one window we hand it, so before packing anything else we
need the score of every window measured with the packager's own metric (keyed frames, gray_step, median step).

  python scripts/hero/tmp-idle-window-scan.py <idle.mp4> [--top 10] [--min-sec 2.4]
"""
import argparse, json, sys, tempfile, statistics
from pathlib import Path
import numpy as np

ap = argparse.ArgumentParser()
ap.add_argument('video')
ap.add_argument('--top', type=int, default=10)
ap.add_argument('--min-sec', type=float, default=2.4)
ap.add_argument('--packager', default=r'C:\Users\Admin\aicoworker\openclaw\skills\kiemthe-animation-packager\scripts')
ap.add_argument('--blender', default=r'C:\Program Files\Blender Foundation\Blender 5.1\blender.exe')
a = ap.parse_args()
sys.path.insert(0, a.packager)
import package_six_states as K

K.IDLE_SEAM_CROSSFADE = 0
ffmpeg, ffprobe = K.find_tool('ffmpeg'), K.find_tool('ffprobe')
SRC = Path(a.video)
with tempfile.TemporaryDirectory(prefix='idle-scan-') as td:
    w = Path(td)
    info = K.probe_video(ffprobe, SRC)
    raw = K.extract_frames(ffmpeg, SRC, w / 'raw', info['frameCount'])
    key = K.sample_key_color(raw)
    keyed = K.key_frames(a.blender, raw, w / 'rgba', key, info['width'], info['height'], 'idle')
    K.scrub_strays(keyed, 'idle')  # mutates the keyed frames in place; returns a stats dict
    ptss = info['pts']
    durs = info['durations']
    grays = [K.small_gray(p) for p in keyed]
    masks = [K.small_silhouette(p) for p in keyed]
    n = K.IDLE_UNIQUE_FRAMES
    total = ptss[-1] + durs[-1]
    max_seconds = min(4.5, total)
    rows = []
    for i in range(len(ptss) - 1):
        for j in range(i + 1, len(ptss)):
            seconds = ptss[j] + durs[j] - ptss[i]
            if seconds < min(a.min_sec, total * 0.6) or seconds > max_seconds:
                continue
            x, y = masks[i], masks[j]
            union = len(x | y)
            iou = len(x & y) / union if union else 0.0
            samples = [i + round(k * (j - i) / (n - 1)) for k in range(n)]
            steps = [K.gray_step(grays[samples[k]], grays[samples[k + 1]]) for k in range(n - 1)]
            typical = statistics.median(steps)
            seam = K.gray_step(grays[samples[-1]], grays[samples[0]])
            ratio = seam / typical if typical > 0.25 else seam / 0.25
            rows.append((round(ratio, 4), round(iou, 4), i, j, round(seconds, 3), round(seam, 3), round(typical, 3)))
    rows.sort(key=lambda r: (r[0], -r[1]))
    print(json.dumps({'frames': len(ptss), 'totalSeconds': round(total, 3), 'top': rows[:a.top]}, ensure_ascii=False))
