import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createClaimGuildMissionCommand, createGuildMissionCommandBus, validateClaimGuildMission } from '../src/combat-domain/index.mjs';

const root = new URL('../', import.meta.url);
const contract = JSON.parse(await readFile(new URL('content/guild-mission-command-v1.json', root), 'utf8'));
const adapter = await readFile(new URL('scripts/guild-mission-adapter-v1.mjs', root), 'utf8');
const build = await readFile(new URL('scripts/build-static.mjs', root), 'utf8');
const index = await readFile(new URL('index.html', root), 'utf8');
const definitions = [{ id: 'battle', name: 'Cùng Xuất Trận', goal: 5, reward: 25 }];
const context = { guildId: 'guild-1', missions: { battle: { progress: 5, claimed: false } }, definitions };

test('ClaimGuildMission contract keeps reward/progress persistence in legacy runtime', () => {
  assert.equal(contract.schema, 'hon-viet-guild-mission-command/v1');
  assert.equal(contract.command, 'ClaimGuildMission');
  assert.deepEqual(contract.requiredFields, ['commandId', 'guildId', 'missionId']);
  assert.match(contract.rewardMapping, /guildPoints/);
  assert.equal(contract.ownership.rewardGrant, 'legacy-runtime');
});

test('ready guild mission returns points/gold preview and typed event', () => {
  const bus = createGuildMissionCommandBus();
  const result = bus.dispatch(createClaimGuildMissionCommand({ commandId: 'gm1', guildId: 'guild-1', missionId: 'battle' }), context);
  assert.equal(result.accepted, true);
  assert.deepEqual(result.reward, { guildPoints: 25, gold: 100 });
  assert.equal(result.event.type, 'GuildMissionClaimed');
});

test('guild mission rejects not-member/unknown/not-ready/already-claimed states', () => {
  const command = createClaimGuildMissionCommand({ commandId: 'gm2', guildId: 'guild-1', missionId: 'battle' });
  assert.equal(validateClaimGuildMission({ ...command, guildId: 'other' }, context).reason, 'not-member');
  assert.equal(validateClaimGuildMission({ ...command, missionId: 'missing' }, context).reason, 'unknown-mission');
  assert.equal(validateClaimGuildMission(command, { ...context, missions: { battle: { progress: 4, claimed: false } } }).reason, 'mission-not-ready');
  assert.equal(validateClaimGuildMission(command, { ...context, missions: { battle: { progress: 5, claimed: true } } }).reason, 'mission-already-claimed');
});

test('guild mission command dedupes without mutating mission state', () => {
  const bus = createGuildMissionCommandBus();
  const command = createClaimGuildMissionCommand({ commandId: 'gm3', guildId: 'guild-1', missionId: 'battle' });
  assert.equal(bus.dispatch(command, context).accepted, true);
  assert.equal(bus.dispatch(command, context).reason, 'duplicate-command');
  assert.equal(context.missions.battle.claimed, false);
});

test('guild mission adapter hooks before legacy claim and preserves campaign', () => {
  assert.match(adapter, /HonVietGuildMissionV1/);
  assert.match(adapter, /data-hv-guild-mission/);
  assert.match(adapter, /honviet:guild-mission-request/);
  assert.match(adapter, /guildClaimMission/);
  assert.match(build, /guild-mission-adapter-v1\.mjs/);
  assert.match(index, /function guildClaimMission\(id\)/);
  assert.match(index, /P\.campaignStages\[idx\]=stageIndex\+1/);
});
