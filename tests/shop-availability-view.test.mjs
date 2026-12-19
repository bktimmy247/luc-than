import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { prepareShopBuy, prepareShopOpen, shopPurchaseAvailability } from '../src/domain/shop/shop-day.mjs';

const opts = { day: 22, heroes: [{ id: 'demo', rarity: 'ssr' }, { id: 'another', rarity: 's' }], rng: () => 0 };
const stock = prepareShopOpen({}, opts).shop;
const matched = [
  ['stam', { gold: 160, gems: 0, stamina: 100 }, undefined],
  ['stam', { gold: 159, gems: 0, stamina: 100 }, 'NOT_ENOUGH_GOLD'],
  ['stam', { gold: 0, gems: 0, stamina: 120 }, 'STAMINA_FULL'],
  ['stam', { gold: 160, gems: 0, stamina: 101 }, 'STAMINA_PACK_NO_ROOM'],
  ['gold', { gold: 0, gems: 39, stamina: 100 }, 'NOT_ENOUGH_GEMS'],
  ['gold', { gold: 0, gems: 40, stamina: 100 }, undefined]
];
test('shop cards and transaction agree on exact price, resource, cap and per-day limit', () => {
  for (const [k, resources, expected] of matched) {
    const state = { ...resources, shop: stock };
    const old = structuredClone(state);
    const item = stock.stock.find(i => i.k === k);
    const ui = shopPurchaseAvailability(state, item);
    const tx = prepareShopBuy(state, k, opts);
    assert.equal(ui.code, expected);
    assert.equal(tx.code, expected);
    assert.equal(ui.ok, tx.ok);
    assert.deepEqual(state, old, 'neither check mutates the original state');
  }
  const state = { gold: 0, stamina: 120, shop: { ...stock, bought: ['stam'] } };
  assert.equal(shopPurchaseAvailability(state, stock.stock.find(i => i.k === 'stam'), { bought: true }).code, 'ALREADY_BOUGHT');
  assert.equal(prepareShopBuy(state, 'stam', opts).code, 'ALREADY_BOUGHT');
});

test('shipped stage shows purchase eligibility while item info stays read-only', () => {
  const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
  const body = read('src/ui/folded/shop-runtime-v1-body.html');
  const domain = read('src/domain/shop/shop-day.mjs').replace(/^export /gm, '');
  assert.ok(body.includes(domain), 'folded purchase gate matches current domain');
  for (const text of ['Thiếu Vàng', 'Thiếu Ngọc', 'Thể lực đầy', 'Chưa đủ chỗ', 'Đã mua']) assert.ok(body.includes(text), text);
  assert.match(body, /buy\.disabled = status\.state !== 'ready'/);
  const details = body.slice(body.indexOf('function showUse(k)'), body.indexOf('function openArgs()'));
  assert.match(details, /purchaseStatus\(it,/);
  assert.doesNotMatch(details, /buyKey:|action:/);
});
