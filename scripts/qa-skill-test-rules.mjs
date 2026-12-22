// Retake rule of the direct skill-test browser QA, kept free of any browser so tests/ can check it.

// The sound is booked ahead of time; the picture appears on the next painted frame. CI draws without a GPU, where
// one frame takes 25-65 ms and a stalled one up to 190 ms, so a single dropped frame can break the 50 ms limit
// while the game is right (24 CI runs, 21-22/12/2026: 12 of 2448 readings, spread over 9 different moves). A real
// timing fault shows every time. So a move whose ONLY problem is the sound-to-picture offset is played twice more
// under the same conditions, and both retakes must be inside the unchanged limit.
export const TIMING_RETAKES = 2;
// More misses than this in one viewport is no stray frame: no more retakes, they all count.
export const MAX_RETAKEN_MOVES = 4;

export function onlyOffsetMissed(row) {
  const t = row?.timing;
  return !!t && t.ok === false && t.count > 0 && t.duplicates.length === 0 && t.bad.length === 0 &&
    t.visualSpec !== null && t.voiceOk === true && t.visualBad.length > 0 &&
    t.visualBad.every(cue => cue.visualMs !== null && Number.isFinite(cue.visualSignedOffsetMs));
}

// play() performs the move once and returns its row; the first row is reported, with every retake's offsets on it.
export async function playWithRetakes(play, state) {
  const row = await play();
  if (!onlyOffsetMissed(row) || state.retakenMoves >= MAX_RETAKEN_MOVES) return row;
  state.retakenMoves++;
  const offsets = item => item.timing.visualCues.map(cue => cue.visualSignedOffsetMs === null ? null : Math.round(cue.visualSignedOffsetMs));
  const takes = [];
  while (takes.length < TIMING_RETAKES) {
    const take = await play();
    takes.push({ ok: take.ok === true, offsetsMs: offsets(take) });
    if (!take.ok) break;
  }
  row.retakes = { firstOffsetsMs: offsets(row), takes };
  row.ok = row.okExceptTiming === true && takes.length === TIMING_RETAKES && takes.every(take => take.ok);
  return row;
}
