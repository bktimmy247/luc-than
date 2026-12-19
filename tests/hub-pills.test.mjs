import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const url = p => new URL('../' + p, import.meta.url);
const read = p => readFileSync(url(p), 'utf8');
const css = read('src/ui/hub-back.css');

test('Thành Chính uses the real Giang Hồ Đồ sign art for the four existing landmarks', () => {
  const fold = read('src/ui/folded/hub-back-v1-head.html');
  const build = read('scripts/build-static.mjs');
  assert.ok(fold.includes(css.trimEnd()), 'production folded owner matches');
  assert.match(build, /fragment: 'hub-back-v1-head.html'/);
  assert.match(css, /#hvHubBackChip\{/);
  assert.match(css, /#hubScreen \.art-center-links \.art-landmark:is\(\.shop,\.arena,\.summon,\.tower\)/);
  assert.match(css, /assets\/ui\/kit\/ghd\/tab-wood\.webp/);
  assert.ok(existsSync(url('assets/ui/kit/ghd/tab-wood.webp')));
  assert.match(css, /min-height:44px!important/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /\.locked::after[\s\S]*?pointer-events:none/);
  assert.doesNotMatch(css, /background:#16120f!important/);
});

test('Thành Chính keeps the real route and lock owners, without disabling locked hints', () => {
  const markup = read('index.html');
  const tower = read('src/ui/folded/tower-runtime-v1-body.html');
  for (const id of ['shop', 'arena', 'summon']) assert.match(markup, new RegExp("landmark\\('" + id + "'"));
  assert.match(markup, /if\(featLocked\(g\)\)\{toast\(featLockedText\(g\)\);return;\}/);
  assert.match(tower, /btn\.dataset\.artGo = 'tower'/);
  assert.match(tower, /if \(locked\) \{[\s\S]*?toast\?\.\([\s\S]*?navTo\('tower'\)/);
  assert.doesNotMatch(css, /\.locked\s*\{[^}]*pointer-events:\s*none/);
});
