from pathlib import Path
import shutil
repo=Path(r'C:\lt\wt-30heroes-720qa')
out=Path(r'C:\Users\Admin\aicoworker\openclaw\workspace-main\outputs\qa\kinhho-fall-sfx-review')
out.mkdir(parents=True,exist_ok=True)
items={
 'fall-in-battle.png':repo/'docs/qa/kinh-ho-yeu/battle-fall-review-100.png',
 'fall-atlas.webp':repo/'assets/characters/kinh-ho-yeu/fall-die-0-47c64080.webp',
 'current-atk.wav':repo/'assets/audio/sfx/kinh-ho-yeu/basic.wav',
 'current-atk-hit.wav':repo/'assets/audio/sfx/kinh-ho-yeu/basic-hit.wav',
 'current-ulti.wav':repo/'assets/audio/sfx/kinh-ho-yeu/ultimate.wav',
 'current-ulti-vfx.wav':repo/'assets/audio/sfx/kinh-ho-yeu/ultimate-vfx.wav',
}
preview=Path(r'C:\lt\packs\_qa\kinhho-sfx-preview')
for code in ['cy_fjcx_c','em_fxsy_c','em_jdfg_c','em_chpd_c','em_jyfg_c','em_yqxc_c']:
 items[f'kiemthe-{code}.wav']=preview/f'{code}.wav'
for name,src in items.items():
 if not src.exists(): print('MISSING',src);continue
 dst=out/name
 if src.resolve()!=dst.resolve(): shutil.copy2(src,dst)
 print(name, dst.stat().st_size)
