const TYPES = new Set(['session', 'session_start', 'round', 'round_start', 'move', 'move_start', 'action', 'action_start', 'action_result', 'damage', 'heal', 'status', 'death', 'outcome']);
const clone = (value) => JSON.parse(JSON.stringify(value));

export function normalizeCombatEvent(event = {}, index = 0) {
  if (!event.battleId || !TYPES.has(event.type)) throw new Error('CombatEventCatalog: invalid event identity');
  return { schema: 'hon-viet-combat-event/v1', index, battleId: String(event.battleId), type: event.type, round: Number(event.round) || 0, action: Number(event.action) || 0, ...clone(event) };
}

export function buildCombatEventCatalog(events = []) {
  const normalized = events.map((event, index) => normalizeCombatEvent(event, index));
  const summary = { damage: 0, healing: 0, statuses: 0, deaths: 0, actions: 0, outcomes: 0 };
  for (const event of normalized) {
    if (event.type === 'damage') summary.damage += Number(event.amount) || 0;
    if (event.type === 'heal') summary.healing += Number(event.amount) || 0;
    if (event.type === 'status') summary.statuses += 1;
    if (event.type === 'death') summary.deaths += 1;
    if (event.type === 'action' || event.type === 'action_start') summary.actions += 1;
    if (event.type === 'outcome') summary.outcomes += 1;
  }
  return { schema: 'hon-viet-combat-event-catalog/v1', eventCount: normalized.length, summary, events: normalized };
}
