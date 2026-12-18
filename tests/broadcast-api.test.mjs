import test from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryStore } from '../src/server/store.mjs';
import { createApp } from '../src/server/app.mjs';
import { BROADCAST_COOLDOWN_MS } from '../src/domain/social/broadcast.mjs';
import { buildBroadcastCatalog, verifyBroadcastData } from '../src/domain/social/broadcast-catalog.mjs';

// Ke hoach #543 viec 1.2: loa he thong chi phat dieu co that.
let clock = 1_900_000_000_000;
const catalog = buildBroadcastCatalog();
function setup() {
  const store = createMemoryStore();
  const handle = createApp({ store, secret: 'broadcast-secret', now: () => clock, broadcastCatalog: catalog });
  return { store, handle };
}
async function call(handle, method, path, { body, token } = {}) {
  const headers = {};
  if (token) headers.authorization = 'Bearer ' + token;
  return handle(method, path, { body, headers, query: {} });
}
async function reg(handle, store, user, save) {
  const r = await call(handle, 'POST', '/api/register', { body: { user, pass: 'matkhau1' } });
  assert.equal(r.status, 200);
  if (save) await store.putSave((await store.findUserByName(user)).id, save);
  clock += BROADCAST_COOLDOWN_MS + 1;
  return r.json.token;
}
const ssrEntry = [...catalog.heroes].find(([, h]) => h.rarity === 'ssr');
const nonSsrEntry = [...catalog.heroes].find(([, h]) => h.rarity && h.rarity !== 'ssr');

test('catalog has real heroes, SSR and non-SSR', () => {
  assert.ok(catalog.heroes.size >= 50, String(catalog.heroes.size));
  assert.ok(ssrEntry && nonSsrEntry);
});

test('ssr with a hero that does not exist -> 400', async () => {
  const { store, handle } = setup();
  const t = await reg(handle, store, 'loa1', { heroes: { [ssrEntry[0]]: { owned: true } } });
  const r = await call(handle, 'POST', '/api/broadcast', { token: t, body: { event: 'ssr', data: { heroes: ['Tướng Bịa Đặt'] } } });
  assert.equal(r.status, 400); assert.equal(r.json.reason, 'UNKNOWN_HERO');
  const xss = await call(handle, 'POST', '/api/broadcast', { token: t, body: { event: 'ssr', data: { heroes: [ssrEntry[1].name + '<script>'] } } });
  assert.equal(xss.status, 400);
});

test('ssr with a real but non-SSR hero -> 400', async () => {
  const { store, handle } = setup();
  const t = await reg(handle, store, 'loa2', { heroes: { [nonSsrEntry[0]]: { owned: true } } });
  const r = await call(handle, 'POST', '/api/broadcast', { token: t, body: { event: 'ssr', data: { heroes: [nonSsrEntry[1].name] } } });
  assert.equal(r.status, 400); assert.equal(r.json.reason, 'NOT_SSR');
});

test('ssr with an owned SSR hero -> 200 and the usual text', async () => {
  const { store, handle } = setup();
  const t = await reg(handle, store, 'loa3', { heroes: { [ssrEntry[0]]: { owned: true } } });
  const r = await call(handle, 'POST', '/api/broadcast', { token: t, body: { event: 'ssr', data: { heroes: [ssrEntry[1].name] } } });
  assert.equal(r.status, 200, JSON.stringify(r.json));
  assert.match(r.json.text, /Thiên mệnh chiếu rọi!|Long ngâm cửu thiên!/);
  assert.ok(r.json.text.includes(ssrEntry[1].name));
});

test('ssr with an SSR hero not in the save -> 400; no save -> 400', async () => {
  const { store, handle } = setup();
  const t = await reg(handle, store, 'loa4', { heroes: { [ssrEntry[0]]: { owned: false } } });
  const r = await call(handle, 'POST', '/api/broadcast', { token: t, body: { event: 'ssr', data: { heroes: [ssrEntry[1].name] } } });
  assert.equal(r.status, 400); assert.equal(r.json.reason, 'NOT_OWNED');
  const t2 = await reg(handle, store, 'loa5');
  const r2 = await call(handle, 'POST', '/api/broadcast', { token: t2, body: { event: 'ssr', data: { heroes: [ssrEntry[1].name] } } });
  assert.equal(r2.status, 400); assert.equal(r2.json.reason, 'NO_SAVE');
});

test('enhance level 31 or 9.5 -> 400; owned item at that level -> 200', async () => {
  const { store, handle } = setup();
  const item = { uid: 1, slot: 'weapon', rar: 'ssr', lvl: 12 };
  const t = await reg(handle, store, 'loa6', { heroes: {}, inventory: [item] });
  const name = catalog.setNames.ssr + ' ' + catalog.pieceNames.weapon;
  for (const level of [31, 9.5]) {
    const r = await call(handle, 'POST', '/api/broadcast', { token: t, body: { event: 'enhance', data: { item: name, level } } });
    assert.equal(r.status, 400, String(level));
  }
  assert.equal((await call(handle, 'POST', '/api/broadcast', { token: t, body: { event: 'enhance', data: { item: name, level: 15 } } })).status, 400);
  assert.equal((await call(handle, 'POST', '/api/broadcast', { token: t, body: { event: 'enhance', data: { item: name, level: 12 } } })).status, 200);
});

test('30s cooldown still applies', async () => {
  const { store, handle } = setup();
  const t = await reg(handle, store, 'loa7', { heroes: { [ssrEntry[0]]: { owned: true } } });
  const body = { event: 'bbr_jackpot', data: { prize: '1 Rương Chí Bảo' } };
  assert.equal((await call(handle, 'POST', '/api/broadcast', { token: t, body })).status, 200);
  clock += 1000;
  assert.equal((await call(handle, 'POST', '/api/broadcast', { token: t, body })).status, 429);
  clock += BROADCAST_COOLDOWN_MS;
  assert.equal((await call(handle, 'POST', '/api/broadcast', { token: t, body })).status, 200);
});

test('boss_drop and bbr_jackpot only accept catalogue values', () => {
  const boss = [...catalog.bosses][0];
  const item = catalog.setNames.ssr + ' ' + catalog.pieceNames.weapon;
  assert.equal(verifyBroadcastData('boss_drop', { item, boss, rarity: 'legend' }, { catalog }).ok, true);
  assert.equal(verifyBroadcastData('boss_drop', { item: 'Kiếm Bịa', boss, rarity: 'legend' }, { catalog }).ok, false);
  assert.equal(verifyBroadcastData('boss_drop', { item, boss: 'Hắc Long Giả', rarity: 'legend' }, { catalog }).ok, false);
  assert.equal(verifyBroadcastData('bbr_jackpot', { prize: '1000 Ngọc' }, { catalog }).ok, false);
  assert.equal(verifyBroadcastData('bbr_jackpot', { prize: '2 Rương Chí Bảo' }, { catalog }).ok, true);
});
