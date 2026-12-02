"""Measure BODY-based per-clip scale corrections for authored battle clips.

Replaces the alpha-bbox-median method (e77.../e7c7ed18) which treated baked-in VFX
(fire, explosions) and stretched poses as body pixels and shrank the character.

Body height per frame:
  1. alpha >= 128 (no glow halos);
  2. pixels below the clip's foot line are dropped (ground fire never holds the feet);
  3. top rows with max alpha run < 20 px are dropped (hair strands, sparks);
  4. VFX-dominated frames are excluded from the median: bbox width > 1.25 x clip
     median width (explosion fills the cell) or bbox bottom > foot+6.
Clip body height = median over the surviving frames (requires >= 40% clean frames,
otherwise the clip is flagged for manual review).

replacementScaleFix = idle_body / clip_body  (exactly the previous contract, but on
body pixels instead of the VFX-inflated alpha bbox).
"""
import json, statistics, sys
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
CHARACTERS = ROOT / 'assets/characters'
MANIFEST = ROOT / 'src/runtime/authored-alpha-scale.json'
TOP_RUN_MIN = 20          # px: rows narrower than this at the top are sparks/hair
WIDTH_FACTOR = 1.25       # bbox width > 1.25 x median width => VFX-dominated
MIN_CLEAN_FRACTION = 0.4
TOP_TRIM_FOOT_DROP = 40   # airborne frame: bottom may sit up to 40px above the foot line


def frame_body(clip, page, i, im_cache):
    w, h = clip['cellW'], clip['cellH']
    foot = int(clip.get('foot', h))
    cols = page.get('cols', clip.get('cols'))
    x, y = (i % cols) * w, (i // cols) * h
    alpha = im_cache[page['file']]
    a = alpha[y:y+h, x:x+w]
    m = a >= 128
    m[foot:, :] = False                                   # below-foot fire
    if not m.any():
        return None
    ys, xs = np.where(m)
    top, bottom = int(ys.min()), int(ys.max())
    # drop narrow top rows (sparks above the head / stray hair strands)
    while top <= bottom:
        row = m[top]
        if row.sum() and _max_run(row) >= TOP_RUN_MIN:
            break
        top += 1
    if top > bottom:
        return None
    return dict(top=top, bottom=bottom, h=bottom - top + 1, w=int(xs.max() - xs.min() + 1))


def _max_run(row):
    best = cur = 0
    for v in row:
        cur = cur + 1 if v else 0
        if cur > best:
            best = cur
    return best


def measure_clip(clip):
    cache = {}
    raw = []
    for page in clip['pages']:
        if page['file'] not in cache:
            cache[page['file']] = np.asarray(Image.open(Path(clip['_root']) / page['file']).convert('RGBA'))[..., 3]
        cols = page.get('cols', clip.get('cols'))
        for i in range(page['frames']):
            x, y = (i % cols) * clip['cellW'], (i // cols) * clip['cellH']
            f = frame_body(clip, page, i, cache)
            if f:
                raw.append(f)
    if not raw:
        raise ValueError('no visible body frames')
    med_w = statistics.median(f['w'] for f in raw)
    clean = [f for f in raw if f['w'] <= WIDTH_FACTOR * med_w and f['bottom'] <= int(clip.get('foot', clip['cellH'])) + 6
             and f['bottom'] >= int(clip.get('foot', clip['cellH'])) - TOP_TRIM_FOOT_DROP]
    body = statistics.median(f['h'] for f in clean) if len(clean) >= MIN_CLEAN_FRACTION * clip['frames'] else None
    alpha_median = statistics.median(f['bottom'] - f['top'] + 1 for f in raw)
    return dict(frames=clip['frames'], rawFrames=len(raw), cleanFrames=len(clean), bodyHeight=body,
                alphaMedian=alpha_median, medianWidth=med_w, flagged=body is None,
                cleanHeights=sorted(f['h'] for f in clean))


def old_idle_factor(current, slug):
    return (current.get(slug) or {}).get('idle') or 1.0


def parse_args():
    argv = list(sys.argv)
    reference = None
    if '--reference' in argv:
        i = argv.index('--reference')
        reference = argv[i + 1]
        del argv[i:i + 2]
    return argv, reference


def main():
    argv, REFERENCE = parse_args()
    rows, errors = [], []
    for hero_path in sorted(CHARACTERS.glob('*/hero.json')):
        root = hero_path.parent
        hero = json.loads(hero_path.read_text(encoding='utf-8'))
        if hero.get('battle', {}).get('owner') == 'legacy':
            continue
        meta = json.loads((root / hero.get('clipsMeta', 'runtime-meta.json')).read_text(encoding='utf-8'))
        hero_rows = []
        for key, clip in meta['clips'].items():
            clip['_root'] = root
            try:
                m = measure_clip(clip)
                hero_rows.append(dict(slug=hero['slug'], state=key, **m))
            except Exception as exc:
                errors.append(dict(slug=hero['slug'], state=key, error=str(exc)))
        idle_row = next((r for r in hero_rows if r['state'] == 'idle'), None)
        if not idle_row or not idle_row['bodyHeight']:
            for r in hero_rows:
                errors.append(dict(slug=r['slug'], state=r['state'], error='hero idle body unmeasurable'))
            continue
        for r in hero_rows:
            r['idleBodyHeight'] = idle_row['bodyHeight']
            r['vfxGap'] = round(r['alphaMedian'] / r['bodyHeight'] - 1, 4) if r['bodyHeight'] else None
            rows.append(r)
    current = json.loads(Path(REFERENCE).read_text(encoding='utf-8')) if REFERENCE else \
        (json.loads(MANIFEST.read_text(encoding='utf-8')) if MANIFEST.exists() else {})
    for r in rows:
        old = (current.get(r['slug']) or {}).get(r['state'])
        r['currentFactor'] = old
        # Policy (owner 30/11/2026, bug Hoả Tinh Lân ulti bé hơn idle):
        # - idle and fall-die keep the shipped factor. Idle must not move (per-hero
        #   reference); a fall-die corpse lies flat, so matching idle HEIGHT there
        #   would fatten the corpse instead of fixing a camera.
        # - Other clips: body-truth factor = idleFactor * idle_body/clip_body, applied
        #   only when the shipped factor renders the clip noticeably SMALLER than body
        #   truth (>5% grow). That is the "VFX in bbox / camera too far" class the
        #   owner reported. A shrink vs today is pose suspicion -> keep old + audit.
        # - Within 5% either way: keep old (no visible change, no churn).
        if r['state'] in ('idle', 'fall-die') or not r['bodyHeight']:
            r['decision'] = 'kept'
            r['factor'] = old
            r['drift'] = 0.0
            continue
        truth = round(old_idle_factor(current, r['slug']) * r['idleBodyHeight'] / r['bodyHeight'], 4)
        drift = truth / old - 1 if old else None
        r['drift'] = round(drift, 4) if drift is not None else None
        if drift is None:
            r['decision'] = 'kept'; r['factor'] = old; r['drift'] = None; r['audit'] = 'no shipped factor'
        elif abs(drift) <= .05:
            r['decision'] = 'kept'; r['factor'] = old
        elif drift > .05:
            r['decision'] = 'applied'; r['factor'] = truth
        else:
            r['decision'] = 'kept'; r['factor'] = old; r['audit'] = 'would shrink (pose suspicion)'
    out = dict(method='body: alpha>=128, below-foot trimmed, narrow-top trimmed, width-filtered median; '
                      'policy: idle+fall-die kept, grow>5% applied, shrink>5% kept+audit',
               rows=rows, errors=errors,
               applied=[r for r in rows if r.get('decision') == 'applied'],
               audit=[r for r in rows if r.get('audit')],
               flagged=[r for r in rows if r['flagged']])
    out_path = ROOT / 'tmp-authored-body-scale.json'
    out_path.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding='utf-8')
    print('clips', len(rows), 'errors', len(errors),
          'applied', len(out['applied']), 'audit', len(out['audit']), 'flagged', len(out['flagged']))
    for r in errors:
        print('ERR', r['slug'], r['state'], r['error'][:120])
    if '--write' in argv:
        if errors or out['flagged']:
            raise SystemExit(f"refusing to write: {len(errors)} errors, {len(out['flagged'])} flagged clips need review")
        manifest = {}
        for r in rows:
            manifest.setdefault(r['slug'], {})[r['state']] = r['factor']
        MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        sidecar = {f"{r['slug']}:{r['state']}": dict(decision=r.get('decision'), audit=r.get('audit'),
                   factor=r['factor'], shipped=r['currentFactor'], body=r['bodyHeight'], alpha=r['alphaMedian'],
                   idleBody=r['idleBodyHeight'], clean=r['cleanFrames'], frames=r['frames'])
                   for r in rows}
        (ROOT / 'src/runtime/authored-body-scale-audit.json').write_text(
            json.dumps(dict(method=out['method'], clips=sidecar), ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
        print('wrote', MANIFEST, 'and sidecar src/runtime/authored-body-scale-audit.json')
    else:
        for r in out['applied']:
            print('APPLY', r['slug'], r['state'], 'old', r['currentFactor'], 'new', r['factor'], f"{r['drift']:+.1%}",
                  'bodyH', r['bodyHeight'], 'clean', r['cleanFrames'], '/', r['frames'])
        for r in out['audit']:
            print('AUDIT', r['slug'], r['state'], 'old', r['currentFactor'], 'new', round(r['factor'], 4), f"{r['drift']:+.1%}",
                  'bodyH', r['bodyHeight'], 'clean', r['cleanFrames'], '/', r['frames'], '-', r['audit'])
        for r in out['flagged']:
            print('FLAG', r['slug'], r['state'], 'clean', r['cleanFrames'], '/', r['frames'])


if __name__ == '__main__':
    main()
