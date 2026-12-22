import test from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryStore } from '../src/server/store.mjs';
import { createApp } from '../src/server/app.mjs';
import { loadGiftCatalog, parseGiftEnv } from '../src/domain/profile/gift-codes.mjs';

const SECRET = 'test-secret-gift-l84';

function app(extra = {}) {
  return createApp({
    store: extra.store || createMemoryStore(),
    secret: SECRET,
    now: () => 1_700_000_000_000,
    gifts: extra.gifts || loadGiftCatalog({
      envRaw: extra.envRaw || ''
    })
  });
}

test('L84-T2: POST /api/gift trả quà, mã lạ 400', async () => {
  const handle = app({
    gifts: { TET2026: { label: 'Tết An Bá Đạo', gold: 8000, gems: 500, stam: 50 } }
  });
  const ok = await handle('POST', '/api/gift', { body: { code: 'tet-2026' } });
  assert.equal(ok.status, 200);
  assert.equal(ok.json.gold, 8000);
  assert.equal(ok.json.key, 'TET2026');
  const bad = await handle('POST', '/api/gift', { body: { code: 'KHONGCO' } });
  assert.equal(bad.status, 400);
});

test('L84-T3: env GIFT_CODES đè file', () => {
  const cat = loadGiftCatalog({
    file: { LUCTHAN: { label: 'cũ', gold: 1, gems: 1, stam: 1 } },
    envRaw: '{"TET2026":{"label":"Tết","gold":9,"gems":8,"stam":7}}'
  });
  assert.equal(cat.TET2026.gold, 9);
  assert.equal(parseGiftEnv('not-json').TET2026, undefined);
  assert.ok(cat.LUCTHAN);
});

test('L85-T2: POST /api/gift trả shards', async () => {
  const handle = app({
    gifts: {
      ANH20: { label: 'Mảnh Lục Ảnh', shards: { luc_anh: 20 }, gems: 50 }
    }
  });
  const ok = await handle('POST', '/api/gift', { body: { code: 'anh20' } });
  assert.equal(ok.status, 200);
  assert.equal(ok.json.shards.luc_anh, 20);
  assert.equal(ok.json.gems, 50);
});

// ---- Ke hoach #543 viec 1.1: ma qua ghi nhan tren may chu ----
import { createFileStore } from '../src/server/store.mjs';
import { mkdtempSync, readFileSync as readSrc } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CLAIM_GIFTS = { TET2026: { label: 'Tết', gold: 10, gems: 1, stam: 1 } };
async function claimCall(handle, method, path, { body, token } = {}) {
  const headers = {};
  if (token) headers.authorization = 'Bearer ' + token;
  return handle(method, path, { body, headers, query: {} });
}
async function claimReg(handle, user) {
  const r = await claimCall(handle, 'POST', '/api/register', { body: { user, pass: 'matkhau1' } });
  assert.equal(r.status, 200, JSON.stringify(r.json));
  return r.json.token;
}
function claimApp(store = createMemoryStore()) {
  return createApp({ store, secret: SECRET, now: () => 1_700_000_000_000, gifts: CLAIM_GIFTS });
}

test('1.1: logged-in redeem records once, second time 409 GIFT_ALREADY_CLAIMED', async () => {
  const handle = claimApp();
  const t = await claimReg(handle, 'nguoichoi1');
  const a = await claimCall(handle, 'POST', '/api/gift', { token: t, body: { code: 'tet2026' } });
  assert.equal(a.status, 200); assert.equal(a.json.recorded, true); assert.equal(a.json.gold, 10);
  const b = await claimCall(handle, 'POST', '/api/gift', { token: t, body: { code: 'TET2026' } });
  assert.equal(b.status, 409); assert.equal(b.json.code, 'GIFT_ALREADY_CLAIMED');
});

test('1.1: two users can both claim the same code', async () => {
  const handle = claimApp();
  const t1 = await claimReg(handle, 'nguoichoi1'), t2 = await claimReg(handle, 'nguoichoi2');
  assert.equal((await claimCall(handle, 'POST', '/api/gift', { token: t1, body: { code: 'TET2026' } })).status, 200);
  assert.equal((await claimCall(handle, 'POST', '/api/gift', { token: t2, body: { code: 'TET2026' } })).status, 200);
});

test('1.1: guest redeem keeps old behaviour with recorded:false and writes nothing', async () => {
  const store = createMemoryStore();
  const handle = claimApp(store);
  for (let i = 0; i < 2; i++) {
    const r = await claimCall(handle, 'POST', '/api/gift', { body: { code: 'TET2026' } });
    assert.equal(r.status, 200); assert.equal(r.json.recorded, false);
  }
  assert.deepEqual(await store.listAllGiftClaims(), []);
  assert.equal((await claimCall(handle, 'POST', '/api/gift', { body: { code: 'SAIMA' } })).status, 400);
});

test('1.1: GET /api/gift/claims lists claimed codes, 401 without login', async () => {
  const handle = claimApp();
  const t = await claimReg(handle, 'nguoichoi1');
  assert.equal((await claimCall(handle, 'GET', '/api/gift/claims')).status, 401);
  assert.deepEqual((await claimCall(handle, 'GET', '/api/gift/claims', { token: t })).json.codes, []);
  await claimCall(handle, 'POST', '/api/gift', { token: t, body: { code: 'TET2026' } });
  assert.deepEqual((await claimCall(handle, 'GET', '/api/gift/claims', { token: t })).json.codes, ['TET2026']);
});

test('1.1: file store persists gift claims across reload; old files without giftClaims still load', async () => {
  const file = join(mkdtempSync(join(tmpdir(), 'gift-claims-')), 'db.json');
  const handle = claimApp(createFileStore(file));
  const t = await claimReg(handle, 'nguoichoi1');
  assert.equal((await claimCall(handle, 'POST', '/api/gift', { token: t, body: { code: 'TET2026' } })).status, 200);
  const again = claimApp(createFileStore(file));
  const r = await claimCall(again, 'POST', '/api/gift', { token: t, body: { code: 'TET2026' } });
  assert.equal(r.status, 409);
  const { writeFileSync } = await import('node:fs');
  const old = join(mkdtempSync(join(tmpdir(), 'gift-old-')), 'db.json');
  writeFileSync(old, JSON.stringify({ users: [], saves: [], profiles: [] }));
  const legacy = createFileStore(old);
  assert.deepEqual(await legacy.listGiftClaims('x'), []);
});

test('1.1: postgres store creates hv_gift_claims and uses ON CONFLICT DO NOTHING RETURNING', () => {
  const src = readSrc(new URL('../src/server/store.mjs', import.meta.url), 'utf8');
  assert.match(src, /CREATE TABLE IF NOT EXISTS hv_gift_claims \(\s*user_id TEXT NOT NULL,\s*code TEXT NOT NULL,\s*claimed_at BIGINT NOT NULL,\s*PRIMARY KEY \(user_id, code\)/);
  assert.match(src, /INSERT INTO hv_gift_claims[\s\S]*?ON CONFLICT DO NOTHING RETURNING code/);
});
