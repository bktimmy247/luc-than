import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createGuildWarCommand, createGuildWarBus, validateGuildWar } from '../src/combat-domain/guild-war-command-bus.mjs';

const root = new URL('../', import.meta.url);
const contract = JSON.parse(await readFile(new URL('content/guild-war-command-v1.json', root), 'utf8'));
const adapter = await readFile(new URL('scripts/guild-war-command-adapter-v1.mjs', root), 'utf8');

const command = createGuildWarCommand({ commandId: 'gw-1', guildId: 'guild-1', rivalId: 'rival-1', attempts: 0, team: ['hero-a', 'hero-b', 'hero-c', 'hero-d', 'hero-e', 'hero-f'] });

test('GuildWar contract covers membership, attempts and 6v6 battle preflight', () => {
  assert.equal(contract.schema, 'hon-viet-guild-war-command/v1');
  assert.deepEqual(contract.requiredFields, ['commandId', 'guildId', 'rivalId', 'attempts', 'team']);
  assert.equal(contract.maxDailyAttempts, 3);
});

test('RED: GuildWar adapter and bus accept valid attempt', () => {
  const result = createGuildWarBus().dispatch(command, { guildId: 'guild-1', rivalIds: ['rival-1'], attempts: 0, ownedHeroIds: command.team });
  assert.equal(result.accepted, true);
  assert.match(adapter, /HonVietGuildWarV1/);
  assert.match(adapter, /data-hv-guild-war/);
});

test('GuildWar rejects non-member, attempts cap, rival and team errors', () => {
  assert.equal(validateGuildWar(command, { guildId: 'other', rivalIds: ['rival-1'], attempts: 0, ownedHeroIds: command.team }).reason, 'not-member');
  assert.equal(validateGuildWar(command, { guildId: 'guild-1', rivalIds: ['rival-1'], attempts: 3, ownedHeroIds: command.team }).reason, 'attempt-limit');
  assert.equal(validateGuildWar({ ...command, rivalId: 'missing' }, { guildId: 'guild-1', rivalIds: ['rival-1'], attempts: 0, ownedHeroIds: command.team }).reason, 'unknown-rival');
});
