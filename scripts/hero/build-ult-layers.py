#!/usr/bin/env python3
"""Build the layered ulti hit sounds from recorded sounds already in the repo (owner 14/12/2026).

Reads assets/audio/sfx/_ult-layers/recipes.json and every hero.json with an ultimate, writes per hero
assets/audio/sfx/<slug>/ult-layer-{boom,follow,strike}-<sha8>.wav (mono 44.1 kHz s16, content-hashed name for the
immutable cache) and assets/audio/sfx/_ult-layers/lock.json (which layers, where, and the measured peak).
No synthesis: each layer is a repo sound that is only trimmed, faded, gain-scaled and placed. The hero's own cue
files are never read for writing. Usage: python3 scripts/hero/build-ult-layers.py [--check] [slug ...]
  boom   = wind-up (pre) + main hit layers; the hit lands `lead` ms into the file.
  follow = two quick hits 240/120 ms before a follow-up hit (stage heroes: played on each later row of victims).
  strike = the follow-up hit alone, peak 20 ms into the file (heroes whose runtime replays hit cues per target).
"""
import hashlib, json, os, subprocess, sys, wave
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SFX = os.path.join(ROOT, 'assets', 'audio', 'sfx')
SR = 44100
PRE_MS, ROLL = 420, (240, 120)
STRIKE_ANCHOR = 0.02
_cache = {}

def load(rel):
    if rel not in _cache:
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(SFX, rel), '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'],
                             capture_output=True, check=True).stdout
        _cache[rel] = np.frombuffer(raw, '<i2').astype(np.float64) / 32768
    return _cache[rel]

def shape(rel, o, trim_override=None):
    a = load(rel)[int(o.get('skip', 0) * SR):]
    pk = float(np.argmax(np.abs(a))) / SR if o.get('align') == 'peak' else 0.0
    trim = trim_override if trim_override is not None else o.get('trim')
    if trim is not None:
        a = a[:int((pk + trim) * SR) if o.get('align') == 'peak' else int(trim * SR)]
    a = a.copy()
    if o.get('fadein'):
        n = min(len(a), int(o['fadein'] * SR)); a[:n] *= np.linspace(0, 1, n) ** 2
    if o.get('fadeout'):
        n = min(len(a), int(o['fadeout'] * SR)); a[-n:] *= np.linspace(1, 0, n)
    return a / (np.abs(a).max() + 1e-12) * 10 ** (o.get('gain', 0) / 20), pk

def render(parts, anchor, R):
    """parts: [(layer name, time of its hit relative to anchor in s, trim override)]; anchor: seconds into the file."""
    placed, used = [], []
    for name, rel_t, trim in parts:
        rel, o = R['layers'][name]
        a, pk = shape(rel, o, trim)
        start = anchor + rel_t - pk
        if start < 0:  # cut what would sit before the file start, with a 3 ms fade-in
            a = a[int(-start * SR):].copy(); n = min(len(a), int(0.003 * SR)); a[:n] *= np.linspace(0, 1, n); start = 0.0
        placed.append((a, start)); used.append({'layer': name, 'file': rel, 'atMs': round((anchor + rel_t) * 1000)})
    n = max(int(s * SR) + len(a) for a, s in placed)
    y = np.zeros(n)
    for a, s in placed:
        i = int(s * SR); y[i:i + len(a)] += a
    y, pin_ratio = keep_hit_on_top(y, anchor)
    scale = 1.0
    if np.abs(y).max() > 0.98:
        scale = 0.98 / np.abs(y).max(); y *= scale
    tail = int(0.01 * SR); y[-tail:] *= np.linspace(1, 0, tail)
    return y, used, round(scale * pin_ratio, 3)

def keep_hit_on_top(y, anchor, win=0.02):
    """The guide wants the loudest sample within ~33 ms of the hit frame. Layers can peak elsewhere (a crackle's
    third burst, a roll hit), so outside +-20 ms of the hit a smooth peak limiter holds them under the hit peak.
    Gain = raw gain eroded over 8 ms, then averaged over 6 ms (never above the raw gain, so nothing overshoots).
    Returns (y, hit peak / original max) so lock.json shows how much was held down."""
    from numpy.lib.stride_tricks import sliding_window_view as sw
    i0, i1 = max(0, int((anchor - win) * SR)), min(len(y), int((anchor + win) * SR))
    pin, pmax = np.abs(y[i0:i1]).max(), np.abs(y).max()
    if pin >= pmax:
        return y, 1.0
    k, m = int(0.008 * SR), int(0.006 * SR)
    for f in (0.92, 0.85, 0.78, 0.7):
        g = np.minimum(1.0, f * pin / np.maximum(np.abs(y), 1e-9)); g[i0:i1] = 1.0
        g = sw(np.pad(g, (k, k), mode='edge'), 2 * k + 1).min(axis=1)
        g = np.convolve(np.pad(g, (m, m), mode='edge'), np.ones(2 * m + 1) / (2 * m + 1), 'valid')
        c0, c1 = max(0, int((anchor - win / 2) * SR)), int((anchor + win / 2) * SR); g[c0:c1] = 1.0
        out = y * g
        if int(np.argmax(np.abs(out))) in range(i0, i1):
            return out, round(float(pin / pmax), 3)
    return out, round(float(pin / pmax), 3)

def pcm(y):
    return (np.clip(y, -1, 1) * 32767).round().astype('<i2').tobytes()

def write(slug, kind, y, check):
    data = pcm(y); sha = hashlib.sha256(data).hexdigest()[:8]
    rel = f'{slug}/ult-layer-{kind}-{sha}.wav'; path = os.path.join(SFX, rel)
    if check:
        return rel, os.path.exists(path)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with wave.open(path, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(data)
    return rel, True

def peak_ms(y):
    return round(float(np.argmax(np.abs(y))) / SR * 1000)

def plan(hero):
    u = hero['battle']['actions']['ultimate']; hits = u['hits']; rel = u.get('release', 0)
    stage = bool(u.get('area', {}).get('stage')) and not u.get('area', {}).get('sweep') and len(hits) == 1
    if u.get('solar') or u.get('area', {}).get('sweep'):
        return [('strike', {'at': 'hit'})]
    lead = int(max(0, min(PRE_MS, hits[0] - rel)))
    if stage:
        return [('boom', {'at': 'hit', 'lead': lead}), ('follow', {'at': 'stage', 'lead': ROLL[0]})]
    if len(hits) == 1:
        return [('boom-roll', {'at': 'hit', 'hit': 0, 'lead': lead})]
    out = [('boom', {'at': 'hit', 'hit': 0, 'lead': lead})]
    if len(hits) <= 3:
        for k in range(1, len(hits)):
            gap = hits[k] - hits[k - 1]
            out.append(('follow', {'at': 'hit', 'hit': k, 'lead': ROLL[0]}) if gap >= ROLL[0] + 60 else ('strike', {'at': 'hit', 'hit': k}))
    else:
        out.append(('strike', {'at': 'hit', 'hit': len(hits) - 1}))
    return out

def build(slug, hero, R, check):
    el = R['elements'][hero['host']['he']]
    cues = []
    for kind, cue in plan(hero):
        lead = cue.get('lead', 0) / 1000
        if kind in ('boom', 'boom-roll'):
            parts = [(el['pre'], -lead, lead)] if lead > 0.05 else []
            if kind == 'boom-roll':
                parts += [(el['roll'][0], -ROLL[0] / 1000, None), (el['roll'][1], -ROLL[1] / 1000, None)]
            parts += [(n, 0.0, None) for n in el['hit']]
            y, used, scale = render(parts, lead, R); name = 'boom'
        elif kind == 'follow':
            parts = [(el['roll'][0], -ROLL[0] / 1000, None), (el['roll'][1], -ROLL[1] / 1000, None)] + [(n, 0.0, None) for n in el['thwack']]
            y, used, scale = render(parts, lead, R); name = 'follow'
        else:
            y, used, scale = render([(n, 0.0, None) for n in el['thwack']], STRIKE_ANCHOR, R); name = 'strike'; lead = STRIKE_ANCHOR
        rel, ok = write(slug, name, y, check)
        # Cue names start with the hero id (authored-hero.test.mjs), which differs from the folder for bach-y-van-phong (van_phong).
        cues.append({'cue': f"{hero.get('id', slug).replace('_', '-')}-ult-layer-{name}", 'file': rel, **{k: v for k, v in cue.items()},
                     'hitAtMs': round(lead * 1000), 'peakMs': peak_ms(y), 'ms': round(len(y) / SR * 1000),
                     'mixScale': round(scale, 3), 'layers': used, 'exists': ok})
    return cues

def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]; check = '--check' in sys.argv
    R = json.load(open(os.path.join(SFX, '_ult-layers', 'recipes.json'), encoding='utf-8'))
    lock = {'schema': 'hon-viet-ult-layers/v1', 'recipes': 'assets/audio/sfx/_ult-layers/recipes.json', 'heroes': {}}
    chars = os.path.join(ROOT, 'assets', 'characters'); bad = []
    for slug in sorted(os.listdir(chars)):
        p = os.path.join(chars, slug, 'hero.json')
        if not os.path.exists(p) or (args and slug not in args): continue
        hero = json.load(open(p, encoding='utf-8'))
        if not hero.get('battle', {}).get('actions', {}).get('ultimate') or slug in R.get('exclude', []): continue
        lock['heroes'][slug] = {'he': hero['host']['he'], 'cues': build(slug, hero, R, check)}
        for c in lock['heroes'][slug]['cues']:
            off = c['peakMs'] - c['hitAtMs']
            flag = '' if abs(off) <= 33 else '  PEAK OFF'
            if flag or not c['exists']: bad.append(f"{slug} {c['cue']} peak {off:+d} ms exists={c['exists']}")
            print(f"{slug:24s} {c['cue'][len(slug)+1:]:18s} {c['at']:5s} lead {c.get('lead',0):3d} peak {off:+4d} ms {c['ms']:5d} ms scale {c['mixScale']}{flag}")
    for h in lock['heroes'].values():
        for c in h['cues']: c.pop('exists')
    if check:
        print('\n'.join(bad) or 'IN SYNC'); sys.exit(1 if bad else 0)
    if not args:
        json.dump(lock, open(os.path.join(SFX, '_ult-layers', 'lock.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1); open(os.path.join(SFX, '_ult-layers', 'lock.json'), 'a').write('\n')
    if bad: print('\n'.join(bad))

if __name__ == '__main__':
    main()
