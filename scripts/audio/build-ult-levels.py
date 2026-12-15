#!/usr/bin/env python3
"""Ultimate loudness levelling (owner 15/12/2026: "cải thiện tối đa vfx sfx ... âm thanh").

Measures every hero's sound files as they are (no file is changed) and writes a per-cue gain in dB for the
ultimate cues of heroes whose ultimate is quieter than it should be:
  loud(x)  = loudest 300 ms RMS of the file, dBFS (mono, 48 kHz)
  U, B     = loudest ultimate cue / loudest basic cue of the hero
  target   = max(B + 2, -15)      an ultimate is never quieter than the hero's own basic attack,
                                  and reaches the middle of the roster (median ultimate is -15.9)
  boost    = min(target - U, 9, headroom), 0 when below 0.5 dB
  headroom = 20*log10(0.95 / 0.38) - loudest peak among the hero's ultimate cues
             (0.38 is the runtime's combat gain; the boosted cue never clips on its own)
Every ultimate cue of a boosted hero gets the same boost, so the hero's own balance is kept.
Output: scripts/audio/ult-levels.json  {cue: dB}. Usage: build-ult-levels.py [repo]
"""
import glob, json, math, os, subprocess, sys
import numpy as np

R = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SR = 48000

def measure(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).astype(np.float64)
    if not len(x):
        return None
    w = int(.3 * SR)
    if len(x) < w:
        loud = math.sqrt(float(np.mean(x ** 2)))
    else:
        c = np.concatenate([[0.], np.cumsum(x ** 2)])
        loud = math.sqrt(float(np.max((c[w:] - c[:-w]) / w)))
    db = lambda v: 20 * math.log10(v + 1e-9)
    return db(loud), db(float(np.max(np.abs(x))))

out, report = {}, []
for f in sorted(glob.glob(R + '/assets/characters/*/hero.json')):
    h = json.load(open(f, encoding='utf8'))
    slug = os.path.basename(os.path.dirname(f))
    acts = h.get('battle', {}).get('actions', {})
    files = h.get('sfx', {})
    def cues(act):
        return [c['cue'] for c in (acts.get(act, {}).get('sfx') or []) if c.get('cue') in files]
    ult, basic = cues('ultimate'), cues('basic')
    if not ult or not basic:
        continue
    m = {c: measure(R + '/assets/audio/sfx/' + files[c]) for c in set(ult + basic)}
    U = max(m[c][0] for c in ult if m[c]); B = max(m[c][0] for c in basic if m[c])
    peak = max(m[c][1] for c in ult if m[c])
    target = max(B + 2, -15.0)
    headroom = 20 * math.log10(.95 / .38) - peak
    boost = round(min(target - U, 9.0, headroom), 1)
    if boost < .5:
        continue
    for c in dict.fromkeys(ult):
        out[c] = boost
    report.append((slug, round(U, 1), round(B, 1), boost))
json.dump(dict(sorted(out.items())), open(R + '/scripts/audio/ult-levels.json', 'w'), indent=1, ensure_ascii=False)
for r in sorted(report, key=lambda r: -r[3]):
    print('%-24s ult %6.1f basic %6.1f  +%.1f dB' % r)
print(len(report), 'heroes,', len(out), 'cues')
