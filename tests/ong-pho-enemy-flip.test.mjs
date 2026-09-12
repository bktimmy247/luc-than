import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const battle = readFileSync(join(root, 'battle.html'), 'utf8');
const fn = (battle.match(/function drawOngPhoGifHero\([\s\S]*?function drawThayMoIdleQa/) || [''])[0];

test('L80-T1: drawOngPhoGifHero flips enemy Ong Pho to the left', () => {
  assert.match(fn, /function drawOngPhoGifHero/);
  assert.match(fn, /unit\.team\s*===\s*TEAM_ENEMY/);
  assert.match(fn, /context\.scale\(-1,\s*1\)/);
});

test('L80-T2: player Ong Pho is not unconditionally flipped', () => {
  assert.match(fn, /if\s*\(\s*unit\.team\s*===\s*TEAM_ENEMY\s*\)\s*context\.scale\(-1,\s*1\)/);
  const unguarded = fn.replace(/if\s*\(\s*unit\.team\s*===\s*TEAM_ENEMY\s*\)\s*context\.scale\(-1,\s*1\)/, '');
  assert.doesNotMatch(unguarded, /context\.scale\(-1/);
});

test('L80-T3: isOngPho matches tower NPC sourceHeroId', () => {
  assert.match(battle, /function isOngPho\(unit\)\{[^}]*sourceHeroId === ONG_PHO_CANONICAL_HERO_ID/);
  assert.match(readFileSync(join(root, 'src/domain/tower/tower-npc-team.mjs'), 'utf8'), /'ong_hang_pho'/);
});
