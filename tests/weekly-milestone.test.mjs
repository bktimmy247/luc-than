import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createClaimWeeklyMilestoneCommand, createWeeklyMilestoneCommandBus, validateClaimWeeklyMilestone } from '../src/combat-domain/index.mjs';

const root = new URL('../', import.meta.url);
const contract = JSON.parse(await readFile(new URL('content/weekly-milestone-command-v1.json', root), 'utf8'));
const adapter = await readFile(new URL('scripts/weekly-milestone-adapter-v1.mjs', root), 'utf8');
const build = await readFile(new URL('scripts/build-static.mjs', root), 'utf8');
const index = await readFile(new URL('index.html', root), 'utf8');
const milestones = [{ p: 25, reward: { gold: 500 } }, { p: 50, reward: { gems: 40 } }];

test('ClaimWeeklyMilestone contract separates validation from legacy weekly mutation', () => {
  assert.equal(contract.schema, 'hon-viet-weekly-milestone-command/v1');
  assert.equal(contract.command, 'ClaimWeeklyMilestone');
  assert.deepEqual(contract.requiredFields, ['commandId', 'weekIndex', 'points']);
  assert.equal(contract.ownership.rewardGrant, 'legacy-runtime');
});

test('ready weekly milestone returns reward preview and typed event', () => {
  const bus = createWeeklyMilestoneCommandBus();
  const result = bus.dispatch(createClaimWeeklyMilestoneCommand({ commandId: 'w1', weekIndex: 3000, points: 25 }), { weekIndex: 3000, currentPoints: 25, claimed: [], milestones });
  assert.equal(result.accepted, true);
  assert.deepEqual(result.reward, { gold: 500 });
  assert.equal(result.event.type, 'WeeklyMilestoneClaimed');
});

test('weekly milestone rejects wrong week, unknown/not-ready/already-claimed states', () => {
  const command = createClaimWeeklyMilestoneCommand({ commandId: 'w2', weekIndex: 3000, points: 25 });
  assert.equal(validateClaimWeeklyMilestone({ ...command, weekIndex: 3001 }, { weekIndex: 3000, currentPoints: 99, claimed: [], milestones }).reason, 'invalid-week');
  assert.equal(validateClaimWeeklyMilestone({ ...command, points: 99 }, { weekIndex: 3000, currentPoints: 99, claimed: [], milestones }).reason, 'unknown-milestone');
  assert.equal(validateClaimWeeklyMilestone(command, { weekIndex: 3000, currentPoints: 24, claimed: [], milestones }).reason, 'milestone-not-ready');
  assert.equal(validateClaimWeeklyMilestone(command, { weekIndex: 3000, currentPoints: 25, claimed: [25], milestones }).reason, 'milestone-already-claimed');
});

test('weekly milestone command dedupes without mutating weekly state', () => {
  const bus = createWeeklyMilestoneCommandBus();
  const command = createClaimWeeklyMilestoneCommand({ commandId: 'w3', weekIndex: 3000, points: 50 });
  const context = { weekIndex: 3000, currentPoints: 50, claimed: [], milestones };
  assert.equal(bus.dispatch(command, context).accepted, true);
  assert.equal(bus.dispatch(command, context).reason, 'duplicate-command');
  assert.deepEqual(context.claimed, []);
});

test('weekly adapter hooks before legacy claim and preserves campaign', () => {
  assert.match(adapter, /HonVietWeeklyMilestoneV1/);
  assert.match(adapter, /data-hv-weekly-milestone/);
  assert.match(adapter, /honviet:weekly-milestone-request/);
  assert.match(adapter, /claimWeeklyMilestone/);
  assert.match(build, /weekly-milestone-adapter-v1\.mjs/);
  assert.match(index, /function claimWeeklyMilestone\(p\)/);
  assert.match(index, /P\.campaignStages\[idx\]=stageIndex\+1/);
});
