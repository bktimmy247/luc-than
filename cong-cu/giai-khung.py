#!/usr/bin/env python3
"""Giải khung hình (webp không mất nét) ra PNG đúng tên cũ: giai-khung.py <tướng> <thư mục ra>  ->  <ra>/<động tác>/NNN.png"""
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image
tu = Path(__file__).resolve().parent.parent / 'khung-hinh' / sys.argv[1]; ra = Path(sys.argv[2])
def mot(p):
    q = ra / p.parent.name / (p.stem + '.png'); q.parent.mkdir(parents=True, exist_ok=True); Image.open(p).convert('RGB').save(q, compress_level=1)
ds = sorted(tu.glob('*/*.webp'))
if not ds: sys.exit(f'chưa có khung của {sys.argv[1]}: chụp từ Flow theo cong-cu/chup-khung/CHUP-KHUNG.md')
with ThreadPoolExecutor(4) as e: list(e.map(mot, ds))
for d in sorted({p.parent.name for p in ds}): print(d, sum(p.parent.name == d for p in ds))
