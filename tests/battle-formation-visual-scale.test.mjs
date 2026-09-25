import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const root = new URL('../', import.meta.url);
const read = rel => fs.readFileSync(new URL(rel, root), 'utf8');
const battle = read('battle.html');
const patch = read('scripts/combat-reference-presentation-v1.mjs');
const dist = fs.existsSync(new URL('dist/battle.html', root)) ? read('dist/battle.html') : battle;

function block(source, name) {
  const match = source.match(new RegExp(`const ${name} = Object\\.freeze\\(\\{([\\s\\S]*?)\\n  \\}\\);`));
  assert.ok(match, `${name} block must exist`);
  return match[1];
}
function points(source, name) {
  return [...block(source, name).matchAll(/\{ x: (\d+), y: (\d+) \}/g)]
    .map(match => ({ x: Number(match[1]), y: Number(match[2]) }));
}

test('RED: portrait formation is compact, lifted and symmetric', () => {
  const mobile = points(dist, 'MOBILE_POSITIONS');
  assert.equal(mobile.length, 12);
  const player = mobile.slice(0, 6);
  const enemy = mobile.slice(6);
  const rowGaps = [player[1].y-player[0].y, player[2].y-player[1].y, player[4].y-player[3].y, player[5].y-player[4].y];
  for (const gap of rowGaps) assert.ok(gap >= 153 && gap <= 162, `row gap ${gap} must be 10-15% tighter than 180`);
  const playerColumnGap = player[0].x-player[3].x;
  const enemyColumnGap = enemy[3].x-enemy[0].x;
  assert.ok(playerColumnGap >= 158 && playerColumnGap <= 166, `player column gap ${playerColumnGap} must be 8-12% tighter than 180`);
  assert.equal(enemyColumnGap, playerColumnGap);
  assert.ok(Math.max(...player.map(p=>p.y)) <= 670, 'bottom row must be lifted away from the action HUD');
  for (let i=0;i<6;i++) {
    assert.equal(player[i].y, enemy[i].y);
    assert.equal(player[i].x + enemy[i].x, 1600, `slot ${i+1} must mirror around world center`);
  }
});

test('RED: portrait selection is based on the rendered world crop, not a narrow phone breakpoint', () => {
  assert.match(dist, /function battleFormationForViewport\(/);
  assert.doesNotMatch(dist, /\(innerWidth\s*<\s*600\s*\?\s*MOBILE_POSITIONS\s*:\s*POSITIONS\)/);
  assert.match(dist, /battleFormationForViewport\(innerWidth,\s*innerHeight\)/);
});

test('RED: character scale has one runtime owner with explicit measured hero corrections', () => {
  assert.match(dist, /const HERO_VISUAL_SCALE = Object\.freeze\(/);
  assert.match(dist, /hero_splus_linh_dong:/);
  assert.match(dist, /hero_splus_bach_dien:/);
  assert.equal((dist.match(/function battleCharacterScale\(/g)||[]).length, 1);
  assert.doesNotMatch(dist, /innerWidth\s*<\s*600\s*\?\s*0\.(?:52|57)\s*:\s*0\.74/);
  assert.doesNotMatch(dist, /sourceSeed\s*%\s*13/);
});

test('RED: desktop formation and desktop global scale remain unchanged', () => {
  const desktop = points(dist, 'POSITIONS');
  assert.deepEqual(desktop, [
    {x:535,y:340},{x:535,y:520},{x:535,y:700},
    {x:365,y:340},{x:365,y:520},{x:365,y:700},
    {x:1065,y:340},{x:1065,y:520},{x:1065,y:700},
    {x:1235,y:340},{x:1235,y:520},{x:1235,y:700}
  ]);
  assert.match(patch, /0\.74/);
});
