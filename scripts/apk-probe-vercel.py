#!/usr/bin/env python3
from __future__ import annotations

import hashlib
import html
import json
import re
import shutil
import subprocess
import sys
import time
import traceback
import urllib.parse
import urllib.request
import zipfile
from pathlib import Path

FILE_ID = "1AE1YRl6lLdxu2ZS_f_COWGwthKphwIVY"
EXPECTED_SIZE = 774_711_818
VIEW_URL = f"https://drive.google.com/file/d/{FILE_ID}/view?usp=drivesdk"
DIRECT_URLS = [
    f"https://drive.usercontent.google.com/download?id={FILE_ID}&export=download&confirm=t",
    f"https://drive.google.com/uc?export=download&confirm=t&id={FILE_ID}",
]

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
TMP_APK = Path("/tmp/HoiUcKiemThe.apk")
TMP_BUNDLE = Path("/tmp/vfx-target.unity3d")

TARGET_BUNDLE = "assets/Android/Data/Resources/Effect/fightskill/wudang/wd_120_wjgz_b.unity3d"
SEARCH_TERMS = ["rjhy", "wd_90", "/wudang/", "/shaolin/", "fightskill"]


def log(msg: str) -> None:
    print(f"[vfx-probe] {msg}", flush=True)


def stream_download(url: str, dest: Path) -> int:
    req = urllib.request.Request(
        url,
        headers={"User-Agent": "Mozilla/5.0 AppleWebKit/537.36 Chrome/124 Safari/537.36"},
    )
    with urllib.request.urlopen(req, timeout=120) as resp, dest.open("wb") as out:
        total = 0
        while True:
            chunk = resp.read(8 * 1024 * 1024)
            if not chunk:
                break
            out.write(chunk)
            total += len(chunk)
        return total


def download_apk() -> None:
    TMP_APK.unlink(missing_ok=True)
    errors = []
    for url in DIRECT_URLS:
        try:
            size = stream_download(url, TMP_APK)
            if size == EXPECTED_SIZE:
                log(f"download verified: {size} bytes")
                return
            errors.append(f"direct {urllib.parse.urlsplit(url).netloc}: {size} bytes")
            TMP_APK.unlink(missing_ok=True)
        except Exception as exc:
            errors.append(f"direct: {type(exc).__name__}: {exc}")
            TMP_APK.unlink(missing_ok=True)

    log("direct download mismatch; trying gdown")
    subprocess.run(
        [sys.executable, "-m", "pip", "install", "--quiet", "--disable-pip-version-check", "gdown"],
        check=True,
        timeout=180,
    )
    subprocess.run(
        [sys.executable, "-m", "gdown", "--fuzzy", VIEW_URL, "-O", str(TMP_APK)],
        check=True,
        timeout=1200,
    )
    size = TMP_APK.stat().st_size
    if size != EXPECTED_SIZE:
        errors.append(f"gdown: {size} bytes")
        raise RuntimeError("APK download failed: " + " | ".join(errors))
    log(f"gdown verified: {size} bytes")


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(8 * 1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def safe_name(s: str, fallback: str) -> str:
    s = re.sub(r"[^A-Za-z0-9._-]+", "_", s).strip("_")
    return (s or fallback)[:120]


def obj_name(data, obj) -> str:
    for key in ("m_Name", "name"):
        value = getattr(data, key, None)
        if isinstance(value, str) and value:
            return value
    try:
        go_ptr = getattr(data, "m_GameObject", None)
        if go_ptr is not None:
            go = go_ptr.read()
            for key in ("m_Name", "name"):
                value = getattr(go, key, None)
                if isinstance(value, str) and value:
                    return value
    except Exception:
        pass
    return f"{obj.type.name}_{obj.path_id}"


def simplify(value, depth=0):
    if depth > 4:
        return "<depth-cap>"
    if value is None or isinstance(value, (bool, int, float, str)):
        if isinstance(value, str) and len(value) > 1000:
            return value[:1000] + "..."
        return value
    if isinstance(value, bytes):
        return f"<bytes:{len(value)}>"
    if isinstance(value, dict):
        out = {}
        for idx, (k, v) in enumerate(value.items()):
            if idx >= 120:
                out["<truncated>"] = f"{len(value)-120} more keys"
                break
            out[str(k)] = simplify(v, depth + 1)
        return out
    if isinstance(value, (list, tuple)):
        vals = [simplify(v, depth + 1) for v in value[:120]]
        if len(value) > 120:
            vals.append(f"<{len(value)-120} more>")
        return vals
    return str(value)[:500]


def export_unity_bundle(bundle_path: Path, out_dir: Path) -> dict:
    log("installing UnityPy/Pillow")
    subprocess.run(
        [sys.executable, "-m", "pip", "install", "--quiet", "--disable-pip-version-check", "UnityPy", "Pillow"],
        check=True,
        timeout=300,
    )
    import UnityPy
    try:
        from UnityPy.helpers import TypeTreeHelper
        TypeTreeHelper.read_typetree_boost = False
    except Exception:
        pass
    from PIL import Image, ImageOps, ImageDraw

    env = UnityPy.load(str(bundle_path))
    objects = list(env.objects)
    type_counts = {}
    entries = []
    exported = []

    export_dir = out_dir / "textures"
    export_dir.mkdir(parents=True, exist_ok=True)

    for idx, obj in enumerate(objects):
        typ = obj.type.name
        type_counts[typ] = type_counts.get(typ, 0) + 1
        item = {"path_id": obj.path_id, "type": typ}
        try:
            data = obj.read()
            name = obj_name(data, obj)
            item["name"] = name

            if typ in ("Texture2D", "Sprite"):
                image = getattr(data, "image", None)
                if image is not None:
                    image = image.convert("RGBA")
                    filename = f"{idx:03d}_{typ}_{safe_name(name, str(obj.path_id))}.png"
                    dest = export_dir / filename
                    image.save(dest)
                    item["image"] = f"textures/{filename}"
                    item["width"], item["height"] = image.size
                    exported.append((filename, image.copy(), typ, name))

            if typ in (
                "ParticleSystem", "ParticleSystemRenderer", "Material",
                "AnimationClip", "AnimatorController", "GameObject",
                "MonoBehaviour", "MeshRenderer", "SkinnedMeshRenderer"
            ):
                try:
                    tree = obj.read_typetree()
                    item["typetree"] = simplify(tree)
                except Exception as exc:
                    item["typetree_error"] = f"{type(exc).__name__}: {exc}"
        except Exception as exc:
            item["read_error"] = f"{type(exc).__name__}: {exc}"

        entries.append(item)

    # Contact sheet of actual textures/sprites, for quick visual inspection.
    thumbs = []
    for filename, image, typ, name in exported[:80]:
        im = image.copy()
        im.thumbnail((180, 180))
        tile = Image.new("RGBA", (220, 230), (24, 24, 28, 255))
        x = (220 - im.width) // 2
        y = 10 + (180 - im.height) // 2
        tile.alpha_composite(im, (x, y))
        draw = ImageDraw.Draw(tile)
        label = f"{typ}: {name}"[:32]
        draw.text((8, 198), label, fill=(240, 240, 240, 255))
        thumbs.append(tile)

    if thumbs:
        cols = 4
        rows = (len(thumbs) + cols - 1) // cols
        sheet = Image.new("RGBA", (cols * 220, rows * 230), (12, 12, 16, 255))
        for i, tile in enumerate(thumbs):
            sheet.alpha_composite(tile, ((i % cols) * 220, (i // cols) * 230))
        sheet.save(out_dir / "contact-sheet.png")

    return {
        "bundle": TARGET_BUNDLE,
        "bundle_bytes": bundle_path.stat().st_size,
        "object_count": len(objects),
        "type_counts": dict(sorted(type_counts.items(), key=lambda kv: (-kv[1], kv[0]))),
        "exported_image_count": len(exported),
        "objects": entries,
    }


def main() -> None:
    start = time.time()
    if DIST.exists():
        shutil.rmtree(DIST)
    DIST.mkdir(parents=True)
    out_dir = DIST / "vfx"
    out_dir.mkdir()

    download_apk()
    apk_hash = sha256(TMP_APK)

    with zipfile.ZipFile(TMP_APK) as zf:
        names = [i.filename for i in zf.infolist() if not i.is_dir()]
        searches = {
            term: [n for n in names if term.lower() in n.lower()]
            for term in SEARCH_TERMS
        }
        info = zf.getinfo(TARGET_BUNDLE)
        with zf.open(info) as src, TMP_BUNDLE.open("wb") as dst:
            shutil.copyfileobj(src, dst)
        log(f"extracted target bundle {TARGET_BUNDLE} ({info.file_size} bytes)")

    bundle_report = export_unity_bundle(TMP_BUNDLE, out_dir)
    report = {
        "apk": {
            "bytes": TMP_APK.stat().st_size,
            "sha256": apk_hash,
            "zip_asset_search": searches,
        },
        "vfx": bundle_report,
        "elapsed_seconds": round(time.time() - start, 2),
    }
    (DIST / "vfx-analysis.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8"
    )

    objects = bundle_report["objects"]
    component_rows = []
    for item in objects:
        component_rows.append(
            f"<tr><td>{item['path_id']}</td><td>{html.escape(item['type'])}</td>"
            f"<td>{html.escape(str(item.get('name','')))}</td>"
            f"<td>{html.escape(str(item.get('width','')))}x{html.escape(str(item.get('height','')))}</td></tr>"
        )

    img_cards = []
    for item in objects:
        if item.get("image"):
            img_cards.append(
                f"<figure><img src='/vfx/{html.escape(item['image'])}' loading='lazy'>"
                f"<figcaption>{html.escape(item['type'])}: {html.escape(str(item.get('name','')))} "
                f"({item.get('width','?')}×{item.get('height','?')})</figcaption></figure>"
            )

    type_list = "".join(
        f"<li><code>{html.escape(k)}</code>: {v}</li>"
        for k, v in bundle_report["type_counts"].items()
    )
    rjhy_list = "".join(
        f"<li><code>{html.escape(p)}</code></li>"
        for p in searches.get("rjhy", [])[:200]
    )
    wd90_list = "".join(
        f"<li><code>{html.escape(p)}</code></li>"
        for p in searches.get("wd_90", [])[:300]
    )

    page = f"""<!doctype html>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Kiếm Thế mobile — real VFX bundle probe</title>
<style>
body{{font-family:system-ui,sans-serif;background:#111218;color:#eee;max-width:1300px;margin:auto;padding:24px}}
a{{color:#8fc7ff}} code{{overflow-wrap:anywhere}} table{{border-collapse:collapse;width:100%}} td,th{{border:1px solid #444;padding:6px}}
.gallery{{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px}}
figure{{margin:0;background:#1b1d26;padding:10px;border-radius:8px}} img{{width:100%;height:220px;object-fit:contain;background:repeating-conic-gradient(#333 0 25%,#222 0 50%) 50%/20px 20px}} figcaption{{font-size:12px;overflow-wrap:anywhere}}
</style>
<h1>Real VFX bundle probe — Hồi Ức Kiếm Thế Mobile</h1>
<p><b>Static extraction only.</b> Nothing from the APK was executed.</p>
<p>APK SHA-256: <code>{apk_hash}</code></p>
<p>Target: <code>{TARGET_BUNDLE}</code> ({bundle_report['bundle_bytes']:,} bytes)</p>
<p>Unity objects: {bundle_report['object_count']} · exported Texture2D/Sprite: {bundle_report['exported_image_count']}</p>
<p><a href="/vfx-analysis.json">Full object/type-tree JSON</a> · <a href="/vfx/contact-sheet.png">Contact sheet</a></p>
<h2>Object types</h2><ul>{type_list}</ul>
<h2>Actual textures/sprites from this VFX bundle</h2>
<div class="gallery">{''.join(img_cards)}</div>
<h2>Objects/components</h2>
<table><tr><th>PathID</th><th>Type</th><th>Name/GameObject</th><th>Image</th></tr>{''.join(component_rows)}</table>
<h2>Exact APK matches: rjhy</h2><ul>{rjhy_list or '<li>none</li>'}</ul>
<h2>Exact APK matches: wd_90</h2><ul>{wd90_list or '<li>none</li>'}</ul>
"""
    (DIST / "index.html").write_text(page, encoding="utf-8")

    TMP_BUNDLE.unlink(missing_ok=True)
    TMP_APK.unlink(missing_ok=True)
    log("target VFX analysis complete; temp APK removed")


if __name__ == "__main__":
    try:
        main()
    except BaseException as exc:
        DIST.mkdir(parents=True, exist_ok=True)
        error = {
            "error_type": type(exc).__name__,
            "error": str(exc),
            "traceback": traceback.format_exc(),
            "target_bundle": TARGET_BUNDLE,
            "apk_exists": TMP_APK.exists(),
            "apk_bytes": TMP_APK.stat().st_size if TMP_APK.exists() else None,
            "bundle_exists": TMP_BUNDLE.exists(),
            "bundle_bytes": TMP_BUNDLE.stat().st_size if TMP_BUNDLE.exists() else None,
        }
        (DIST / "error.json").write_text(
            json.dumps(error, ensure_ascii=False, indent=2), encoding="utf-8"
        )
        (DIST / "index.html").write_text(
            "<meta charset='utf-8'><h1>VFX probe error</h1><pre>"
            + html.escape(error["traceback"])
            + "</pre>",
            encoding="utf-8",
        )
        print(error["traceback"], flush=True)
        # Keep preview deployable so the research error can be inspected.
        sys.exit(0)
