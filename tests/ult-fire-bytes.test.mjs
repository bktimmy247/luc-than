// Full-screen fire kept as ONE byte per pixel (props[].heat) and coloured by ult-acting.js, and struck foes painted by the scene
// instead of the roster (front). Built for Hoả Tinh Lân on 24/12/2026; he has his earlier ultimate back since that evening, the
// painted scenes of Trùng Cổ and Vạn Tượng still use both paths.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8'), json = p => JSON.parse(read(p));
const u = json('assets/characters/van-tuong-son-nhan/hero.json').battle.actions.ultimate, a = u.acting, src = read('src/runtime/ult-acting.js');

function boot(extra = {}) {
  const g = {Math, Number, Map, Set, Array, Object, String, JSON, Promise, Uint8Array, Uint32Array, setTimeout, clearTimeout, console, performance: {now: () => 0}, state: {battleId: 1}, REDUCED_MOTION: false, TEAM_ENEMY: 2,
    WORLD: {width: 1600, height: 900}, getUnit: () => null, units: [], ...extra};
  g.window = g; vm.createContext(g);
  for (const f of ['src/runtime/numpy-rng.js', 'src/runtime/vfx-clock.js', 'src/runtime/authored-hero.js', 'src/runtime/ult-acting.js']) vm.runInContext(read(f), g, {filename: f});
  g.authoredBodyHeight = () => 200;
  return g;
}

// A canvas that really keeps bytes, small enough to follow pixel by pixel.
function pixels(cells, W, H) {
  const made = [];
  const canvas = () => { const cv = {width: 0, height: 0, put: null}; let shown = null;
    cv.getContext = () => ({clearRect() {}, drawImage(im, sx, sy) { shown = cells[(sy / H) * 2 + sx / W]; },
      getImageData: () => { const d = new Uint8ClampedArray(W * H * 4); shown.forEach((v, i) => d.set([v, v, v, 255], i * 4)); return {data: d}; },
      createImageData: (w, h) => ({data: new Uint8ClampedArray(w * h * 4)}), putImageData: im => { cv.put = Uint8Array.from(im.data); }});
    made.push(cv); return cv; };
  return {made, extra: {document: {createElement: canvas}, fetch: async () => ({blob: async () => ({})}), createImageBitmap: async () => ({close() {}}), URL, Image: class {}}};
}
const drawHeat = async (cells, heat, ages) => {
  const W = 4, H = 2, P = {vfx: 'vfx-fire', z: 'over', keys: [{at: 0, ref: 'home'}], until: 1e6, heat}, st = {scene: true, props: [P]}, px = pixels(cells, W, H), g = boot(px.extra);
  const def = {slug: 't', battle: {actions: {ultimate: {acting: st}}}, clips: {'vfx-fire': {frames: cells.length, cellW: W, cellH: H, pageFrames: cells.length, pivot: 2, foot: 1, pages: [{src: 'x.webp', cols: 2, rows: Math.ceil(cells.length / 2), frames: cells.length}]}}};
  await g.ultActing.prepare(def, st);
  assert.equal(g.ultActing.heat.get('t|vfx-fire').done, true);
  const me = {id: 'me', team: 1, slot: 0, hp: 1, x: 535, y: 340}, foe = {id: 'e', team: 2, slot: 0, hp: 1, x: 1065, y: 340}, info = {actor: me, spec: {acting: st}, def, targets: ['e'], acting: g.authoredActingPlan(st, me, foe)};
  const out = []; let shown = null; const ctx = new Proxy({globalAlpha: 1, canvas: {width: 780, height: 1688}}, {get: (t, k) => k in t ? t[k] : k === 'drawImage' ? cv => { shown = cv.put; } : () => ({addColorStop() {}}), set: (t, k, v) => (t[k] = v, true)});
  for (const age of ages) { shown = null; g.ultActing.draw(ctx, info, age, 'over'); out.push(shown); }
  return out;
};
const rgba = (p, i) => [...p.slice(i * 4, i * 4 + 4)];

test('one byte of fire becomes a colour: nothing, dark red edge, orange, gold, never white', async () => {
  const cell = [0, 14, 60, 120, 160, 200, 230, 255], [p] = await drawHeat([cell, cell], {t: [[0, 0], [100, 1]]}, [10]);
  const c = cell.map((_, i) => rgba(p, i));
  assert.equal(c[0][3], 0); assert.ok(c[1][3] < 40); for (const q of c.slice(2)) assert.equal(q[3], 255);
  for (let i = 3; i < 8; i++) assert.ok(c[i][0] >= c[i - 1][0] && c[i][1] > c[i - 1][1], 'hotter is brighter');
  for (const q of c) assert.ok(q[2] <= 100, 'never white ' + q);
});

test('skipped fire frames are blended by strength, and the picture ends on the next frame', async () => {
  const lo = Array(8).fill(100), hi = Array(8).fill(200), at = await drawHeat([lo, hi], {t: [[0, 0, 2], [100, 1]]}, [10, 60, 110]);
  const mid = await drawHeat([Array(8).fill(149), hi], {t: [[0, 0], [100, 1]]}, [10]), near = (x, y) => rgba(x, 3).forEach((v, i) => assert.ok(Math.abs(v - rgba(y, 3)[i]) <= 4, rgba(x, 3) + ' ~ ' + rgba(y, 3)));
  near(at[1], mid[0]); assert.ok(rgba(at[0], 3)[1] < rgba(at[1], 3)[1] && rgba(at[1], 3)[1] < rgba(at[2], 3)[1]);
});

test('while the fire holds them, the foes leave the roster pass; before, after and when skipping they are back in it', () => {
  const me = {id: 'me', team: 1, slot: 0, hp: 100, x: 535, y: 340}, foe = {id: 'e', team: 2, slot: 0, hp: 100, x: 1065, y: 340}, mate = {id: 'm', team: 1, slot: 1, hp: 100, x: 535, y: 520}; let hud = 0;
  const g = boot({getUnit: id => [me, foe, mate].find(x => x.id === id), drawUnitHud: () => { hud++; }}); g.authoredSprite = () => true; g.drawUnit = () => {};
  const info = {kind: 'ultimate', actor: me, spec: u, def: {slug: 'van-tuong-son-nhan', clips: {}}, battleId: 1, start: 1, speed: 1, targets: ['e'], acting: g.authoredActingPlan(a, me, foe)};
  const ctx = {save() {}, restore() {}}, mid = (a.front.from + a.front.to) / 2;
  assert.equal(g.ultActing.hold(ctx, foe, mid), false, 'no ultimate, no change');
  g.authoredActions.add(info); assert.equal(g.ultActing.hold(ctx, foe, mid), false, 'nobody paints them until the stage layer itself has run');
  info.acting.midAt = mid; assert.equal(g.ultActing.hold(ctx, foe, mid), true); assert.equal(g.ultActing.hold(ctx, mate, mid), false);
  g.__hvIsSkipping = () => true; assert.equal(g.ultActing.hold(ctx, foe, mid), false);
  assert.match(read('battle.html'), /\.filter\(\(unit\) => typeof ultActing === 'undefined' \|\| !ultActing\.hold\(ctx, unit, time\)\)/);
});

test('owner 17/12/2026: no white flash in the fire ramp', () => {
  for (const m of src.match(/const FIRE=(\[\[.*?\]\]);/)[1].matchAll(/\[([\d.]+),(\d+),(\d+),(\d+)\]/g)) assert.ok(+m[4] <= 100);
});
