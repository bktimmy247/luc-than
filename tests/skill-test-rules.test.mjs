import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_RETAKEN_MOVES, TIMING_TAKES, onlyOffsetMissed, playWithRetakes } from '../scripts/qa-skill-test-rules.mjs';

const take = (offset, over = {}) => {
  const cue = { visualMs: offset === null ? null : 500, visualSignedOffsetMs: offset };
  const good = offset !== null && Math.abs(offset) <= 50;
  const timing = { ok: good, limitMs: 50, count: 1, duplicates: [], bad: [], visualSpec: { src: 'x' }, voiceOk: true, visualCues: [cue], visualBad: good ? [] : [cue], ...over };
  return { okExceptTiming: true, timing, ok: timing.ok };
};
async function play(rows, state = { retakenMoves: 0 }) {
  let played = 0;
  const row = await playWithRetakes(async () => rows[played++], state);
  return { ok: row.ok, played, row, state };
}

const run = (...offsets) => play(offsets.map(ms => take(ms)));

test('a move inside the limit is played once', async () => {
  const one = await run(12);
  assert.deepEqual([one.played, one.ok], [1, true]);
});

test('late frames are outvoted: the middle signed offset of seven takes decides, as early as it is certain', async () => {
  const stray = await run(-65, -9, 14, 3, 20, 99, 99);
  assert.deepEqual([stray.ok, stray.played], [true, 5]);
  assert.deepEqual(stray.row.retakes, { firstOffsetsMs: [-65], takes: [-9, 14, 3, 20].map(ms => ({ ok: true, offsetsMs: [ms] })) });
  // 79/-46/-130 and 51/56 come from red CI runs with nothing wrong in the game; the other takes are ordinary ones
  assert.equal((await run(79, -46, -130, 9, 12, -4, 8)).ok, true);
  assert.equal((await run(51, 56, 8, 5, -15, 12, 6)).ok, true);
});

test('a sound that is really early or late stays red, whatever single takes say', async () => {
  const early = await run(-120, -118, -121, -119);
  assert.deepEqual([early.ok, early.played], [false, 4], 'four takes on one side settle it');
  assert.equal((await run(80, 77, 95, 71)).ok, false);
  assert.equal((await run(-65, -9, -58, -61, 12, -70)).ok, false);
  assert.equal((await run(55, 45, 52, 51, 49, 60)).ok, false, 'just past the unchanged 50 ms limit');
});

test('every real shift of 80 ms or more is caught on top of the frame jitter seen in CI', async () => {
  const jitter = [-29, 7, 0, -12, 21, 4, -45, 15, 33, -7, 10, -20];
  for (const shift of [-150, -100, -80, 80, 100, 150]) for (let from = 0; from < jitter.length; from++) {
    const takes = Array.from({ length: TIMING_TAKES }, (_, i) => jitter[(from + i * 5) % jitter.length] + shift);
    if (Math.abs(takes[0]) > 50) assert.equal((await run(...takes)).ok, false, `${shift} ms from ${from}`);
  }
});

test('sound landing at random on both sides is red although its middle looks fine', async () => {
  assert.equal((await run(90, -90, 10, 85, -100, -20, 95)).ok, false);
});

test('a retake with another fault, or without its sound, is red at once', async () => {
  for (const bad of [take(-9, { ok: false, bad: [{ event: 'wrong' }] }), take(null), { ...take(-9), ok: false, okExceptTiming: false }, { ...take(-60), okExceptTiming: false }]) {
    const result = await play([take(-65), { ...bad, ok: false }, take(0), take(0), take(0), take(0)]);
    assert.deepEqual([result.ok, result.played], [false, 2]);
  }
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
  for (let i = 0; i < MAX_RETAKEN_MOVES; i++) assert.equal((await play([take(-65), ...Array(6).fill(take(0))], state)).ok, true);
  const next = await play([take(-65), take(0), take(0)], state);
  assert.deepEqual([next.ok, next.played], [false, 1]);
});
