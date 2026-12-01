import test from 'node:test';
import assert from 'node:assert/strict';
import { createSplusCombat } from '../src/domain/combat/splus-mechanics.mjs';

test('Dinh Loi has basic and ultimate, never a separate skill; other heroes are unchanged', () => {
  const make = sourceId => ({id: sourceId, sourceId, team: 1, slot: 0, maxHp: 10000, hp: 10000, atk: 100, def: 30, speed: 100, energy: 100, statuses: []});
  const dinh = make('dinh_loi'), other = make('lam_vu');
  other.slot = 1;
  const enemy = {...make('enemy'), team: 2, slot: 0};
  const combat = createSplusCombat({units:[dinh,other,enemy], rng:()=>0.99});
  combat.start();
  assert.equal(combat.canUse(dinh.id, 'basic'), true);
  assert.equal(combat.canUse(dinh.id, 'ultimate'), true);
  assert.equal(combat.canUse(dinh.id, 'skill'), false);
  assert.equal(combat.canUse(other.id, 'skill'), true);
});
