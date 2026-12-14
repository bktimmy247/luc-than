// Direction 1 rollout (owner 14/12/2026): the opt-in cinematic.feel layer from the Thach Dien trial is added to the
// owner-curated ultimates. It is additive: every block the owner already tuned stays byte-for-byte the same.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const ult = slug => JSON.parse(readFileSync(new URL(`../assets/characters/${slug}/hero.json`, import.meta.url), 'utf8')).battle.actions.ultimate;
const battle = readFileSync(new URL('../battle.html', import.meta.url), 'utf8');
const ROLLOUT = ['thach-dien-phat-tu', 'lang-tieu', 'hoa-tinh-lan', 'da-diep', 'nyx'];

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

test('heroes without the opt-in are untouched', () => {
  assert.equal(ult('chu-tuoc-hoa-than').cinematic?.feel, undefined);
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
  assert.equal(c.slowmo.at, ult('da-diep').hits[0]);
  assert.ok(c.zoom.to - c.zoom.from <= 400, 'zoom is a short punch-in at the hit');
});

test('NYX (owner 14/12/2026 "Làm tiếp NYX") keeps her blink, single hit and cues; the feel follows the painted frames', () => {
  const u = ult('nyx');
  assert.deepEqual(u.blink, {afterimageMs: 1100, outAt: 0, arriveAt: 140, inAt: 6000, tint: '#8f2bff', alpha: 0.65, afterimageHoldMs: 600});
  assert.deepEqual(u.hits, [4380]);
  assert.equal(u.release, 3980);
  assert.deepEqual(u.sfx.map(s => s.cue), ['nyx-ultimate', 'nyx-ultimate-vfx', 'nyx-ultimate-hit']);
  const c = u.cinematic, f = c.feel;
  assert.equal(c.slowmo.at, u.hits[0], 'hitstop lands on the void burst');
  assert.ok(c.slowmo.ms / c.slowmo.factor <= 120, 'hitstop stays short (about 100 ms of real time)');
  assert.ok(f.charge.from >= 670 && f.charge.to <= 1677, 'anticipation pull rides the lightning gather frames');
  assert.ok(f.push.from < u.release && f.push.to === u.hits[0], 'camera leans in through the thrust, up to the hit');
  assert.ok(c.zoom.to - c.zoom.from <= 400, 'zoom is a short punch-in at the hit');
  assert.ok(c.impact.flash <= 0.15 && c.dim.alpha <= 0.5, 'the painted burst stays the brightest thing, no white-out');
  assert.equal(f.debris, undefined, 'a blade strike throws no floor rubble');
});

test('battle.html carries the same feel blocks (runtime resynced)', () => {
  for (const slug of ROLLOUT) assert.ok(battle.includes(JSON.stringify(ult(slug).cinematic.feel)), slug + ' feel embedded in battle.html');
});
