import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { prepareReleaseLantern, LANTERN_THEMES } from '../src/domain/festival/festival-run.mjs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
function slice(start, end) {
  const a = html.indexOf(start); const b = html.indexOf(end, a);
  assert.ok(a >= 0 && b > a, 'missing ' + start);
  return html.slice(a, b);
}
const src = [
  slice('function setWishHero(id){', 'function lanternGrant('),
  slice('function claimFestivalMarkMilestones(){', 'function releaseLantern('),
  'function heroStars(id){ return (P.heroes[id]&&P.heroes[id].stars)||1; }',
  'function randOf(list){ return list[0]; }'
].join('\n');

function ctx(P) {
  const c = { P, DATA: { heroes: { a: {}, b: {}, c: {}, d: {} } }, applied: [],
    FESTIVAL_MARKS: [{ n: 3, reward: { gold: 1 } }, { n: 7, reward: { gold: 2 } }, { n: 12, reward: { gold: 3 } }] };
  c.applyReward = r => c.applied.push(r);
  vm.createContext(c); vm.runInContext(src, c); return c;
}

test('free shards go to the player-chosen wish hero', () => {
  const P = { wishHero: 'a', squad: [{ id: 'b' }], heroes: { a: { owned: true, stars: 4 }, b: { owned: true, stars: 1 } } };
  assert.equal(ctx(P).freeShardTarget(), 'a');
});

test('wish hero must be owned and below 6 stars, otherwise fallback', () => {
  const P = { wishHero: 'a', squad: [{ id: 'b' }], heroes: { a: { owned: true, stars: 6 }, b: { owned: true, stars: 2 }, d: { owned: false } } };
  const c = ctx(P);
  assert.equal(c.freeShardTarget(), 'b');
  assert.equal(c.setWishHero('d'), false);
  assert.equal(c.setWishHero('b'), true);
  assert.equal(P.wishHero, 'b');
});

test('free shards go to the weakest owned squad hero, never to an unowned hero', () => {
  const P = { squad: [{ id: 'a' }, { id: 'b' }], heroes: { a: { owned: true, stars: 4 }, b: { owned: true, stars: 2 }, c: { owned: true, stars: 1 }, d: { owned: false } } };
  assert.equal(ctx(P).freeShardTarget(), 'b');
});

test('maxed squad falls back to other owned heroes below 6 stars', () => {
  const P = { squad: [{ id: 'a' }], heroes: { a: { owned: true, stars: 6 }, c: { owned: true, stars: 3 }, d: { owned: false } } };
  assert.equal(ctx(P).freeShardTarget(), 'c');
});

test('Hoa Dang lantern shard grant is 5 per roll', () => {
  assert.equal((html.match(/\['shard',5,/g) || []).length, 3);
  assert.equal((html.match(/\['shard',3,/g) || []).length, 0);
});

test('Le An milestones restart after the last one is claimed', () => {
  const P = { hoadang: { marks: 12, claimedMarks: [3, 7] } };
  const c = ctx(P);
  c.claimFestivalMarkMilestones();
  assert.equal(P.hoadang.marks, 0);
  assert.deepEqual([...P.hoadang.claimedMarks], []);
  assert.equal(c.applied.length, 1);
  P.hoadang.marks = 3; c.claimFestivalMarkMilestones();
  assert.equal(c.applied.length, 2);
});


test('domain lantern release sends shards to the wish hero (live path)', () => {
  const heroes = { a: { name: 'A', rarity: 's' }, b: { name: 'B', rarity: 'ssr' } };
  const player = { gold: 1000, gems: 0, stamina: 0, shards: {}, hoadang: { day: 1, count: 0, theme: 'duyenpho', themesUsed: [], marks: 0, claimedMarks: [], wishLog: [], setClaimed: false } };
  const r = prepareReleaseLantern(player, { day: 1, heroes, rosterIds: ['a', 'b'], rng: () => 0, stamCap: 120, wishHero: 'b' });
  assert.equal(r.ok !== false, true);
  assert.equal(r.grant.type, 'shards');
  assert.equal(r.grant.heroId, 'b');
  assert.equal(r.grant.qty, 5);
  assert.equal(LANTERN_THEMES.duyenpho.weights[0][1], 5);
});

test('festival wish UI ships GPT assets and is installed by the build', () => {
  for (const f of ['scroll', 'seal', 'btn-doi']) assert.ok(readFileSync(new URL(`../assets/ui/festival/wish/${f}.webp`, import.meta.url)).length > 1000);
  assert.match(readFileSync(new URL('../scripts/build-static.mjs', import.meta.url), 'utf8'), /festival-wish-v1\.mjs/);
});
