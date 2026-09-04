import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createCombatCommandBus, createSelectCombatTargetCommand, createUseCombatActionCommand, validateSelectCombatTarget, validateUseCombatAction } from '../src/combat-domain/index.mjs';

const root = new URL('../', import.meta.url);
const contract = JSON.parse(await readFile(new URL('content/combat-command-v1.json', root), 'utf8'));
const adapter = await readFile(new URL('scripts/combat-command-adapter-v1.mjs', root), 'utf8');
const build = await readFile(new URL('scripts/build-static.mjs', root), 'utf8');
const campaign = await readFile(new URL('index.html', root), 'utf8');
const fighters = [
  { id: 'dinh-loi', team: 'ally', hp: 100, hpMax: 100 },
  { id: 'shadow', team: 'enemy', hp: 100, hpMax: 100 },
];

const validContext = { phase: 'move', currentActorId: 'dinh-loi', fighters, legalTargetIds: ['shadow'], canUseAction: () => true };

 test('UseCombatAction command contract separates application validation from legacy execution', () => {
  assert.equal(contract.schema, 'hon-viet-combat-command/v1');
  assert.deepEqual(contract.commands, ['SelectCombatTarget', 'UseCombatAction']);
  assert.deepEqual(contract.actionKinds, ['basic', 'ultimate']);
  assert.equal(contract.manualUiEventName, 'honviet:manual-action-request');
  assert.equal(contract.targetUiEventName, 'honviet:target-selection-request');
  assert.equal(contract.targetAcceptedEvent, 'honviet:target-selected');
  assert.match(contract.commandIdFormat, /manual-action:<action>/);
  assert.equal(contract.ownership.commandValidation, 'application');
  assert.equal(contract.ownership.execution, 'legacy-adapter');
  assert.equal(contract.ownership.damageMath, 'legacy-runtime');
});

test('SelectCombatTarget is accepted before action execution', () => {
  const bus = createCombatCommandBus();
  const command = createSelectCombatTargetCommand({ commandId: 'target-1', battleId: 'b1', actorId: 'dinh-loi', action: 'ultimate', targetId: 'shadow' });
  const context = { ...validContext, targetTeam: 'enemy' };
  const result = bus.dispatch(command, context);
  assert.equal(result.accepted, true);
  assert.equal(result.event.type, 'SelectCombatTargetAccepted');
  assert.equal(result.event.targetId, 'shadow');
  assert.equal(validateSelectCombatTarget({ ...command, targetId: 'dinh-loi' }, context).reason, 'invalid-target');
});

test('valid Basic command is accepted as a typed event', () => {
  const bus = createCombatCommandBus();
  const command = createUseCombatActionCommand({ commandId: 'cmd-1', battleId: 'b1', actorId: 'dinh-loi', targetId: 'shadow' });
  const result = bus.dispatch(command, validContext);
  assert.equal(result.accepted, true);
  assert.equal(result.event.type, 'UseCombatActionAccepted');
  assert.equal(result.event.targetId, 'shadow');
});

test('valid Ultimate command uses the same validation contract', () => {
  const bus = createCombatCommandBus();
  const command = createUseCombatActionCommand({ commandId: 'cmd-ultimate-1', battleId: 'b1', actorId: 'dinh-loi', action: 'ultimate', targetId: 'shadow' });
  const result = bus.dispatch(command, validContext);
  assert.equal(result.accepted, true);
  assert.equal(result.event.action, 'ultimate');
});

test('invalid phase, action, actor and target are rejected before execution', () => {
  const command = createUseCombatActionCommand({ commandId: 'cmd-2', battleId: 'b1', actorId: 'dinh-loi', targetId: 'shadow' });
  assert.equal(validateUseCombatAction(command, { ...validContext, phase: 'result' }).reason, 'invalid-phase');
  assert.equal(validateUseCombatAction({ ...command, action: 'skill' }, validContext).reason, 'unsupported-action');
  assert.equal(validateUseCombatAction({ ...command, actorId: 'missing' }, validContext).reason, 'unknown-actor');
  assert.equal(validateUseCombatAction({ ...command, targetId: 'dinh-loi' }, validContext).reason, 'invalid-target');
  assert.equal(validateUseCombatAction({ ...command, targetId: 'shadow' }, { ...validContext, canUseAction: () => false }).reason, 'action-unavailable');
});

test('duplicate command IDs are rejected without duplicating accepted events', () => {
  const bus = createCombatCommandBus();
  const command = createUseCombatActionCommand({ commandId: 'cmd-3', battleId: 'b1', actorId: 'dinh-loi', targetId: 'shadow' });
  assert.equal(bus.dispatch(command, validContext).accepted, true);
  const duplicate = bus.dispatch(command, validContext);
  assert.equal(duplicate.accepted, false);
  assert.equal(duplicate.reason, 'duplicate-command');
});

test('runtime command adapter is build-wired and campaign remains unchanged', () => {
  assert.match(adapter, /window\.HonVietCombatCommandV1/);
  assert.match(adapter, /dispatchManualAction/);
  assert.match(adapter, /honviet:use-combat-action/);
  assert.match(adapter, /honviet:manual-action-request/);
  assert.match(adapter, /honviet:target-selection-request/);
  assert.match(adapter, /dispatchTargetSelection/);
  assert.match(adapter, /data-hv-command-manual-action/);
  assert.equal(contract.acceptedEvent, 'honviet:combat-command-accepted');
  assert.match(adapter, /acceptedEvent/);
  assert.match(build, /combat-command-adapter-v1\.mjs/);
  assert.match(campaign, /P\.campaignStages\[idx\]=stageIndex\+1/);
});
