"""Propagate the pack manifest's owner-approved idle seam exception into the idle state metadata.

`pack-idle-fixed-loop.py` packs a single state on its own, so it writes the default (unapproved) seamOverride block.
The pack it goes back into carries the exception the owner approved on 2026-10-23 (IoU floor 0.85), and
`validate_package.py` requires the two blocks to match exactly. Nothing else in the metadata changes.
"""
import json, sys
from pathlib import Path

pack = Path(sys.argv[1])
pm = json.loads((pack / "PACK-MANIFEST.json").read_text(encoding="utf-8-sig"))
override = (pm.get("rules") or {}).get("idleSeamOverride")
if not override:
    sys.exit("manifest has no rules.idleSeamOverride")
md_path = pack / "idle" / "metadata.json"
md = json.loads(md_path.read_text(encoding="utf-8-sig"))
loop = md.setdefault("loop", {})
before = dict(loop.get("seamOverride") or {})
loop["seamOverride"] = {
    "ownerApproved": bool(override.get("ownerApproved")),
    "minimumIoU": float(override.get("minimumIoU")),
    "reason": override.get("reason") or "",
}
loop["minimumAlphaSilhouetteIoU"] = float(override.get("minimumIoU"))
md_path.write_text(json.dumps(md, indent=2, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")
print(json.dumps({"before": before, "after": loop["seamOverride"], "iou": loop.get("alphaSilhouetteIoUStartEnd")}, ensure_ascii=False))
