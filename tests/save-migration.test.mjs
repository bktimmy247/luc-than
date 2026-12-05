import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LEGACY_SAVE_STORAGE_KEY,
  SAVE_BACKUP_STORAGE_KEY,
  SAVE_STORAGE_KEY,
  migrateLegacySaveStorage
} from '../src/domain/save/save-contract.mjs';

function makeStorage(seed = {}) {
  const map = new Map(Object.entries(seed));
  return {
    map,
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: k => { map.delete(k); }
  };
}

const legacyPayload = JSON.stringify({ v: 1, heroes: { ong_hang_pho: { owned: true, level: 9 } } });

test('old save only -> copied to the new key and the old key is kept', () => {
  const store = makeStorage({ [LEGACY_SAVE_STORAGE_KEY]: legacyPayload });
  const logs = [];
  const result = migrateLegacySaveStorage(store, { log: m => logs.push(m) });

  assert.equal(result.status, 'migrated');
  assert.equal(store.getItem(SAVE_STORAGE_KEY), legacyPayload);
  assert.equal(store.getItem(LEGACY_SAVE_STORAGE_KEY), legacyPayload);
  assert.equal(logs.length, 1);
});

test('both keys present -> new value wins and nothing is overwritten', () => {
  const newPayload = JSON.stringify({ v: 1, heroes: { ong_hang_pho: { owned: true, level: 42 } } });
  const store = makeStorage({
    [LEGACY_SAVE_STORAGE_KEY]: legacyPayload,
    [SAVE_STORAGE_KEY]: newPayload
  });
  const result = migrateLegacySaveStorage(store);

  assert.equal(result.status, 'fresh');
  assert.equal(store.getItem(SAVE_STORAGE_KEY), newPayload);
  assert.equal(store.getItem(LEGACY_SAVE_STORAGE_KEY), legacyPayload);
});

test('neither key -> fresh start, no writes', () => {
  const store = makeStorage();
  const result = migrateLegacySaveStorage(store);

  assert.equal(result.status, 'fresh');
  assert.equal(store.getItem(SAVE_STORAGE_KEY), null);
  assert.equal(store.map.size, 0);
});

test('backup key is migrated with the same rules', () => {
  const store = makeStorage({ 'mong_gioi_save_v1_backup': '{"v":1}' });
  migrateLegacySaveStorage(store);
  assert.equal(store.getItem(SAVE_BACKUP_STORAGE_KEY), '{"v":1}');
  assert.equal(store.getItem('mong_gioi_save_v1_backup'), '{"v":1}');
});
