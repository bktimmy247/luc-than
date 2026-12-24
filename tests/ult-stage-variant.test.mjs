// Owner 14/12/2026: "làm vfx phong phú hơn ví dụ ... rơi từ trời xuống thì nó làm đúng 1 kiểu ... có thể rơi nhiều đợt
// hoặc 1 đợt nhưng nhiều cái bao phủ sân địch để tạo cảm giác hoành tráng có lực". area.stageVariant (additive, next to
// area.stage) composes several pieces of the same painted clip, each with its own landing time, size, entry and place.
// These tests run the planner and the draw on a stub canvas.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync, existsSync} from 'node:fs';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
const read = f => readFileSync(new URL(f, root), 'utf8');
const hero = slug => JSON.parse(read(`assets/characters/${slug}/hero.json`));
const SLUGS = readdirSync(new URL('assets/characters/', root)).filter(s => existsSync(new URL(`assets/characters/${s}/hero.json`, root)));
const ult = slug => hero(slug).battle?.actions?.ultimate;
const STAGED = SLUGS.filter(s => ult(s)?.area?.stage).sort();
const VARIANT = STAGED.filter(s => ult(s).area.stageVariant);

const KINDS = {
  erupt: ['satellites', 'scatter', 'sprout', 'grow', 'pulse', 'rain', 'waves', 'colossal'],
  fall: ['satellites', 'scatter', 'sprout', 'grow', 'pulse', 'rain', 'waves', 'colossal'],
  wave: ['lanes', 'wall', 'ranks', 'drift', 'cross', 'trail'],
  volley: ['salvo', 'pillars', 'rain', 'gaze'],
  chain: ['hop', 'fork', 'web', 'strings'],
  pull: ['implode', 'orbit', 'ring', 'mirror'],
};
const LANDS_WITH_PIECE = ['satellites', 'scatter', 'sprout', 'grow', 'rain', 'waves', 'salvo', 'pillars', 'gaze', 'hop', 'fork', 'strings'];
const TRAVELS = ['lanes', 'wall', 'ranks', 'drift', 'cross', 'trail'];

function sandbox() {
  const g = {Math, Number, Map, Set, Array, Object, String, JSON, Promise, console, performance: {now: () => 0},
    document: {createElement: () => ({getContext: () => null}), querySelector: () => null},
    state: {battleId: 1}, REDUCED_MOTION: false, TEAM_ENEMY: 'enemy'};
  g.window = g; vm.createContext(g);
  for (const f of ['src/runtime/numpy-rng.js', 'src/runtime/vfx-clock.js', 'src/runtime/authored-hero.js']) vm.runInContext(read(f), g, {filename: f});
  g.authoredBodyHeight = () => 230;
  return g;
}
const ctxStub = () => new Proxy({globalAlpha: 1}, {get(t, k) {
  if (k === 'createRadialGradient' || k === 'createLinearGradient') return () => ({addColorStop() {}});
  if (k in t) return t[k]; return () => {};
}, set(t, k, v) { t[k] = v; return true; }});
const caster = {id: 'a', x: 535, y: 520, team: 'player'};
const enemies = [[1065, 340], [1065, 520], [1065, 700], [1235, 340], [1235, 520], [1235, 700]].map(([x, y], i) => ({id: 'e' + i, x, y, team: 'enemy'}));
const LINEUPS = [enemies, enemies.slice(0, 3), [enemies[1], enemies[4]], [enemies[3]]];
const CLIP = {frameMs: 90, frames: 24};

test('every staged ultimate but the Thach Dien model has its own variant, and each family has real variety', () => {
  assert.deepEqual(STAGED.filter(s => !VARIANT.includes(s)), ['thach-dien-phat-tu'], 'Thach Dien keeps the single signature blast as the model');
  const byMode = {};
  for (const slug of VARIANT) {
    const a = ult(slug).area, sv = a.stageVariant;
    assert.ok(KINDS[a.stage.mode].includes(sv.kind), `${slug}: ${sv.kind} is a ${a.stage.mode} variant`);
    assert.match(String(sv.source), /owner 1[47]\/12\/2026/, slug + ': the new block names its source');
    assert.ok(Object.keys(a).indexOf('stageVariant') === Object.keys(a).indexOf('stage') + 1, slug + ': the block sits next to area.stage');
    (byMode[a.stage.mode] ??= new Set()).add(sv.kind);
  }
  // chain 4 -> 3 on 24/12/2026: Tỏa Liên left the family, its ultimate is now a painted scene (tests/ult-painted-scene.test.mjs)
  const MIN = {erupt: 4, fall: 3, wave: 5, volley: 3, chain: 3, pull: 4};
  for (const [mode, n] of Object.entries(MIN)) assert.ok((byMode[mode]?.size || 0) >= n, `${mode}: at least ${n} different looks (${[...(byMode[mode] || [])]})`);
  const fall = VARIANT.filter(s => ult(s).area.stage.mode === 'fall').map(s => ult(s).area.stageVariant.kind);
  assert.ok(fall.includes('rain') && fall.includes('waves'), 'the owner\'s two examples: one wave of many pieces (rain) and several waves');
});

test('every victim is hit once, on hits[0] first, in order and inside the VFX window, for any formation', () => {
  const g = sandbox();
  for (const slug of VARIANT) for (const vs of LINEUPS) {
    const spec = ult(slug), plan = g.authoredStagePlan(spec, caster, vs, CLIP), tag = `${slug} x${vs.length}`;
    assert.ok(plan && plan.spawns && plan.spawns.length, tag + ': pieces');
    assert.deepEqual([...plan.hits.map(h => h.id)].sort(), vs.map(e => e.id).sort(), tag + ': every victim exactly once');
    assert.equal(plan.hits[0].at, spec.hits[0], tag + ': first hit on hits[0]');
    for (let i = 1; i < plan.hits.length; i++) assert.ok(plan.hits[i].at >= plan.hits[i - 1].at, tag + ': ordered');
    assert.ok(plan.hits.at(-1).at <= spec.vfxEnd - 320 + 1, tag + ': last hit inside the window');
    if (vs.length > 1) assert.ok(plan.hits.at(-1).at > plan.hits[0].at, tag + ': the hit travels');
    assert.ok(plan.drawFrom >= spec.release, tag + ': nothing before the release');
    assert.ok(plan.spawns.length <= 12, tag + ': at most 12 pieces');
    for (const s of plan.spawns) assert.ok(Number.isFinite(s.t) && Number.isFinite(s.x) && Number.isFinite(s.y) && s.size > 0, tag + ': finite piece');
  }
});

test('pieces never land together: at least 30 ms between landings, so it never reads as one copy per enemy', () => {
  const g = sandbox();
  for (const slug of VARIANT) {
    const plan = g.authoredStagePlan(ult(slug), caster, enemies, CLIP), ts = plan.spawns.map(s => s.t).sort((a, b) => a - b);
    for (let i = 1; i < ts.length; i++) assert.ok(ts[i] - ts[i - 1] >= 29.5, `${slug}: landings ${ts[i - 1]} and ${ts[i]} too close`);
    if (ult(slug).area.stageVariant.kind !== 'colossal') assert.ok(plan.spawns.length >= 2, slug + ': more than one piece');
  }
});

test('the damage lands with its piece: a piece lands on the victim, or the travelling piece is passing it', () => {
  const g = sandbox();
  for (const slug of VARIANT) {
    const kind = ult(slug).area.stageVariant.kind, plan = g.authoredStagePlan(ult(slug), caster, enemies, CLIP);
    for (const H of plan.hits) {
      if (LANDS_WITH_PIECE.includes(kind)) {
        assert.ok(plan.spawns.some(s => H.at >= s.t - 5 && H.at <= s.t + 75), `${slug}: ${H.id} at ${H.at} lands with a piece`);
      } else if (TRAVELS.includes(kind)) {
        const near = plan.spawns.filter(s => s.move?.kind === 'travel').some(s => Math.abs(s.x + s.move.vx * (H.at - s.t) - H.x) < 230 * .35);
        assert.ok(near, `${slug}: a travelling piece passes ${H.id} at ${H.at}`);
      }
    }
  }
});

test('the draw paints a few staggered pieces per frame, never NaN, never the same frame on many enemies', () => {
  const g = sandbox(), ctx = ctxStub();
  for (const slug of VARIANT) {
    const spec = ult(slug), def = {slug, clips: {[spec.area.vfx]: CLIP}};
    let calls = [], most = 0, multi = 0;
    g.drawAuthoredVfxClip = (c, d, key, age, x, y, size, opts) => {
      if (key !== spec.area.vfx) return;
      assert.ok([age, x, y, size].every(Number.isFinite), slug + ': finite draw');
      if (opts?.alpha != null) assert.ok(opts.alpha > 0 && opts.alpha <= 1, slug + ': alpha in range');
      calls.push(Math.floor(Math.max(0, age) / CLIP.frameMs));
    };
    const info = {spec, def, actor: caster, targets: enemies.map(e => e.id), start: 0};
    info.stagePlan = g.authoredStagePlan(spec, caster, enemies, CLIP);
    const bloom = spec.cinematic?.feel?.bloom ? 1 : 0;
    for (let age = 0; age <= spec.recovery + 400; age += 33) {
      calls = []; g.drawAuthoredStage(ctx, info, age);
      const pieces = calls.length - (bloom && calls.length ? 1 : 0);
      most = Math.max(most, pieces); if (pieces >= 2) multi++;
      const same = {}; for (const f of calls) same[f] = (same[f] || 0) + 1;
      assert.ok(Math.max(0, ...Object.values(same)) - bloom <= 3, `${slug}: at ${age} ms too many pieces show the same painted frame`);
    }
    assert.ok(most <= 13, slug + ': bounded draws per frame');
    if (spec.area.stageVariant.kind !== 'colossal') assert.ok(multi > 0, slug + ': several pieces are on screen together at some point');
  }
});

test('the live draw loop and battle.html carry the variants', () => {
  const g = sandbox(), ctx = ctxStub();
  for (const slug of VARIANT) {
    const spec = ult(slug), def = {slug, clips: {[spec.area.vfx]: CLIP}};
    let n = 0;
    g.drawAuthoredVfxClip = (c, d, key) => { if (key === spec.area.vfx) n++; };
    g.getUnit = id => enemies.find(e => e.id === id) || (id === caster.id ? caster : null);
    g.authoredVfxFitX = (d, k, x) => x;
    g.__info = {battleId: 1, start: 0, speed: 1, kind: 'ultimate', stage: 'release', def, spec, actor: caster, targets: enemies.map(e => e.id)};
    vm.runInContext('authoredActions.clear();authoredActions.add(__info);', g);
    for (let t = spec.release; t <= spec.recovery; t += 33) { g.performance.now = () => t; vm.runInContext(`drawAuthoredHeroVfx(__ctx,${t})`, Object.assign(g, {__ctx: ctx})); }
    assert.ok(n > 0, slug + ': pieces drawn in the real loop');
    assert.ok(g.__info.stagePlan?.spawns?.length, slug + ': the variant plan is kept on the action');
    vm.runInContext('authoredActions.clear();', g);
  }
  const battle = read('battle.html');
  assert.ok(battle.includes('function authoredStageVariant('), 'battle.html carries the planner');
  assert.ok(battle.includes('function drawAuthoredStagePieces('), 'battle.html carries the piece draw');
  assert.ok(battle.includes('"stageVariant"') || battle.includes('stageVariant:'), 'battle.html carries the hero data');
});
