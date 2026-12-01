"""Body/head metric per hero idle: ignores thin accessories (weapons, spikes, wisps)
above the head. For every idle frame, the body top is the first row whose alpha run is
at least 30% of the widest row (shoulders), so a raised pole or a wisp does not inflate
the measured stature. Height is measured from the declared foot line.

Usage: python scripts/hero-body-metric.py [--json out.json]
"""
import glob, json, os, sys
import numpy as np
from PIL import Image

FRACTION = 0.30
_cache = {}


def load(p):
    if p not in _cache:
        if len(_cache) > 4:
            _cache.clear()
        _cache[p] = np.asarray(Image.open(p).convert("RGBA"))[:, :, 3]
    return _cache[p]


def idle_jobs(d):
    mp = os.path.join(d, "runtime-meta.json")
    if not os.path.exists(mp):
        return
    meta = json.load(open(mp, encoding="utf-8"))
    clips = meta.get("clips") or {}
    idle = clips.get("idle")
    if isinstance(idle, dict) and idle.get("pages"):
        cw, ch = int(idle["cellW"]), int(idle["cellH"])
        foot = float(idle.get("foot") or ch)
        for p in idle["pages"]:
            yield os.path.join(d, p["file"]), cw, ch, int(p["cols"]), int(p["frames"]), foot
    det = meta.get("detail")
    if det:
        yield os.path.join(d, det["file"]), int(det["cellW"]), int(det["cellH"]), int(det["cols"]), int(det["frames"]), None


def metric(d, fraction=FRACTION):
    heights, fulls = [], []
    for path, cw, ch, cols, frames, foot in idle_jobs(d):
        if not os.path.exists(path):
            continue
        a = load(path)
        for i in range(min(frames, 30)):
            x0, y0 = (i % cols) * cw, (i // cols) * ch
            cell = a[y0:y0 + ch, x0:x0 + cw]
            m = cell > 8
            rows = np.where(m.any(1))[0]
            if len(rows) < 4:
                continue
            widths = m.sum(1)
            maxw = int(widths.max())
            thr = max(3, fraction * maxw)
            top = None
            for y in rows:
                if widths[y] >= thr and widths[y:y + 5].min() >= thr * 0.8:
                    top = y
                    break
            if top is None:
                top = rows[0]
            f = foot if foot is not None else (rows[-1] + 1)
            sc = 1.0 if foot is not None else (207.0 / max(1, ch))
            heights.append((f - top) * sc)
            fulls.append((rows[-1] + 1 - rows[0]) * sc)
    if not heights:
        return None
    return dict(body30=float(np.median(heights)), body30_p10=float(np.percentile(heights, 10)),
                body30_p90=float(np.percentile(heights, 90)), full=float(np.median(fulls)))


def main():
    out = {}
    for p in sorted(glob.glob("assets/characters/*/presentation.json")):
        slug = os.path.basename(os.path.dirname(p))
        m = metric(os.path.dirname(p))
        if not m:
            continue
        pres = json.load(open(p, encoding="utf-8"))
        ref = float(pres["referenceBodyHeight"])
        m.update(ref=ref, ratio=round(m["body30"] / ref, 4), battleScale=float(pres.get("battleScale") or 1))
        out[slug] = m
    json.dump(out, open(sys.argv[1] if len(sys.argv) > 1 else "body-metric.json", "w", encoding="utf-8"), indent=1)
    target = out["hoa-tinh-lan"]["ratio"]
    for slug, m in sorted(out.items(), key=lambda kv: kv[1]["ratio"]):
        print(f"{slug:24s} ref={m['ref']:6.1f} body30={m['body30']:6.1f} full={m['full']:6.1f} "
              f"r30={m['ratio']:.3f} x={m['ratio'] / target:.3f} bs={m['battleScale']}")


if __name__ == "__main__":
    main()
