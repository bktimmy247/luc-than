// S6-DC-P1 (strategy A): hub-main-city-art.mjs was deleted. Its URL rewrite and the
// hub-foreground-depth <img> removal are pre-applied to source index.html; its static
// head style is the chain-position fragment src/ui/folded/main-city-art-v1-head.html.
// Intent preserved from the old synthetic patchMainCityArt tests: the shipped page shows
// the approved main-city art (exactly once), the duplicate gateway foreground image is
// gone, live hub controls are retained, and drift fails closed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = rel => readFileSync(join(root, rel), 'utf8');
const MAIN_CITY_ART = 'assets/hub/an-ba-dao/main-city-tower-cranes-v1.webp';
const once = (text, needle) => text.split(needle).length - 1;

test('source index.html ships the approved main-city art and no duplicate gateway image', () => {
  const html = read('index.html');
  assert.equal(once(html, MAIN_CITY_ART), 1);
  assert.doesNotMatch(html, /background-v3240\/vietnamese-cloud-citadel/);
  assert.doesNotMatch(html, /foreground-v3240\/vietnamese-gateway-foreground/);
  assert.doesNotMatch(html, /<img class="hub-foreground-depth"/);
  assert.match(html, /data-art-go=/); // live hub controls retained
});

test('the head style is a chain-position fragment; the anchor-editing module is gone', () => {
  const fragment = read('src/ui/folded/main-city-art-v1-head.html');
  assert.equal(once(fragment, 'id="hv-main-city-art-v1"'), 1);
  assert.match(fragment, /filter:none!important;object-position:50% 50%!important/);
  const build = read('scripts/build-static.mjs');
  assert.match(build, /main-city-art-v1-head\.html/);
  assert.match(build, /Main city art asset missing/); // fail-closed asset guard kept
  assert.doesNotMatch(build, /hub-main-city-art\.mjs/);
  assert.ok(!existsSync(join(root, 'scripts/build/hub-main-city-art.mjs')));
});

test('built page carries the final art once, the style once, and no legacy anchors', () => {
  const html = read('dist/index.html');
  assert.ok(html.includes(MAIN_CITY_ART));
  assert.equal(once(html, 'id="hv-main-city-art-v1"'), 1);
  assert.doesNotMatch(html, /background-v3240\/vietnamese-cloud-citadel/);
  assert.doesNotMatch(html, /<img class="hub-foreground-depth"/);
  assert.ok(existsSync(join(root, 'dist', MAIN_CITY_ART)));
});
