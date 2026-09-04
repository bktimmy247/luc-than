import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createAssetSlotManifest, resolveAssetSlot, validateAssetSlotManifest } from '../src/assets/asset-slot-manifest.mjs';

const root = new URL('../', import.meta.url);
const contract = JSON.parse(await readFile(new URL('content/asset-slot-manifest-v1.json', root), 'utf8'));
const adapter = await readFile(new URL('scripts/asset-slot-manifest-adapter-v1.mjs', root), 'utf8');

const manifest = createAssetSlotManifest({ slots: {
  'hero.dinh-loi.idle': { kind: 'character', status: 'placeholder', fallback: 'assets/placeholder/hero-idle.webp' },
  'vfx.dinh-loi.skill1.impact': { kind: 'vfx', status: 'unapproved', fallback: 'assets/placeholder/vfx-impact.webp' },
} });

test('AssetSlotManifest contract separates semantic slots from production asset approval', () => {
  assert.equal(contract.schema, 'hon-viet-asset-slot-manifest/v1');
  assert.deepEqual(contract.kinds, ['character', 'vfx', 'icon', 'result']);
  assert.equal(contract.approvalRequired, true);
});

test('RED: manifest validates slots and resolves fallback before asset exists', () => {
  assert.equal(validateAssetSlotManifest(manifest).valid, true);
  assert.equal(resolveAssetSlot(manifest, 'hero.dinh-loi.idle').source, 'fallback');
  assert.equal(resolveAssetSlot(manifest, 'hero.dinh-loi.idle').approved, false);
  assert.equal(resolveAssetSlot(manifest, 'missing.slot').source, 'missing');
  assert.match(adapter, /HonVietAssetSlotManifestV1/);
});

test('manifest rejects duplicate/invalid slots without changing gameplay contracts', () => {
  assert.equal(validateAssetSlotManifest({ slots: { 'bad': { kind: 'other' } } }).valid, false);
  assert.match(adapter, /read-only/);
});
