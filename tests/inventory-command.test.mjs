import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createInventoryCommand, createInventoryCommandBus, validateInventoryCommand } from '../src/combat-domain/index.mjs';

const root = new URL('../', import.meta.url);
const contract = JSON.parse(await readFile(new URL('content/inventory-command-v1.json', root), 'utf8'));
const adapter = await readFile(new URL('scripts/inventory-command-adapter-v1.mjs', root), 'utf8');
const build = await readFile(new URL('scripts/build-static.mjs', root), 'utf8');
const index = await readFile(new URL('index.html', root), 'utf8');
const inventory = { resources: { gold: 200, gems: 10 }, items: { shard_a: 5, shard_b: 2 } };

test('InventoryCommand contract separates validation from legacy persistence', () => {
  assert.deepEqual(contract.commands, ['SpendResource', 'MergeItem']);
  assert.equal(contract.acceptedEvents.SpendResource, 'ResourceSpent');
  assert.equal(contract.ownership.execution, 'legacy-handler');
  assert.equal(contract.ownership.persistence, 'legacy-runtime');
});

test('SpendResource accepts valid cost and returns a typed event without mutation', () => {
  const bus = createInventoryCommandBus();
  const command = createInventoryCommand({ commandId: 'spend-1', type: 'SpendResource', resource: 'gold', amount: 60 });
  const result = bus.dispatch(command, { inventory });
  assert.equal(result.accepted, true);
  assert.equal(result.event.type, 'ResourceSpent');
  assert.equal(result.result.state.resources.gold, 140);
  assert.equal(inventory.resources.gold, 200);
});

test('MergeItem accepts explicit recipe and rejects invalid/insufficient input', () => {
  const bus = createInventoryCommandBus();
  const command = createInventoryCommand({ commandId: 'merge-1', type: 'MergeItem', recipe: { inputs: { shard_a: 3, shard_b: 2 }, output: { itemId: 'shard_c', quantity: 1 } } });
  const result = bus.dispatch(command, { inventory });
  assert.equal(result.accepted, true);
  assert.equal(result.event.type, 'ItemMerged');
  assert.deepEqual(result.result.state.items, { shard_a: 2, shard_c: 1 });
  assert.equal(validateInventoryCommand(createInventoryCommand({ commandId: 'merge-2', type: 'MergeItem', recipe: { inputs: { shard_a: 6 }, output: { itemId: 'x' } } }), { inventory }).reason, 'insufficient-item');
});

test('InventoryCommand rejects unknown resource, overdraft and duplicate command', () => {
  const bus = createInventoryCommandBus();
  assert.equal(validateInventoryCommand(createInventoryCommand({ commandId: 'bad-1', type: 'SpendResource', resource: 'unknown', amount: 1 }), { inventory }).reason, 'unknown-resource');
  assert.equal(validateInventoryCommand(createInventoryCommand({ commandId: 'bad-2', type: 'SpendResource', resource: 'gold', amount: 201 }), { inventory }).reason, 'insufficient-resource');
  const valid = createInventoryCommand({ commandId: 'dup-1', type: 'SpendResource', resource: 'gold', amount: 1 });
  assert.equal(bus.dispatch(valid, { inventory }).accepted, true);
  assert.equal(bus.dispatch(valid, { inventory }).reason, 'duplicate-command');
});

test('Inventory command adapter is build-wired and campaign remains unchanged', () => {
  assert.match(adapter, /HonVietInventoryCommandV1/);
  assert.match(adapter, /SpendResource/);
  assert.match(adapter, /MergeItem/);
  assert.match(adapter, /honviet:inventory-command-request/);
  assert.match(build, /inventory-command-adapter-v1\.mjs/);
  assert.match(index, /P\.campaignStages\[idx\]=stageIndex\+1/);
});
