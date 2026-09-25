#!/usr/bin/env python3
from __future__ import annotations

import bisect
import importlib.util
import json
import struct
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
SAFE_PATH=ROOT/"scripts"/"vfx-runtime-callgraph-safe.py"
spec=importlib.util.spec_from_file_location("cm_safe_probe",SAFE_PATH)
safe=importlib.util.module_from_spec(spec); assert spec and spec.loader; spec.loader.exec_module(safe)

TARGETS={
    ("TStudio.HUKT.Control.Component.SkillManager","CreateEffect"),
    ("TStudio.HUKT.Control.Component.SkillManager","CreateBulletChaseTarget"),
    ("TStudio.HUKT.Control.Component.SkillManager","CreateExplosion"),
    ("TStudio.HUKT.Control.Component.Skill.Bullet","ActivateTrailEffect"),
    ("TStudio.HUKT.Control.Component.Skill.Bullet","PlayAnimation"),
    ("TStudio.HUKT.Control.Component.Skill.Bullet","PlayFadeOut"),
    ("TStudio.HUKT.Control.Component.Skill.Bullet","StopAnimation"),
    ("TStudio.HUKT.Control.Component.Skill.Bullet","Destroy"),
    ("TStudio.HUKT.Factory.AnimationManager.BulletAnimationManager","LoadExplodeEffectSounds"),
    ("TStudio.HUKT.Utilities.UnityComponent.BulletExplodeEffectAnimation2D","LoadSoundAsync"),
}

FLOW_TOKENS=("DoChaseTarget","DoLinearFly","DoStaticExplode","DoThrow","DoFlyToStartPos","DoCircleFly")


def normalize(row):
    try: addr=int(row.get("Address") or 0)
    except Exception: addr=0
    return {
        "address":addr,
        "address_hex":f"0x{addr:X}" if addr else None,
        "name":str(row.get("Name","")),
        "type":str(row.get("TypeSignature","")),
        "signature":str(row.get("Signature","")),
    }


def sign_extend(v,bits):
    sign=1<<(bits-1)
    return (v&(sign-1))-(v&sign)


def method_bounds(methods):
    ordered=sorted((m for m in methods if m["address"]>0), key=lambda m:m["address"])
    addrs=[m["address"] for m in ordered]
    return ordered,addrs


def scan_calls(blob,sections,methods):
    ordered,addrs=method_bounds(methods)
    by_addr={m["address"]:m for m in ordered}
    calls=[]
    for idx,m in enumerate(ordered):
        off,_=safe.rva_to_file_offset(m["address"],sections)
        if off is None: continue
        next_addr=addrs[idx+1] if idx+1<len(addrs) else m["address"]+2048
        size=max(4,min(4096,next_addr-m["address"]))
        raw=blob[off:off+size]
        for rel in range(0,len(raw)-3,4):
            insn=struct.unpack_from("<I",raw,rel)[0]
            if insn&0xFC000000!=0x94000000: continue
            pc=m["address"]+rel
            target_addr=pc+sign_extend((insn&0x03FFFFFF)<<2,28)
            target=by_addr.get(target_addr)
            if target:
                calls.append((m,target,pc))
    return calls


def interesting_flow_method(m):
    text=f"{m['type']} {m['name']} {m['signature']}"
    return any(tok in text for tok in FLOW_TOKENS)


def main():
    try:
        safe.log("focused lifecycle callers: downloading owner APK")
        safe.download_apk()
        if safe.APK.stat().st_size!=safe.EXPECTED_SIZE or safe.sha256(safe.APK)!=safe.EXPECTED_SHA256:
            raise RuntimeError("APK identity mismatch")
        safe.extract_runtime_files()
        payload=safe.run_dumper()
        methods=[normalize(x) for x in payload.get("ScriptMethod",[])]
        methods=[m for m in methods if m["address"]>0]
        blob,sections=safe.parse_exec_sections(safe.IL2CPP)
        calls=scan_calls(blob,sections,methods)

        targets=[m for m in methods if (m["type"],m["name"]) in TARGETS]
        target_addrs={m["address"] for m in targets}
        flow=[m for m in methods if interesting_flow_method(m)]
        flow_addrs={m["address"] for m in flow}

        callers=[]
        target_callees=[]
        flow_edges=[]
        for src,dst,pc in calls:
            row={
                "source_type":src["type"],"source_name":src["name"],"source_signature":src["signature"],"source_rva":src["address_hex"],
                "target_type":dst["type"],"target_name":dst["name"],"target_signature":dst["signature"],"target_rva":dst["address_hex"],
                "callsite":f"0x{pc:X}",
            }
            if dst["address"] in target_addrs:
                callers.append(row)
            if src["address"] in target_addrs:
                target_callees.append(row)
            if src["address"] in flow_addrs or dst["address"] in flow_addrs:
                # keep only project-space or target-related edges to reduce noise
                if ("TStudio.HUKT" in src["type"] or "TStudio.HUKT" in dst["type"]):
                    flow_edges.append(row)

        def sortkey(row):
            return (row["target_type"],row["target_name"],row["source_type"],row["source_name"],row["callsite"])
        callers.sort(key=sortkey); target_callees.sort(key=sortkey); flow_edges.sort(key=sortkey)

        print("CM_VFX_LIFECYCLE_TARGETS="+json.dumps(targets,separators=(",",":"),ensure_ascii=False),flush=True)
        for row in callers[:260]:
            print("CM_VFX_CALLER="+json.dumps(row,separators=(",",":"),ensure_ascii=False),flush=True)
        for row in target_callees[:260]:
            print("CM_VFX_TARGET_CALLEE="+json.dumps(row,separators=(",",":"),ensure_ascii=False),flush=True)
        for row in flow_edges[:360]:
            print("CM_VFX_FLOW_EDGE="+json.dumps(row,separators=(",",":"),ensure_ascii=False),flush=True)

        summary={
            "method_count":len(methods),
            "direct_call_edges":len(calls),
            "target_count":len(targets),
            "caller_edges":len(callers),
            "target_callee_edges":len(target_callees),
            "flow_method_count":len(flow),
            "flow_edges":len(flow_edges),
        }
        print("CM_VFX_LIFECYCLE_SUMMARY="+json.dumps(summary,separators=(",",":")),flush=True)
    finally:
        safe.APK.unlink(missing_ok=True); safe.METADATA.unlink(missing_ok=True); safe.IL2CPP.unlink(missing_ok=True)


if __name__=="__main__": main()
