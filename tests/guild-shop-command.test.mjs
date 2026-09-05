import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createGuildShopCommand, createGuildShopBus, validateGuildShop } from '../src/combat-domain/guild-shop-command-bus.mjs';

const root = new URL('../', import.meta.url);
const contract = JSON.parse(await readFile(new URL('content/guild-shop-command-v1.json', root), 'utf8'));
const adapter = await readFile(new URL('scripts/guild-shop-command-adapter-v1.mjs', root), 'utf8');
const command = createGuildShopCommand({ commandId: 'gs-1', guildId: 'guild-1', itemKey: 'tinh', cost: 50 });
const shop = [{ k: 'tinh', cost: 50, reward: { tinh: 30 } }];

test('GuildShopBuy contract separates contribution validation from legacy reward grant', () => {
  assert.equal(contract.schema, 'hon-viet-guild-shop-command/v1');
  assert.equal(contract.command, 'GuildShopBuy');
  assert.deepEqual(contract.requiredFields, ['commandId', 'guildId', 'itemKey', 'cost']);
});

test('RED: valid guild shop purchase returns an accepted event', () => {
  const result = createGuildShopBus().dispatch(command, { guildId: 'guild-1', contribution: 60, bought: [], shop });
  assert.equal(result.accepted, true);
  assert.equal(result.event.type, 'GuildShopBought');
  assert.match(adapter, /HonVietGuildShopV1/);
});

test('guild shop rejects non-member/unknown/insufficient/already-bought', () => {
  assert.equal(validateGuildShop(command, { guildId: 'other', contribution: 60, bought: [], shop }).reason, 'not-member');
  assert.equal(validateGuildShop({ ...command, itemKey: 'missing' }, { guildId: 'guild-1', contribution: 60, bought: [], shop }).reason, 'unknown-item');
  assert.equal(validateGuildShop(command, { guildId: 'guild-1', contribution: 49, bought: [], shop }).reason, 'insufficient-contribution');
  assert.equal(validateGuildShop(command, { guildId: 'guild-1', contribution: 60, bought: ['tinh'], shop }).reason, 'already-bought');
});
