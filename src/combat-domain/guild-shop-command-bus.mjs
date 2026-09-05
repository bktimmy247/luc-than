const clone = (value) => JSON.parse(JSON.stringify(value));

export function createGuildShopCommand({ commandId, guildId, itemKey, cost } = {}) {
  return { schema: 'hon-viet-guild-shop-command/v1', type: 'GuildShopBuy', commandId, guildId, itemKey, cost: Number(cost) };
}

export function validateGuildShop(command, { guildId = null, contribution = 0, bought = [], shop = [] } = {}) {
  const reject = (reason, detail = {}) => ({ accepted: false, reason, ...detail });
  if (command?.schema !== 'hon-viet-guild-shop-command/v1' || command?.type !== 'GuildShopBuy') return reject('invalid-schema');
  if (!guildId || command.guildId !== guildId) return reject('not-member');
  const item = shop.find((entry) => entry.k === command.itemKey);
  if (!item) return reject('unknown-item');
  if (bought.includes(command.itemKey)) return reject('already-bought');
  const cost = Number(command.cost ?? item.cost);
  if (Number(contribution) < cost) return reject('insufficient-contribution', { required: cost, available: Number(contribution) });
  return { accepted: true, itemKey: command.itemKey, cost, reward: clone(item.reward || {}), event: { schema: 'hon-viet-guild-shop-command-event/v1', type: 'GuildShopBought', commandId: command.commandId, guildId, itemKey: command.itemKey, cost, reward: clone(item.reward || {}) } };
}

export function createGuildShopBus({ seen = new Set() } = {}) {
  return { dispatch(command, context = {}) { const key = String(command?.commandId || 'unknown'); if (seen.has(key)) return { accepted: false, reason: 'duplicate-command', key }; const result = validateGuildShop(command, context); if (!result.accepted) return { ...result, key }; seen.add(key); return { ...result, key }; } };
}
