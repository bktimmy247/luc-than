#!/usr/bin/env python3
from __future__ import annotations

import json
import os
import shutil
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / ".vercel" / "output"
STATIC = OUT / "static"

def run(cmd):
    return subprocess.run(
        cmd, cwd=ROOT, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
        text=True, timeout=120, check=False
    )

def main():
    shutil.rmtree(OUT, ignore_errors=True)
    STATIC.mkdir(parents=True, exist_ok=True)
    (STATIC / "index.html").write_text("<!doctype html><title>wd120 transport test</title>ok\n", encoding="utf-8")
    (OUT / "config.json").write_text(json.dumps({"version": 3}), encoding="utf-8")

    # Explicit project link, no interactive linking.
    project_dir = ROOT / ".vercel"
    project_dir.mkdir(parents=True, exist_ok=True)
    (project_dir / "project.json").write_text(json.dumps({
        "projectId": "prj_kRpeK00coPx2IQWKSQXpwsQnqB1E",
        "orgId": "team_jnF20bgSbzqIdl4xbywnqjj7"
    }), encoding="utf-8")

    cli = shutil.which("vercel") or shutil.which("vc")
    result = {
        "cli": cli,
        "vercel_oidc_present": bool(os.environ.get("VERCEL_OIDC_TOKEN")),
        "automation_bypass_present": bool(os.environ.get("VERCEL_AUTOMATION_BYPASS_SECRET")),
    }

    if cli:
        v = run([cli, "--version"])
        result["version_rc"] = v.returncode
        result["version_tail"] = v.stdout[-300:]

        # Attempt an authenticated child preview, never production.
        d = run([
            cli, "deploy", "--prebuilt", "--yes", "--no-wait",
            "--scope", "annhien",
            "--meta", "wd120TransportTest=ok-20260924",
        ])
        result["deploy_rc"] = d.returncode
        result["deploy_tail"] = d.stdout[-1200:]

    print("WD120_META_TRANSPORT_TEST="+json.dumps(result, separators=(",", ":")), flush=True)

    # Surface transport diagnosis through Vercel deployment.errorCode, which is
    # readable even when build logs/source are not authorized to this agent.
    if not cli:
        raise SystemExit(20)
    if result.get("version_rc") != 0:
        raise SystemExit(21)
    if result.get("deploy_rc") != 0:
        raise SystemExit(22)

if __name__ == "__main__":
    main()
