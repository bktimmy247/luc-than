"""Build the approved-to-review purple smoke from the user's Kiếm Thế ZIP.
Usage: python scripts/co-nuong-smoke-from-pack.py /path/to/KIEMTHE-VFX-SFX-FULL-20261017.zip
Requires Pillow. Preserves RGBA and source offsets; no keying/recoloring.
"""
import io
import json
import sys
import zipfile
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[1]
code = 'zgm_110_hqps_b'
source = 'SKILLPACK/vfx/gumu/' + code + '/'
with zipfile.ZipFile(sys.argv[1]) as archive:
    info = json.loads(archive.read(source + 'info.json'))
    assert len(info['frames']) == 15
    cols, width, height, padding = 5, 156, 138, 12
    atlas = Image.new('RGBA', (cols * width, 3 * height))
    for index, frame in enumerate(info['frames']):
        name = frame['png']
        assert '/' not in name and '\\' not in name and '..' not in name
        image = Image.open(io.BytesIO(archive.read(source + name))).convert('RGBA')
        assert image.width + frame['ox'] <= width - 2 * padding
        assert image.height + frame['oy'] <= height - 2 * padding
        atlas.paste(image, ((index % cols) * width + padding + frame['ox'], (index // cols) * height + padding + frame['oy']))
    output = root / 'assets/vfx/co-nuong/vfx-parasite-smoke.webp'
    output.parent.mkdir(parents=True, exist_ok=True)
    atlas.save(output, lossless=True, method=6)
    print(output)
