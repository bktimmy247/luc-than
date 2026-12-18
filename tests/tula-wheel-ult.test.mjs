import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import vm from 'node:vm';

// Nghiệp Hỏa Tu La ultimate — owner 16/12/2026 revision 2: Tu La takes one short step to just in front of our own
// front row (no dash into the enemy), exactly 6 painted wheels orbit him, each launched wheel is REMOVED from the
// orbit (6->5->...->0), rolls across the enemy line and vanishes at the far end ("tan luon", no return arc).
// Power 2.8, release 2480, area/cinematic/sfx are untouched (see the hero.json checks). Owner 18/12/2026 ("e làm tiếp
// 545 548 đi"): the 280% lands in 6 beats, one per wheel as it crosses the target (wheels.beat), first beat still 2880.
const runtime = readFileSync('src/runtime/authored-hero.js', 'utf8');
const SLUG = 'nghiep-hoa-tu-la';
const hero = JSON.parse(readFileSync(`assets/characters/${SLUG}/hero.json`, 'utf8'));
const ult = hero.battle.actions.ultimate;
const pack = JSON.parse(readFileSync(hero.vfxMeta, 'utf8'));
const ART = ['vfx-wheel', 'vfx-wheel-fire'];
const PLUME = 'vfx-wheel-plume';
const MARK = '// ---- hero.json battle.actions.<kind>.wheels';

function webpSize(buf) {
  const f = buf.toString('ascii', 12, 16);
  if (f === 'VP8X') return [1 + buf.readUIntLE(24, 3), 1 + buf.readUIntLE(27, 3)];
  if (f === 'VP8L') { const b = buf.readUInt32LE(21); return [1 + (b & 0x3fff), 1 + ((b >> 14) & 0x3fff)]; }
  return [buf.readUInt16LE(26) & 0x3fff, buf.readUInt16LE(28) & 0x3fff];
}

const def = (() => {
  const clips = {};
  for (const key of [...ART, PLUME]) {
    const c = pack.clips[key];
    clips[key] = { ...c, pageFrames: c.frames, pages: [{ src: hero.vfxBase + c.file, cols: c.cols, rows: c.rows, atlasWidth: c.atlasWidth, atlasHeight: c.atlasHeight }] };
  }
  return { slug: SLUG, clips };
})();

test('Tu La wheels: visual-only block, owner timing and damage untouched', () => {
  const w = ult.wheels;
  assert.ok(w, 'wheels block');
  assert.match(w.source, /owner 16\/12\/2026/);
  assert.equal(Object.keys(ult).at(-1), 'wheels', 'new block appended after the owner-tuned ones');
  for (const k of ART) { assert.ok(def.clips[k], k); assert.equal(w[k === 'vfx-wheel' ? 'vfx' : 'fire'], k, k); }
  assert.equal(hero.kit.ultimate.fx.power, 2.8);
  assert.equal(ult.hits[0], 2880, 'first beat unchanged');
  assert.deepEqual(ult.hits, Array.from({ length: w.count }, (_, i) => 2880 + i * w.every), 'one beat per wheel, as each crosses the target');
  assert.equal(ult.release, 2480);
  assert.equal(ult.vfxEnd, 4032);
  assert.equal(ult.recovery, 4032);
  assert.equal(ult.area.vfx, 'vfx-ultimate');
  assert.equal(ult.cinematic.slowmo.at, 2880);
  assert.ok(ult.cinematic.impact.shakeMs <= 500);
  assert.equal(ult.cinematic.impact.hit, 0);
  assert.ok(w.count >= 4 && w.count <= 8, 'readable wheel count');
  assert.ok(w.size > 0 && w.size < 1, 'wheel smaller than the body');
});

test('Tu La wheels: both painted clips are cut from the hero own atlas, hashed, sized and in budget', () => {
  const rows = [];
  for (const key of ART) {
    const c = pack.clips[key];
    assert.ok(c, key);
    assert.match(c.file, new RegExp(`^${key}-[0-9a-f]{8}\\.webp$`));
    const buf = readFileSync(hero.vfxBase + c.file);
    assert.equal(createHash('sha256').update(buf).digest('hex').slice(0, 8), c.file.slice(-13, -5), `${key} hash`);
    assert.deepEqual(webpSize(buf), [c.atlasWidth, c.atlasHeight], `${key} size`);
    assert.equal(c.frames, 1); assert.equal(c.cols * c.cellW, c.atlasWidth); assert.equal(c.rows * c.cellH, c.atlasHeight);
    assert.equal(c.blend, 'source-over');
    assert.match(c.generator, /build-tula-wheels\.py/);
    rows.push(key);
  }
  assert.deepEqual(readdirSync(hero.vfxBase).filter(f => /^vfx-wheel(-fire)?-[0-9a-f]{8}\.webp$/.test(f)).sort(), ART.map(k => pack.clips[k].file).sort());
  const page = pack.clips['vfx-wheel'];
  assert.ok(page.atlasWidth * page.atlasHeight * 4 < 512 * 1024, 'wheel disc is a small atlas');
  assert.match(pack.clips['vfx-wheel'].role, /cell 3 of vfx-ultimate/);
  assert.match(pack.clips['vfx-wheel-fire'].role, /cell 10 of vfx-ultimate/);
});

const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
function recorder() {
  const ops = [], bad = [], stack = []; let M = [1, 0, 0, 1, 0, 0], alpha = 1, comp = 'source-over';
  const num = (n, a) => { for (const x of a) if (typeof x === 'number' && !Number.isFinite(x)) bad.push(n); };
  const c = {
    save() { stack.push([M, alpha, comp]); }, restore() { if (!stack.length) bad.push('restore'); else [M, alpha, comp] = stack.pop(); },
    translate(x, y) { num('translate', [x, y]); M = mul(M, [1, 0, 0, 1, x, y]); }, scale(x, y) { num('scale', [x, y]); M = mul(M, [x, 0, 0, y, 0, 0]); },
    rotate(r) { num('rotate', [r]); const a = Math.cos(r), b = Math.sin(r); M = mul(M, [a, b, -b, a, 0, 0]); },
    drawImage(im, sx, sy, sw, sh, dx, dy, dw, dh) {
      num('drawImage', [sx, sy, sw, sh, dx, dy, dw, dh]);
      if (!(sx >= 0 && sy >= 0 && sw > 0 && sh > 0 && sx + sw <= im.w && sy + sh <= im.h)) bad.push('src:' + [sx, sy, sw, sh]);
      const pts = [[dx, dy], [dx + dw, dy], [dx, dy + dh], [dx + dw, dy + dh]].map(([x, y]) => [M[0] * x + M[2] * y + M[4], M[1] * x + M[3] * y + M[5]]);
      ops.push({ src: im.src, alpha, comp, pts });
    },
  };
  const ctx = new Proxy(c, {
    get(t, k) { if (k in t) return t[k]; if (k === 'globalAlpha') return alpha; if (k === 'globalCompositeOperation') return comp; bad.push('get:' + String(k)); return () => {}; },
    set(t, k, v) { if (k === 'globalAlpha') { if (!(v >= 0 && v <= 1)) bad.push('alpha:' + v); alpha = v; } else if (k === 'globalCompositeOperation') comp = v; else bad.push('set:' + String(k)); return true; },
  });
  return { ctx, ops, bad, depth: () => stack.length };
}
function scope({ reduced = false, skipping = false, ready = true, actor = { id: 'p1', team: 'player', x: 430, y: 560 }, mates = [], foes = [{ id: 'e1', team: 'enemy', x: 1065, y: 340, hp: 100 }, { id: 'e2', team: 'enemy', x: 1065, y: 520, hp: 100 }, { id: 'e3', team: 'enemy', x: 1065, y: 700, hp: 100 }], units = null } = {}) {
  const a = runtime.indexOf(MARK);
  assert.ok(a > 0, 'wheels block in runtime');
  const info = { actor, def, spec: ult, targets: foes.map(f => f.id), battleId: 1, start: 1, speed: 1, clock: null };
  const actions = new Set([info]);
  const all = units || [actor, ...mates, ...foes];
  const s = vm.createContext({
    Math, Number, REDUCED_MOTION: reduced, state: { battleId: 1 },
    units: all, getUnit: id => all.find(u => u.id === id),
    authoredActions: actions, __hvIsSkipping: () => skipping,
    authoredBodyHeight: () => 220, authoredFacing: u => (u.team === 'enemy' ? -1 : 1),
    authoredPage: (d, key, i, page) => { const pg = page || d.clips[key].pages[0]; return { src: key, cols: pg.cols, rows: pg.rows, w: d.clips[key].pages[0].atlasWidth, h: d.clips[key].pages[0].atlasHeight }; },
    authoredReady: () => ready,
    authoredStageRgba: (c, al) => 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + al.toFixed(3) + ')',
    authoredStageGlow: () => {}, authoredStageRing: () => {},
    vfxClockAge: (clock, ms) => ms,
  });
  const sp0 = runtime.indexOf('var authoredCellCache=new Map();');
  const sp1 = runtime.indexOf('function authoredScale(', sp0);
  vm.runInContext(runtime.slice(sp0, sp1) + '\n' + runtime.slice(a), s);
  const m0 = runtime.indexOf('// Mirror fill for a painted clip'), m1 = runtime.indexOf('// ---- ultimate cinematic', m0);
  if (m0 > 0) vm.runInContext(runtime.slice(m0, m1), s);
  return { s, info, actions };
}

test('planner: one wheel crosses the primary target exactly on hits[0]; every wheel is gone before recovery', () => {
  for (const actorX of [430, 966]) {
    const { s, info } = scope({ actor: { id: 'p1', team: 'player', x: actorX, y: 560 } });
    const foes = [320, 500, 680].map((y, i) => ({ id: 'e' + i, team: 'enemy', x: 1065, y, hp: 100 }));
    const o = s.authoredWheelsPlan(ult, info.actor, foes, foes);
    assert.equal(o.N, ult.wheels.count);
    assert.ok(o.rolls[0].launch >= ult.release, 'no wheel leaves before the release frame');
    const hit0 = ult.hits[0];
    for (const r of o.rolls) {
      assert.ok(r.roll0 > r.launch && r.roll1 > r.roll0 && r.done === r.roll1, 'launch -> drop -> roll, gone at the line end');
      assert.ok(r.done <= ult.recovery, `wheel ${r.i} done ${r.done} inside recovery`);
      assert.ok(r.x1 > r.x0, 'rolls towards the enemy line');
    }
    for (let i = 1; i < o.N; i++) assert.ok(o.rolls[i].launch - o.rolls[i - 1].launch >= 30, 'one by one');
    const tg = foes[0];
    const r0 = o.rolls[0];
    // the planner times the first wheel's pass over the primary target on hits[0] (pT: 0.12 beside the target .. 0.88 far)
    const cross = r0.roll0 + o.pT * o.R.ms;
    assert.ok(Math.abs(cross - hit0) <= 1.5, `wheel 0 crosses the primary target on the hit (${cross.toFixed(1)} vs ${hit0})`);
    assert.ok(r0.x1 > Math.max(...foes.map(f => f.x)), 'the roll ends past the far end of the enemy line');
    for (let age = 0; age <= ult.recovery; age += 10) {
      let seen = 0;
      for (let i = 0; i < o.N; i++) {
        const st = s.authoredWheelsAt(o, i, age);
        if (!st) continue; seen++;
        assert.ok(Number.isFinite(st.x) && Number.isFinite(st.y) && Number.isFinite(st.rot) && Number.isFinite(st.size), 'finite state');
        assert.ok(st.alpha >= 0 && st.alpha <= 1);
        if (age < o.rolls[i].launch) assert.notEqual(st.phase, 'roll');
      }
      assert.ok(seen <= o.N);
    }
    const phases = new Set();
    for (let i = 0; i < o.N; i++) for (let age = 0; age <= ult.recovery; age += 20) { const st = s.authoredWheelsAt(o, i, age); if (st) phases.add(st.phase); }
    // no 'back' phase: the wheel never returns to Tu La
    assert.deepEqual([...phases].sort(), ['drop', 'orbit', 'roll']);
    // after the last wheel reaches the end of the line nothing is left on screen ("tan luon")
    assert.equal(s.authoredWheelsAt(o, o.N - 1, o.rolls[o.N - 1].done + 1), null);
    for (let i = 0; i < o.N; i++) assert.equal(s.authoredWheelsAt(o, i, o.rolls[i].roll1), null, `wheel ${i} gone at the line end`);
  }
});

test('planner: exactly 6 wheels total; each launch removes one from the orbit 6->5->4->3->2->1->0', () => {
  const { s, info } = scope();
  const foes = [320, 500, 680].map((y, i) => ({ id: 'e' + i, team: 'enemy', x: 1065, y, hp: 100 }));
  const o = s.authoredWheelsPlan(ult, info.actor, foes, foes);
  assert.equal(ult.wheels.count, 6, 'six wheels');
  assert.equal(o.N, 6); assert.equal(o.rolls.length, 6, 'exactly six rolls, no spare wheel');
  // all six orbit before the first launch (the last one has finished materialising)
  const before = o.rolls[0].launch - 1;
  assert.ok(before > ult.wheels.form.from + 5 * ult.wheels.form.step + ult.wheels.form.ms, 'all formed before launch');
  assert.equal(s.authoredWheelsOrbitCount(o, before), 6, '6 wheels orbiting');
  let prev = 6;
  for (let i = 0; i < o.N; i++) {
    const c = s.authoredWheelsOrbitCount(o, o.rolls[i].launch + 1);
    assert.equal(c, prev - 1, `wheel ${i} leaves the orbit, ${prev} -> ${prev - 1}`);
    prev = c;
  }
  assert.equal(prev, 0);
  // nothing orbits after the 6th launch, and no wheel ever comes back to the orbit
  assert.equal(s.authoredWheelsOrbitCount(o, o.rolls[5].launch + 1), 0);
  for (let age = 0; age <= ult.recovery; age += 10) {
    let orbit = 0, seen = new Set();
    for (let i = 0; i < o.N; i++) {
      const st = s.authoredWheelsAt(o, i, age);
      if (!st) continue; seen.add(i);
      if (st.phase === 'orbit') { orbit++; assert.ok(age < o.rolls[i].launch, `wheel ${i} still orbiting after launch @${age}`); }
      assert.ok(age < o.rolls[i].done, `wheel ${i} drawn after it vanished @${age}`);
    }
    assert.ok(orbit <= 6);
    for (const i of seen) assert.ok(i >= 0 && i < 6, 'no wheel spawned outside the six');
  }
});

test('step stance: Tu La steps only to just in front of our own front row (no lunge into the enemy)', () => {
  assert.equal(ult.lunge.mode, 'step', 'ultimate lunge is the short step, not the melee dash');
  assert.ok(ult.lunge.stepBodies > 0 && ult.lunge.stepBodies <= 0.5, 'a small step, "1 chút xíu"');
  const actor = { id: 'p1', team: 'player', x: 430, y: 560, homeAnchor: { x: 430, y: 560 } };
  const mates = [{ id: 'p2', team: 'player', x: 560, y: 380, hp: 100 }];
  const foesA = [320, 500, 680].map((y, i) => ({ id: 'e' + i, team: 'enemy', x: 1065, y, hp: 100 }));
  const foesB = foesA.map(f => ({ ...f, x: 1500 }));
  const a = scope({ actor, mates, foes: foesA, units: [actor, ...mates, ...foesA] });
  const b = scope({ actor, mates, foes: foesB, units: [actor, ...mates, ...foesB] });
  const stA = a.s.authoredStepAnchor(actor, ult.lunge), stB = b.s.authoredStepAnchor(actor, ult.lunge);
  assert.deepEqual([stA.x, stA.y], [stB.x, stB.y], 'stance depends on our own front row, not on where the enemies stand');
  assert.ok(stA.x > 560, 'stands in front of our front row');
  assert.ok(stA.x - 560 <= 220 * ult.lunge.stepBodies + 1e-6, 'only a little past the front row');
  assert.ok(stA.x >= actor.x, 'never steps backwards');
  assert.ok(stA.x < 1065 - 220 * 0.45 - 100, 'far from the old melee anchor (no dash into the enemy)');
  assert.equal(stA.y, actor.y);
  // the runtime realises the step through the lunge branch (no authoredMeleeAnchor when mode is step)
  assert.match(runtime, /lungeSpec\?\.mode==='step'\?authoredStepAnchor\(actor,lungeSpec\):authoredMeleeAnchor\(actor,lungeTarget,lungeSpec\)/);
});

for (const actorX of [430, 966])
  test(`dry run: orbit under/over layers, rolling track below, no NaN, frame bound (caster x=${actorX})`, () => {
    const { s, info } = scope({ actor: { id: 'p1', team: 'player', x: actorX, y: 560 } });
    let drawn = 0, underDrawn = 0, smear = 0, track = 0;
    for (let age = 0; age <= ult.recovery; age += 16) {
      for (const under of [true, false]) {
        const r = recorder();
        (under ? s.drawAuthoredWheelsUnder : s.drawAuthoredWheels)(r.ctx, age);
        assert.deepEqual(r.bad, [], `@${age} under=${under}`);
        assert.equal(r.depth(), 0, `@${age} save/restore`);
        for (const o of r.ops) if (o.alpha > 0.01) for (const [x, y] of o.pts) assert.ok(x >= 0 && x <= 1600 && y >= 0 && y <= 870, `@${age} leaves the frame ${x.toFixed(0)},${y.toFixed(0)}`);
        if (under) { underDrawn += r.ops.length; track += r.ops.filter(o => o.src === 'vfx-wheel-fire').length; }
        else { drawn += r.ops.length; smear += r.ops.filter(o => o.comp === 'lighter').length; }
        assert.ok(r.ops.length <= 64, `@${age} ${r.ops.length} ops`);
        if (age < ult.wheels.form.from) assert.equal(r.ops.length, 0, `@${age} before the wheels form`);
        if (info.wheels && age > Math.max(...info.wheels.rolls.map(r => r.done)) + 1) {
          // every wheel has returned and vanished; only the fading painted burn track stays on the floor
          if (under) assert.deepEqual([...new Set(r.ops.map(o => o.src))].filter(s => s !== 'vfx-wheel-fire'), [], `@${age} only the burn track below`);
          else assert.equal(r.ops.filter(o => o.src !== PLUME).length, 0, `@${age} front wheels vanished (a beat plume may still fade)`);
        }
      }
    }
    assert.ok(drawn > 100, `front sprites drawn (${drawn})`);
    assert.ok(underDrawn > 50, `far orbit + track drawn below (${underDrawn})`);
    assert.ok(track > 20, `painted burn track below drawn (${track})`);
    assert.ok(smear > 20, `additive smear/glows drawn (${smear})`);
    assert.ok(info.wheels && info.wheels.N === ult.wheels.count, 'plan cached on the action');
  });

test('reduced motion keeps the painted wheels but drops smear/glow; skipping draws nothing; missing art draws nothing', () => {
  const age = 2900;
  const run = (sc) => { const r1 = recorder(); sc.s.drawAuthoredWheels(r1.ctx, age); const r2 = recorder(); sc.s.drawAuthoredWheelsUnder(r2.ctx, age); assert.equal(r1.depth(), 0); assert.equal(r2.depth(), 0); return r1.ops.length + r2.ops.length; };
  const full = run(scope());
  const red = run(scope({ reduced: true }));
  assert.ok(full > 0 && red > 0 && red < full, `reduced ${red} < full ${full}`);
  assert.equal(run(scope({ skipping: true })), 0);
  assert.equal(run(scope({ ready: false })), 0);
  const none = scope(); none.s.authoredActions.clear();
  const r = recorder(); none.s.drawAuthoredWheels(r.ctx, age); assert.equal(r.ops.length, 0, 'heroes without the block never reach this code');
});

test('wiring: the cast waits for both wheel clips, and both draw passes are hooked into the runtime', () => {
  assert.ok(runtime.includes('...(spec.wheels?[spec.wheels.vfx,spec.wheels.fire,spec.wheels.beat?.plume]:[])].filter(Boolean);'));
  const rt = runtime.replace(/\r\n/g, '\n');
  assert.ok(rt.includes(" if(typeof drawAuthoredWheelsUnder==='function')drawAuthoredWheelsUnder(ctx,time);\n}"));
  assert.ok(rt.includes(" if(typeof drawAuthoredWheels==='function')drawAuthoredWheels(ctx,time);\n if(typeof authoredFeel!=="));
  const sec = runtime.slice(runtime.indexOf(MARK)).replace(/\/\/[^\n]*/g, '');
  assert.doesNotMatch(sec, /\.filter\s*=|shadowBlur|getImageData|putImageData|createRadialGradient|createLinearGradient|ctx\.filter/);
  assert.match(sec, /REDUCED_MOTION/);
});

test('big wheel at the cell border: the missing half is filled with the mirrored half of the wheel (owner 16/12/2026)', () => {
  const clip = pack.clips['vfx-ultimate'];
  const D = { slug: SLUG, clips: { 'vfx-ultimate': { ...clip, pageFrames: clip.frames, pages: [{ src: 'vfx-ultimate', cols: clip.cols, rows: clip.rows, atlasWidth: clip.atlasWidth, atlasHeight: clip.atlasHeight }] } } };
  const { s } = scope();
  // the owner clip is untouched: the fill is a draw-time mirror about the wheel's own vertical axis, frame by frame
  const tab = s.AUTHORED_VFX_MIRROR[SLUG + '|vfx-ultimate'];
  assert.ok(Array.isArray(tab) && tab.length === 4, 'frames 0..3 hold a wheel cut by the left cell border');
  for (let f = 0; f < tab.length; f++) {
    const [cx, cy, r] = tab[f];
    assert.ok(cx - r < 0, `frame ${f} disc is cut at the border`);
    assert.ok(cy - r > 0 && cy + r < clip.cellH, 'disc rows stay inside the cell');
    const g = s.authoredVfxMirrorGeo(D, 'vfx-ultimate', f, false);
    assert.equal(g.axis, cx); assert.equal(g.hi, 0); assert.ok(g.lo < 0, 'fills only outside the cut border');
    assert.ok(Math.abs((g.hi - g.lo) - (r - cx)) < 1e-9, `frame ${f} fills exactly the missing width`);
    const m = s.authoredVfxMirrorGeo(D, 'vfx-ultimate', f, true);
    assert.equal(m.axis, clip.cellW - cx); assert.equal(m.lo, clip.cellW, 'mirrored sprite is cut on the right');
    assert.ok(Math.abs((m.hi - m.lo) - (r - cx)) < 1e-9, 'same missing width on the other side');
  }
  assert.equal(s.authoredVfxMirrorGeo(D, 'vfx-ultimate', 4, false), null, 'frames holding a whole wheel are left alone');
  assert.equal(s.authoredVfxMirrorGeo({ slug: 'another-hero', clips: D.clips }, 'vfx-ultimate', 0, false), null, 'opt-in by hero slug');
  assert.equal(s.authoredVfxMirrorGeo(D, 'vfx-wheel', 0, false), null, 'other clips take no new path');
  // drawing: one extra mirrored pass, clipped to the missing band left of the cell, at the same scale
  s.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ({ translate() {}, scale() {}, drawImage() {} }) }) };
  const ctx = { saved: 0, clipped: null, drawn: null,
    save() { this.saved++; }, restore() { this.saved--; }, beginPath() {}, rect(x, y, w, h) { this.rect4 = [x, y, w, h]; }, arc(x, y, r) { this.arcArgs = [x, y, r]; }, clip() { this.clipped = this.rect4; },
    translate() {}, scale() {}, drawImage(im, dx, dy, dw, dh) { this.drawn = [dx, dy, dw, dh]; },
    globalAlpha: 1, globalCompositeOperation: 'source-over' };
  const hp = 352, x = 848, y = 300, sc = hp / clip.cellH, g0 = s.authoredVfxMirrorGeo(D, 'vfx-ultimate', 0, false);
  assert.equal(s.authoredVfxMirrorFill(ctx, D, 'vfx-ultimate', 0, hp, x, y, false, {}, D.clips['vfx-ultimate']), true);
  assert.equal(ctx.saved, 0, 'save/restore balanced');
  assert.ok(ctx.clipped && Math.abs(ctx.clipped[0] - (x - clip.pivot * sc + g0.lo * sc)) < 1e-6, 'clip starts at the missing left edge of the wheel');
  assert.ok(Math.abs(ctx.clipped[2] - (g0.hi - g0.lo) * sc) < 1e-6, 'clip width = the missing band');
  assert.ok(ctx.drawn && ctx.drawn[4] === undefined && ctx.drawn[3] === clip.cellH * sc, 'whole cell height mirrored at the sprite scale');
  assert.ok(ctx.arcArgs, 'fill is clipped to the disc so it has a round edge');
  assert.ok(Math.abs(ctx.arcArgs[0] - (x - clip.pivot * sc + g0.axis * sc)) < 1e-6 && Math.abs(ctx.arcArgs[2] - g0.rad * sc) < 1e-6, 'disc clip centred on the wheel axis at the wheel radius');
});

test('battle.html carries the wheel runtime, the block and both art files', () => {
  const html = readFileSync('battle.html', 'utf8');
  assert.ok(html.includes('function drawAuthoredWheelsPart('));
  assert.ok(html.includes("if(typeof drawAuthoredWheels==='function')drawAuthoredWheels(ctx,time);"));
  for (const key of ART) assert.ok(html.includes(pack.clips[key].file), key);
  assert.ok(html.includes('"wheels":{'), 'wheels block embedded in the battle page');
});

// ---- owner 18/12/2026 ("e làm tiếp 545 548 đi"): one damage beat per wheel + the painted flame plume -------------
test('beat plume: cut from cell 13 of the own atlas, hashed, one file, source-over', () => {
  const c = pack.clips[PLUME];
  assert.ok(c, PLUME);
  assert.equal(ult.wheels.beat.plume, PLUME);
  assert.match(c.file, /^vfx-wheel-plume-[0-9a-f]{8}\.webp$/);
  const buf = readFileSync(hero.vfxBase + c.file);
  assert.equal(createHash('sha256').update(buf).digest('hex').slice(0, 8), c.file.slice(-13, -5));
  assert.deepEqual(webpSize(buf), [c.atlasWidth, c.atlasHeight]);
  assert.equal(c.blend, 'source-over');
  assert.match(c.role, /cell 13 of vfx-ultimate/);
  assert.match(c.generator, /build-tula-plume\.py/);
  assert.equal(c.foot, c.cellH, 'anchored at its foot');
  assert.deepEqual(readdirSync(hero.vfxBase).filter(f => f.startsWith(PLUME)), [c.file]);
  assert.equal(ult.sfx.find(x => x.at === 'hit').hit, 0, 'hit cue stays on the first beat only (sound unchanged)');
});

test('beat plume: one plume per beat on the primary target, rises from its feet, fades, never white or additive', () => {
  const { s, info } = scope();
  const target = s.getUnit(info.targets[0]), every = ult.wheels.every, n = ult.hits.length;
  let seen = 0;
  for (let k = 0; k < n; k++) {
    const r = recorder(); s.drawAuthoredWheels(r.ctx, ult.hits[k] + 200);
    assert.deepEqual(r.bad, []); assert.equal(r.depth(), 0);
    const plumes = r.ops.filter(o => o.src === PLUME);
    assert.ok(plumes.length >= 1 && plumes.length <= 4, `beat ${k}: ${plumes.length} plume(s) on screen`);
    for (const o of plumes) {
      assert.equal(o.comp, 'source-over');
      assert.ok(o.alpha > 0 && o.alpha <= 1);
      const ys = o.pts.map(p => p[1]), xs = o.pts.map(p => p[0]);
      assert.ok(Math.abs(Math.max(...ys) - target.y) < 1, 'standing on the target floor');
      assert.ok(Math.min(...xs) < target.x && Math.max(...xs) > target.x, 'over the target');
      assert.ok(Math.min(...ys) >= 0, 'whole plume inside the world');
    }
    seen += plumes.length;
  }
  assert.ok(seen >= n);
  const before = recorder(); s.drawAuthoredWheels(before.ctx, ult.hits[0] - 5);
  assert.equal(before.ops.filter(o => o.src === PLUME).length, 0, 'nothing before the first beat');
  const after = recorder(); s.drawAuthoredWheels(after.ctx, ult.hits[n - 1] + ult.wheels.beat.ms + 5);
  assert.equal(after.ops.filter(o => o.src === PLUME).length, 0, 'gone after the last beat');
  const h = k => { const r = recorder(); s.drawAuthoredWheels(r.ctx, ult.hits[k] + 300); const o = r.ops.filter(x => x.src === PLUME).at(-1); const ys = o.pts.map(p => p[1]); return Math.max(...ys) - Math.min(...ys); };
  assert.ok(h(n - 1) > h(0), 'the big last wheel throws the tallest plume');
  assert.ok(every > 0);
});
