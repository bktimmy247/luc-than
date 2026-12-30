import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import vm from 'node:vm';
// Owner 18/12/2026, round 5: "Gộp, làm cả 6" after "xong đề xuất tiếp các tướng khác nhé". Six more ultis (Khaos,
// Mộ Bia Kiếm Khách, Ngự Cốt Kiếm Cơ, Trúc Nhân Vô Cốt, Hoa Nghiệt Nữ, Chúc Long Hỏa Đồng) get the flourish blocks of
// round 1 (tests/ult-strike.test.mjs); AUTHORED_VFX_HOLD draws their star/core bursts as a neighbouring frame (no white
// flash). Additive data only, the hero's own frames only.
// Heroes whose ultimate the owner replaced on 23/12/2026 with a staged one are checked in tests/ult-scene.test.mjs instead.
const runtime = readFileSync('src/runtime/authored-hero.js', 'utf8');
const SIX = ['khaos', 'hoa-nghiet-nu', 'chuc-long-hoa-dong'];
const HELD = ['hoa-nghiet-nu', 'chuc-long-hoa-dong'];
const NEW = ['sweep', 'wash', 'linger', 'strike', 'backdrop']; // backdrop: Khaos ink void (owner 18/12/2026)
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

test('each of the six heroes adds its new blocks, owner-sourced, with its own clips and frames', () => {
  for (const slug of SIX) {
    const u = hero(slug).battle.actions.ultimate, c = u.cinematic, clips = pack(slug).clips;
    assert.ok(strikes(c).length >= 1, slug + ': at least one strike');
    assert.ok(c.wash || c.slashes, slug + ': element wash');
    const end = Math.max(u.vfxEnd || 0, u.recovery || 0, ...u.hits);
    const old = mainHero(slug)?.battle.actions.ultimate.cinematic || {};
    for (const b of [...strikes(c), c.sweep, c.wash, c.linger].filter(Boolean)) {
      if (Object.values(old).some(o => JSON.stringify(o) === JSON.stringify(b))) continue; // a block main already had
      // a block from an earlier owner round (CI's shallow checkout has no origin/main to compare against)
      if (!/đợt 5/.test(b.source)) { assert.match(b.source, /^owner \d+\/12\/2026/, slug); continue; }
      assert.match(b.source, /owner 18\/12\/2026 \("Gộp, làm cả 6", đợt 5 sau "xong đề xuất tiếp các tướng khác nhé"\)/, slug);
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
  for (const slug of SIX) {
    const was = mainHero(slug); if (!was) continue; // shallow clone without origin/main
    const now = structuredClone(hero(slug)), u = now.battle.actions.ultimate, w = was.battle.actions.ultimate;
    for (const k of NEW) if (!w.cinematic[k]) delete u.cinematic[k];
    if (w.area.stageVariant) {
      // only the piece sizes and ring colour of the existing variant are tuned (the new copies take the stage)
      for (const k of ['size', 'mainSize', 'color']) { delete u.area.stageVariant[k]; delete w.area.stageVariant[k]; }
      assert.equal(u.area.stageVariant.kind, w.area.stageVariant.kind, slug + ': same variant kind');
    }
    if (slug === 'hoa-nghiet-nu' && !Array.isArray(w.cinematic.strike)) {
      const current = strikes(u.cinematic);
      // Only the four newly appended native material blocks may be ignored by the old round-5 equivalence guard.
      // The old exact single strike must still be first, and the full inverse descriptor is hashed separately.
      assert.deepEqual(current[0], w.cinematic.strike, slug + ': owner round-5 strike kept verbatim');
      assert.equal(current.length, 5, slug + ': exactly four new painted blocks');
      assert.ok(current.slice(1).every(b => b.clip === 'vfx-hoan-full-crimson' && b.source.startsWith('owner 30/12/2026: Hoa Nghiệt full additive')));
      u.cinematic.strike = current[0];
      assert.equal(u.cinematic.slashes.clip, 'vfx-hoan-full-crimson');
      assert.ok(u.cinematic.slashes.source.startsWith('owner 30/12/2026: Hoa Nghiệt full additive'));
      assert.equal(w.cinematic.slashes, undefined, slug + ': no original slashes overwritten');
      delete u.cinematic.slashes;
    }
    if (slug === 'khaos') {
      // owner 18/12/2026 ("chữ ... rơi liên tục vài lần", "damage nảy tương ứng"): four word hits, the old two kept first
      assert.deepEqual(u.hits.slice(0, w.hits.length), w.hits, 'khaos: main hits kept');
      u.hits = w.hits;
      // owner 23/12/2026 picked a new basic attack (Cưỡi Mây Quật Bút, tests/khaos-surf.test.mjs); the ulti stays as it was
      for (const h of [now, was]) { delete h.battle.actions.basic; delete h.battle.tempo.basic; for (const c of Object.keys(h.sfx)) if (/^khaos-(basic|surf)/.test(c)) delete h.sfx[c]; }
    }
    // owner 23/12/2026: a new painted basic attack (tests/atk-scene.test.mjs) replaces the old one: its timing and sounds
    // differ from main; the ulti and everything else must still be the same, with as many damage hits as before.
    if (now.battle.actions.basic?.scene && !was.battle.actions.basic.scene) {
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
  for (const slug of HELD) assert.ok(slug + '|vfx-ultimate' in hold, slug + ': bursts held');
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
  assert.equal(g.authoredHoldFrame({slug: 'kim-o'}, 'vfx-ultimate', 12), 12);
});

const enemies = [[1065, 340], [1065, 520], [1065, 700], [1235, 340], [1235, 520], [1235, 700]].map(([x, y], i) => ({id: 'e' + i, x, y, h: 230}));
test('the strikes of the six draw finite frames inside the ulti, under and over the heroes, and skipping hides them', () => {
  for (const slug of SIX) for (const reduced of [false, true]) for (const skip of [false, true]) {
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

test('owner 18/12/2026 round 5: the black hole lies flat at the feet', () => {
  const kh = strikes(hero('khaos').battle.actions.ultimate.cinematic)[0];
  assert.equal(kh.layer, 'under'); assert.ok(Math.abs(kh.lift + kh.size / 2) < 1e-9, 'Khaos: centre on the feet'); assert.ok(kh.squash > 0 && kh.squash < 1);
  // drawn source-over its black cells showed as dark boxes around the foes (round 5 video 3), so it keeps the clip blend
  assert.equal(kh.blend, undefined, 'Khaos: drawn with the clip\'s own screen blend, so its black cell never shows as a box');
  assert.ok(kh.until >= hero('khaos').battle.actions.ultimate.hits[1], 'Khaos: held through the second hit');
});

test('owner 18/12/2026 ("khao nằm mới là khao"): the player Khaos keeps its own lying hero art; the dungeon boss Khaos stays a story boss', () => {
  for (const file of ['src/ui/hunt-battle-visual.js', 'src/ui/folded/hunt-runtime-v1-battle-head.html']) {
    const src = readFileSync(file, 'utf8');
    const body = src.slice(src.indexOf('function inferHuntForm(unit)'), src.indexOf('function huntScaleFor('));
    const inferHuntForm = vm.runInNewContext('(' + body + ')');
    for (const sourceId of ['hero_splus_khaos', 'khaos']) assert.equal(inferHuntForm({ sourceId, name: 'Khaos' }), null, file + ': hero ' + sourceId);
    assert.equal(inferHuntForm({ sourceId: 'gac_mong_1', name: 'Khaos' }), 'story_boss', file + ': dungeon boss by name');
    assert.equal(inferHuntForm({ sourceId: 'gac_mong_1', name: 'Khaos', huntForm: 'story_boss' }), 'story_boss', file + ': dungeon boss by form');
  }
  const c = hero('khaos').battle.actions.ultimate.cinematic;
  assert.equal(c.sweep.clip, 'vfx-basic', 'Khaos: the brush stroke of its own basic attack crosses the field');
  assert.ok(c.sweep.to <= hero('khaos').battle.actions.ultimate.hits[0], 'Khaos: the brush stroke lands by the first hit');
});
