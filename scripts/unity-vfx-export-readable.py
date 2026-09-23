#!/usr/bin/env python3
from __future__ import annotations

import argparse
import html
import json
import re
import shutil
import sys
from collections import Counter
from pathlib import Path


DETAIL_TYPES = {
    "Material",
    "Shader",
    "ParticleSystem",
    "ParticleSystemRenderer",
    "GameObject",
    "Transform",
    "RectTransform",
    "MonoBehaviour",
    "Mesh",
    "MeshRenderer",
    "SkinnedMeshRenderer",
    "AnimationClip",
    "Animator",
    "AnimatorController",
}


def safe_name(value: str, fallback: str) -> str:
    value = re.sub(r"[^A-Za-z0-9._-]+", "_", value or "").strip("_")
    return (value or fallback)[:120]


def simplify(value, depth: int = 0):
    if depth > 6:
        return "<depth-cap>"
    if value is None or isinstance(value, (bool, int, float)):
        return value
    if isinstance(value, str):
        return value if len(value) <= 2000 else value[:2000] + "..."
    if isinstance(value, bytes):
        return {"bytes": len(value)}
    if isinstance(value, dict):
        out = {}
        for i, (key, item) in enumerate(value.items()):
            if i >= 240:
                out["<truncated>"] = len(value) - 240
                break
            out[str(key)] = simplify(item, depth + 1)
        return out
    if isinstance(value, (list, tuple)):
        result = [simplify(item, depth + 1) for item in value[:240]]
        if len(value) > 240:
            result.append({"truncated": len(value) - 240})
        return result
    return str(value)[:1200]


def object_name(data, obj) -> str:
    for attr in ("m_Name", "name"):
        try:
            value = getattr(data, attr, None)
            if isinstance(value, str) and value:
                return value
        except Exception:
            pass
    return f"{obj.type.name}_{obj.path_id}"


def build_contact_sheet(exports: list[dict], out_dir: Path) -> str | None:
    if not exports:
        return None
    from PIL import Image, ImageDraw

    tiles = []
    for item in exports[:120]:
        try:
            image = Image.open(out_dir / item["file"]).convert("RGBA")
        except Exception:
            continue
        image.thumbnail((220, 190))
        tile = Image.new("RGBA", (240, 230), (30, 30, 34, 255))
        x = (240 - image.width) // 2
        y = (195 - image.height) // 2
        tile.alpha_composite(image, (x, y))
        draw = ImageDraw.Draw(tile)
        label = f'{item["type"]} · {item["name"]}'[:40]
        draw.text((8, 202), label, fill=(235, 235, 235, 255))
        tiles.append(tile)

    if not tiles:
        return None

    cols = min(5, max(1, len(tiles)))
    rows = (len(tiles) + cols - 1) // cols
    sheet = Image.new("RGBA", (cols * 240, rows * 230), (16, 16, 18, 255))
    for i, tile in enumerate(tiles):
        sheet.alpha_composite(tile, ((i % cols) * 240, (i // cols) * 230))
    path = out_dir / "contact-sheet.png"
    sheet.save(path)
    return path.name


def write_html(report: dict, out_dir: Path) -> None:
    exports = report.get("image_exports", [])
    gallery = "".join(
        "<figure>"
        f"<img src='{html.escape(item['file'])}'>"
        f"<figcaption>{html.escape(item['type'])} · {html.escape(item['name'])} "
        f"({item['width']}×{item['height']})</figcaption>"
        "</figure>"
        for item in exports
    )
    counts = "".join(
        f"<li><code>{html.escape(name)}</code>: {count}</li>"
        for name, count in sorted(report.get("type_counts", {}).items())
    )
    page = f"""<!doctype html>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Unity VFX bundle export</title>
<style>
body{{font-family:system-ui,sans-serif;background:#111218;color:#eee;max-width:1280px;margin:auto;padding:24px}}
code{{overflow-wrap:anywhere}} a{{color:#9fd0ff}}
.gallery{{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px}}
figure{{margin:0;background:#1b1d26;padding:8px;border-radius:8px}}
img{{width:100%;height:220px;object-fit:contain;background:repeating-conic-gradient(#333 0 25%,#222 0 50%) 50%/20px 20px}}
figcaption{{font-size:12px;overflow-wrap:anywhere}}
</style>
<h1>Unity VFX bundle export</h1>
<p>Source: <code>{html.escape(report.get("source", ""))}</code></p>
<p>Objects: {report.get("object_count", 0)} · Images: {len(exports)}</p>
<p><a href="manifest.json">manifest.json</a></p>
<h2>Object types</h2><ul>{counts}</ul>
<h2>Texture / Sprite exports</h2><div class="gallery">{gallery or "<p>No image objects exported.</p>"}</div>
"""
    (out_dir / "index.html").write_text(page, encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(
        description=(
            "Export a Unity AssetBundle that is already readable/decrypted. "
            "This tool does not discover or bypass encryption keys."
        )
    )
    parser.add_argument("bundle", type=Path)
    parser.add_argument("--out-dir", type=Path, default=Path("vfx-export"))
    args = parser.parse_args()

    if not args.bundle.is_file():
        parser.error(f"bundle not found: {args.bundle}")

    try:
        import UnityPy
        from PIL import Image  # noqa: F401
    except Exception as exc:
        print(
            "Missing dependencies. Install with: pip install UnityPy Pillow\n"
            f"Import error: {exc}",
            file=sys.stderr,
        )
        return 2

    out_dir = args.out_dir
    if out_dir.exists():
        shutil.rmtree(out_dir)
    images_dir = out_dir / "images"
    details_dir = out_dir / "objects"
    images_dir.mkdir(parents=True)
    details_dir.mkdir(parents=True)

    try:
        env = UnityPy.load(str(args.bundle))
        objects = list(env.objects)
    except Exception as exc:
        print(
            "Bundle is not directly readable by UnityPy. Provide an authorized "
            "decrypted/unprotected bundle before running this exporter.\n"
            f"{type(exc).__name__}: {exc}",
            file=sys.stderr,
        )
        return 3

    counts = Counter()
    exports: list[dict] = []
    details: list[dict] = []
    errors: list[dict] = []

    for index, obj in enumerate(objects):
        typ = obj.type.name
        counts[typ] += 1

        try:
            data = obj.read()
            name = object_name(data, obj)
        except Exception as exc:
            errors.append({
                "path_id": obj.path_id,
                "type": typ,
                "stage": "read",
                "error": f"{type(exc).__name__}: {exc}",
            })
            continue

        item = {
            "path_id": obj.path_id,
            "type": typ,
            "name": name,
        }

        if typ in ("Texture2D", "Sprite"):
            try:
                image = data.image.convert("RGBA")
                filename = f"{index:05d}_{typ}_{safe_name(name, str(obj.path_id))}.png"
                image.save(images_dir / filename)
                exports.append({
                    **item,
                    "file": f"images/{filename}",
                    "width": image.width,
                    "height": image.height,
                })
            except Exception as exc:
                errors.append({
                    **item,
                    "stage": "image-export",
                    "error": f"{type(exc).__name__}: {exc}",
                })

        if typ in DETAIL_TYPES:
            try:
                tree = simplify(obj.read_typetree())
                filename = f"{index:05d}_{typ}_{safe_name(name, str(obj.path_id))}.json"
                (details_dir / filename).write_text(
                    json.dumps(tree, ensure_ascii=False, indent=2),
                    encoding="utf-8",
                )
                item["detail_file"] = f"objects/{filename}"
            except Exception as exc:
                errors.append({
                    **item,
                    "stage": "typetree",
                    "error": f"{type(exc).__name__}: {exc}",
                })

        if typ in DETAIL_TYPES or typ in ("Texture2D", "Sprite"):
            details.append(item)

    report = {
        "source": str(args.bundle),
        "unitypy_version": getattr(UnityPy, "__version__", "unknown"),
        "object_count": len(objects),
        "type_counts": dict(counts),
        "image_exports": exports,
        "objects": details,
        "errors": errors,
    }
    report["contact_sheet"] = build_contact_sheet(exports, out_dir)
    (out_dir / "manifest.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    write_html(report, out_dir)

    print(
        json.dumps(
            {
                "out_dir": str(out_dir),
                "objects": len(objects),
                "images": len(exports),
                "types": dict(counts),
                "errors": len(errors),
            },
            ensure_ascii=False,
        )
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
