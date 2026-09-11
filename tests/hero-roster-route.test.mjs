import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');

test('L04a roster route owns a full viewport surface for card hit targets', () => {
  const css = read('../scripts/hero-roster-phase-a-v4.mjs');
  const runtime = read('../src/ui/hero-roster-runtime.js');

  assert.match(
    css,
    /body\.hero-roster-active #heroesScreen\{[^}]*position:fixed!important;[^}]*inset:0!important;[^}]*height:100%!important;/,
    'the screen-owned roster portal must fill the viewport like Trợ trận'
  );
  assert.match(css, /#hvHeroRosterV4 \.v4-grid\{[^}]*min-height:0/);
  assert.match(runtime, /renderHeroDetail\(id\); showScreen\('heroDetail'\)/);
  assert.match(runtime, /back\.dataset\.nav = 'heroes'/);
  assert.doesNotMatch(runtime, /document\.addEventListener\(['"](?:click|pointerdown|pointerup)/);
});

test('L24-T1: roster mounts inside #heroesScreen so the route still has a paint surface', () => {
  const runtime = read('../src/ui/hero-roster-runtime.js');
  assert.match(runtime, /screen\.replaceChildren\(root\)/);
  assert.doesNotMatch(runtime, /document\.body\.append\(root\)/);
  assert.match(runtime, /root\.hidden = ST\.screen !== 'heroes'/);
});

test('L24-T2: active roster must not hide #heroesScreen', () => {
  const css = read('../scripts/hero-roster-phase-a-v4.mjs');
  assert.doesNotMatch(css, /body\.hero-roster-active #heroesScreen\{display:none/);
});

test('L24-T3: #heroesScreen is a flex inset-0 portal; roster fills without height:auto', () => {
  const css = read('../scripts/hero-roster-phase-a-v4.mjs');
  assert.match(
    css,
    /body\.hero-roster-active #heroesScreen\{[^}]*display:flex!important;[^}]*flex-direction:column!important;[^}]*position:fixed!important;[^}]*inset:0!important;/
  );
  assert.doesNotMatch(
    css,
    /body\.hero-roster-active #heroesScreen\{[^}]*height:auto!important/
  );
  assert.doesNotMatch(
    css,
    /#hvHeroRosterV4\{[^}]*height:auto!important/
  );
  assert.match(
    css,
    /#hvHeroRosterV4\{[^}]*display:flex!important;[^}]*flex-direction:column!important;/
  );
  assert.match(css, /#hvHeroRosterV4 \.v4-grid\{[^}]*flex:1 1 auto/);
});

test('L24-T4: one route owner still wraps showScreen without a second document listener', () => {
  const runtime = read('../src/ui/hero-roster-runtime.js');
  assert.match(runtime, /const baseShowScreen = showScreen;/);
  assert.match(runtime, /root\.hidden = ST\.screen !== 'heroes'/);
  assert.match(runtime, /back\.dataset\.nav = 'heroes'/);
  assert.doesNotMatch(runtime, /document\.addEventListener\(['"](?:click|pointerdown|pointerup)/);
});

test('L24-T5: iOS/iframe preview locks portal height from visualViewport, not 100dvh', () => {
  const runtime = read('../src/ui/hero-roster-runtime.js');
  assert.match(runtime, /visualViewport/);
  assert.match(runtime, /setProperty\(['"]height['"]/);
  assert.doesNotMatch(runtime, /document\.addEventListener\(['"](?:click|pointerdown|pointerup)/);
});
