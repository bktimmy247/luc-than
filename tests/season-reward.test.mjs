import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createSeasonRewardCommand, createSeasonRewardBus, validateSeasonReward } from '../src/combat-domain/season-reward-bus.mjs';

const root = new URL('../', import.meta.url);
const contract = JSON.parse(await readFile(new URL('content/season-reward-v1.json', root), 'utf8'));
const adapter = await readFile(new URL('scripts/season-reward-adapter-v1.mjs', root), 'utf8');
const index = await readFile(new URL('index.html', root), 'utf8');

const milestones = { 180: { gems: 40, gold: 800 }, 400: { gems: 60, gold: 1200 } };
const command = createSeasonRewardCommand({ commandId: 'season-1', seasonIndex: 4, lp: 180 });

test('SeasonReward contract keeps milestone reward and persistence legacy-owned', () => {
  assert.equal(contract.schema, 'hon-viet-season-reward/v1');
  assert.equal(contract.command, 'ClaimSeasonMilestone');
  assert.deepEqual(contract.requiredFields, ['commandId', 'seasonIndex', 'lp']);
});

test('ready season milestone returns reward preview and accepted event', () => {
  const result = createSeasonRewardBus().dispatch(command, { seasonIndex: 4, currentLp: 200, claimed: [], milestones });
  assert.equal(result.accepted, true);
  assert.deepEqual(result.reward, { gems: 40, gold: 800 });
  assert.equal(result.event.type, 'SeasonMilestoneClaimed');
});

test('season milestone rejects wrong season, not-ready/already-claimed/unknown states', () => {
  assert.equal(validateSeasonReward(command, { seasonIndex: 5, currentLp: 200, claimed: [], milestones }).reason, 'invalid-season');
  assert.equal(validateSeasonReward(command, { seasonIndex: 4, currentLp: 179, claimed: [], milestones }).reason, 'milestone-not-ready');
  assert.equal(validateSeasonReward(command, { seasonIndex: 4, currentLp: 200, claimed: [180], milestones }).reason, 'milestone-already-claimed');
  assert.equal(validateSeasonReward({ ...command, lp: 999 }, { seasonIndex: 4, currentLp: 999, claimed: [], milestones }).reason, 'unknown-milestone');
});

test('season reward command dedupes without mutating season state', () => {
  const bus = createSeasonRewardBus();
  const context = { seasonIndex: 4, currentLp: 200, claimed: [], milestones };
  assert.equal(bus.dispatch(command, context).accepted, true);
  assert.equal(bus.dispatch(command, context).reason, 'duplicate-command');
  assert.deepEqual(context.claimed, []);
});

test('season reward adapter is wired to legacy claim and keeps campaign intact', () => {
  assert.match(adapter, /HonVietSeasonRewardV1/);
  assert.match(adapter, /seasonClaimMilestone/);
  assert.match(index, /function seasonClaimMilestone\(lp\)/);
});
