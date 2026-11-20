from pathlib import Path
import shutil
src=Path(r'C:\lt\packs\_qa\kinhho-sfx-preview')
dst=Path(r'C:\Users\Admin\aicoworker\openclaw\workspace-main\outputs\qa\kinhho-fall-sfx-review')
for name in ['kinhho-candidate-atk-sword-slice-dragonstudio.mp3','kinhho-candidate-ulti-epic-spell-impact-dragonstudio.mp3']:
 s=src/name
 if not s.exists(): raise SystemExit(f'missing {s}')
 d=dst/name; shutil.copy2(s,d); print(d,d.stat().st_size)
