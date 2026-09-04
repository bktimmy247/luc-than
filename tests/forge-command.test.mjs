import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createCraftItemCommand, createForgeCommandBus, validateCraftItem } from '../src/combat-domain/forge-command-bus.mjs';

const root = new URL('../', import.meta.url);
const contract = JSON.parse(await readFile(new URL('content/forge-command-v1.json', root), 'utf8'));
const adapter = await readFile(new URL('scripts/forge-command-adapter-v1.mjs', root), 'utf8');
const build = await readFile(new URL('scripts/build-static.mjs', root), 'utf8');
const index = await readFile(new URL('index.html', root), 'utf8');
const context = { slots: ['weapon', 'armor', 'helm', 'charm', 'boots'], inventory: { resources: { gold: 200, tinh: 20 } } };

test('CraftItem contract keeps atomic costs and legacy rarity/persistence ownership', () => {
  assert.equal(contract.schema, 'hon-viet-forge-command/v1');
  assert.equal(contract.command, 'CraftItem');
  assert.deepEqual(contract.defaultCosts, { gold: 200, tinh: 20 });
  assert.match(contract.invariant, /no partial spend/);
  assert.equal(contract.ownership.rarityRoll, 'legacy-runtime');
});

test('valid CraftItem consumes a validated copy atomically without mutating input', () => {
  const bus = createForgeCommandBus();
  const command = createCraftItemCommand({ commandId: 'craft-1', slot: 'weapon' });
  const result = bus.dispatch(command, context);
  assert.equal(result.accepted, true);
  assert.equal(result.event.type, 'CraftItemAccepted');
  assert.deepEqual(result.result.state.resources, { gold: 0, gems: 0, shards: 0, dreamEssence: 0, spark: 0, tinh: 0, hoat: 0 });
  assert.deepEqual(context.inventory.resources, { gold: 200, tinh: 20 });
});

test('CraftItem rejects invalid slot and any insufficient resource before deduction', () => {
  assert.equal(validateCraftItem(createCraftItemCommand({ commandId: 'bad-slot', slot: 'ring' }), context).reason, 'invalid-slot');
  const lowGold = validateCraftItem(createCraftItemCommand({ commandId: 'low-gold', slot: 'weapon', costs: { gold: 201, tinh: 20 } }), context);
  assert.equal(lowGold.reason, 'insufficient-resource');
  assert.equal(lowGold.resource, 'gold');
  const lowTinh = validateCraftItem(createCraftItemCommand({ commandId: 'low-tinh', slot: 'weapon', costs: { gold: 200, tinh: 21 } }), context);
  assert.equal(lowTinh.reason, 'insufficient-resource');
  assert.equal(lowTinh.resource, 'tinh');
});

test('CraftItem command dedupes without a second accepted event', () => {
  const bus = createForgeCommandBus();
  const command = createCraftItemCommand({ commandId: 'craft-dup', slot: 'armor' });
  assert.equal(bus.dispatch(command, context).accepted, true);
  assert.equal(bus.dispatch(command, context).reason, 'duplicate-command');
});

test('forge adapter hooks craftItem before legacy deduction and remains campaign-safe', () => {
  assert.match(adapter, /HonVietForgeCommandV1/);
  assert.match(adapter, /data-hv-craft-command/);
  assert.match(adapter, /honviet:forge-command-request/);
  assert.match(adapter, /CRAFT\.gold/);
  assert.match(adapter, /CRAFT\.tinh/);
  assert.match(build, /forge-command-adapter-v1\.mjs/);
  assert.match(index, /function craftItem\(slot\)/);
  assert.match(index, /P\.campaignStages\[idx\]=stageIndex\+1/);
});
