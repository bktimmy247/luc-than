// Owner 22/12/2026: "các vòng thương diễn ra quá nhanh". The ultimate's post-release phase (spinning spear tube + 14
// spears) used the 1800 ms default, so the 3.0 s tube clip played at ~1.8x. It now runs at the clip's own speed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { vfxPhaseDuration } from '../src/runtime/vfx-timing.mjs';

const timing = JSON.parse(readFileSync(new URL('../src/runtime/vfx-timing.json', import.meta.url), 'utf8'));
const hero = JSON.parse(readFileSync(new URL('../assets/characters/long-ky-lenh-chu/hero.json', import.meta.url), 'utf8'));
const ult = hero.battle.actions.ultimate;

test('Long Ky ultimate tube and spears play at the clip speed (rate 1)', () => {
  const original = ult.vfxEnd - ult.release;
  const wall = vfxPhaseDuration(timing, 'long-ky-lenh-chu', 'ultimate', original / (hero.battle.tempo?.ultimate || 1));
  assert.equal(wall, original, 'one source ms per wall ms');
  const tube = hero.battle?.clips?.['vfx-ult-tube'] || null;
  const gap = (ult.hits[1] - ult.hits[0]) * wall / original;
  assert.ok(gap >= 80, `spears ${gap} ms apart`);
  if (tube) assert.ok(tube.frames * tube.frameMs * wall / original >= 2900);
});
