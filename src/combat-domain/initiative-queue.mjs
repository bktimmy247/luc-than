const clone = (value) => JSON.parse(JSON.stringify(value));

function entry(fighter) {
  return { id: String(fighter.id), team: fighter.team || null, slot: Number.isInteger(fighter.slot) ? fighter.slot : 99, speed: Number(fighter.speed ?? fighter.spd ?? 0), alive: Number(fighter.hp ?? 0) > 0 && !fighter.dead };
}

function orderOf(fighters = []) {
  return fighters.map(entry).filter((fighter) => fighter.alive).sort((a, b) => b.speed - a.speed || a.slot - b.slot || a.id.localeCompare(b.id));
}

export function createInitiativeQueue({ battleId = null, round = 1, fighters = [] } = {}) {
  const order = orderOf(fighters);
  return { schema: 'hon-viet-initiative-queue/v1', battleId, round: Number(round) || 1, cursor: 0, cycle: 0, order };
}

export function peekInitiative(queue) {
  return queue?.order?.[queue.cursor] || null;
}

export function advanceInitiative(queue) {
  if (!queue?.order?.length) return queue;
  const nextCursor = queue.cursor + 1;
  return { ...queue, cursor: nextCursor >= queue.order.length ? 0 : nextCursor, cycle: nextCursor >= queue.order.length ? queue.cycle + 1 : queue.cycle };
}

export function removeInitiative(queue, fighterId) {
  if (!queue) return queue;
  const removedIndex = queue.order.findIndex((fighter) => fighter.id === String(fighterId));
  if (removedIndex < 0) return queue;
  const order = queue.order.filter((fighter) => fighter.id !== String(fighterId));
  const cursor = order.length ? Math.min(queue.cursor - (removedIndex < queue.cursor ? 1 : 0), order.length - 1) : 0;
  return { ...queue, order, cursor: Math.max(0, cursor) };
}

export function refreshInitiative(queue, fighters = []) {
  const currentId = peekInitiative(queue)?.id;
  const order = orderOf(fighters);
  const cursor = Math.max(0, order.findIndex((fighter) => fighter.id === currentId));
  return { ...queue, order, cursor: cursor < 0 ? 0 : cursor };
}

export function initiativeSnapshot(queue) {
  return { schema: 'hon-viet-initiative-queue/v1', battleId: queue?.battleId || null, round: queue?.round || 0, cursor: queue?.cursor || 0, cycle: queue?.cycle || 0, currentId: peekInitiative(queue)?.id || null, order: clone(queue?.order || []) };
}
