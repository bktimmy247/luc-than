const clone = (value) => JSON.parse(JSON.stringify(value));

export function normalizeRoster(roster = {}) {
  const heroes = {};
  const source = roster?.heroes && typeof roster.heroes === 'object' ? roster.heroes : roster;
  for (const [heroId, entry] of Object.entries(source || {})) {
    heroes[String(heroId)] = {
      ...clone(entry || {}), heroId: String(entry?.heroId || heroId), owned: Boolean(entry?.owned),
      level: Math.max(1, Math.min(30, Number(entry?.level) || 1)), stars: Math.max(1, Math.min(6, Number(entry?.stars) || 1)),
    };
  }
  return { schema: 'hon-viet-roster-state/v1', heroes };
}

export function ownedHeroIds(roster) {
  return Object.values(normalizeRoster(roster).heroes).filter((hero) => hero.owned).map((hero) => hero.heroId);
}

export function isHeroOwned(roster, heroId) {
  return Boolean(normalizeRoster(roster).heroes[heroId]?.owned);
}

export function unlockHero(roster, heroId) {
  const next = normalizeRoster(roster);
  if (!next.heroes[heroId]) return { ok: false, reason: 'unknown-hero', roster: next };
  if (next.heroes[heroId].owned) return { ok: false, reason: 'already-owned', roster: next };
  next.heroes[heroId] = { ...next.heroes[heroId], owned: true };
  return { ok: true, roster: next };
}

export function validateRoster(roster) {
  const normalized = normalizeRoster(roster);
  const ids = Object.keys(normalized.heroes);
  return { valid: ids.length > 0 && ids.every((id) => normalized.heroes[id].heroId === id), issues: ids.length ? [] : ['empty-roster'] };
}

export function rosterSnapshot(roster) {
  const normalized = normalizeRoster(roster);
  return { schema: normalized.schema, owned: ownedHeroIds(normalized), total: Object.keys(normalized.heroes).length, heroes: clone(normalized.heroes) };
}
