import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { beginManagedRound, createRoundManager, roundAtLimit } from '../src/combat-domain/round-manager.mjs';
import { completeActionContext, createActionContext, createMoveContext } from '../src/combat-domain/combat-context.mjs';
import { beginAction, beginMove, beginRound, commitAction, createBattleSession } from '../src/combat-domain/battle-session.mjs';

const root = new URL('../', import.meta.url);
const roundContract = JSON.parse(await readFile(new URL('content/round-manager-v1.json', root), 'utf8'));
const contextContract = JSON.parse(await readFile(new URL('content/combat-context-v1.json', root), 'utf8'));
const sessionSource = await readFile(new URL('src/combat-domain/battle-session.mjs', root), 'utf8');
const campaign = await readFile(new URL('index.html', root), 'utf8');

const fighters = {
  allies: [{ id: 'hero', team: 'ally', hp: 100, hpMax: 100 }],
  enemies: [{ id: 'enemy', team: 'enemy', hp: 100, hpMax: 100 }],
};

test('RoundManager contract preserves the campaign 15-round boundary', () => {
  assert.deepEqual(roundContract.phases, ['session', 'round', 'move', 'action', 'result']);
  assert.equal(roundContract.maxRoundsDefault, 15);
  let manager = createRoundManager({ maxRounds: 2 });
  manager = beginManagedRound(manager, 1);
  assert.equal(manager.round, 1);
  assert.equal(roundAtLimit(manager), false);
  manager = beginManagedRound(manager, 2);
  assert.equal(roundAtLimit(manager), true);
  const ended = beginManagedRound(manager, 3);
  assert.equal(ended.phase, 'result');
  assert.equal(ended.outcome.type, 'draw');
});

test('MoveCtx and ActionCtx are immutable lifecycle snapshots', () => {
  assert.deepEqual(contextContract.contexts, ['MoveCtx', 'ActionCtx']);
  const move = createMoveContext({ battleId: 'ctx-1', round: 2, move: 3, actorId: 'hero' });
  const action = createActionContext(move, { actionIndex: 4, actionId: 'a4', kind: 'basic', targetIds: ['enemy'] });
  const result = completeActionContext(action, { resultCount: 1 });
  assert.equal(move.schema, 'hon-viet-move-context/v1');
  assert.equal(move.phase, 'move');
  assert.equal(action.schema, 'hon-viet-action-context/v1');
  assert.equal(action.action, 4);
  assert.equal(result.phase, 'result');
  assert.equal(result.resultCount, 1);
  assert.equal(Object.isFrozen(move), true);
  assert.equal(Object.isFrozen(action), true);
});

test('BattleSession carries MoveCtx, ActionCtx and completed action context', () => {
  let session = beginRound(createBattleSession({ battleId: 'session-1', ...fighters }));
  session = beginMove(session, 'hero');
  assert.equal(session.pending.schema, 'hon-viet-move-context/v1');
  session = beginAction(session, { actionId: 'hero-basic-1', kind: 'basic', targetIds: ['enemy'] });
  assert.equal(session.pending.schema, 'hon-viet-action-context/v1');
  assert.equal(session.pending.action, 1);
  session = commitAction(session, { results: [{ type: 'damage', targetId: 'enemy', amount: 20 }] });
  assert.equal(session.lastActionContext.phase, 'result');
  assert.equal(session.lastActionContext.resultCount, 1);
  assert.equal(session.teams.enemies[0].hp, 80);
});

test('Round/context extraction does not change the existing campaign flow', () => {
  assert.match(sessionSource, /createRoundManager/);
  assert.match(sessionSource, /createMoveContext/);
  assert.match(sessionSource, /createActionContext/);
  assert.match(sessionSource, /completeActionContext/);
  assert.match(campaign, /continuous-mission-card/);
  assert.match(campaign, /P\.campaignStages\[idx\]=stageIndex\+1/);
});
