const BASE_BY_RARITY = Object.freeze({ b: 5, a: 8, s: 12, ss: 18, ssr: 28 });
const clone = (value) => JSON.parse(JSON.stringify(value));

export function createSalvageItemCommand({ commandId, uid } = {}) {
  return { schema: 'hon-viet-salvage-command/v1', type: 'SalvageItem', commandId, uid };
}

export function salvageReward(item, baseByRarity = BASE_BY_RARITY) {
  if (!item) return 0;
  return Number(baseByRarity[item.rar] || 0) + Math.max(0, Number(item.lvl) || 0) * 2;
}

export function validateSalvageItem(command, { items = [], equippedUids = [] } = {}) {
  const reject = (reason, detail = {}) => ({ accepted: false, reason, ...detail });
  if (command?.schema !== 'hon-viet-salvage-command/v1' || command?.type !== 'SalvageItem') return reject('invalid-schema');
  const item = items.find((entry) => String(entry.uid) === String(command.uid));
  if (!item) return reject('unknown-item', { uid: command.uid });
  if (equippedUids.map(String).includes(String(item.uid))) return reject('item-equipped', { uid: item.uid });
  return { accepted: true, uid: item.uid, reward: salvageReward(item), event: { schema: 'hon-viet-salvage-command-event/v1', type: 'SalvageItemAccepted', commandId: command.commandId, uid: item.uid, reward: salvageReward(item) }, item: clone(item) };
}

export function createSalvageCommandBus({ seen = new Set() } = {}) {
  return {
    dispatch(command, context = {}) {
      const key = String(command?.commandId || 'unknown');
      if (seen.has(key)) return { accepted: false, reason: 'duplicate-command', key };
      const result = validateSalvageItem(command, context);
      if (!result.accepted) return { ...result, key };
      seen.add(key);
      return { ...result, key };
    },
  };
}
