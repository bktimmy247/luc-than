import glob, json, os
rows = []
for p in sorted(glob.glob("assets/characters/*/presentation.json")):
    slug = os.path.basename(os.path.dirname(p))
    pres = json.load(open(p, encoding="utf-8"))
    mp = os.path.join(os.path.dirname(p), "runtime-meta.json")
    body = foot = None
    if os.path.exists(mp):
        meta = json.load(open(mp, encoding="utf-8"))
        clips = meta.get("clips") or meta
        idle = clips.get("idle") if isinstance(clips, dict) else None
        if isinstance(idle, dict):
            body = idle.get("body")
            foot = idle.get("foot") or (idle.get("pivot") or {}).get("y") if isinstance(idle.get("pivot"), dict) else idle.get("foot")
    pc = (pres.get("clips") or {}).get("idle") or {}
    rows.append((slug, pres.get("referenceBodyHeight"), body, pc.get("bodyHeight"),
                 pres.get("battleScale"), pres.get("registration")))
print(f"{'slug':24s} {'ref':>6s} {'metaBody':>8s} {'presBody':>8s} {'bScale':>6s} {'reg':<12s} dRef")
for r in rows:
    d = ""
    if isinstance(r[2], (int, float)) and isinstance(r[1], (int, float)):
        d = f"{r[1] - r[2]:+.1f}"
    print(f"{r[0]:24s} {str(r[1]):>6s} {str(r[2]):>8s} {str(r[3]):>8s} {str(r[4]):>6s} {str(r[5]):<12s} {d}")
