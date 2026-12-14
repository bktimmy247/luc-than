// Owner 14/12/2026: "nghe đã tai, lực mạnh mẽ hoặc có vần điệu giống atk của Hồng Thương" -> "Âm gốc + âm miễn phí" ->
// "Làm cả 58 tướng". Every ultimate gets layered cues built ONLY from recorded sounds already in the repo (game
// sounds + the Pixabay files), see assets/audio/sfx/_ult-layers. These tests keep the build, the hero.json entries,
// the folded cue map and the runtime in step, and hold the guide's rules (peak on the hit frame, owner cues first).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync, statSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
const read = f => readFileSync(new URL(f, root), 'utf8');
const lock = JSON.parse(read('assets/audio/sfx/_ult-layers/lock.json'));
const recipes = JSON.parse(read('assets/audio/sfx/_ult-layers/recipes.json'));
const hero = slug => JSON.parse(read(`assets/characters/${slug}/hero.json`));
const LAYER = /-ult-layer-(boom|follow|strike)$/;

function wavPeakMs(file) {
  const b = readFileSync(new URL(`assets/audio/sfx/${file}`, root));
  assert.equal(b.toString('ascii', 0, 4), 'RIFF');
  let o = 12, fmt = null;
  while (o < b.length) {
    const id = b.toString('ascii', o, o + 4), n = b.readUInt32LE(o + 4);
    if (id === 'fmt ') fmt = {ch: b.readUInt16LE(o + 10), sr: b.readUInt32LE(o + 12), bits: b.readUInt16LE(o + 22)};
    if (id === 'data') {
      assert.deepEqual(fmt, {ch: 1, sr: 44100, bits: 16}, file);
      let best = 0, at = 0;
      for (let i = 0; i < n / 2; i++) { const v = Math.abs(b.readInt16LE(o + 8 + i * 2)); if (v > best) { best = v; at = i; } }
      return {peakMs: at / 44.1, ms: n / 2 / 44.1};
    }
    o += 8 + n + (n & 1);
  }
  throw new Error('no data chunk in ' + file);
}

test('every hero with an ultimate has layered cues in hero.json, the sfx map and the folded cue map', () => {
  const folded = read('src/ui/folded/mobile-render-sfx-head.html');
  assert.equal(Object.keys(lock.heroes).length, 58);
  for (const [slug, info] of Object.entries(lock.heroes)) {
    const h = hero(slug), ult = h.battle.actions.ultimate.sfx;
    assert.ok(info.cues.length >= 1, slug);
    for (const c of info.cues) {
      const e = ult.find(s => s.cue === c.cue);
      assert.ok(e, `${slug}: ${c.cue} in ultimate.sfx`);
      assert.equal(e.at, c.at); assert.equal(e.lead, Number(c.lead) || 0); assert.equal(e.priority, 0.5);
      assert.match(e.source, /Làm cả 58 tướng/);
      assert.equal(h.sfx[c.cue], c.file);
      assert.ok(existsSync(new URL(`assets/audio/sfx/${c.file}`, root)), c.file);
      assert.ok(folded.includes(JSON.stringify(c.cue) + ':' + JSON.stringify(c.file)), `${c.cue} in folded authoredFiles`);
    }
    // Owner cues are untouched and keep their order ahead of the layers.
    const own = ult.filter(s => !LAYER.test(s.cue));
    assert.deepEqual(ult.slice(0, own.length), own, slug);
  }
});

test('the loudest sample of each layered cue sits within 33 ms of its hit frame, and files stay small', () => {
  let bytes = 0;
  for (const info of Object.values(lock.heroes)) for (const c of info.cues) {
    const {peakMs, ms} = wavPeakMs(c.file);
    assert.ok(Math.abs(peakMs - c.hitAtMs) <= 33, `${c.file}: peak ${peakMs.toFixed(0)} ms, hit ${c.hitAtMs} ms`);
    assert.ok(ms <= 2200, `${c.file} is ${ms.toFixed(0)} ms`);
    assert.match(c.file, /\/ult-layer-(boom|follow|strike)-[0-9a-f]{8}\.wav$/);
    bytes += statSync(new URL(`assets/audio/sfx/${c.file}`, root)).size;
  }
  assert.ok(bytes < 12e6, `layered cues total ${(bytes / 1e6).toFixed(1)} MB`);
});

test('every layer is a recorded file in the repo with its origin and licence written down', () => {
  for (const [name, [file]] of Object.entries(recipes.layers)) {
    assert.ok(existsSync(new URL(`assets/audio/sfx/${file}`, root)), `${name}: ${file}`);
    const src = recipes.sources[file];
    assert.ok(src && src.origin && src.license, `${file} has origin and license`);
  }
  for (const info of Object.values(lock.heroes)) for (const c of info.cues) for (const l of c.layers) assert.ok(recipes.sources[l.file], l.file);
});

test('build and apply scripts report IN SYNC', t => {
  const apply = spawnSync(process.execPath, ['scripts/hero/apply-ult-layers.mjs', '--check'], {cwd: root, encoding: 'utf8'});
  assert.equal(apply.status, 0, apply.stdout + apply.stderr);
  const np = spawnSync('python3', ['-c', 'import numpy'], {encoding: 'utf8'});
  if (np.status !== 0) { t.diagnostic('python3 + numpy not available: build check skipped'); return; }
  const build = spawnSync('python3', ['scripts/hero/build-ult-layers.py', '--check'], {cwd: root, encoding: 'utf8'});
  assert.equal(build.status, 0, build.stdout + build.stderr);
  assert.match(build.stdout, /IN SYNC/);
});

test('stage follow-up cues land on each later victim group, never before hits[0]', () => {
  const g = {Math, Number, Map, Set, Array, Object, String, JSON, Promise, console, performance: {now: () => 0},
    document: {createElement: () => ({getContext: () => null}), querySelector: () => null},
    state: {battleId: 1}, REDUCED_MOTION: false, TEAM_ENEMY: 'enemy'};
  g.window = g; vm.createContext(g);
  for (const f of ['src/runtime/numpy-rng.js', 'src/runtime/vfx-clock.js', 'src/runtime/authored-hero.js']) vm.runInContext(read(f), g, {filename: f});
  const at = a => a.map(x => ({at: x}));
  assert.deepEqual([...g.authoredStageCueTimes(at([1850, 1850, 1850, 2410, 2410, 2410]), 1850)], [2410]);
  assert.deepEqual([...g.authoredStageCueTimes(at([2690, 2710, 3135, 3150]), 2690)], [3135]);
  assert.deepEqual([...g.authoredStageCueTimes(at([1000, 1100, 1300, 1330]), 1000)], [1100, 1300]);
  assert.deepEqual([...g.authoredStageCueTimes([], 1000)], []);
  assert.equal(g.authoredCuePriority({priority: 0.5}), 0.5);
  assert.equal(g.authoredCuePriority({}), undefined);
  for (const [slug, info] of Object.entries(lock.heroes)) if (info.cues.some(c => c.at === 'stage')) assert.ok(g.authoredStageOn(hero(slug).battle.actions.ultimate), slug);
});

test('runtime passes each cue\'s priority, so a layer never cuts an owner cue when the 6-voice pool is full', () => {
  const rt = read('src/runtime/authored-hero.js');
  assert.equal((rt.match(/authoredPlay\(s\.cue,info\.abort\.signal,info\.clock\.rate\)/g) || []).length, 0);
  assert.ok((rt.match(/authoredPlay\(s\.cue,info\.abort\.signal,info\.clock\.rate,authoredCuePriority\(s\)\)/g) || []).length >= 7);
  assert.ok(read('battle.html').includes('function authoredStageCueTimes('), 'battle.html resynced');
});
