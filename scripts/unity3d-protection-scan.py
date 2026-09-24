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
RESOURCE_PREFIX = "assets/Android/Data/Resources/"
DIRECT_URLS = [
    f"https://drive.usercontent.google.com/download?id={FILE_ID}&export=download&confirm=t",
    f"https://drive.google.com/uc?export=download&confirm=t&id={FILE_ID}",
]
ROOT = Path(__file__).resolve().parents[1]
APK = Path("/tmp/HoiUcKiemThe.apk")
OUTPUT_ROOT = ROOT / ".vercel" / "output"
STATIC_ROOT = OUTPUT_ROOT / "static"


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


def read_cstr(data: bytes, pos: int):
    end = data.find(b"\x00", pos)
    if end < 0:
        raise ValueError("unterminated header string")
    return data[pos:end].decode("ascii", "replace"), end + 1


def parse_header(raw: bytes) -> dict:
    pos = 0
    sig, pos = read_cstr(raw, pos)
    if sig != "UnityFS":
        return {"signature": sig, "supported_header": False}
    fmt = int.from_bytes(raw[pos:pos+4], "big"); pos += 4
    player, pos = read_cstr(raw, pos)
    engine, pos = read_cstr(raw, pos)
    declared = int.from_bytes(raw[pos:pos+8], "big"); pos += 8
    cbi = int.from_bytes(raw[pos:pos+4], "big"); pos += 4
    ubi = int.from_bytes(raw[pos:pos+4], "big"); pos += 4
    flags = int.from_bytes(raw[pos:pos+4], "big"); pos += 4
    return {
        "signature": sig,
        "supported_header": True,
        "format": fmt,
        "player_version": player,
        "engine_version": engine,
        "declared_total_size": declared,
        "compressed_block_info_size": cbi,
        "uncompressed_block_info_size": ubi,
        "flags": flags,
        "flags_hex": f"0x{flags:08x}",
        "protected_0x200": bool(flags & 0x200),
    }


def family_for(path: str) -> str:
    if path.startswith(RESOURCE_PREFIX):
        rel = path[len(RESOURCE_PREFIX):]
        leaf = rel.split("/", 1)[0] if "/" in rel else "<root>"
        return "Resources/" + leaf
    parts = path.split("/")
    return "/".join(parts[:4]) if len(parts) >= 4 else path


def rank_candidate(row: dict):
    # Prefer Effect assets, then moderate sizes for quick inspection.
    fam = row.get("family", "")
    fam_rank = 0 if fam.lower() == "effect" else 1
    size = row["bytes"]
    return (fam_rank, abs(size - 1_000_000), size, row["path"])


def main() -> None:
    shutil.rmtree(OUTPUT_ROOT, ignore_errors=True)
    STATIC_ROOT.mkdir(parents=True, exist_ok=True)
    report = {
        "scope": "Chân Mệnh static whole-APK Unity3D protection scan in temporary Lục Thần Vercel sandbox",
        "safety": "ZIP + UnityFS header inspection only; no native execution, no key discovery, no decryption.",
        "resource_prefix": RESOURCE_PREFIX,
        "apk": None,
        "total_unity3d_entries": 0,
        "unityfs_supported": 0,
        "protected_0x200": 0,
        "unprotected_no_0x200": 0,
        "unsupported_or_error": 0,
        "engines": {},
        "flag_counts": {},
        "families": {},
        "shortlist_unprotected": [],
        "errors": [],
    }
    try:
        report["apk"] = download_apk()
        rows = []
        with zipfile.ZipFile(APK) as zf:
            infos = [
                i for i in zf.infolist()
                if i.filename.endswith(".unity3d")
            ]
            report["total_unity3d_entries"] = len(infos)
            for info in infos:
                try:
                    with zf.open(info) as fh:
                        raw = fh.read(256)
                    header = parse_header(raw)
                    rows.append({
                        "path": info.filename,
                        "family": family_for(info.filename),
                        "bytes": info.file_size,
                        "compressed_bytes": info.compress_size,
                        "zip_method": info.compress_type,
                        "signature": header.get("signature"),
                        "engine_version": header.get("engine_version"),
                        "flags": header.get("flags"),
                        "flags_hex": header.get("flags_hex"),
                        "protected_0x200": header.get("protected_0x200"),
                        "supported_header": header.get("supported_header", False),
                    })
                except Exception as exc:
                    rows.append({
                        "path": info.filename,
                        "family": family_for(info.filename),
                        "bytes": info.file_size,
                        "error": f"{type(exc).__name__}: {exc}",
                        "supported_header": False,
                    })

        supported = [r for r in rows if r.get("supported_header")]
        protected = [r for r in supported if r.get("protected_0x200")]
        unprotected = [r for r in supported if not r.get("protected_0x200")]
        unsupported = [r for r in rows if not r.get("supported_header")]

        report["unityfs_supported"] = len(supported)
        report["protected_0x200"] = len(protected)
        report["unprotected_no_0x200"] = len(unprotected)
        report["unsupported_or_error"] = len(unsupported)
        report["engines"] = dict(Counter(r.get("engine_version") or "<none>" for r in supported))
        report["flag_counts"] = dict(Counter(r.get("flags_hex") or "<none>" for r in supported))

        family_rows = defaultdict(list)
        for row in rows:
            family_rows[row["family"]].append(row)
        families = {}
        for family, items in sorted(family_rows.items()):
            fs = [r for r in items if r.get("supported_header")]
            fp = [r for r in fs if r.get("protected_0x200")]
            fu = [r for r in fs if not r.get("protected_0x200")]
            families[family] = {
                "total": len(items),
                "unityfs_supported": len(fs),
                "protected_0x200": len(fp),
                "unprotected_no_0x200": len(fu),
                "unsupported_or_error": len(items) - len(fs),
            }
        report["families"] = families

        # Keep the redirect metadata bounded while preserving every directly
        # readable candidate when counts are small.
        shortlist = sorted(unprotected, key=rank_candidate)
        report["shortlist_unprotected"] = shortlist[:100]
        if len(shortlist) > 100:
            report["shortlist_truncated"] = len(shortlist) - 100

    except Exception as exc:
        report["errors"].append(f"{type(exc).__name__}: {exc}")
    finally:
        APK.unlink(missing_ok=True)

    (STATIC_ROOT / "scan.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    (STATIC_ROOT / "index.html").write_text(
        "<!doctype html><meta charset='utf-8'><title>Unity3D protection scan</title>"
        "<pre>static global unity3d protection scan complete</pre>",
        encoding="utf-8",
    )
    route_report = {
        "apk": report.get("apk"),
        "total_unity3d_entries": report.get("total_unity3d_entries"),
        "unityfs_supported": report.get("unityfs_supported"),
        "protected_0x200": report.get("protected_0x200"),
        "unprotected_no_0x200": report.get("unprotected_no_0x200"),
        "unsupported_or_error": report.get("unsupported_or_error"),
        "engines": report.get("engines"),
        "flag_counts": report.get("flag_counts"),
        "families": report.get("families"),
        "shortlist_unprotected": (report.get("shortlist_unprotected") or [])[:20],
        "shortlist_truncated": report.get("shortlist_truncated", 0),
        "errors": report.get("errors"),
    }
    packed = zlib.compress(
        json.dumps(route_report, ensure_ascii=True, separators=(",", ":")).encode("utf-8"),
        9,
    )
    token = base64.urlsafe_b64encode(packed).decode("ascii").rstrip("=")
    config = {
        "version": 3,
        "routes": [
            {
                "src": "/unity3d-scan-report",
                "status": 307,
                "headers": {"Location": "https://vercel.com/__scanmeta/" + token},
            },
            {"handle": "filesystem"},
        ],
    }
    (OUTPUT_ROOT / "config.json").write_text(json.dumps(config, separators=(",", ":")), encoding="utf-8")
    print("UNITY3D_SCAN_SUMMARY " + json.dumps({
        "total": report["total_unity3d_entries"],
        "supported": report["unityfs_supported"],
        "protected": report["protected_0x200"],
        "unprotected": report["unprotected_no_0x200"],
        "unsupported": report["unsupported_or_error"],
        "errors": report["errors"],
        "route_token_chars": len(token),
    }, separators=(",", ":")), flush=True)


if __name__ == "__main__":
    main()
