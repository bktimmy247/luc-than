// 14/12/2026: the 6-voice SFX pool used to stop its oldest voice, so an ultimate that struck three targets cut the
// caster's own ultimate cue when the victims' hit reactions arrived. Reactions now carry priority 0: simultaneous
// ones merge into one voice, and a reaction never stops a caster cue.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const runtime = readFileSync(new URL('../src/ui/audio-sfx-runtime.js', import.meta.url), 'utf8');
const folded = readFileSync(new URL('../src/ui/folded/mobile-render-sfx-head.html', import.meta.url), 'utf8');
function fixture(source) {
  let now = 10000;
  const voices = [], samples = new Float32Array(1000).fill(.2);
  const context = {state: 'running', currentTime: 1, destination: {}, getOutputTimestamp: () => ({contextTime: 0, performanceTime: 0}),
    decodeAudioData: async () => ({duration: 1, numberOfChannels: 1, sampleRate: 1000, getChannelData: () => samples}),
    createGain: () => ({gain: {}, connect() {}, disconnect() {}}),
    createBufferSource: () => { const v = {stopped: false, connect() {}, disconnect() {}, start() {}, stop() { v.stopped = true; }}; return v; }};
  const window = {HonVietAudio: {context: () => context}, addEventListener() {}}; window.parent = window;
  const origCreate = context.createBufferSource;
  context.createBufferSource = () => { const v = origCreate(); voices.push(v); return v; };
  vm.runInNewContext(source, {window, document: {baseURI: 'https://game.example/', documentElement: {dataset: {}}, addEventListener() {}}, URL, console, Date,
    performance: {now: () => now}, setTimeout, clearTimeout, fetch: async () => ({ok: true, arrayBuffer: async () => new ArrayBuffer(8)})});
  return {bus: window.HonVietSfx, voices, tick: ms => { now += ms; }};
}
const casterCues = ['ulti-name', 'ultimate', 'skill', 'basic', 'victory'];
for (const [label, source] of [['runtime', runtime], ['folded head fragment', folded.slice(folded.indexOf('>') + 1, folded.lastIndexOf('</script>'))]]) {
  test(`${label}: hit reactions of a whole team never stop the caster's ultimate cues`, async () => {
    const f = fixture(source);
    for (const cue of casterCues) { assert.equal(await f.bus.play(cue, {group: 'combat'}), true); f.tick(5); }
    // three victims react in the same frame (distinct cues, priority 0)
    const results = [];
    for (const cue of ['heal', 'defeat', 'forge-reveal'].slice(0, 2).concat('select')) results.push(await f.bus.play(cue, {group: 'combat', priority: 0}));
    assert.deepEqual(results, [true, false, false], 'simultaneous reactions merge into one voice');
    assert.equal(f.voices.slice(0, casterCues.length).some(v => v.stopped), false, 'no caster cue was stopped');
  });
  test(`${label}: a full pool of caster cues drops a late reaction instead of cutting the ultimate`, async () => {
    const f = fixture(source);
    for (const cue of [...casterCues, 'heal']) { await f.bus.play(cue, {group: 'combat'}); f.tick(5); }
    f.tick(100);
    assert.equal(await f.bus.play('defeat', {group: 'combat', priority: 0}), false);
    assert.equal(f.voices.some(v => v.stopped), false);
  });
  test(`${label}: cues of equal priority still steal the oldest voice`, async () => {
    const f = fixture(source);
    for (const cue of [...casterCues, 'heal', 'defeat']) { await f.bus.play(cue, {group: 'combat'}); f.tick(5); }
    assert.equal(f.voices[0].stopped, true);
    assert.equal(f.voices.slice(1).some(v => v.stopped), false);
  });
}
test('authored runtime marks victim hit reactions as priority 0', () => {
  const hero = readFileSync(new URL('../src/runtime/authored-hero.js', import.meta.url), 'utf8');
  assert.equal((hero.match(/authoredPlay\(def\.battle\.reactions\.hitCue,null,speed,0\)/g) || []).length, 2);
});
