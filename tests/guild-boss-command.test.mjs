import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createGuildBossCommand, createGuildBossBus, validateGuildBoss } from '../src/combat-domain/guild-boss-command-bus.mjs';

const root = new URL('../', import.meta.url);
const contract = JSON.parse(await readFile(new URL('content/guild-boss-command-v1.json', root), 'utf8'));
const adapter = await readFile(new URL('scripts/guild-boss-command-adapter-v1.mjs', root), 'utf8');
const build = await readFile(new URL('scripts/build-static.mjs', root), 'utf8');
const index = await readFile(new URL('index.html', root), 'utf8');
const command = createGuildBossCommand({ commandId: 'boss-1', guildId: 'guild-1', phase: 2, attempts: 0, team: ['hero-a', 'hero-b', 'hero-c', 'hero-d', 'hero-e', 'hero-f'] });

test('GuildBoss contract covers phase, attempts, membership and 6v6 preflight', () => {
  assert.equal(contract.schema, 'hon-viet-guild-boss-command/v1');
  assert.deepEqual(contract.requiredFields, ['commandId', 'guildId', 'phase', 'attempts', 'team']);
  assert.equal(contract.maxDailyAttempts, 2);
  assert.deepEqual(contract.phases, [1, 2, 3]);
});

test('RED: valid GuildBoss command creates an accepted event', () => {
  const result = createGuildBossBus().dispatch(command, { guildId: 'guild-1', attempts: 0, phase: 2, ownedHeroIds: command.team });
  assert.equal(result.accepted, true);
  assert.match(adapter, /HonVietGuildBossV1/);
  assert.match(adapter, /honviet:guild-boss-request/);
  assert.match(adapter, /data-hv-guild-boss/);
  assert.match(build, /guild-boss-command-adapter-v1\.mjs/);
  assert.match(index, /function startGuildBoss\(\)/);
});

test('GuildBoss rejects non-member, attempt cap, invalid phase and team', () => {
  assert.equal(validateGuildBoss(command, { guildId: 'other', attempts: 0, phase: 2, ownedHeroIds: command.team }).reason, 'not-member');
  assert.equal(validateGuildBoss(command, { guildId: 'guild-1', attempts: 2, phase: 2, ownedHeroIds: command.team }).reason, 'attempt-limit');
  assert.equal(validateGuildBoss({ ...command, phase: 4 }, { guildId: 'guild-1', attempts: 0, phase: 2, ownedHeroIds: command.team }).reason, 'invalid-phase');
  assert.equal(validateGuildBoss({ ...command, team: command.team.slice(0, 5) }, { guildId: 'guild-1', attempts: 0, phase: 2, ownedHeroIds: command.team }).reason, 'invalid-team');
});
