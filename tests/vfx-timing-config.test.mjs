import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { vfxPhaseDuration, scaleVfxMarker } from '../src/runtime/vfx-timing.mjs';
const config = JSON.parse(await readFile(new URL('../src/runtime/vfx-timing.json', import.meta.url), 'utf8'));

test('default phase uses the configured duration for short and long sources', () => {
  for (const [kind, limit] of Object.entries(config.defaults)) {
    assert.equal(vfxPhaseDuration(config, 'unknown', kind, limit + 100), limit);
    assert.equal(vfxPhaseDuration(config, 'unknown', kind, limit - 100), limit);
  }
});
test('approved overrides and original preservation', () => {
  const expected = {
    'hoa-tinh-lan': { basic: 1500, ultimate: 941 } /* painted ultimate keeps its own length */, 'lang-chan': { basic: 941 } /* painted basic (24/12) */,
    'tho-a': { basic: 1500 }, 'tinh-mac': { basic: 941 }, 'bach-dien': { basic: 900 },
    'bach-ho-sat-than': { basic: 941, ultimate: 2500 } /* painted basic keeps its own length */, 'lang-nguyet': { basic: 941 /* painted basic (24/12) */, ultimate: 2200 },
    'nguyet-diep': { ultimate: 3900 }, 'khiet-dan': { ultimate: 2800 },
  };
  for (const [hero, actions] of Object.entries(expected))
    for (const [kind, ms] of Object.entries(actions))
      assert.equal(vfxPhaseDuration(config, hero, kind, 941), ms, `${hero}/${kind}`);
});
test('marker scales proportionally and remains in fixed VFX phase', () => {
  for (const speed of [1, 2, 3]) {
    const lead = 600 / speed;
    const duration = vfxPhaseDuration(config, 'bach-ho-sat-than', 'ultimate', 3450);
    const hit = lead + scaleVfxMarker(2400, 3450, duration);
    assert.equal(duration, 2500);
    assert.ok(hit >= lead && hit <= lead + duration);
  }
});
