import json
from pathlib import Path
p = Path(r"C:\lt\wt-bach-ho-lunge\assets\characters\bach-ho-sat-than\hero.json")
d = json.loads(p.read_text(encoding="utf-8"))
u = d["battle"]["actions"]["ultimate"]
u["release"] = 780
u["hits"] = [1860]
u["vfxEnd"] = 3660
u["recovery"] = 3660
u["area"]["shake"] = 3
# Opt-in natural lunge-and-bite (owner 12/12/2026). Only bach-ho declares mode:"pounce".
u["lunge"] = {
    "mode": "pounce",
    "dashMs": 360,
    "distanceBodies": 0.5,
    "ghosts": 4,
    "ghostMs": 420,
    "ghostTint": "#e8d9b0",
    "stretch": 0.12,
    "cameraPush": 3,
    "biteHoldMs": 600,
    "returnMs": 380,
}
with open(p, "w", encoding="utf-8", newline="\n") as f:
    json.dump(d, f, ensure_ascii=False, indent=2)
    f.write("\n")
print("hero.json updated")