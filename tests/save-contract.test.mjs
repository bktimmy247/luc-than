import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  SAVE_BACKUP_STORAGE_KEY,
  SAVE_CONTRACT_SCHEMA,
  SAVE_SCHEMA_VERSION,
  SAVE_STORAGE_KEY,
  buildRecoveryPlayer,
  isSaveRecovery,
  migrateSaveObject,
  parseSavePayload,
  prepareSaveState,
  validateSaveObject
} from '../src/domain/save/save-contract.mjs';

const fixture = name => JSON.parse(readFileSync(
  new URL('./fixtures/save/' + name, import.meta.url), 'utf8'
));

test('save contract keeps the An Bá Đạo storage key and adds explicit version/revision', () => {
  assert.equal(SAVE_CONTRACT_SCHEMA, 'hon-viet-save-contract/v1');
  assert.equal(SAVE_SCHEMA_VERSION, 2);
  assert.equal(SAVE_STORAGE_KEY, 'an_ba_dao_save_v1');
  assert.equal(SAVE_BACKUP_STORAGE_KEY, 'an_ba_dao_save_v1_backup');
});

test('legacy v1 fixture migrates without mutating the source object', () => {
  const legacy = fixture('legacy-v1-minimal.json');
  const migrated = migrateSaveObject(legacy);

  assert.equal(legacy.schemaVersion, undefined);
  assert.equal(legacy.revision, undefined);
  assert.equal(migrated.v, 1);
  assert.equal(migrated.schemaVersion, 2);
  assert.equal(migrated.revision, 0);
  assert.equal(migrated.heroes.ong_hang_pho.owned, true);
});

test('versioned fixture increments revision and stamps save time', () => {
  const current = fixture('versioned-v2.json');
  const prepared = prepareSaveState(current, { previousRevision: 7, now: 1234567890 });

  assert.equal(current.revision, 7);
  assert.equal(prepared.schemaVersion, 2);
  assert.equal(prepared.revision, 8);
  assert.equal(prepared.savedAt, 1234567890);
});

test('parser rejects corrupt JSON and future schemas without falling back silently', () => {
  const corrupt = parseSavePayload(readFileSync(
    new URL('./fixtures/save/corrupt-json.txt', import.meta.url), 'utf8'
  ));
  assert.equal(corrupt.ok, false);
  assert.equal(corrupt.code, 'CORRUPT_JSON');

  const future = parseSavePayload(JSON.stringify(fixture('future-v3.json')));
  assert.equal(future.ok, false);
  assert.equal(future.code, 'FUTURE_SCHEMA_VERSION');
  assert.equal(validateSaveObject(future.value).code, 'FUTURE_SCHEMA_VERSION');
});

test('empty storage is distinguishable from invalid storage', () => {
  assert.deepEqual(parseSavePayload(null), { ok: true, empty: true, value: null });
  assert.equal(parseSavePayload('{}').code, 'MISSING_HERO_STATE');
});

test('recovery marker is non-enumerable and survives migration', () => {
  const recovery = buildRecoveryPlayer({ ok: false, code: 'CORRUPT_JSON' });
  assert.equal(isSaveRecovery(recovery), true);
  assert.equal(JSON.stringify(recovery).includes('__saveRecovery'), false);
  const migrated = migrateSaveObject(recovery);
  assert.equal(isSaveRecovery(migrated), true);
});

// ---- Ke hoach #543 viec 1.3: PUT /api/save va POST /api/profile chan so lieu vo ly ----
import { createMemoryStore } from '../src/server/store.mjs';
import { createApp } from '../src/server/app.mjs';

async function sanityApp(mode) {
  const store = createMemoryStore(), logs = [];
  const handle = createApp({ store, secret: 'save-sanity-secret', now: () => 1_700_000_000_000, saveSanityMode: mode, sanityLog: (...a) => logs.push(a.join(' ')) });
  const reg = await handle('POST', '/api/register', { body: { user: 'kiemtra', pass: 'matkhau1' }, headers: {}, query: {} });
  const headers = { authorization: 'Bearer ' + reg.json.token };
  const call = (m, p, body) => handle(m, p, { body, headers, query: {} });
  return { store, logs, call };
}
const insane = { v: 1, gold: 10, gems: -5, heroes: {} };

test('1.3 enforce mode: insane save -> 422 SAVE_INSANE and nothing is written', async () => {
  const { call, logs } = await sanityApp('enforce');
  const r = await call('PUT', '/api/save', { expectedVersion: 0, save: insane });
  assert.equal(r.status, 422); assert.equal(r.json.code, 'SAVE_INSANE');
  assert.deepEqual(r.json.problems, [{ path: 'gems', reason: 'negative' }]);
  const got = await call('GET', '/api/save');
  assert.equal(got.json.save, null); assert.equal(got.json.version, 0);
  assert.equal(logs.length, 1);
  const okSave = await call('PUT', '/api/save', { expectedVersion: 0, save: { v: 1, gold: 42, gems: 3, heroes: {} } });
  assert.equal(okSave.status, 200);
});

test('1.3 log mode (default): insane save is logged but saved normally', async () => {
  for (const mode of ['log', undefined]) {
    const { call, logs } = await sanityApp(mode);
    const r = await call('PUT', '/api/save', { expectedVersion: 0, save: insane });
    assert.equal(r.status, 200); assert.equal(r.json.version, 1);
    assert.equal((await call('GET', '/api/save')).json.save.gems, -5);
    assert.equal(logs.length, 1); assert.match(logs[0], /save-sanity.*"mode":"log".*gems/);
  }
});

test('1.3 POST /api/profile with negative numbers or unknown hero -> 422', async () => {
  const { call } = await sanityApp();
  assert.equal((await call('POST', '/api/profile', { power: 900, towerBest: 3, chapter: 2, squad: [{ id: 'lac_yen', row: 'front' }] })).status, 200);
  assert.equal((await call('POST', '/api/profile', { power: -900 })).status, 422);
  assert.equal((await call('POST', '/api/profile', { power: 1.5 })).status, 422);
  const r = await call('POST', '/api/profile', { power: 10, squad: [{ id: 'tuong_bia', row: 'front' }] });
  assert.equal(r.status, 422); assert.equal(r.json.code, 'PROFILE_INSANE');
});
