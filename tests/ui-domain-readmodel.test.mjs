import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const contract = JSON.parse(await readFile(new URL('content/ui-readmodel-v1.json', root), 'utf8'));
const adapter = await readFile(new URL('scripts/ui-domain-readmodel-v1.mjs', root), 'utf8');
const build = await readFile(new URL('scripts/build-static.mjs', root), 'utf8');
const index = await readFile(new URL('index.html', root), 'utf8');

test('UI read-model contract maps Formation and Inventory to the correct screens', () => {
  assert.equal(contract.schema, 'hon-viet-ui-read-model/v1');
  assert.equal(contract.screens.team.source, 'RosterState + Formation');
  assert.equal(contract.screens.bag.source, 'InventoryState + ItemDomain');
  assert.equal(contract.storageKey, 'mong_gioi_save_v1');
  assert.equal(contract.readOnly, true);
});

test('adapter mounts domain panels without replacing legacy screen renderers', () => {
  assert.match(adapter, /hvDomainTeamReadModel/);
  assert.match(adapter, /hvDomainBagReadModel/);
  assert.match(adapter, /HonVietUIDomainReadModelV1/);
  assert.match(adapter, /HonVietRosterFormationV1/);
  assert.match(adapter, /HonVietInventoryItemV1/);
  assert.match(adapter, /setInterval\(mount,1200\)/);
  assert.match(build, /ui-domain-readmodel-v1\.mjs/);
  assert.match(index, /id="teamScreen"/);
  assert.match(index, /id="bagScreen"/);
});

test('Formation and Inventory read models stay read-only and campaign flow is unchanged', () => {
  assert.match(adapter, /persistence legacy/);
  assert.match(adapter, /snapshot\(\)/);
  assert.match(index, /P\.campaignStages\[idx\]=stageIndex\+1/);
  assert.match(index, /endChapter\(\{referenceLoop:true,autoContinue:true\}\)/);
});
