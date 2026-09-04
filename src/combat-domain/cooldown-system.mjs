export function createCooldownState(cooldowns = {}) {
  return { schema: 'hon-viet-cooldown-state/v1', readyAt: { ...cooldowns } };
}

export function cooldownReady(cooldowns = {}, key, actionIndex = 0) {
  const state = cooldowns?.readyAt && typeof cooldowns.readyAt === 'object' ? cooldowns.readyAt : cooldowns;
  return Number(state[key] || 0) <= actionIndex;
}

export function armCooldown(cooldowns = {}, key, actionIndex, actions = 0) {
  const state = cooldowns?.readyAt && typeof cooldowns.readyAt === 'object' ? cooldowns.readyAt : cooldowns;
  const readyAt = { ...state, [key]: Number(actionIndex) + Math.max(0, Number(actions) || 0) };
  return cooldowns?.readyAt ? { ...cooldowns, readyAt } : readyAt;
}

export function cooldownRemaining(cooldowns = {}, key, actionIndex = 0) {
  const state = cooldowns?.readyAt && typeof cooldowns.readyAt === 'object' ? cooldowns.readyAt : cooldowns;
  return Math.max(0, Number(state[key] || 0) - Number(actionIndex || 0));
}

export function tickCooldowns(cooldowns = {}, actionIndex = 0) {
  const state = cooldowns?.readyAt && typeof cooldowns.readyAt === 'object' ? cooldowns.readyAt : cooldowns;
  const active = Object.fromEntries(Object.entries(state).filter(([, readyAt]) => Number(readyAt) > actionIndex));
  return cooldowns?.readyAt ? { ...cooldowns, readyAt: active } : active;
}

export function resetCooldowns(cooldowns = {}) {
  return cooldowns?.readyAt ? { ...cooldowns, readyAt: {} } : {};
}
