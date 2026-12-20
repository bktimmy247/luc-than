// Direction 1 rollout (owner 14/12/2026): the opt-in cinematic.feel layer from the Thach Dien trial is added to the
// owner-curated ultimates. It is additive: every block the owner already tuned stays byte-for-byte the same.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync, existsSync} from 'node:fs';
import vm from 'node:vm';
const ult = slug => JSON.parse(readFileSync(new URL(`../assets/characters/${slug}/hero.json`, import.meta.url), 'utf8')).battle.actions.ultimate;
const battle = readFileSync(new URL('../battle.html', import.meta.url), 'utf8');
const ROLLOUT = ['thach-dien-phat-tu', 'lang-tieu', 'hoa-tinh-lan', 'da-diep', 'nyx'];
// Owner 14/12/2026 "làm toàn bộ tướng còn lại": every other ultimate, except Lang Van (PR #521 owns her cinematic).
const ALL = readdirSync(new URL('../assets/characters/', import.meta.url)).filter(s => existsSync(new URL(`../assets/characters/${s}/hero.json`, import.meta.url)) && ult(s)).sort();
const REPLACED_WITH_SPEAR = 'lang-nguyet'; // v10 has its own atlas, timing and playback contract in ult-strike-4.
const WAITING = ['lang-van', 'bach-dien']; // Lang Van: PR #521. Bach Dien: battle.owner legacy, drawn by her own canvas runtime
const BESPOKE = ['chu-tuoc-hoa-than', 'kim-o-chien-than']; // owner-approved sweep / solar looks: feel only
// Owner 15/12/2026: Tho A's ultimate now throws javelin volleys at every enemy (it used to only shield allies), so it
// takes the full feel layer like everyone else.
const ALLY_ONLY = [];
const runtime = readFileSync(new URL('../src/runtime/authored-hero.js', import.meta.url), 'utf8');

test('each rolled-out ultimate declares a feel block with impact weight and follow-through', () => {
  for (const slug of ROLLOUT) {
    const f = ult(slug).cinematic?.feel;
    assert.ok(f, slug + ' has cinematic.feel');
    assert.ok(f.victim && f.victim.flashMs >= 120 && f.victim.flashMs <= 180, slug + ': victim flash 120-180 ms');
    assert.ok(f.victim.knock > 0 && f.victim.recoverMs >= 400, slug + ': knock-back with a recovery of at least 400 ms');
    assert.ok(f.shock && f.scorch && f.scorch.ms >= 400, slug + ': ground wave and a scorch that lingers');
    assert.ok((Number(f.hit) || 0) < ult(slug).hits.length, slug + ': feel hit index exists');
  }
});

test('every ultimate outside the dedicated runtimes has the feel layer', () => {
  assert.ok(ALL.length >= 55, 'all heroes with an ultimate were found');
  for (const slug of ALL) {
    if (slug === REPLACED_WITH_SPEAR) { assert.equal(ult(slug).cinematic, undefined, 'no legacy overlays stacked on the spear atlas'); continue; }
    if (WAITING.includes(slug)) { assert.equal(ult(slug).cinematic?.feel, undefined, slug + ' is left out of this rollout'); continue; }
    assert.ok(ult(slug).cinematic?.feel, slug + ' has cinematic.feel');
  }
});

test('the full rollout keeps hits and timing, and every layer lands on the real hit', () => {
  for (const slug of ALL) {
    if (slug === REPLACED_WITH_SPEAR || WAITING.includes(slug) || ROLLOUT.includes(slug) || BESPOKE.includes(slug)) continue;
    const u = ult(slug), c = u.cinematic, f = c.feel, fi = Number(f.hit) || 0, hit = u.hits[fi];
    assert.ok(fi < u.hits.length, slug + ': feel hit index exists');
    assert.ok(c.dim && c.dim.alpha <= 0.5 && c.dim.full <= u.release, slug + ': dim reaches full by the release and never blacks out');
    assert.ok(c.impact && c.impact.flash <= 0.15 && c.impact.hit === fi, slug + ': soft flash on the same hit');
    if (f.charge) assert.ok(f.charge.to === u.release && f.charge.from >= 0 && f.charge.from < f.charge.to, slug + ': anticipation pull ends on the release');
    if (f.push) assert.ok(f.push.from < u.release && f.push.to === hit, slug + ': camera leans in up to the hit');
    if (ALLY_ONLY.includes(slug)) continue;
    assert.equal(c.slowmo.at, hit, slug + ': hitstop on the hit');
    assert.ok(c.slowmo.ms / c.slowmo.factor <= 120, slug + ': hitstop stays about 100 ms of real time');
    assert.ok(c.zoom.full === hit && c.zoom.to - c.zoom.from <= 400, slug + ': short punch-in at the hit');
    assert.ok(f.victim && f.victim.flashMs >= 120 && f.victim.flashMs <= 180 && f.victim.knock > 0 && f.victim.recoverMs >= 400, slug + ': victim flash, knock-back and recovery');
    assert.ok(f.shock && f.scorch && f.scorch.ms >= 400, slug + ': ground wave and a scorch that lingers');
    if (u.area?.single || !u.area) assert.equal(f.bloom, undefined, slug + ': bloom only on per-victim area VFX');
  }
});

test('Nguyet Diep keeps her own shake: the new impact adds none, and the feel lands on the last sword', () => {
  const u = ult('nguyet-diep');
  assert.equal(u.cinematic.impact.shake, 0);
  assert.equal(u.cinematic.feel.hit, u.hits.length - 1);
  assert.equal(u.area.shake, 5);
});

test('Tho A volley: the giant javelin carries the feel, the zoom and the slow motion', () => {
  const u = ult('tho-a'), c = u.cinematic, giant = u.volley.waves.find(w => w.pattern === 'giant');
  assert.equal(c.feel.hit, giant.hit); assert.equal(c.impact.hit, giant.hit);
  assert.equal(c.slowmo.at, u.hits[giant.hit]); assert.equal(c.zoom.full, u.hits[giant.hit]);
  assert.equal(c.cutin, undefined, 'no portrait cut-in (owner 15/12/2026)');
});

test('Chu Tuoc and Kim O keep their approved looks: feel only, no screen-level layer', () => {
  for (const slug of BESPOKE) {
    const c = ult(slug).cinematic;
    for (const k of ['dim', 'zoom', 'slowmo', 'impact', 'cutin', 'storm']) assert.equal(c[k], undefined, slug + ' ' + k);
    assert.ok(c.feel.victim && c.feel.shock, slug + ': victim knock and ground wave');
    assert.equal(c.feel.charge, undefined); assert.equal(c.feel.push, undefined);
  }
  assert.equal(ult('chu-tuoc-hoa-than').cinematic.feel.scorch, undefined, 'Chu Tuoc keeps his own burns');
  assert.match(runtime, /authoredFeelImpact\(info,0,hT\.id\)/, 'sweep path lands the feel per target');
  assert.match(runtime, /authoredFeelImpact\(info,0,p\.id\)/, 'solar path lands the feel per shaft');
});

test('authoredFeelImpact with a target id knocks only that target', () => {
  const src = runtime.slice(runtime.indexOf('var authoredFeel='), runtime.indexOf('// Body offset + flash for the victim draw'));
  const units = {a: {id: 'a', x: 0, y: 0}, e1: {id: 'e1', x: 100, y: 0}, e2: {id: 'e2', x: 200, y: 0}};
  const g = {performance: {now: () => 1000}, state: {battleId: 1}, getUnit: id => units[id], authoredBodyHeight: () => 100, authoredRng: () => () => 0.5, REDUCED_MOTION: false, Map, Math, Number};
  vm.createContext(g); vm.runInContext(src, g);
  const info = {actor: units.a, targets: ['e1', 'e2'], spec: {cinematic: {feel: {victim: {flash: 0.9, knock: 0.2}, shock: {}}}}};
  vm.runInContext('authoredFeelImpact', g)(info, 0, 'e2');
  assert.deepEqual([...vm.runInContext('authoredFeel.knocks.keys()', g)], ['e2']);
  vm.runInContext('authoredFeelImpact', g)(info, 0);
  assert.deepEqual([...vm.runInContext('authoredFeel.knocks.keys()', g)].sort(), ['e1', 'e2']);
});

test("Lang Tieu keeps the owner's sample ult (cutin, storm, impact, slowmo) exactly", () => {
  const c = ult('lang-tieu').cinematic;
  assert.deepEqual(c.impact, {hit: 0, flash: 0.85, flashMs: 320, shake: 12, shakeMs: 460, ring: true});
  assert.deepEqual(c.slowmo, {at: 4600, ms: 180, factor: 0.3});
  assert.deepEqual(c.zoom, {from: 4200, full: 4600, to: 5400, out: 400, focus: 'enemies', amount: 0.06});
  assert.equal(c.storm.motes, 50);
});

test("Hoa Tinh Lan keeps her night-black dim and her own quake; the new flash adds no second shake", () => {
  const u = ult('hoa-tinh-lan');
  assert.deepEqual(u.cinematic.dim, {color: '#020308', alpha: 0.85, from: 4208, full: 4333, to: 6037, out: 260});
  assert.equal(u.quake.shake, 5);
  assert.equal(u.cinematic.impact.shake, 0);
  assert.equal(u.cinematic.slowmo.at, u.hits[0], 'hitstop lands on the slam');
});

test('Da Diep keeps the even dim with no screen flash (owner 03/12/2026)', () => {
  const c = ult('da-diep').cinematic;
  assert.deepEqual(c.dim, {color: '#020308', alpha: 0.8, from: 0, full: 120, to: 5837, out: 200});
  assert.equal(c.impact, undefined, 'no full-screen flash');
  // Owner 15/12/2026: the vortex now hits once per pass; hitstop, zoom and the feel finale stay on the burst (last hit).
  assert.equal(c.slowmo.at, ult('da-diep').hits.at(-1));
  assert.equal(c.feel.hit, ult('da-diep').hits.length - 1);
  assert.ok(c.zoom.to - c.zoom.from <= 400, 'zoom is a short punch-in at the hit');
});

// Owner 19/12/2026 ("giữ 3 nhát chém đó"): three hits on the painted slashes (f7 X, f11 slash, f13 thrust burst); the
// burst keeps the old timing, cues (same lead before it) and the feel finale.
test('NYX (owner 14/12/2026 "Làm tiếp NYX", 19/12/2026 three slashes) keeps her blink and cues; the feel follows the painted frames', () => {
  const u = ult('nyx');
  assert.deepEqual(u.blink, {afterimageMs: 1100, outAt: 0, arriveAt: 140, inAt: 6000, tint: '#8f2bff', alpha: 0.65, afterimageHoldMs: 600});
  assert.deepEqual(u.hits, [2400, 3720, 4380]);
  assert.ok(u.release <= u.hits[0], 'release before the first slash');
  const burst = u.sfx.filter(s => s.hit === 2).map(s => s.cue);
  assert.deepEqual(burst, ['nyx-ultimate', 'nyx-ultimate-vfx', 'nyx-ultimate-hit']);
  for (const s of u.sfx.filter(s => s.hit === 2 && s.cue !== 'nyx-ultimate-hit')) assert.equal(u.hits[2] - s.lead, 3980, 'the old release cues start where they used to');
  const c = u.cinematic, f = c.feel;
  assert.equal(f.hit, 2, 'the feel finale is the burst');
  assert.equal(c.impact.hit, 2, 'the big impact is the burst');
  assert.equal(c.slowmo.at, u.hits[2], 'hitstop lands on the void burst');
  assert.ok(c.slowmo.ms / c.slowmo.factor <= 120, 'hitstop stays short (about 100 ms of real time)');
  assert.ok(f.charge.from >= 670 && f.charge.to <= 1677, 'anticipation pull rides the lightning gather frames');
  assert.ok(f.push.from < u.hits[2] && f.push.to === u.hits[2], 'camera leans in through the thrust, up to the hit');
  assert.ok(c.zoom.to - c.zoom.from <= 400, 'zoom is a short punch-in at the hit');
  assert.ok(c.impact.flash <= 0.15 && c.dim.alpha <= 0.5, 'the painted burst stays the brightest thing, no white-out');
  assert.equal(f.debris, undefined, 'a blade strike throws no floor rubble');
});

test('battle.html carries the same feel blocks (runtime resynced)', () => {
  for (const slug of ALL) if (slug !== REPLACED_WITH_SPEAR && !WAITING.includes(slug)) assert.ok(battle.includes(JSON.stringify(ult(slug).cinematic.feel)), slug + ' feel embedded in battle.html');
});
