# One-shot patch (UTF-8 safe): wire the phoenix-sweep atlases into Chu Tuoc Hoa Than's provenance + hero.json.
import json, shutil, sys
from pathlib import Path
root = Path(__file__).resolve().parents[2]
src = Path(sys.argv[1])
vdir = root / 'assets/vfx/chu-tuoc-hoa-than'
atl = json.loads((src / 'atlases.json').read_text(encoding='utf-8'))
for k, m in atl.items():
    shutil.copy(src / m['file'], vdir / m['file'])
prov_p = vdir / 'provenance.json'
prov = json.loads(prov_p.read_text(encoding='utf-8'))
old = prov['clips'].pop('vfx-ultimate', None)
if old and (vdir / old['file']).exists():
    (vdir / old['file']).unlink()
for k, m in atl.items():
    m = dict(m)
    m['source'] = 'own AI-generated art (Gemini nano-banana-3, owner-approved 12/12/2026) in the owner Chu Tuoc sprite style' if k == 'vfx-phoenix-fly' else 'procedural (scripts/hero/build-chu-tuoc-phoenix-vfx.py), own work'
    prov['clips'][k] = m
prov['source']['vfx'] = ('basic: owner-supplied green-screen clip vfxatk.mp4; ultimate (phoenix sweep): our own AI-generated phoenix '
                         'art in the owner style + procedural trail/burn/impact, built by scripts/hero/build-chu-tuoc-phoenix-vfx.py')
prov_p.write_text(json.dumps(prov, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')

hp = root / 'assets/characters/chu-tuoc-hoa-than/hero.json'
hero = json.loads(hp.read_text(encoding='utf-8'))
ult = hero['battle']['actions']['ultimate']
# Demo v3 beat table @30fps scaled onto the 18-frame body clip (4032 ms at tempo 1.0):
# cast -> summon -> sweep (release) -> 3 pass-through hits -> burn afterglow -> idle.
ult.update({'release': 2480, 'hits': [2880], 'vfxEnd': 4032, 'recovery': 4032})
ult['area'] = {'vfx': 'vfx-phoenix-fly', 'anchor': 'body', 'shake': 2,
               'sweep': {'trail': 'vfx-phoenix-trail', 'impact': 'vfx-phoenix-impact', 'burn': 'vfx-phoenix-burn',
                         'flyMs': 1070, 'scale': 1.25, 'burnMs': 1600, 'tintMs': 100}}
ult.pop('hitTargets', None)
hp.write_text(json.dumps(hero, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print('ok', list(prov['clips']))
