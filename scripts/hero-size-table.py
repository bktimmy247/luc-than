"""Build the per-hero idle body-size table: measured source/world body vs the registered
referenceBodyHeight, and the drawn height in battle world units (desktop, formation row 2).

Owner rule 2026-12-01: Hoa Tinh Lan's idle drawn body is the standard; every active hero
must draw the same body height in battle at the same depth.

Usage: python scripts/hero-size-table.py [--root .] [--raw idle-measure-raw.json] [--out table.json]
"""
import argparse, json, os, sys

BASE_DESKTOP = 0.74
BATTLE_BODY = 310.0
ANCHOR_Y = 520.0


def depth(y):
    return 0.83 + (y - 290.0) / 1500.0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", default=".")
    ap.add_argument("--raw", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--anchor", default="hoa-tinh-lan")
    a = ap.parse_args()
    raw = json.load(open(a.raw, encoding="utf-8"))
    rows = []
    for r in raw:
        slug = r["slug"]
        pres_path = os.path.join(a.root, "assets/characters", slug, "presentation.json")
        ref = None
        battle_scale = 1.0
        registered = False
        if os.path.exists(pres_path):
            p = json.load(open(pres_path, encoding="utf-8"))
            ref = float(p["referenceBodyHeight"])
            battle_scale = float(p.get("battleScale") or 1.0)
            registered = True
        measured = float(r["idle"]["p50"])  # body px already through the renderer's sprite scale
        if ref is None:
            # unregistered family: judge on its own declared/local body (no presentation scale owner)
            ratio = None
            drawn = measured
        else:
            ratio = measured / ref                    # 1.0 = registered body matches the art
            drawn = measured * (BATTLE_BODY / ref) * battle_scale
        rows.append(dict(slug=slug, heroId=None, family=r["family"], registered=registered,
                         ref=ref, battleScale=battle_scale, measuredBody=round(measured, 1),
                         bodyRatio=round(ratio, 4) if ratio is not None else None,
                         drawnAtRow2=round(drawn * BASE_DESKTOP * depth(ANCHOR_Y), 1)))
    anchor = next((x for x in rows if x["slug"] == a.anchor), None)
    target = anchor["drawnAtRow2"] if anchor else None
    for x in rows:
        if target and x["drawnAtRow2"]:
            x["vsAnchor"] = round(x["drawnAtRow2"] / target, 4)
            x["fix"] = round(target / x["drawnAtRow2"], 4)
            x["newBattleScale"] = round(x["battleScale"] * x["fix"], 4)
            x["newRefIfOnly"] = round(x["ref"] * x["fix"], 2) if x["ref"] else None
        else:
            x["vsAnchor"] = x["fix"] = x["newBattleScale"] = x["newRefIfOnly"] = None
    out = dict(anchor=a.anchor, anchorDrawn=target, base=BASE_DESKTOP, depth=round(depth(ANCHOR_Y), 4), rows=rows)
    with open(a.out, "w", encoding="utf-8") as fh:
        json.dump(out, fh, ensure_ascii=False, indent=1)
    print(f"{'slug':24s} {'family':13s} {'ref':>7s} {'meas':>7s} {'ratio':>6s} {'drawn':>7s} {'vs':>6s} {'fix':>6s}")
    for x in sorted(rows, key=lambda y: (y["vsAnchor"] is None, y["vsAnchor"] or 0)):
        r = lambda v, f="{:.3f}": (f.format(v) if isinstance(v, (int, float)) else "-")
        print(f"{x['slug']:24s} {x['family']:13s} {r(x['ref'],'{:.0f}'):>7s} {x['measuredBody']:>7.1f} "
              f"{r(x['bodyRatio']):>6s} {x['drawnAtRow2']:>7.1f} {r(x['vsAnchor']):>6s} {r(x['newBattleScale']):>6s}")


if __name__ == "__main__":
    main()
