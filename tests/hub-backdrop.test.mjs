import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';

const read = rel => readFileSync(new URL('../' + rel, import.meta.url), 'utf8');
const html = read('index.html');
const lossless = read('scripts/loading-lossless-v1.mjs');
const dist = readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8');

const NEW_BG = 'assets/hub/background-v20261026/thanh-chinh-owner-20261026.jpg';

test('Thành Chính uses the owner backdrop', () => {
  assert.match(
    html,
    new RegExp(`class="hv-parallax-layer hv-daylight-base" src="${NEW_BG.replace(/[.]/g, '\\.')}"`),
    'hub backdrop img must point at the owner file'
  );
  assert.ok(!html.includes('assets/hub/background-v3240/vietnamese-cloud-citadel.png'),
    'old backdrop must not be referenced any more');
});

test('owner backdrop ships as a light JPEG, not an 8 MB PNG', () => {
  const file = new URL('../' + NEW_BG, import.meta.url);
  assert.ok(existsSync(file), 'backdrop file missing');
  const bytes = statSync(file).size;
  assert.ok(bytes < 400 * 1024, `backdrop should stay a light JPEG, got ${Math.round(bytes / 1024)} KB`);
  // A 9:16 portrait frame is what the hub art is authored for.
  assert.match(read('index.html'), /hv-daylight-base/);
});

test('the lossless pass only lists PNG sources', () => {
  const list = lossless.slice(lossless.indexOf('LOADING_BACKGROUNDS'), lossless.indexOf('const iconDir'));
  assert.ok(!list.includes('.jpg'), 'a JPEG must never enter the lossless re-encode list');
  assert.ok(!list.includes('vietnamese-cloud-citadel'), 'old hub PNG removed from the list');
});

test('the built document serves the owner backdrop', () => {
  assert.ok(dist.includes(NEW_BG), 'dist/index.html must reference the owner backdrop');
  assert.ok(!dist.includes('vietnamese-cloud-citadel.lossless-v1.webp'),
    'dist must not still request the old lossless backdrop');
});

test('the old 2.5D hub layers are retired so they cannot cover the owner art', () => {
  const css = read('src/ui/hub-backdrop.css');
  // .hub-foreground-depth drew a gateway over the bottom half of the screen.
  assert.match(css, /\.hub-foreground-depth\s*\{\s*display:\s*none\s*!important/);
  assert.match(css, /\.hub-architecture\s*\{\s*display:\s*none\s*!important/);
  assert.ok(dist.includes('id="lt-ui-hub"'), 'hub backdrop block must be installed into dist');
  // The art files stay in the repo so this is one line to revert.
  assert.ok(read('src/ui/hub-backdrop.css').includes('revert'));
});
