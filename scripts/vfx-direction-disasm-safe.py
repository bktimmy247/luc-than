#!/usr/bin/env python3
from __future__ import annotations

import bisect
import importlib.util
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SAFE_PATH = ROOT / "scripts" / "vfx-runtime-callgraph-safe.py"

spec = importlib.util.spec_from_file_location("cm_safe_probe", SAFE_PATH)
safe = importlib.util.module_from_spec(spec)
assert spec and spec.loader
spec.loader.exec_module(safe)

TARGET_NAMES = {
    "GetDirection16ByAngle360",
    "Dir16ToDirVector",
    "GetDir16Angle",
    "Dir16ToDir8",
    "Dir8ToDir16",
}


def install_capstone():
    target = Path("/tmp/cm-capstone")
    shutil.rmtree(target, ignore_errors=True)
    target.mkdir(parents=True)
    proc = subprocess.run(
        [
            sys.executable, "-m", "pip", "install", "--quiet",
            "--disable-pip-version-check", "--no-cache-dir",
            "--target", str(target), "capstone",
        ],
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        timeout=240,
    )
    if proc.returncode:
        raise RuntimeError("capstone install failed: " + proc.stdout[-3000:])
    sys.path.insert(0, str(target))


def normalize(row):
    try:
        address = int(row.get("Address") or 0)
    except Exception:
        address = 0
    return {
        "address": address,
        "name": str(row.get("Name", "")),
        "type": str(row.get("TypeSignature", "")),
        "signature": str(row.get("Signature", "")),
    }


def main():
    try:
        safe.log("direction helper probe: downloading owner APK")
        safe.download_apk()
        digest = safe.sha256(safe.APK)
        if safe.APK.stat().st_size != safe.EXPECTED_SIZE or digest != safe.EXPECTED_SHA256:
            raise RuntimeError("APK identity mismatch")
        safe.extract_runtime_files()
        payload = safe.run_dumper()

        methods = [normalize(row) for row in payload.get("ScriptMethod", [])]
        methods = [m for m in methods if m["address"] > 0]
        methods.sort(key=lambda m: m["address"])
        addresses = [m["address"] for m in methods]

        targets = [m for m in methods if m["name"] in TARGET_NAMES]
        install_capstone()
        from capstone import Cs, CS_ARCH_ARM64, CS_MODE_LITTLE_ENDIAN

        blob, sections = safe.parse_exec_sections(safe.IL2CPP)
        md = Cs(CS_ARCH_ARM64, CS_MODE_LITTLE_ENDIAN)

        print("CM_DIR16_HELPERS=" + json.dumps(
            [{"type":m["type"],"name":m["name"],"signature":m["signature"],"rva":f"0x{m['address']:X}"} for m in targets],
            separators=(",", ":"), ensure_ascii=False
        ), flush=True)

        for method in targets:
            offset, sec = safe.rva_to_file_offset(method["address"], sections)
            if offset is None:
                continue
            pos = bisect.bisect_right(addresses, method["address"])
            next_addr = addresses[pos] if pos < len(addresses) else method["address"] + 1024
            size = max(4, min(1024, next_addr - method["address"]))
            raw = blob[offset:offset+size]
            instructions = [
                {
                    "address": f"0x{ins.address:X}",
                    "mnemonic": ins.mnemonic,
                    "op_str": ins.op_str,
                }
                for ins in md.disasm(raw, method["address"])
            ]
            print("CM_DIR16_DISASM=" + json.dumps(
                {
                    "type": method["type"],
                    "name": method["name"],
                    "signature": method["signature"],
                    "rva": f"0x{method['address']:X}",
                    "section": sec["name"],
                    "bytes": len(raw),
                    "instructions": instructions[:180],
                },
                separators=(",", ":"), ensure_ascii=False
            ), flush=True)
    finally:
        safe.APK.unlink(missing_ok=True)
        safe.METADATA.unlink(missing_ok=True)
        safe.IL2CPP.unlink(missing_ok=True)


if __name__ == "__main__":
    main()
