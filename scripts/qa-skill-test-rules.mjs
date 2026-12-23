// Retake rule of the direct skill-test browser QA, kept free of any browser so tests/ can check it.

// The sound is booked ahead of time; the picture appears on the next painted frame. CI draws without a GPU, where
// one frame takes 25-65 ms and a stalled one up to 190 ms, so one late frame can break the 50 ms limit while the game
// is right. The old rule (two retakes, both inside) therefore went red with the speed of the runner: about 1 run in
// 100 on a fast one, 3 in 10 on a slow one (51 CI runs of 22-23/12/2026, resampled), whatever the change under test.
// A real timing fault moves EVERY take the same way, a late frame only moves its own. So a move whose ONLY problem is
// the sound-to-picture offset is played again under the same conditions, and the MIDDLE signed offset of seven takes
// must be inside the unchanged 50 ms limit. Same resampling: about 1 red run in 100 on a slow runner, while one move
// whose sound is really 80 ms early or late still goes red every time (60 ms: about 95 times in 100; the old rule 97).
export const TIMING_TAKES = 7;
// Sound that lands at random on both sides has a harmless middle but is a fault too: this many takes must be inside.
export const MIN_TAKES_INSIDE = 3;
// More misses than this in one viewport is no stray frame: no more retakes, they all count. Also keeps the worst case
// (every move off, three retakes each) inside the job's 20 minutes.
export const MAX_RETAKEN_MOVES = 6;

export function onlyOffsetMissed(row) {
  const t = row?.timing;
  return !!t && t.ok === false && t.count > 0 && t.duplicates.length === 0 && t.bad.length === 0 &&
    t.visualSpec !== null && t.voiceOk === true && t.visualBad.length > 0 &&
    t.visualBad.every(cue => cue.visualMs !== null && Number.isFinite(cue.visualSignedOffsetMs));
}

// Verdict on one sound after some of its takes: true or false once the remaining takes cannot change it, else null.
export function offsetVerdict(offsets, limitMs) {
  const left = TIMING_TAKES - offsets.length, half = (TIMING_TAKES - 1) / 2;
  const early = offsets.filter(ms => ms < -limitMs).length, late = offsets.filter(ms => ms > limitMs).length;
  const inside = offsets.length - early - late;
  if (early > half || late > half || inside + left < MIN_TAKES_INSIDE) return false;
  return early + left <= half && late + left <= half && inside >= MIN_TAKES_INSIDE ? true : null;
}

// play() performs the move once and returns its row; the first row is reported, with every retake's offsets on it.
export async function playWithRetakes(play, state) {
  const row = await play();
  if (!onlyOffsetMissed(row) || state.retakenMoves >= MAX_RETAKEN_MOVES) return row;
  state.retakenMoves++;
  const offsets = item => item.timing.visualCues.map(cue => cue.visualSignedOffsetMs);
  const rounded = list => list.map(ms => ms === null ? null : Math.round(ms));
  const perCue = offsets(row).map(ms => [ms]), takes = [];
  let verdict = row.okExceptTiming === true ? null : false;
  while (verdict === null) {
    const take = await play(), now = offsets(take);
    takes.push({ ok: take.ok === true, offsetsMs: rounded(now) });
    // Any other fault in a retake, or a sound that went missing in it, is never averaged away.
    if ((take.ok !== true && !(take.okExceptTiming === true && onlyOffsetMissed(take))) || now.length !== perCue.length) { verdict = false; break; }
    now.forEach((ms, i) => perCue[i].push(ms));
    const all = perCue.map(list => offsetVerdict(list, row.timing.limitMs));
    verdict = all.includes(false) ? false : all.includes(null) ? null : true;
  }
  row.retakes = { firstOffsetsMs: rounded(offsets(row)), takes };
  row.ok = verdict;
  return row;
}
