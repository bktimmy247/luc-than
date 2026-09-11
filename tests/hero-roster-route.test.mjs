import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');

test('L04a roster route owns a full viewport surface for card hit targets', () => {
  const css = read('../scripts/hero-roster-phase-a-v4.mjs');
  const runtime = read('../src/ui/hero-roster-runtime.js');

  assert.match(
    css,
    /#hvHeroRosterV4\{[^}]*height:100vh!important;[^}]*height:100dvh!important;/,
    'the source-owned roster portal must reserve the browser viewport'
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

test('L24-T3: #heroesScreen is the fixed inset-0 portal; roster fills without a 100dvh-only height', () => {
  const css = read('../scripts/hero-roster-phase-a-v4.mjs');
  assert.match(
    css,
    /body\.hero-roster-active #heroesScreen\{[^}]*position:fixed!important;[^}]*inset:0!important;/
  );
  assert.match(
    css,
    /#hvHeroRosterV4\{[^}]*position:absolute!important;[^}]*inset:0!important;[^}]*height:100vh!important;[^}]*height:100dvh!important;[^}]*height:auto!important;/
  );
});

test('L24-T4: one route owner still wraps showScreen without a second document listener', () => {
  const runtime = read('../src/ui/hero-roster-runtime.js');
  assert.match(runtime, /const baseShowScreen = showScreen;/);
  assert.match(runtime, /root\.hidden = ST\.screen !== 'heroes'/);
  assert.match(runtime, /back\.dataset\.nav = 'heroes'/);
  assert.doesNotMatch(runtime, /document\.addEventListener\(['"](?:click|pointerdown|pointerup)/);
});
