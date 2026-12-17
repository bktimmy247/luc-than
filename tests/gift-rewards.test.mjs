import test from 'node:test';
import assert from 'node:assert/strict';
import { buildGiftRewardIndex } from '../src/domain/profile/gift-rewards.mjs';
import { redeemGiftCode, applyGiftToPlayer } from '../src/domain/profile/gift-codes.mjs';
import { createMemoryStore } from '../src/server/store.mjs';
import { createApp } from '../src/server/app.mjs';

test('L86-T1: tướng/vật phẩm mới tự vào danh sách thưởng', () => {
  const idx = buildGiftRewardIndex(
    { heroes: { luc_anh: {}, tan_tuong_72: {} }, items: { defs: { 'event.lantern': true } } },
    { skipIndexFile: true }
  );
  assert.ok(idx.heroes.includes('tan_tuong_72'));
  assert.ok(idx.heroes.includes('ong_hang_pho'));
  assert.ok(idx.items.includes('event.lantern'));
  assert.ok(idx.items.some(id => id.startsWith('equipment.weapon')));
  assert.ok(idx.pets.includes('kim-quy'));
  assert.ok(idx.currencies.includes('gold'));
});

test('L86-T2: mã tặng ghi trang bị vào kho đồ, linh thú Trợ Trận vào pets.levels, đạo cụ vào túi', () => {
  const cat = {
    EVENT: {
      label: 'Quà event',
      items: { 'equipment.weapon.ssr': 1, 'event.lantern': 3, 'material.tinh-luc': 5 },
      pets: ['kim-quy', 'meo_muop'],
      shards: { tan_tuong_72: 10 }
    }
  };
  const a = redeemGiftCode({ codes: [], bag: {}, pet: { owned: {} }, shards: {}, inventory: [], itemSeq: 4 }, 'event', cat);
  assert.equal(a.ok, true);
  assert.equal(a.player.bag['equipment.weapon.ssr'], undefined);
  assert.equal(a.player.inventory.length, 1);
  assert.deepEqual([a.player.inventory[0].uid, a.player.inventory[0].slot, a.player.inventory[0].rar], [5, 'weapon', 'ssr']);
  assert.equal(a.player.itemSeq, 5);
  assert.equal(a.player.tinh, 5);
  assert.equal(a.player.bag['material.tinh-luc'], undefined);
  assert.equal(a.player.bag['event.lantern'], 3);
  assert.equal(a.player.pets.levels['kim-quy'].lvl, 1);
  assert.equal(a.player.pet.owned['kim-quy'], undefined);
  assert.equal(a.player.pet.owned.meo_muop, true);
  assert.equal(a.player.shards.tan_tuong_72, 10);
  const b = applyGiftToPlayer({ bag: { 'event.lantern': 1 } }, { items: { 'event.lantern': 2 } });
  assert.equal(b.player.bag['event.lantern'], 3);
});

test('L86-T2b: trần cấp linh thú dùng chung PET_MAX_LEVEL, không hardcode 15', async () => {
  const { PET_MAX_LEVEL } = await import('../src/domain/equipment/account-pets.mjs');
  const capped = applyGiftToPlayer({ pets: {} }, { pets: { 'kim-quy': 999 } });
  assert.equal(capped.player.pets.levels['kim-quy'].lvl, PET_MAX_LEVEL);
  const under = applyGiftToPlayer({ pets: {} }, { pets: { 'kim-quy': 4 } });
  assert.equal(under.player.pets.levels['kim-quy'].lvl, 4);
  const fs = await import('node:fs');
  for (const f of ['src/ui/profile-runtime.js', 'src/ui/folded/profile-v1-body.html']) {
    const ui = fs.readFileSync(f, 'utf8');
    assert.doesNotMatch(ui, /Math\.min\(want, 15\)/, f);
    assert.match(ui, /const petMax = typeof PET_MAX_LEVEL === 'number' \? PET_MAX_LEVEL : 15;/, f);
    assert.match(ui, /Math\.min\(want, petMax\)/, f);
  }
  const pets = fs.readFileSync('src/domain/equipment/account-pets.mjs', 'utf8');
  assert.match(pets, new RegExp('export const PET_MAX_LEVEL = ' + PET_MAX_LEVEL + ';'));
});

test('L86-T3: GET /api/gift trả index', async () => {
  const handle = createApp({
    store: createMemoryStore(),
    secret: 'x',
    giftIndex: buildGiftRewardIndex({ heroes: { moi: {} } }, { skipIndexFile: true })
  });
  const res = await handle('GET', '/api/gift', {});
  assert.equal(res.status, 200);
  assert.ok(res.json.rewards.heroes.includes('moi'));
  assert.ok(res.json.rewards.items.length > 0);
});
