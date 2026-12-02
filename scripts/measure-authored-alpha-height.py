"""Measure full visible alpha bounds of authored battle clips (separate VFX excluded).

Outputs a PARTIAL inventory: authored renderer families only. It is not a complete
battle correction manifest; legacy and custom renderers need their own adapters.
"""
import json, statistics, sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
CHARACTERS = ROOT / 'assets/characters'
rows = []
errors = []
for hero_path in sorted(CHARACTERS.glob('*/hero.json')):
    root = hero_path.parent
    hero = json.loads(hero_path.read_text(encoding='utf-8'))
    if hero.get('battle', {}).get('owner') == 'legacy':
        continue
    meta = json.loads((root / hero.get('clipsMeta', 'runtime-meta.json')).read_text(encoding='utf-8'))
    profile = json.loads((root / 'presentation.json').read_text(encoding='utf-8'))
    visual_scale = 310 / profile['referenceBodyHeight'] * profile.get('battleScale', 1)
    for key, clip in meta['clips'].items():
        heights = []
        total = 0
        try:
            for page in clip['pages']:
                path = root / page['file']
                alpha = Image.open(path).getchannel('A')
                w, h = clip['cellW'], clip['cellH']
                cols = page.get('cols', clip.get('cols'))
                for i in range(page['frames']):
                    x, y = (i % cols) * w, (i // cols) * h
                    if x + w > alpha.width or y + h > alpha.height:
                        raise ValueError(f'frame {i} exceeds atlas {path}')
                    box = alpha.crop((x, y, x+w, y+h)).getbbox()
                    if box: heights.append(box[3] - box[1])
                    total += 1
            if total != clip['frames'] or not heights:
                raise ValueError(f'{total} frames / {len(heights)} visible, expected {clip["frames"]}')
            rows.append(dict(slug=hero['slug'], state=key, frames=total, visibleFrames=len(heights),
                alphaMedian=statistics.median(heights), visualScale=visual_scale,
                existingScaleFix=clip.get('scaleFix', 1)))
        except Exception as exc:
            errors.append(dict(slug=hero['slug'], state=key, error=str(exc)))
reference = next(r for r in rows if r['slug'] == 'hoa-tinh-lan' and r['state'] == 'idle')
target = reference['alphaMedian'] * reference['visualScale'] * reference['existingScaleFix']
for row in rows:
    row['existingEffectiveHeight'] = row['alphaMedian'] * row['visualScale'] * row['existingScaleFix']
    row['replacementScaleFix'] = target / (row['alphaMedian'] * row['visualScale'])
output = dict(scope='PARTIAL authored renderer only; not runtime-integrated', target=target, rows=rows, errors=errors)
out = ROOT / 'tmp-authored-alpha-height.json'
out.write_text(json.dumps(output, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
if '--write' in sys.argv:
    if errors:
        raise SystemExit('Refusing to write corrections: measurement errors')
    corrections = {}
    for row in rows:
        corrections.setdefault(row['slug'], {})[row['state']] = row['replacementScaleFix']
    (ROOT / 'src/runtime/authored-alpha-scale.json').write_text(
        json.dumps(corrections, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print('families', len({r['slug'] for r in rows}), 'clips', len(rows), 'errors', len(errors), 'target', target)
for error in errors: print(error)
