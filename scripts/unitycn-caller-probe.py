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
from pathlib import Path

FILE_ID = "1AE1YRl6lLdxu2ZS_f_COWGwthKphwIVY"
EXPECTED_SIZE = 774_711_818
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
UNITY = Path("/tmp/libunity.so")
DUMPER = Path("/tmp/Il2CppDumper-Python")
DUMP = Path("/tmp/il2cpp-dump")
DEPS = Path("/tmp/il2cppdumperdeps")
GLOBAL_METADATA_PATH = "assets/bin/Data/Managed/Metadata/global-metadata.dat"

RESULT = {
    "mode": "unitycn-caller-only",
    "apk": {},
    "target_header": {},
    "native_inventory": [],
    "markers": {},
    "dumper": {},
    "callgraph": {},
    "errors": [],
}


def write_result():
    DIST.mkdir(parents=True, exist_ok=True)
    (DIST / "result.json").write_text(json.dumps(RESULT, ensure_ascii=False, indent=2), encoding="utf-8")
    (DIST / "index.html").write_text(
        "<!doctype html><meta charset=utf-8><title>UnityCN caller probe</title>"
        "<pre id=o></pre><script>fetch('result.json').then(r=>r.json()).then(x=>"
        "o.textContent=JSON.stringify(x,null,2))</script>",
        encoding="utf-8",
    )


def stream_download(url: str, dest: Path):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 Chrome/124"})
    with urllib.request.urlopen(req, timeout=180) as resp, dest.open("wb") as out:
        total = 0
        while True:
            b = resp.read(8 * 1024 * 1024)
            if not b:
                break
            out.write(b)
            total += len(b)
        return total


def download_apk():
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

    gdown_deps = Path("/tmp/gdown-deps")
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
    if install.returncode != 0:
        raise RuntimeError("gdown install failed: " + install.stdout[-3000:])
    env = dict(os.environ)
    env["PYTHONPATH"] = str(gdown_deps) + ((":" + env["PYTHONPATH"]) if env.get("PYTHONPATH") else "")
    proc = subprocess.run(
        [sys.executable, "-m", "gdown", "--fuzzy", VIEW_URL, "-O", str(APK)],
        env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, timeout=1200,
    )
    if proc.returncode != 0 or not APK.exists() or APK.stat().st_size != EXPECTED_SIZE:
        raise RuntimeError("APK download failed: " + " | ".join(errors) + " | " + proc.stdout[-3000:])


def sha256(path: Path):
    h = hashlib.sha256()
    with path.open("rb") as f:
        for b in iter(lambda: f.read(8 * 1024 * 1024), b""):
            h.update(b)
    return h.hexdigest()


def extract():
    with zipfile.ZipFile(APK) as zf:
        names = [x.filename for x in zf.infolist() if not x.is_dir()]
        native = []
        for n in names:
            low = n.lower()
            if low.startswith("lib/") and low.endswith(".so"):
                i = zf.getinfo(n)
                native.append({"path": n, "bytes": i.file_size, "compressed_bytes": i.compress_size})
        native.sort(key=lambda x: (0 if "arm64-v8a" in x["path"].lower() else 1, x["path"]))
        RESULT["native_inventory"] = native

        with zf.open(GLOBAL_METADATA_PATH) as src, METADATA.open("wb") as dst:
            shutil.copyfileobj(src, dst)

        def pick(suffix: str):
            found = [n for n in names if n.lower().endswith(suffix)]
            found.sort(key=lambda n: (0 if "arm64-v8a" in n.lower() else 1, len(n), n))
            return found[0] if found else None

        il2cpp_name = pick("/libil2cpp.so")
        unity_name = pick("/libunity.so")
        if not il2cpp_name:
            raise FileNotFoundError("libil2cpp.so missing")
        with zf.open(il2cpp_name) as src, IL2CPP.open("wb") as dst:
            shutil.copyfileobj(src, dst)
        if unity_name:
            with zf.open(unity_name) as src, UNITY.open("wb") as dst:
                shutil.copyfileobj(src, dst)

        target = "assets/Android/Data/Resources/Effect/fightskill/wudang/wd_90_rjhy_a.unity3d"
        raw = zf.read(target)[:160]
        RESULT["target_header"] = {"path": target, "hex": raw.hex()}
        RESULT["apk"].update({
            "metadata_bytes": METADATA.stat().st_size,
            "libil2cpp_path": il2cpp_name,
            "libil2cpp_bytes": IL2CPP.stat().st_size,
            "libunity_path": unity_name,
            "libunity_bytes": UNITY.stat().st_size if UNITY.exists() else None,
        })


def marker_scan(path: Path, terms):
    data = path.read_bytes()
    lower = data.lower()
    out = []
    for term in terms:
        needle = term.lower()
        start = 0
        count = 0
        while count < 30:
            pos = lower.find(needle, start)
            if pos < 0:
                break
            lo = max(0, pos - 160)
            hi = min(len(data), pos + len(term) + 400)
            chunk = data[lo:hi]
            out.append({
                "term": term.decode("ascii", "replace"),
                "offset": pos,
                "context_ascii": "".join(chr(x) if 32 <= x <= 126 else "." for x in chunk),
            })
            start = pos + 1
            count += 1
    return out


def rva_to_file_offset(rva: int, sections):
    for sec in sections:
        start = sec["addr"]
        end = start + sec["size"]
        if start <= rva < end:
            return sec["offset"] + (rva - start), sec
    return None, None


def collect_interesting_methods(payload, terms=None):
    terms = terms or [
        "KTResourceCrypto", "KTCrypto", "ResourceLoader", "MainGame",
        "AssetBundle", "SetKey", "KeyBytesArray", "LoadAssetBundle",
        "Encrypt", "Decrypt",
    ]
    rows = []
    for row in payload.get("ScriptMethod", []):
        text_value = " ".join([
            str(row.get("Name", "")),
            str(row.get("TypeSignature", "")),
            str(row.get("Signature", "")),
        ])
        low = text_value.lower()
        matched = [t for t in terms if t.lower() in low]
        if not matched:
            continue
        rows.append({
            "Address": row.get("Address"),
            "AddressHex": f"0x{int(row.get('Address', 0)):X}" if row.get("Address") else None,
            "Name": row.get("Name"),
            "TypeSignature": row.get("TypeSignature"),
            "Signature": row.get("Signature"),
            "matched_terms": matched,
        })
    rows.sort(key=lambda x: int(x.get("Address") or 0))
    return rows[:240]


def add_method_code(methods):
    blob, sections = parse_exec_sections(IL2CPP)
    all_methods = []
    for row in methods:
        try:
            addr = int(row.get("Address") or 0)
        except Exception:
            continue
        if addr > 0:
            all_methods.append(addr)
    all_methods = sorted(set(all_methods))
    out = []
    for row in methods[:120]:
        try:
            addr = int(row.get("Address") or 0)
        except Exception:
            continue
        off, sec = rva_to_file_offset(addr, sections)
        if off is None:
            out.append({**row, "code_error": "RVA not mapped to executable section"})
            continue
        import bisect as _bisect
        pos = _bisect.bisect_right(all_methods, addr)
        next_addr = all_methods[pos] if pos < len(all_methods) else addr + 512
        size = max(4, min(512, next_addr - addr))
        raw = blob[off:off + size]
        out.append({
            **row,
            "section": sec["name"],
            "code_bytes": len(raw),
            "code_hex": raw.hex(),
        })
    return out


def extract_dump_excerpts():
    p = DUMP / "dump.cs"
    if not p.exists():
        return []
    txt = p.read_text(encoding="utf-8", errors="replace")
    terms = [
        "KTResourceCrypto", "KTCrypto", "ResourceLoader",
        "class MainGame", "SetAssetBundleDecryptKey",
        "KeyBytesArray", "LoadAssetBundle",
    ]
    low = txt.lower()
    out = []
    for term in terms:
        start = 0
        hits = 0
        needle = term.lower()
        while hits < 6:
            pos = low.find(needle, start)
            if pos < 0:
                break
            out.append({
                "term": term,
                "offset": pos,
                "excerpt": txt[max(0, pos - 1800):min(len(txt), pos + 7000)],
            })
            start = pos + len(needle)
            hits += 1
    return out[:40]


def extract_string_candidates():
    p = DUMP / "stringliteral.json"
    if not p.exists():
        return []
    try:
        data = json.loads(p.read_text(encoding="utf-8"))
    except Exception:
        return []
    out = []
    keywords = ("key", "crypto", "encrypt", "decrypt", "asset", "bundle", "unity", "password")
    for row in data:
        value = str(row.get("value", ""))
        low = value.lower()
        if any(k in low for k in keywords) or len(value.encode("utf-8", errors="ignore")) in (16, 32, 64, 128, 256):
            out.append({"index": row.get("index"), "value": value})
            if len(out) >= 500:
                break
    return out


def run_dumper():
    info = {"ok": False}
    try:
        shutil.rmtree(DUMPER, ignore_errors=True)
        shutil.rmtree(DUMP, ignore_errors=True)
        shutil.rmtree(DEPS, ignore_errors=True)
        DUMP.mkdir(parents=True)
        DEPS.mkdir(parents=True)

        clone = subprocess.run(
            ["git", "clone", "--depth", "1", "https://github.com/springmusk026/Il2CppDumper-Python.git", str(DUMPER)],
            stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, timeout=180,
        )
        info["clone_returncode"] = clone.returncode
        info["clone_output"] = clone.stdout[-5000:]
        if clone.returncode:
            raise RuntimeError("dumper clone failed")

        install = subprocess.run(
            [
                sys.executable, "-m", "pip", "install", "--quiet",
                "--disable-pip-version-check", "--no-cache-dir",
                "--target", str(DEPS), "-r", str(DUMPER / "requirements.txt"),
            ],
            stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, timeout=240,
        )
        info["install_returncode"] = install.returncode
        info["install_output"] = install.stdout[-5000:]
        if install.returncode:
            raise RuntimeError("dumper deps install failed")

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
        info["returncode"] = proc.returncode
        info["output"] = proc.stdout[-30000:]
        info["output_files"] = sorted(str(p.relative_to(DUMP)) for p in DUMP.rglob("*") if p.is_file())[:100]
        if proc.returncode:
            raise RuntimeError("dumper command failed")

        script = DUMP / "script.json"
        if not script.exists():
            raise FileNotFoundError("script.json missing")
        payload = json.loads(script.read_text(encoding="utf-8"))
        methods = payload.get("ScriptMethod", [])
        exact = []
        related = []
        for row in methods:
            name = str(row.get("Name", ""))
            type_sig = str(row.get("TypeSignature", ""))
            sig = str(row.get("Signature", ""))
            low = (name + " " + type_sig + " " + sig).lower()
            item = {
                "Address": row.get("Address"),
                "Name": name,
                "TypeSignature": type_sig,
                "Signature": sig,
            }
            if "setassetbundledecryptkey" in low:
                exact.append(item)
            elif "assetbundle" in low and ("decrypt" in low or "key" in low):
                related.append(item)

        info["method_count"] = len(methods)
        info["setter_methods"] = exact
        info["related_methods"] = related[:100]
        interesting = collect_interesting_methods(payload)
        info["interesting_methods"] = interesting
        info["interesting_method_code"] = add_method_code(interesting)
        info["dump_excerpts"] = extract_dump_excerpts()
        info["string_candidates"] = extract_string_candidates()
        info["ok"] = True
        return info, payload
    except Exception as exc:
        info["error"] = f"{type(exc).__name__}: {exc}"
        info["traceback"] = traceback.format_exc()[-10000:]
        return info, None


def sign_extend(v: int, bits: int):
    sign = 1 << (bits - 1)
    return (v & (sign - 1)) - (v & sign)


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


def find_callers(script_payload):
    methods = []
    for row in script_payload.get("ScriptMethod", []):
        try:
            addr = int(row.get("Address", 0))
        except Exception:
            continue
        if addr <= 0:
            continue
        methods.append({
            "address": addr,
            "name": str(row.get("Name", "")),
            "signature": str(row.get("Signature", "")),
            "type_signature": str(row.get("TypeSignature", "")),
        })
    methods.sort(key=lambda x: x["address"])
    starts = [x["address"] for x in methods]
    targets = [m for m in methods if "setassetbundledecryptkey" in (m["name"] + " " + m["signature"] + " " + m["type_signature"]).lower()]
    target_by_addr = {m["address"]: m for m in targets}

    def owner(pc):
        i = bisect.bisect_right(starts, pc) - 1
        return methods[i] if i >= 0 else None

    blob, secs = parse_exec_sections(IL2CPP)
    calls = []
    for sec in secs:
        start = sec["offset"]
        end = min(len(blob), start + sec["size"])
        usable = end - ((end - start) % 4)
        for off in range(start, usable, 4):
            insn = struct.unpack_from("<I", blob, off)[0]
            if insn & 0xFC000000 != 0x94000000:
                continue
            pc = sec["addr"] + (off - start)
            imm26 = insn & 0x03FFFFFF
            target = pc + sign_extend(imm26 << 2, 28)
            if target not in target_by_addr:
                continue
            calls.append({
                "call_rva": pc,
                "call_rva_hex": f"0x{pc:X}",
                "target_rva": target,
                "target": target_by_addr[target],
                "caller": owner(pc),
            })
    return {"targets": targets, "calls": calls, "caller_count": len(calls)}


def analyze_selected_method_calls(payload):
    selectors = [
        ("MainGame", "Awake"),
        ("TStudio.HUKT.Loader.ResourceLoader", "LoadAssetBundle"),
        ("TStudio.HUKT.Utilities.KTResourceCrypto", "SetKey"),
        ("TStudio.HUKT.Utilities.KTResourceCrypto", "Decrypt"),
        ("TStudio.HUKT.Utilities.KTResourceCrypto", "Encrypt"),
        ("TStudio.HUKT.Utilities.KTCrypto", ".cctor"),
        ("TStudio.HUKT.Utilities.KTCrypto.Cryptography", ".cctor"),
    ]
    methods = []
    for row in payload.get("ScriptMethod", []):
        try:
            addr = int(row.get("Address", 0))
        except Exception:
            continue
        if addr <= 0:
            continue
        methods.append({
            "address": addr,
            "name": str(row.get("Name", "")),
            "signature": str(row.get("Signature", "")),
            "type_signature": str(row.get("TypeSignature", "")),
        })
    methods.sort(key=lambda x: x["address"])
    addrs = [m["address"] for m in methods]
    exact = {m["address"]: m for m in methods}
    blob, secs = parse_exec_sections(IL2CPP)

    def method_end(addr):
        pos = bisect.bisect_right(addrs, addr)
        return addrs[pos] if pos < len(addrs) else addr + 2048

    results = []
    for type_sig, name in selectors:
        matches = [m for m in methods if m["type_signature"] == type_sig and m["name"] == name]
        for m in matches:
            off, sec = rva_to_file_offset(m["address"], secs)
            if off is None:
                results.append({**m, "error": "RVA not mapped"})
                continue
            end_addr = min(method_end(m["address"]), m["address"] + 4096)
            size = max(4, end_addr - m["address"])
            raw = blob[off:off + size]
            calls = []
            data_refs = []
            for rel in range(0, len(raw) - 3, 4):
                insn = struct.unpack_from("<I", raw, rel)[0]
                pc = m["address"] + rel
                if insn & 0xFC000000 == 0x94000000:
                    imm26 = insn & 0x03FFFFFF
                    target = pc + sign_extend(imm26 << 2, 28)
                    calls.append({
                        "pc": pc,
                        "pc_hex": f"0x{pc:X}",
                        "target": target,
                        "target_hex": f"0x{target:X}",
                        "resolved": exact.get(target),
                    })
                if insn & 0x9F000000 == 0x90000000:
                    immlo = (insn >> 29) & 0x3
                    immhi = (insn >> 5) & 0x7FFFF
                    imm21 = (immhi << 2) | immlo
                    page = (pc & ~0xFFF) + (sign_extend(imm21, 21) << 12)
                    reg = insn & 0x1F
                    for ahead in range(1, min(5, (len(raw)-rel)//4)):
                        insn2 = struct.unpack_from("<I", raw, rel + ahead*4)[0]
                        if insn2 & 0xFF000000 != 0x91000000:
                            continue
                        shift = (insn2 >> 22) & 1
                        imm12 = (insn2 >> 10) & 0xFFF
                        rn = (insn2 >> 5) & 0x1F
                        rd = insn2 & 0x1F
                        if rn != reg:
                            continue
                        target = page + (imm12 << (12 if shift else 0))
                        toff, tsec = rva_to_file_offset(target, secs)
                        preview = None
                        if toff is not None:
                            chunk = blob[toff:toff+96]
                            preview = {
                                "hex": chunk.hex(),
                                "ascii": "".join(chr(x) if 32 <= x <= 126 else "." for x in chunk),
                            }
                        data_refs.append({
                            "adrp_pc_hex": f"0x{pc:X}",
                            "add_pc_hex": f"0x{pc+ahead*4:X}",
                            "target_hex": f"0x{target:X}",
                            "target_section": tsec["name"] if tsec else None,
                            "preview": preview,
                        })
                        break
            results.append({
                **m,
                "address_hex": f"0x{m['address']:X}",
                "size": len(raw),
                "code_hex": raw.hex(),
                "direct_calls": calls,
                "data_refs": data_refs[:80],
            })
    return results


def write_compact(payload=None):
    compact = {
        "apk": RESULT.get("apk", {}),
        "dumper": {
            "ok": RESULT.get("dumper", {}).get("ok"),
            "method_count": RESULT.get("dumper", {}).get("method_count"),
            "setter_methods": RESULT.get("dumper", {}).get("setter_methods", []),
            "interesting_methods": [
                x for x in RESULT.get("dumper", {}).get("interesting_methods", [])
                if (
                    x.get("TypeSignature") in {
                        "MainGame",
                        "TStudio.HUKT.Loader.ResourceLoader",
                        "TStudio.HUKT.Utilities.KTResourceCrypto",
                        "TStudio.HUKT.Utilities.KTCrypto",
                        "TStudio.HUKT.Utilities.KTCrypto.Cryptography",
                    }
                )
            ][:120],
            "strings": [
                x for x in RESULT.get("dumper", {}).get("string_candidates", [])
                if any(k in str(x.get("value","")).lower() for k in (
                    "eabb22", "aselrias", "8947az", "assetbundledecrypt",
                    "unitycn", "ktresource", "crypto"
                ))
            ][:120],
        },
        "exact_markers": {
            name: [
                x for x in RESULT.get("markers", {}).get(name, [])
                if (
                    "setassetbundledecryptkey" in str(x).lower()
                    or "assetbundledecryptkey" in str(x).lower()
                )
            ][:40]
            for name in ("metadata", "libil2cpp", "libunity")
        },
        "selected_callgraph": analyze_selected_method_calls(payload) if payload else [],
        "errors": RESULT.get("errors", []),
    }
    (DIST / "compact.json").write_text(
        json.dumps(compact, ensure_ascii=False, indent=2), encoding="utf-8"
    )


def write_awake_probe(payload=None):
    out = {
        "apk": RESULT.get("apk", {}),
        "native_inventory": RESULT.get("native_inventory", []),
        "errors": RESULT.get("errors", []),
        "methods": [],
    }
    if payload:
        selected = analyze_selected_method_calls(payload)
        keep = []
        for item in selected:
            typ = item.get("type_signature")
            name = item.get("name")
            if (
                (typ == "MainGame" and name == "Awake")
                or (
                    typ == "TStudio.HUKT.Loader.ResourceLoader"
                    and name == "LoadAssetBundle"
                )
                or (
                    typ == "TStudio.HUKT.Utilities.KTResourceCrypto"
                    and name == "SetKey"
                )
            ):
                keep.append({
                    "type_signature": typ,
                    "name": name,
                    "signature": item.get("signature"),
                    "address": item.get("address"),
                    "address_hex": item.get("address_hex"),
                    "size": item.get("size"),
                    "code_hex": item.get("code_hex"),
                    "direct_calls": item.get("direct_calls", []),
                    "data_refs": item.get("data_refs", []),
                })
        out["methods"] = keep
    (DIST / "awake.json").write_text(
        json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8"
    )


def main():
    try:
        DIST.mkdir(parents=True, exist_ok=True)
        download_apk()
        RESULT["apk"] = {
            "bytes": APK.stat().st_size,
            "sha256": sha256(APK),
        }
        write_result()

        extract()
        terms = [
            b"SetAssetBundleDecryptKey",
            b"AssetBundleDecryptKey",
            b"AssetBundle",
            b"UnityCN",
            b"Decrypt",
            b"Encrypt",
        ]
        RESULT["markers"]["metadata"] = marker_scan(METADATA, terms)
        RESULT["markers"]["libil2cpp"] = marker_scan(IL2CPP, terms)
        if UNITY.exists():
            RESULT["markers"]["libunity"] = marker_scan(UNITY, terms)
        write_result()

        dumper, payload = run_dumper()
        RESULT["dumper"] = dumper
        write_result()

        if payload:
            RESULT["callgraph"] = find_callers(payload)
        write_awake_probe(payload)
        write_compact(payload)
        write_result()
    except Exception as exc:
        RESULT["errors"].append({
            "error": f"{type(exc).__name__}: {exc}",
            "traceback": traceback.format_exc(),
        })
        write_awake_probe(None)
        write_compact(None)
        write_result()


if __name__ == "__main__":
    main()
