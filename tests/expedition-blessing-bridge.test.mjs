import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { ROGUE_BLESSINGS, rogueBlessingMods } from '../src/domain/expedition/expedition-run.mjs';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const host = read('index.html');
const combat = read('battle.html');
const snippet = (source, start, end) => {
  const from = source.indexOf(start);
  const to = source.indexOf(end, from + start.length);
  assert.ok(from >= 0 && to > from, `missing production boundary: ${start}`);
  return source.slice(from, to);
};

function selectedBonus(blessings, battleId = '__rogue', mode = 'rogue') {
  const choose = runInNewContext(
    snippet(host, 'function expeditionBlessingBonusForBattle(', '\nfunction integratedConfig(') + '\nexpeditionBlessingBonusForBattle;',
    { ST: { mode }, ROGUE_BLESSINGS: Object.values(ROGUE_BLESSINGS), rogueState: () => ({ blessings }) }
  );
  return choose(battleId);
}

function normalizeInBattle(battleId, blessingBonus = null) {
  const defaults = ['player', 'enemy'].map(team => ({ id: `${team}-0`, team, slot: 0, name: team,
    initial: 'T', archetype: 'guardian', hp: 100, atk: 12, def: 12, speed: 70 }));
  return runInNewContext(
    snippet(combat, '  const ARCHETYPE_STATS =', '\n  const configuredHeroes =') + '\nnormalizeConfiguredHero;',
    {
      TEAM_PLAYER: 'player', TEAM_ENEMY: 'enemy', DEFAULT_HEROES: defaults, KIT_LIBRARY: {},
      EMBED_CONFIG: { battleId, expeditionBlessingBonus: blessingBonus },
      Core: { clamp: (v, lo, hi) => Math.min(hi, Math.max(lo, v)), statScale: () => 1, inferFaction: () => 'test' }
    }
  );
}

test('Tâm Nhãn becomes the advertised percentage points in the real host battle payload', () => {
  const expected = rogueBlessingMods(['focus']);
  const fromHost = selectedBonus(['focus']);
  assert.equal(fromHost.accuracy, expected.accuracy * 100);
  assert.equal(fromHost.crit, expected.crit * 100);
  assert.deepEqual([fromHost.accuracy, fromHost.crit], [12, 10]);
  const withOther = selectedBonus(['blood', 'focus', 'focus', 'unknown']);
  assert.deepEqual([withOther.accuracy, withOther.crit], [12, 10]);
  assert.equal(selectedBonus(['focus'], 'ch01_01', 'campaign'), null);
  assert.equal(selectedBonus(['focus'], '__rogue', 'campaign'), null);
  assert.match(host, /expeditionBlessingBonus: expeditionBlessingBonusForBattle\(battleId\)/);
});

test('native battle grants Tâm Nhãn only to Hành Tẩu allies, without replacing archetype defaults', () => {
  const bonus = selectedBonus(['focus']);
  const normal = normalizeInBattle('__rogue');
  const blessed = normalizeInBattle('__rogue', bonus);
  const campaign = normalizeInBattle('ch01_01', bonus);
  const player = { id: 'sample', team: 'player', slot: 0, archetype: 'ranger' };
  const foe = { ...player, team: 'enemy' };
  const baseline = normal(player, 0);
  assert.deepEqual([baseline.accuracy, baseline.crit], [112, 18]);
  const buffed = blessed(player, 0);
  assert.deepEqual([buffed.accuracy, buffed.crit], [124, 28]);
  const explicit = blessed({ ...player, accuracy: 120, crit: 22 }, 0);
  assert.deepEqual([explicit.accuracy, explicit.crit], [132, 32]);
  const enemy = blessed(foe, 0);
  assert.deepEqual([enemy.accuracy, enemy.crit], [112, 18]);
  const unrelated = campaign(player, 0);
  assert.deepEqual([unrelated.accuracy, unrelated.crit], [112, 18]);
});
