"""Derive the per-hero, per-clip size corrections from the measured idle/action ratios.

Rule (owner 2026-12-01): every state must draw the body at the same height as the hero's
idle, and every idle must draw at Hoa Tinh Lan's idle height. `body_ratio` from
scripts/atlas-size-measure.py is the action-vs-idle body ratio AFTER the current
corrections, so the needed factor is 1/body_ratio.

* authored / co-nuong / be-an clips own `scaleFix` in runtime-meta.json  -> multiply it.
* source-body presentations own `clips[state].bodyHeight`               -> scale it by ratio.
* foot_shift > 0.12 body heights is reported (not auto-applied when the pose is airborne).

Usage: python scripts/hero-size-plan.py --raw idle-measure-raw.json --out plan.json [--apply]
"""
import argparse, json, os

THRESHOLD = 0.10
FOOT_THRESHOLD = 0.12
AIRBORNE = {"ultimate", "basic"}  # jump/lunge clips legitimately leave the ground
FALL = {"fall"}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", default=".")
    ap.add_argument("--raw", required=True)
    ap.add_argument("--out", required=True)
    a = ap.parse_args()
    raw = json.load(open(a.raw, encoding="utf-8"))
    plan = []
    for r in raw:
        slug, fam = r["slug"], r["family"]
        d = os.path.join(a.root, "assets/characters", slug)
        meta_p = os.path.join(d, "runtime-meta.json")
        pres_p = os.path.join(d, "presentation.json")
        meta = json.load(open(meta_p, encoding="utf-8")) if os.path.exists(meta_p) else None
        pres = json.load(open(pres_p, encoding="utf-8")) if os.path.exists(pres_p) else None
        edits = []
        for state, m in (r.get("states") or {}).items():
            ratio = m.get("body_ratio")
            # A lying fall pose cannot be compared by height; 10% keeps run/attack pose
            # variation from being "corrected" into a real size error.
            if not ratio or state == "fall" or abs(ratio - 1) < THRESHOLD:
                continue
            key = m["key"]
            factor = round(1.0 / ratio, 3)
            edit = dict(state=state, clip=key, ratio=ratio, factor=factor, foot_shift=m.get("foot_shift"))
            if fam == "source-body" and pres and key in (pres.get("clips") or {}):
                cur = float(pres["clips"][key]["bodyHeight"])
                edit.update(kind="bodyHeight", old=cur, new=round(cur * ratio, 2))
            elif meta and isinstance(meta.get("clips"), dict) and key in meta["clips"]:
                cur = float(meta["clips"][key].get("scaleFix") or 1.0)
                edit.update(kind="scaleFix", old=cur, new=round(cur * factor, 4))
            else:
                edit.update(kind="none", reason="clip not editable from metadata")
            edits.append(edit)
        feet = [dict(state=s, foot_shift=m.get("foot_shift"))
                for s, m in (r.get("states") or {}).items()
                if m.get("foot_shift") is not None and abs(m["foot_shift"]) > FOOT_THRESHOLD]
        if edits or feet:
            plan.append(dict(slug=slug, family=fam, edits=edits, feet=feet))
    json.dump(plan, open(a.out, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    n = sum(1 for p in plan for e in p["edits"])
    print(f"heroes={len(plan)} clip edits={n}")
    for p in plan:
        for e in p["edits"]:
            print(f"  {p['slug']:22s} {e['state']:9s} {e['kind']:11s} {e['old']} -> {e['new']}  (ratio {e['ratio']})")
    for p in plan:
        for f in p["feet"]:
            print(f"  FOOT {p['slug']:20s} {f['state']:9s} shift {f['foot_shift']:+.3f}")


if __name__ == "__main__":
    main()
