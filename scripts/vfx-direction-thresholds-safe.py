#!/usr/bin/env python3
from __future__ import annotations

import importlib.util
import json
import shutil
import struct
import subprocess
import sys
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
SAFE_PATH=ROOT/"scripts"/"vfx-runtime-callgraph-safe.py"
spec=importlib.util.spec_from_file_location("cm_safe_probe",SAFE_PATH)
safe=importlib.util.module_from_spec(spec); assert spec and spec.loader; spec.loader.exec_module(safe)

START=0x189FD8C
END=0x189FFAC
DIR16_X_TABLE_RVA=0x78F454
DIR16_Y_TABLE_RVA=0x78F494

def install_capstone():
    d=Path("/tmp/cm-capstone-thresholds"); shutil.rmtree(d,ignore_errors=True); d.mkdir(parents=True)
    p=subprocess.run([sys.executable,"-m","pip","install","--quiet","--disable-pip-version-check","--no-cache-dir","--target",str(d),"capstone"],stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True,timeout=240)
    if p.returncode: raise RuntimeError(p.stdout[-3000:])
    sys.path.insert(0,str(d))

def f32_from_bits(v): return struct.unpack("<f",struct.pack("<I",v & 0xffffffff))[0]

def parse_all_sections(path):
    data=path.read_bytes()
    shoff=struct.unpack_from("<Q",data,0x28)[0]
    shentsize=struct.unpack_from("<H",data,0x3A)[0]
    shnum=struct.unpack_from("<H",data,0x3C)[0]
    sections=[]
    for i in range(shnum):
        off=shoff+i*shentsize
        _name,typ=struct.unpack_from("<II",data,off)
        flags,addr,foff,size=struct.unpack_from("<QQQQ",data,off+8)
        if typ==1 and size:
            sections.append({"addr":addr,"offset":foff,"size":size,"flags":flags})
    return data,sections

def read_f32_rva(blob,sections,rva):
    for sec in sections:
        if sec["addr"]<=rva<sec["addr"]+sec["size"]:
            off=sec["offset"]+(rva-sec["addr"])
            return struct.unpack_from("<f",blob,off)[0]
    return None

def main():
    try:
        safe.download_apk()
        if safe.sha256(safe.APK)!=safe.EXPECTED_SHA256: raise RuntimeError("APK SHA mismatch")
        safe.extract_runtime_files()
        install_capstone()
        from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
        blob,sections=safe.parse_exec_sections(safe.IL2CPP)
        all_blob,all_sections=parse_all_sections(safe.IL2CPP)
        vector_table=[
            {
                "value":i,
                "x":read_f32_rva(all_blob,all_sections,DIR16_X_TABLE_RVA+i*4),
                "y":read_f32_rva(all_blob,all_sections,DIR16_Y_TABLE_RVA+i*4),
            }
            for i in range(16)
        ]
        print("CM_DIR16_VECTOR_TABLE="+json.dumps(vector_table,separators=(",",":")),flush=True)
        off,_=safe.rva_to_file_offset(START,sections)
        raw=blob[off:off+(END-START)]
        md=Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN)
        xaddr={}; wval={}; sval={}
        simplified=[]
        for ins in md.disasm(raw,START):
            m=ins.mnemonic; o=ins.op_str
            parts=[p.strip() for p in o.split(",")]
            if m=="adrp" and len(parts)>=2 and parts[0].startswith("x"):
                xaddr[parts[0]]=int(parts[1].lstrip("#"),16)
            elif m=="add" and len(parts)>=3 and parts[0].startswith("x") and parts[1] in xaddr and parts[2].startswith("#"):
                xaddr[parts[0]]=xaddr[parts[1]]+int(parts[2][1:],0)
            elif m=="mov" and len(parts)>=2 and parts[0].startswith("w") and parts[1].startswith("#"):
                wval[parts[0]]=int(parts[1][1:],0)
                if parts[0]=="w0": simplified.append({"at":f"0x{ins.address:X}","op":"return_value","value":wval[parts[0]]})
            elif m=="fmov" and len(parts)>=2 and parts[0].startswith("s") and parts[1] in wval:
                sval[parts[0]]=f32_from_bits(wval[parts[1]])
            elif m=="ldr" and len(parts)>=2 and parts[0].startswith("s") and "[" in o:
                dst=parts[0]
                inside=o[o.index("[")+1:o.index("]")]
                toks=[t.strip() for t in inside.split(",")]
                base=toks[0]; delta=0
                if len(toks)>1 and toks[1].startswith("#"): delta=int(toks[1][1:],0)
                if base in xaddr:
                    val=read_f32_rva(all_blob,all_sections,xaddr[base]+delta)
                    if val is not None: sval[dst]=val
            elif m in ("fcmp","fccmp"):
                rhs=parts[1] if len(parts)>1 else None
                simplified.append({"at":f"0x{ins.address:X}","op":m,"rhs":sval.get(rhs,rhs),"raw":o})
            elif m.startswith("b."):
                simplified.append({"at":f"0x{ins.address:X}","op":m,"target":o})
            elif m=="ret":
                simplified.append({"at":f"0x{ins.address:X}","op":"ret"})
        thresholds=sorted({round(float(x["rhs"]),6) for x in simplified if x["op"] in ("fcmp","fccmp") and isinstance(x.get("rhs"),float)})
        returns=[x["value"] for x in simplified if x["op"]=="return_value"]
        print("CM_DIR16_THRESHOLDS="+json.dumps({"thresholds":thresholds,"return_values_in_code_order":returns,"simplified":simplified},separators=(",",":")),flush=True)
    finally:
        safe.APK.unlink(missing_ok=True); safe.METADATA.unlink(missing_ok=True); safe.IL2CPP.unlink(missing_ok=True)

if __name__=="__main__": main()
