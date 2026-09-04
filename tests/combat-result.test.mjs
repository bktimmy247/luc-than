import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { applyCombatResult, outcomeFromTeams, reduceCombatResults, validateCombatResult } from '../src/combat-domain/index.mjs';

const root = new URL('../', import.meta.url);
const contract = JSON.parse(await readFile(new URL('content/combat-result-v1.json', root), 'utf8'));
const session = await readFile(new URL('src/combat-domain/battle-session.mjs', root), 'utf8');
const campaign = await readFile(new URL('index.html', root), 'utf8');

const teams = {
  allies: [{ id: 'hero', team: 'ally', hp: 50, hpMax: 100, statuses: [] }],
  enemies: [{ id: 'enemy', team: 'enemy', hp: 80, hpMax: 80, statuses: [] }],
};

test('CombatResult contract owns normalization/application while legacy owns calculation', () => {
  assert.deepEqual(contract.types, ['damage', 'heal', 'status', 'death']);
  assert.equal(contract.ownership.calculation, 'legacy-runtime');
  assert.equal(contract.ownership.application, 'CombatResult');
  assert.equal(contract.ownership.renderer, 'legacy-runtime');
});

test('CombatResult validates required type/target/amount/status fields', () => {
  assert.equal(validateCombatResult({ type: 'damage', targetId: 'enemy', amount: 10 }).valid, true);
  assert.equal(validateCombatResult({ type: 'damage', targetId: 'enemy' }).valid, false);
  assert.equal(validateCombatResult({ type: 'status', targetId: 'enemy', status: { type: 'stun' } }).valid, true);
  assert.equal(validateCombatResult({ type: 'status', targetId: 'enemy' }).valid, false);
});

test('CombatResult reducer applies damage/heal/status/death immutably and aggregates totals', () => {
  const input = structuredClone(teams);
  const reduced = reduceCombatResults(input, [
    { type: 'damage', targetId: 'enemy', amount: 30 },
    { type: 'heal', targetId: 'hero', amount: 20 },
    { type: 'status', targetId: 'enemy', status: { type: 'stun', turns: 1, power: 1 } },
    { type: 'death', targetId: 'enemy' },
  ]);
  assert.equal(input.enemies[0].hp, 80);
  assert.equal(reduced.teams.enemies[0].hp, 0);
  assert.equal(reduced.teams.enemies[0].dead, true);
  assert.equal(reduced.teams.allies[0].hp, 70);
  assert.equal(reduced.teams.enemies[0].statuses[0].type, 'stun');
  assert.deepEqual(reduced.totals, { damage: 30, healing: 20 });
  assert.deepEqual(reduced.defeatedIds, ['enemy']);
});

test('CombatResult reports unknown targets without silently mutating teams', () => {
  const reduced = reduceCombatResults(teams, [{ type: 'damage', targetId: 'missing', amount: 4 }]);
  assert.deepEqual(reduced.unknownTargets, ['missing']);
  assert.equal(reduced.applied.length, 0);
});

test('BattleSession delegates result application and outcome to CombatResult', () => {
  assert.match(session, /normalizeCombatResult/);
  assert.match(session, /reduceCombatResults/);
  assert.match(session, /outcomeFromTeams/);
  assert.deepEqual(outcomeFromTeams({ allies: [], enemies: [{ hp: 1 }] }), { type: 'defeat', reason: 'allies_defeated' });
  assert.deepEqual(outcomeFromTeams({ allies: [{ hp: 1 }], enemies: [] }), { type: 'victory', reason: 'enemies_defeated' });
});

test('Campaign flow remains unchanged while CombatResult is extracted', () => {
  assert.match(campaign, /continuous-mission-card/);
  assert.match(campaign, /P\.campaignStages\[idx\]=stageIndex\+1/);
  assert.match(campaign, /endChapter\(\{referenceLoop:true,autoContinue:true\}\)/);
});
