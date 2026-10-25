import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Runs against the built document (npm test builds first), because the floor is
// injected by scripts/mobile-legibility-v1.mjs during build-static.
const dist = readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8');

const blockStart = dist.indexOf('<style id="lt-mobile-legibility">');
const block = blockStart === -1 ? '' : dist.slice(blockStart, dist.indexOf('</style>', blockStart));
const headEnd = dist.indexOf('</head>');

test('hub legibility style block is installed after every other head style pass', () => {
  assert.ok(blockStart > 0, 'lt-mobile-legibility style block missing from dist/index.html');
  assert.ok(blockStart < headEnd, 'legibility block must be inside <head>');
  const polish = dist.indexOf('<style id="lt-core-screen-polish">');
  assert.ok(polish > 0 && blockStart > polish, 'legibility block must come after the core screen polish block');
});

test('hub legibility floor raises every shrunken navigation label above 10px', () => {
  // Limits left behind by the earlier theme passes: labels at 7.5-9.5px, badges
  // at 9px, resource values at 9.5px. Each needs an explicit floor.
  const expectations = [
    [/\.art-label-text\s*\{\s*font-size:\s*11px\s*!important/, 'side action labels at 11px'],
    [/\.art-dock \.art-action \.label\s*\{\s*font-size:\s*10\.5px\s*!important/, 'dock labels at 10.5px'],
    [/\.art-center-links \.art-landmark,\s*\n?\.art-center-links \.art-landmark \.label\s*\{\s*font-size:\s*10\.5px/, 'landmark labels at 10.5px'],
    [/\.art-badge,[^{]*\{\s*font-size:\s*10px\s*!important/, 'badges at 10px'],
    [/\.art-res \.res-value\s*\{\s*font-size:\s*11px\s*!important/, 'resource values at 11px'],
  ];
  for (const [pattern, label] of expectations) {
    assert.match(block, pattern, `missing legibility floor for ${label}`);
  }
});

test('legibility block only touches text metrics, never the 2.5D hub art geometry', () => {
  // Guard rail: this pass must not move, scale or resize the hub scene.
  for (const forbidden of ['hv-parallax', 'hub-foreground-depth', 'hub-architecture', 'art-label-icon', 'transform:', 'inset:', 'position:']) {
    assert.ok(!block.includes(forbidden), `legibility block must not touch ${forbidden}`);
  }
});
