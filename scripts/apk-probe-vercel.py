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
TMP_BUNDLE_PATCHED = Path("/tmp/vfx-target-legacycn.unity3d")
TMP_GLOBAL_METADATA = Path("/tmp/global-metadata.dat")
GLOBAL_METADATA_PATH = "assets/bin/Data/Managed/Metadata/global-metadata.dat"

DEFAULT_TARGET = "assets/Android/Data/Resources/Effect/fightskill/wudang/wd_120_wjgz_b.unity3d"
SEARCH_TERMS = (
    "rjhy",
    "wd_90",
    "/wudang/",
    "/shaolin/",
    "Effect/fightskill/",
)

RESULT = {
    "stages": {},
    "apk": {},
    "search": {},
    "target": {},
    "unity": {
        "import_ok": False,
        "load_ok": False,
        "object_count": 0,
        "type_counts": {},
        "objects": [],
        "texture_exports": [],
    },
    "errors": [],
}


def log(msg: str) -> None:
    print(f"[vfx-probe] {msg}", flush=True)


def marker(name: str, text: str = "ok\n") -> None:
    DIST.mkdir(parents=True, exist_ok=True)
    (DIST / name).write_text(text, encoding="utf-8")


def record_stage(stage: str, ok: bool, detail=None) -> None:
    RESULT["stages"][stage] = {"ok": bool(ok), "detail": detail}
    marker(f"stage-{stage}-{'ok' if ok else 'fail'}.txt", (json.dumps(detail, ensure_ascii=False) if detail is not None else "") + "\n")
    write_result()


def write_result() -> None:
    DIST.mkdir(parents=True, exist_ok=True)
    (DIST / "result.json").write_text(
        json.dumps(RESULT, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )


def stream_download(url: str, dest: Path) -> int:
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124 Safari/537.36"
        },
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
                return
            errors.append(f"{urllib.parse.urlsplit(url).netloc}: {size} bytes")
            TMP_APK.unlink(missing_ok=True)
        except Exception as exc:
            errors.append(f"{urllib.parse.urlsplit(url).netloc}: {type(exc).__name__}: {exc}")
            TMP_APK.unlink(missing_ok=True)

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
        raise RuntimeError("download size mismatch: " + " | ".join(errors))


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(8 * 1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def safe_name(value: str, fallback: str) -> str:
    value = re.sub(r"[^A-Za-z0-9._-]+", "_", value or "").strip("_")
    return (value or fallback)[:120]


def choose_target(names: list[str]) -> str:
    # Prefer the exact old-reference Nhân Kiếm Hợp Nhất stem when the mobile port retained it.
    priority = [
        re.compile(r"/wudang/.*rjhy.*\.unity3d$", re.I),
        re.compile(r"/wudang/.*wd_90.*\.unity3d$", re.I),
        re.compile(r"/wudang/.*\.unity3d$", re.I),
    ]
    for rx in priority:
        matches = [n for n in names if rx.search(n)]
        if matches:
            return sorted(matches)[0]
    return DEFAULT_TARGET


def object_name(data, obj) -> str:
    for key in ("m_Name", "name"):
        try:
            value = getattr(data, key, None)
            if isinstance(value, str) and value:
                return value
        except Exception:
            pass
    return f"{obj.type.name}_{obj.path_id}"


def find_unitycn_key_from_global_metadata(metadata_path: Path, key_sig: bytes, data_sig: bytes, archive_mgr):
    data = metadata_path.read_bytes()
    candidates = []
    meta = {}

    # Standard IL2CPP global metadata header:
    # sanity, version, stringLiteralOffset, stringLiteralSize,
    # stringLiteralDataOffset, stringLiteralDataSize, stringOffset, stringSize.
    if len(data) >= 32:
        import struct
        vals = struct.unpack_from("<8I", data, 0)
        sanity, version, lit_off, lit_size, lit_data_off, lit_data_size, str_off, str_size = vals
        meta.update({
            "sanity_hex": f"{sanity:08x}",
            "version": version,
            "string_literal_offset": lit_off,
            "string_literal_size": lit_size,
            "string_literal_data_offset": lit_data_off,
            "string_literal_data_size": lit_data_size,
            "string_offset": str_off,
            "string_size": str_size,
        })

        if sanity == 0xFAB11BAF and 0 <= lit_off < len(data) and 0 <= lit_data_off < len(data):
            end = min(len(data), lit_off + lit_size)
            for pos in range(lit_off, end - 7, 8):
                length, data_index = struct.unpack_from("<II", data, pos)
                if length != 16:
                    continue
                s = lit_data_off + data_index
                e = s + 16
                if s >= lit_data_off and e <= min(len(data), lit_data_off + lit_data_size):
                    candidates.append(data[s:e])

        # Also inspect null-terminated metadata name/string table for exact 16-byte candidates.
        if sanity == 0xFAB11BAF and 0 <= str_off < len(data):
            table = data[str_off:min(len(data), str_off + str_size)]
            for raw in table.split(bytes([0])):
                if len(raw) == 16:
                    candidates.append(raw)

    # Stable dedupe, then verify cryptographically by decrypting the known UnityCN signature.
    seen = set()
    unique = []
    for cand in candidates:
        if cand in seen:
            continue
        seen.add(cand)
        unique.append(cand)

    meta["candidate_count"] = len(unique)
    meta["candidate_preview_hex"] = [x.hex() for x in unique[:50]]

    for cand in unique:
        try:
            sig = archive_mgr.decrypt_key(key_sig, data_sig, cand)
        except Exception:
            continue
        if sig == archive_mgr.UNITY3D_SIGNATURE:
            meta["matched_key_hex"] = cand.hex()
            try:
                meta["matched_key_text"] = cand.decode("utf-8")
            except Exception:
                meta["matched_key_text"] = None
            return cand, meta

    return None, meta

def main() -> None:
    start = time.time()
    if DIST.exists():
        shutil.rmtree(DIST)
    DIST.mkdir(parents=True)
    write_result()

    try:
        download_apk()
        RESULT["apk"] = {
            "bytes": TMP_APK.stat().st_size,
            "sha256": sha256(TMP_APK),
        }
        record_stage("download", True, RESULT["apk"])
    except Exception as exc:
        RESULT["errors"].append({"stage": "download", "error": str(exc), "traceback": traceback.format_exc()})
        record_stage("download", False, str(exc))
        return

    target = None
    names = []
    try:
        with zipfile.ZipFile(TMP_APK) as zf:
            names = [i.filename for i in zf.infolist() if not i.is_dir()]
            for term in SEARCH_TERMS:
                matches = [n for n in names if term.lower() in n.lower()]
                RESULT["search"][term] = {
                    "count": len(matches),
                    "matches": matches[:1500],
                }
            target = choose_target(names)
            info = zf.getinfo(target)
            with zf.open(info) as src, TMP_BUNDLE.open("wb") as dst:
                shutil.copyfileobj(src, dst)
            gm_info = zf.getinfo(GLOBAL_METADATA_PATH)
            with zf.open(gm_info) as src, TMP_GLOBAL_METADATA.open("wb") as dst:
                shutil.copyfileobj(src, dst)
            RESULT["apk"]["global_metadata_bytes"] = gm_info.file_size
            RESULT["target"] = {
                "path": target,
                "bytes": info.file_size,
                "compressed_bytes": info.compress_size,
                "sha256": sha256(TMP_BUNDLE),
                "header_hex": TMP_BUNDLE.read_bytes()[:64].hex(),
            }
        record_stage("zip-search", True, {
            "rjhy": RESULT["search"].get("rjhy", {}).get("count"),
            "wd_90": RESULT["search"].get("wd_90", {}).get("count"),
            "wudang": RESULT["search"].get("/wudang/", {}).get("count"),
            "fightskill": RESULT["search"].get("Effect/fightskill/", {}).get("count"),
            "selected": target,
        })
        record_stage("bundle-extract", True, RESULT["target"])
    except Exception as exc:
        RESULT["errors"].append({"stage": "bundle-extract", "error": str(exc), "traceback": traceback.format_exc()})
        record_stage("bundle-extract", False, str(exc))
        return

    try:
        deps_dir = Path("/tmp/unitypydeps")
        if deps_dir.exists():
            shutil.rmtree(deps_dir)
        deps_dir.mkdir(parents=True)
        proc = subprocess.run(
            [
                sys.executable, "-m", "pip", "install",
                "--target", str(deps_dir),
                "--disable-pip-version-check",
                "--no-cache-dir",
                "UnityPy", "Pillow"
            ],
            check=False,
            timeout=300,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
        )
        RESULT["unity"]["pip_output"] = proc.stdout[-20000:]
        RESULT["unity"]["pip_returncode"] = proc.returncode
        if proc.returncode != 0:
            raise RuntimeError(f"pip --target failed with exit {proc.returncode}: {proc.stdout[-5000:]}")
        sys.path.insert(0, str(deps_dir))
        import UnityPy
        RESULT["unity"]["import_ok"] = True
        RESULT["unity"]["version"] = getattr(UnityPy, "__version__", "unknown")
        record_stage("unitypy-import", True, {
            "version": RESULT["unity"]["version"],
            "pip_returncode": proc.returncode,
        })
    except Exception as exc:
        RESULT["errors"].append({"stage": "unitypy-import", "error": str(exc), "traceback": traceback.format_exc()})
        record_stage("unitypy-import", False, str(exc))
        return

    env = None
    objects = []
    normal_error = None
    try:
        env = UnityPy.load(str(TMP_BUNDLE))
        objects = list(env.objects)
        RESULT["unity"]["load_mode"] = "normal"
    except Exception as exc:
        normal_error = f"{type(exc).__name__}: {exc}"
        RESULT["unity"]["normal_load_error"] = normal_error
        RESULT["errors"].append({"stage": "unitypy-load-normal", "error": normal_error, "traceback": traceback.format_exc()})

    if env is None:
        try:
            from UnityPy.helpers import ArchiveStorageManager

            raw = TMP_BUNDLE.read_bytes()

            def read_cstr(data: bytes, pos: int):
                end = data.index(bytes([0]), pos)
                return data[pos:end].decode("ascii", "replace"), end + 1

            pos = 0
            sig, pos = read_cstr(raw, pos)
            fmt = int.from_bytes(raw[pos:pos+4], "big")
            pos += 4
            player_ver, pos = read_cstr(raw, pos)
            engine_ver, pos = read_cstr(raw, pos)
            pos += 8 + 4 + 4 + 4
            header_end = pos

            # Old UnityCN schema: u32 + data/key vector + signature/key vector.
            enc_start = header_end
            unknown_1 = int.from_bytes(raw[enc_start:enc_start+4], "big")
            p = enc_start + 4
            data_vec = raw[p:p+16]; p += 16
            key_vec = raw[p:p+16]; p += 16
            p += 1
            data_sig = raw[p:p+16]; p += 16
            key_sig = raw[p:p+16]; p += 16
            p += 1

            RESULT["unity"]["cn_probe"] = {
                "signature": sig,
                "format": fmt,
                "player_version": player_ver,
                "engine_version": engine_ver,
                "header_end": header_end,
                "unknown_1": unknown_1,
                "data_hex": data_vec.hex(),
                "key_hex": key_vec.hex(),
                "data_sig_hex": data_sig.hex(),
                "key_sig_hex": key_sig.hex(),
                "post_cn_offset": p,
                "raw_0_256_hex": raw[:256].hex(),
            }

            key, metadata_probe = find_unitycn_key_from_global_metadata(
                TMP_GLOBAL_METADATA,
                key_sig,
                data_sig,
                ArchiveStorageManager,
            )
            RESULT["unity"]["metadata_key_probe"] = metadata_probe

            # Conservative fallback: UnityPy's own overlapping word-candidate scan.
            if not key:
                key = ArchiveStorageManager.brute_force_key(
                    str(TMP_GLOBAL_METADATA),
                    key_sig,
                    data_sig,
                    verbose=False,
                )
                RESULT["unity"]["key_source"] = "unitypy-bruteforce" if key else None
            else:
                RESULT["unity"]["key_source"] = "il2cpp-string-literals"

            RESULT["unity"]["cn_key_found"] = key.decode("ascii", "replace") if key else None
            RESULT["unity"]["cn_key_hex"] = key.hex() if key else None

            if not key:
                raise LookupError("UnityCN key was not found in global-metadata.dat")

            expected_sig = ArchiveStorageManager.decrypt_key(key_sig, data_sig, key)
            RESULT["unity"]["cn_decrypted_signature"] = expected_sig.decode("ascii", "replace")
            if expected_sig != ArchiveStorageManager.UNITY3D_SIGNATURE:
                raise ValueError(f"candidate key produced wrong UnityCN signature: {expected_sig!r}")

            UnityPy.set_assetbundle_decrypt_key(key)

            # The bundle carries the old encryption flag (0x200) but a newer
            # 2022.3 revision string. Force UnityPy's old-flag schema without
            # changing byte offsets by replacing it with an equal-length version.
            old_ver = engine_ver.encode("ascii")
            forced_ver = b"2022.1.00f1"
            if len(old_ver) != len(forced_ver):
                raise ValueError(f"cannot equal-length patch engine version {engine_ver!r}")
            patched = bytearray(raw)
            ver_at = raw.find(old_ver)
            if ver_at < 0:
                raise ValueError("engine version bytes not found for compatibility patch")
            patched[ver_at:ver_at+len(old_ver)] = forced_ver
            TMP_BUNDLE_PATCHED.write_bytes(patched)

            env = UnityPy.load(str(TMP_BUNDLE_PATCHED))
            objects = list(env.objects)
            RESULT["unity"]["load_mode"] = "legacy-unitycn-version-compat"
            record_stage("unitycn-key", True, {
                "key_hex": key.hex(),
                "decrypted_signature": expected_sig.decode("ascii", "replace"),
            })
        except Exception as exc:
            fallback_error = f"{type(exc).__name__}: {exc}"
            RESULT["unity"]["cn_fallback_error"] = fallback_error
            RESULT["errors"].append({"stage": "unitycn-fallback", "error": fallback_error, "traceback": traceback.format_exc()})
            record_stage("unitycn-key", False, fallback_error)
            record_stage("unitypy-load", False, {
                "normal": normal_error,
                "fallback": fallback_error,
            })
            return

    counts = {}
    raw_objects = []
    for obj in objects:
        typ = obj.type.name
        counts[typ] = counts.get(typ, 0) + 1
        raw_objects.append({
            "path_id": obj.path_id,
            "type": typ,
        })
    RESULT["unity"]["load_ok"] = True
    RESULT["unity"]["object_count"] = len(objects)
    RESULT["unity"]["type_counts"] = dict(sorted(counts.items(), key=lambda kv: (-kv[1], kv[0])))
    RESULT["unity"]["objects"] = raw_objects[:5000]
    record_stage("unitypy-load", True, {
        "mode": RESULT["unity"].get("load_mode"),
        "object_count": len(objects),
        "type_counts": RESULT["unity"]["type_counts"],
    })

    texture_dir = DIST / "textures"
    texture_dir.mkdir(exist_ok=True)
    texture_exports = []
    object_details = []
    texture_errors = []

    for index, obj in enumerate(objects):
        typ = obj.type.name
        if typ not in ("Texture2D", "Sprite", "Material", "GameObject", "ParticleSystem", "ParticleSystemRenderer", "AnimationClip"):
            continue

        detail = {"path_id": obj.path_id, "type": typ}
        try:
            data = obj.read()
            name = object_name(data, obj)
            detail["name"] = name
        except Exception as exc:
            detail["read_error"] = f"{type(exc).__name__}: {exc}"
            object_details.append(detail)
            continue

        if typ == "Texture2D":
            try:
                image = data.image.convert("RGBA")
                filename = f"{index:04d}_Texture2D_{safe_name(name, str(obj.path_id))}.png"
                image.save(texture_dir / filename)
                detail["image"] = f"textures/{filename}"
                detail["width"], detail["height"] = image.size
                texture_exports.append({
                    "path_id": obj.path_id,
                    "type": typ,
                    "name": name,
                    "file": f"textures/{filename}",
                    "width": image.width,
                    "height": image.height,
                })
            except Exception as exc:
                detail["texture_error"] = f"{type(exc).__name__}: {exc}"
                texture_errors.append(detail["texture_error"])

        object_details.append(detail)

    RESULT["unity"]["object_details"] = object_details[:5000]
    RESULT["unity"]["texture_exports"] = texture_exports
    RESULT["unity"]["texture_errors"] = texture_errors[:200]
    record_stage("texture-export", True, {
        "exported": len(texture_exports),
        "errors": len(texture_errors),
    })

    # Build a simple contact sheet from real exported textures.
    if texture_exports:
        try:
            from PIL import Image, ImageDraw
            tiles = []
            for item in texture_exports[:80]:
                im = Image.open(DIST / item["file"]).convert("RGBA")
                im.thumbnail((180, 180))
                tile = Image.new("RGBA", (220, 225), (20, 20, 24, 255))
                tile.alpha_composite(im, ((220 - im.width) // 2, 8 + (180 - im.height) // 2))
                draw = ImageDraw.Draw(tile)
                label = f"{item['name']} {item['width']}x{item['height']}"[:38]
                draw.text((6, 194), label, fill=(245, 245, 245, 255))
                tiles.append(tile)
            cols = 4
            rows = (len(tiles) + cols - 1) // cols
            sheet = Image.new("RGBA", (cols * 220, rows * 225), (12, 12, 16, 255))
            for i, tile in enumerate(tiles):
                sheet.alpha_composite(tile, ((i % cols) * 220, (i // cols) * 225))
            sheet.save(DIST / "contact-sheet.png")
            record_stage("contact-sheet", True, {"tiles": len(tiles)})
        except Exception as exc:
            RESULT["errors"].append({"stage": "contact-sheet", "error": str(exc), "traceback": traceback.format_exc()})
            record_stage("contact-sheet", False, str(exc))

    RESULT["elapsed_seconds"] = round(time.time() - start, 2)
    write_result()

    texture_html = "".join(
        f"<figure><img src='/{html.escape(x['file'])}'><figcaption>{html.escape(x['name'])} — {x['width']}×{x['height']}</figcaption></figure>"
        for x in texture_exports
    )
    stages_html = "".join(
        f"<li><b>{html.escape(k)}</b>: {'OK' if v['ok'] else 'FAIL'} — {html.escape(str(v.get('detail',''))[:500])}</li>"
        for k, v in RESULT["stages"].items()
    )
    type_html = "".join(
        f"<li><code>{html.escape(k)}</code>: {v}</li>"
        for k, v in RESULT["unity"]["type_counts"].items()
    )
    exact_html = "".join(
        f"<li><code>{html.escape(x)}</code></li>"
        for x in RESULT["search"].get("rjhy", {}).get("matches", [])[:200]
    ) or "<li>No rjhy filename found</li>"

    page = f"""<!doctype html>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Kiếm Thế real VFX probe</title>
<style>
body{{font-family:system-ui,sans-serif;background:#111218;color:#eee;max-width:1280px;margin:auto;padding:24px}}
code{{overflow-wrap:anywhere}} a{{color:#9fd0ff}}
.gallery{{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px}}
figure{{margin:0;background:#1b1d26;padding:8px;border-radius:8px}}
img{{width:100%;height:220px;object-fit:contain;background:repeating-conic-gradient(#333 0 25%,#222 0 50%) 50%/20px 20px}}
figcaption{{font-size:12px;overflow-wrap:anywhere}}
</style>
<h1>Hồi Ức Kiếm Thế Mobile — real VFX asset probe</h1>
<p><b>Static extraction only.</b> APK/native code was never installed or executed.</p>
<p>Target bundle: <code>{html.escape(str(RESULT['target'].get('path','')))}</code></p>
<p><a href="/result.json">Full result.json</a>{' · <a href="/contact-sheet.png">contact sheet</a>' if texture_exports else ''}</p>
<h2>Stages</h2><ul>{stages_html}</ul>
<h2>Unity object types</h2><ul>{type_html}</ul>
<h2>Real textures from selected VFX bundle</h2><div class="gallery">{texture_html or '<p>No Texture2D exported in this bundle.</p>'}</div>
<h2>Exact filename matches for old rjhy stem</h2><ul>{exact_html}</ul>
"""
    (DIST / "index.html").write_text(page, encoding="utf-8")

    TMP_BUNDLE.unlink(missing_ok=True)
    TMP_BUNDLE_PATCHED.unlink(missing_ok=True)
    TMP_GLOBAL_METADATA.unlink(missing_ok=True)
    TMP_APK.unlink(missing_ok=True)
    log("probe complete")


if __name__ == "__main__":
    try:
        main()
    except BaseException as exc:
        DIST.mkdir(parents=True, exist_ok=True)
        RESULT["errors"].append({
            "stage": "outer",
            "error": f"{type(exc).__name__}: {exc}",
            "traceback": traceback.format_exc(),
        })
        write_result()
        (DIST / "index.html").write_text(
            "<meta charset='utf-8'><h1>Probe failed</h1><pre>" +
            html.escape(traceback.format_exc()) + "</pre>",
            encoding="utf-8",
        )
        print(traceback.format_exc(), flush=True)
        sys.exit(0)
