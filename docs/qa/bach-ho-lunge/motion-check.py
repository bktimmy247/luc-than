import numpy as np, os
from PIL import Image
W = r'C:\Users\Admin\aicoworker\openclaw\workspace-main'
# Battle band only (drop top HUD / bottom bar). The bach-ho body is near-white/cream.
for n in ['anticipation.jpg', 'mid-dash.jpg', 'bite.jpg', 'recovery.jpg']:
    a = np.asarray(Image.open(os.path.join(W, n)).convert('RGB')).astype(float)
    band = a[170:640, :, :]
    nearwhite = band.min(2) > 165
    ys, xs = np.where(nearwhite)
    if len(xs):
        # leftmost dense cluster = the player-side tiger (exclude far-right enemy column x>820)
        m = xs < 820
        cx = float(xs[m].mean()) if m.any() else -1
        # hero x = centroid of the left half of near-white mass
        left = xs < 560
        print(f'{n:18s} nearwhite_px={len(xs):6d} left_cluster_cx={round(float(xs[left].mean()),1) if left.any() else -1:7} all_cx={round(float(xs.mean()),1)}')
    else:
        print(n, 'no near-white')
# motion magnitude between consecutive beats in the player lane
def lane(n):
    a = np.asarray(Image.open(os.path.join(W, n)).convert('RGB')).astype(float)[170:640, 0:820, :]
    return (a.min(2) > 165)
A, M, B, R = lane('anticipation.jpg'), lane('mid-dash.jpg'), lane('bite.jpg'), lane('recovery.jpg')
print('changed_px anticipation->mid-dash:', int((A != M).sum()), ' mid-dash->bite:', int((M != B).sum()))