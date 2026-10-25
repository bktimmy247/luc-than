import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Runs against the built document (npm test builds first), because the floor is
// injected by scripts/mobile-legibility-v1.mjs during build-static.
const dist = readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8');

const blockStart = dist.indexOf('<style id="lt-mobile-legibility">');
const block = blockStart === -1 ? '' : dist.slice(blockStart, dist.indexOf('</style>', blockStart));
const headEnd = dist.indexOf('</head>');

test('legibility style block is installed after every other head style pass', () => {
  assert.ok(blockStart > 0, 'lt-mobile-legibility style block missing from dist/index.html');
  assert.ok(blockStart < headEnd, 'legibility block must be inside <head>');
  const polish = dist.indexOf('<style id="lt-core-screen-polish">');
  assert.ok(polish > 0 && blockStart > polish, 'legibility block must come after the core screen polish block');
});

test('hub navigation floor raises every shrunken label above 10px', () => {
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

test('per-screen floors cover each measured offending selector', () => {
  // Each of these was read off a live element after opening the matching hub
  // button; the numbers in the comment are the sizes measured before the fix.
  const expectations = [
    [/#hvHeroRosterV4 \.v4-stars \{ font-size: 11px/, 'roster stars were 10px'],
    [/#hvHeroRosterV4 \.v4-level \{ font-size: 11px/, 'roster level was 10px (core polish dropped it)'],
    [/#hvHeroRosterV4 \.v4-element \{\s*\n?\s*width: 17px/, 'roster element glyph was 8px in a 14px circle'],
    [/#hvHeroRosterV4 \.v4-cardname \{ font-size: 11px/, 'roster card name was 10px'],
    [/#hvHeroRosterV4 \.v4-filter button::after \{[\s\S]*?inset: -7px/, 'roster filter dots need a 45px hit area'],
    [/#hvLichRoot \.hv-lich-spoke > small,[\s\S]*?font-size: 11px/, 'Lịch Luyện spoke captions were 9px'],
    [/#hvCampaignScene \.cs-eyebrow \{ font-size: 11px/, 'Chinh chiến eyebrows were 9px'],
    [/#hvCampaignScene \.cs-minimap span \{ font-size: 11px/, 'Chinh chiến minimap caption was 9px'],
    [/#hvFestivalRoot \.hv-fest-kicker,[\s\S]*?font-size: 11px/, 'Sự kiện/Nhiệm vụ/Chợ Mộng kickers were 10px'],
    [/#hvMailRoot #mailAll,[\s\S]*?min-height: 44px/, 'Hòm thư receive buttons were 34px tall'],
  ];
  for (const [pattern, label] of expectations) {
    assert.match(block, pattern, `missing per-screen floor: ${label}`);
  }
});

test('legibility block never touches the 2.5D hub art layers', () => {
  // Guard rail: hero/parallax art must not be moved, scaled or resized here.
  for (const forbidden of ['hv-parallax', 'hub-foreground-depth', 'hub-architecture', 'art-label-icon', '.v4-art', '.v4-grade']) {
    assert.ok(!block.includes(forbidden), `legibility block must not touch ${forbidden}`);
  }
});
