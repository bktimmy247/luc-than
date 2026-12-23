import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const battle = readFileSync(new URL('../battle.html', import.meta.url), 'utf8');
const hud = battle.slice(
  battle.indexOf('id="v3237-reference-battle-loop"'),
  battle.indexOf('</style>', battle.indexOf('id="v3237-reference-battle-loop"'))
);

test('L12-H1: embedded campaign HUD hides the brand topbar', () => {
  assert.match(hud, /\.embedded-battle\s+\.topbar\{[^}]*display:\s*none/i);
  assert.doesNotMatch(hud, /\.embedded-battle\s+\.topbar\{[^}]*flex:\s*0 0 auto/i);
});

test('L12-H2: campaign ribbon is compact lacquer, not mint pastel', () => {
  assert.doesNotMatch(hud, /background:#e7f4ef/i);
  assert.doesNotMatch(hud, /#d8eee6/i);
  assert.doesNotMatch(hud, /#f9fffc/i);
  assert.match(hud, /\.embedded-battle\s+\.battle-ribbon\{[^}]*min-height:\s*4[0-8]px/i);
  assert.match(hud, /\.embedded-battle\s+\.battle-ribbon\{[^}]*(#d7aa57|#163532|#0b221f|rgba\(215,\s*170,\s*87)/i);
});

test('L12-H3: dock speed and skip are 44px circular chips', () => {
  assert.match(hud, /\.reference-battle-speed\{[^}]*width:\s*44px/i);
  assert.match(hud, /\.reference-battle-speed\{[^}]*height:\s*44px/i);
  assert.match(hud, /\.reference-battle-speed\{[^}]*border-radius:\s*50%/i);
  assert.match(hud, /\.reference-battle-skip\{[^}]*width:\s*44px/i);
  assert.match(hud, /\.reference-battle-skip\{[^}]*height:\s*44px/i);
  assert.match(hud, /\.reference-battle-skip\{[^}]*border-radius:\s*50%/i);
});

test('battle top shows the round only: team boxes, phase line and turn-order strip never draw', () => {
  const hide = hud.match(/([^{}]*)\{display:none!important\}\s*$/)?.[1] || '';
  for (const part of ['.team-score', '#phaseLabel', '.turn-order']) assert.ok(hide.includes(part), part);
  assert.ok(!hide.includes('#roundLabel') && !hide.includes('.round-display'), 'the round stays');
  assert.match(hud, /\.battle-ribbon\{grid-template-columns:1fr;justify-items:center\}/);
  // Hidden, not removed: combat code writes to these nodes on every action.
  for (const id of ['playerAlive', 'enemyAlive', 'phaseLabel', 'roundLabel', 'turnOrder']) assert.match(battle, new RegExp(`id="${id}"`));
  // The field fills exactly what the ribbon leaves.
  const ribbon = [...hud.matchAll(/\.battle-ribbon\{[^}]*min-height:(\d+)px/g)].map(m => m[1]);
  const field = [...hud.matchAll(/100svh - (\d+)px/g)].map(m => m[1]);
  assert.equal(new Set([...ribbon, ...field]).size, 1, `ribbon ${ribbon} / field ${field}`);
});
