import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createEquipCommandBus, createEquipItemCommand, validateEquipItem } from '../src/combat-domain/index.mjs';

const root = new URL('../', import.meta.url);
const contract = JSON.parse(await readFile(new URL('content/equip-command-v1.json', root), 'utf8'));
const adapter = await readFile(new URL('scripts/equip-command-adapter-v1.mjs', root), 'utf8');
const build = await readFile(new URL('scripts/build-static.mjs', root), 'utf8');
const index = await readFile(new URL('index.html', root), 'utf8');
const items = [{ uid: 7, slot: 'weapon', rar: 's', lvl: 2 }];
const heroes = { 'dinh-loi': { owned: true }, locked: { owned: false } };
const slots = ['weapon', 'armor', 'helm', 'charm', 'boots'];

test('EquipItem contract keeps validation separate from legacy replacement/persistence', () => {
  assert.equal(contract.schema, 'hon-viet-equip-command/v1');
  assert.equal(contract.command, 'EquipItem');
  assert.deepEqual(contract.requiredFields, ['commandId', 'uid', 'heroId']);
  assert.equal(contract.ownership.replaceSlot, 'legacy-runtime');
});

test('valid EquipItem is accepted with item/hero/slot event', () => {
  const bus = createEquipCommandBus();
  const result = bus.dispatch(createEquipItemCommand({ commandId: 'equip-1', uid: 7, heroId: 'dinh-loi' }), { items, heroes, slots });
  assert.equal(result.accepted, true);
  assert.equal(result.event.type, 'EquipItemAccepted');
  assert.equal(result.slot, 'weapon');
});

test('EquipItem rejects unknown item, unknown/locked hero and invalid slot', () => {
  const valid = createEquipItemCommand({ commandId: 'equip-2', uid: 7, heroId: 'dinh-loi' });
  assert.equal(validateEquipItem({ ...valid, uid: 99 }, { items, heroes, slots }).reason, 'unknown-item');
  assert.equal(validateEquipItem({ ...valid, heroId: 'missing' }, { items, heroes, slots }).reason, 'unknown-hero');
  assert.equal(validateEquipItem({ ...valid, heroId: 'locked' }, { items, heroes, slots }).reason, 'hero-not-owned');
  assert.equal(validateEquipItem(valid, { items: [{ ...items[0], slot: 'ring' }], heroes, slots }).reason, 'invalid-slot');
});

test('EquipItem command dedupes without changing legacy state', () => {
  const bus = createEquipCommandBus();
  const command = createEquipItemCommand({ commandId: 'equip-dup', uid: 7, heroId: 'dinh-loi' });
  assert.equal(bus.dispatch(command, { items, heroes, slots }).accepted, true);
  assert.equal(bus.dispatch(command, { items, heroes, slots }).reason, 'duplicate-command');
  assert.equal(items[0].uid, 7);
});

test('equip adapter hooks before legacy mutation and keeps campaign intact', () => {
  assert.match(adapter, /HonVietEquipCommandV1/);
  assert.match(adapter, /data-hv-equip-command/);
  assert.match(adapter, /honviet:equip-item-request/);
  assert.match(index, /P\.equip/);
  assert.match(build, /equip-command-adapter-v1\.mjs/);
  assert.match(index, /function equipItem\(uid,heroId\)/);
  assert.match(index, /P\.campaignStages\[idx\]=stageIndex\+1/);
});
