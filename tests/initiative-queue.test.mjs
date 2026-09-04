import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { advanceInitiative, createInitiativeQueue, initiativeSnapshot, peekInitiative, refreshInitiative, removeInitiative } from '../src/combat-domain/index.mjs';

const root = new URL('../', import.meta.url);
const contract = JSON.parse(await readFile(new URL('content/initiative-queue-v1.json', root), 'utf8'));
const adapter = await readFile(new URL('scripts/initiative-queue-adapter-v1.mjs', root), 'utf8');
const build = await readFile(new URL('scripts/build-static.mjs', root), 'utf8');
const campaign = await readFile(new URL('index.html', root), 'utf8');
const fighters = [
  { id: 'slow', team: 'ally', slot: 0, speed: 50, hp: 100 },
  { id: 'fast', team: 'enemy', slot: 2, speed: 80, hp: 100 },
  { id: 'tie-b', team: 'enemy', slot: 4, speed: 60, hp: 100 },
  { id: 'tie-a', team: 'ally', slot: 3, speed: 60, hp: 100 },
  { id: 'dead', team: 'enemy', slot: 1, speed: 99, hp: 0 },
];

test('InitiativeQueue contract locks deterministic speed/slot/id ordering', () => {
  assert.deepEqual(contract.ordering, ['speed-desc', 'slot-asc', 'id-asc']);
  assert.deepEqual(contract.speedFields, ['speed', 'spd']);
  assert.equal(contract.runtimeEvent, 'honviet:initiative-snapshot');
  assert.equal(contract.ownership.scheduler, 'legacy-runtime');
});

test('queue excludes dead fighters and tie-breaks by slot then id', () => {
  const queue = createInitiativeQueue({ battleId: 'q1', fighters });
  assert.deepEqual(queue.order.map((fighter) => fighter.id), ['fast', 'tie-a', 'tie-b', 'slow']);
  assert.equal(peekInitiative(queue).id, 'fast');
});

test('advance wraps cursor and increments cycle deterministically', () => {
  let queue = createInitiativeQueue({ battleId: 'q2', fighters: fighters.slice(0, 2) });
  queue = advanceInitiative(queue);
  assert.equal(peekInitiative(queue).id, 'slow');
  queue = advanceInitiative(queue);
  assert.equal(peekInitiative(queue).id, 'fast');
  assert.equal(queue.cycle, 1);
});

test('remove and refresh preserve current identity when possible', () => {
  let queue = createInitiativeQueue({ battleId: 'q3', fighters });
  queue = advanceInitiative(queue);
  queue = removeInitiative(queue, 'fast');
  assert.equal(peekInitiative(queue).id, 'tie-a');
  queue = refreshInitiative(queue, fighters.map((fighter) => fighter.id === 'tie-a' ? { ...fighter, speed: 100 } : fighter));
  assert.equal(peekInitiative(queue).id, 'tie-a');
  assert.equal(initiativeSnapshot(queue).currentId, 'tie-a');
});

test('adapter exposes queue snapshot without replacing legacy scheduler', () => {
  assert.match(adapter, /HonVietInitiativeQueueV1/);
  assert.match(adapter, /runtimeSnapshot/);
  assert.match(adapter, /honviet:initiative-snapshot/);
  assert.match(adapter, /data-hv-initiative-runtime-snapshot/);
  assert.match(build, /initiative-queue-adapter-v1\.mjs/);
  assert.match(campaign, /P\.campaignStages\[idx\]=stageIndex\+1/);
});
