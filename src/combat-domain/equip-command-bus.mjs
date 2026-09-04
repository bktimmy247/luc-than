const clone = (value) => JSON.parse(JSON.stringify(value));

export function createEquipItemCommand({ commandId, uid, heroId } = {}) {
  return { schema: 'hon-viet-equip-command/v1', type: 'EquipItem', commandId, uid, heroId };
}

export function validateEquipItem(command, { items = [], heroes = {}, slots = [] } = {}) {
  const reject = (reason, detail = {}) => ({ accepted: false, reason, ...detail });
  if (command?.schema !== 'hon-viet-equip-command/v1' || command?.type !== 'EquipItem') return reject('invalid-schema');
  const item = items.find((entry) => String(entry.uid) === String(command.uid));
  if (!item) return reject('unknown-item', { uid: command.uid });
  const hero = heroes[command.heroId];
  if (!hero) return reject('unknown-hero', { heroId: command.heroId });
  if (hero.owned === false) return reject('hero-not-owned', { heroId: command.heroId });
  if (slots.length && !slots.includes(item.slot)) return reject('invalid-slot', { slot: item.slot });
  return { accepted: true, uid: command.uid, heroId: command.heroId, slot: item.slot, event: { schema: 'hon-viet-equip-command-event/v1', type: 'EquipItemAccepted', commandId: command.commandId, uid: command.uid, heroId: command.heroId, slot: item.slot }, item: clone(item) };
}

export function createEquipCommandBus({ seen = new Set() } = {}) {
  return {
    dispatch(command, context = {}) {
      const key = String(command?.commandId || 'unknown');
      if (seen.has(key)) return { accepted: false, reason: 'duplicate-command', key };
      const result = validateEquipItem(command, context);
      if (!result.accepted) return { ...result, key };
      seen.add(key);
      return { ...result, key };
    },
  };
}
