const COSTS = Object.freeze({ 1: 80, 10: 720 });

export function createSummonHeroCommand({ commandId, count = 1, free = false } = {}) {
  return { schema: 'hon-viet-summon-command/v1', type: 'SummonHero', commandId, count, free: Boolean(free) };
}

export function validateSummonHero(command, { gems = 0 } = {}) {
  const reject = (reason, detail = {}) => ({ accepted: false, reason, ...detail });
  if (command?.schema !== 'hon-viet-summon-command/v1' || command?.type !== 'SummonHero') return reject('invalid-schema');
  if (![1, 10].includes(Number(command.count))) return reject('invalid-count', { count: command.count });
  const cost = command.free ? 0 : COSTS[Number(command.count)];
  if (Number(gems) < cost) return reject('insufficient-gems', { required: cost, available: Number(gems) });
  return { accepted: true, count: Number(command.count), free: Boolean(command.free), cost, event: { schema: 'hon-viet-summon-command-event/v1', type: 'SummonHeroAccepted', commandId: command.commandId, count: Number(command.count), free: Boolean(command.free), cost } };
}

export function createSummonCommandBus({ seen = new Set() } = {}) {
  return {
    dispatch(command, context = {}) {
      const key = String(command?.commandId || 'unknown');
      if (seen.has(key)) return { accepted: false, reason: 'duplicate-command', key };
      const result = validateSummonHero(command, context);
      if (!result.accepted) return { ...result, key };
      seen.add(key);
      return { ...result, key };
    },
  };
}
