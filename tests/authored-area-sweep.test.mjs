// area.sweep (Chu Tước Hoả Thần phoenix ultimate, owner 12/12/2026): opt-in runtime path.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const root = new URL('../', import.meta.url);
const src = readFileSync(new URL('src/runtime/authored-hero.js', root), 'utf8');
function extract(name) {
  const start = src.indexOf('function ' + name + '(');
  assert.ok(start >= 0, name);
  for (let end = start; (end = src.indexOf('}', end + 1)) >= 0;) {
    const s = src.slice(start, end + 1);
    try { new vm.Script('(' + s + ')'); return s; } catch {}
  }
  throw Error(name);
}
const ctx = vm.createContext({TEAM_ENEMY: 2, authoredBodyHeight: () => 200});
vm.runInContext(extract('authoredSweepPlan'), ctx);
const plan = (spec, actor, victims, allies) => ctx.authoredSweepPlan(spec, actor, victims, allies);
// 23/12/2026: the owner picked a staged ultimate for this hero (tests/ult-scene.test.mjs), so the shared runtime paths below are
// exercised with the ultimate the hero had before, frozen in tests/fixtures/ults-before-scene.json.
const hero = JSON.parse(readFileSync(new URL('tests/fixtures/ults-before-scene.json', root), 'utf8'))['chu-tuoc-hoa-than'];
const ult = hero.battle.actions.ultimate;

test('area.sweep: hits every target once, left to right, inside the flight window', () => {
  const foes = [{id: 'c', x: 1100, y: 500}, {id: 'a', x: 700, y: 540}, {id: 'b', x: 900, y: 700}];
  const p = plan(ult, {team: 1, x: 300, y: 520}, foes);
  assert.deepEqual(p.hits.map(h => h.id), ['a', 'b', 'c']);
  for (const h of p.hits) assert.ok(h.at > ult.release && h.at < ult.release + ult.area.sweep.flyMs, String(h.at));
  for (let i = 1; i < p.hits.length; i++) assert.ok(p.hits[i].at > p.hits[i - 1].at);
  // per-target timing follows the bird: gaps proportional to horizontal distance
  const g1 = p.hits[1].at - p.hits[0].at, g2 = p.hits[2].at - p.hits[1].at;
  assert.ok(Math.abs(g1 - g2) <= 2, `${g1} vs ${g2}`);
  assert.ok(p.line.x1 > 1100 && p.line.x0 >= 300 && p.line.x0 < 700, 'starts in front of the caster, ends past the last enemy');
});

test('area.sweep: enemy-side caster flies right to left', () => {
  const p = plan(ult, {team: 2, x: 1200, y: 520}, [{id: 'a', x: 300, y: 500}, {id: 'b', x: 600, y: 500}]);
  assert.deepEqual(p.hits.map(h => h.id), ['b', 'a']);
  assert.equal(p.line.dir, -1);
});

test('area.sweep: hit timing fits the hero-doctor window (release <= hits <= recovery)', () => {
  const p = plan(ult, {team: 1, x: 0, y: 0}, [{id: 'a', x: 2000, y: 0}]);
  assert.ok(p.hits[0].at >= ult.release && p.hits[0].at <= ult.recovery);
  assert.ok(ult.release + ult.area.sweep.flyMs <= ult.vfxEnd);
  assert.equal(ult.area.shake <= 2, true, 'light shake only');
  assert.equal(ult.area.vfx, 'vfx-phoenix-fly');
});

test('area.sweep is opt-in: no hero declares it since 23/12/2026, runtime branches are guarded', async () => {
  const {readdirSync, existsSync} = await import('node:fs');
  const dir = new URL('assets/characters/', root), users = [];
  for (const slug of readdirSync(dir)) {
    const f = new URL(slug + '/hero.json', dir);
    if (!existsSync(f)) continue;
    const h = JSON.parse(readFileSync(f, 'utf8'));
    for (const a of Object.values(h.battle?.actions || {})) if (a?.area?.sweep) users.push(slug);
  }
  assert.deepEqual(users, []);
  assert.equal((src.match(/info\.sweep=authoredSweepPlan/g) || []).length, 1);
  assert.ok(src.includes('if(spec.area?.sweep){'), 'hit loop guarded');
  assert.ok(src.includes('if(spec.area?.sweep&&info.sweep?.line){'), 'draw guarded');
  assert.ok(!src.includes('vfx-ultimate-a880208a'));
});

test('area.sweep: no victims yields an empty plan', () => {
  const p = plan(ult, {team: 1, x: 0, y: 0}, []);
  assert.deepEqual(p.hits.length, 0);
});

test('area.sweep: same-column targets are staggered top to bottom (40-80 ms)', () => {
  const p = plan(ult, {team: 1, x: 300, y: 520}, [{id: 'low', x: 800, y: 700}, {id: 'top', x: 800, y: 400}, {id: 'mid', x: 800, y: 550}]);
  assert.deepEqual(p.hits.map(h => h.id), ['top', 'mid', 'low']);
  for (let i = 1; i < 3; i++) { const g = p.hits[i].at - p.hits[i - 1].at; assert.ok(g >= 40 && g <= 80, String(g)); }
});

test('area.sweep: the flight starts in front of the ally line', () => {
  const p = plan(ult, {team: 1, x: 300, y: 520}, [{id: 'a', x: 900, y: 500}], [{id: 'ally', x: 460, y: 500}]);
  assert.ok(p.line.x0 >= 460, String(p.line.x0));
  assert.equal(p.line.summonFrom, ult.release - ult.area.sweep.summonMs);
  assert.ok(ult.area.sweep.summonMs >= 300 && ult.area.sweep.summonMs <= 500);
});

test('area.sweep burn = demo v3 timing and demo pixels, placed by code', () => {
  vm.runInContext(extract('authoredSm') + ';' + extract('authoredSweepBurnAmt'), ctx);
  const B = ctx.authoredSweepBurnAmt;
  assert.equal(B(-1), 0);
  assert.ok(B(2) > 0 && B(2) < 1);
  assert.ok(B(8) > 0.99);
  assert.ok(B(40) > 0 && B(40) < B(14));
  assert.ok(B(60) < 0.01, 'gone ~2 s after the pass');
  assert.ok(src.includes('var authoredSweepBurns=[]') && src.includes('drawAuthoredSweepBurns(ctx,time);'), 'burn layer outlives the cast');
  assert.ok(src.includes('authoredTongues(') && src.includes('function authoredDrawTongues'), 'mechanical demo tongues port (authored-fire.js core, exact RNG)');
  assert.ok(src.includes('function authoredDrawDemoBurn') && src.includes('authoredGroundFire(') && src.includes('authoredEmbersGold('), 'mechanical demo ground fire + embers port');
  assert.ok(src.includes("globalCompositeOperation='lighter'"), 'flames drawn additively on the dark grade');
  assert.ok(src.includes('function authoredSweepGradeAmt'), 'demo dark beat grade applied during the burn window');
  assert.ok(!src.includes('function authoredPlaceDemoFlames'), 'static stamp-atlas placement path removed');
});
