import test from 'node:test';
import assert from 'node:assert/strict';
import { migrateSaveState, validateSaveState } from '../src/meta/save-migration.mjs';

const legacy = { v: 1, gold: 500, gems: 120, squad: [{ id: 'hero-a', row: 'front' }], daily: { signInDay: 2 } };

test('save schema contract rejects malformed input and normalizes legacy v1', () => {
  const invalid = validateSaveState(null);
  assert.equal(invalid.valid, false);
  const migrated = migrateSaveState(legacy);
  assert.equal(migrated.ok, true);
  assert.equal(migrated.state.schema, 'hon-viet-save/v2');
  assert.equal(migrated.state.resources.gold, 500);
  assert.deepEqual(migrated.state.formation.members, [{ heroId: 'hero-a', slot: 0, row: 'front' }]);
});

test('save migration is immutable and preserves recovery metadata', () => {
  const migrated = migrateSaveState(legacy);
  assert.equal(legacy.schema, undefined);
  assert.equal(migrated.state.meta.previousVersion, 1);
  assert.equal(migrated.state.meta.migration, 'v1-to-v2');
});
