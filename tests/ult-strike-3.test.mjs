import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import vm from 'node:vm';
// Owner 17/12/2026, round 3: "Làm cả 7" after "Đề xuất tiếp". The last seven team ultis get the
// flourish blocks (strike, sweep, wash, linger) of round 1 (tests/ult-strike.test.mjs), and AUTHORED_VFX_HOLD draws
// their star/core bursts as a neighbouring frame (no white flash). Additive data only, the hero's own frames only.
const runtime = readFileSync('src/runtime/authored-hero.js', 'utf8');
const SEVEN = ['bach-y-van-phong', 'chi-dien-hon-su', 'huong-hoa-vo-dau-tang', 'kho-lau-cham-nu', 'sa-lau-lao-quy', 'tam-lo-hong-nu', 'tam-ti-lao-mau'];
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
      if (slug === 'huong-hoa-vo-dau-tang' && b.clip === 'vfx-hh-full-incense') {
        assert.equal(b.source, 'owner 30/12/2026: Hương Hỏa full additive (giữ nguyên cảnh lư hương, sét vàng, scatter, 2 strike cũ, wash và linger)');
      } else if (slug === 'tam-lo-hong-nu' && b.clip === 'vfx-tamlo-full-hearth') {
        assert.equal(b.source, 'owner 30/12/2026: Tâm Lô full additive (giữ hai strike cũ, ba salvo, bloom, wash, linger và hồi máu thật)');
        assert.equal(clips[b.clip].sha256, '09f0e243744abc933fbcf0663cf87d62f19514ed1d054d2ca2f0033bacbe6d8c');
        assert.equal(clips[b.clip].sourceRevision, 'c6044db485685bb85ce6206429f126be40e09857');
        assert.ok(['0,7','8,15','16,23','24,31'].includes(b.frames.join(',')));
      } else assert.match(b.source, /owner 17\/12\/2026 \("Làm cả 7", đợt 3 sau "Đề xuất tiếp"\)/, slug);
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
    if (slug === 'huong-hoa-vo-dau-tang' && !strikes(w.cinematic).some(x => x.clip === 'vfx-hh-full-incense')) {
      const all = strikes(u.cinematic);
      assert.equal(all.length, 6, 'Hương Hỏa: exactly original two and four new strikes');
      assert.deepEqual(all.slice(0, 2), strikes(w.cinematic), 'both complete old owner strikes retained');
      assert.ok(all.slice(2).every(x => x.clip === 'vfx-hh-full-incense'), 'new material only');
      assert.equal(u.cinematic.sweep?.clip, 'vfx-hh-full-incense');
      u.cinematic.strike = all.slice(0, 2);
    }
    if (slug === 'tam-lo-hong-nu' && !strikes(w.cinematic).some(x=>x.clip==='vfx-tamlo-full-hearth')) {
      const all=strikes(u.cinematic);
      assert.equal(all.length,6);assert.deepEqual(all.slice(0,2),strikes(w.cinematic));
      assert.ok(all.slice(2).every(x=>x.clip==='vfx-tamlo-full-hearth'));assert.deepEqual(all.slice(2).map(x=>x.frames),[[0,7],[8,15],[16,23],[24,31]]);
      u.cinematic.strike=all.slice(0,2);
      assert.deepEqual(u.cinematic.backdrop.art,['vfx-basic','vfx-tamlo-full-hearth','vfx-tamlo-full-recovery']);
      assert.equal(u.cinematic.backdrop.theme,'preflight-only');delete u.cinematic.backdrop;
      assert.deepEqual(now.battle.healArt,{ultimate:{vfx:'vfx-tamlo-full-recovery',scale:1.12,front:.82,ms:1500,over:true}});delete now.battle.healArt;
    }
    for (const k of NEW) if (!w.cinematic[k]) delete u.cinematic[k];
    if (slug === 'chi-dien-hon-su' && !w.cinematic.spectacle) {
      assert.equal(u.cinematic.spectacle?.kind, 'soul-theatre');
      delete u.cinematic.spectacle;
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
  for (const slug of SEVEN) assert.ok(slug + '|vfx-ultimate' in hold, slug + ': bursts held');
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

test('a victim of an ulti with an element wash flashes in that colour, not white; other heroes keep white', () => {
  const units = {a: {id: 'a', x: 300, y: 520, team: 0}, e0: {id: 'e0', x: 1065, y: 520, team: 1, h: 230}};
  const g = sandbox({getUnit: id => units[id]});
  g.authoredBodyHeight = u => u.h || 230;
  const victim = {flash: 0.9, flashMs: 160, knock: 0.18, delay: 80, knockMs: 140, recoverMs: 520};
  for (const slug of SEVEN) {
    const u = hero(slug).battle.actions.ultimate;
    if (!u.cinematic.feel?.victim) continue;
    g.authoredFeel.knocks.clear();
    g.authoredFeelImpact({spec: u, actor: units.a, targets: ['e0']}, Number(u.cinematic.feel.hit) || 0);
    const k = g.authoredFeelKnock(units.e0, 0);
    assert.ok(k && k.flash > 0, slug + ': victim flashes');
    assert.equal(k.color, u.cinematic.wash.color, slug + ': in the wash colour');
  }
  g.authoredFeel.knocks.clear();
  g.authoredFeelImpact({spec: {hits: [100], cinematic: {feel: {hit: 0, victim}}}, actor: units.a, targets: ['e0']}, 0);
  assert.equal(g.authoredFeelKnock(units.e0, 0).color, null, 'no wash: the white flash is unchanged');
  assert.match(runtime, /authoredGhostSprite\(def,key,Math\.floor\(frame\),color\|\|'#ffffff'\)/);
});
