import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import vm from 'node:vm';
// Owner 17/12/2026 "Làm cả 7" (seven ultis reworked, after "e ko được dùng chớp trắng nữa"): cinematic.strike puts
// copies of a run of the hero's own painted frames on every victim (or one big copy over the enemy side, or on empty
// ground between them), each landing on its victim's own hit; AUTHORED_VFX_HOLD draws the near-white frames of a
// painted clip as a neighbouring frame. Additive data only, the hero's own frames only.
// Heroes whose ultimate the owner replaced with a staged one (23 and 24/12/2026) are checked in tests/ult-scene.test.mjs instead.
const runtime = readFileSync('src/runtime/authored-hero.js', 'utf8');
const SEVEN = ['khac-an-lao-tuong', 'hau-tho-dia-mau', 'dang-phat-yeu-co', 'mong-diep-lang', 'thach-dien-phat-tu'];
const NEW = ['sweep', 'wash', 'linger', 'strike'];
const hero = slug => JSON.parse(readFileSync(`assets/characters/${slug}/hero.json`, 'utf8'));
const pack = slug => JSON.parse(readFileSync(hero(slug).vfxMeta, 'utf8'));
const mainHero = slug => { try { return JSON.parse(execFileSync('git', ['show', `origin/main:assets/characters/${slug}/hero.json`], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore']})); } catch { return null; } };
const strikes = c => !c.strike ? [] : Array.isArray(c.strike) ? c.strike : [c.strike];

function sandbox(extra = {}) {
  const g = {Math, Number, Map, Set, Array, Object, String, JSON, console, performance: {now: () => 0}, state: {battleId: 1}, REDUCED_MOTION: false, TEAM_ENEMY: 1,
    document: {createElement: () => ({getContext: () => null})}, ...extra};
  g.window = g; vm.createContext(g);
  for (const f of ['src/runtime/numpy-rng.js', 'src/runtime/vfx-clock.js', 'src/runtime/authored-hero.js']) vm.runInContext(readFileSync(f, 'utf8'), g, {filename: f});
  return g;
}

test('each of the seven heroes adds its new blocks, owner-sourced, with its own clips and frames', () => {
  for (const slug of SEVEN) {
    const u = hero(slug).battle.actions.ultimate, c = u.cinematic, clips = pack(slug).clips;
    assert.ok(strikes(c).length >= 1, slug + ': at least one strike');
    assert.ok(c.wash, slug + ': element wash');
    const end = Math.max(u.vfxEnd || 0, u.recovery || 0, ...u.hits);
    for (const b of [...strikes(c), c.sweep, c.wash, c.linger].filter(Boolean)) {
      // Khắc Ấn V3 appends only the four explicitly reviewed new visual roles;
      // keep the 17/12 provenance constraint on every original and other-hero block.
      if (slug === 'khac-an-lao-tuong' && b.clip === 'vfx-ka-full-hybrid') {
        assert.match(b.source, /^Owner 29\/12\/2026: ghép đầy đủ ulti cũ vào lớp mới/);
        assert.ok(strikes(c).slice(1).includes(b) || b === c.sweep);
      } else if (slug === 'dang-phat-yeu-co' && b.clip === 'vfx-dp-full-material') assert.match(b.source, /Owner 29\/12\/2026: ghép ulti mới vào ulti cũ/, slug);
      else assert.match(b.source, /owner 17\/12\/2026 \("Làm cả 7"/, slug);
      if (b.clip) {
        const cl = clips[b.clip]; assert.ok(cl, `${slug} ${b.clip}`);
        for (const f of b.frames) assert.ok(Number.isInteger(f) && f >= 0 && f < cl.frames, `${slug} frame ${f}`);
        if (b.impact != null) assert.ok(b.impact >= b.frames[0] && b.impact <= b.frames[1], `${slug} impact inside the run`);
      }
    }
    for (const s of strikes(c)) {
      assert.ok(['under', undefined].includes(s.layer) && ['one', 'fill', undefined].includes(s.pieces), slug + ': known layer/pieces');
      assert.ok(['fall', 'rise', 'pop', 'unroll', 'none'].includes(s.entry), slug + ': known entry');
      if (s.until) assert.ok(s.until + (s.fade || 240) <= end + 600, slug + ': a held piece ends with the ulti');
    }
    if (c.sweep) assert.ok(c.sweep.from < c.sweep.to && c.sweep.to <= u.hits[0], slug + ': sweep lands by the first hit');
    if (c.wash) assert.ok(c.wash.from < c.wash.full && c.wash.full <= c.wash.to && c.wash.to + c.wash.out <= end + 600, slug + ': wash window');
  }
});

test('the change is additive: everything main had is unchanged except the stage variant tuning keys', () => {
  for (const slug of SEVEN) {
    const was = mainHero(slug); if (!was) continue; // shallow clone without origin/main
    const now = structuredClone(hero(slug)), u = now.battle.actions.ultimate, w = was.battle.actions.ultimate;
    // Before the V3 merge, compare the old strike object exactly and permit only
    // the three appended scoped material blocks. After merge the entire list is
    // already in main; retain the original whole-object assertion below.
    if (slug === 'khac-an-lao-tuong' && !Array.isArray(w.cinematic.strike) && Array.isArray(u.cinematic.strike)) {
      assert.equal(u.cinematic.strike.length, 4);
      assert.deepEqual(u.cinematic.strike[0], w.cinematic.strike, 'exact old Khắc Ấn strike');
      assert.ok(u.cinematic.strike.slice(1).every(s => s.clip === 'vfx-ka-full-hybrid'));
      u.cinematic.strike = u.cinematic.strike[0];
    }
    for (const k of NEW) if (!w.cinematic[k]) delete u.cinematic[k];
    if (slug === 'dang-phat-yeu-co' && !Array.isArray(w.cinematic.strike) && Array.isArray(u.cinematic.strike)) {
      // Retain the original owner's whole strike; only the five named material entries may be appended.
      assert.equal(u.cinematic.strike.length, 6);
      assert.ok(u.cinematic.strike.slice(1).every(b => b.clip === 'vfx-dp-full-material'));
      u.cinematic.strike = u.cinematic.strike[0];
    }
    if (w.area.stageVariant) {
      // only the piece sizes and ring colour of the existing variant are tuned (the new copies take the stage)
      for (const k of ['size', 'mainSize', 'color']) { delete u.area.stageVariant[k]; delete w.area.stageVariant[k]; }
      assert.equal(u.area.stageVariant.kind, w.area.stageVariant.kind, slug + ': same variant kind');
    }
    // owner 23/12/2026: a new painted basic attack (tests/atk-scene.test.mjs) replaces the old one: its timing and sounds
    // differ from main; the ulti and everything else must still be the same, with as many damage hits as before.
    if (now.battle.actions.basic.scene && !was.battle.actions.basic.scene) {
      assert.equal(now.battle.actions.basic.hits.length, was.battle.actions.basic.hits.length, slug + ': same number of basic hits');
      for (const x of [now, was]) {
        delete x.battle.actions.basic; delete x.battle.tempo.basic;
        for (const cue of Object.keys(x.sfx)) if (/-(basic|atk)(-|$)/.test(cue)) delete x.sfx[cue];
      }
    }
    // host and kit are balance data (22/12/2026 balance pass); this test guards the ulti presentation.
    delete now.host; delete was.host; delete now.kit; delete was.kit;
    assert.deepEqual(now, was, slug);
  }
});

test('no near-white frame is ever drawn: held frames map to a frame of the same clip that is not held', () => {
  const g = sandbox();
  const hold = vm.runInContext('AUTHORED_VFX_HOLD', g);
  for (const k of ['hau-tho-dia-mau|vfx-ultimate', 'mong-diep-lang|vfx-ultimate', 'thach-dien-phat-tu|vfx-ultimate']) assert.ok(k in hold, k); // later rounds add more (tests/ult-strike-2)
  for (const [k, t] of Object.entries(hold)) {
    const [slug, key] = k.split('|'), n = pack(slug).clips[key].frames;
    for (const [from, to] of Object.entries(t)) assert.ok(Number(from) < n && to >= 0 && to < n && !(String(to) in t), `${k} ${from}->${to}`);
    const drawn = [];
    g.authoredSprite = (ctx, def, kk, frame) => { drawn.push(frame); return true; };
    const def = {slug, clips: {[key]: {frames: n, frameMs: 90, cellH: 200}}};
    for (let age = 0; age < n * 90; age += 15) g.drawAuthoredVfxClip({}, def, key, age, 0, 0, 200);
    for (const f of Object.keys(t)) assert.ok(!drawn.includes(Number(f)), `${k}: frame ${f} is never drawn`);
    assert.equal(new Set(drawn).size, n - Object.keys(t).length, `${k}: every other frame still plays`);
  }
  // a hero without an entry takes no new path
  assert.equal(g.authoredHoldFrame({slug: 'khaos'}, 'vfx-ultimate', 12), 12);
});

const enemies = [[1065, 340], [1065, 520], [1065, 700], [1235, 340], [1235, 520], [1235, 700]].map(([x, y], i) => ({id: 'e' + i, x, y, h: 230}));
test('strike pieces: one per victim landing on its own hit, fills on empty ground, or one big copy', () => {
  const g = sandbox(), J = x => JSON.parse(JSON.stringify(x));
  for (const vs of [enemies, enemies.slice(0, 3), [enemies[4]]]) {
    const hits = vs.map((v, i) => ({id: v.id, at: 2000 + i * 90}));
    const each = J(g.authoredStrikePieces({size: [.8, 1], at: 40, fill: 2}, 1, vs, hits, 2000, 7));
    const own = each.filter(p => !p.fill);
    assert.deepEqual(own.map(p => p.id).sort(), vs.map(v => v.id).sort(), 'every victim once');
    for (const p of own) assert.equal(p.T, hits.find(H => H.id === p.id).at + 40, 'lands on its own hit');
    for (const p of each) assert.ok([p.x, p.y, p.size, p.T].every(Number.isFinite) && p.size > 0, 'finite');
    const fills = each.filter(p => p.fill);
    assert.ok(fills.length <= 2);
    for (const f of fills) assert.ok(vs.every(v => Math.hypot(v.x - f.x, (v.y - f.y) * 1.6) > 230 * .45), 'a fill is on empty ground');
    const onlyFill = g.authoredStrikePieces({pieces: 'fill', fill: 4}, 1, vs, hits, 2000, 7);
    assert.ok(onlyFill.every(p => p.fill), 'fill pieces only');
    const one = g.authoredStrikePieces({pieces: 'one', size: 3, at: 10}, 1, vs, hits, 2000, 7);
    assert.equal(one.length, 1); assert.equal(one[0].T, 2010); assert.equal(one[0].size, 230 * 3);
    const noStage = J(g.authoredStrikePieces({step: 70}, 1, vs, null, 2000, 7));
    assert.deepEqual(noStage.map(p => p.T).sort((a, b) => a - b), vs.map((v, i) => 2000 + i * 70), 'without a stage plan: hits[0] + i*step');
  }
  assert.deepEqual(J(g.authoredStrikePieces({}, 1, [], null, 2000, 7)), []);
});

test('the strikes of the seven draw finite frames inside the ulti, under and over the heroes, and skipping hides them', () => {
  for (const slug of SEVEN) for (const reduced of [false, true]) for (const skip of [false, true]) {
    const sprites = [];
    let depth = 0;
    const ctx = new Proxy({}, {get(t, k) { if (k === 'save') return () => depth++; if (k === 'restore') return () => depth--; if (k in t) return t[k]; return () => {}; }, set(t, k, v) { t[k] = v; return true; }});
    const units = Object.fromEntries(enemies.map(e => [e.id, {...e, team: 1}]));
    const g = sandbox({REDUCED_MOTION: reduced, getUnit: id => units[id], __hvIsSkipping: () => skip});
    g.authoredBodyHeight = u => u.h || 230;
    g.authoredSprite = (c, def, key, frame, x, y, scale, mirror, opts) => {
      assert.ok([frame, x, y, scale].every(Number.isFinite), slug + ': finite');
      assert.ok(frame >= 0 && frame < def.clips[key].frames, slug + ': frame in clip');
      if (opts?.alpha != null) assert.ok(opts.alpha > 0 && opts.alpha <= 1, slug + ': alpha');
      sprites.push({key, frame}); return true;
    };
    const u = hero(slug).battle.actions.ultimate, clips = {};
    for (const [k, c] of Object.entries(pack(slug).clips)) clips[k] = {...c, pages: [{cols: c.cols, rows: c.rows}], pageFrames: c.frames};
    const info = {start: 1000, actor: {id: 'a', x: 300, y: 520, team: 0}, targets: enemies.map(e => e.id), spec: u, def: {slug, clips}};
    if (u.area?.stage) info.stagePlan = g.authoredStagePlan(u, info.actor, Object.values(units), clips[u.area.vfx]);
    const end = Math.max(u.vfxEnd, u.recovery);
    let first = Infinity, last = -1;
    for (let age = 0; age <= end + 1500; age += 17) {
      const n = sprites.length;
      g.drawAuthoredFlourishStrikes(ctx, info, age, 'under'); g.drawAuthoredFlourishStrikes(ctx, info, age, 'over');
      if (sprites.length > n) { first = Math.min(first, age); last = age; }
      assert.equal(depth, 0, slug + ': save/restore balanced');
    }
    if (skip) { assert.equal(sprites.length, 0, slug + ': skipping hides the strikes'); continue; }
    assert.ok(sprites.length > 0, slug + ': drew');
    assert.ok(first >= u.release - 700, `${slug}: nothing long before the release (${first})`);
    assert.ok(last <= end + 700, `${slug}: nothing long after the ulti (${last})`);
    const hold = vm.runInContext('AUTHORED_VFX_HOLD', g)[slug + '|vfx-ultimate'] || {};
    for (const s of sprites) if (s.key === 'vfx-ultimate') assert.ok(!(String(s.frame) in hold), `${slug}: no white frame ${s.frame}`);
  }
});

test('the runtime wires the strikes into both passes and battle.html carries the same copy', () => {
  assert.ok(runtime.includes("if(cin.strike)drawAuthoredFlourishStrikes(ctx,info,age,'under');"), 'under the heroes, with the backdrop');
  assert.ok(runtime.includes("if(spec.cinematic?.strike)drawAuthoredFlourishStrikes(ctx,info,age,'over');"), 'over, with the ulti VFX');
  const battle = readFileSync('battle.html', 'utf8');
  for (const f of ['function authoredStrikePieces(', 'function drawAuthoredFlourishStrikes(', 'var AUTHORED_VFX_HOLD=', 'function authoredHoldFrame(']) assert.ok(battle.includes(f), 'battle.html: ' + f);
  assert.ok(!/whiteout|#ffffff['"]?\s*,\s*['"]?strike/.test(runtime.slice(runtime.indexOf('function authoredStrikePieces('), runtime.indexOf('function authoredUltImpact('))), 'no white light in the strike code');
});
