const clone = (value) => JSON.parse(JSON.stringify(value));

const polarityFor = (type) => ['regen', 'guard', 'haste', 'speedUp', 'evasionUp', 'atkUp', 'defUp', 'rageUp', 'shield'].includes(type) ? 'beneficial' : 'harmful';

export function applyStatus(fighter, status, { policy = 'replace-stronger-and-refresh' } = {}) {
  if (!fighter || !status?.type) return fighter;
  const incoming = { polarity: polarityFor(status.type), ...clone(status) };
  const current = Array.isArray(fighter.statuses) ? fighter.statuses : [];
  const existing = current.find((item) => item.type === incoming.type);
  if (!existing) return { ...fighter, statuses: [...current, incoming] };
  if (policy === 'replace') return { ...fighter, statuses: [...current.filter((item) => item.type !== incoming.type), incoming] };
  const merged = {
    ...existing,
    ...incoming,
    turns: Math.max(Number(existing.turns) || 0, Number(incoming.turns) || 0),
    power: Math.max(Number(existing.power) || 0, Number(incoming.power) || 0),
  };
  if (incoming.stacks != null) merged.stacks = Math.max(Number(existing.stacks) || 0, Number(incoming.stacks) || 0);
  return { ...fighter, statuses: current.map((item) => item.type === incoming.type ? merged : item) };
}

export const addStatus = applyStatus;

export function tickStatuses(fighter) {
  if (!fighter) return { fighter, events: [] };
  const events = [];
  const statuses = [];
  for (const status of fighter.statuses || []) {
    const remaining = Math.max(0, (Number(status.turns) || 0) - 1);
    if (status.type === 'regen' && Number(status.power) > 0) events.push({ type: 'heal', status: status.type, amount: Number(status.power) });
    if (status.type === 'burn' || status.type === 'bleed' || status.type === 'poison') events.push({ type: 'damage', status: status.type, amount: Number(status.power) || 0 });
    if (['stun', 'fear', 'silence'].includes(status.type)) events.push({ type: 'control', status: status.type });
    if (remaining > 0) statuses.push({ ...status, turns: remaining });
    else events.push({ type: 'expired', status: status.type });
  }
  return { fighter: { ...fighter, statuses }, events };
}

export function removeExpiredStatuses(fighter, round) {
  if (!fighter) return fighter;
  return { ...fighter, statuses: (fighter.statuses || []).filter((status) => status.untilRound == null || status.untilRound > round) };
}

export function removeStatus(fighter, type) {
  if (!fighter) return fighter;
  return { ...fighter, statuses: (fighter.statuses || []).filter((status) => status.type !== type) };
}

export function hasStatus(fighter, type) {
  return Boolean(fighter?.statuses?.some((status) => status.type === type));
}
