import { spendResourcesAtomically } from './inventory-state.mjs';

const clone = (value) => JSON.parse(JSON.stringify(value));

export function createCraftItemCommand({ commandId, slot, costs = { gold: 200, tinh: 20 } } = {}) {
  return { schema: 'hon-viet-forge-command/v1', type: 'CraftItem', commandId, slot, costs };
}

export function validateCraftItem(command, { inventory = {}, slots = [] } = {}) {
  const reject = (reason, detail = {}) => ({ accepted: false, reason, ...detail });
  if (command?.schema !== 'hon-viet-forge-command/v1' || command?.type !== 'CraftItem') return reject('invalid-schema');
  if (!command.slot || (slots.length && !slots.includes(command.slot))) return reject('invalid-slot', { slot: command.slot });
  const costs = command.costs && typeof command.costs === 'object' ? command.costs : null;
  if (!costs || !Object.keys(costs).length) return reject('invalid-costs');
  const result = spendResourcesAtomically(inventory, costs);
  return result.ok ? { accepted: true, slot: command.slot, result, event: { schema: 'hon-viet-forge-command-event/v1', type: 'CraftItemAccepted', commandId: command.commandId, slot: command.slot, costs: clone(costs) } } : result;
}

export function createForgeCommandBus({ seen = new Set() } = {}) {
  return {
    dispatch(command, context = {}) {
      const key = String(command?.commandId || 'unknown');
      if (seen.has(key)) return { accepted: false, reason: 'duplicate-command', key };
      const result = validateCraftItem(command, context);
      if (!result.accepted) return { ...result, key };
      seen.add(key);
      return { ...result, key };
    },
  };
}
