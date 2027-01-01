import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import Core from '../src/domain/combat/hon-viet-core.mjs';
import { createSplusCombat } from '../src/domain/combat/splus-mechanics.mjs';
import { SPLUS_HEROES, SPLUS_EXTRA_HEROES } from '../src/domain/hero/splus-catalog.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = rel => readFileSync(join(root, rel), 'utf8');
const ALL = [...new Map([...SPLUS_HEROES, ...SPLUS_EXTRA_HEROES].map(h => [h.id, h])).values()];

function rng(seed) { let x = seed >>> 0; return () => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x / 4294967296; }; }

function playMatch(seed, S, teams) {
  const units = [];
  teams.forEach((keys, ti) => {
    const team = ti ? 'enemy' : 'player';
    keys.forEach((h, slot) => {
      const m = 1 + ((seed * 31 + slot * 7 + ti * 3) % 10) / 10;
      const hp = Math.round(2000 * m) * S, atk = Math.round(180 * m) * S, def = Math.round(50 * m) * S;
      units.push({ id: `${team}:${slot}`, sourceId: h.id, team, slot, archetype: h.role, hp, maxHp: hp, atk, def, statScale: S,
        energy: 35, accuracy: 100, evasion: 0, crit: 25, critRes: 0, critDamage: 1.55, statuses: [] });
    });
  });
  let queue = [];
  const engine = createSplusCombat({ units, mutate: true, rng: rng(seed * 7919 + 13), onEvent: e => {
    if (e.type === 'extraTurn') queue.unshift(e.sourceId);
    if (e.type === 'actionDelay') { const i = queue.indexOf(e.targetId); if (i >= 0) queue.push(...queue.splice(i, 1)); }
  } });
  engine.start();
  const objective = Core.normalizeBattleObjective({ type: 'challenge', maxRounds: 15 });
  const evaluate = round => Core.evaluateBattleObjective(objective, { round,
    players: units.filter(u => u.team === 'player' && u.hp > 0), enemies: units.filter(u => u.team === 'enemy' && u.hp > 0) });
  const done = (end, round) => ({ winner: end.winner, round, hp: units.map(u => u.hp / u.maxHp) });
  for (let round = 1; round <= 15; round++) {
    engine.beginRound(round); queue = Core.buildTurnOrder(units).slice();
    while (queue.length) {
      const id = queue.shift(), u = engine.unit(id);
      if (!u || u.hp <= 0) continue;
      engine.beginTurn(id);
      const action = engine.chooseAction(id);
      if (action) { const t = engine.targets(id, action)[0]; if (t) engine.act(id, action, t.id); }
      const end = evaluate(round); if (end) return done(end, round);
    }
    engine.finishRound();
    const end = evaluate(round); if (end) return done(end, round);
  }
  return done(evaluate(16), 15);
}

test('×10 combat stats give the same damage per hit, scaled by 10', () => {
  for (let i = 0; i < 400; i++) {
    const r = k => ((Math.imul(i + 1, 2654435761) >>> 0) * (k + 3) % 1000) / 1000;
    const a = { atk: 80 + r(1) * 1200, def: 20 + r(2) * 400, hp: 1000, maxHp: 1000, crit: 20, critDamage: 1.55, accuracy: 100, statuses: [], archetype: 'striker', team: 'player' };
    const t = { atk: 100, def: 10 + r(3) * 500, hp: 1000, maxHp: 1000, evasion: 0, critRes: 0, statuses: [], archetype: 'guardian', team: 'enemy' };
    const rolls = { hit: 0, variance: r(4), crit: r(5) }, mult = 0.5 + r(6) * 2.5;
    const x = Core.calculateDamageDetailed(a, t, mult, rolls);
    const sc = u => ({ ...u, atk: u.atk * 10, def: u.def * 10, hp: u.hp * 10, maxHp: u.maxHp * 10, statScale: 10 });
    const y = Core.calculateDamageDetailed(sc(a), sc(t), mult, rolls);
    assert.equal(y.critical, x.critical);
    assert.ok(Math.abs(y.amount / 10 - x.amount) / x.amount < 0.02, `hit ${i}: ${x.amount} vs ${y.amount}`);
  }
});

test('×10 combat stats never change who wins an S+ match', () => {
  let same = 0;
  // Rounding again (see the ×37 test below): seed 38 since Hồi Khắc joined the roster, where Tuyết Vô Ngân's ulti in
  // round 4 kills Hồ Lô at ×1 and leaves half a point of HP at ×10. Every new hero reshuffles these teams, so which
  // close match turns is luck: with Xuyên Sơn it is 32 and 37 (she plays in neither) and no other up to 240; over 3130
  // random matches it is 8, no hero standing out. 240 matches and at most 3 is a tighter rate than the former 1 in 60.
  const flipped = [];
  for (let seed = 1; seed <= 240; seed++) {
    const pick = k => ALL[(seed * 13 + k * 29) % ALL.length];
    const teams = [[0, 1, 2, 3, 4, 5].map(pick), [6, 7, 8, 9, 10, 11].map(pick)];
    const a = playMatch(seed, 1, teams), b = playMatch(seed, 10, teams);
    if (b.winner !== a.winner) flipped.push(seed);
    if (a.round === b.round && Math.max(...a.hp.map((v, i) => Math.abs(v - b.hp[i]))) < 0.02) same++;
  }
  assert.ok(flipped.length <= 3, `winner changed for seeds ${flipped}`);
  assert.ok(same >= 220, `only ${same}/240 matches played out the same`);
});

test('statScale defaults to 1 for units without it', () => {
  assert.equal(Core.statScale({}), 1);
  assert.equal(Core.statScale({ statScale: 0 }), 1);
  assert.equal(Core.statScale({ statScale: 10 }), 10);
});

test('index.html scales battle units ×10 and maps results back to base HP', () => {
  const html = read('index.html');
  assert.match(html, /const COMBAT_STAT_SCALE = 10;/);
  assert.match(html, /statScale: COMBAT_STAT_SCALE,/);
  assert.match(html, /\(Number\(unit\.hp\) \|\| 0\) \/ statScale/);
});

test('battle.html sends statScale back with each unit result', () => {
  const html = read('battle.html');
  assert.match(html, /statScale: Core\.statScale\(unit\),/);
  assert.match(html, /function statScale\(unit\)/);
});

function battleScaleRuntime() {
  const html = read('index.html');
  const start = html.indexOf('  const BATTLE_TYPICAL_HIT = ');
  const end = html.indexOf('  function normalizeCombatant(');
  assert.ok(start > 0 && end > start, 'battle stat scale block not found');
  return new Function('COMBAT_STAT_SCALE', `${html.slice(start, end)}; return { BATTLE_TYPICAL_HIT, battleStatScaleFor, withBattleStatScale, rescaleBattleHero };`)(10);
}

test('a weak early battle is scaled up so a typical hit reads in thousands', () => {
  const R = battleScaleRuntime();
  const unit = (team, atk, def, hp) => ({ team, hp: hp * 10, atk: atk * 10, def: def * 10, statScale: 10 });
  const early = [0, 1, 2].map(() => unit('player', 60, 20, 500)).concat([0, 1, 2].map(() => unit('enemy', 45, 15, 400)));
  const scaled = R.withBattleStatScale(early);
  const S = scaled[0].statScale;
  assert.ok(S > 10, `scale ${S}`);
  assert.ok(scaled.every(u => u.statScale === S), 'one scale for every unit in a battle');
  assert.equal(scaled[0].hp, 500 * S);
  const hit = 60 * S * 100 / (100 + 15 * 0.82);
  assert.ok(hit >= R.BATTLE_TYPICAL_HIT * 0.8 && hit <= R.BATTLE_TYPICAL_HIT * 1.4, `typical hit ${hit}`);
  const strong = [0, 1].map(() => unit('player', 5000, 300, 90000)).concat([0, 1].map(() => unit('enemy', 5000, 300, 90000)));
  assert.equal(R.battleStatScaleFor(strong), 10, 'never below ×10');
  assert.deepEqual(R.rescaleBattleHero(unit('player', 60, 20, 500), S), scaled[0]);
});

test('a bigger battle scale never changes who wins an S+ match', () => {
  let same = 0;
  // Rounding can leave a foe on a sliver of HP at one scale and dead at the other (seed 37 since Lãng Thạch joined the
  // roster: Lăng Nguyệt's passive on Tỏa Liên, round 4). One close match in 40 may turn on that, not more.
  const flipped = [];
  for (let seed = 1; seed <= 40; seed++) {
    const pick = k => ALL[(seed * 17 + k * 31) % ALL.length];
    const teams = [[0, 1, 2, 3, 4, 5].map(pick), [6, 7, 8, 9, 10, 11].map(pick)];
    const a = playMatch(seed, 10, teams), b = playMatch(seed, 37, teams);
    if (b.winner !== a.winner) flipped.push(seed);
    if (a.round === b.round && Math.max(...a.hp.map((v, i) => Math.abs(v - b.hp[i]))) < 0.02) same++;
  }
  assert.ok(flipped.length <= 1, `winner changed for seeds ${flipped}`);
  assert.ok(same >= 36, `only ${same}/40 matches played out the same`);
});

test('the support hero pool uses the same battle scale as the units on the field', () => {
  assert.match(read('index.html'), /rescaleBattleHero\(poolHeroToBattle\(id,def,index\),heroes\[0\]\?\.statScale\|\|COMBAT_STAT_SCALE\)/);
});
