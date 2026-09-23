#!/usr/bin/env python3
from __future__ import annotations

import collections
import hashlib
import html
import json
import os
import re
import shutil
import subprocess
import sys
import time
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
TMP = Path("/tmp/HoiUcKiemThe.apk")

INTEREST_WORDS = (
    "effect", "vfx", "skill", "particle", "shader", "spine", "sprite",
    "bundle", "assetbundle", "addressable", "streamingassets", "patch",
    "update", "manifest", "catalog", "lua", "script", "config", "setting",
    "audio", "sound", "res/", "assets/", "lib/", ".spr", ".pak"
)

MEDIA_EXTS = {
    ".spr", ".pak", ".png", ".jpg", ".jpeg", ".webp", ".ktx", ".ktx2",
    ".pvr", ".astc", ".dds", ".tga", ".atlas", ".skel", ".spine",
    ".bundle", ".unity3d", ".asset", ".assets", ".ab", ".bytes",
    ".prefab", ".mat", ".shader", ".wav", ".ogg", ".mp3", ".bank",
}

URL_BYTES_RE = re.compile(rb"https?://[^\x00\s\"'<>]{5,500}")


def log(msg: str) -> None:
    print(f"[apk-probe] {msg}", flush=True)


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
            if total and total % (128 * 1024 * 1024) < 8 * 1024 * 1024:
                log(f"downloaded {total / 1024 / 1024:.0f} MiB")
        return total


def download_apk() -> None:
    TMP.unlink(missing_ok=True)
    errors = []
    for url in DIRECT_URLS:
        try:
            log(f"trying direct Google Drive download: {urllib.parse.urlsplit(url).netloc}")
            size = stream_download(url, TMP)
            if size == EXPECTED_SIZE:
                log("direct download size verified")
                return
            errors.append(f"{url}: got {size} bytes")
            TMP.unlink(missing_ok=True)
        except Exception as exc:
            errors.append(f"{url}: {type(exc).__name__}: {exc}")
            TMP.unlink(missing_ok=True)

    log("direct download did not yield expected APK; falling back to gdown")
    try:
        subprocess.run(
            [sys.executable, "-m", "pip", "install", "--quiet", "--disable-pip-version-check", "gdown"],
            check=True,
            timeout=180,
        )
        subprocess.run(
            [sys.executable, "-m", "gdown", "--fuzzy", VIEW_URL, "-O", str(TMP)],
            check=True,
            timeout=1200,
        )
        size = TMP.stat().st_size
        if size != EXPECTED_SIZE:
            raise RuntimeError(f"gdown size mismatch: {size} != {EXPECTED_SIZE}")
        log("gdown download size verified")
        return
    except Exception as exc:
        errors.append(f"gdown: {type(exc).__name__}: {exc}")
        raise RuntimeError("APK download failed: " + " | ".join(errors))


def human_bytes(n: int) -> str:
    x = float(n)
    for unit in ("B", "KiB", "MiB", "GiB"):
        if x < 1024 or unit == "GiB":
            return f"{x:.2f} {unit}"
        x /= 1024
    return str(n)


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(8 * 1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def sanitize_url(raw: str) -> str | None:
    try:
        p = urllib.parse.urlsplit(raw)
        if p.scheme not in ("http", "https") or not p.netloc:
            return None
        path = p.path[:300]
        return urllib.parse.urlunsplit((p.scheme, p.netloc, path, "", ""))
    except Exception:
        return None


def engine_fingerprints(names: list[str]) -> list[str]:
    lows = [n.lower() for n in names]
    joined = "\n".join(lows)
    found = []
    if "libunity.so" in joined or "assets/bin/data/" in joined or "global-metadata.dat" in joined:
        found.append("Unity")
    if "libil2cpp.so" in joined:
        found.append("Unity IL2CPP")
    if "libue4.so" in joined or ".ucas" in joined or ".utoc" in joined:
        found.append("Unreal Engine")
    if "libcocos2dcpp.so" in joined or "cocos2d" in joined:
        found.append("Cocos2d-x")
    if any(n.endswith(".skel") or n.endswith(".atlas") or "/spine/" in n for n in lows):
        found.append("Spine assets")
    return found


def read_urls_from_member(zf: zipfile.ZipFile, info: zipfile.ZipInfo, cap: int = 300) -> set[str]:
    result: set[str] = set()
    try:
        with zf.open(info) as f:
            data = f.read()
    except Exception:
        return result
    for m in URL_BYTES_RE.finditer(data):
        raw = m.group().decode("utf-8", "ignore")
        clean = sanitize_url(raw)
        if clean:
            result.add(clean)
            if len(result) >= cap:
                break
    return result


def main() -> None:
    start = time.time()
    DIST.mkdir(parents=True, exist_ok=True)
    for p in DIST.iterdir():
        if p.is_dir():
            shutil.rmtree(p)
        else:
            p.unlink()

    download_apk()
    actual_size = TMP.stat().st_size
    digest = sha256_file(TMP)
    log(f"APK SHA-256 {digest}")

    with zipfile.ZipFile(TMP) as zf:
        infos = [i for i in zf.infolist() if not i.is_dir()]
        names = [i.filename for i in infos]
        engines = engine_fingerprints(names)
        ext_count = collections.Counter()
        ext_bytes = collections.Counter()
        top_count = collections.Counter()
        top_bytes = collections.Counter()
        interesting = []
        media = []
        native_libs = []
        urls: set[str] = set()

        for info in infos:
            name = info.filename
            low = name.lower()
            ext = Path(name).suffix.lower() or "<none>"
            top = name.split("/", 1)[0]
            ext_count[ext] += 1
            ext_bytes[ext] += info.file_size
            top_count[top] += 1
            top_bytes[top] += info.file_size

            if any(w in low for w in INTEREST_WORDS):
                interesting.append(info)
            if ext in MEDIA_EXTS:
                media.append(info)
            if low.startswith("lib/") and low.endswith(".so"):
                native_libs.append(info)

        # Scan only DEX + native libraries for URL/CDN/patch clues.
        scan_targets = [
            i for i in infos
            if (Path(i.filename).name.startswith("classes") and i.filename.lower().endswith(".dex"))
            or (i.filename.lower().startswith("lib/") and i.filename.lower().endswith(".so"))
        ]
        for idx, info in enumerate(scan_targets):
            if info.file_size > 250 * 1024 * 1024:
                continue
            urls |= read_urls_from_member(zf, info, cap=2000)
            if idx % 10 == 0:
                log(f"URL scan {idx + 1}/{len(scan_targets)}")

        largest = sorted(infos, key=lambda x: x.file_size, reverse=True)[:100]
        media_ext_count = collections.Counter(Path(i.filename).suffix.lower() or "<none>" for i in media)
        media_ext_bytes = collections.Counter()
        for i in media:
            media_ext_bytes[Path(i.filename).suffix.lower() or "<none>"] += i.file_size

        report = {
            "source": {
                "drive_file_id": FILE_ID,
                "expected_bytes": EXPECTED_SIZE,
                "actual_bytes": actual_size,
                "sha256": digest,
            },
            "zip_entries": len(infos),
            "engine_fingerprints": engines,
            "native_library_count": len(native_libs),
            "interesting_path_count": len(interesting),
            "media_asset_count": len(media),
            "url_count": len(urls),
            "elapsed_seconds": round(time.time() - start, 2),
            "top_level": [
                {"name": k, "files": top_count[k], "bytes": top_bytes[k]}
                for k in sorted(top_count, key=lambda k: top_bytes[k], reverse=True)
            ],
            "extensions": [
                {"ext": k, "files": ext_count[k], "bytes": ext_bytes[k]}
                for k in sorted(ext_count, key=lambda k: ext_bytes[k], reverse=True)[:80]
            ],
            "media_extensions": [
                {"ext": k, "files": media_ext_count[k], "bytes": media_ext_bytes[k]}
                for k in sorted(media_ext_count, key=lambda k: media_ext_bytes[k], reverse=True)
            ],
            "largest_entries": [
                {"path": i.filename, "bytes": i.file_size, "compressed_bytes": i.compress_size}
                for i in largest
            ],
            "native_libraries": [
                {"path": i.filename, "bytes": i.file_size, "compressed_bytes": i.compress_size}
                for i in native_libs
            ],
            "interesting_paths": [
                {"path": i.filename, "bytes": i.file_size}
                for i in sorted(interesting, key=lambda x: x.file_size, reverse=True)[:8000]
            ],
            "urls": sorted(urls)[:5000],
        }

    (DIST / "report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")

    rows = "\n".join(
        f"<tr><td><code>{html.escape(x['path'])}</code></td><td>{human_bytes(x['bytes'])}</td></tr>"
        for x in report["largest_entries"][:60]
    )
    media_rows = "\n".join(
        f"<tr><td><code>{html.escape(x['ext'])}</code></td><td>{x['files']}</td><td>{human_bytes(x['bytes'])}</td></tr>"
        for x in report["media_extensions"]
    )
    urls_html = "\n".join(f"<li><code>{html.escape(u)}</code></li>" for u in report["urls"][:300])

    page = f"""<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Hồi Ức Kiếm Thế APK static probe</title>
<style>
body{{font-family:system-ui,sans-serif;max-width:1200px;margin:32px auto;padding:0 20px;line-height:1.5}}
code{{overflow-wrap:anywhere}} table{{border-collapse:collapse;width:100%}} th,td{{border:1px solid #ccc;padding:6px;text-align:left}}
.ok{{font-weight:700}} .muted{{opacity:.7}}
</style>
<h1>Hồi Ức Kiếm Thế APK — static probe</h1>
<p class="ok">Static only: APK was downloaded, hashed and read as ZIP. Nothing from the APK was executed.</p>
<ul>
<li>Bytes: {actual_size:,}</li>
<li>SHA-256: <code>{digest}</code></li>
<li>ZIP entries: {len(infos):,}</li>
<li>Engine: {html.escape(", ".join(engines) if engines else "not identified from paths")}</li>
<li>Native libs: {len(native_libs)}</li>
<li>Interesting paths: {len(interesting):,}</li>
<li>Media-like assets: {len(media):,}</li>
<li>URLs/CDN clues: {len(urls):,}</li>
<li>Elapsed: {report["elapsed_seconds"]} s</li>
</ul>
<p><a href="/report.json">Full JSON report</a></p>
<h2>Media/resource extensions</h2>
<table><tr><th>Ext</th><th>Files</th><th>Bytes</th></tr>{media_rows}</table>
<h2>Largest APK entries</h2>
<table><tr><th>Path</th><th>Bytes</th></tr>{rows}</table>
<h2>URLs / CDN / patch clues</h2>
<ul>{urls_html}</ul>
<p class="muted">Temporary research preview. No APK bytes are served.</p>
</html>"""
    (DIST / "index.html").write_text(page, encoding="utf-8")

    TMP.unlink(missing_ok=True)
    log("probe complete; APK temp file removed")


if __name__ == "__main__":
    main()
