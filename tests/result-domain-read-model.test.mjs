import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { buildBattleReport, createReplayProfile } from '../src/combat-domain/index.mjs';

const root = new URL('../', import.meta.url);
const contract = JSON.parse(await readFile(new URL('content/combat-domain-lifecycle-v1.json', root), 'utf8'));
const patch = await readFile(new URL('scripts/combat-domain-lifecycle-v1.mjs', root), 'utf8');
const campaign = await readFile(new URL('index.html', root), 'utf8');

const victoryEvents = [
  { battleId: 'result-1', type: 'session_start', sequence: 0, seq: 1 },
  { battleId: 'result-1', type: 'round_start', round: 1, sequence: 1, seq: 2 },
  { battleId: 'result-1', type: 'move_start', round: 1, move: 1, actorId: 'dinh-loi', sequence: 1, seq: 3 },
  { battleId: 'result-1', type: 'action_start', round: 1, action: 1, actorId: 'dinh-loi', sequence: 1, seq: 4 },
  { battleId: 'result-1', type: 'action_result', round: 1, action: 1, resultType: 'damage', amount: 100, targetId: 'boss', sequence: 1, seq: 5 },
  { battleId: 'result-1', type: 'outcome', outcome: 'victory', reason: 'enemy-wiped', sequence: 2, seq: 6 },
];

test('report-ready contract exposes immutable result read-model fields', () => {
  assert.equal(contract.reportReadyEventName, 'honviet:battle-report-ready');
  assert.deepEqual(contract.snapshotFields, ['domainReport', 'domainReplay']);
  assert.equal(contract.reportReadyOncePerBattle, true);
});

test('result snapshot patch reads report/replay after outcome and emits once per battle', () => {
  const snapshotIndex = patch.indexOf('domainReport:window.HonVietCombatLifecycleV1?.report?.()');
  const readyIndex = patch.indexOf('data-hv-domain-report-ready');
  assert.ok(snapshotIndex >= 0);
  assert.ok(readyIndex > snapshotIndex);
  assert.match(patch, /state\.__hvDomainReportReadyBattleId!==state\.battleId/);
  assert.match(patch, /honviet:battle-report-ready/);
});

test('victory result and replay profile are consistent read models', () => {
  const report = buildBattleReport(victoryEvents);
  const replay = createReplayProfile(victoryEvents);
  assert.equal(report.summary.outcome, 'victory');
  assert.equal(report.results[0].amount, 100);
  assert.equal(replay.eventCount, report.timeline.length);
  assert.equal(replay.events.at(-1).type, 'outcome');
});

test('campaign result chain remains unchanged by report read-model wiring', () => {
  assert.match(campaign, /P\.campaignStages\[idx\]=stageIndex\+1/);
  assert.match(campaign, /endChapter\(\{referenceLoop:true,autoContinue:true\}\)/);
  assert.match(campaign, /Tiếp tục nhiệm vụ hiện tại|TIẾP TỤC CHINH CHIẾN/);
});
