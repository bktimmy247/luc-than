"""Point every S+ module portrait hash at the file hero.json declares (alias modules such as
van-phong -> bach-y-van-phong were missed by the first pass)."""
import glob, json, os, re

changed = []
for mod in sorted(glob.glob("src/domain/hero/*.mjs")):
    src = open(mod, encoding="utf-8").read()
    out = src
    for m in set(re.findall(r"assets/characters/([a-z0-9-]+)/portrait-[0-9a-f]{8}\.webp", src)):
        hero_path = os.path.join("assets/characters", m, "hero.json")
        if not os.path.exists(hero_path):
            continue
        want = json.load(open(hero_path, encoding="utf-8"))["art"]["portrait"]
        out = re.sub(r"assets/characters/%s/portrait-[0-9a-f]{8}\.webp" % re.escape(m), want, out)
    if out != src:
        open(mod, "w", encoding="utf-8", newline="\n").write(out)
        changed.append(mod)
print("modules updated:", changed)
