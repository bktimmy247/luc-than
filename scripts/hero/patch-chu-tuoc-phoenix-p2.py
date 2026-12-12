# Phase 2: swap in the body-masked burn atlas and the sweep params (summon/burn lifetime/stagger). UTF-8 + LF.
import json, shutil, sys
from pathlib import Path
root = Path(__file__).resolve().parents[2]
src = Path(sys.argv[1]); vdir = root / 'assets/vfx/chu-tuoc-hoa-than'
atl = json.loads((src / 'atlases.json').read_text(encoding='utf-8'))
prov_p = vdir / 'provenance.json'; prov = json.loads(prov_p.read_text(encoding='utf-8'))
for k, m in atl.items():
    old = prov['clips'].get(k)
    if old and old['sha256'] == m['sha256']: continue
    if old and (vdir / old['file']).exists(): (vdir / old['file']).unlink()
    shutil.copy(src / m['file'], vdir / m['file'])
    m = dict(m); m['source'] = (old or {}).get('source', 'procedural (scripts/hero/build-chu-tuoc-phoenix-vfx.py), own work')
    prov['clips'][k] = m; print('updated', k, m['file'])
prov_p.write_bytes((json.dumps(prov, ensure_ascii=False, indent=2) + '\n').encode('utf-8'))
hp = root / 'assets/characters/chu-tuoc-hoa-than/hero.json'
hero = json.loads(hp.read_text(encoding='utf-8'))
hero['battle']['actions']['ultimate']['area']['sweep'].update({'summonMs': 400, 'burnMs': 1700, 'burnFadeMs': 450, 'staggerMs': 60})
hp.write_bytes((json.dumps(hero, ensure_ascii=False, indent=2) + '\n').encode('utf-8'))
