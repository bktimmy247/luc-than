import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createActivityMilestoneCommandBus, createClaimActivityMilestoneCommand, validateClaimActivityMilestone } from '../src/combat-domain/index.mjs';

const root = new URL('../', import.meta.url);
const contract = JSON.parse(await readFile(new URL('content/activity-milestone-command-v1.json', root), 'utf8'));
const adapter = await readFile(new URL('scripts/activity-milestone-adapter-v1.mjs', root), 'utf8');
const build = await readFile(new URL('scripts/build-static.mjs', root), 'utf8');
const index = await readFile(new URL('index.html', root), 'utf8');
const milestones = [{ p: 20, reward: { gold: 300 } }, { p: 50, reward: { gems: 20 } }];

 test('ClaimActivityMilestone contract separates validation from legacy reward mutation', () => {
  assert.equal(contract.schema, 'hon-viet-activity-milestone-command/v1');
  assert.equal(contract.command, 'ClaimActivityMilestone');
  assert.deepEqual(contract.requiredFields, ['commandId', 'points']);
  assert.equal(contract.ownership.rewardGrant, 'legacy-runtime');
});

test('ready activity milestone returns reward preview and typed event', () => {
  const bus = createActivityMilestoneCommandBus();
  const result = bus.dispatch(createClaimActivityMilestoneCommand({ commandId: 'act-1', points: 20 }), { currentPoints: 25, claimed: [], milestones });
  assert.equal(result.accepted, true);
  assert.deepEqual(result.reward, { gold: 300 });
  assert.equal(result.event.type, 'ActivityMilestoneClaimed');
});

test('milestone rejects unknown, not-ready and already-claimed states', () => {
  const command = createClaimActivityMilestoneCommand({ commandId: 'act-2', points: 20 });
  assert.equal(validateClaimActivityMilestone({ ...command, points: 99 }, { currentPoints: 100, claimed: [], milestones }).reason, 'unknown-milestone');
  assert.equal(validateClaimActivityMilestone(command, { currentPoints: 19, claimed: [], milestones }).reason, 'milestone-not-ready');
  assert.equal(validateClaimActivityMilestone(command, { currentPoints: 20, claimed: [20], milestones }).reason, 'milestone-already-claimed');
});

test('milestone command dedupes without mutating points or claimed state', () => {
  const bus = createActivityMilestoneCommandBus();
  const command = createClaimActivityMilestoneCommand({ commandId: 'act-dup', points: 50 });
  const context = { currentPoints: 50, claimed: [], milestones };
  assert.equal(bus.dispatch(command, context).accepted, true);
  assert.equal(bus.dispatch(command, context).reason, 'duplicate-command');
  assert.deepEqual(context.claimed, []);
});

test('activity adapter hooks before legacy claim and preserves campaign', () => {
  assert.match(adapter, /HonVietActivityMilestoneV1/);
  assert.match(adapter, /data-hv-activity-milestone/);
  assert.match(adapter, /honviet:activity-milestone-request/);
  assert.match(adapter, /claimActMilestone/);
  assert.match(build, /activity-milestone-adapter-v1\.mjs/);
  assert.match(index, /function claimActMilestone\(p\)/);
  assert.match(index, /P\.campaignStages\[idx\]=stageIndex\+1/);
});
