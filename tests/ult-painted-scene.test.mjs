// Painted full-screen ultimates (owner 24/12/2026: "duyệt các bản ulti"; Trùng Cổ and Vạn Tượng keep theirs, Toán Bàn, Tiểu
// Linh and Tỏa Liên got their earlier ones back the same evening: "Trả lại ulti cũ"; Hỏa Tinh Lân was painted anew that night,
// "Ưng, sửa rồi quay"): the scene is
// drawn by src/runtime/ult-painters.js from pictures kept as one palette index per pixel, in two blows (the owner: when all
// is gone "thì phải còn hiệu ứng hoặc nổ lần damage nữa"), and the damage numbers stay above it.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createSplusCombat} from '../src/domain/combat/splus-mechanics.mjs';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8'), json = p => JSON.parse(read(p));
// damage of the ultimate before the scene
const HEROES = {'trung-co-dong-tu': 924, 'van-tuong-son-nhan': 924, 'hoa-tinh-lan': 994};
const hero = s => json(`assets/characters/${s}/hero.json`), ult = s => hero(s).battle.actions.ultimate;

function boot(extra = {}) {
  const g = {Math, Number, Map, Set, Array, Object, String, JSON, Promise, Uint8Array, Uint32Array, Int16Array, setTimeout, clearTimeout, console, performance: {now: () => 0}, state: {battleId: 1}, REDUCED_MOTION: false, TEAM_ENEMY: 2,
    WORLD: {width: 1600, height: 900}, getUnit: () => null, units: [], document: {createElement: () => ({getContext: () => null})}, ...extra};
  g.window = g; vm.createContext(g);
  for (const f of ['numpy-rng.js', 'vfx-clock.js', 'authored-hero.js', 'ult-acting.js', 'ult-painters.js']) vm.runInContext(read('src/runtime/' + f), g, {filename: f});
  g.authoredBodyHeight = () => 200;
  return g;
}

test('two blows on every enemy, together exactly as strong as the ultimate before', () => {
  const H = (key, team = 1, slot = 0) => ({id: `${team}:${key}`, sourceId: `hero_splus_${key}`, team, slot, hp: 1e6, maxHp: 1e6, atk: 1000, def: 200, speed: 100, energy: 100, crit: 0, accuracy: 100, statuses: []});
  for (const [s, was] of Object.entries(HEROES)) {
    const key = s.replaceAll('-', '_'), e = createSplusCombat({units: [H(key), H('a', 2, 0), H('b', 2, 1)], rng: () => .5}), u = ult(s);
    e.start(); e.act('1:' + key, 'ultimate', '2:a');
    assert.equal(u.hits.length, 2, s); assert.equal(hero(s).kit.ultimate.hits, 2, s);
    for (const t of ['2:a', '2:b']) {
      const blows = e.events.filter(x => x.type === 'damage' && x.targetId === t && x.action === 'ultimate' && !x.secondary).map(x => x.amount);
      assert.equal(blows.length, 2, s); assert.ok(Math.abs(blows[0] + blows[1] - was) <= 2, `${s}: ${blows} against ${was}`);
    }
    assert.ok(u.recovery - u.hits[1] < 2000 && u.hits[1] - u.hits[0] >= 600, s + ': the second blow is the ending');
  }
});

test('one painter per hero, and no near-white colour in its palettes', () => {
  const g = boot(), painters = vm.runInContext('ULT_PAINTERS', g);
  for (const s of Object.keys(HEROES)) {
    const a = ult(s).acting; for (const z of ['floor', 'mid', 'over']) assert.equal(typeof painters[a.painter][z], 'function', s);
    for (const p of Object.values(a.palettes)) for (const c of p.match(/.{8}/g)) assert.ok(Math.min(...[0, 2, 4].map(i => parseInt(c.slice(i, i + 2), 16))) <= 205, `${s} ${c}`);
  }
});

test('each frame of a picture is read from a clean canvas, not on top of the frame before', async () => {
  const W = 4, H = 1, cells = [[255, 0, 0, 0], [0, 255, 0, 0], [0, 0, 255, 0]]; let bits = Array(W).fill(0);
  const g = boot({document: {createElement: () => ({getContext: () => ({clearRect() { bits = bits.map(() => 0); }, drawImage(im, sx) { cells[sx / W].forEach((v, i) => { if (v) bits[i] = v; }); },
    getImageData: () => { const d = new Uint8ClampedArray(W * H * 4); bits.forEach((v, i) => d.set([200, 120, 40, v], i * 4)); return {data: d}; }})})}, fetch: async () => ({blob: async () => ({})}), createImageBitmap: async () => ({close() {}}), URL, Image: class {}});
  const st = {scene: true, painter: 'trung-co', bytes: {'vfx-ult-x': 'p'}, palettes: {p: '00000000c87828ff'}};
  const def = {slug: 't', battle: {actions: {ultimate: {acting: st}}}, clips: {'vfx-ult-x': {frames: 3, cellW: W, cellH: H, pages: [{src: 'x.webp', cols: 3, rows: 1, frames: 3}]}}};
  await g.ultActing.prepare(def, st);
  assert.deepEqual(Array.from(g.ultActing.heat.get('t|vfx-ult-x').cells, c => [c.x, c.w]), [[0, 1], [1, 1], [2, 1]]);
});

test('damage numbers are drawn once: above a painted scene, in their usual place otherwise', () => {
  const b = read('battle.html');
  assert.match(b, /if \(typeof ultActing === 'undefined' \|\| !ultActing\.numbersOnTop\(\)\) drawFloaters\(context\);/);
  assert.match(b, /if \(typeof ultActing !== 'undefined' && ultActing\.numbersOnTop\(\)\) drawFloaters\(ctx\);/);
  assert.equal(b.match(/function drawFloaters\(/g).length, 1);
  const g = boot(), s = 'trung-co-dong-tu', spec = ult(s), me = {id: 'me', team: 1, slot: 0, hp: 1, x: 535, y: 340};
  assert.equal(g.ultActing.numbersOnTop(), false);
  g.getUnit = () => me; g.authoredActions.add({kind: 'ultimate', actor: me, spec, def: {slug: s, clips: {}}, battleId: 1, start: 1, speed: 1, targets: [], acting: g.authoredActingPlan(spec.acting, me, me)});
  assert.equal(g.ultActing.numbersOnTop(), true);
});

test('the sound table the game page plays from names the new files', () => {
  const src = read('src/ui/folded/mobile-render-sfx-head.html'), table = JSON.parse(src.match(/const authoredFiles = (?:\/\*HV_AUTHORED_SFX\*\/)?(\{[^}]*\})/)[1]);
  for (const s of Object.keys(HEROES)) {
    const h = hero(s); for (const c of ult(s).sfx) assert.equal(table[c.cue], h.sfx[c.cue], c.cue);
    assert.deepEqual(Object.keys(table).filter(k => k.startsWith(s + '-ultimate')).sort(), ult(s).sfx.map(c => c.cue).sort(), s + ': no cue of the old ultimate left');
  }
});

test('owner 24/12/2026 "Trả lại ulti cũ": three heroes are back on their earlier ultimate, scene, blows and sounds together', () => {
  const src = read('src/ui/folded/mobile-render-sfx-head.html'), table = JSON.parse(src.match(/const authoredFiles = (?:\/\*HV_AUTHORED_SFX\*\/)?(\{[^}]*\})/)[1]);
  const painters = vm.runInContext('ULT_PAINTERS', boot());
  for (const [s, hits] of Object.entries({'toan-ban-thuong-nhan': 1, 'tieu-linh': 1, 'toa-lien-tu-nu': 1})) {
    const h = hero(s), u = ult(s); assert.equal(u.acting, undefined, s); assert.equal(u.hits.length, hits, s);
    assert.ok(!Object.keys(json(`assets/vfx/${s}/provenance.json`).clips).some(k => k.startsWith('vfx-ult-')), s + ': no picture of the scene left');
    assert.deepEqual(Object.keys(table).filter(k => k.startsWith(s + '-ultimate')).sort(), u.sfx.map(c => c.cue).sort(), s);
    for (const c of u.sfx) assert.equal(table[c.cue], h.sfx[c.cue], c.cue);
  }
  assert.deepEqual(Object.keys(painters).sort(), ['dang-phat-phe-hoa', 'hoa-tinh-lan', 'lang-nguyet-v8', 'loc-lua', 'mua-vang', 'nguyet-diep-kiem-tran', 'trung-co', 'van-khac', 'van-tuong']);
});

test('owner 24/12/2026 "cú nhảy vút lên ulti cũ e nên ghép vào ulti mới": Hoả Tinh Lân soars after the uppercut and comes down on the second blow', () => {
  const g = boot(), spec = ult('hoa-tinh-lan'), me = {id: 'me', team: 1, slot: 0, hp: 1, x: 535, y: 340}, foe = {id: 'f', team: 2, slot: 0, hp: 1, x: 1065, y: 340};
  const p = g.authoredActingPlan(spec.acting, me, foe), y = t => g.authoredActingPose(p, spec.acting.keys, t).y, ground = y(1500), [h1, h2] = spec.hits;
  const top = Math.min(...Array.from({length: 40}, (_, i) => y(h1 + i * (h2 - h1) / 40)));
  assert.ok(ground - top >= 200, `at least one body high: ${ground - top}`);
  assert.ok(y(h1 + 240) < ground - 150, 'up within a quarter of a second'); assert.ok(Math.abs(y(h2) - ground) < 12, 'both feet down when the pillar bursts');
  for (let t = h1 + 200; t < h2 - 200; t += 50) assert.ok(y(t) < ground - 120, 'in the air at ' + t);
  // the earlier ultimate's own leaping poses are used, not a hero hanging in one pose
  assert.ok(new Set(spec.acting.frames.filter(([at]) => at >= h1 - 200 && at <= h2).map(f => f[1])).size >= 7);
});
