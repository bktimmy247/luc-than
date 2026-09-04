const freeze = (value) => Object.freeze(value);

export function createRoundManager({ round = 0, maxRounds = 15 } = {}) {
  return { schema: 'hon-viet-round-manager/v1', round: Math.max(0, Number(round) || 0), maxRounds: Math.max(1, Number(maxRounds) || 15), phase: 'session', ended: false };
}

export function roundAtLimit(manager) {
  return Number(manager?.round) >= Number(manager?.maxRounds);
}

export function beginManagedRound(manager, round = Number(manager?.round || 0) + 1) {
  const nextRound = Math.max(1, Number(round) || 1);
  if (manager?.ended || nextRound > manager.maxRounds) return freeze({ ...manager, phase: 'result', ended: true, outcome: { type: 'draw', reason: 'round_limit' } });
  return freeze({ ...manager, phase: 'round', round: nextRound, ended: false });
}

export function advanceManagedRound(manager) {
  return beginManagedRound(manager, Number(manager?.round || 0) + 1);
}

export function endManagedRound(manager) {
  if (!manager) return manager;
  return freeze({ ...manager, phase: roundAtLimit(manager) ? 'result' : 'round-end', ended: roundAtLimit(manager) });
}
