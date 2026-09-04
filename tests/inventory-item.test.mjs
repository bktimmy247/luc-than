import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { addItem, addResource, hasItem, hasResource, inventorySnapshot, mergeItems, normalizeInventoryState, spendItem, spendResource } from '../src/combat-domain/index.mjs';

const root = new URL('../', import.meta.url);
const inventoryContract = JSON.parse(await readFile(new URL('content/inventory-state-v1.json', root), 'utf8'));
const itemContract = JSON.parse(await readFile(new URL('content/item-domain-v1.json', root), 'utf8'));
const adapter = await readFile(new URL('scripts/inventory-adapter-v1.mjs', root), 'utf8');
const build = await readFile(new URL('scripts/build-static.mjs', root), 'utf8');
const campaign = await readFile(new URL('index.html', root), 'utf8');

const base = normalizeInventoryState({ gold: 100, gems: 20, shards: 10, items: { shard_a: 5, shard_b: 2 } });

test('InventoryState normalizes known resources and never creates negative values', () => {
  assert.equal(base.schema, 'hon-viet-inventory-state/v1');
  assert.deepEqual(base.resources, { gold: 100, gems: 20, shards: 10, dreamEssence: 0, spark: 0, tinh: 0, hoat: 0 });
  assert.equal(base.items.shard_a, 5);
  assert.equal(hasResource(base, 'gold', 100), true);
  assert.equal(hasResource(base, 'gold', 101), false);
});

test('resource add/spend is immutable and rejects overdraft/unknown resources', () => {
  const added = addResource(base, 'gold', 25);
  assert.equal(added.state.resources.gold, 125);
  assert.equal(base.resources.gold, 100);
  const spent = spendResource(added.state, 'gold', 50);
  assert.equal(spent.state.resources.gold, 75);
  assert.equal(spendResource(base, 'gold', 101).reason, 'insufficient-resource');
  assert.equal(spendResource(base, 'unknown', 1).reason, 'unknown-resource');
});

test('ItemDomain add/spend and explicit merge consume inputs before output', () => {
  const added = addItem(base, 'shard_c', 3);
  assert.equal(hasItem(added.state, 'shard_c', 3), true);
  const spent = spendItem(added.state, 'shard_c', 2);
  assert.equal(spent.state.items.shard_c, 1);
  const merged = mergeItems(base, { inputs: { shard_a: 3, shard_b: 2 }, output: { itemId: 'shard_c', quantity: 1 } });
  assert.equal(merged.ok, true);
  assert.deepEqual(merged.state.items, { shard_a: 2, shard_c: 1 });
  assert.equal(mergeItems(base, { inputs: { shard_a: 6 }, output: { itemId: 'x' } }).reason, 'insufficient-item');
});

test('inventory snapshots are stable read models', () => {
  const snapshot = inventorySnapshot(base);
  assert.equal(snapshot.schema, 'hon-viet-inventory-state/v1');
  assert.notEqual(snapshot.items, base.items);
  assert.deepEqual(snapshot.resources, base.resources);
  assert.deepEqual(inventoryContract.resources, ['gold', 'gems', 'shards', 'dreamEssence', 'spark', 'tinh', 'hoat']);
  assert.equal(itemContract.mergeRule, 'explicit recipe only');
});

test('Inventory adapter is build-wired without changing campaign', () => {
  assert.match(adapter, /HonVietInventoryItemV1/);
  assert.match(adapter, /mergeItems/);
  assert.match(build, /inventory-adapter-v1\.mjs/);
  assert.match(campaign, /P\.campaignStages\[idx\]=stageIndex\+1/);
});
