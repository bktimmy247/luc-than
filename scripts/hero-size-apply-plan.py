"""Apply the reviewed size plan (idempotent). Only touches the per-clip calibration field
that the renderer already owns: `scaleFix` for authored clips, `bodyHeight` for source-body
presentation clips."""
import argparse, json, os, sys


def dump(path, data, compact):
    with open(path, "w", encoding="utf-8", newline="\n") as fh:
        if compact:
            json.dump(data, fh, ensure_ascii=False, separators=(",", ":"))
            fh.write("\n")
        else:
            json.dump(data, fh, ensure_ascii=False, indent=2)
            fh.write("\n")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", default=".")
    ap.add_argument("--plan", required=True)
    a = ap.parse_args()
    plan = json.load(open(a.plan, encoding="utf-8"))
    applied = 0
    for hero in plan:
        d = os.path.join(a.root, "assets/characters", hero["slug"])
        for e in hero["edits"]:
            if e["kind"] == "scaleFix":
                p = os.path.join(d, "runtime-meta.json")
                raw = open(p, encoding="utf-8").read()
                compact = "\n" not in raw.strip()
                meta = json.loads(raw)
                clip = meta["clips"][e["clip"]]
                if abs(float(clip.get("scaleFix") or 1.0) - e["old"]) > 1e-6:
                    print(f"SKIP {hero['slug']} {e['clip']}: already changed")
                    continue
                clip["scaleFix"] = e["new"]
                dump(p, meta, compact)
                applied += 1
            elif e["kind"] == "bodyHeight":
                p = os.path.join(d, "presentation.json")
                raw = open(p, encoding="utf-8").read()
                compact = "\n" not in raw.strip()
                pres = json.loads(raw)
                clip = pres["clips"][e["clip"]]
                if abs(float(clip["bodyHeight"]) - e["old"]) > 1e-6:
                    print(f"SKIP {hero['slug']} {e['clip']}: already changed")
                    continue
                clip["bodyHeight"] = e["new"]
                dump(p, pres, compact)
                applied += 1
            else:
                print(f"SKIP {hero['slug']} {e['state']}: {e.get('reason')}")
    print("applied", applied)


if __name__ == "__main__":
    main()
