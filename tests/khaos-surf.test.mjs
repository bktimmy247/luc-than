import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import vm from 'node:vm';

// Khaos basic "Cưỡi Mây Quật Bút" — owner 23/12/2026 picked it from three concepts: the ink of his cloud gathers, a wave
// throws him across the ring and the brush lands on the foe. Presentation only: power, target and ink stacks are the domain's.
const runtime = readFileSync('src/runtime/authored-hero.js', 'utf8');
const hero = JSON.parse(readFileSync('assets/characters/khaos/hero.json', 'utf8'));
const pack = JSON.parse(readFileSync(hero.vfxMeta, 'utf8'));
const basic = hero.battle.actions.basic, surf = basic.surf;
const part = runtime.slice(runtime.indexOf('function authoredSurfPlan('), runtime.indexOf('// Start of every paint'));
function sandbox() {
  const units = {};
  const g = vm.createContext({ Math, Number, state: { battleId: 7 }, getUnit: id => units[id] || null, authoredBodyHeight: () => 200, authoredVisibleWorldRect: () => ({ t: 40 }), units });
  vm.runInContext(runtime.match(/^function authoredFeelSm\(.*$/m)[0] + '\n' + part, g);
  return g;
}
function plan(g, home, to) {
  const actor = { id: 'k', ...home }; g.units.t = { id: 't', ...to };
  return g.authoredSurfPlan({ spec: basic, actor, targets: ['t'] });
}

test('only Khaos opts in, and his basic keeps its power, its single target and its ink stack', () => {
  for (const slug of readdirSync('assets/characters')) {
    const f = `assets/characters/${slug}/hero.json`; if (slug === 'khaos' || !existsSync(f)) continue;
    assert.ok(!readFileSync(f, 'utf8').includes('"surf"'), slug);
  }
  assert.equal(hero.kit.basic.name, 'Cưỡi Mây Quật Bút');
  assert.match(hero.kit.basic.desc, /140% sát thương phép/);
  assert.match(hero.kit.basic.desc, /1 tầng Mặc Tích/);
  assert.equal(basic.hits.length, 1);
});

test('the markers run in order and he is home before the action ends', () => {
  assert.ok(surf.gatherAt < surf.go && surf.go < surf.top && surf.top < basic.hits[0]);
  assert.equal(basic.release, surf.go, 'the lead-in (the part game speed shortens) ends when the wave goes');
  assert.ok(basic.hits[0] < surf.rest && surf.rest < surf.home && surf.home < basic.recovery);
});

test('path: leaves from home, stops short of the foe on the hit, lands back on the exact spot, mirrored for the enemy side', () => {
  const g = sandbox();
  for (const [home, to] of [[{ x: 400, y: 600 }, { x: 1300, y: 600 }], [{ x: 250, y: 420 }, { x: 1500, y: 800 }], [{ x: 1300, y: 600 }, { x: 400, y: 600 }], [{ x: 600, y: 600 }, { x: 700, y: 600 }]]) {
    const p = plan(g, home, to), d = to.x >= home.x ? 1 : -1;
    assert.equal(p.dir, d);
    const s = g.authoredSurfAt(p, 0), e = g.authoredSurfAt(p, surf.home), hit = g.authoredSurfAt(p, basic.hits[0]);
    assert.ok(Math.hypot(s.x - home.x, s.y - home.y) < 1e-6 && Math.abs(s.lift) < 1e-6);
    assert.ok(Math.hypot(e.x - home.x, e.y - home.y) < 1e-6 && Math.abs(e.lift) < 1e-6);
    assert.ok(Math.abs((to.x - hit.x) * d - 200 * surf.reach) < 2, 'one body height from the foe');
    assert.ok(Math.abs(hit.y - to.y) < 1e-6 && Math.abs(hit.lift) < 1);
    assert.ok((g.authoredSurfAt(p, surf.go - 10).x - home.x) * d < -20, 'he leans back first');
    assert.ok(g.authoredSurfAt(p, surf.top).lift > 150, 'rides high');
    for (let t = 0, q = s; t <= basic.recovery; t += 4) { // no jump anywhere on the way
      const n = g.authoredSurfAt(p, t); assert.ok(Math.hypot(n.x - q.x, n.y - q.y, n.lift - q.lift) < 45, 't=' + t); q = n;
    }
  }
  const far = plan(g, { x: 365, y: 700 }, { x: 1235, y: 340 }), low = g.authoredSurfAt(far, surf.top);
  assert.ok(Math.abs(low.lift - 80) < .01, 'a foe near the top of the screen: a lower wave keeps his head in view');
  assert.equal(g.authoredSurfPlan({ spec: basic, actor: { x: 0, y: 0 }, targets: ['gone'] }), null, 'no target: no ride');
});

test('every drawing, ink sheet and sound it names is packed', () => {
  const clips = JSON.parse(readFileSync('assets/characters/khaos/' + hero.clipsMeta, 'utf8')).clips;
  for (const [, clip, frame] of surf.frames) assert.ok(frame < clips[clip].frames, clip + ' ' + frame);
  let bytes = 0;
  for (const key of Object.values(surf.vfx)) {
    const c = pack.clips[key]; assert.ok(c, key); const buf = readFileSync(hero.vfxBase + c.file);
    assert.ok(c.file.includes(createHash('sha256').update(buf).digest('hex').slice(0, 8)), key + ': name carries its hash');
    assert.ok(surf.px[key] > 0, key + ': px per body height'); bytes += c.atlasWidth * c.atlasHeight * 4;
  }
  assert.ok(bytes < 16 * 1048576, 'ink sheets stay light on a phone');
  const folded = readFileSync('src/ui/folded/mobile-render-sfx-head.html', 'utf8');
  for (const s of basic.sfx) { assert.ok(folded.includes(`"${s.cue}":"${hero.sfx[s.cue]}"`), s.cue); assert.ok(existsSync('assets/audio/sfx/' + hero.sfx[s.cue])); }
  const ride = basic.sfx.find(s => s.cue === 'khaos-surf-ride');
  assert.equal(basic.hits[0] - ride.lead, basic.release, 'the ride sound starts with the wave at every game speed');
});

test('wiring: home is restored on every way out', () => {
  assert.ok(runtime.includes('if(info.surf)abortHome=info.surf.home;'));
  assert.ok(runtime.includes('if(info.surf){authoredSurfHome(info);info.surf=null;}'));
  assert.ok(runtime.includes('if(info.surf)authoredSurfImpact(info);'));
});
