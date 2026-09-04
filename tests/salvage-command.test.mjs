import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createSalvageCommandBus, createSalvageItemCommand, salvageReward, validateSalvageItem } from '../src/combat-domain/index.mjs';

const root = new URL('../', import.meta.url);
const contract = JSON.parse(await readFile(new URL('content/salvage-command-v1.json', root), 'utf8'));
const adapter = await readFile(new URL('scripts/salvage-command-adapter-v1.mjs', root), 'utf8');
const build = await readFile(new URL('scripts/build-static.mjs', root), 'utf8');
const index = await readFile(new URL('index.html', root), 'utf8');
const item = { uid: 7, slot: 'weapon', rar: 'ss', lvl: 3 };

test('SalvageItem contract keeps reward preview separate from legacy deletion', () => {
  assert.equal(contract.schema, 'hon-viet-salvage-command/v1');
  assert.equal(contract.command, 'SalvageItem');
  assert.deepEqual(contract.rarityBase, { b: 5, a: 8, s: 12, ss: 18, ssr: 28 });
  assert.equal(contract.ownership.deleteAndGrant, 'legacy-runtime');
});

test('valid salvage returns rarity + level reward preview without mutation', () => {
  const bus = createSalvageCommandBus();
  const result = bus.dispatch(createSalvageItemCommand({ commandId: 'salvage-1', uid: 7 }), { items: [item], equippedUids: [] });
  assert.equal(result.accepted, true);
  assert.equal(result.reward, 24);
  assert.equal(salvageReward(item), 24);
  assert.equal(item.lvl, 3);
});

test('salvage rejects unknown/equipped items before deletion', () => {
  const command = createSalvageItemCommand({ commandId: 'salvage-2', uid: 7 });
  assert.equal(validateSalvageItem({ ...command, uid: 99 }, { items: [item], equippedUids: [] }).reason, 'unknown-item');
  assert.equal(validateSalvageItem(command, { items: [item], equippedUids: [7] }).reason, 'item-equipped');
});

test('duplicate salvage command is rejected', () => {
  const bus = createSalvageCommandBus();
  const command = createSalvageItemCommand({ commandId: 'salvage-dup', uid: 7 });
  const context = { items: [item], equippedUids: [] };
  assert.equal(bus.dispatch(command, context).accepted, true);
  assert.equal(bus.dispatch(command, context).reason, 'duplicate-command');
});

test('salvage adapter hooks before legacy delete/grant and keeps campaign intact', () => {
  assert.match(adapter, /HonVietSalvageCommandV1/);
  assert.match(adapter, /data-hv-salvage-command/);
  assert.match(adapter, /honviet:salvage-command-request/);
  assert.match(index, /P\.inventory=P\.inventory\.filter/);
  assert.match(build, /salvage-command-adapter-v1\.mjs/);
  assert.match(index, /function salvageItem\(uid\)/);
  assert.match(index, /P\.campaignStages\[idx\]=stageIndex\+1/);
});
