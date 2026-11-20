"""Pack all six states in ONE packager run (one shared uniform scale) while pinning the idle loop window.

Why: pack-idle-fixed-loop.py packs idle on its own, so `measure_uniform` sees only idle and picks an idle-only
scale (Kinh Ho Yeu 720p: 0.818 vs 0.608 for the full set) -> idle drawn ~1.34x bigger than every other state.
This wrapper runs the normal packager main() over the full manifest and only replaces the idle window chooser,
so the seam fix and the shared scale both hold. Crossfade stays OFF (owner rule 09/11/2026).

  python scripts/hero/pack-six-fixed-idle.py --manifest <manifest.json> --start S --end E
"""
import sys, argparse
ap = argparse.ArgumentParser()
ap.add_argument('--manifest', required=True)
ap.add_argument('--start', type=int, required=True)
ap.add_argument('--end', type=int, required=True)
ap.add_argument('--packager', default=r'C:\Users\Admin\aicoworker\openclaw\skills\kiemthe-animation-packager\scripts')
a = ap.parse_args()
sys.path.insert(0, a.packager)
import package_six_states as K

def fixed_loop(keyed, pts, durs, min_seam_iou=K.IDLE_SEAM_MIN_IOU):
    masks = [K.small_silhouette(keyed[a.start]), K.small_silhouette(keyed[a.end])]
    union = len(masks[0] | masks[1])
    iou = round(len(masks[0] & masks[1]) / union, 4) if union else 0.0
    print(f'[idle] pinned loop {a.start}..{a.end} IoU {iou}; crossfade OFF')
    return a.start, a.end, iou

K.IDLE_SEAM_CROSSFADE = 0
K.choose_idle_loop = fixed_loop
sys.argv = ['package_six_states.py', '--manifest', a.manifest, '--framing', 'uniform']
raise SystemExit(K.main())
