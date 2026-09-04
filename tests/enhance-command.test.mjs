import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createEnhanceCommandBus, createEnhanceItemCommand, validateEnhanceItem } from '../src/combat-domain/index.mjs';

const root = new URL('../', import.meta.url);
const contract = JSON.parse(await readFile(new URL('content/enhance-command-v1.json', root), 'utf8'));
const adapter = await readFile(new URL('scripts/enhance-command-adapter-v1.mjs', root), 'utf8');
const build = await readFile(new URL('scripts/build-static.mjs', root), 'utf8');
const index = await readFile(new URL('index.html', root), 'utf8');
const items = [{ uid: 7, slot: 'weapon', rar: 's', lvl: 2 }];
const inventory = { resources: { gold: 240, hoat: 12 } };

test('EnhanceItem contract locks +15 cap and gold/Hoạt Lực cost ownership', () => {
  assert.equal(contract.schema, 'hon-viet-enhance-command/v1');
  assert.equal(contract.command, 'EnhanceItem');
  assert.equal(contract.levelCap, 15);
  assert.deepEqual(contract.costs, { gold: '80 * (level + 1) * rarityFactor', hoat: '4 * (level + 1)' });
  assert.equal(contract.ownership.itemMutation, 'legacy-runtime');
});

test('valid EnhanceItem preflight accepts atomic gold and Hoạt Lực costs', () => {
  const bus = createEnhanceCommandBus();
  const command = createEnhanceItemCommand({ commandId: 'enhance-1', uid: 7, costs: { gold: 240, hoat: 12 } });
  const result = bus.dispatch(command, { items, inventory });
  assert.equal(result.accepted, true);
  assert.equal(result.nextLevel, 3);
  assert.deepEqual(inventory.resources, { gold: 240, hoat: 12 });
});

test('EnhanceItem rejects unknown/capped/insufficient item states', () => {
  const command = createEnhanceItemCommand({ commandId: 'enhance-2', uid: 7, costs: { gold: 240, hoat: 12 } });
  assert.equal(validateEnhanceItem({ ...command, uid: 99 }, { items, inventory }).reason, 'unknown-item');
  assert.equal(validateEnhanceItem(command, { items: [{ ...items[0], lvl: 15 }], inventory }).reason, 'level-cap');
  assert.equal(validateEnhanceItem(command, { items, inventory: { resources: { gold: 239, hoat: 12 } } }).reason, 'insufficient-resource');
  assert.equal(validateEnhanceItem(command, { items, inventory: { resources: { gold: 240, hoat: 11 } } }).reason, 'insufficient-resource');
});

test('EnhanceItem command dedupes without second accepted mutation', () => {
  const bus = createEnhanceCommandBus();
  const command = createEnhanceItemCommand({ commandId: 'enhance-dup', uid: 7, costs: { gold: 240, hoat: 12 } });
  assert.equal(bus.dispatch(command, { items, inventory }).accepted, true);
  assert.equal(bus.dispatch(command, { items, inventory }).reason, 'duplicate-command');
});

test('enhance adapter hooks before legacy mutation and preserves campaign', () => {
  assert.match(adapter, /HonVietEnhanceCommandV1/);
  assert.match(adapter, /data-hv-enhance-command/);
  assert.match(adapter, /honviet:enhance-command-request/);
  assert.match(adapter, /enhCost\(it\)/);
  assert.match(build, /enhance-command-adapter-v1\.mjs/);
  assert.match(index, /function enhanceItem\(uid\)/);
  assert.match(index, /P\.campaignStages\[idx\]=stageIndex\+1/);
});
