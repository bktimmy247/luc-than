// Owner 22/12/2026: "đổi cả npc ko còn nhân vật prototype nữa mà lấy các tướng làm quái thường ở toàn bộ các tính năng".
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import vm from 'node:vm';
import { NPC_ESCORTS, NPC_RIVAL_BASE, NPC_STAGE_FIT, NPC_STAND_INS, NPC_STAND_IN_FIT, npcEscortId, npcRivalFit, rosterEnemy } from '../src/domain/combat/roster-enemies.mjs';
import { HERO_TIERS, heroTierElement } from '../src/domain/hero/hero-tiers.mjs';
import { buildTowerNpcTeam, TOWER_NPC_ROSTER_12 } from '../src/domain/tower/tower-npc-team.mjs';
import { rogueEncounterUnits } from '../src/domain/expedition/expedition-run.mjs';
import { extractCatalogFromRuntimeSource } from '../src/domain/catalog/extract-catalog.mjs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const html = read('index.html');
const heroes = extractCatalogFromRuntimeSource(html).heroes;
for (const [, id, body] of html.matchAll(/^DATA\.heroes\.(\w+)=(\{.*?\});?$/gm)) heroes[id] = JSON.parse(body);
const authored = html.slice(html.indexOf('/* AUTHORED_HERO_HOST_V1 */'));
Object.assign(heroes, JSON.parse(authored.slice(authored.indexOf('{'), authored.indexOf('\n});') + 2)));
const official = JSON.parse(/const OFFICIAL_ROSTER_12_IDS=Object\.freeze\((\[[^\]]*\])\)/.exec(html)[1]);
const retired = JSON.parse(/const RETIRED_HERO_IDS=Object\.freeze\((\[[^\]]*\])\)/.exec(html)[1]);
const roster = Object.fromEntries(official.filter(id => heroes[id]).map(id => [id, { ...heroes[id], rarity: HERO_TIERS[id] || heroes[id].rarity }]));
const active = official.filter(id => !retired.includes(id));
// Người đứng thay nhận máu và công theo hệ số riêng; giáp và tốc giữ nguyên. Quái vốn là tướng thật thì giữ nguyên cả bốn.
const fitted = (stats, old) => { const f = NPC_STAND_IN_FIT[old] || 1; return { ...stats, hp: Math.max(1, Math.round(stats.hp * f)), atk: Math.max(1, Math.round(stats.atk * f)) }; };
const faced = units => units.map(unit => rosterEnemy(unit, roster));

test('every retired prototype has a real stand-in of the same element, never an SSR', () => {
  assert.deepEqual(Object.keys(NPC_STAND_INS).sort(), [...retired].sort());
  for (const [old, id] of Object.entries(NPC_STAND_INS)) {
    assert.ok(active.includes(id), id);
    assert.equal(heroTierElement(roster[id]), heroTierElement(roster[old]), old + ' element');
    assert.ok(['s', 'ss'].includes(HERO_TIERS[id]), old + ' rank');
  }
});
test('a stand-in keeps the stage stats, scaled by its fit, and the name of its rank, and never inherits player progression', () => {
  const lord = { id: 'rogue_5_1_lac_yen', sourceHeroId: 'lac_yen', name: 'Đầu Lĩnh · ' + roster.lac_yen.name, row: 'front', slot: 1,
    stats: { hp: 1958, atk: 178, def: 50, spd: 112 }, skill: { name: 'Hắc Ám Chồng Tầng' } };
  const foe = rosterEnemy(lord, roster);
  assert.equal(foe.sourceHeroId, NPC_STAND_INS.lac_yen);
  assert.equal(foe.name, 'Đầu Lĩnh · ' + roster[foe.sourceHeroId].name);
  assert.deepEqual(foe.stats, fitted(lord.stats, 'lac_yen'));
  assert.equal(lord.stats.hp, 1958, 'the stage definition is not touched');
  for (const id of retired) assert.ok(NPC_STAND_IN_FIT[id] > .4 && NPC_STAND_IN_FIT[id] <= 1, id);
  assert.deepEqual(rosterEnemy({ sourceHeroId: 'nyx', id: 'x', stats: lord.stats }, roster).stats, lord.stats);
  assert.equal(foe.skill, lord.skill);
  assert.equal(foe.rosterEnemy, true);
  assert.equal(rosterEnemy({ sourceHeroId: 'nyx', id: 'x' }, roster).sourceHeroId, 'nyx');
});
test('the extra stage fit touches only its own stage, and only the stand-ins in it', () => {
  // 1-11: Đăng Lung Ngư Nữ, Xích Nhật Đao Đồng, Thạch Diện Phật Tử đứng thay; Đình Lôi vốn là tướng thật nên giữ nguyên chỉ số.
  const stats = { hp: 1000, atk: 1000, def: 17, spd: 92 }, at = id => rosterEnemy({ id, stats }, roster);
  assert.deepEqual(Object.keys(NPC_STAGE_FIT), ['lt_seal_0_10']);
  for (const [slot, old] of ['thuy_nuong_roi_nuoc', 'hong_lien_dao_nuong', 'thach_quyen'].entries()) {
    const foe = at('lt_seal_0_10_' + slot);
    assert.equal(foe.sourceHeroId, NPC_STAND_INS[old]);
    assert.equal(foe.stats.hp, Math.round(1000 * NPC_STAND_IN_FIT[old] * NPC_STAGE_FIT.lt_seal_0_10));
  }
  assert.deepEqual(at('lt_seal_0_10_3').stats, stats);
  assert.equal(at('lt_seal_0_13_0').stats.hp, Math.round(1000 * NPC_STAND_IN_FIT.cung_thu_tre));
});
test('no generated enemy id resolves to a prototype', () => {
  for (let i = 0; i < 4000; i++) {
    const foe = rosterEnemy({ id: 'lt_seal_' + i % 6 + '_' + i, stats: {} }, roster);
    assert.ok(active.includes(foe.sourceHeroId), foe.sourceHeroId);
  }
});
test('tower and expedition field six different real heroes on the stage stats', () => {
  for (const rosterIds of [official, TOWER_NPC_ROSTER_12]) for (let floor = 1; floor <= 160; floor++) {
    const team = buildTowerNpcTeam({ floor, rosterIds, heroes }), foes = faced(team), ids = foes.map(foe => foe.sourceHeroId);
    assert.ok(ids.every(id => active.includes(id)), 'floor ' + floor);
    if (rosterIds === official) assert.equal(new Set(ids).size, 6, 'floor ' + floor);
    assert.deepEqual(foes.map(foe => foe.stats), team.map(foe => fitted(foe.stats, foe.sourceHeroId)));
  }
  const list = Object.keys(heroes).slice(0, 18).map(id => ({ id, ...heroes[id] }));
  for (let floor = 1; floor <= 5; floor++) {
    const team = rogueEncounterUnits({ active: true, floor, maxFloor: 5, blessings: [], route: 'mist' }, list);
    const ids = faced(team).map(foe => foe.sourceHeroId);
    assert.ok(ids.every(id => active.includes(id)));
    assert.equal(new Set(ids).size, team.length, 'expedition floor ' + floor);
  }
});
test('arena machine rivals are real heroes at the old average strength, whatever the hero sheet says', () => {
  for (const scale of [1, 1.3]) {
    const sheet = Object.fromEntries(active.map(id => [id, { stats: Object.fromEntries(Object.entries(heroes[id].stats).map(([k, v]) => [k, v * scale])) }]));
    const fit = npcRivalFit(sheet, active);
    for (const [key, base] of Object.entries(NPC_RIVAL_BASE)) {
      const mean = active.reduce((sum, id) => sum + sheet[id].stats[key] * fit[key], 0) / active.length;
      assert.ok(Math.abs(mean - base) < 1e-6, key);
    }
  }
  assert.deepEqual(npcRivalFit({}, []), { hp: 1, atk: 1, def: 1, spd: 1 });
  assert.doesNotMatch(html, /const ids=Object\.keys\(DATA\.heroes\);\s*P\.arena\.rivals=/);
  for (const file of ['src/ui/arena-runtime.js', 'src/ui/folded/arena-runtime-v1-body.html']) {
    const source = read(file);
    assert.match(source, /const ids = npcHeroIds\(\);/);
    assert.match(source, /P\.arena\?\.rivals\?\.length && !stale/);
  }
});
test('the escorted storyteller borrows a hero who is not in the squad', () => {
  assert.equal(npcEscortId([]), NPC_ESCORTS[0]);
  assert.ok(NPC_ESCORTS.every(id => active.includes(id)));
  for (let n = 1; n < NPC_ESCORTS.length; n++) assert.ok(!NPC_ESCORTS.slice(0, n).includes(npcEscortId(NPC_ESCORTS.slice(0, n))));
  assert.doesNotMatch(html, /esc\.sourceHeroId='escort_dreamer_npc'/);
});
test('the shipped page embeds this module unchanged', () => {
  const domain = read('src/domain/combat/roster-enemies.mjs').replace(/^export /gm, '');
  assert.ok(html.includes('/* HV_ROSTER_ENEMIES_V1 */\n' + domain));
});
test('campaign map walkers and preparation bosses use shipped art, never the generic pose sheets', () => {
  const scene = read('src/ui/folded/afk-chest-runtime-v1-body.html');
  const walkers = JSON.parse(/const CAMPAIGN_MAP_FOES=Object\.freeze\((\[[^\]]*\])\)/.exec(scene)[1].replaceAll("'", '"'));
  assert.equal(new Set(walkers).size, 6);
  for (const id of walkers) assert.ok(active.includes(id) && !['ssr'].includes(HERO_TIERS[id]), id);
  for (const id of retired) assert.ok(!scene.includes('"' + id + '":{"src"'), id);
  for (const source of [scene, read('src/ui/campaign-scene.js')]) {
    const block = source.slice(source.indexOf('const STORY_BOSS_IDLE'), source.indexOf('const escapeScene ='));
    const box = vm.createContext({});
    vm.runInContext(block + ';globalThis.spec=storyBossSpec', box);
    for (const name of ['Sơn Tặc Đầu Đảng', 'Hộ Pháp Ba Đầu', 'Thủy Trại Chúa', 'Hương Chủ Luyện Đan', 'Thiên Ảnh Hắc Liên', 'Khaos']) {
      const spec = box.spec({ enemy: true, huntForm: 'story_boss', name });
      assert.ok(spec && existsSync(new URL('../' + spec.src, import.meta.url)), name);
    }
    assert.equal(box.spec({ enemy: true, name: 'Khaos' }), null);
    assert.equal(box.spec({ huntForm: 'story_boss', name: 'Khaos' }), null);
  }
});
