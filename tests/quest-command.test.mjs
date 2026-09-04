import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createClaimQuestCommand, createQuestCommandBus, validateClaimQuest } from '../src/combat-domain/index.mjs';

const root = new URL('../', import.meta.url);
const contract = JSON.parse(await readFile(new URL('content/quest-command-v1.json', root), 'utf8'));
const adapter = await readFile(new URL('scripts/quest-command-adapter-v1.mjs', root), 'utf8');
const build = await readFile(new URL('scripts/build-static.mjs', root), 'utf8');
const index = await readFile(new URL('index.html', root), 'utf8');
const definitions = [{ id: 'win', goal: 3, pts: 10, reward: { gold: 100 } }];

 test('ClaimQuest contract keeps reward grant and persistence in legacy runtime', () => {
  assert.equal(contract.schema, 'hon-viet-quest-command/v1');
  assert.equal(contract.command, 'ClaimQuest');
  assert.deepEqual(contract.requiredFields, ['commandId', 'questId']);
  assert.equal(contract.ownership.rewardGrant, 'legacy-runtime');
});

test('ready quest returns reward preview and typed QuestRewardClaimed event', () => {
  const bus = createQuestCommandBus();
  const result = bus.dispatch(createClaimQuestCommand({ commandId: 'q1', questId: 'win' }), { quests: [{ id: 'win', progress: 3, claimed: false }], definitions });
  assert.equal(result.accepted, true);
  assert.deepEqual(result.reward, { gold: 100 });
  assert.equal(result.event.type, 'QuestRewardClaimed');
});

test('ClaimQuest rejects unknown, not-ready and already-claimed quest', () => {
  const command = createClaimQuestCommand({ commandId: 'q2', questId: 'win' });
  assert.equal(validateClaimQuest({ ...command, questId: 'missing' }, { quests: [], definitions }).reason, 'unknown-quest');
  assert.equal(validateClaimQuest(command, { quests: [{ id: 'win', progress: 2, claimed: false }], definitions }).reason, 'quest-not-ready');
  assert.equal(validateClaimQuest(command, { quests: [{ id: 'win', progress: 3, claimed: true }], definitions }).reason, 'quest-already-claimed');
});

test('ClaimQuest command dedupes without mutating quest state', () => {
  const bus = createQuestCommandBus();
  const command = createClaimQuestCommand({ commandId: 'q3', questId: 'win' });
  const context = { quests: [{ id: 'win', progress: 3, claimed: false }], definitions };
  assert.equal(bus.dispatch(command, context).accepted, true);
  assert.equal(bus.dispatch(command, context).reason, 'duplicate-command');
  assert.equal(context.quests[0].claimed, false);
});

test('quest adapter hooks before legacy claim and keeps campaign intact', () => {
  assert.match(adapter, /HonVietQuestCommandV1/);
  assert.match(adapter, /data-hv-claim-quest-command/);
  assert.match(adapter, /claimQuest\(q\.id\)/);
  assert.match(build, /quest-command-adapter-v1\.mjs/);
  assert.match(index, /function claimQuest\(id\)/);
  assert.match(index, /P\.campaignStages\[idx\]=stageIndex\+1/);
});
