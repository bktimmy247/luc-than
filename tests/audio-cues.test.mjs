// Guards the two ways a hero's sound goes silent: a cue that points at a missing file, and a cue that no code
// ever triggers. Both happened in shipped heroes (Bé An's cues pointed at .m4a that Chromium could not decode;
// Tịnh Mặc registered four cues nothing played).
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const SFX = join(ROOT, 'assets', 'audio', 'sfx');

const runtimeMap = () => {
  const src = readFileSync(join(ROOT, 'src', 'ui', 'audio-sfx-runtime.js'), 'utf8');
  const out = {};
  for (const m of src.matchAll(/'([\w-]+)'\s*:\s*'([^']+\.(?:wav|mp3|m4a|ogg))'/g)) out[m[1]] = m[2];
  return out;
};

test('audio: every cue in the runtime map points at a file that exists', () => {
  const map = runtimeMap();
  assert.ok(Object.keys(map).length > 30, 'the map is populated');
  const missing = Object.entries(map).filter(([, f]) => !existsSync(join(SFX, f)));
  assert.deepEqual(missing, [], `missing files: ${JSON.stringify(missing)}`);
});

test('audio: the map the game really ships (the folded head fragment) points at files that exist and that hero.json names', () => {
  // 24/12/2026: hero.json named the new ultimate sounds, but the fragment is what index.html and battle.html load, and it still named
  // removed files (Hoả Tinh Lân fell silent) or the sounds of the ultimates before #641 (twelve heroes)
  const src = readFileSync(join(ROOT, 'src', 'ui', 'folded', 'mobile-render-sfx-head.html'), 'utf8');
  const map = JSON.parse(/const authoredFiles = (?:\/\*HV_AUTHORED_SFX\*\/)?(\{[^}]*\})/.exec(src)[1]);
  assert.ok(Object.keys(map).length > 300, 'the map is populated');
  assert.deepEqual(Object.entries(map).filter(([, f]) => !existsSync(join(SFX, f))), []);
  const wrong = [];
  for (const d of readdirSync(join(ROOT, 'assets', 'characters'), { withFileTypes: true })) {
    const p = join(ROOT, 'assets', 'characters', d.name, 'hero.json');
    if (!d.isDirectory() || !existsSync(p)) continue;
    for (const [cue, f] of Object.entries(JSON.parse(readFileSync(p, 'utf8')).sfx || {})) if (map[cue] !== f) wrong.push(`${cue}: ${map[cue]} instead of ${f}`);
  }
  assert.deepEqual(wrong, []);
});

test('audio: a cue may point at .m4a only when that file really exists', () => {
  // Kỳ Vân ships AAC mixes on purpose (tests/ky-van-audio.test.mjs validates the mp4a payload), so the rule is not
  // "no m4a" but "the file you point at must be there" — that is what left Bé An silent.
  const bad = Object.entries(runtimeMap()).filter(([, f]) => f.endsWith('.m4a') && !existsSync(join(SFX, f)));
  assert.deepEqual(bad, [], `m4a cues without a file: ${JSON.stringify(bad)}`);
});

test('audio: every authored hero cue is triggered by something', () => {
  const dirs = readdirSync(join(ROOT, 'assets', 'characters'), { withFileTypes: true }).filter(d => d.isDirectory());
  const problems = [];
  for (const d of dirs) {
    const p = join(ROOT, 'assets', 'characters', d.name, 'hero.json');
    if (!existsSync(p)) continue;
    const hero = JSON.parse(readFileSync(p, 'utf8'));
    const b = hero.battle || {};
    const used = new Set();
    // battle.forms: another staging of a skill while the engine names a form (Âm Dương Song Đồng)
    for (const a of [...Object.values(b.actions || {}), ...Object.values(b.forms || {})]) for (const e of a.sfx || []) used.add(e.cue);
    for (const v of Object.values(b.events || {})) if (v && v.sfx) used.add(v.sfx);
    for (const c of [b.shell?.fallCue, b.shell?.landCue]) if (c) used.add(c); // a shot that lands next round plays its own cues
    if (b.reactions && b.reactions.hitCue) used.add(b.reactions.hitCue);
    const dead = Object.keys(hero.sfx || {}).filter(c => !used.has(c));
    if (dead.length) problems.push(`${d.name}: ${dead.join(', ')}`);
    for (const [cue, file] of Object.entries(hero.sfx || {})) {
      if (!existsSync(join(SFX, file))) problems.push(`${d.name}: ${cue} file missing (${file})`);
    }
  }
  assert.deepEqual(problems, [], problems.join(' | '));
});
