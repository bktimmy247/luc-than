#!/usr/bin/env python3
"""Bake the summon VFX atlas and write its cell table into src/ui/summon-fx.js, then refold the fragments.
Usage: python3 scripts/ui/sync-summon-fx-atlas.py"""
import json, os, re, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
out = subprocess.run([sys.executable, os.path.join(ROOT, 'scripts/ui/build-summon-fx.py')], capture_output=True, text=True, check=True).stdout
info = json.loads(out.strip().splitlines()[-1])
atlas = json.dumps({'src': info['src'], 'cells': info['cells']}, separators=(',', ':'))
p = os.path.join(ROOT, 'src/ui/summon-fx.js')
s = open(p, encoding='utf8').read()
s, n = re.subn(r'const ATLAS = \{.*?\}\};', lambda m: 'const ATLAS = ' + atlas + ';', s, count=1)
assert n == 1
open(p, 'w', encoding='utf8').write(s)
subprocess.run([sys.executable, os.path.join(ROOT, 'scripts/ui/fold-summon-reveal.py')], check=True)
print(info['src'], info['bytes'])
