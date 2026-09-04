import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const contract = JSON.parse(await readFile(new URL('content/hero-ui-readmodel-v1.json', root), 'utf8'));
const adapter = await readFile(new URL('scripts/hero-ui-readmodel-v1.mjs', root), 'utf8');
const build = await readFile(new URL('scripts/build-static.mjs', root), 'utf8');
const index = await readFile(new URL('index.html', root), 'utf8');

test('Hero UI read-model contract exposes progression fields without owning writes', () => {
  assert.equal(contract.schema, 'hon-viet-hero-ui-read-model/v1');
  assert.equal(contract.screen, 'heroDetailScreen');
  assert.deepEqual(contract.fields, ['heroId', 'level', 'stars', 'awakening', 'nextLevelCost', 'nextStarCost', 'nextAwakenCost', 'awakeningGate']);
  assert.equal(contract.readOnly, true);
  assert.equal(contract.ownership.buttons, 'legacy-handler');
});

test('Hero UI adapter mounts a state-backed panel and refreshes after legacy actions', () => {
  assert.match(adapter, /hvHeroProgressionReadModel/);
  assert.match(adapter, /HonVietHeroProgressionV1/);
  assert.equal(contract.storageKey, 'mong_gioi_save_v1');
  assert.match(adapter, /nextLevelCost/);
  assert.match(adapter, /setInterval\(mount,900\)/);
  assert.match(build, /hero-ui-readmodel-v1\.mjs/);
  assert.match(index, /id="heroDetailScreen"/);
  assert.match(index, /function renderHeroDetail\(id\)/);
});

test('Hero UI read model does not change campaign flow or persistence ownership', () => {
  assert.match(adapter, /Panel chỉ đọc snapshot domain/);
  assert.match(adapter, /handler legacy xử lý ghi\/lưu/);
  assert.match(index, /P\.campaignStages\[idx\]=stageIndex\+1/);
  assert.match(index, /endChapter\(\{referenceLoop:true,autoContinue:true\}\)/);
});
