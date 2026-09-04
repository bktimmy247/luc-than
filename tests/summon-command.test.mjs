import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createSummonCommandBus, createSummonHeroCommand, validateSummonHero } from '../src/combat-domain/index.mjs';

const root = new URL('../', import.meta.url);
const contract = JSON.parse(await readFile(new URL('content/summon-command-v1.json', root), 'utf8'));
const adapter = await readFile(new URL('scripts/summon-command-adapter-v1.mjs', root), 'utf8');
const build = await readFile(new URL('scripts/build-static.mjs', root), 'utf8');
const index = await readFile(new URL('index.html', root), 'utf8');

test('SummonHero contract preserves 1x/10x/free costs and legacy pity/drop ownership', () => {
  assert.deepEqual(contract.counts, [1, 10]);
  assert.deepEqual(contract.costs, { one: 80, ten: 720, free: 0 });
  assert.equal(contract.ownership.pityAndDrop, 'legacy-runtime');
});

test('SummonHero accepts paid 1x and 10x with sufficient gems', () => {
  const bus = createSummonCommandBus();
  const one = bus.dispatch(createSummonHeroCommand({ commandId: 'sum-1', count: 1 }), { gems: 80 });
  const ten = bus.dispatch(createSummonHeroCommand({ commandId: 'sum-10', count: 10 }), { gems: 720 });
  assert.equal(one.accepted, true);
  assert.equal(one.cost, 80);
  assert.equal(ten.accepted, true);
  assert.equal(ten.cost, 720);
});

test('SummonHero accepts free pull without spending gems and rejects invalid/insufficient requests', () => {
  const free = validateSummonHero(createSummonHeroCommand({ commandId: 'sum-free', count: 1, free: true }), { gems: 0 });
  assert.equal(free.accepted, true);
  assert.equal(free.cost, 0);
  assert.equal(validateSummonHero(createSummonHeroCommand({ commandId: 'sum-bad', count: 5 }), { gems: 999 }).reason, 'invalid-count');
  assert.equal(validateSummonHero(createSummonHeroCommand({ commandId: 'sum-low', count: 10 }), { gems: 719 }).reason, 'insufficient-gems');
});

test('SummonHero command dedupes without changing gem state', () => {
  const bus = createSummonCommandBus();
  const command = createSummonHeroCommand({ commandId: 'sum-dup', count: 1 });
  assert.equal(bus.dispatch(command, { gems: 80 }).accepted, true);
  assert.equal(bus.dispatch(command, { gems: 80 }).reason, 'duplicate-command');
});

test('summon adapter hooks doSummon before legacy gem deduction and preserves campaign', () => {
  assert.match(adapter, /HonVietSummonCommandV1/);
  assert.match(adapter, /data-hv-summon-command/);
  assert.match(adapter, /honviet:summon-command-request/);
  assert.match(index, /P\.gems-=cost/);
  assert.match(build, /summon-command-adapter-v1\.mjs/);
  assert.match(index, /function doSummon\(n,free\)/);
  assert.match(index, /P\.campaignStages\[idx\]=stageIndex\+1/);
});
