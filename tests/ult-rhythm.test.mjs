// Owner 15/12/2026: "tập trung vào cải thiện tối đa vfx sfx cho người chơi trải nghiệm tốt nhất hình ảnh âm thanh".
// 1) An area.stage ultimate lands wave after wave but used to sound once: each later wave now re-strikes the hero's own
//    ultimate-hit cue (its loudest moment only), quieter each time, with a small jolt. No new sound file.
// 2) Ultimate levelling: quiet ultimates get a gain in dB (scripts/audio/ult-levels.json), files untouched.
// 3) Combat cues go through one limiter so a full-team ultimate does not clip.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync, readdirSync, existsSync} from 'node:fs';

const root = new URL('../', import.meta.url);
const read = f => readFileSync(new URL(f, root), 'utf8');
const hero = slug => JSON.parse(read(`assets/characters/${slug}/hero.json`));
const SLUGS = readdirSync(new URL('assets/characters/', root)).filter(s => existsSync(new URL(`assets/characters/${s}/hero.json`, root)));
const ult = slug => hero(slug).battle?.actions?.ultimate;
const STAGED = SLUGS.filter(s => { const u = ult(s); return u?.area?.stage && !u.area.sweep && u.hits?.length === 1; }).sort();

function sandbox() {
  const g = {Math, Number, Map, Set, Array, Object, String, JSON, Promise, console, performance: {now: () => 0},
    document: {createElement: () => ({getContext: () => null}), querySelector: () => null},
    state: {battleId: 1}, REDUCED_MOTION: false, TEAM_ENEMY: 'enemy'};
  g.window = g; vm.createContext(g);
  for (const f of ['src/runtime/numpy-rng.js', 'src/runtime/vfx-clock.js', 'src/runtime/authored-hero.js']) vm.runInContext(read(f), g, {filename: f});
  g.authoredBodyHeight = () => 230;
  return g;
}
const caster = {id: 'a', x: 535, y: 520, team: 'player'};
const enemies = [[1065, 340], [1065, 520], [1065, 700], [1235, 340], [1235, 520], [1235, 700]].map(([x, y], i) => ({id: 'e' + i, x, y, team: 'enemy'}));

test('every area.stage ultimate has a cue to re-strike and gets a wave rhythm', () => {
  const g = sandbox();
  // three of the ultis staged here became painted scenes (24/12/2026, tests/ult-painted-scene.test.mjs; Thiết Phiến Kê Nữ 28/12/2026)
  assert.ok(STAGED.length >= 28, `${STAGED.length} staged heroes`);
  let withWaves = 0;
  for (const s of STAGED) {
    const h = hero(s), u = h.battle.actions.ultimate;
    const cue = g.authoredRhythmCue(u);
    assert.ok(cue && h.sfx[cue], `${s}: rhythm cue ${cue} has a file`);
    const meta = JSON.parse(read(h.vfxMeta)), c = meta.clips[u.area.vfx];
    const plan = g.authoredStagePlan(u, caster, enemies, {frames: c.frames, frameMs: c.frameMs});
    const r = g.authoredRhythmPlan(u, plan);
    assert.ok(r.length <= g.AUTHORED_RHYTHM.max, s);
    let prev = u.hits[0], gain = Infinity;
    for (const x of r) {
      assert.ok(x.at - prev >= g.AUTHORED_RHYTHM.gap - 1e-9, `${s}: strikes ${g.AUTHORED_RHYTHM.gap} ms apart`);
      assert.ok(plan.hits.some(H => H.at === x.at) || (g.AUTHORED_RHYTHM.landing.includes(plan.variant) && plan.spawns.some(p => p.t === x.at)), `${s}: a strike lands on a victim wave or a landing piece`);
      assert.ok(x.gain < gain && x.gain <= g.AUTHORED_RHYTHM.gain, `${s}: each strike quieter`);
      prev = x.at; gain = x.gain;
    }
    if (r.length) withWaves++;
  }
  assert.ok(withWaves >= STAGED.length * .8, `${withWaves}/${STAGED.length} ultimates have later waves`);
});

test('area.stage.rhythm:false and a missing hit cue turn the rhythm off', () => {
  const g = sandbox();
  const plan = {hits: [{at: 1000}, {at: 1200}, {at: 1400}]};
  const spec = {hits: [1000], area: {stage: {mode: 'erupt'}}, sfx: [{cue: 'x-ultimate-hit', at: 'hit'}]};
  assert.equal(g.authoredRhythmPlan(spec, plan).length, 2);
  assert.equal(g.authoredRhythmPlan({...spec, area: {stage: {mode: 'erupt', rhythm: false}}}, plan).length, 0);
  assert.equal(g.authoredRhythmPlan({...spec, sfx: [{cue: 'x-ultimate', at: 'release'}]}, plan).length, 0);
  assert.equal(g.authoredRhythmCue({sfx: [{cue: 'x-pre', at: 'hit', lead: 200}, {cue: 'x-boom', at: 'hit'}, {cue: 'x-ultimate-hit', at: 'hit'}]}), 'x-ultimate-hit');
  assert.equal(g.authoredRhythmCue({sfx: [{cue: 'x-pre', at: 'hit', lead: 200}, {cue: 'x-boom', at: 'hit'}]}), 'x-boom');
});

test('battle.html carries the same rhythm code (resync)', () => {
  const b = read('battle.html');
  for (const k of ['function authoredRhythmPlan(', 'function authoredRhythmStrike(', 'const rCue=authoredRhythmCue(spec),rhythm=authoredRhythmPlan(spec,info.stagePlan);']) assert.ok(b.includes(k), k);
});

const runtime = read('src/ui/audio-sfx-runtime.js');
const folded = read('src/ui/folded/mobile-render-sfx-head.html');
const foldedJs = folded.slice(folded.indexOf('>') + 1, folded.lastIndexOf('</script>'));
function fixture(source, {compressor = true} = {}) {
  const now = 10000, sources = [], gains = [], comps = [];
  const samples = new Float32Array(1000); for (let i = 0; i < 1000; i++) samples[i] = i >= 400 && i < 420 ? .9 : .02;
  const param = () => { const p = {value: 0, events: []}; for (const k of ['setValueAtTime', 'linearRampToValueAtTime']) p[k] = (v, t) => p.events.push([k, v, t]); return p; };
  const context = {state: 'running', currentTime: 1, destination: {name: 'dest'}, getOutputTimestamp: () => ({contextTime: 0, performanceTime: 0}),
    decodeAudioData: async () => ({duration: 1, numberOfChannels: 1, sampleRate: 1000, getChannelData: () => samples}),
    createGain: () => { const n = {gain: param(), connect(t) { n.to = t; }, disconnect() {}}; gains.push(n); return n; },
    createBufferSource: () => { const v = {connect() {}, disconnect() {}, start(...a) { v.args = a; }, stop() {}}; sources.push(v); return v; }};
  if (compressor) context.createDynamicsCompressor = () => { const n = {threshold: {}, knee: {}, ratio: {}, attack: {}, release: {}, connect(t) { n.to = t; }}; comps.push(n); return n; };
  const window = {HonVietAudio: {context: () => context}, addEventListener() {}}; window.parent = window;
  vm.runInNewContext(source, {window, document: {baseURI: 'https://game.example/', documentElement: {dataset: {}}, addEventListener() {}}, URL, console, Date,
    performance: {now: () => now}, setTimeout, clearTimeout, fetch: async () => ({ok: true, arrayBuffer: async () => new ArrayBuffer(8)})});
  return {bus: window.HonVietSfx, sources, gains, comps, context};
}
const levels = JSON.parse(read('scripts/audio/ult-levels.json'));
for (const [label, source] of [['runtime', runtime], ['folded head fragment', foldedJs]]) {
  test(`${label}: an accent plays only the slice around the cue's peak, with fades`, async () => {
    const f = fixture(source);
    assert.equal(await f.bus.play('ultimate', {group: 'combat', gain: .8, accent: {before: 90, after: 240}, sampleCue: 'dominant', cuePerformanceMs: 10500}), true);
    const [when, offset, dur] = f.sources[0].args;
    assert.ok(Math.abs(offset - .31) < .02, `slice starts ~90 ms before the 400 ms peak (${offset})`);
    assert.ok(Math.abs(dur - .33) < .03, `slice is ~330 ms (${dur})`);
    const ev = f.gains[0].gain.events;
    assert.deepEqual(ev.map(e => e[0]), ['setValueAtTime', 'linearRampToValueAtTime', 'setValueAtTime', 'linearRampToValueAtTime']);
    assert.equal(ev[0][1], 0); assert.equal(ev[3][1], 0);
    assert.ok(Math.abs(ev[1][1] - .38 * .8) < 1e-9, 'gain option scales the combat gain');
    assert.ok(when >= 1, 'never scheduled in the past');
  });
  test(`${label}: a plain cue still starts whole at the combat gain`, async () => {
    const f = fixture(source);
    await f.bus.play('basic', {group: 'combat'});
    assert.equal(f.sources[0].args.length, 1);
    assert.equal(f.gains[0].gain.value, .38);
  });
  test(`${label}: combat cues pass the limiter, UI cues do not, and a context without one still plays`, async () => {
    const f = fixture(source);
    await f.bus.play('basic', {group: 'combat'}); await f.bus.play('ui', {group: 'ui'});
    const combatCue = f.gains[0], master = f.gains[1], uiCue = f.gains[2];
    assert.equal(f.comps.length, 1);
    assert.equal(combatCue.to, f.comps[0]);
    assert.equal(f.comps[0].to, master);
    assert.equal(uiCue.to, master, 'UI bypasses only the limiter, not the volume master');
    assert.equal(master.to, f.context.destination);
    const g = fixture(source, {compressor: false});
    assert.equal(await g.bus.play('basic', {group: 'combat'}), true);
    assert.equal(g.gains[0].to, g.gains[1]);
    assert.equal(g.gains[1].to, g.context.destination);
  });
  test(`${label}: embeds scripts/audio/ult-levels.json exactly`, () => {
    const m = source.match(/\/\*HV_ULT_LEVELS\*\/(\{.*?\})\/\*HV_ULT_LEVELS_END\*\//s);
    assert.ok(m); assert.deepEqual(JSON.parse(m[1]), levels);
  });
}
test('levels: only ultimate cues of real heroes, boosts between 0.5 and 9 dB', () => {
  const ultCues = new Set(SLUGS.flatMap(s => (ult(s)?.sfx || []).map(c => c.cue)));
  assert.ok(Object.keys(levels).length > 0);
  for (const [cue, db] of Object.entries(levels)) {
    assert.ok(ultCues.has(cue), `${cue} is an ultimate cue`);
    assert.ok(db >= .5 && db <= 9, `${cue} ${db} dB`);
  }
});
