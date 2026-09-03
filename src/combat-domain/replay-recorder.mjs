const clone = (value) => JSON.parse(JSON.stringify(value));

export function normalizeLifecycleEvents(events = []) {
  const seen = new Set();
  return events
    .map((event, index) => {
      const copy = clone(event || {});
      const battleId = String(copy.battleId || 'unknown');
      const type = String(copy.type || 'unknown');
      const sequence = String(copy.sequence ?? copy.action ?? copy.move ?? index);
      return { ...copy, battleId, type, sequence, key: copy.key || `${battleId}:${type}:${sequence}`, _index: index };
    })
    .filter((event) => {
      if (seen.has(event.key)) return false;
      seen.add(event.key);
      return true;
    })
    .sort((a, b) => Number(a.seq ?? a._index) - Number(b.seq ?? b._index) || a._index - b._index)
    .map(({ _index, ...event }) => event);
}

export function createReplayProfile(events = [], { battleId = null } = {}) {
  const normalized = normalizeLifecycleEvents(events);
  const id = battleId || normalized.find((event) => event.battleId)?.battleId || 'unknown';
  return {
    schema: 'hon-viet-replay-profile/v1',
    battleId: id,
    eventCount: normalized.length,
    events: normalized,
  };
}
