#!/usr/bin/env python3
from __future__ import annotations
import json, shutil
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/".vercel"/"output"
STATIC=OUT/"static"
shutil.rmtree(OUT, ignore_errors=True)
STATIC.mkdir(parents=True)
(STATIC/"index.html").write_text("<!doctype html><title>transport</title>ok\n", encoding="utf-8")
config={
  "version":3,
  "routes":[
    {
      "src":"/wd120-build-output-report",
      "status":307,
      "headers":{"Location":"https://example.com/WD120_BUILD_OUTPUT_OK_20260924"}
    },
    {"handle":"filesystem"}
  ]
}
(OUT/"config.json").write_text(json.dumps(config, separators=(",",":")), encoding="utf-8")
print("build-output transport marker written", flush=True)
