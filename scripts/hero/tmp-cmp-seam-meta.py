import json, sys
sys.stdout.reconfigure(encoding="utf-8")
p720 = r"C:\lt\packs\kinh-ho-yeu\out720\kinh-ho-yeu-720test-20261120-092710"
new = r"C:\lt\packs\_qa\native720\kinh-ho-yeu-720seam"
for label, d in (("orig720", p720), ("new", new)):
    pm = json.load(open(d + r"\PACK-MANIFEST.json", encoding="utf-8-sig"))
    ov = (pm.get("rules") or {}).get("idleSeamOverride")
    md = json.load(open(d + r"\idle\metadata.json", encoding="utf-8-sig"))
    print("==", label)
    print("  manifest.idleSeamOverride:", json.dumps(ov, ensure_ascii=False))
    print("  idle.loop.seamOverride:", json.dumps(md.get("loop", {}).get("seamOverride"), ensure_ascii=False))
    print("  idle.loop.minimumAlphaSilhouetteIoU:", md.get("loop", {}).get("minimumAlphaSilhouetteIoU"))
    print("  idle.loop.IoU:", md.get("loop", {}).get("alphaSilhouetteIoUStartEnd"))
    print("  manifest.rules.idle:", str((pm.get("rules") or {}).get("idle"))[:150])
