// Owner 15/12/2026: "tướng Dạ Diệp hiện tại ulti khá ổn nhưng vòng xoay ulti đang chỉ gây damage lẻ trong khi nó xoay
// mấy vòng ... làm cho ulti nó đặc biệt và nảy damage đúng chất lượng hơn". The blade vortex now lands one hit per pass
// (cinematic.laps), building to the burst, which keeps every owner-tuned block (dim, hitstop, zoom, feel finale).
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const root = new URL('../', import.meta.url);
const read = f => readFileSync(new URL(f, root), 'utf8');
const hero = JSON.parse(read('assets/characters/da-diep/hero.json'));
const u = hero.battle.actions.ultimate;
const clip = JSON.parse(read('assets/vfx/da-diep/provenance.json')).clips['vfx-ultimate'];

function sandbox() {
  const g = {Math, Number, Map, Set, Array, Object, String, JSON, Promise, console, performance: {now: () => 1000},
    document: {createElement: () => ({getContext: () => null}), querySelector: () => null},
    state: {battleId: 1}, REDUCED_MOTION: false, TEAM_ENEMY: 'enemy', battleHitStopUntil: 0};
  g.window = g; vm.createContext(g);
  for (const f of ['src/runtime/numpy-rng.js', 'src/runtime/vfx-clock.js', 'src/runtime/authored-hero.js']) vm.runInContext(read(f), g, {filename: f});
  g.authoredBodyHeight = () => 200;
  return g;
}

test('six hits, all while the blade spins: from the first front sweep to the burst', () => {
  assert.equal(u.hits.length, 6);
  const spinFrom = 60 * clip.frameMs, burstEnd = 102 * clip.frameMs; // f60 vortex ignites, f102 blade fades
  for (let i = 0; i < u.hits.length; i++) {
    assert.ok(u.hits[i] >= spinFrom && u.hits[i] <= burstEnd, `hit ${i} at ${u.hits[i]} ms is inside the spin`);
    if (i) assert.ok(u.hits[i] - u.hits[i - 1] >= 180, `hit ${i}: passes stay readable (>= 180 ms apart)`);
  }
  assert.equal(u.hits.at(-1), 4030, 'the burst keeps its original moment');
  assert.ok(u.release <= u.hits[0] && u.hits.at(-1) < u.vfxEnd && u.vfxEnd <= u.recovery);
});

test('owner-tuned blocks are unchanged; the big hit cue, hitstop, zoom and feel stay on the burst', () => {
  const c = u.cinematic;
  assert.deepEqual(c.slowmo, {at: 4030, ms: 7, factor: 0.06});
  assert.deepEqual(c.zoom, {from: 4000, full: 4040, to: 4300, out: 600, amount: 0.05, focus: 'enemies'});
  assert.deepEqual(u.area, {vfx: 'vfx-ultimate', anchor: 'enemyTeam', single: true, scale: 3, offsetX: 40, shake: 7, vfxAnchor: 'target'});
  assert.equal(c.feel.hit, 5);
  assert.deepEqual(c.feel.victim, {flash: 0.6, flashMs: 150, knock: 0.12, lift: 0.02, delay: 90, knockMs: 140, recoverMs: 520});
  assert.deepEqual(u.sfx.map(s => [s.cue, s.at, s.hit]), [['da-diep-ultimate', 'release', undefined], ['da-diep-ultimate-vfx', 'release', undefined], ['da-diep-ultimate-hit', 'hit', 5]]);
  assert.ok(c.laps.source, 'the new block says where it comes from');
  assert.ok(hero.sfx[c.laps.cue], 'the pass cue is one of her own sounds (no new file)');
});

test('passes build up: jolt, knock and sound grow each pass, all below the burst; the knock swings side to side', () => {
  const g = sandbox(), beats = u.hits.map((_, i) => g.authoredLapBeat(u, i));
  assert.equal(beats[5], null, 'the burst is not a pass');
  for (let i = 0; i < 5; i++) {
    const b = beats[i];
    assert.ok(b, `pass ${i}`);
    assert.ok(b.shake > 0 && b.shake < u.area.shake, `pass ${i} jolt ${b.shake} < burst ${u.area.shake}`);
    assert.ok(b.knock < u.cinematic.feel.victim.knock && b.flash < u.cinematic.feel.victim.flash, `pass ${i} lighter than the burst`);
    assert.ok(b.flashMs >= 80 && b.hold > 0 && b.hold <= 60, `pass ${i}: short flash and render hold`);
    if (i) {
      assert.ok(b.shake > beats[i - 1].shake && b.knock > beats[i - 1].knock && b.gain > beats[i - 1].gain, `pass ${i} heavier than ${i - 1}`);
      assert.equal(b.dir, -beats[i - 1].dir, 'the blade swings the victims to the other side');
    }
  }
});

test('a pass flashes and knocks every living victim and holds the render clock briefly', () => {
  const g = sandbox();
  const units = {a: {id: 'a', x: 500, y: 500, hp: 1}, e1: {id: 'e1', x: 1000, y: 400, hp: 10}, e2: {id: 'e2', x: 1100, y: 600, hp: 0}};
  g.getUnit = id => units[id];
  g.authoredLapImpact({actor: units.a, targets: ['e1', 'e2']}, g.authoredLapBeat(u, 1));
  const k = g.authoredFeel.knocks.get('e1');
  assert.ok(k && k.flash > 0 && k.knock > 0, 'living victim reacts');
  // owner 17/12/2026 ("e ko được dùng chớp trắng nữa"): the pass flash is the hero's crimson, never white
  assert.equal(k.color, u.cinematic.laps.color);
  assert.match(u.cinematic.laps.color, /^#[0-9a-f]{6}$/i);
  assert.notEqual(u.cinematic.laps.color.toLowerCase(), '#ffffff');
  assert.equal(k.dir, -1, 'second pass swings the other way');
  assert.equal(g.authoredFeel.knocks.has('e2'), false, 'the dead are left alone');
  assert.equal(g.battleHitStopUntil, 1000 + u.cinematic.laps.hold);
});

test('heroes without cinematic.laps get no passes', () => {
  const g = sandbox();
  const lt = JSON.parse(read('assets/characters/lang-tieu/hero.json')).battle.actions.ultimate;
  for (let i = 0; i < lt.hits.length; i++) assert.equal(g.authoredLapBeat(lt, i), null);
});
