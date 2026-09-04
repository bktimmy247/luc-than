import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { awaken, levelUp, normalizeHeroProgression, progressionSummary, starUp } from '../src/combat-domain/index.mjs';

const root = new URL('../', import.meta.url);
const contract = JSON.parse(await readFile(new URL('content/hero-progression-v1.json', root), 'utf8'));
const adapter = await readFile(new URL('scripts/hero-progression-adapter-v1.mjs', root), 'utf8');
const build = await readFile(new URL('scripts/build-static.mjs', root), 'utf8');
const campaign = await readFile(new URL('index.html', root), 'utf8');

test('HeroProgression contract locks caps, resources and ownership', () => {
  assert.deepEqual(contract.operations, ['levelUp', 'starUp', 'awaken']);
  assert.deepEqual(contract.caps, { level: 30, stars: 6, awakening: 3 });
  assert.deepEqual(contract.resources, ['gold', 'shards', 'dreamEssence']);
  assert.equal(contract.ownership.ui, 'legacy-handler');
});

test('levelUp uses current-level cost, clamps at cap and does not mutate input', () => {
  const input = { heroId: 'dinh-loi', level: 2, stars: 1, awakening: 0 };
  const result = levelUp(input, { gold: 120 });
  assert.equal(result.ok, true);
  assert.equal(result.cost, 120);
  assert.equal(result.state.level, 3);
  assert.equal(input.level, 2);
  assert.equal(levelUp({ level: 30 }, { gold: 999 }).reason, 'level-cap');
  assert.equal(levelUp({ level: 2 }, { gold: 119 }).reason, 'insufficient-gold');
});

test('starUp uses current-star shard cost and cap', () => {
  assert.equal(starUp({ level: 1, stars: 2 }, { shards: 40 }).state.stars, 3);
  assert.equal(starUp({ level: 1, stars: 2 }, { shards: 39 }).reason, 'insufficient-shards');
  assert.equal(starUp({ level: 1, stars: 6 }, { shards: 999 }).reason, 'star-cap');
});

test('awaken enforces level/star gate, essence cost and cap', () => {
  assert.equal(awaken({ level: 29, stars: 6 }, { dreamEssence: 999 }).reason, 'awakening-gate');
  const first = awaken({ heroId: 'dinh-loi', level: 30, stars: 6, awakening: 0 }, { dreamEssence: 30 });
  assert.equal(first.ok, true);
  assert.equal(first.cost, 30);
  assert.equal(first.state.awakening, 1);
  assert.equal(awaken({ level: 30, stars: 6, awakening: 2 }, { dreamEssence: 79 }).reason, 'insufficient-dream-essence');
  assert.equal(awaken({ level: 30, stars: 6, awakening: 3 }, { dreamEssence: 999 }).reason, 'awakening-cap');
});

test('summary exposes next costs and adapter is build-wired without campaign changes', () => {
  const summary = progressionSummary({ heroId: 'hero', level: 4, stars: 3, awakening: 0 });
  assert.equal(summary.nextLevelCost, 240);
  assert.equal(summary.nextStarCost, 60);
  assert.equal(summary.nextAwakenCost, 0);
  assert.match(adapter, /HonVietHeroProgressionV1/);
  assert.match(adapter, /levelUp/);
  assert.match(adapter, /awaken/);
  assert.match(build, /hero-progression-adapter-v1\.mjs/);
  assert.match(campaign, /P\.campaignStages\[idx\]=stageIndex\+1/);
});
