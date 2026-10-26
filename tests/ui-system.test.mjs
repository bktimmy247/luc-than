import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const dist = readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8');
const tokens = readFileSync(new URL('../src/ui/design-tokens.css', import.meta.url), 'utf8');
const shell = readFileSync(new URL('../src/ui/screen-shell.css', import.meta.url), 'utf8');

test('design tokens define one type scale, one spacing scale and a touch floor', () => {
  // Seven named steps; the smallest is 11px so no screen can invent a 9px label.
  const sizes = [...tokens.matchAll(/--ui-fs-[a-z0-9]+:\s*([\d.]+)px/g)].map(m => Number(m[1]));
  assert.equal(sizes.length, 7, 'expected exactly 7 type steps');
  assert.equal(Math.min(...sizes), 11, 'smallest type step must be 11px');
  assert.deepEqual([...sizes].sort((a, b) => a - b), sizes, 'type scale must be ascending');
  assert.match(tokens, /--ui-touch:\s*44px/);
  for (const token of ['--ui-sp-1', '--ui-sp-2', '--ui-sp-3', '--ui-sp-4', '--ui-sp-5', '--ui-sp-6']) {
    assert.ok(tokens.includes(token + ':'), `missing ${token}`);
  }
});

test('every token is namespaced --ui- so it cannot collide with the old theme vars', () => {
  const declared = [...tokens.matchAll(/^\s*(--[a-z0-9-]+):/gm)].map(m => m[1]);
  assert.ok(declared.length > 20, 'expected a real token set');
  const bad = declared.filter(name => !name.startsWith('--ui-'));
  assert.deepEqual(bad, [], 'tokens must all start with --ui-');
});

test('screen shell ships the six shared patterns', () => {
  for (const cls of ['.ui-ribbon', '.ui-close', '.ui-tabs', '.ui-tab', '.ui-row', '.ui-btn--primary', '.ui-btn--secondary', '.ui-empty']) {
    assert.ok(shell.includes(cls), `screen-shell.css missing ${cls}`);
  }
  // The close control and every button must meet the 44px touch floor.
  assert.match(shell, /\.ui-close \{[^}]*width: var\(--ui-touch\)[^}]*height: var\(--ui-touch\)/);
  assert.match(shell, /\.ui-btn \{[^}]*min-height: var\(--ui-touch\)/);
});

test('ui system is installed into dist, before the legibility floor', () => {
  const tokensAt = dist.indexOf('<style id="lt-ui-tokens">');
  const shellAt = dist.indexOf('<style id="lt-ui-shell">');
  const floorAt = dist.indexOf('<style id="lt-mobile-legibility">');
  assert.ok(tokensAt > 0, 'lt-ui-tokens missing from dist');
  assert.ok(shellAt > tokensAt, 'lt-ui-shell must come after the tokens');
  assert.ok(floorAt > shellAt, 'legibility floor must stay the last head style pass');
});

test('Hòm thư is assembled from the shell, and says something when it is empty', () => {
  // First migrated screen: ribbon + ✕ close (popup semantics), primary and
  // secondary actions, shell rows, and an empty state with real guidance.
  assert.match(dist, /class="hv-mail-top ui-ribbon"/);
  assert.match(dist, /class="hv-mail-back ui-close" data-mail-close aria-label="Đóng">✕</);
  assert.match(dist, /class="ui-mail-bar"/);
  assert.match(dist, /ui-btn ui-btn--secondary" data-mail-close>Đóng</);
  assert.match(dist, /ui-btn ui-btn--primary" id="mailAll"/);
  assert.match(dist, /class="ui-row\$\{m\.claimed\?' is-done':''\}"/);
  assert.match(dist, /class="ui-empty"/);
  assert.match(dist, /Hòm thư đang trống/);
  // The old empty state said nothing useful.
  assert.ok(!dist.includes('Hòm thư trống.</div>'), 'old bare empty state must be gone');
});
