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

# Intentional post-build schema error used only to test whether Vercel's
# deployment error metadata echoes an invalid value. Build exits 0.
marker="WD120_ERR_TRANSPORT_TEST_A91C7F"
config={
  "version": marker,
  "routes":[{"src":"/","status":200}]
}
(OUT/"config.json").write_text(json.dumps(config, separators=(",",":")), encoding="utf-8")
print("post-build validation transport test written", flush=True)
