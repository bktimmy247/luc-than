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
TMP_IL2CPP = Path("/tmp/libil2cpp.so")
TMP_UNITY = Path("/tmp/libunity.so")
TMP_IL2CPP_DUMPER = Path("/tmp/Il2CppDumper-Python")
TMP_IL2CPP_DUMP = Path("/tmp/il2cpp-dump")
GLOBAL_METADATA_PATH = "assets/bin/Data/Managed/Metadata/global-metadata.dat"

DEFAULT_TARGET = "assets/Android/Data/Resources/Effect/fightskill/wudang/wd_120_wjgz_b.unity3d"
SEARCH_TERMS = (
    "rjhy",
    "wd_90",
    "/wudang/",
    "/shaolin/",
    "Effect/fightskill/",
)

# Temporary sandbox verification gate. Vercel is considered READY only when
# the selected real VFX bundle reaches this milestone.
STRICT_GATE = "report"
RUN_IL2CPP_DUMPER = True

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


def _verify_unitycn_candidates(candidates, key_sig: bytes, data_sig: bytes, archive_mgr, meta: dict):
    seen = set()
    checked = 0
    source_counts = {}
    preview = []

    for cand, source in candidates:
        if not isinstance(cand, (bytes, bytearray)) or len(cand) != 16:
            continue
        cand = bytes(cand)
        if cand in seen:
            continue
        seen.add(cand)
        checked += 1
        source_counts[source] = source_counts.get(source, 0) + 1
        if len(preview) < 80:
            preview.append({"source": source, "hex": cand.hex()})
        try:
            sig = archive_mgr.decrypt_key(key_sig, data_sig, cand)
        except Exception:
            continue
        if sig == archive_mgr.UNITY3D_SIGNATURE:
            meta["checked_candidates"] = checked
            meta["source_counts"] = source_counts
            meta["candidate_preview"] = preview
            meta["matched_key_hex"] = cand.hex()
            meta["matched_source"] = source
            try:
                meta["matched_key_text"] = cand.decode("utf-8")
            except Exception:
                meta["matched_key_text"] = None
            return cand

    meta["checked_candidates"] = checked
    meta["source_counts"] = source_counts
    meta["candidate_preview"] = preview
    return None


def _generic_16_byte_candidates(data: bytes, source_prefix: str, cap: int = 60000):
    yielded = 0

    # Exact 16-byte C strings and 32-char hex strings are high-confidence candidates.
    for raw in data.split(bytes([0])):
        if len(raw) == 16:
            yield raw, f"{source_prefix}:nul16"
            yielded += 1
        elif len(raw) == 32 and re.fullmatch(rb"[0-9A-Fa-f]{32}", raw):
            try:
                yield bytes.fromhex(raw.decode("ascii")), f"{source_prefix}:hex32"
                yielded += 1
            except Exception:
                pass
        if yielded >= cap:
            return

    # UnityPy's stock brute-force only considers \\w{16}; broaden this to
    # printable ASCII so keys containing punctuation are not missed.
    token_rx = re.compile(rb"(?=([!-~]{16}))")
    for match in token_rx.finditer(data):
        yield match.group(1), f"{source_prefix}:printable16"
        yielded += 1
        if yielded >= cap:
            return


def _focused_string_candidates(data: bytes, source: str):
    # Exact printable strings, typical DEX/native string constants.
    for match in re.finditer(rb"[\x20-\x7e]{4,128}", data):
        raw = match.group(0)
        if len(raw) == 16:
            yield raw, f"{source}:ascii16"
        elif len(raw) == 32 and re.fullmatch(rb"[0-9A-Fa-f]{32}", raw):
            try:
                yield bytes.fromhex(raw.decode("ascii")), f"{source}:hex32"
            except Exception:
                pass

        low = raw.lower()
        if any(word in low for word in (b"key", b"decrypt", b"encrypt", b"assetbundle", b"unitycn", b"password")):
            for token in re.split(rb"[^!-~]+|[=,:;{}\[\]\(\)\"']", raw):
                if len(token) == 16:
                    yield token, f"{source}:keyword-token16"
                elif len(token) == 32 and re.fullmatch(rb"[0-9A-Fa-f]{32}", token):
                    try:
                        yield bytes.fromhex(token.decode("ascii")), f"{source}:keyword-hex32"
                    except Exception:
                        pass

    # Some native binaries contain managed-looking constants as UTF-16LE.
    for match in re.finditer(rb"(?:(?:[\x20-\x7e])\x00){16}", data):
        yield match.group(0)[::2], f"{source}:utf16le16"


def scan_apk_for_unitycn_key(apk_path: Path, key_sig: bytes, data_sig: bytes, archive_mgr):
    probe = {
        "files_scanned": 0,
        "bytes_scanned": 0,
        "categories": {},
        "matched_source": None,
    }
    text_exts = {
        ".json", ".xml", ".txt", ".ini", ".cfg", ".conf", ".lua", ".bytes",
        ".dat", ".csv", ".tsv", ".yaml", ".yml", ".properties", ".js", ".config",
    }
    max_total = 420 * 1024 * 1024

    with zipfile.ZipFile(apk_path) as zf:
        infos = []
        for info in zf.infolist():
            if info.is_dir():
                continue
            name = info.filename
            low = name.lower()
            suffix = Path(low).suffix
            is_dex = Path(low).name.startswith("classes") and low.endswith(".dex")
            is_native = low.startswith("lib/") and low.endswith(".so")
            is_text = suffix in text_exts
            is_named = (
                info.file_size <= 8 * 1024 * 1024
                and any(word in low for word in ("key", "encrypt", "decrypt", "config", "setting", "patch", "version", "bundle"))
                and not low.endswith(".unity3d")
            )
            if is_dex or is_native or is_text or is_named:
                infos.append((0 if is_dex else 1 if is_native else 2, info))

        infos.sort(key=lambda item: (item[0], item[1].file_size, item[1].filename))

        for category, info in infos:
            if probe["bytes_scanned"] >= max_total:
                break
            if info.file_size > 180 * 1024 * 1024:
                continue
            try:
                data = zf.read(info)
            except Exception:
                continue

            label = "dex" if category == 0 else "native" if category == 1 else "config"
            probe["files_scanned"] += 1
            probe["bytes_scanned"] += len(data)
            probe["categories"][label] = probe["categories"].get(label, 0) + 1

            submeta = {}
            key = _verify_unitycn_candidates(
                _focused_string_candidates(data, info.filename),
                key_sig,
                data_sig,
                archive_mgr,
                submeta,
            )
            if key:
                probe["matched_source"] = submeta.get("matched_source")
                probe["matched_key_hex"] = key.hex()
                probe["matched_file"] = info.filename
                return key, probe

    return None, probe


def find_unitycn_key(metadata_path: Path, native_path: Path | None, key_sig: bytes, data_sig: bytes, archive_mgr):
    data = metadata_path.read_bytes()
    candidates = []
    meta = {"sources": {}}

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

        literal_count = 0
        if sanity == 0xFAB11BAF and 0 <= lit_off < len(data) and 0 <= lit_data_off < len(data):
            end = min(len(data), lit_off + lit_size)
            literal_data_end = min(len(data), lit_data_off + lit_data_size)
            for pos in range(lit_off, end - 7, 8):
                length, data_index = struct.unpack_from("<II", data, pos)
                if length != 16:
                    continue
                s = lit_data_off + data_index
                e = s + 16
                if s >= lit_data_off and e <= literal_data_end:
                    candidates.append((data[s:e], "metadata:string-literal16"))
                    literal_count += 1

        string_count = 0
        if sanity == 0xFAB11BAF and 0 <= str_off < len(data):
            table = data[str_off:min(len(data), str_off + str_size)]
            for raw in table.split(bytes([0])):
                if len(raw) == 16:
                    candidates.append((raw, "metadata:string-table16"))
                    string_count += 1
                elif len(raw) == 32 and re.fullmatch(rb"[0-9A-Fa-f]{32}", raw):
                    try:
                        candidates.append((bytes.fromhex(raw.decode("ascii")), "metadata:string-table-hex32"))
                        string_count += 1
                    except Exception:
                        pass

        meta["sources"]["metadata_structured"] = {
            "literal16": literal_count,
            "string_or_hex": string_count,
        }

    candidates.extend(_generic_16_byte_candidates(data, "metadata", cap=70000))
    key = _verify_unitycn_candidates(candidates, key_sig, data_sig, archive_mgr, meta)
    if key:
        return key, meta

    if native_path is not None and native_path.exists():
        native = native_path.read_bytes()
        meta["sources"]["native_bytes"] = len(native)
        native_candidates = _generic_16_byte_candidates(native, "libil2cpp", cap=90000)
        key = _verify_unitycn_candidates(native_candidates, key_sig, data_sig, archive_mgr, meta)
        if key:
            return key, meta

    return None, meta


def scan_runtime_markers(metadata_path: Path, native_paths: list[Path] | None = None):
    terms = (
        b"SetAssetBundleDecryptKey",
        b"AssetBundleDecryptKey",
        b"AssetBundle",
        b"Decrypt",
        b"Encrypt",
        b"UnityCN",
        b"decrypt",
        b"encrypt",
        b"AES",
        b"Key",
    )
    report = {"metadata": [], "native": []}

    def scan_blob(data: bytes, source: str, target: list, cap_per_term: int = 24):
        lower = data.lower()
        for term in terms:
            needle = term.lower()
            start = 0
            hits = 0
            while hits < cap_per_term:
                pos = lower.find(needle, start)
                if pos < 0:
                    break
                lo = max(0, pos - 96)
                hi = min(len(data), pos + len(term) + 192)
                chunk = data[lo:hi]
                printable = "".join(chr(b) if 32 <= b <= 126 else "." for b in chunk)
                target.append({
                    "source": source,
                    "term": term.decode("ascii", "replace"),
                    "offset": pos,
                    "context_ascii": printable,
                    "context_hex": chunk.hex(),
                })
                hits += 1
                start = pos + 1

    try:
        scan_blob(metadata_path.read_bytes(), str(metadata_path), report["metadata"])
    except Exception as exc:
        report["metadata_error"] = f"{type(exc).__name__}: {exc}"

    for p in native_paths or []:
        try:
            scan_blob(p.read_bytes(), str(p), report["native"])
        except Exception as exc:
            report.setdefault("native_errors", []).append({
                "source": str(p),
                "error": f"{type(exc).__name__}: {exc}",
            })

    report["metadata_hit_count"] = len(report["metadata"])
    report["native_hit_count"] = len(report["native"])
    report["exact_setter_found"] = any(
        item["term"] in ("SetAssetBundleDecryptKey", "AssetBundleDecryptKey")
        for item in report["metadata"] + report["native"]
    )
    return report


def scan_apk_runtime_markers(apk_path: Path):
    terms = (
        b"SetAssetBundleDecryptKey",
        b"AssetBundleDecryptKey",
        b"AssetBundle",
        b"UnityCN",
        b"Decrypt",
        b"Encrypt",
        b"decrypt",
        b"encrypt",
    )
    out = {
        "files_scanned": 0,
        "bytes_scanned": 0,
        "hits": [],
        "native_inventory": [],
    }
    with zipfile.ZipFile(apk_path) as zf:
        infos = []
        for info in zf.infolist():
            if info.is_dir():
                continue
            low = info.filename.lower()
            is_dex = Path(low).name.startswith("classes") and low.endswith(".dex")
            is_native = low.startswith("lib/") and low.endswith(".so")
            is_scriptish = (
                info.file_size <= 16 * 1024 * 1024
                and Path(low).suffix in {".lua", ".js", ".json", ".xml", ".txt", ".bytes", ".dat", ".cfg", ".ini"}
            )
            if is_native:
                out["native_inventory"].append({
                    "path": info.filename,
                    "bytes": info.file_size,
                    "compressed_bytes": info.compress_size,
                })
            if is_dex or is_native or is_scriptish:
                infos.append(info)

        out["native_inventory"].sort(
            key=lambda item: (0 if "arm64-v8a" in item["path"].lower() else 1, item["path"])
        )

        for info in infos:
            try:
                data = zf.read(info)
            except Exception:
                continue
            out["files_scanned"] += 1
            out["bytes_scanned"] += len(data)
            lower = data.lower()
            for term in terms:
                needle = term.lower()
                start = 0
                term_hits = 0
                while term_hits < 12 and len(out["hits"]) < 240:
                    pos = lower.find(needle, start)
                    if pos < 0:
                        break
                    lo = max(0, pos - 160)
                    hi = min(len(data), pos + len(term) + 384)
                    chunk = data[lo:hi]
                    out["hits"].append({
                        "file": info.filename,
                        "term": term.decode("ascii", "replace"),
                        "offset": pos,
                        "context_ascii": "".join(chr(b) if 32 <= b <= 126 else "." for b in chunk),
                        "context_hex": chunk.hex(),
                    })
                    term_hits += 1
                    start = pos + 1
                if len(out["hits"]) >= 240:
                    break
            if len(out["hits"]) >= 240:
                break

    out["hit_count"] = len(out["hits"])
    out["exact_setter_hits"] = [
        item for item in out["hits"]
        if item["term"] in ("SetAssetBundleDecryptKey", "AssetBundleDecryptKey")
    ]
    return out


def run_il2cpp_dumper():
    info = {
        "ok": False,
        "script_json": False,
        "decrypt_methods": [],
        "assetbundle_methods": [],
        "keyword_methods": [],
        "keyword_excerpts": [],
        "error": None,
    }
    try:
        shutil.rmtree(TMP_IL2CPP_DUMPER, ignore_errors=True)
        shutil.rmtree(TMP_IL2CPP_DUMP, ignore_errors=True)
        clone = subprocess.run(
            [
                "git", "clone", "--depth", "1",
                "https://github.com/springmusk026/Il2CppDumper-Python.git",
                str(TMP_IL2CPP_DUMPER),
            ],
            check=False,
            timeout=180,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
        )
        info["clone_returncode"] = clone.returncode
        info["clone_output"] = clone.stdout[-8000:]
        if clone.returncode != 0:
            raise RuntimeError("git clone failed")

        req = TMP_IL2CPP_DUMPER / "requirements.txt"
        deps_dir = Path("/tmp/il2cppdumperdeps")
        shutil.rmtree(deps_dir, ignore_errors=True)
        deps_dir.mkdir(parents=True, exist_ok=True)
        install = subprocess.run(
            [
                sys.executable, "-m", "pip", "install",
                "--quiet", "--disable-pip-version-check", "--no-cache-dir",
                "--target", str(deps_dir),
                "-r", str(req),
            ],
            check=False,
            timeout=240,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
        )
        info["install_returncode"] = install.returncode
        info["install_output"] = install.stdout[-8000:]
        if install.returncode != 0:
            raise RuntimeError("Il2CppDumper-Python requirements install failed")

        TMP_IL2CPP_DUMP.mkdir(parents=True, exist_ok=True)
        env = dict(__import__("os").environ)
        old_pythonpath = env.get("PYTHONPATH", "")
        python_parts = [str(TMP_IL2CPP_DUMPER), str(deps_dir)]
        if old_pythonpath:
            python_parts.append(old_pythonpath)
        env["PYTHONPATH"] = ":".join(python_parts)

        attempts = [
            [
                sys.executable, "-m", "il2cpp_dumper_py",
                str(TMP_IL2CPP), str(TMP_GLOBAL_METADATA), str(TMP_IL2CPP_DUMP),
            ],
            [
                sys.executable, "-m", "il2cpp_dumper_py.cli",
                str(TMP_IL2CPP), str(TMP_GLOBAL_METADATA), str(TMP_IL2CPP_DUMP),
            ],
        ]
        attempt_results = []
        last = None
        for cmd in attempts:
            proc = subprocess.run(
                cmd,
                cwd=str(TMP_IL2CPP_DUMPER),
                env=env,
                timeout=600,
                stdout=subprocess.PIPE,
                stderr=subprocess.STDOUT,
                text=True,
            )
            last = proc
            attempt_results.append({
                "command": cmd,
                "returncode": proc.returncode,
                "output": proc.stdout[-20000:],
            })
            if proc.returncode == 0:
                break
        info["attempts"] = attempt_results
        if last is None or last.returncode != 0:
            raise RuntimeError("Il2CppDumper command failed")

        output_files = sorted(
            str(p.relative_to(TMP_IL2CPP_DUMP))
            for p in TMP_IL2CPP_DUMP.rglob("*")
            if p.is_file()
        )
        info["output_files"] = output_files[:500]
        info["output_file_count"] = len(output_files)

        script_paths = list(TMP_IL2CPP_DUMP.rglob("script.json"))
        if not script_paths:
            raise FileNotFoundError("Il2CppDumper produced no script.json")

        script_path = script_paths[0]
        info["script_json"] = True
        data = json.loads(script_path.read_text(encoding="utf-8"))
        methods = data.get("ScriptMethod", [])
        info["method_count"] = len(methods)

        decrypt_methods = []
        assetbundle_methods = []
        keyword_methods = []
        for item in methods:
            name = str(item.get("Name", ""))
            low = name.lower()
            row = {
                "name": name,
                "address": item.get("Address"),
                "signature": item.get("Signature"),
            }
            if "setassetbundledecryptkey" in low or (
                "assetbundle" in low and ("decrypt" in low or "encrypt" in low)
            ):
                decrypt_methods.append(row)
            if "assetbundle" in low:
                assetbundle_methods.append(row)
            if any(token in low for token in ("decrypt", "encrypt", "crypt", "aes", "key")):
                keyword_methods.append(row)

        info["decrypt_methods"] = decrypt_methods[:100]
        info["assetbundle_methods"] = assetbundle_methods[:250]
        info["keyword_methods"] = keyword_methods[:500]

        for name in ("dump.cs", "stringliteral.json", "il2cpp.h"):
            p = TMP_IL2CPP_DUMP / name
            if not p.exists():
                continue
            try:
                txt = p.read_text(encoding="utf-8", errors="replace")
            except Exception:
                continue
            lowtxt = txt.lower()
            for term in (
                "setassetbundledecryptkey",
                "assetbundledecrypt",
                "assetbundle",
                "decrypt",
                "encrypt",
                "unitycn",
            ):
                pos = lowtxt.find(term)
                if pos >= 0:
                    info["keyword_excerpts"].append({
                        "file": name,
                        "term": term,
                        "excerpt": txt[max(0, pos - 1500):pos + 3500],
                    })

        info["ok"] = bool(decrypt_methods or assetbundle_methods)
        if not info["ok"]:
            info["error"] = "IL2CPP dump succeeded but no AssetBundle/decrypt method matched"
    except Exception as exc:
        info["error"] = f"{type(exc).__name__}: {exc}"
        info["traceback"] = traceback.format_exc()[-12000:]
    return info


def simplify_typetree(value, depth=0):
    if depth > 5:
        return "<depth-cap>"
    if value is None or isinstance(value, (bool, int, float)):
        return value
    if isinstance(value, str):
        return value if len(value) <= 1500 else value[:1500] + "..."
    if isinstance(value, bytes):
        return f"<bytes:{len(value)}>"
    if isinstance(value, dict):
        out = {}
        for index, (key, item) in enumerate(value.items()):
            if index >= 160:
                out["<truncated>"] = f"{len(value) - 160} more keys"
                break
            out[str(key)] = simplify_typetree(item, depth + 1)
        return out
    if isinstance(value, (list, tuple)):
        out = [simplify_typetree(item, depth + 1) for item in value[:160]]
        if len(value) > 160:
            out.append(f"<{len(value) - 160} more>")
        return out
    return str(value)[:1000]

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

            il2cpp_names = [n for n in names if n.lower().endswith("/libil2cpp.so")]
            il2cpp_names.sort(key=lambda n: (0 if "arm64-v8a" in n.lower() else 1, len(n), n))
            if il2cpp_names:
                il2cpp_name = il2cpp_names[0]
                il2cpp_info = zf.getinfo(il2cpp_name)
                with zf.open(il2cpp_info) as src, TMP_IL2CPP.open("wb") as dst:
                    shutil.copyfileobj(src, dst)
                RESULT["apk"]["libil2cpp_path"] = il2cpp_name
                RESULT["apk"]["libil2cpp_bytes"] = il2cpp_info.file_size

            unity_names = [n for n in names if n.lower().endswith("/libunity.so")]
            unity_names.sort(key=lambda n: (0 if "arm64-v8a" in n.lower() else 1, len(n), n))
            if unity_names:
                unity_name = unity_names[0]
                unity_info = zf.getinfo(unity_name)
                with zf.open(unity_info) as src, TMP_UNITY.open("wb") as dst:
                    shutil.copyfileobj(src, dst)
                RESULT["apk"]["libunity_path"] = unity_name
                RESULT["apk"]["libunity_bytes"] = unity_info.file_size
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

    if TMP_GLOBAL_METADATA.exists():
        native_inputs = []
        if TMP_IL2CPP.exists():
            native_inputs.append(TMP_IL2CPP)
        if TMP_UNITY.exists():
            native_inputs.append(TMP_UNITY)
        RESULT["runtime_markers"] = scan_runtime_markers(TMP_GLOBAL_METADATA, native_inputs)
        record_stage("runtime-markers", True, RESULT["runtime_markers"])

    RESULT["apk_runtime_markers"] = scan_apk_runtime_markers(TMP_APK)
    record_stage("apk-runtime-markers", True, {
        "files_scanned": RESULT["apk_runtime_markers"]["files_scanned"],
        "bytes_scanned": RESULT["apk_runtime_markers"]["bytes_scanned"],
        "hit_count": RESULT["apk_runtime_markers"]["hit_count"],
        "exact_setter_hits": RESULT["apk_runtime_markers"]["exact_setter_hits"],
        "native_inventory": RESULT["apk_runtime_markers"]["native_inventory"],
    })

    if RUN_IL2CPP_DUMPER and TMP_IL2CPP.exists() and TMP_GLOBAL_METADATA.exists():
        RESULT["il2cpp"] = run_il2cpp_dumper()
        record_stage("il2cpp-dump", RESULT["il2cpp"].get("ok", False), RESULT["il2cpp"])
    else:
        RESULT["il2cpp"] = {
            "ok": False,
            "skipped": True,
            "reason": "deferred until direct UnityCN key verification is exhausted",
        }
        record_stage("il2cpp-dump", True, RESULT["il2cpp"])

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
                "UnityPy", "Pillow", "pycryptodome"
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
        from Crypto.Cipher import AES as _AES  # pycryptodome; required by UnityCN verifier
        RESULT["unity"]["import_ok"] = True
        RESULT["unity"]["version"] = getattr(UnityPy, "__version__", "unknown")
        RESULT["unity"]["crypto_backend"] = getattr(_AES, "__name__", "Crypto.Cipher.AES")
        record_stage("unitypy-import", True, {
            "version": RESULT["unity"]["version"],
            "pip_returncode": proc.returncode,
            "crypto_backend": RESULT["unity"]["crypto_backend"],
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

            key, metadata_probe = find_unitycn_key(
                TMP_GLOBAL_METADATA,
                TMP_IL2CPP if TMP_IL2CPP.exists() else None,
                key_sig,
                data_sig,
                ArchiveStorageManager,
            )
            RESULT["unity"]["metadata_key_probe"] = metadata_probe

            # Scan DEX/native/config strings in the APK before falling back.
            if not key:
                key, apk_key_probe = scan_apk_for_unitycn_key(
                    TMP_APK,
                    key_sig,
                    data_sig,
                    ArchiveStorageManager,
                )
                RESULT["unity"]["apk_key_probe"] = apk_key_probe
                if key:
                    RESULT["unity"]["key_source"] = "apk-static-string"

            # Conservative fallback: UnityPy's own metadata word-candidate scan.
            if not key:
                key = ArchiveStorageManager.brute_force_key(
                    str(TMP_GLOBAL_METADATA),
                    key_sig,
                    data_sig,
                    verbose=False,
                )
                RESULT["unity"]["key_source"] = "unitypy-bruteforce" if key else None
            elif not RESULT["unity"].get("key_source"):
                RESULT["unity"]["key_source"] = "il2cpp-or-native-string"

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
        if typ not in (
            "Texture2D", "Sprite", "Material", "Shader",
            "GameObject", "Transform", "RectTransform", "MonoBehaviour",
            "ParticleSystem", "ParticleSystemRenderer",
            "Mesh", "MeshRenderer", "SkinnedMeshRenderer",
            "AnimationClip", "Animator", "AnimatorController",
        ):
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

        if typ in (
            "Material", "Shader", "ParticleSystem", "ParticleSystemRenderer",
            "AnimationClip", "Animator", "AnimatorController",
            "GameObject", "Transform", "RectTransform", "MonoBehaviour",
            "Mesh", "MeshRenderer", "SkinnedMeshRenderer",
        ):
            try:
                detail["typetree"] = simplify_typetree(obj.read_typetree())
            except Exception as exc:
                detail["typetree_error"] = f"{type(exc).__name__}: {exc}"

        if typ in ("Texture2D", "Sprite"):
            try:
                image = data.image.convert("RGBA")
                filename = f"{index:04d}_{typ}_{safe_name(name, str(obj.path_id))}.png"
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
    TMP_IL2CPP.unlink(missing_ok=True)
    TMP_APK.unlink(missing_ok=True)
    log("probe complete")


if __name__ == "__main__":
    exit_code = 0
    try:
        main()
    except Exception as exc:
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
        exit_code = 1

    if STRICT_GATE == "il2cppdump":
        il2 = RESULT.get("il2cpp", {})
        if not il2.get("ok"):
            if il2.get("clone_returncode", 0) != 0:
                exit_code = 31
            elif il2.get("install_returncode", 0) != 0:
                exit_code = 32
            elif il2.get("dumper_returncode", 0) != 0:
                exit_code = 33
            elif not il2.get("script_json"):
                exit_code = 34
            elif not il2.get("decrypt_methods"):
                exit_code = 35
            else:
                exit_code = 30
            print(f"[vfx-probe] STRICT_GATE il2cppdump failed code={exit_code}", flush=True)
    elif STRICT_GATE == "report":
        # Research mode: always publish result.json so the next iteration can
        # inspect the exact key/load/export stage instead of hiding it behind
        # a failed Vercel build.
        exit_code = 0
    elif STRICT_GATE == "key":
        key_ok = bool(RESULT["unity"].get("cn_key_hex")) or bool(RESULT["unity"].get("load_ok"))
        if not key_ok:
            print("[vfx-probe] STRICT_GATE key failed", flush=True)
            exit_code = 21
    elif STRICT_GATE == "load" and not RESULT["unity"].get("load_ok"):
        print("[vfx-probe] STRICT_GATE load failed", flush=True)
        exit_code = 20

    if exit_code:
        sys.exit(exit_code)
