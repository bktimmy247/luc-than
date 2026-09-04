import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const contract = JSON.parse(await readFile(new URL('content/combat-report-ui-v1.json', root), 'utf8'));
const adapter = await readFile(new URL('scripts/combat-report-ui-v1.mjs', root), 'utf8');
const build = await readFile(new URL('scripts/build-static.mjs', root), 'utf8');
const battle = await readFile(new URL('battle.html', root), 'utf8');

test('Combat Report UI contract maps the domain read models to resultPanel', () => {
  assert.equal(contract.schema, 'hon-viet-combat-report-ui/v1');
  assert.equal(contract.mount, 'resultPanel');
  assert.deepEqual(contract.source, ['domainReport', 'domainReplay']);
  assert.equal(contract.replayLog.maxEvents, 12);
  assert.deepEqual(contract.replayLog.eventFields, ['seq', 'type', 'actorId', 'targetId', 'resultType', 'amount']);
  assert.equal(contract.readOnly, true);
});

test('result UI adapter renders report/replay summary without owning combat logic', () => {
  assert.match(adapter, /hvCombatReportUI/);
  assert.match(adapter, /domainReport/);
  assert.match(adapter, /domainReplay/);
  assert.match(adapter, /honviet:battle-report-ready/);
  assert.match(adapter, /data-hv-report-render-hook/);
  assert.match(adapter, /data-hv-report-integrated-hook/);
  assert.match(adapter, /window\.__showIntegratedResultV6/);
  assert.match(adapter, /setTimeout\(\(\)=>window\.HonVietCombatReportUIV1\?\.mount/);
  assert.match(adapter, /renderCinematicBattleResult\(victory,state\.resultSnapshot\)/);
  assert.match(adapter, /Read-only từ event stream/);
  assert.match(build, /combat-report-ui-v1\.mjs/);
  assert.match(battle, /id="resultPanel"/);
  assert.match(battle, /id="resultIntel"/);
  assert.match(battle, /id="resultSheet"/);
});

test('replay log is collapsible, bounded and escapes event fields', () => {
  assert.match(adapter, /hv-cr-replay-toggle/);
  assert.match(adapter, /hv-cr-replay-log/);
  assert.match(adapter, /slice\(-12\)/);
  assert.match(adapter, /data-hv-replay-toggle/);
  assert.match(adapter, /data-hv-replay-log/);
  assert.match(adapter, /const esc=value/);
});

test('report panel keeps the existing Victory/Defeat result and reward composition', () => {
  assert.match(battle, /id="reportRewards"/);
  assert.match(battle, /id="resultMvpName"/);
  assert.match(battle, /id="resultSheetTitle"/);
  assert.match(battle, /id="resultPanel"/);
});
