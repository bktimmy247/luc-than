import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import sharp from 'sharp';
// Ông Phở redrawn (owner 25/12/2026, "Mẫu 2"): one atlas of painted poses plus a score in the old sheets' frame numbers.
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

test('the blow shows on the frame that deals the damage, not before', () => {
  const contact = [['skill1', 36, 'smash'], ['skill1', 45, 'sweep'], ['attack', 42, 'smash'], ['ultimate', 45, 'slam'], ['ultimate', 49, 'low'], ['ultimate', 52, 'sweep'], ['ultimate', 55, 'smash']];
  for (const [clip, frame, pose] of contact) {
    assert.equal(at(clip, frame).pose, pose, `${clip} ${frame}`);
    assert.notEqual(at(clip, frame - .05).pose, pose, `${clip} just before ${frame}`);
  }
  for (const [name, value] of [['SKILL1_IMPACT', 36], ['SKILL1_SECOND_HIT', 45], ['ULTIMATE_IMPACT', 45], ['IMPACT', 42]]) assert.match(battle, new RegExp(`const ONG_PHO_${name}_FRAME = ${value};`));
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
