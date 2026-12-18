import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  ESSENCE_BY_RARITY,
  GACHA_COST1,
  GACHA_COST10,
  GACHA_DUP_SHARDS,
  GACHA_PITY_AT,
  GACHA_RATES,
  LIVE_GACHA,
  SHARD_PULL_QTY,
  SHARD_TIER,
  SPARK_SELECT,
  gachaRatesSum,
  poolOfCatalog,
  prepareSparkSelect,
  prepareSummonPull,
  rollTier,
  starterSquadAfterPull,
  STARTER_TEN_HEROES,
  SUMMON_HERO_EXCLUDED_IDS,
  validateSummonBanner
} from '../src/domain/summon/summon-pull.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const mixedHeroes = {
  ssr_a: { rarity: 'ssr', name: 'SSR A' },
  ss_a: { rarity: 'ss', name: 'SS A' },
  s_a: { rarity: 's', name: 'S A' },
  a_a: { rarity: 'a', name: 'A A' },
  b_a: { rarity: 'b', name: 'B A' }
};
const mixedIds = Object.keys(mixedHeroes);

const official12 = [
  'ong_hang_pho', 'thay_mo', 'lac_yen', 'cung_thu_tre', 'co_dao_ganh_hoi', 'phong_tu',
  'thuy_nuong_roi_nuoc', 'hong_lien_dao_nuong', 'thach_quyen', 'dinh_loi', 'luc_anh', 'to_diep'
];
const officialAllSsr = Object.fromEntries(official12.map(id => [id, { rarity: 'ssr' }]));

function rngSeq(values) {
  let i = 0;
  return () => {
    const v = values[Math.min(i, values.length - 1)];
    i += 1;
    return v;
  };
}

function player(extra = {}) {
  const heroes = {};
  for (const id of mixedIds) heroes[id] = { owned: false };
  return {
    gems: 800,
    pity: 0,
    shards: {},
    summonCount: 0,
    freePullDay: -1,
    clearedChapters: [0, 1],
    heroes,
    economy: { dreamEssence: 0, spark: 0, craftPity: 0, awakeningSpent: 0 },
    ...extra
  };
}

const pullOpts = { heroes: mixedHeroes, rosterIds: mixedIds };

test('L07-T1: live catalog frozen — rates sum 100, costs and pity unchanged', () => {
  assert.equal(GACHA_COST1, 80);
  assert.equal(GACHA_COST10, 720);
  assert.equal(GACHA_PITY_AT, 60);
  assert.equal(SPARK_SELECT, 120);
  assert.equal(gachaRatesSum(), 100);
  // Owner 18/12/2026: SSR 3% giữ nguyên, thêm SR 9% và S 18%, còn lại 70% mảnh SSR.
  assert.deepEqual(GACHA_RATES.map(([t, w]) => [t, w]), [['ssr', 3], ['ss', 9], ['s', 18], ['ssr_shard', 70]]);
  assert.equal(SHARD_TIER, 'ssr_shard');
  assert.equal(SHARD_PULL_QTY, 5);
  assert.deepEqual(GACHA_DUP_SHARDS, { ssr: 15, ss: 10, s: 6, a: 4, b: 3 });
  assert.deepEqual(ESSENCE_BY_RARITY, { ssr: 12, ss: 8, s: 5, a: 3, b: 2 });
  assert.equal(LIVE_GACHA.cost1, 80);
  assert.equal(Object.isFrozen(GACHA_RATES), true);
});

test('L07-T2: pity 60 forces SSR; rate SSR resets; player is not mutated', () => {
  const forced = rollTier({ pity: 59, rng: () => 0.99, rates: GACHA_RATES, pityAt: 60 });
  assert.equal(forced.tier, 'ssr');
  assert.equal(forced.pity, 0);
  const ssr = rollTier({ pity: 4, rng: () => 0, rates: GACHA_RATES, pityAt: 60 });
  assert.equal(ssr.tier, 'ssr');
  assert.equal(ssr.pity, 0);
  const src = player({ pity: 59, gems: 800 });
  const pull = prepareSummonPull(src, { n: 1, rng: rngSeq([0.99, 0]), ...pullOpts });
  assert.equal(pull.ok, true);
  assert.equal(pull.pulls[0].t, 'ssr');
  assert.equal(pull.pity, 0);
  assert.equal(src.pity, 59);
  assert.equal(src.gems, 800);
});

test('L07-T3: a miss gives 5 shards of an S+ hero, never a hero; free is once per day and only ×1', () => {
  const allMiss = rngSeq(Array(30).fill(0.99));
  const ten = prepareSummonPull(player(), { n: 10, rng: allMiss, ...pullOpts });
  assert.equal(ten.ok, true);
  assert.equal(ten.pulls.length, 10);
  assert.equal(ten.pulls.every(p => p.t === 'ssr_shard' && p.shard === true && p.sh === 5 && p.dup === false), true);
  assert.equal(ten.pulls.every(p => p.id === 'ssr_a'), true);
  assert.equal(ten.shards.ssr_a, 50);
  assert.equal(ten.heroes.ssr_a.owned, false);
  assert.equal(ten.economy.dreamEssence, 0);
  const badFree = prepareSummonPull(player(), { n: 10, free: true, day: 9, ...pullOpts });
  assert.equal(badFree.code, 'INVALID_COUNT');
  const free = prepareSummonPull(player(), { n: 1, free: true, day: 9, rng: rngSeq([0.5, 0]), ...pullOpts });
  assert.equal(free.ok, true);
  assert.equal(free.gemsSpent, 0);
  assert.equal(free.freePullDay, 9);
  const again = prepareSummonPull(player({ freePullDay: 9 }), { n: 1, free: true, day: 9, ...pullOpts });
  assert.equal(again.code, 'FREE_USED');
});

test('L07-P1: funds check, campaign untouched, empty official-12 pool does not debit', () => {
  const poor = prepareSummonPull(player({ gems: 40 }), { n: 1, rng: () => 0, ...pullOpts });
  assert.equal(poor.code, 'NOT_ENOUGH_GEMS');
  const ok = prepareSummonPull(player({ gems: 800, clearedChapters: [0, 1] }), { n: 1, rng: rngSeq([0.5, 0]), ...pullOpts });
  assert.equal(ok.ok, true);
  assert.equal(ok.gems, 720);
  assert.deepEqual(ok.clearedChapters, [0, 1]);
  // Owner 18/12/2026: a roster with SSR, SR and S heroes opens the banner.
  const open = prepareSummonPull(player({ gems: 800 }), {
    n: 1,
    rng: rngSeq([0.5, 0]),
    ...pullOpts
  });
  assert.equal(open.ok, true);
  assert.equal(open.pulls[0].t, 'ssr_shard');
  assert.equal(open.shards[open.pulls[0].id], 5);
  assert.equal(validateSummonBanner(GACHA_RATES, t => poolOfCatalog(mixedIds, mixedHeroes, t)).ok, true);
  // An all-SSR roster has no SR/S pool, so it locks instead of rolling an empty tier.
  const allSsr = validateSummonBanner(GACHA_RATES, t => poolOfCatalog(official12, officialAllSsr, t));
  assert.equal(allSsr.ok, false);
  assert.deepEqual(allSsr.tiers, ['ss', 's']);
  // A roster with no S+ hero still locks without debiting.
  const noSsr = { s_only: { rarity: 's' } };
  const locked = prepareSummonPull(player({ gems: 800 }), { n: 1, rng: () => 0, heroes: noSsr, rosterIds: ['s_only'] });
  assert.equal(locked.code, 'EMPTY_POOL');
  assert.equal(locked.gems, undefined);
});

test('L07-P2: new own vs duplicate shards and essence; spark increases by n', () => {
  const first = prepareSummonPull(player(), { n: 1, rng: rngSeq([0, 0]), ...pullOpts });
  assert.equal(first.ok, true);
  assert.equal(first.economy.spark, 1);
  const id = first.pulls[0].id;
  assert.equal(first.heroes[id].owned, true);
  assert.equal(first.pulls[0].dup, false);
  const src = player({ heroes: { ...player().heroes, [id]: { owned: true } }, economy: { spark: 3, dreamEssence: 0 } });
  const dup = prepareSummonPull(src, { n: 1, rng: rngSeq([0, 0]), ...pullOpts });
  assert.equal(dup.ok, true);
  assert.equal(dup.pulls[0].dup, true);
  assert.equal(dup.shards[id] > 0, true);
  assert.equal(dup.economy.spark, 4);
  assert.equal(dup.economy.dreamEssence > 0, true);
  assert.equal(src.economy.spark, 3);
});

test('L07-P3: Hồi Ức 120 picks SSR; owned converts to 30 shards + 8 essence', () => {
  const poor = prepareSparkSelect(player({ economy: { spark: 119 } }), 'ssr_a', { heroes: mixedHeroes });
  assert.equal(poor.code, 'NOT_ENOUGH_SPARK');
  const notSsr = prepareSparkSelect(player({ economy: { spark: 120 } }), 's_a', { heroes: mixedHeroes });
  assert.equal(notSsr.code, 'NOT_SSR');
  const fresh = prepareSparkSelect(player({ economy: { spark: 120 } }), 'ssr_a', { heroes: mixedHeroes });
  assert.equal(fresh.ok, true);
  assert.equal(fresh.heroes.ssr_a.owned, true);
  assert.equal(fresh.economy.spark, 0);
  assert.equal(fresh.msg.includes('gia nhập'), true);
  const owned = prepareSparkSelect(player({
    heroes: { ssr_a: { owned: true } },
    shards: {},
    economy: { spark: 120, dreamEssence: 1 }
  }), 'ssr_a', { heroes: mixedHeroes });
  assert.equal(owned.ok, true);
  assert.equal(owned.shards.ssr_a, 30);
  assert.equal(owned.economy.dreamEssence, 9);
  assert.equal(owned.economy.spark, 0);
});

const uiPath = new URL('../src/ui/summon-runtime.js', import.meta.url);
const cssPath = new URL('../src/ui/summon-screen.css', import.meta.url);
const injectPath = new URL('../scripts/build/summon-runtime.mjs', import.meta.url);

test('L07-P4: lacquer screen is wired and does not add a second hub landmark', () => {
  const ui = readFileSync(uiPath, 'utf8');
  const css = readFileSync(cssPath, 'utf8');
  const inject = readFileSync(injectPath, 'utf8');
  assert.match(ui, /prepareSummonPull/);
  assert.match(ui, /Vòng Chiêu Mộ/);
  assert.match(ui, /data-summon-pull/);
  assert.doesNotMatch(ui, /data-art-go="summon"/);
  assert.match(css, /#hvSummonRoot/);
  assert.match(css, /[.]hv-sum-grid/);
  assert.match(inject, /summon-pull[.]mjs/);
  new Function(ui);
  const build = join(root, 'scripts/build-static.mjs');
  if (existsSync(build)) {
    assert.match(readFileSync(build, 'utf8'), /build\/summon-runtime[.]mjs/);
  }
});

test('Starter ×10 (owner 2026-12-18): one gem-free ×10 for new accounts, then marked used', () => {
  const allB = () => 0.99;
  const fresh = player({ gems: 0, flags: { gachaStart20261218: true, starterTenPull: 'ready' } });
  const gift = prepareSummonPull(fresh, { n: 10, starter: true, rng: allB, ...pullOpts });
  assert.equal(gift.ok, true);
  assert.equal(gift.gems, 0);
  assert.equal(gift.pulls.length, 10);
  assert.equal(gift.flags.starterTenPull, 'used');
  // the new heroes fill the empty squad slots (Bé An can't clear 1-1 alone), rarest first, max 6
  assert.ok(Array.isArray(gift.squad) && gift.squad.length >= 1 && gift.squad.length <= 6);
  assert.equal(new Set(gift.squad.map(x => x.id)).size, gift.squad.length);
  for (const x of gift.squad) assert.ok(gift.heroes[x.id]?.owned, x.id);
  assert.equal(gift.flags.gachaStart20261218, true);
  assert.equal(fresh.flags.starterTenPull, 'ready', 'input player is not mutated');
  const again = prepareSummonPull({ ...fresh, flags: gift.flags }, { n: 10, starter: true, rng: allB, ...pullOpts });
  assert.equal(again.ok, false);
  assert.equal(again.code, 'STARTER_USED');
  const oldSave = prepareSummonPull(player(), { n: 10, starter: true, rng: allB, ...pullOpts });
  assert.equal(oldSave.ok, false);
  assert.equal(oldSave.code, 'STARTER_USED');
  assert.equal(prepareSummonPull(fresh, { n: 1, starter: true, ...pullOpts }).code, 'INVALID_COUNT');
  const paid = prepareSummonPull(player({ gems: 800, flags: { starterTenPull: 'ready' } }), { n: 10, rng: allB, ...pullOpts });
  assert.equal(paid.gems, 80);
  assert.equal(paid.flags, undefined, 'a paid ×10 leaves the gift flag alone');
});

test('Starter ×10 guarantees STARTER_TEN_HEROES new, distinct heroes even when every roll is a shard (owner 2026-12-18)', () => {
  const allShard = () => 0.99;
  const heroes = { be_an: { rarity: 'ssr' }, ...officialAllSsr, ss_a: { rarity: 'ss' }, s_a: { rarity: 's' } };
  const rosterIds = ['be_an', ...official12, 'ss_a', 's_a'];
  const fresh = {
    gems: 0, pity: 0, shards: {}, summonCount: 0, freePullDay: -1,
    heroes: { be_an: { owned: true } },
    squad: [{ id: 'be_an', row: 'front' }],
    flags: { gachaStart20261218: true, starterTenPull: 'ready' }
  };
  const gift = prepareSummonPull(fresh, { n: 10, starter: true, rng: allShard, heroes, rosterIds });
  assert.equal(gift.ok, true);
  const won = gift.pulls.filter(r => !r.shard && !r.dup);
  assert.equal(STARTER_TEN_HEROES, 3);
  assert.equal(won.length, STARTER_TEN_HEROES);
  assert.equal(new Set(won.map(r => r.id)).size, STARTER_TEN_HEROES);
  assert.ok(!won.some(r => r.id === 'be_an'), 'never hands Bé An back as a dupe');
  assert.equal(gift.pulls.filter(r => r.shard).length, 10 - STARTER_TEN_HEROES);
  assert.deepEqual(gift.squad.map(x => x.id), ['be_an', ...won.map(r => r.id)]);
  // a paid ×10 keeps the normal odds
  const paid = prepareSummonPull({ ...fresh, gems: 800 }, { n: 10, rng: allShard, heroes, rosterIds });
  assert.equal(paid.pulls.filter(r => !r.shard).length, 0);
});

test('starter squad: Bé An keeps her place, new heroes fill empty slots rarest first, dupes skipped, max 6', () => {
  const pulls = [
    { id: 'a1', t: 's', dup: false }, { id: 'r1', t: 'ssr', dup: false }, { id: 'a1', t: 's', dup: true },
    { id: 'b1', t: 'ss', dup: false }, { id: 'a2', t: 's', dup: false }, { id: 'a3', t: 's', dup: false },
    { id: 'a4', t: 's', dup: false }, { id: 'be_an', t: 'ssr', dup: true }
  ];
  const squad = starterSquadAfterPull([{ id: 'be_an', row: 'front' }], pulls);
  assert.deepEqual(squad.map(x => x.id), ['be_an', 'r1', 'b1', 'a1', 'a2', 'a3']);
  assert.deepEqual(squad.map(x => x.row), ['front', 'front', 'front', 'back', 'back', 'back']);
  assert.deepEqual(starterSquadAfterPull(null, []), []);
});

test('owner 18/12/2026: rolls land on SSR 3%, SR 9%, S 18%, SSR shards 70%', () => {
  const tierAt = r => rollTier({ pity: 0, rng: () => r, rates: GACHA_RATES, pityAt: 60 }).tier;
  assert.equal(tierAt(0.029), 'ssr');
  assert.equal(tierAt(0.031), 'ss');
  assert.equal(tierAt(0.119), 'ss');
  assert.equal(tierAt(0.121), 's');
  assert.equal(tierAt(0.299), 's');
  assert.equal(tierAt(0.301), 'ssr_shard');
  const sr = prepareSummonPull(player(), { n: 1, rng: rngSeq([0.05, 0]), ...pullOpts });
  assert.equal(sr.pulls[0].t, 'ss');
  assert.equal(sr.pulls[0].id, 'ss_a');
  assert.equal(sr.heroes.ss_a.owned, true);
  assert.equal(sr.pity, 1, 'only SSR resets pity');
});

test('owner 18/12/2026: Bé An never comes from a hero pull or Hồi Ức, but her shards still can', () => {
  assert.deepEqual(SUMMON_HERO_EXCLUDED_IDS, ['be_an']);
  const heroes = { be_an: { rarity: 'ssr' }, ...mixedHeroes };
  const ids = ['be_an', ...mixedIds];
  assert.deepEqual(poolOfCatalog(ids, heroes, 'ssr'), ['ssr_a']);
  assert.deepEqual(poolOfCatalog(ids, heroes, 'ssr_shard'), ['be_an', 'ssr_a']);
  const spark = prepareSparkSelect(player({ economy: { spark: 120 } }), 'be_an', { heroes });
  assert.equal(spark.code, 'NOT_SSR');
  const ui = readFileSync(uiPath, 'utf8');
  assert.match(ui, /SUMMON_HERO_EXCLUDED_IDS/);
  assert.match(ui, /function ratesText\(\)/);
  assert.doesNotMatch(ui, /SSR 3% · Mảnh SSR 97%/);
});
