import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

test('mobile quality policy does not generate reduced battle or campaign derivatives', () => {
  const battle = readFileSync('scripts/battle-mobile-pressure-v1.mjs', 'utf8');

  assert.doesNotMatch(battle, /await import\('sharp'\)/);
  assert.match(battle, /const out=join\(root,'dist'\),variants=\{\}/);
  assert.match(battle, /canonical authored sources only/);
  // Campaign half (S6-P3 deep-clean, strategy A): the derivative generator was folded away
  // entirely. The low-memory policy is authored text in the afk-chest fragment; canonical
  // authored pixels ship on every device and no campaign build step imports sharp for
  // resampled derivatives.
  assert.equal(existsSync('scripts/build/campaign-mobile-atlas.mjs'), false);
  const fragment = readFileSync('src/ui/folded/afk-chest-runtime-v1-body.html', 'utf8');
  assert.match(fragment, /\* HV_CAMPAIGN_MOBILE_ATLAS_V1 \*/);
  assert.match(fragment, /const __HV_CAMPAIGN_LOW_MEMORY=/);
});
