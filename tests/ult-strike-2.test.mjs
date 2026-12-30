import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import vm from 'node:vm';
// Owner 17/12/2026, round 2: "Làm cả 7" after "tiếp tục đề xuất làm tướng khác". Seven more ultis get the
// flourish blocks (strike, sweep, wash, linger) of round 1 (tests/ult-strike.test.mjs), and AUTHORED_VFX_HOLD draws
// their star/core bursts as a neighbouring frame (no white flash). Additive data only, the hero's own frames only.
// Heroes whose ultimate the owner replaced with a staged one (23 and 24/12/2026) are checked in tests/ult-scene.test.mjs instead.
const runtime = readFileSync('src/runtime/authored-hero.js', 'utf8');
const SEVEN = ['nam-doc-tieu-vu', 'trieu-cot-ba-bong', 'toa-lien-tu-nu', 'kinh-ho-yeu', 'toan-ban-thuong-nhan'];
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
    if (slug === 'nam-doc-tieu-vu' && clips['vfx-nd-full-grove']) {
      // 30/12 owner approved the four additive Nấm layers. Keep the two exact original
      // 17/12 owner strikes and their provenance; this exception applies only to the new
      // hash-verified material, never to any preceding owner block or another hero.
      assert.equal(strikes(c).length, 6, slug);
      assert.deepEqual(strikes(c).slice(0, 2).map(b => b.clip), ['vfx-ultimate', 'vfx-basic']);
      const added = strikes(c).slice(2);
      assert.ok(added.every(b => b.clip === 'vfx-nd-full-grove'), slug);
      assert.deepEqual(added.map(b => b.source), [
        'Full additive Nấm: textured wet mycelium forms before release; one fixed rear floor; old wash stays.',
        'Full additive Nấm: staggered, grounded canopy of five original solid V5 mushroom caps behind enemies; old rings/strike remain.',
        'Full additive Nấm: toxic pressure bursts at each actual native staged contact; soft short over-layer, leaves old bloom and strike visible.',
        'Full additive Nấm: native-hit-relative whole-material spore/debris aftermath; no added contacts.'
      ]);
      assert.deepEqual(added.map(b => b.frames), [[0,7],[8,15],[16,23],[24,31]]);
      assert.deepEqual(added.map(b => [b.layer,b.pieces,b.entry]), [
        ['under','one',undefined], ['under','one','none'],
        [undefined,'each','none'], ['under','each','none']
      ]);
      const material = clips['vfx-nd-full-grove'];
      assert.equal(material.sha256, 'e5ba591f769fd7bc486b7a905b8a8b9fc19e5df0d1911a5df5b1fa5e4537cb36');
      assert.equal(material.sourceRevision, '61d0ffc04fa76656063f27689c8473c3387b6a32');
      assert.deepEqual(c.backdrop.art, ['vfx-basic', 'vfx-nd-full-grove']);
      assert.equal(c.backdrop.theme, 'preflight-only');
    }
    for (const b of [...strikes(c), c.sweep, c.wash, c.linger].filter(Boolean)) {
      // 29/12 owner requested retaining the old layers and adding a new authored material layer.
      // This permits only the three named Toán Bàn additions; the older provenance remains mandatory.
      if (slug === 'toan-ban-thuong-nhan' && ['vfx-tb-royal-board','vfx-tb-royal-coin','vfx-tb-royal-burst'].includes(b.clip))
        assert.match(b.source,/Owner 29\/12\/2026: ghép ulti mới vào ulti cũ/,slug);
      else if (slug === 'kinh-ho-yeu' && b.clip === 'vfx-kh-full-mirror')
        assert.match(b.source,/Owner 30\/12\/2026: ghép trọn ulti Kính Hồ cũ/,slug);
      else if (slug === 'nam-doc-tieu-vu' && b.clip === 'vfx-nd-full-grove')
        assert.match(b.source,/^Full additive Nấm: /,slug);
      else assert.match(b.source, /owner 17\/12\/2026 \("Làm cả 7", sau "tiếp tục đề xuất làm tướng khác"\)/, slug);
      if (b.clip) {
        const cl = clips[b.clip]; assert.ok(cl, `${slug} ${b.clip}`);
        for (const f of b.frames) assert.ok(Number.isInteger(f) && f >= 0 && f < cl.frames, `${slug} frame ${f}`);
        if (b.impact != null) assert.ok(b.impact >= b.frames[0] && b.impact <= b.frames[1], `${slug} impact inside the run`);
      }
    }
    for (const s of strikes(c)) {
      if (slug === 'nam-doc-tieu-vu' && s.clip === 'vfx-nd-full-grove') {
        // Exact four layer/pieces/entry combinations asserted above. The existing player
        // treats omitted entry as none, and 'each' as one per mandatory native target.
        assert.ok(['under', undefined].includes(s.layer) && ['one','each'].includes(s.pieces), slug);
        assert.ok(['none',undefined].includes(s.entry), slug);
      } else {
        assert.ok(['under', undefined].includes(s.layer) && ['one', 'fill', undefined].includes(s.pieces), slug + ': known layer/pieces');
        assert.ok(['fall', 'rise', 'pop', 'unroll', 'none'].includes(s.entry), slug + ': known entry');
      }
      if (s.until) assert.ok(s.until + (s.fade || 240) <= end + 600, slug + ': a held piece ends with the ulti');
    }
    if (c.sweep) assert.ok(c.sweep.from < c.sweep.to && c.sweep.to <= u.hits[0], slug + ': sweep lands by the first hit');
    if (c.wash) assert.ok(c.wash.from < c.wash.full && c.wash.full <= c.wash.to && c.wash.to + c.wash.out <= end + 600, slug + ': wash window');
  }
});

test('the change is additive: everything main had is unchanged except the stage variant tuning keys', () => {
  for (const slug of SEVEN) {
    const was = mainHero(slug); if (!was || was.battle.actions.ultimate.acting?.scene) continue; // shallow clone without origin/main, or a main that still has the scene the owner took back (24/12/2026)
    const now = structuredClone(hero(slug)), u = now.battle.actions.ultimate, w = was.battle.actions.ultimate;
    for (const k of NEW) if (!w.cinematic[k]) delete u.cinematic[k];
    if (slug === 'toan-ban-thuong-nhan' && !w.cinematic.backdrop && u.cinematic.backdrop?.art?.includes('vfx-tb-royal-board')) {
      // Remove precisely the declared V3 presentation additions before comparing old bytes.
      // Dedicated royalty test fingerprints the unmodified canonical original and validates every new block.
      u.cinematic.strike = u.cinematic.strike.filter(b => !['vfx-tb-royal-board','vfx-tb-royal-coin','vfx-tb-royal-burst'].includes(b.clip));
      delete u.cinematic.backdrop;
    }
    if (slug === 'kinh-ho-yeu' && !strikes(w.cinematic).some(b => b.clip === 'vfx-kh-full-mirror')) {
      // Remove only the five new painted strikes; the original single object must be exact.
      assert.equal(strikes(u.cinematic).length, 6, slug);
      assert.ok(strikes(u.cinematic).slice(1).every(b => b.clip === 'vfx-kh-full-mirror'), slug);
      assert.equal(w.cinematic.strike.clip, 'vfx-ultimate', slug);
      u.cinematic.strike = strikes(u.cinematic)[0];
    }
    if (slug === 'nam-doc-tieu-vu' && !strikes(w.cinematic).some(b => b.clip === 'vfx-nd-full-grove') && strikes(u.cinematic).some(b => b.clip === 'vfx-nd-full-grove')) {
      // Only strip the four authorized opt-in presentation layers and the no-painter
      // lease manifest. Everything originally present in main is still compared below.
      const all = strikes(u.cinematic);
      assert.equal(all.length, 6, slug);
      assert.deepEqual(all.slice(0, 2), strikes(w.cinematic), 'Nấm original complete strikes retained byte-for-byte');
      assert.ok(all.slice(2).every(b => b.clip === 'vfx-nd-full-grove'), slug);
      assert.deepEqual(u.cinematic.backdrop.art, ['vfx-basic','vfx-nd-full-grove']);
      assert.equal(u.cinematic.backdrop.theme, 'preflight-only');
      assert.equal(w.cinematic.backdrop, undefined, slug);
      u.cinematic.strike = all.slice(0, 2);
      delete u.cinematic.backdrop;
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
  for (const slug of SEVEN.filter(x => x !== 'trieu-cot-ba-bong')) assert.ok(slug + '|vfx-ultimate' in hold, slug + ': bursts held');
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
