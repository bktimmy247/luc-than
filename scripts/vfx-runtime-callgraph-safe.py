#!/usr/bin/env python3
from __future__ import annotations

import bisect
import hashlib
import json
import os
import re
import shutil
import struct
import subprocess
import sys
import traceback
import urllib.parse
import urllib.request
import zipfile
from collections import Counter, defaultdict
from pathlib import Path

FILE_ID = "1AE1YRl6lLdxu2ZS_f_COWGwthKphwIVY"
EXPECTED_SIZE = 774_711_818
EXPECTED_SHA256 = "0b68970e04728f62fbce8c86bf00dc1ef38097485b2e730d53a21cef1f3dc6c2"
DIRECT_URLS = [
    f"https://drive.usercontent.google.com/download?id={FILE_ID}&export=download&confirm=t",
    f"https://drive.google.com/uc?export=download&confirm=t&id={FILE_ID}",
]
VIEW_URL = f"https://drive.google.com/file/d/{FILE_ID}/view?usp=drivesdk"

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
APK = Path("/tmp/HoiUcKiemThe.apk")
METADATA = Path("/tmp/global-metadata.dat")
IL2CPP = Path("/tmp/libil2cpp.so")
DUMPER = Path("/tmp/Il2CppDumper-Python")
DUMP = Path("/tmp/il2cpp-callgraph-dump")
DEPS = Path("/tmp/il2cpp-callgraph-deps")
GLOBAL_METADATA_PATH = "assets/bin/Data/Managed/Metadata/global-metadata.dat"

# This probe intentionally excludes protection/key/decrypt research.
BLOCK_TERMS = (
    "decrypt", "encrypt", "crypto", "password", "secret", "setassetbundledecryptkey",
    "keybytes", "setkey", "getkey",
)

CATEGORY_TERMS = {
    "resource": ("resourceloader", "resource", "assetbundle", "loadasset", "loadbundle"),
    "effect": ("effect", "vfx", "fxmanager", "visualeffect"),
    "particle": ("particle", "trailrenderer", "linerenderer"),
    "audio": ("audio", "sound", "sfx", "playsound", "audioclip", "audiosource"),
    "skill": ("skill", "fightskill", "castskill"),
    "missile": ("missile", "projectile", "bullet"),
    "pool": ("pool", "objectpool", "recycle", "cache"),
    "spawn": ("instantiate", "gameobject", "spawn", "createeffect"),
}

RESULT = {
    "mode": "safe-vfx-runtime-callgraph",
    "apk": {},
    "dumper": {},
    "summary": {},
    "types": {},
    "methods": [],
    "edges": [],
    "errors": [],
}


def log(msg: str) -> None:
    print(f"[cm-vfx-safe] {msg}", flush=True)


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(8 * 1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def stream_download(url: str, dest: Path) -> int:
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 Chrome/124"})
    with urllib.request.urlopen(req, timeout=180) as resp, dest.open("wb") as out:
        total = 0
        while True:
            chunk = resp.read(8 * 1024 * 1024)
            if not chunk:
                break
            out.write(chunk)
            total += len(chunk)
    return total


def download_apk() -> None:
    APK.unlink(missing_ok=True)
    errors = []
    for url in DIRECT_URLS:
        try:
            size = stream_download(url, APK)
            if size == EXPECTED_SIZE:
                return
            errors.append(f"{urllib.parse.urlsplit(url).netloc}:{size}")
        except Exception as exc:
            errors.append(f"{urllib.parse.urlsplit(url).netloc}:{type(exc).__name__}:{exc}")
        APK.unlink(missing_ok=True)

    gdown_deps = Path("/tmp/gdown-callgraph-deps")
    shutil.rmtree(gdown_deps, ignore_errors=True)
    gdown_deps.mkdir(parents=True)
    install = subprocess.run(
        [
            sys.executable, "-m", "pip", "install", "--quiet",
            "--disable-pip-version-check", "--no-cache-dir",
            "--target", str(gdown_deps), "gdown",
        ],
        stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, timeout=240,
    )
    if install.returncode:
        raise RuntimeError("gdown install failed: " + install.stdout[-2000:])
    env = dict(os.environ)
    env["PYTHONPATH"] = str(gdown_deps) + ((":" + env["PYTHONPATH"]) if env.get("PYTHONPATH") else "")
    proc = subprocess.run(
        [sys.executable, "-m", "gdown", "--fuzzy", VIEW_URL, "-O", str(APK)],
        env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, timeout=1200,
    )
    if proc.returncode or not APK.exists() or APK.stat().st_size != EXPECTED_SIZE:
        raise RuntimeError("APK download failed: " + " | ".join(errors) + " | " + proc.stdout[-3000:])


def extract_runtime_files() -> None:
    with zipfile.ZipFile(APK) as zf:
        names = [x.filename for x in zf.infolist() if not x.is_dir()]
        with zf.open(GLOBAL_METADATA_PATH) as src, METADATA.open("wb") as dst:
            shutil.copyfileobj(src, dst)

        il2cpp_names = [n for n in names if n.lower().endswith("/libil2cpp.so")]
        il2cpp_names.sort(key=lambda n: (0 if "arm64-v8a" in n.lower() else 1, len(n), n))
        if not il2cpp_names:
            raise FileNotFoundError("libil2cpp.so missing")
        il2cpp_name = il2cpp_names[0]
        with zf.open(il2cpp_name) as src, IL2CPP.open("wb") as dst:
            shutil.copyfileobj(src, dst)

        RESULT["apk"].update(
            {
                "bytes": APK.stat().st_size,
                "sha256": sha256(APK),
                "metadata_path": GLOBAL_METADATA_PATH,
                "metadata_bytes": METADATA.stat().st_size,
                "libil2cpp_path": il2cpp_name,
                "libil2cpp_bytes": IL2CPP.stat().st_size,
            }
        )


def run_dumper() -> dict:
    shutil.rmtree(DUMPER, ignore_errors=True)
    shutil.rmtree(DUMP, ignore_errors=True)
    shutil.rmtree(DEPS, ignore_errors=True)
    DUMP.mkdir(parents=True)
    DEPS.mkdir(parents=True)

    clone = subprocess.run(
        ["git", "clone", "--depth", "1", "https://github.com/springmusk026/Il2CppDumper-Python.git", str(DUMPER)],
        stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, timeout=180,
    )
    if clone.returncode:
        raise RuntimeError("dumper clone failed: " + clone.stdout[-3000:])

    req = DUMPER / "requirements.txt"
    install = subprocess.run(
        [
            sys.executable, "-m", "pip", "install", "--quiet",
            "--disable-pip-version-check", "--no-cache-dir",
            "--target", str(DEPS), "-r", str(req),
        ],
        stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, timeout=240,
    )
    if install.returncode:
        raise RuntimeError("dumper dependency install failed: " + install.stdout[-3000:])

    env = dict(os.environ)
    pp = [str(DUMPER), str(DEPS)]
    if env.get("PYTHONPATH"):
        pp.append(env["PYTHONPATH"])
    env["PYTHONPATH"] = ":".join(pp)

    proc = subprocess.run(
        [sys.executable, "-m", "il2cpp_dumper_py", str(IL2CPP), str(METADATA), str(DUMP)],
        cwd=str(DUMPER), env=env,
        stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, timeout=720,
    )
    if proc.returncode:
        raise RuntimeError("dumper command failed: " + proc.stdout[-5000:])

    script = DUMP / "script.json"
    if not script.exists():
        raise FileNotFoundError("script.json missing")
    payload = json.loads(script.read_text(encoding="utf-8"))
    RESULT["dumper"] = {
        "ok": True,
        "method_count": len(payload.get("ScriptMethod", [])),
        "output_files": sorted(str(p.relative_to(DUMP)) for p in DUMP.rglob("*") if p.is_file())[:40],
    }
    return payload


def normalize(row: dict) -> dict:
    try:
        address = int(row.get("Address") or 0)
    except Exception:
        address = 0
    return {
        "address": address,
        "address_hex": f"0x{address:X}" if address else None,
        "name": str(row.get("Name", "")),
        "type": str(row.get("TypeSignature", "")),
        "signature": str(row.get("Signature", "")),
    }


def blocked(text: str) -> bool:
    low = text.lower()
    return any(term in low for term in BLOCK_TERMS)


def categories(method: dict) -> list[str]:
    text = f"{method['type']} {method['name']} {method['signature']}".lower()
    if blocked(text):
        return []
    found = []
    for cat, terms in CATEGORY_TERMS.items():
        if any(term in text for term in terms):
            found.append(cat)
    return found


def parse_exec_sections(path: Path):
    data = path.read_bytes()
    if data[:4] != b"\x7fELF" or data[4] != 2 or data[5] != 1:
        raise ValueError("expected little-endian ELF64")
    shoff = struct.unpack_from("<Q", data, 0x28)[0]
    shentsize = struct.unpack_from("<H", data, 0x3A)[0]
    shnum = struct.unpack_from("<H", data, 0x3C)[0]
    shstrndx = struct.unpack_from("<H", data, 0x3E)[0]
    secs = []
    for i in range(shnum):
        off = shoff + i * shentsize
        name, typ = struct.unpack_from("<II", data, off)
        flags, addr, foff, size = struct.unpack_from("<QQQQ", data, off + 8)
        secs.append({"name_off": name, "type": typ, "flags": flags, "addr": addr, "offset": foff, "size": size})
    shstr = secs[shstrndx]
    names = data[shstr["offset"]:shstr["offset"] + shstr["size"]]
    for s in secs:
        end = names.find(b"\x00", s["name_off"])
        s["name"] = names[s["name_off"]:end if end >= 0 else len(names)].decode("utf-8", "replace")
    return data, [s for s in secs if s["type"] == 1 and (s["flags"] & 4) and s["size"] >= 4]


def rva_to_file_offset(rva: int, sections):
    for sec in sections:
        if sec["addr"] <= rva < sec["addr"] + sec["size"]:
            return sec["offset"] + (rva - sec["addr"]), sec
    return None, None


def sign_extend(v: int, bits: int):
    sign = 1 << (bits - 1)
    return (v & (sign - 1)) - (v & sign)


def build_callgraph(methods: list[dict], selected_addrs: set[int]) -> list[dict]:
    blob, sections = parse_exec_sections(IL2CPP)
    by_addr = {m["address"]: m for m in methods if m["address"] > 0}
    addrs = sorted(by_addr)
    edges = []

    for source_addr in sorted(selected_addrs):
        source = by_addr.get(source_addr)
        if not source:
            continue
        offset, sec = rva_to_file_offset(source_addr, sections)
        if offset is None:
            continue
        pos = bisect.bisect_right(addrs, source_addr)
        next_addr = addrs[pos] if pos < len(addrs) else source_addr + 2048
        size = max(4, min(4096, next_addr - source_addr))
        raw = blob[offset:offset + size]
        for rel in range(0, len(raw) - 3, 4):
            insn = struct.unpack_from("<I", raw, rel)[0]
            if insn & 0xFC000000 != 0x94000000:
                continue
            pc = source_addr + rel
            imm26 = insn & 0x03FFFFFF
            target_addr = pc + sign_extend(imm26 << 2, 28)
            target = by_addr.get(target_addr)
            if not target:
                continue
            target_cats = categories(target)
            # Keep edges when either side is part of the selected VFX/runtime vocabulary.
            if target_addr not in selected_addrs and not target_cats:
                continue
            target_text = f"{target['type']} {target['name']} {target['signature']}"
            if blocked(target_text):
                continue
            edges.append(
                {
                    "source_type": source["type"],
                    "source_name": source["name"],
                    "source_address": source["address_hex"],
                    "target_type": target["type"],
                    "target_name": target["name"],
                    "target_address": target["address_hex"],
                    "target_categories": target_cats,
                }
            )
            if len(edges) >= 220:
                return edges
    return edges


def analyze(payload: dict) -> None:
    methods = [normalize(row) for row in payload.get("ScriptMethod", [])]
    methods = [m for m in methods if m["address"] > 0]
    selected = []
    class_categories = defaultdict(set)
    category_counts = Counter()

    for method in methods:
        cats = categories(method)
        if not cats:
            continue
        selected.append({**method, "categories": cats})
        for cat in cats:
            category_counts[cat] += 1
            if method["type"]:
                class_categories[cat].add(method["type"])

    selected.sort(key=lambda m: (m["type"], m["name"], m["address"]))
    selected_addrs = {m["address"] for m in selected}
    edges = build_callgraph(methods, selected_addrs)

    # Strongest evidence first: project namespaces and methods that bridge two categories.
    def score(m):
        project = 0 if ("TStudio." in m["type"] or "HUKT" in m["type"] or "KT" in m["type"]) else 1
        multi = -len(m["categories"])
        return (project, multi, m["type"], m["name"])

    ranked = sorted(selected, key=score)
    RESULT["summary"] = {
        "total_methods_with_addresses": len(methods),
        "selected_method_count": len(selected),
        "edge_count": len(edges),
        "category_counts": dict(category_counts),
        "blocked_terms_excluded": list(BLOCK_TERMS),
    }
    RESULT["types"] = {
        cat: sorted(types)[:80] for cat, types in sorted(class_categories.items())
    }
    RESULT["methods"] = ranked[:180]
    RESULT["edges"] = edges[:220]



def _extract_balanced_type_block(text: str, needle: str, max_chars: int = 16000):
    pos = text.find(needle)
    if pos < 0:
        return None
    line_start = text.rfind("\n", 0, pos) + 1
    brace = text.find("{", pos)
    if brace < 0:
        return None
    depth = 0
    end = brace
    for i in range(brace, min(len(text), brace + max_chars)):
        ch = text[i]
        if ch == "{":
            depth += 1
        elif ch == "}":
            depth -= 1
            if depth == 0:
                end = i + 1
                break
    return text[line_start:end]


def extract_readable_type_metadata() -> None:
    path = DUMP / "dump.cs"
    if not path.exists():
        RESULT["readable_type_metadata"] = {}
        return
    text_value = path.read_text(encoding="utf-8", errors="replace")
    out = {}

    direction_block = (
        _extract_balanced_type_block(text_value, "public enum Enum.Direction16")
        or _extract_balanced_type_block(text_value, "enum Direction16")
        or _extract_balanced_type_block(text_value, "Direction16")
    )
    if direction_block:
        constants = []
        for line in direction_block.splitlines():
            stripped = line.strip()
            if blocked(stripped):
                continue
            match = re.search(r"public const .*?\s+([A-Za-z0-9_]+)\s*=\s*(-?\d+)\s*;", stripped)
            if match:
                constants.append({"name": match.group(1), "value": int(match.group(2))})
        out["Direction16"] = {
            "constants": constants,
            "excerpt": "\n".join(
                line for line in direction_block.splitlines()
                if not blocked(line)
            )[:10000],
        }

    for type_name in ("BulletConfig", "SkillDataEx"):
        block = _extract_balanced_type_block(text_value, f"class {type_name}")
        if not block:
            continue
        fields = []
        for line in block.splitlines():
            stripped = line.strip()
            if blocked(stripped):
                continue
            if stripped.startswith("public ") and ";" in stripped and "(" not in stripped:
                fields.append(stripped[:500])
        out[type_name] = {
            "fields": fields[:120],
            "excerpt": "\n".join(
                line for line in block.splitlines()
                if not blocked(line)
            )[:12000],
        }

    direction_lines = []
    lines = text_value.splitlines()
    for index, line in enumerate(lines):
        if "Direction16" not in line:
            continue
        window = lines[max(0, index - 2):min(len(lines), index + 4)]
        filtered = [item for item in window if not blocked(item)]
        direction_lines.append({"line": index + 1, "context": filtered})
        if len(direction_lines) >= 80:
            break
    out["Direction16References"] = direction_lines
    RESULT["readable_type_metadata"] = out

def emit_compact_log() -> None:
    summary = RESULT["summary"]
    print("CM_VFX_SAFE_SUMMARY=" + json.dumps(
        {
            "apk": RESULT["apk"],
            "dumper": RESULT["dumper"],
            "summary": summary,
        },
        ensure_ascii=False,
        separators=(",", ":"),
    ), flush=True)

    for cat, types in RESULT["types"].items():
        for typ in types[:20]:
            print("CM_VFX_TYPE=" + json.dumps({"category": cat, "type": typ}, ensure_ascii=False, separators=(",", ":")), flush=True)

    for method in RESULT["methods"][:90]:
        print("CM_VFX_METHOD=" + json.dumps(method, ensure_ascii=False, separators=(",", ":")), flush=True)

    for edge in RESULT["edges"][:110]:
        print("CM_VFX_EDGE=" + json.dumps(edge, ensure_ascii=False, separators=(",", ":")), flush=True)

    for name, metadata in RESULT.get("readable_type_metadata", {}).items():
        payload = {"type": name}
        if isinstance(metadata, dict):
            payload.update(metadata)
        else:
            payload["items"] = metadata
        print("CM_VFX_META=" + json.dumps(
            payload,
            ensure_ascii=False,
            separators=(",", ":"),
        ), flush=True)


def write_output() -> None:
    DIST.mkdir(parents=True, exist_ok=True)
    (DIST / "result.json").write_text(json.dumps(RESULT, ensure_ascii=False, indent=2), encoding="utf-8")
    (DIST / "index.html").write_text(
        "<!doctype html><meta charset=utf-8><title>Chân Mệnh safe VFX callgraph</title>"
        "<h1>Safe VFX runtime callgraph probe</h1>"
        "<p>No key discovery, decryption, or protected AssetBundle object extraction.</p>"
        "<pre id=o></pre><script>fetch('result.json').then(r=>r.json()).then(x=>o.textContent=JSON.stringify(x,null,2))</script>",
        encoding="utf-8",
    )


def main() -> None:
    try:
        log("downloading owner-provided APK")
        download_apk()
        digest = sha256(APK)
        if APK.stat().st_size != EXPECTED_SIZE or digest != EXPECTED_SHA256:
            raise RuntimeError(f"APK identity mismatch size={APK.stat().st_size} sha256={digest}")
        log("extracting global metadata and arm64 libil2cpp")
        extract_runtime_files()
        log("running IL2CPP metadata dumper")
        payload = run_dumper()
        log("building safe resource/VFX/audio/skill/missile callgraph")
        analyze(payload)
        extract_readable_type_metadata()
        write_output()
        emit_compact_log()
        log("probe complete")
    except Exception as exc:
        RESULT["errors"].append({"error": f"{type(exc).__name__}: {exc}", "traceback": traceback.format_exc()[-8000:]})
        write_output()
        print("CM_VFX_SAFE_ERROR=" + json.dumps(RESULT["errors"][-1], ensure_ascii=False, separators=(",", ":")), flush=True)
        raise
    finally:
        APK.unlink(missing_ok=True)
        METADATA.unlink(missing_ok=True)
        IL2CPP.unlink(missing_ok=True)


if __name__ == "__main__":
    main()
