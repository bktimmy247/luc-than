import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createSplusFixture } from '../scripts/build/splus-runtime.mjs';
import { SPLUS_HEROES } from '../src/domain/hero/splus-catalog.mjs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('L149-T1: live battles play at full timing; QA and S+ fixtures stay compressed', () => {
  const index = read('index.html');
  assert.match(index, /timingScale:\s*qaMode\s*\?\s*0\.035\s*:\s*1/);
  assert.doesNotMatch(index, /timingScale:\s*qaMode\s*\?\s*0\.035\s*:\s*0\.45/);
  const other = createSplusFixture(SPLUS_HEROES, 'hero_splus_mang_xa');
  const linh = createSplusFixture(SPLUS_HEROES, 'hero_splus_linh_dong');
  assert.equal(other.timingScale, 0.35);
  assert.equal(linh.timingScale, 0.35);
});

test('L149-T2: embedded battles start at 1× so one action can finish', () => {
  const battle = read('battle.html');
  assert.match(battle, /state\.speed = 1;/);
  assert.doesNotMatch(battle, /state\.speed = EMBEDDED \? 3 : 1;/);
  assert.match(battle, /id="embeddedSpeedBadge"[^>]*>×1</);
});

test('L149-T3: rest between actors is readable and auto waits for the action', () => {
  const battle = read('battle.html');
  const rest = battle.match(/turnRest:\s*(\d+)/);
  assert.ok(rest, 'turnRest exists');
  // S6-core-chain-K1: battle-turn-pacing-v1 is folded into source battle.html. The
  // artificial scheduler rest is gone (480 -> 80) because the signed authored recovery
  // clip supplies the readable beat; the extra 120ms post-action sleep is removed too.
  assert.equal(Number(rest[1]), 80, 'scheduler rest is the folded 80ms beat');
  assert.doesNotMatch(battle, /if\(!await sleepVisualMilliseconds\(120,battleId\)\)return;/, 'artificial post-action sleep stays removed');
  // S6-coupled: the await moved into __hvRunAiTurn (folded battle-ai-progress); commas may be unspaced.
  assert.match(battle, /await performAction\(actor,\s*intent\.action,\s*intent\.target\)/);
  assert.doesNotMatch(battle, /void performAction\(actor, intent\.action, intent\.target\)/);
});

test('L149-T4: initiative owner is unchanged', () => {
  const battle = read('battle.html');
  assert.match(battle, /state\.queue = Core\.buildTurnOrder\(units\)/);
});
