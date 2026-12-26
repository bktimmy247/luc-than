#!/usr/bin/env python3
"""Tạo bộ kịch bản dựng cho một tướng từ bộ mẫu, điền đường dẫn và đổi tên một lần.

  python3 cong-cu/tao-bo-dung.py --mau tuyet-vo-ngan --slug song-dong --khoa song_dong --ten "Âm Dương Song Đồng" --goc /root/sd --repo /home/claude/luc-than

Ra: <goc>/ gồm kịch bản đã đổi tên, <goc>/sim (công cụ cân bằng), <goc>/src (khung PNG nếu nhánh này có khung của tướng).
CHỈ đường dẫn và tên được đổi. Luật chiêu (t/eng.py), chữ và số (t/hero.mjs, t/stats.json), dàn cảnh (t/acting.mjs), cắt khung
(build.py, meas.py), hiệu ứng (vfx.py), icon, mốc mặt, số đếm trong t/reg2.py vẫn là của TƯỚNG MẪU: đọc và viết lại cho tướng mới.
Các dòng assert trong t/reg*.py sẽ dừng ở chỗ main đã đổi; sửa đúng chỗ đó, đừng bỏ assert."""
import argparse, shutil, subprocess, sys
from pathlib import Path
BG = Path(__file__).resolve().parent.parent
TEN = {'tuyet-vo-ngan': 'Tuyết Vô Ngân', 'huyen-cam': 'Huyền Cầm Vô Mục', 'ky-nuong': 'Thiên Cục Kỳ Nương'}
CHU = {'.md', '.py', '.mjs', '.js', '.sh', '.json', '.txt'}
a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
a.add_argument('--mau', choices=TEN, default='tuyet-vo-ngan'); a.add_argument('--slug'); a.add_argument('--khoa'); a.add_argument('--ten')
a.add_argument('--goc', required=True); a.add_argument('--repo', required=True)
o = a.parse_args(); goc, repo = Path(o.goc).resolve(), Path(o.repo).resolve()
if not (repo / 'scripts/build-static.mjs').exists(): sys.exit(f'{repo} không phải repo game')
if goc.exists() and any(goc.iterdir()): sys.exit(f'{goc} đã có tệp, chọn thư mục khác')
doi = [('@GOC@', str(goc)), ('@REPO@', str(repo)), ('@BG@', str(BG))]
if o.slug:
    if not (o.khoa and o.ten): sys.exit('--slug cần kèm --khoa và --ten')
    m = o.mau.replace('-', '_'); doi += [(o.mau, o.slug), (m.upper(), o.khoa.upper()), (m, o.khoa), (TEN[o.mau], o.ten)]
def chep(tu, den, ds):
    for p in sorted(tu.rglob('*')):
        if not p.is_file() or '__pycache__' in p.parts: continue
        q = den / p.relative_to(tu)
        if o.slug: q = q.with_name(q.name.replace(o.mau, o.slug))
        q.parent.mkdir(parents=True, exist_ok=True)
        if p.suffix in CHU:
            s = p.read_text('utf8')
            for x, y in ds: s = s.replace(x, y)
            q.write_text(s, 'utf8')
        else: shutil.copyfile(p, q)
        if p.suffix == '.sh': q.chmod(0o755)
chep(BG / 'cong-cu/tuong' / o.mau, goc, doi)
chep(BG / 'cong-cu/can-bang', goc / 'sim', doi[:3])
for d in ('src', 'out', 'shot', 'vfxout', 'v'): (goc / d).mkdir(exist_ok=True)
if o.slug and any((BG / 'khung-hinh' / o.slug).glob('*/*.webp')):
    subprocess.run([sys.executable, str(BG / 'cong-cu/giai-khung.py'), o.slug, str(goc / 'src')], check=True)
print('xong:', goc)
