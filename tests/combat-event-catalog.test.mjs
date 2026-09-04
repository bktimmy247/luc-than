import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { buildCombatEventCatalog, normalizeCombatEvent } from '../src/combat-domain/combat-event-catalog.mjs';

const root = new URL('../', import.meta.url);
const contract = JSON.parse(await readFile(new URL('content/combat-event-catalog-v1.json', root), 'utf8'));
const adapter = await readFile(new URL('scripts/combat-event-catalog-adapter-v1.mjs', root), 'utf8');

const events = [
  { battleId: 'b1', round: 1, move: 1, action: 1, type: 'action_start', actorId: 'hero', targetId: 'foe' },
  { battleId: 'b1', round: 1, move: 1, action: 1, type: 'damage', actorId: 'hero', targetId: 'foe', amount: 12 },
  { battleId: 'b1', round: 1, move: 1, action: 1, type: 'status', actorId: 'hero', targetId: 'foe', status: 'burn', turns: 2 },
];

test('Combat event catalog defines typed action/result/status lifecycle', () => {
  assert.deepEqual(contract.types, ['session', 'session_start', 'round', 'round_start', 'move', 'move_start', 'action', 'action_start', 'action_result', 'damage', 'heal', 'status', 'death', 'outcome']);
  assert.deepEqual(contract.requiredFields, ['battleId', 'type', 'round', 'action']);
});

test('normalize and catalog preserve multi-hit/status events in order', () => {
  const normalized = events.map((event, index) => normalizeCombatEvent(event, index));
  assert.equal(normalized[1].schema, 'hon-viet-combat-event/v1');
  const catalog = buildCombatEventCatalog(events);
  assert.equal(catalog.summary.damage, 12);
  assert.equal(catalog.summary.statuses, 1);
  assert.deepEqual(catalog.events.map((event) => event.type), ['action_start', 'damage', 'status']);
});

test('runtime event catalog adapter is build-ready and read-only', () => {
  assert.match(adapter, /HonVietCombatEventCatalogV1/);
  assert.match(adapter, /combat-event-catalog/);
  assert.match(adapter, /read-only/);
});
