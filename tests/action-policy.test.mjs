import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chooseAction, decisionSnapshot, selectPolicyTarget } from '../src/combat-domain/index.mjs';

const root = new URL('../', import.meta.url);
const contract = JSON.parse(await readFile(new URL('content/action-policy-v1.json', root), 'utf8'));
const adapter = await readFile(new URL('scripts/action-policy-adapter-v1.mjs', root), 'utf8');
const build = await readFile(new URL('scripts/build-static.mjs', root), 'utf8');
const campaign = await readFile(new URL('index.html', root), 'utf8');
const actor = { id: 'hero', slot: 2, team: 'ally', energy: 60, hp: 100, hpMax: 100 };
const enemies = [{ id: 'near', slot: 1, team: 'enemy', hp: 80, hpMax: 100, energy: 10 }, { id: 'weak', slot: 4, team: 'enemy', hp: 20, hpMax: 100, energy: 0 }];

test('ActionPolicy contract locks action costs and decision ownership', () => {
  assert.deepEqual(contract.actions, ['basic', 'skill', 'ultimate']);
  assert.deepEqual(contract.costs, { basic: 0, skill: 25, ultimate: 60 });
  assert.equal(contract.targeting, 'TargetSelector');
  assert.equal(contract.ownership.execution, 'legacy-runtime');
});

test('ActionPolicy prefers Ultimate when ready and falls back deterministically', () => {
  const ultimate = chooseAction(actor, { allies: [actor], enemies, cooldownReady: () => true, randomValue: 0.9 });
  assert.equal(ultimate.valid, true);
  assert.equal(ultimate.plan.action, 'ultimate');
  assert.equal(ultimate.plan.targetId, 'near');
  const basic = chooseAction({ ...actor, energy: 0 }, { allies: [actor], enemies, cooldownReady: () => true, randomValue: 0.9 });
  assert.equal(basic.plan.action, 'basic');
  assert.equal(basic.reason, 'fallback-basic');
});

test('ActionPolicy respects cooldown and target priorities', () => {
  const skill = chooseAction({ ...actor, energy: 30 }, { allies: [actor], enemies, priority: 'weakest', cooldownReady: (key) => key !== 'ultimate', randomValue: 0.9 });
  assert.equal(skill.plan.action, 'skill');
  assert.equal(skill.plan.targetId, 'weak');
  assert.equal(selectPolicyTarget(actor, enemies, 'backline').id, 'weak');
  assert.equal(selectPolicyTarget(actor, enemies, 'rage').id, 'near');
});

test('ActionPolicy reports no-target and snapshots without mutation', () => {
  const decision = chooseAction(actor, { allies: [actor], enemies: [], cooldownReady: () => true });
  assert.equal(decision.valid, false);
  assert.equal(decision.reason, 'no-target');
  const snapshot = decisionSnapshot(decision);
  assert.deepEqual(snapshot, decision);
  assert.notEqual(snapshot, decision);
});

test('ActionPolicy adapter is build-wired and campaign stays unchanged', () => {
  assert.match(adapter, /HonVietActionPolicyV1/);
  assert.match(adapter, /chooseAction/);
  assert.match(build, /action-policy-adapter-v1\.mjs/);
  assert.match(campaign, /P\.campaignStages\[idx\]=stageIndex\+1/);
});
