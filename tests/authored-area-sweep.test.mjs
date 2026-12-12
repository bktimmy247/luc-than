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
const plan = (spec, actor, victims) => ctx.authoredSweepPlan(spec, actor, victims);
const hero = JSON.parse(readFileSync(new URL('assets/characters/chu-tuoc-hoa-than/hero.json', root), 'utf8'));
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
  assert.ok(p.line.x1 > 1100 && p.line.x0 < 300, 'flies from behind the caster to past the last enemy');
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

test('area.sweep is opt-in: only Chu Tước declares it, runtime branches are guarded', async () => {
  const {readdirSync, existsSync} = await import('node:fs');
  const dir = new URL('assets/characters/', root), users = [];
  for (const slug of readdirSync(dir)) {
    const f = new URL(slug + '/hero.json', dir);
    if (!existsSync(f)) continue;
    const h = JSON.parse(readFileSync(f, 'utf8'));
    for (const a of Object.values(h.battle?.actions || {})) if (a?.area?.sweep) users.push(slug);
  }
  assert.deepEqual(users, ['chu-tuoc-hoa-than']);
  assert.equal((src.match(/info\.sweep=authoredSweepPlan/g) || []).length, 1);
  assert.ok(src.includes('if(spec.area?.sweep){'), 'hit loop guarded');
  assert.ok(src.includes('if(spec.area?.sweep&&info.sweep?.line){'), 'draw guarded');
  assert.ok(!src.includes('vfx-ultimate-a880208a'));
});

test('area.sweep: no victims yields an empty plan', () => {
  const p = plan(ult, {team: 1, x: 0, y: 0}, []);
  assert.deepEqual(p.hits.length, 0);
});
