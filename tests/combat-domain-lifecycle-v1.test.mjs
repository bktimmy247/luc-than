import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const contract = JSON.parse(await readFile(new URL('content/combat-domain-lifecycle-v1.json', root), 'utf8'));
const patch = await readFile(new URL('scripts/combat-domain-lifecycle-v1.mjs', root), 'utf8');
const adapter = await readFile(new URL('scripts/combat-domain-adapter-v1.mjs', root), 'utf8');
const build = await readFile(new URL('scripts/build-static.mjs', root), 'utf8');
const campaign = await readFile(new URL('index.html', root), 'utf8');

test('lifecycle contract defines the operational battle boundaries', () => {
  assert.equal(contract.schema, 'hon-viet-combat-domain-lifecycle/v1');
  assert.deepEqual(contract.events, ['session_start', 'round_start', 'move_start', 'action_start', 'action_result', 'outcome']);
  assert.deepEqual(contract.dedupeKey, ['battleId', 'type', 'sequence']);
  assert.equal(contract.ownership.legacyScheduler, 'preserve-existing');
  assert.equal(contract.ownership.legacyDamageMath, 'preserve-existing');
});

test('lifecycle patch hooks reset, round, move, action, result and outcome in order', () => {
  const markers = [
    'data-hv-domain-session-start',
    'data-hv-domain-round-start',
    'data-hv-domain-move-start',
    'data-hv-domain-action-start',
    'data-hv-domain-action-result',
    'data-hv-domain-outcome',
  ];
  let previous = -1;
  for (const marker of markers) {
    const index = patch.indexOf(marker);
    assert.ok(index > previous, marker);
    previous = index;
  }
  assert.match(build, /combat-domain-lifecycle-v1\.mjs/);
});

test('lifecycle recorder deduplicates by battle/type/sequence and preserves legacy adapter', () => {
  assert.match(patch, /seen\.has\(key\)/);
  assert.match(patch, /const clone=value=>JSON\.parse\(JSON\.stringify\(value\)\)/);
  assert.match(patch, /schema:'hon-viet-domain-lifecycle-event\/v1'/);
  assert.match(adapter, /honviet:legacy-action/);
  assert.match(adapter, /data-hv-domain-basic-bridge/);
});

test('campaign remains on the existing readable flow while lifecycle telemetry is added', () => {
  assert.match(campaign, /continuous-mission-card/);
  assert.match(campaign, /TIẾP TỤC CHINH CHIẾN/);
  assert.match(campaign, /P\.campaignStages\[idx\]=stageIndex\+1/);
  assert.match(campaign, /endChapter\(\{referenceLoop:true,autoContinue:true\}\)/);
});
