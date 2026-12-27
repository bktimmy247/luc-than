import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import sharp from 'sharp';
// Ông Phở redrawn (owner 25/12/2026, "Mẫu 4"): one atlas of painted poses plus a score in the old sheets' frame numbers.
const source = readFileSync('src/runtime/ong-pho-poses.js', 'utf8');
const battle = readFileSync('battle.html', 'utf8');
const poses = new Function(source + ';return ongPhoPoses;')();
const { ATLAS, SCORE } = poses;
const at = (clip, frame) => ({ ...poses.at(clip, frame) });

test('battle.html carries the exact pose runtime', () => {
  assert.ok(battle.includes(source), 'run node scripts/hero/resync-ong-pho-poses.mjs');
});

test('the atlas exists, matches its map and every pose has painted pixels inside it', async () => {
  assert.ok(existsSync(ATLAS.src));
  const { data, info } = await sharp(ATLAS.src).ensureAlpha().extractChannel(3).raw().toBuffer({ resolveWithObject: true });
  assert.deepEqual([info.width, info.height], [ATLAS.w, ATLAS.h]);
  assert.ok(info.width <= 2048 && info.height <= 2048, 'fits an iPhone texture');
  for (const [name, [x, y, w, h]] of Object.entries(ATLAS.poses)) {
    assert.ok(x >= 0 && y >= 0 && x + w <= info.width && y + h <= info.height, name);
    let solid = 0; for (let j = y; j < y + h; j += 4) for (let i = x; i < x + w; i += 4) if (data[j * info.width + i] > 200) solid++;
    assert.ok(solid * 16 > w * h * .2, name + ' is empty');
  }
});

test('every key names a painted pose and frames only go forward', () => {
  for (const [clip, keys] of Object.entries(SCORE)) keys.forEach((key, i) => {
    assert.ok(ATLAS.poses[key[1]], `${clip}: ${key[1]}`);
    if (i) assert.ok(key[0] >= keys[i - 1][0], `${clip}: key ${i}`);
  });
});

test('the blow is on screen when the damage and the sound land, at most half a frame early', () => {
  // lead: a screen only shows a pose at its next refresh, so the first blow is painted a little (18-27 ms) ahead of its contact time.
  const contact = [['skill1', 36, 'smash', .5], ['skill1', 45, 'sweep', .5], ['attack', 42, 'smash', .5], ['ultimate', 45, 'slam', .3], ['ultimate', 49, 'low', 0], ['ultimate', 52, 'sweep', 0], ['ultimate', 55, 'smash', 0]];
  for (const [clip, frame, pose, lead] of contact) {
    assert.equal(at(clip, frame - lead).pose, pose, `${clip} ${frame}`);
    assert.equal(at(clip, frame).pose, pose, `${clip} ${frame}`);
    assert.notEqual(at(clip, frame - lead - .05).pose, pose, `${clip} just before ${frame}`);
  }
  for (const [name, value] of [['SKILL1_IMPACT', 36], ['SKILL1_SECOND_HIT', 45], ['ULTIMATE_IMPACT', 45], ['IMPACT', 42]]) assert.match(battle, new RegExp(`const ONG_PHO_${name}_FRAME = ${value};`));
});

test('the noodle whip turns over his hat before the ultimate: the pot passes right, front, left, back, ever faster', () => {
  const turns = SCORE.ultimate.filter(k => k[1].startsWith('whirl'));
  turns.forEach((k, i) => assert.equal(k[1], 'whirl' + (i % 4 + 1)));
  assert.ok(turns.length >= 12);
  const step = turns.slice(1).map((k, i) => k[0] - turns[i][0]);
  assert.ok(step.at(-1) < step[0] * .7);
});

test('actions start and end on the standing figure, and he goes home without running', () => {
  for (const [clip, first, last] of [['skill1', 10, 73], ['ultimate', 0, 63.9], ['attack', 0, 60]]) {
    assert.equal(at(clip, first).pose, 'idle');
    assert.ok(['idle', 'recover'].includes(at(clip, last).pose));
  }
  for (const [clip, from, to] of [['skill1', 62, 73], ['ultimate', 58, 64], ['attack', 57, 60]])
    for (let f = from; f <= to; f += .5) assert.ok(!/run|dash/.test(at(clip, f).pose), `${clip} ${f}`);
  assert.equal(at('fall', 32).pose, 'down');
});

test('every direct hit makes him flinch, but never over his own action or on a burn tick', () => {
  const line = battle.match(/  if\(event\.type==='damage'&&!event\.dot&&!event\.legacyImpact\)\{.*isOngPho.*\n/)[0];
  const run = (event, unit) => {
    const states = [], timers = [];
    new Function('event', 'getUnit', 'isOngPho', 'setUnitState', 'ONG_PHO_HIT_MS', 'motionDuration', 'setTimeout', line)(event, () => unit, u => u?.id === 'op', (u, s) => { u.state = s; states.push(s); }, 500, ms => ms, f => timers.push(f));
    timers.forEach(f => f()); return states;
  };
  assert.deepEqual(run({ type: 'damage' }, { id: 'op', hp: 5, state: 'idle' }), ['hurt', 'idle']);
  for (const [event, unit] of [[{ type: 'damage' }, { id: 'op', hp: 5, state: 'ultimate' }], [{ type: 'damage' }, { id: 'op', hp: 0, state: 'idle' }], [{ type: 'damage', dot: true }, { id: 'op', hp: 5, state: 'idle' }], [{ type: 'damage' }, { id: 'x', hp: 5, state: 'idle' }]])
    assert.deepEqual(run(event, unit), []);
});
