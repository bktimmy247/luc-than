import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createPveEncounterCommand, createPveEncounterBus, validatePveEncounter } from '../src/combat-domain/pve-encounter-bus.mjs';

const root = new URL('../', import.meta.url);
const contract = JSON.parse(await readFile(new URL('content/pve-encounter-v1.json', root), 'utf8'));
const adapter = await readFile(new URL('scripts/pve-encounter-adapter-v1.mjs', root), 'utf8');

const command = createPveEncounterCommand({ commandId: 'pve-1', mode: 'tower', stageId: 'tower-3', staminaCost: 5, team: ['hero-a', 'hero-b', 'hero-c', 'hero-d', 'hero-e', 'hero-f'] });

 test('PVE encounter contract covers expedition, tower and world boss preflight', () => {
  assert.equal(contract.schema, 'hon-viet-pve-encounter/v1');
  assert.deepEqual(contract.modes, ['expedition', 'tower', 'worldBoss']);
  assert.deepEqual(contract.requiredFields, ['commandId', 'mode', 'stageId', 'staminaCost', 'team']);
});

test('PVE encounter command accepts a valid six-hero stage request', () => {
  const bus = createPveEncounterBus();
  const result = bus.dispatch(command, { stamina: 10, ownedHeroIds: command.team, unlockedStages: ['tower-3'] });
  assert.equal(result.accepted, true);
  assert.equal(result.event.type, 'PveEncounterAccepted');
});

test('PVE encounter rejects invalid mode/stage/team/stamina', () => {
  assert.equal(validatePveEncounter({ ...command, mode: 'arena' }, { stamina: 10, ownedHeroIds: command.team, unlockedStages: ['tower-3'] }).reason, 'invalid-mode');
  assert.equal(validatePveEncounter({ ...command, stageId: 'locked' }, { stamina: 10, ownedHeroIds: command.team, unlockedStages: ['tower-3'] }).reason, 'stage-locked');
  assert.equal(validatePveEncounter({ ...command, team: command.team.slice(0, 5) }, { stamina: 10, ownedHeroIds: command.team, unlockedStages: ['tower-3'] }).reason, 'invalid-team');
  assert.equal(validatePveEncounter(command, { stamina: 4, ownedHeroIds: command.team, unlockedStages: ['tower-3'] }).reason, 'insufficient-stamina');
});

test('PVE encounter command dedupes without mutating stamina', () => {
  const bus = createPveEncounterBus();
  const context = { stamina: 10, ownedHeroIds: command.team, unlockedStages: ['tower-3'] };
  assert.equal(bus.dispatch(command, context).accepted, true);
  assert.equal(bus.dispatch(command, context).reason, 'duplicate-command');
  assert.equal(context.stamina, 10);
});

test('PVE adapter is readied as a legacy-safe command bridge', () => {
  assert.match(adapter, /HonVietPveEncounterV1/);
  assert.equal(contract.ownership.battleExecution, 'legacy-runtime');
});
