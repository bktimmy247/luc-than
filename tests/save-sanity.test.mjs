import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { buildSaveCatalog, checkSaveSanity, checkProfileSanity, HERO_MAX_LEVEL, HERO_MAX_STARS } from '../src/domain/profile/save-sanity.mjs';
import { extractCatalogFromRuntimeSource } from '../src/domain/catalog/extract-catalog.mjs';

// Ke hoach #543 viec 1.3
const source = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const catalog = buildSaveCatalog({ indexHtml: source });
function section(text, start, end) { const a = text.indexOf(start), b = text.indexOf(end, a + start.length); assert.ok(a >= 0 && b > a, start); return text.slice(a, b); }
function gameDefaultSave() {
  const cat = extractCatalogFromRuntimeSource(source);
  const code = section(source, 'function rarityBaseStars(', 'function normalizeRarityStars(') + (source.includes('function newAccountFlags(') ? section(source, 'function newAccountFlags(', '\nfunction ') : '') + section(source, 'function defaultPlayer(){', '\nfunction ') + '\nglobalThis.out=defaultPlayer();';
  const ctx = vm.createContext({ DATA: { heroes: cat.heroes, daily: { stamCap: 120 } }, SAVE_SCHEMA_VERSION: 2, today: () => 1, Date, rollQuests: () => [], weeklyQuestState: () => [] });
  vm.runInContext(code, ctx);
  return JSON.parse(JSON.stringify(ctx.out));
}
const probs = r => (r.problems || []).map(p => p.path + ':' + p.reason);

test('max constants match game code', () => {
  // Main 18/12 doi so 30 thanh hang HERO_LEVEL_CAP; chap nhan ca hai cach viet.
  assert.match(source, /heroLevel\(id\)>=(?:30|HERO_LEVEL_CAP)\) return \{ok:false,msg:"Đã đạt cấp tối đa \(30\)"/);
  const cap = source.match(/const HERO_LEVEL_CAP\s*=\s*(\d+)/);
  if (cap) assert.equal(Number(cap[1]), HERO_MAX_LEVEL);
  assert.match(source, /heroStars\(id\)>=6\) return \{ok:false,msg:"Đã đạt sao tối đa \(6★\)"\}/);
  assert.equal(HERO_MAX_LEVEL, 30); assert.equal(HERO_MAX_STARS, 6);
});

test('the game default save passes', () => {
  const save = gameDefaultSave();
  assert.ok(Object.values(save.heroes).some(h => h.owned));
  assert.deepEqual(checkSaveSanity(save, catalog), { ok: true });
});

test('negative gems, NaN, fractions, unknown hero, stars over max are caught with the right path', () => {
  const base = gameDefaultSave();
  const owned = Object.keys(base.heroes).find(id => base.heroes[id].owned);
  const cases = [
    [s => { s.gems = -1; }, 'gems:negative'],
    [s => { s.gold = NaN; }, 'gold:not-finite'],
    [s => { s.gold = Infinity; }, 'gold:not-finite'],
    [s => { s.gems = 1.5; }, 'gems:not-integer'],
    [s => { s.gold = '999'; }, 'gold:not-number'],
    [s => { s.heroes.tuong_bia = { owned: true, level: 1, stars: 1 }; }, 'heroes.tuong_bia:unknown-hero'],
    [s => { s.heroes[owned].stars = 7; }, `heroes.${owned}.stars:out-of-range`],
    [s => { s.heroes[owned].level = 31; }, `heroes.${owned}.level:out-of-range`],
    [s => { s.codes = 'ABC'; }, 'codes:not-array'],
    [s => { s.tower.best = -3; }, 'tower.best:not-non-negative-integer'],
    [s => { s.clearedChapters = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]; }, 'clearedChapters:more-than-real-chapters'],
  ];
  for (const [mutate, expected] of cases) {
    const s = structuredClone(base); mutate(s);
    const r = checkSaveSanity(s, catalog);
    assert.equal(r.ok, false, expected);
    assert.ok(probs(r).includes(expected), expected + ' got ' + probs(r).join(','));
  }
});

test('a very rich but valid save still passes', () => {
  const s = gameDefaultSave();
  Object.assign(s, { gold: 999_999_999, gems: 50_000_000, stamina: 9999, tinh: 1e7, hoat: 1e7, so: 5000 });
  for (const id of Object.keys(s.heroes)) Object.assign(s.heroes[id], { owned: true, level: 30, stars: 6 });
  s.tower.best = 999; s.tower.floor = 1000;
  s.clearedChapters = Array.from({ length: catalog.chapterCount }, (_, i) => i);
  s.codes = ['ANBADAO', 'TET2026'];
  assert.deepEqual(checkSaveSanity(s, catalog), { ok: true });
});

test('profile sanity: negative numbers, unknown hero, more than 6 in squad', () => {
  assert.equal(checkProfileSanity({ power: 900, towerBest: 3, chapter: 2, squad: [{ id: 'lac_yen', row: 'front' }] }, catalog).ok, true);
  assert.equal(checkProfileSanity({ power: -1 }, catalog).ok, false);
  assert.equal(checkProfileSanity({ chapter: 99 }, catalog).ok, false);
  assert.equal(checkProfileSanity({ squad: [{ id: 'tuong_bia' }] }, catalog).ok, false);
  assert.equal(checkProfileSanity({ squad: Array(7).fill({ id: 'lac_yen' }) }, catalog).ok, false);
});
