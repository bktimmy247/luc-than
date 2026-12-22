import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_RETAKEN_MOVES, onlyOffsetMissed, playWithRetakes } from '../scripts/qa-skill-test-rules.mjs';

const take = (offset, over = {}) => {
  const cue = { visualMs: offset === null ? null : 500, visualSignedOffsetMs: offset };
  const good = offset !== null && Math.abs(offset) <= 50;
  const timing = { ok: good, count: 1, duplicates: [], bad: [], visualSpec: { src: 'x' }, voiceOk: true, visualCues: [cue], visualBad: good ? [] : [cue], ...over };
  return { okExceptTiming: true, timing, ok: timing.ok };
};
async function play(rows, state = { retakenMoves: 0 }) {
  let played = 0;
  const row = await playWithRetakes(async () => rows[played++], state);
  return { ok: row.ok, played, row, state };
}

test('one dropped frame is played again and passes only when both retakes are inside the limit', async () => {
  assert.deepEqual([(await play([take(12)])).played, (await play([take(12)])).ok], [1, true]);
  const stray = await play([take(-65), take(-9), take(14)]);
  assert.deepEqual([stray.ok, stray.played], [true, 3]);
  assert.deepEqual(stray.row.retakes, { firstOffsetsMs: [-65], takes: [{ ok: true, offsetsMs: [-9] }, { ok: true, offsetsMs: [14] }] });
});

test('a sound that is off every time, or most times, stays red', async () => {
  assert.equal((await play([take(-120), take(-118), take(-121)])).ok, false);
  assert.equal((await play([take(-65), take(-9), take(-58)])).ok, false);
});

test('any fault other than the offset is never played again', async () => {
  for (const row of [take(-65, { bad: [{ event: 'wrong' }] }), take(-65, { duplicates: ['twice'] }), take(-65, { count: 0 }), take(-65, { voiceOk: false }), take(null)]) {
    assert.equal(onlyOffsetMissed(row), false);
    const result = await play([row, take(0), take(0)]);
    assert.deepEqual([result.ok, result.played], [false, 1]);
  }
  const hurt = { ...take(-65), okExceptTiming: false };
  assert.equal((await play([hurt, take(0), take(0)])).ok, false, 'a move that also failed its own contract stays failed');
});

test('many misses in one viewport are a real fault: retakes stop', async () => {
  const state = { retakenMoves: 0 };
  for (let i = 0; i < MAX_RETAKEN_MOVES; i++) assert.equal((await play([take(-65), take(0), take(0)], state)).ok, true);
  const next = await play([take(-65), take(0), take(0)], state);
  assert.deepEqual([next.ok, next.played], [false, 1]);
});
