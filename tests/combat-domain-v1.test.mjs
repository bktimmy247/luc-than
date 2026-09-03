import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  armCooldown,
  beginMove,
  beginRound,
  cooldownReady,
  createBattleSession,
  hasStatus,
  resolveDomainAction,
  selectTargets,
} from '../src/combat-domain/index.mjs';

const root = new URL('../', import.meta.url);
const domainContract = JSON.parse(await readFile(new URL('content/combat-domain-v1.json', root), 'utf8'));
const bridgeContract = JSON.parse(await readFile(new URL('content/legacy-combat-bridge-v1.json', root), 'utf8'));
const campaign = await readFile(new URL('index.html', root), 'utf8');
const build = await readFile(new URL('scripts/build-static.mjs', root), 'utf8');
const adapter = await readFile(new URL('scripts/combat-domain-adapter-v1.mjs', root), 'utf8');

const fighters = {
  allies: [
    { id: 'dinh-loi', team: 'ally', hp: 80, hpMax: 100 },
    { id: 'thay-mo', team: 'ally', hp: 35, hpMax: 100 },
  ],
  enemies: [{ id: 'shadow', team: 'enemy', hp: 60, hpMax: 100 }],
};

test('Combat Domain v1 exposes the planned ownership boundaries', () => {
  assert.deepEqual(domainContract.phases, ['session', 'round', 'move', 'action', 'result']);
  assert.equal(domainContract.invariants.logicOwner, 'domain');
  assert.equal(domainContract.invariants.targetSelectionOwner, 'domain');
  assert.equal(domainContract.invariants.damageMathAndTurnClock, 'preserve-existing');
});

test('legacy bridge contract owns one Basic action and a stable dedupe key', () => {
  assert.equal(bridgeContract.schema, 'hon-viet-legacy-combat-bridge/v1');
  assert.equal(bridgeContract.eventName, 'honviet:legacy-action');
  assert.deepEqual(bridgeContract.dedupeKey, ['battleId', 'action']);
  assert.deepEqual(bridgeContract.requiredFields, ['battleId', 'round', 'move', 'action', 'actorId', 'targetIds', 'results']);
  assert.match(adapter, /seen\.has\(key\)/);
  assert.match(adapter, /state\.__hvDomainBasicActions/);
});

test('BattleSession → Round → Move → Action → CombatResult → Outcome is pure and replayable', () => {
  let session = createBattleSession({ battleId: 'domain-test', ...fighters });
  session = beginRound(session);
  session = beginMove(session, 'dinh-loi');
  const resolved = resolveDomainAction(session, {
    actionId: 'dinh-loi-basic-1',
    kind: 'basic',
    skillId: 'dinh-loi.basic',
    targetRule: { type: 'singleEnemy' },
    results: [{ type: 'damage', amount: 80 }],
  });
  assert.equal(resolved.targets[0].id, 'shadow');
  assert.equal(resolved.session.outcome.type, 'victory');
  assert.equal(resolved.session.teams.enemies[0].hp, 0);
  assert.equal(resolved.session.results[0].schema, 'hon-viet-combat-result/v1');
  assert.equal(resolved.session.replay.events[0].type, 'action');
  assert.equal(resolved.session.replay.events[0].results[0].targetId, 'shadow');
});

test('TargetSelector chooses the lowest-health ally without UI coupling', () => {
  const actor = fighters.allies[0];
  const target = selectTargets({ type: 'lowestHealthAlly', includeCaster: true }, { actor, fighters: [...fighters.allies, ...fighters.enemies] });
  assert.deepEqual(target.map((fighter) => fighter.id), ['thay-mo']);
});

test('StatusSystem and CooldownSystem remain explicit domain helpers', () => {
  let session = beginMove(beginRound(createBattleSession({ battleId: 'status-test', ...fighters })), 'dinh-loi');
  const resolved = resolveDomainAction(session, {
    actionId: 'shield-1',
    kind: 'skill',
    skillId: 'dinh-loi.skill1',
    targetRule: { type: 'lowestHealthAlly', includeCaster: true },
    cooldownKey: 'dinh-loi.skill1',
    cooldownActions: 3,
    results: [{ type: 'status', status: { type: 'shield', power: 20, untilRound: 3 } }],
  });
  assert.equal(resolved.targets[0].id, 'thay-mo');
  assert.equal(hasStatus(resolved.session.teams.allies[1], 'shield'), true);
  assert.equal(cooldownReady(resolved.session.cooldowns, 'dinh-loi.skill1', resolved.session.action), false);
  assert.equal(cooldownReady(armCooldown({}, 'skill', 0, 2), 'skill', 2), true);
});

test('legacy campaign flow remains protected while the adapter is added', () => {
  assert.match(campaign, /continuous-mission-card/);
  assert.match(campaign, /P\.campaignStages\[idx\]=stageIndex\+1/);
  assert.match(build, /combat-domain-adapter-v1\.mjs/);
  assert.match(adapter, /legacy-combat-bridge-v1\.json/);
  assert.match(adapter, /window\.HonVietCombatDomainV1/);
  assert.match(adapter, /honviet:legacy-action/);
  assert.match(adapter, /data-hv-domain-basic-bridge/);
});
