import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHeroCommandBus, createUpgradeHeroCommand, validateUpgradeHero } from '../src/combat-domain/index.mjs';

const root = new URL('../', import.meta.url);
const contract = JSON.parse(await readFile(new URL('content/hero-command-v1.json', root), 'utf8'));
const adapter = await readFile(new URL('scripts/hero-command-adapter-v1.mjs', root), 'utf8');
const build = await readFile(new URL('scripts/build-static.mjs', root), 'utf8');
const campaign = await readFile(new URL('index.html', root), 'utf8');
const context = {
  heroes: { 'dinh-loi': { owned: true, level: 2, stars: 2, awakening: 0 } },
  progressions: { 'dinh-loi': { heroId: 'dinh-loi', level: 2, stars: 2, awakening: 0 } },
  resources: { gold: 120, shards: 40, dreamEssence: 0 },
};

test('UpgradeHero contract separates validation from legacy persistence', () => {
  assert.deepEqual(contract.commands, ['UpgradeHero']);
  assert.deepEqual(contract.operations, ['levelUp', 'starUp', 'awaken']);
  assert.equal(contract.uiEventName, 'honviet:upgrade-hero-request');
  assert.equal(contract.ownership.execution, 'legacy-handler');
  assert.equal(contract.ownership.persistence, 'legacy-runtime');
});

test('UpgradeHero accepts levelUp and starUp using HeroProgression rules', () => {
  const bus = createHeroCommandBus();
  const level = bus.dispatch(createUpgradeHeroCommand({ commandId: 'l1', heroId: 'dinh-loi', operation: 'levelUp' }), context);
  assert.equal(level.accepted, true);
  assert.equal(level.result.state.level, 3);
  const star = bus.dispatch(createUpgradeHeroCommand({ commandId: 's1', heroId: 'dinh-loi', operation: 'starUp' }), context);
  assert.equal(star.accepted, true);
  assert.equal(star.result.state.stars, 3);
});

test('UpgradeHero rejects not-owned, gate, resource and duplicate commands', () => {
  const bus = createHeroCommandBus();
  const base = createUpgradeHeroCommand({ commandId: 'bad', heroId: 'dinh-loi', operation: 'levelUp' });
  assert.equal(validateUpgradeHero(base, { ...context, heroes: { 'dinh-loi': { owned: false } } }).reason, 'hero-not-owned');
  assert.equal(validateUpgradeHero({ ...base, operation: 'awaken' }, context).reason, 'awakening-gate');
  assert.equal(validateUpgradeHero(base, { ...context, resources: { gold: 0 } }).reason, 'insufficient-gold');
  assert.equal(bus.dispatch(base, context).accepted, true);
  assert.equal(bus.dispatch(base, context).reason, 'duplicate-command');
});

test('Hero command adapter hooks detail buttons before legacy handlers', () => {
  assert.match(adapter, /dispatchHeroUpgradeCommand/);
  assert.match(adapter, /HonVietHeroCommandV1/);
  assert.match(adapter, /levelUpHero/);
  assert.match(adapter, /starUpHero/);
  assert.match(adapter, /awakenHero/);
  assert.match(adapter, /commandId:'upgrade:/);
  assert.match(build, /hero-command-adapter-v1\.mjs/);
  assert.match(campaign, /P\.campaignStages\[idx\]=stageIndex\+1/);
});
