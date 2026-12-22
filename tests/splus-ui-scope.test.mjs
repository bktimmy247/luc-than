import test from 'node:test';
import assert from 'node:assert/strict';
import { SPLUS_ATLASES, SPLUS_SKILL_ICONS, SPLUS_ATLAS_ROW } from '../src/domain/hero/splus-profiles.mjs';
import { SPLUS_HEROES } from '../src/domain/hero/splus-catalog.mjs';
import { createSplusMechanics } from '../src/domain/combat/splus-mechanics.mjs';
import { createSplusFixture } from '../scripts/build/splus-runtime.mjs';

function engineFor(heroId) {
  const fixture = createSplusFixture(SPLUS_HEROES, heroId);
  const engine = createSplusMechanics({
    units: fixture.heroes,
    rng: () => 0.5,
  });
  engine.start();
  return { fixture, engine };
}

test('S+ atlas rects keep a source-pixel gutter on every side of each cell', () => {
  const expected = { x: 12, y: 12 };
  for (const icon of SPLUS_SKILL_ICONS) {
    assert.deepEqual(icon.crop, expected, `${icon.id} declares its crop gutter`);
    const atlas = SPLUS_ATLASES[icon.element];
    // Kept heroes keep their original atlas row after the 39 unused S+ heroes were removed (owner 21/12/2026).
    const rowIndex = SPLUS_ATLAS_ROW[SPLUS_HEROES.find(hero => hero.id === icon.heroId).key];
    const row = atlas.rows[rowIndex];
    const column = ['passive', 'skill', 'ultimate'].indexOf(icon.slot);
    const cellX = column * 274;
    const cellWidth = column === 2 ? 273 : 274;
    const cellHeight = atlas.rows[rowIndex + 1] - row;
    assert.ok(icon.rect[0] >= cellX + expected.x, `${icon.id} must not expose the previous column`);
    assert.ok(icon.rect[1] >= row + expected.y, `${icon.id} must not expose the previous row`);
    assert.ok(icon.rect[2] <= cellWidth - expected.x * 2, `${icon.id} must not expose the next column`);
    assert.ok(icon.rect[3] <= cellHeight - expected.y * 2, `${icon.id} must not expose the next row`);
  }
});


