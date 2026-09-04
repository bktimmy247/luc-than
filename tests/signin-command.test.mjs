import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createDailySignInCommand, createSignInCommandBus, validateDailySignIn } from '../src/combat-domain/index.mjs';

const root = new URL('../', import.meta.url);
const contract = JSON.parse(await readFile(new URL('content/signin-command-v1.json', root), 'utf8'));
const adapter = await readFile(new URL('scripts/signin-command-adapter-v1.mjs', root), 'utf8');
const build = await readFile(new URL('scripts/build-static.mjs', root), 'utf8');
const index = await readFile(new URL('index.html', root), 'utf8');

const command = createDailySignInCommand({ commandId: 'signin:2026-09-04', day: '2026-09-04', reward: { gold: 120, label: '🪙 120' } });

test('DailySignIn contract keeps reward/streak/persistence in legacy runtime', () => {
  assert.equal(contract.schema, 'hon-viet-signin-command/v1');
  assert.equal(contract.command, 'DailySignIn');
  assert.deepEqual(contract.requiredFields, ['commandId', 'day', 'reward']);
  assert.equal(contract.ownership.rewardAndStreak, 'legacy-runtime');
});

test('valid sign-in returns next day/streak and typed accepted event', () => {
  const bus = createSignInCommandBus();
  const result = bus.dispatch(command, { day: '2026-09-04', claimedDay: -1, signInDay: 3, streak: 2 });
  assert.equal(result.accepted, true);
  assert.equal(result.nextSignInDay, 4);
  assert.equal(result.nextStreak, 3);
  assert.equal(result.event.type, 'DailySignInAccepted');
});

test('DailySignIn rejects wrong day, already claimed and missing reward', () => {
  assert.equal(validateDailySignIn(command, { day: '2026-09-05', claimedDay: -1 }).reason, 'invalid-day');
  assert.equal(validateDailySignIn(command, { day: '2026-09-04', claimedDay: '2026-09-04' }).reason, 'already-claimed');
  assert.equal(validateDailySignIn({ ...command, reward: null }, { day: '2026-09-04', claimedDay: -1 }).reason, 'missing-reward');
});

test('DailySignIn command dedupes without changing sign-in state', () => {
  const bus = createSignInCommandBus();
  const context = { day: '2026-09-04', claimedDay: -1, signInDay: 3, streak: 2 };
  assert.equal(bus.dispatch(command, context).accepted, true);
  assert.equal(bus.dispatch(command, context).reason, 'duplicate-command');
  assert.equal(context.signInDay, 3);
});

test('sign-in adapter hooks before legacy claim and preserves campaign', () => {
  assert.match(adapter, /HonVietSignInCommandV1/);
  assert.match(adapter, /data-hv-signin-command/);
  assert.match(adapter, /honviet:signin-command-request/);
  assert.match(adapter, /claimSignIn\(\)/);
  assert.match(build, /signin-command-adapter-v1\.mjs/);
  assert.match(index, /function claimSignIn\(\)/);
  assert.match(index, /P\.campaignStages\[idx\]=stageIndex\+1/);
});
