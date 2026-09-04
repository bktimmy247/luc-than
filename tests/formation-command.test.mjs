import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFormationCommandBus, createSaveFormationCommand, validateSaveFormation } from '../src/combat-domain/index.mjs';

const root = new URL('../', import.meta.url);
const contract = JSON.parse(await readFile(new URL('content/formation-command-v1.json', root), 'utf8'));
const adapter = await readFile(new URL('scripts/formation-command-adapter-v1.mjs', root), 'utf8');
const build = await readFile(new URL('scripts/build-static.mjs', root), 'utf8');
const index = await readFile(new URL('index.html', root), 'utf8');
const roster = Object.fromEntries(Array.from({ length: 6 }, (_, i) => [`hero-${i}`, { owned: true, level: 1, stars: 1 }]));
const formation = { members: Array.from({ length: 6 }, (_, i) => ({ heroId: `hero-${i}`, slot: i, row: i < 3 ? 'front' : 'back' })) };

test('SaveFormation contract keeps validation separate from legacy persistence', () => {
  assert.deepEqual(contract.commands, ['SaveFormation']);
  assert.equal(contract.acceptedEvent, 'honviet:formation-saved');
  assert.equal(contract.uiEventName, 'honviet:save-formation-request');
  assert.equal(contract.ownership.execution, 'legacy-handler');
});

test('valid six-slot formation is accepted with a typed event', () => {
  const bus = createFormationCommandBus();
  const result = bus.dispatch(createSaveFormationCommand({ commandId: 'save-1', formation }), { roster });
  assert.equal(result.accepted, true);
  assert.equal(result.event.type, 'FormationSaved');
  assert.equal(result.formation.members.length, 6);
});

test('incomplete, locked and conflicting formations are rejected', () => {
  const incomplete = createSaveFormationCommand({ commandId: 'save-2', formation: { members: formation.members.slice(0, 5) } });
  assert.equal(validateSaveFormation(incomplete, { roster }).reason, 'formation-incomplete');
  const locked = createSaveFormationCommand({ commandId: 'save-3', formation: { members: formation.members.map(member => member.heroId === 'hero-5' ? { ...member, heroId: 'locked' } : member) } });
  assert.equal(validateSaveFormation(locked, { roster }).reason, 'formation-incomplete');
  const conflict = createSaveFormationCommand({ commandId: 'save-4', formation: { members: formation.members.map(member => ({ ...member, slot: 0 })) } });
  assert.equal(validateSaveFormation(conflict, { roster }).reason, 'formation-invalid');
});

test('duplicate SaveFormation command is rejected before another event', () => {
  const bus = createFormationCommandBus();
  const command = createSaveFormationCommand({ commandId: 'save-5', formation });
  assert.equal(bus.dispatch(command, { roster }).accepted, true);
  assert.equal(bus.dispatch(command, { roster }).reason, 'duplicate-command');
});

test('teamSave adapter is build-wired and preserves the campaign chain', () => {
  assert.match(adapter, /HonVietFormationCommandV1/);
  assert.match(adapter, /data-hv-save-formation-command/);
  assert.match(adapter, /teamSave/);
  assert.match(build, /formation-command-adapter-v1\.mjs/);
  assert.match(index, /P\.campaignStages\[idx\]=stageIndex\+1/);
});
