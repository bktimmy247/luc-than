#!/usr/bin/env python3
"""Nén khung PNG vừa chụp để đưa lên nhánh: nen-khung.py <thư mục có <động tác>/NNN.png> <tướng>. Không mất nét, đọc lại từng tệp để so."""
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image
tu = Path(sys.argv[1]); ra = Path(__file__).resolve().parent.parent / 'khung-hinh' / sys.argv[2]
def mot(p):
    q = ra / p.parent.name / (p.stem + '.webp'); q.parent.mkdir(parents=True, exist_ok=True); im = Image.open(p).convert('RGB')
    im.save(q, 'WEBP', lossless=True, quality=80, method=4); assert (np.array(Image.open(q).convert('RGB')) == np.array(im)).all(), q; return q.stat().st_size
if __name__ == '__main__':
    with ProcessPoolExecutor(4) as e: r = list(e.map(mot, sorted(tu.glob('*/*.png')), chunksize=8))
    print(len(r), 'khung', round(sum(r) / 1e6, 1), 'MB')
