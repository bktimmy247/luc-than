import { spendResourcesAtomically } from './inventory-state.mjs';

const clone = (value) => JSON.parse(JSON.stringify(value));

export function createEnhanceItemCommand({ commandId, uid, costs } = {}) {
  return { schema: 'hon-viet-enhance-command/v1', type: 'EnhanceItem', commandId, uid, costs };
}

export function validateEnhanceItem(command, { items = [], inventory = {} } = {}) {
  const reject = (reason, detail = {}) => ({ accepted: false, reason, ...detail });
  if (command?.schema !== 'hon-viet-enhance-command/v1' || command?.type !== 'EnhanceItem') return reject('invalid-schema');
  const item = items.find((entry) => String(entry.uid) === String(command.uid));
  if (!item) return reject('unknown-item', { uid: command.uid });
  if (Number(item.lvl) >= 15) return reject('level-cap', { uid: command.uid, level: item.lvl });
  if (!command.costs || typeof command.costs !== 'object') return reject('invalid-costs');
  const spend = spendResourcesAtomically(inventory, command.costs);
  if (!spend.ok) return spend;
  return { accepted: true, uid: command.uid, nextLevel: Number(item.lvl || 0) + 1, result: spend, event: { schema: 'hon-viet-enhance-command-event/v1', type: 'EnhanceItemAccepted', commandId: command.commandId, uid: command.uid, nextLevel: Number(item.lvl || 0) + 1, costs: clone(command.costs) } };
}

export function createEnhanceCommandBus({ seen = new Set() } = {}) {
  return {
    dispatch(command, context = {}) {
      const key = String(command?.commandId || 'unknown');
      if (seen.has(key)) return { accepted: false, reason: 'duplicate-command', key };
      const result = validateEnhanceItem(command, context);
      if (!result.accepted) return { ...result, key };
      seen.add(key);
      return { ...result, key };
    },
  };
}
