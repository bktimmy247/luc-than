#!/usr/bin/env python3
from __future__ import annotations

import base64
import hashlib
import json
import shutil
import urllib.parse
import urllib.request
import zipfile
import zlib
from collections import Counter, defaultdict
from pathlib import Path

FILE_ID = "1AE1YRl6lLdxu2ZS_f_COWGwthKphwIVY"
EXPECTED_APK_SIZE = 774_711_818
EXPECTED_APK_SHA256 = "0b68970e04728f62fbce8c86bf00dc1ef38097485b2e730d53a21cef1f3dc6c2"
DIRECT_URLS = [
    f"https://drive.usercontent.google.com/download?id={FILE_ID}&export=download&confirm=t",
    f"https://drive.google.com/uc?export=download&confirm=t&id={FILE_ID}",
]
ROOT = Path(__file__).resolve().parents[1]
APK = Path("/tmp/HoiUcKiemThe.apk")
OUTPUT_ROOT = ROOT / ".vercel" / "output"
STATIC_ROOT = OUTPUT_ROOT / "static"

INTEREST_EXT = {
    ".png", ".jpg", ".jpeg", ".webp", ".tga", ".dds", ".ktx", ".ktx2",
    ".wav", ".ogg", ".mp3", ".aac", ".mp4",
    ".json", ".xml", ".txt", ".bytes", ".shader", ".mat", ".prefab", ".asset",
    ".anim", ".controller", ".csv", ".lua",
}
KEYWORDS = ("effect", "vfx", "skill", "shader", "particle", "texture", "fight", "bullet", "sound")


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(8 * 1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def stream_download(url: str, dest: Path) -> int:
    req = urllib.request.Request(
        url,
        headers={"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124 Safari/537.36"},
    )
    with urllib.request.urlopen(req, timeout=180) as resp, dest.open("wb") as out:
        total = 0
        while True:
            chunk = resp.read(8 * 1024 * 1024)
            if not chunk:
                break
            out.write(chunk)
            total += len(chunk)
        return total


def download_apk() -> dict:
    APK.unlink(missing_ok=True)
    errors = []
    for url in DIRECT_URLS:
        try:
            size = stream_download(url, APK)
            if size != EXPECTED_APK_SIZE:
                errors.append(f"{urllib.parse.urlsplit(url).netloc}: {size} bytes")
                APK.unlink(missing_ok=True)
                continue
            digest = sha256_file(APK)
            if digest != EXPECTED_APK_SHA256:
                raise ValueError(f"APK SHA-256 mismatch: {digest}")
            return {"bytes": size, "sha256": digest, "source_host": urllib.parse.urlsplit(url).netloc}
        except Exception as exc:
            errors.append(f"{urllib.parse.urlsplit(url).netloc}: {type(exc).__name__}: {exc}")
            APK.unlink(missing_ok=True)
    raise RuntimeError("APK download failed: " + " | ".join(errors))


def ext_for(path: str) -> str:
    name = path.rsplit("/", 1)[-1]
    if "." not in name:
        return "<none>"
    return "." + name.rsplit(".", 1)[-1].lower()


def family_for(path: str) -> str:
    parts = path.split("/")
    if len(parts) >= 5 and parts[:4] == ["assets", "Android", "Data", "Resources"]:
        return "Resources/" + parts[4]
    return "/".join(parts[:4]) if len(parts) >= 4 else path


def main() -> None:
    shutil.rmtree(OUTPUT_ROOT, ignore_errors=True)
    STATIC_ROOT.mkdir(parents=True, exist_ok=True)
    report = {
        "scope": "Chân Mệnh static inventory of non-Unity3D APK entries",
        "safety": "ZIP central-directory metadata only; no native execution, no decrypt/bypass.",
        "apk": None,
        "zip_file_entries": 0,
        "unity3d_entries": 0,
        "non_unity3d_files": 0,
        "extension_counts": {},
        "family_counts": {},
        "interesting_extension_counts": {},
        "vfx_related_plain_files": [],
        "interesting_plain_files": [],
        "png_files": [],
        "ogg_files": [],
        "xml_prefix_counts": {},
        "errors": [],
    }
    try:
        report["apk"] = download_apk()
        with zipfile.ZipFile(APK) as zf:
            files = [i for i in zf.infolist() if not i.is_dir()]
            report["zip_file_entries"] = len(files)
            unity = [i for i in files if i.filename.endswith(".unity3d")]
            plain = [i for i in files if not i.filename.endswith(".unity3d")]
            report["unity3d_entries"] = len(unity)
            report["non_unity3d_files"] = len(plain)

            ext_counts = Counter(ext_for(i.filename) for i in plain)
            fam_counts = Counter(family_for(i.filename) for i in plain)
            report["extension_counts"] = dict(sorted(ext_counts.items(), key=lambda x: (-x[1], x[0])))
            report["family_counts"] = dict(sorted(fam_counts.items(), key=lambda x: (-x[1], x[0])))

            interesting = []
            vfx_related = []
            for i in plain:
                ext = ext_for(i.filename)
                row = {
                    "path": i.filename,
                    "bytes": i.file_size,
                    "compressed_bytes": i.compress_size,
                    "zip_method": i.compress_type,
                    "ext": ext,
                }
                low = i.filename.lower()
                if ext in INTEREST_EXT:
                    interesting.append(row)
                if any(k in low for k in KEYWORDS):
                    vfx_related.append(row)

            report["interesting_extension_counts"] = dict(Counter(r["ext"] for r in interesting))
            report["interesting_plain_files_total"] = len(interesting)
            report["vfx_related_plain_files_total"] = len(vfx_related)

            png_rows = []
            ogg_rows = []
            xml_prefixes = Counter()
            for i in plain:
                ext = ext_for(i.filename)
                if ext == ".png":
                    png_rows.append({
                        "path": i.filename,
                        "bytes": i.file_size,
                        "compressed_bytes": i.compress_size,
                    })
                elif ext == ".ogg":
                    ogg_rows.append({
                        "path": i.filename,
                        "bytes": i.file_size,
                        "compressed_bytes": i.compress_size,
                    })
                elif ext == ".xml":
                    parts = i.filename.split("/")
                    prefix = "/".join(parts[:3]) if len(parts) >= 3 else i.filename
                    xml_prefixes[prefix] += 1
            report["png_files"] = sorted(png_rows, key=lambda r: (-r["bytes"], r["path"]))[:80]
            report["ogg_files"] = sorted(ogg_rows, key=lambda r: r["path"])
            report["xml_prefix_counts"] = dict(xml_prefixes)
            report["vfx_related_plain_files"] = sorted(
                vfx_related, key=lambda r: (r["path"].lower(), r["bytes"])
            )[:120]
            report["interesting_plain_files"] = sorted(
                interesting, key=lambda r: (-r["bytes"], r["path"].lower())
            )[:120]

    except Exception as exc:
        report["errors"].append(f"{type(exc).__name__}: {exc}")
    finally:
        APK.unlink(missing_ok=True)

    (STATIC_ROOT / "nonbundle-inventory.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    (STATIC_ROOT / "index.html").write_text(
        "<!doctype html><meta charset='utf-8'><title>Non-bundle inventory</title>"
        "<pre>non-Unity3D inventory complete</pre>",
        encoding="utf-8",
    )

    route_report = {
        "apk": report.get("apk"),
        "zip_file_entries": report.get("zip_file_entries"),
        "unity3d_entries": report.get("unity3d_entries"),
        "non_unity3d_files": report.get("non_unity3d_files"),
        "extension_counts": dict(list((report.get("extension_counts") or {}).items())[:30]),
        "interesting_extension_counts": report.get("interesting_extension_counts"),
        "interesting_plain_files_total": report.get("interesting_plain_files_total", 0),
        "vfx_related_plain_files_total": report.get("vfx_related_plain_files_total", 0),
        "vfx_related_plain_files": [
            {"path": r["path"], "bytes": r["bytes"], "ext": r["ext"]}
            for r in (report.get("vfx_related_plain_files") or [])[:20]
        ],
        "png_files": (report.get("png_files") or [])[:12],
        "ogg_files": report.get("ogg_files") or [],
        "xml_prefix_counts": report.get("xml_prefix_counts") or {},
        "errors": report.get("errors"),
    }
    packed = zlib.compress(
        json.dumps(route_report, ensure_ascii=True, separators=(",", ":")).encode("utf-8"), 9
    )
    token = base64.urlsafe_b64encode(packed).decode("ascii").rstrip("=")
    config = {
        "version": 3,
        "routes": [
            {
                "src": "/nonbundle-scan-report",
                "status": 307,
                "headers": {"Location": "https://vercel.com/__nonbundlemeta/" + token},
            },
            {"handle": "filesystem"},
        ],
    }
    (OUTPUT_ROOT / "config.json").write_text(
        json.dumps(config, separators=(",", ":")), encoding="utf-8"
    )
    print("NONBUNDLE_SCAN_SUMMARY " + json.dumps({
        "zip_files": report["zip_file_entries"],
        "unity3d": report["unity3d_entries"],
        "plain": report["non_unity3d_files"],
        "errors": report["errors"],
        "token_chars": len(token),
    }, separators=(",", ":")), flush=True)


if __name__ == "__main__":
    main()
