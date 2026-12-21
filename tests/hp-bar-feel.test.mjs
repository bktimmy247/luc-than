// hp-bar-feel-v1 (19/12/2026): the HP bar drop learned from the owner's reference video.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const battle = fs.readFileSync(new URL('../battle.html', import.meta.url), 'utf8');
const start = battle.indexOf('/* hp-bar-feel-v1');
const end = battle.indexOf('function drawUnitHud(', start);
const block = battle.slice(start, end);

function load(speed = 1) {
  const ctx = { TEAM_PLAYER: 'player', motionDuration: ms => ms / speed, Math };
  vm.createContext(ctx);
  vm.runInContext(block + '\nthis.api={HP_BAR_FEEL,hpBarFeelUpdate,hpBarFeelColor,hpBarFeelTransform};', ctx);
  return ctx.api;
}

test('the HP bar block sits right before drawUnitHud and is wired into the HUD and the effect loop', () => {
  assert.ok(start > 0 && end > start);
  assert.match(battle, /hpBarFeelUpdate\(unit,hpNow,delta\);\n\s+if\(!unit\.hpTween&&/);
  assert.match(battle, /drawHpBarFeel\(context,unit,unit\.x-width\/2\+3,y\+3,width-6,4,hp,hpNow\)/);
});

test('a hit leaves a lost-HP trail that holds 0.45 s, then shrinks to the bar', () => {
  const { hpBarFeelUpdate } = load();
  const u = { hp: 1000, maxHp: 1000, displayHp: 1000 };
  hpBarFeelUpdate(u, 0, 0.016);
  u.hp = 700; // the hit; displayHp still shows the old value this frame
  hpBarFeelUpdate(u, 100, 0.016);
  assert.equal(u.hpFx.lost, 1000);
  assert.equal(u.hpFx.holdUntil, 550);
  u.displayHp = 700;
  for (let t = 116; t < 550; t += 16) hpBarFeelUpdate(u, t, 0.016);
  assert.equal(u.hpFx.lost, 1000, 'held during the pause');
  for (let t = 550; t < 2000; t += 16) hpBarFeelUpdate(u, t, 0.016);
  assert.equal(u.hpFx.lost, 700, 'caught up with the bar');
});

test('chained hits keep the longest trail and a bigger hit punches harder', () => {
  const { hpBarFeelUpdate } = load();
  const u = { hp: 1000, maxHp: 1000, displayHp: 1000 };
  hpBarFeelUpdate(u, 0, 0.016);
  u.hp = 900; hpBarFeelUpdate(u, 10, 0.016); const small = u.hpFx.hitPower;
  u.displayHp = 900; u.hp = 400; hpBarFeelUpdate(u, 200, 0.016);
  assert.equal(u.hpFx.lost, 1000);
  assert.ok(u.hpFx.hitPower > small);
});

test('healing marks the sparkle time and leaves no damage trail', () => {
  const { hpBarFeelUpdate } = load();
  const u = { hp: 300, maxHp: 1000, displayHp: 300 };
  hpBarFeelUpdate(u, 0, 0.016);
  u.hp = 600; hpBarFeelUpdate(u, 50, 0.016);
  assert.equal(u.hpFx.healAt, 50);
  assert.ok(u.hpFx.lost <= 600);
});

test('shake and spring bounce fade out; game speed shortens them', () => {
  const { hpBarFeelUpdate, hpBarFeelTransform } = load(2);
  const u = { hp: 1000, maxHp: 1000, displayHp: 1000 };
  hpBarFeelUpdate(u, 0, 0.016); u.hp = 500; hpBarFeelUpdate(u, 1000, 0.016);
  assert.ok(hpBarFeelTransform(u, 1000).sy > 1.3);
  const later = hpBarFeelTransform(u, 1000 + 240);
  assert.deepEqual([later.dx, later.sx, later.sy], [0, 1, 1]);
});

test('colour follows the HP left and nothing flashes white', () => {
  const { HP_BAR_FEEL, hpBarFeelColor } = load();
  assert.equal(hpBarFeelColor({ team: 'player' }, 0.8), '#55dfbd');
  assert.equal(hpBarFeelColor({ team: 'enemy' }, 0.8), '#ff735f');
  assert.equal(hpBarFeelColor({ team: 'enemy' }, 0.5), HP_BAR_FEEL.midColor);
  assert.equal(hpBarFeelColor({ team: 'player' }, 0.2), HP_BAR_FEEL.lowColor);
  for (const [key, value] of Object.entries(HP_BAR_FEEL)) {
    if (!/Color$/.test(key)) continue;
    const [r, g, b] = [1, 3, 5].map(i => parseInt(value.slice(i, i + 2), 16));
    assert.ok(Math.min(r, g, b) < 200, key + ' is not near-white');
  }
  assert.doesNotMatch(block, /#fff\b|#ffffff|"white"/i);
});
