"""Add battle.clipVisualScale to Kính Hồ Yêu's hero.json (owner-approved 20/11/2026).

Measured body heights inside the packed cells (idle = 100%): idle 100%, basic 95%, ultimate 87%.
Reference hero Bach Y Van Phong measures 95% on its action states, so the ultimate is the one that sits
below the house norm; 1.08 brings 87% to ~94% without touching the other states.
Runs once: writes only that key, keeps every other field byte-identical in meaning.
"""
import json
from pathlib import Path

p = Path(r"C:\lt\wt-30heroes-720qa\assets\characters\kinh-ho-yeu\hero.json")
hero = json.loads(p.read_text(encoding="utf-8"))
battle = hero.setdefault("battle", {})
before = battle.get("clipVisualScale")
battle["clipVisualScale"] = {"ultimate": 1.08}
p.write_text(json.dumps(hero, indent=2, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")
print(json.dumps({"before": before, "after": battle["clipVisualScale"]}, ensure_ascii=False))
