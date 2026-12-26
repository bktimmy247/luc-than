import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadCampaignContent } from '../scripts/campaign-progression-audit.mjs';
import {
  HERO_TIERS,
  HERO_TIER_RULE,
  HERO_TIER_SPECIAL_IDS,
  applyHeroTiers,
  heroTierElement,
  heroTierLabel
} from '../src/domain/hero/hero-tiers.mjs';

const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const moduleSource = readFileSync(new URL('../src/domain/hero/hero-tiers.mjs', import.meta.url), 'utf8');

function heroesFromIndex() {
  // The inline block runs right after every hero is registered; evaluate it against a copy of the catalogue.
  const start = index.indexOf('/* HERO_TIERS_V1 */');
  const end = index.indexOf('/* /HERO_TIERS_V1 */');
  assert.ok(start > 0 && end > start, 'index.html carries the HERO_TIERS_V1 block');
  return index.slice(start, end);
}

test('owner 18/12/2026: each of the 5 elements has exactly 2 S and 4 SR, the rest SSR', () => {
  assert.deepEqual(HERO_TIER_RULE, { s: 2, ss: 4 });
  const catalog = loadCampaignContent(index);
  const retired = new Set(JSON.parse(index.match(/const RETIRED_HERO_IDS=Object\.freeze\((\[[^\]]*\])\)/)[1]));
  const active = catalog.ids.filter(id => !retired.has(id));
  assert.deepEqual([...active].sort(), Object.keys(HERO_TIERS).sort(), 'every active hero has a tier, and only those');
  const byElement = {};
  for (const id of active) {
    const he = heroTierElement(catalog.data.heroes[id]);
    assert.ok(he, id + ' maps to one of the 5 elements');
    byElement[he] ||= { ssr: 0, ss: 0, s: 0 };
    byElement[he][HERO_TIERS[id]] += 1;
  }
  assert.deepEqual(Object.keys(byElement).sort(), ['hoa', 'kim', 'moc', 'tho', 'thuy']);
  for (const [he, count] of Object.entries(byElement)) {
    assert.equal(count.s, HERO_TIER_RULE.s, he + ' S');
    assert.equal(count.ss, HERO_TIER_RULE.ss, he + ' SR');
  }
  const total = { ssr: 0, ss: 0, s: 0 };
  for (const id of active) total[HERO_TIERS[id]] += 1;
  assert.deepEqual(total, { ssr: 46, ss: 20, s: 10 });
  assert.deepEqual(HERO_TIER_SPECIAL_IDS, ['be_an']);
  assert.equal(HERO_TIERS.be_an, 'ssr');
});

test('labels read SSR / SR / S and elements fold into the 5 displayed ones', () => {
  assert.equal(heroTierLabel('ssr'), 'SSR');
  assert.equal(heroTierLabel('ss'), 'SR');
  assert.equal(heroTierLabel('s'), 'S');
  assert.equal(heroTierElement({ he: 'soul' }), 'hoa');
  assert.equal(heroTierElement({ he: 'set' }), 'kim');
  assert.equal(heroTierElement({ he: 'mong' }), 'tho');
  assert.equal(heroTierElement({ he: 'rau' }), 'moc');
  assert.equal(heroTierElement({ he: 'suong' }), 'thuy');
});

test('applyHeroTiers rewrites rarity only for listed heroes', () => {
  const heroes = { thay_mo: { rarity: 'ssr' }, dinh_loi: { rarity: 'ssr' }, retired: { rarity: 'ss' } };
  applyHeroTiers(heroes);
  assert.equal(heroes.thay_mo.rarity, 'ssr');
  assert.equal(heroes.dinh_loi.rarity, 's');
  assert.equal(heroes.retired.rarity, 'ss');
});

test('index.html inlines the same tier table and runs it before the save is built', () => {
  const block = heroesFromIndex();
  const body = moduleSource.replace(/^export \{[^}]*\};?\s*$/m, '').trim();
  assert.ok(block.includes(body), 'inline block matches src/domain/hero/hero-tiers.mjs');
  assert.match(block, /applyHeroTiers\(DATA\.heroes\);/);
  assert.ok(index.indexOf('/* /HERO_TIERS_V1 */') < index.indexOf('let P=null, MEMORY_ONLY=false;'));
  assert.match(index, /function heroStarFloor\(hero, definition\)/);
  assert.match(index, /hh\.stars=heroStarFloor\(hh,DATA\.heroes\[id\]\)/);
});
