const CAPS = Object.freeze({ level: 30, stars: 6, awakening: 3 });
const AWAKEN_COSTS = Object.freeze([30, 50, 80]);
const clone = (value) => JSON.parse(JSON.stringify(value));

export function normalizeHeroProgression(state = {}) {
  return {
    schema: 'hon-viet-hero-progression/v1',
    heroId: state.heroId || null,
    level: Math.max(1, Math.min(CAPS.level, Number(state.level) || 1)),
    stars: Math.max(1, Math.min(CAPS.stars, Number(state.stars) || 1)),
    awakening: Math.max(0, Math.min(CAPS.awakening, Number(state.awakening ?? state.awaken ?? 0) || 0)),
  };
}

const fail = (state, reason, extra = {}) => ({ ok: false, reason, state: normalizeHeroProgression(state), ...extra });

export function levelUp(progression, { gold = 0 } = {}) {
  const state = normalizeHeroProgression(progression);
  if (state.level >= CAPS.level) return fail(state, 'level-cap', { cost: 0 });
  const cost = 60 * state.level;
  if (Number(gold) < cost) return fail(state, 'insufficient-gold', { cost, required: cost });
  return { ok: true, operation: 'levelUp', cost, resource: 'gold', state: { ...state, level: state.level + 1 } };
}

export function starUp(progression, { shards = 0 } = {}) {
  const state = normalizeHeroProgression(progression);
  if (state.stars >= CAPS.stars) return fail(state, 'star-cap', { cost: 0 });
  const cost = 20 * state.stars;
  if (Number(shards) < cost) return fail(state, 'insufficient-shards', { cost, required: cost });
  return { ok: true, operation: 'starUp', cost, resource: 'shards', state: { ...state, stars: state.stars + 1 } };
}

export function awaken(progression, { dreamEssence = 0 } = {}) {
  const state = normalizeHeroProgression(progression);
  if (state.awakening >= CAPS.awakening) return fail(state, 'awakening-cap', { cost: 0 });
  if (state.level < CAPS.level || state.stars < CAPS.stars) return fail(state, 'awakening-gate', { required: { level: CAPS.level, stars: CAPS.stars } });
  const cost = AWAKEN_COSTS[state.awakening];
  if (Number(dreamEssence) < cost) return fail(state, 'insufficient-dream-essence', { cost, required: cost });
  return { ok: true, operation: 'awaken', cost, resource: 'dreamEssence', state: { ...state, awakening: state.awakening + 1 } };
}

export function progressionSummary(progression) {
  const state = normalizeHeroProgression(progression);
  return { ...clone(state), caps: CAPS, nextLevelCost: state.level < CAPS.level ? 60 * state.level : 0, nextStarCost: state.stars < CAPS.stars ? 20 * state.stars : 0, nextAwakenCost: state.awakening < CAPS.awakening && state.level >= CAPS.level && state.stars >= CAPS.stars ? AWAKEN_COSTS[state.awakening] : 0 };
}
