"""Inventory of the batch: per hero, which labelled clips exist, their resolution, and whether a brief exists."""
import json, subprocess, sys
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8")
sys.path.insert(0, str(Path(__file__).parent))

PACKS, BRIEFS = Path(r"C:\lt\packs"), Path(r"C:\lt\briefs")
NEED = ["idle", "run", "fall-die", "hit", "atk", "ultimate", "vfx-basic", "vfx-ultimate"]
RULES = [("vfx-ultimate", ("vfx-ult", "vfxult", "vfx_ult", "vfx-sfx-ult")), ("vfx-basic", ("vfx-atk", "vfxatk", "vfx_atk")),
         ("idle", ("idle",)), ("run", ("run",)), ("fall-die", ("die", "fall")), ("hit", ("hit",)), ("atk", ("atk",)), ("ultimate", ("ult",))]

def label(stem):
    s = stem.lower()
    for lab, keys in RULES:
        for k in keys:
            if s.endswith("-" + k) or s.endswith("-" + k + "imate") or s.startswith(k) or ("-" + k) in s[-12:]:
                return lab
    return None

def res(p):
    try:
        o = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height",
                            "-of", "csv=p=0", str(p)], capture_output=True, text=True, timeout=30).stdout.strip()
        return o.replace(",", "x")
    except Exception:
        return "?"

rows = []
for brief in sorted(BRIEFS.glob("*.json")):
    slug = brief.stem
    clips = PACKS / slug / "clips"
    found = {}
    for f in sorted(clips.glob("*.mp4")) if clips.exists() else []:
        lab = label(f.stem)
        if lab and lab not in found:
            found[lab] = f
    missing = [n for n in NEED if n not in found]
    resolutions = sorted({res(p) for p in found.values()})
    rows.append({"slug": slug, "clips": len(found), "missing": missing, "res": resolutions})
for r in rows:
    print(f"{r['slug']:24s} clips={r['clips']} res={','.join(r['res']) or '-':18s} missing={','.join(r['missing']) or '-'}")
Path(r"C:\lt\packs\_qa\batch-inventory.json").write_text(json.dumps(rows, ensure_ascii=False, indent=1), encoding="utf-8")
