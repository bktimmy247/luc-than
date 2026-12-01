import glob, json, os

with_detail, without = [], []
for p in sorted(glob.glob("assets/characters/*/runtime-meta.json")):
    slug = os.path.basename(os.path.dirname(p))
    m = json.load(open(p, encoding="utf-8"))
    det = m.get("detail")
    idle = (m.get("clips") or {}).get("idle", {}) if isinstance(m.get("clips"), dict) else {}
    row = (slug, det.get("cellW") if det else None, det.get("cellH") if det else None, idle.get("cellW"), idle.get("body"))
    (with_detail if det else without).append(row)
print("with detail", len(with_detail), "without", len(without))
from collections import Counter
print("detail sizes", Counter((r[1], r[2]) for r in with_detail))
print("without detail:", [(r[0], r[3], r[4]) for r in without])
