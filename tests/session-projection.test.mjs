import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { projectBattleSession, projectionHealthy } from '../src/combat-domain/index.mjs';

const root = new URL('../', import.meta.url);
const adapter = await readFile(new URL('scripts/combat-domain-lifecycle-v1.mjs', root), 'utf8');
const domainContract = JSON.parse(await readFile(new URL('content/combat-domain-v1.json', root), 'utf8'));
const campaign = await readFile(new URL('index.html', root), 'utf8');

const valid = [
  { battleId: 'p1', type: 'session_start', sequence: 0, seq: 1 },
  { battleId: 'p1', type: 'round_start', round: 1, sequence: 1, seq: 2 },
  { battleId: 'p1', type: 'move_start', round: 1, move: 1, actorId: 'dinh-loi', sequence: 1, seq: 3 },
  { battleId: 'p1', type: 'action_start', round: 1, move: 1, action: 1, actorId: 'dinh-loi', actionKind: 'basic', sequence: 1, seq: 4 },
  { battleId: 'p1', type: 'action_result', round: 1, move: 1, action: 1, resultType: 'damage', amount: 40, sequence: 1, seq: 5 },
  { battleId: 'p1', type: 'outcome', outcome: 'victory', reason: 'enemy-wiped', sequence: 2, seq: 6 },
];

test('SessionProjection follows the domain phase contract', () => {
  const projection = projectBattleSession(valid);
  assert.equal(projection.schema, 'hon-viet-session-projection/v1');
  assert.equal(projection.phase, 'result');
  assert.equal(projection.round, 1);
  assert.equal(projection.move, 1);
  assert.equal(projection.action, 1);
  assert.equal(projection.resultCount, 1);
  assert.equal(projection.outcome, 'victory');
  assert.equal(projectionHealthy(projection), true);
});

test('SessionProjection records invalid ordering instead of silently repairing it', () => {
  const projection = projectBattleSession([
    { battleId: 'bad', type: 'action_start', action: 1, sequence: 1, seq: 1 },
    { battleId: 'bad', type: 'session_start', sequence: 0, seq: 2 },
  ]);
  assert.equal(projectionHealthy(projection), false);
  assert.ok(projection.violations.some((violation) => violation.code === 'invalid-transition'));
});

test('SessionProjection handles defeat and duplicate lifecycle events', () => {
  const defeat = valid.map((event) => ({ ...event, battleId: 'p2' })).filter((event) => event.type !== 'outcome');
  defeat.push({ battleId: 'p2', type: 'outcome', outcome: 'defeat', reason: 'party-wiped', sequence: 2, seq: 6 });
  defeat.push({ ...defeat.at(-1) });
  const projection = projectBattleSession(defeat);
  assert.equal(projection.outcome, 'defeat');
  assert.equal(projection.eventCount, 6);
  assert.equal(projection.violations.length, 0);
});

test('runtime exposes SessionProjection and keeps the campaign chain intact', () => {
  assert.match(domainContract.readModels.join(','), /SessionProjection/);
  assert.match(adapter, /session\(\)/);
  assert.match(adapter, /hon-viet-session-projection\/v1/);
  assert.match(campaign, /continuous-mission-card/);
  assert.match(campaign, /P\.campaignStages\[idx\]=stageIndex\+1/);
});
