export function addStatus(fighter, status) {
  if (!fighter || !status?.type) return fighter;
  const next = (fighter.statuses || []).filter((item) => item.type !== status.type);
  return { ...fighter, statuses: [...next, { ...status }] };
}

export function removeExpiredStatuses(fighter, round) {
  if (!fighter) return fighter;
  return {
    ...fighter,
    statuses: (fighter.statuses || []).filter((status) => status.untilRound == null || status.untilRound > round),
  };
}

export function hasStatus(fighter, type) {
  return Boolean(fighter?.statuses?.some((status) => status.type === type));
}
