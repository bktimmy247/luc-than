import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

// S6-P3 deep-clean (strategy A): campaign-mobile-atlas.mjs was 100% static and is folded into
// src/ui/folded/afk-chest-runtime-v1-body.html. These tests keep the original contract:
// canonical authored pixels on every device, constrained cache admission without fidelity loss,
// and the LOW_MEMORY const defined above every use.
const FRAGMENT = 'src/ui/folded/afk-chest-runtime-v1-body.html';

test('mobile campaign profile preserves authored atlas scale', () => {
  // No derivative generator remains: the policy is authored text, so nothing can resample
  // or overwrite the canonical campaign-lite/battle atlases at build time.
  assert.equal(existsSync('scripts/build/campaign-mobile-atlas.mjs'), false);
  const build = readFileSync('scripts/build-static.mjs', 'utf8');
  assert.doesNotMatch(build, /installCampaignMobileAtlases/);
  assert.doesNotMatch(build, /campaign-mobile-atlas\.mjs/);
});

test('mobile derivative paths never overwrite canonical atlases', () => {
  // Stronger form of the old mobileVariantPath contract: no campaign build step writes a
  // mobile-v1 derivative at all, so canonical atlases cannot be overwritten.
  const build = readFileSync('scripts/build-static.mjs', 'utf8');
  assert.doesNotMatch(build, /import\('\.\/build\/campaign-mobile/);
  const fragment = readFileSync(FRAGMENT, 'utf8');
  assert.doesNotMatch(fragment, /mobile-v1\//);
});

test('cache stays constrained without reducing visual fidelity or remapping sources', () => {
  const fragment = readFileSync(FRAGMENT, 'utf8');
  // Admission is still constrained on low-memory phones (the one live rewrite of the old patch).
  assert.match(fragment, /maxLoading: __HV_CAMPAIGN_LOW_MEMORY \? 1 : 2,/);
  // The decode budget is owned by campaign-farm-attack-specs through an explicit build slot;
  // the fragment authors the pre-farm default exactly once.
  assert.equal(fragment.split('maxDecodedBytes: /*HV_BUILD:campaign-cache*/96 * 1024 * 1024,').length, 2);
  const farm = readFileSync('scripts/build/campaign-farm-attack-specs.mjs', 'utf8');
  assert.match(farm, /HV_BUILD:campaign-cache/);
  assert.match(farm, /maxDecodedBytes: 128 \* 1024 \* 1024,/);
  // Fidelity invariants (were identity replaceOne guards in the old patch) stay authored.
  assert.match(fragment, /const dpr = Math\.min\(2, window\.devicePixelRatio \|\| 1\)/);
  assert.match(fragment, /time - sceneState\.lastFrame >= 32/);
  assert.match(fragment, /ctx\.imageSmoothingQuality = 'high'/);
  // No source remapping to reduced variants.
  assert.doesNotMatch(fragment, /'mobile\//);
});

test('static build keeps the low-memory const above every use; campaign lifetime fold intact', () => {
  const build = readFileSync('scripts/build-static.mjs', 'utf8');
  const sync = build.indexOf('let embeddedIndex = readFileSync');
  // S6-P4 fold: campaign lifetime repair is part of the afk-chest body fragment installed
  // earlier in the chain; it is static content now, not a separately ordered build call.
  const fragmentInstall = build.indexOf("fragment: 'afk-chest-runtime-v1-body.html'");
  const fragment = readFileSync(FRAGMENT, 'utf8');
  assert.equal(fragment.split('/* HV_CAMPAIGN_RESOURCE_LIFECYCLE_V1 */').length, 2);
  assert.doesNotMatch(build, /installCampaignResourceLifecycle\(root\)/);
  assert.ok(fragmentInstall > 0 && fragmentInstall < sync);
  // Ordering contract: the LOW_MEMORY const is defined exactly once, above the scene state
  // and above every use of it.
  assert.equal(fragment.split('const __HV_CAMPAIGN_LOW_MEMORY=').length, 2);
  const marker = fragment.indexOf('/* HV_CAMPAIGN_MOBILE_ATLAS_V1 */');
  const low = fragment.indexOf('const __HV_CAMPAIGN_LOW_MEMORY=');
  const firstUse = fragment.indexOf('maxLoading: __HV_CAMPAIGN_LOW_MEMORY');
  assert.ok(marker >= 0 && low > marker && low < firstUse);
  assert.ok(low < fragment.indexOf('const sceneState ='));
});
