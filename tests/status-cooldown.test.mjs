import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { addStatus, applyStatus, hasStatus, tickStatuses } from '../src/combat-domain/index.mjs';
import { armCooldown, cooldownReady, cooldownRemaining, createCooldownState, resetCooldowns, tickCooldowns } from '../src/combat-domain/index.mjs';

const root = new URL('../', import.meta.url);
const statusContract = JSON.parse(await readFile(new URL('content/status-system-v1.json', root), 'utf8'));
const cooldownContract = JSON.parse(await readFile(new URL('content/cooldown-system-v1.json', root), 'utf8'));
const adapter = await readFile(new URL('scripts/status-cooldown-adapter-v1.mjs', root), 'utf8');
const build = await readFile(new URL('scripts/build-static.mjs', root), 'utf8');
const campaign = await readFile(new URL('index.html', root), 'utf8');

test('StatusSystem applies, refreshes and stacks explicit status state', () => {
  let fighter = { id: 'dinh-loi', statuses: [] };
  fighter = applyStatus(fighter, { type: 'shield', power: 20, turns: 2, stacks: 1, sourceId: 'dinh-loi' });
  fighter = addStatus(fighter, { type: 'shield', power: 12, turns: 1, stacks: 2 });
  assert.equal(hasStatus(fighter, 'shield'), true);
  assert.deepEqual(fighter.statuses[0], { type: 'shield', polarity: 'beneficial', power: 20, turns: 2, stacks: 2, sourceId: 'dinh-loi' });
});

test('StatusSystem ticks effects and expires without mutating input', () => {
  const input = { id: 'shadow', hp: 100, statuses: [{ type: 'regen', power: 8, turns: 1 }, { type: 'burn', power: 12, turns: 2 }, { type: 'stun', turns: 1 }] };
  const result = tickStatuses(input);
  assert.equal(input.statuses.length, 3);
  assert.equal(result.fighter.statuses.length, 1);
  assert.deepEqual(result.events.map((event) => event.type), ['heal', 'expired', 'damage', 'control', 'expired']);
  assert.equal(result.events.find((event) => event.type === 'damage').amount, 12);
});

test('CooldownSystem uses action-index readiness and supports reset', () => {
  let state = createCooldownState();
  state = armCooldown(state, 'dinh-loi.skill1', 4, 3);
  assert.equal(cooldownReady(state, 'dinh-loi.skill1', 6), false);
  assert.equal(cooldownReady(state, 'dinh-loi.skill1', 7), true);
  assert.equal(cooldownRemaining(state, 'dinh-loi.skill1', 5), 2);
  assert.deepEqual(tickCooldowns(state, 7).readyAt, {});
  assert.deepEqual(resetCooldowns(state).readyAt, {});
});

test('contracts and runtime adapter expose status/cooldown systems without changing campaign', () => {
  assert.deepEqual(statusContract.operations, ['apply', 'refresh', 'stack', 'tick', 'expire', 'remove']);
  assert.equal(cooldownContract.clock, 'action-index');
  assert.match(adapter, /HonVietStatusCooldownV1/);
  assert.match(adapter, /applyStatus/);
  assert.match(adapter, /armCooldown/);
  assert.match(build, /status-cooldown-adapter-v1\.mjs/);
  assert.match(campaign, /P\.campaignStages\[idx\]=stageIndex\+1/);
});
