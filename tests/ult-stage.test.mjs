// Owner 14/12/2026: "thiên biến vạn hoá các ulti ... rất nhiều tướng có ulti kiểu nhân ra nhiều vfx ở mỗi tướng địch
// ... nhìn rất đơn điệu". An ultimate with area.stage plays its painted clip ONCE as one signature event and the hit
// reaches each victim at its own planned moment. These tests run the planner and the draw on a stub canvas.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync, existsSync} from 'node:fs';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
const read = f => readFileSync(new URL(f, root), 'utf8');
const hero = slug => JSON.parse(read(`assets/characters/${slug}/hero.json`));
const SLUGS = readdirSync(new URL('assets/characters/', root)).filter(s => existsSync(new URL(`assets/characters/${s}/hero.json`, root)));
const STAGED = SLUGS.filter(s => hero(s).battle?.actions?.ultimate?.area?.stage).sort();
// Heroes with area.stageVariant (owner 14/12/2026 "vfx phong phú hơn") compose several pieces on purpose: see
// tests/ult-stage-variant.test.mjs. The one-clip rule below stays for every staged hero without a variant.
const ONE_CLIP = STAGED.filter(s => !hero(s).battle.actions.ultimate.area.stageVariant);
const runtime = read('src/runtime/authored-hero.js');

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
// Desktop formation: six enemies in two columns, three rows.
const caster = {id: 'a', x: 535, y: 520, team: 'player'};
const enemies = [[1065, 340], [1065, 520], [1065, 700], [1235, 340], [1235, 520], [1235, 700]].map(([x, y], i) => ({id: 'e' + i, x, y, team: 'enemy'}));

test('the first redesign batch covers every staging mode', () => {
  const modes = new Set(STAGED.map(s => hero(s).battle.actions.ultimate.area.stage.mode));
  for (const m of ['erupt', 'fall', 'volley', 'chain', 'wave', 'pull']) assert.ok(modes.has(m), 'a hero uses stage mode ' + m);
});

test('a staged ultimate reaches every victim once, starting on the real hit and inside the VFX window', () => {
  const g = sandbox();
  for (const slug of STAGED) {
    const spec = hero(slug).battle.actions.ultimate, clip = {frameMs: 90, frames: 24};
    assert.equal(spec.hits.length, 1, slug + ': stage is for single-hit area ultimates');
    assert.ok(!spec.area.sweep && !spec.area.single, slug + ': stage replaces the per-victim draw only');
    const plan = g.authoredStagePlan(spec, caster, enemies, clip);
    assert.ok(plan, slug + ': a plan');
    assert.deepEqual([...plan.hits.map(h => h.id)].sort(), enemies.map(e => e.id).sort(), slug + ': every victim is hit exactly once');
    assert.equal(plan.hits[0].at, spec.hits[0], slug + ': the first victim is hit on hits[0]');
    for (let i = 1; i < plan.hits.length; i++) assert.ok(plan.hits[i].at >= plan.hits[i - 1].at, slug + ': hits arrive in order');
    assert.ok(plan.hits.at(-1).at <= spec.vfxEnd - 320 + 1, slug + ': the last victim is hit before the VFX ends');
    assert.ok(plan.hits.at(-1).at > plan.hits[0].at, slug + ': the hit travels, it does not land everywhere at once');
    assert.ok(plan.drawFrom >= spec.release, slug + ': nothing is drawn before the release');
  }
});

test('a staged ultimate without a variant draws its painted clip once per frame, not once per victim', () => {
  const g = sandbox(), ctx = ctxStub();
  assert.ok(ONE_CLIP.length > 0, 'at least one staged hero keeps the single signature clip');
  for (const slug of ONE_CLIP) {
    const spec = hero(slug).battle.actions.ultimate, def = {slug, clips: {[spec.area.vfx]: {frameMs: 90, frames: 24}}};
    let draws = 0, maxPerFrame = 0;
    g.drawAuthoredVfxClip = () => { draws++; };
    const info = {spec, def, actor: caster, targets: enemies.map(e => e.id), start: 0};
    info.stagePlan = g.authoredStagePlan(spec, caster, enemies, def.clips[spec.area.vfx]);
    let any = 0;
    for (let age = 0; age <= spec.recovery + 400; age += 33) {
      draws = 0; g.drawAuthoredStage(ctx, info, age);
      const clipDraws = draws / (spec.cinematic?.feel?.bloom ? 2 : 1);
      maxPerFrame = Math.max(maxPerFrame, clipDraws); any += draws;
    }
    assert.ok(any > 0, slug + ': the clip is drawn');
    assert.equal(maxPerFrame, 1, slug + ': one painted clip per frame for six victims');
  }
});

test('the runtime keeps staged ultimates out of the per-victim draw and resolves every target', () => {
  { const st = runtime.indexOf("else if(spec.area?.stage&&authoredStageOn(spec)&&victims.length)"), gen = runtime.indexOf("else if(spec.area&&age>=spec.release&&age<=spec.vfxEnd)"); assert.ok(st > 0 && gen > st, "the staged draw is reached before the per-victim draw"); }
  assert.match(runtime, /for\(const id of step\.targets\)if\(!done\.has\(id\)\)\{e\.resolveAuthoredImpact/, 'targets the plan missed are still resolved');
  const battle = read('battle.html');
  assert.ok(battle.includes('function drawAuthoredStage('), 'battle.html carries the staged draw');
});

test('in the live draw loop a staged ultimate without a variant paints one clip for six victims, while the action trace runs', () => {
  const g = sandbox(), ctx = ctxStub();
  for (const slug of ONE_CLIP) {
    const spec = hero(slug).battle.actions.ultimate, def = {slug, clips: {[spec.area.vfx]: {frameMs: 90, frames: 24}}};
    const calls = [];
    g.drawAuthoredVfxClip = (c, d, key) => { if (key === spec.area.vfx) calls.push(key); };
    g.getUnit = id => enemies.find(e => e.id === id) || (id === caster.id ? caster : null);
    g.authoredVfxFitX = (d, k, x) => x;
    // authoredTrace() keeps the action phase in info.stage as a string: the stage plan must not collide with it.
    g.__info = {battleId: 1, start: 0, speed: 1, kind: 'ultimate', stage: 'release', def, spec, actor: caster, targets: enemies.map(e => e.id)};
    vm.runInContext('authoredActions.clear();authoredActions.add(__info);', g);
    let maxPerFrame = 0;
    for (let t = spec.release; t <= spec.recovery; t += 33) {
      calls.length = 0; g.performance.now = () => t;
      vm.runInContext(`drawAuthoredHeroVfx(__ctx,${t})`, Object.assign(g, {__ctx: ctx}));
      maxPerFrame = Math.max(maxPerFrame, calls.length / (spec.cinematic?.feel?.bloom ? 2 : 1));
    }
    assert.equal(maxPerFrame, 1, slug + ': one painted clip per frame in the real draw loop');
    assert.ok(g.__info.stagePlan && g.__info.stagePlan.hits.length === 6, slug + ': the plan is kept on the action');
    vm.runInContext('authoredActions.clear();', g);
  }
});

test('no single-hit AOE ultimate still copies its painted clip onto every victim', () => {
  // Khaos hits twice (its two waves are the look); Nguyet Diep's 18 falling swords are owner-tuned.
  const KEEP = ['khaos', 'nguyet-diep'];
  for (const slug of SLUGS) {
    const h = hero(slug), u = h.battle?.actions?.ultimate, a = u?.area;
    if (!a || KEEP.includes(slug) || h.kit?.ultimate?.fx?.target !== 'aoe_enemy') continue;
    if (a.single || a.sweep || a.rain || a.drop?.center) continue;
    assert.ok(a.stage, slug + ': an AOE ultimate with one hit has its own stage');
  }
});
