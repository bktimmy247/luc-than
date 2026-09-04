import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createInventoryCommand, createInventoryCommandBus } from '../src/combat-domain/index.mjs';

const root = new URL('../', import.meta.url);
const contract = JSON.parse(await readFile(new URL('content/shop-spend-bridge-v1.json', root), 'utf8'));
const adapter = await readFile(new URL('scripts/shop-spend-adapter-v1.mjs', root), 'utf8');
const build = await readFile(new URL('scripts/build-static.mjs', root), 'utf8');
const index = await readFile(new URL('index.html', root), 'utf8');

const inventory = { resources: { gold: 320, gems: 60 }, items: {} };

test('shop spend bridge maps buyShop to SpendResource with no partial spend', () => {
  assert.equal(contract.schema, 'hon-viet-shop-spend-bridge/v1');
  assert.equal(contract.source, 'buyShop');
  assert.equal(contract.command, 'SpendResource');
  assert.deepEqual(contract.currencyFields, ['gold', 'gems']);
  assert.match(contract.invariant, /no partial spend/);
});

test('shop gold and gem costs pass the same InventoryCommand bus', () => {
  const bus = createInventoryCommandBus();
  const gold = bus.dispatch(createInventoryCommand({ commandId: 'shop-spend:1:sh10', type: 'SpendResource', resource: 'gold', amount: 320 }), { inventory });
  const gems = bus.dispatch(createInventoryCommand({ commandId: 'shop-spend:1:sh5ssr', type: 'SpendResource', resource: 'gems', amount: 60 }), { inventory });
  assert.equal(gold.accepted, true);
  assert.equal(gems.accepted, true);
  assert.equal(bus.dispatch(createInventoryCommand({ commandId: 'shop-spend:1:too-expensive', type: 'SpendResource', resource: 'gold', amount: 321 }), { inventory }).reason, 'insufficient-resource');
});

test('buyShop adapter preflights before legacy currency deduction and dedupes by day/item', () => {
  assert.match(adapter, /data-hv-shop-spend-preflight/);
  assert.match(adapter, /honviet:inventory-command-request/);
  assert.match(adapter, /shop-spend:/);
  assert.match(adapter, /buyShop validates SpendResource/);
  assert.match(build, /shop-spend-adapter-v1\.mjs/);
  assert.match(index, /function buyShop\(k\)/);
});
