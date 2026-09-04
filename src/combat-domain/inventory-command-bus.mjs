import { mergeItems } from './item-domain.mjs';
import { spendResource } from './inventory-state.mjs';

const clone = (value) => JSON.parse(JSON.stringify(value));

export function createInventoryCommand({ commandId, type, resource, amount, recipe } = {}) {
  return { schema: 'hon-viet-inventory-command/v1', commandId, type, resource, amount, recipe };
}

export function validateInventoryCommand(command, { inventory = {} } = {}) {
  const reject = (reason, detail = {}) => ({ accepted: false, reason, ...detail });
  if (command?.schema !== 'hon-viet-inventory-command/v1') return reject('invalid-schema');
  if (!['SpendResource', 'MergeItem'].includes(command.type)) return reject('unsupported-command', { type: command.type });
  const result = command.type === 'SpendResource'
    ? spendResource(inventory, command.resource, command.amount)
    : mergeItems(inventory, command.recipe);
  return result.ok
    ? { accepted: true, result, event: { schema: 'hon-viet-inventory-command-event/v1', type: command.type === 'SpendResource' ? 'ResourceSpent' : 'ItemMerged', commandId: command.commandId, payload: clone(result) } }
    : result;
}

export function createInventoryCommandBus({ seen = new Set() } = {}) {
  return {
    dispatch(command, context = {}) {
      const key = String(command?.commandId || 'unknown');
      if (seen.has(key)) return { accepted: false, reason: 'duplicate-command', key };
      const result = validateInventoryCommand(command, context);
      if (!result.accepted) return { ...result, key };
      seen.add(key);
      return { ...result, key };
    },
  };
}
