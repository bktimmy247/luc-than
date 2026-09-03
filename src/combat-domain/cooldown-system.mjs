export function cooldownReady(cooldowns = {}, key, actionIndex = 0) {
  return Number(cooldowns[key] || 0) <= actionIndex;
}

export function armCooldown(cooldowns = {}, key, actionIndex, actions = 0) {
  return { ...cooldowns, [key]: Number(actionIndex) + Math.max(0, Number(actions) || 0) };
}

export function tickCooldowns(cooldowns = {}, actionIndex = 0) {
  return Object.fromEntries(Object.entries(cooldowns).filter(([, readyAt]) => Number(readyAt) > actionIndex));
}
