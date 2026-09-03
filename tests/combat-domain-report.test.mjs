import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { buildBattleReport, createReplayProfile, normalizeLifecycleEvents, reportTotals } from '../src/combat-domain/index.mjs';

const root = new URL('../', import.meta.url);
const adapter = await readFile(new URL('scripts/combat-domain-lifecycle-v1.mjs', root), 'utf8');
const campaign = await readFile(new URL('index.html', root), 'utf8');

const events = [
  { battleId: 'b1', type: 'session_start', sequence: 0, seq: 1 },
  { battleId: 'b1', type: 'round_start', round: 1, sequence: 1, seq: 2 },
  { battleId: 'b1', type: 'move_start', round: 1, move: 1, actorId: 'dinh-loi', sequence: 1, seq: 3 },
  { battleId: 'b1', type: 'action_start', round: 1, action: 1, actorId: 'dinh-loi', sequence: 1, seq: 4 },
  { battleId: 'b1', type: 'action_result', round: 1, action: 1, targetId: 'shadow', resultType: 'damage', amount: 42, sequence: 1, seq: 5 },
  { battleId: 'b1', type: 'action_result', round: 1, action: 1, targetId: 'shadow', resultType: 'damage', amount: 42, sequence: 1, seq: 5 },
  { battleId: 'b1', type: 'outcome', outcome: 'victory', reason: 'enemies_defeated', sequence: 2, seq: 6 },
];

test('ReplayProfile normalizes stable order and removes only exact duplicate events', () => {
  const replay = createReplayProfile(events);
  assert.equal(replay.schema, 'hon-viet-replay-profile/v1');
  assert.equal(replay.battleId, 'b1');
  assert.equal(replay.eventCount, 6);
  assert.deepEqual(replay.events.map((event) => event.type), ['session_start', 'round_start', 'move_start', 'action_start', 'action_result', 'outcome']);
});

test('BattleReport creates a read model without owning legacy combat state', () => {
  const report = buildBattleReport(events);
  assert.equal(report.schema, 'hon-viet-battle-report/v1');
  assert.deepEqual(report.summary, { rounds: 1, moves: 1, actions: 1, results: 1, outcome: 'victory' });
  assert.equal(report.actions[0].actorId, 'dinh-loi');
  assert.equal(report.results[0].targetId, 'shadow');
  assert.deepEqual(reportTotals(report), { damage: 42, healing: 0 });
});

test('Normalization keeps action_start and action_result distinct at the same action sequence', () => {
  const normalized = normalizeLifecycleEvents(events);
  assert.equal(normalized.filter((event) => event.sequence === '1').length, 4);
  assert.equal(normalized.filter((event) => event.type === 'action_result').length, 1);
});

test('Runtime exposes report and replay snapshots while campaign remains unchanged', () => {
  assert.match(adapter, /window\.HonVietCombatLifecycleV1/);
  assert.match(adapter, /report,replay/);
  assert.match(campaign, /continuous-mission-card/);
  assert.match(campaign, /endChapter\(\{referenceLoop:true,autoContinue:true\}\)/);
});
