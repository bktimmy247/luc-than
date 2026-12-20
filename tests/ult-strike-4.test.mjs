import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import vm from 'node:vm';
// Owner 17/12/2026, round 4: "Làm cả 5" after "Đề xuất tiếp". Nine more ultis (Tiểu Linh, Lăng Nguyệt, Nguyệt Điệp,
// Khiết Đan, and the five first-round single-target ultis) get the flourish blocks of round 1 (tests/ult-strike.test.mjs);
// AUTHORED_VFX_HOLD draws their star/core bursts as a neighbouring frame, and Khiết Đan's snow-white comet landings take
// the wash colour (no white flash). Additive data only, the hero's own frames only.
const runtime = readFileSync('src/runtime/authored-hero.js', 'utf8');
// Lăng Nguyệt now uses the dedicated v10 spear atlas; see its replacement contract below.
const LEGACY_STRIKES = ['tieu-linh', 'nguyet-diep', 'khiet-dan', 'thiet-hac-dao-nhan', 'thiet-thi-ma-quan', 'can-hon-phan-quan', 'dinh-ba-hai-tac-cam', 'xich-nhat-dao-dong'];
const HELD = ['tieu-linh', 'lang-nguyet', 'thiet-hac-dao-nhan', 'xich-nhat-dao-dong'];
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

test('each remaining round-four hero adds its new blocks, owner-sourced, with its own clips and frames', () => {
  for (const slug of LEGACY_STRIKES) {
    const u = hero(slug).battle.actions.ultimate, c = u.cinematic, clips = pack(slug).clips;
    assert.ok(strikes(c).length >= 1, slug + ': at least one strike');
    assert.ok(c.wash || c.slashes, slug + ': element wash');
    const end = Math.max(u.vfxEnd || 0, u.recovery || 0, ...u.hits);
    const old = mainHero(slug)?.battle.actions.ultimate.cinematic || {};
    for (const b of [...strikes(c), c.sweep, c.wash, c.linger].filter(Boolean)) {
      if (Object.values(old).some(o => JSON.stringify(o) === JSON.stringify(b))) continue; // a block main already had
      // a block from an earlier owner round (CI's shallow checkout has no origin/main to compare against)
      if (!/đợt 4/.test(b.source)) { assert.match(b.source, /^owner \d+\/12\/2026/, slug); continue; }
      assert.match(b.source, /owner 17\/12\/2026 \("Làm cả 5", đợt 4 sau "Đề xuất tiếp"\)/, slug);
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
  for (const slug of LEGACY_STRIKES) {
    const was = mainHero(slug); if (!was) continue; // shallow clone without origin/main
    const now = structuredClone(hero(slug)), u = now.battle.actions.ultimate, w = was.battle.actions.ultimate;
    for (const k of NEW) if (!w.cinematic[k]) delete u.cinematic[k];
    if (w.area.stageVariant) {
      // only the piece sizes and ring colour of the existing variant are tuned (the new copies take the stage)
      for (const k of ['size', 'mainSize', 'color']) { delete u.area.stageVariant[k]; delete w.area.stageVariant[k]; }
      assert.equal(u.area.stageVariant.kind, w.area.stageVariant.kind, slug + ': same variant kind');
    }
    // owner 18/12/2026 ("Khiết Đan sao băng còn rơi thì còn nảy damage"): her ulti's one hit becomes six over the comet
    // rain (first hit unchanged), and the hit sound keeps playing once, on the first hit
    if (slug === 'khiet-dan' && w.hits.length < u.hits.length) { // only while main is older than that change
      assert.equal(u.hits[0], w.hits[0], slug + ': first hit unchanged');
      u.hits = w.hits; for (const s of u.sfx) if (s.at === 'hit') { assert.equal(s.hit, 0); delete s.hit; }
    }
    assert.deepEqual(now, was, slug);
  }
});

test('no near-white frame is ever drawn: held frames map to a frame of the same clip that is not held', () => {
  const g = sandbox();
  // This frame-selection test spies on sprite draws. Supply atlas pages, but do not decode images.
  g.Image = class { complete = false; };
  const hold = vm.runInContext('AUTHORED_VFX_HOLD', g);
  for (const slug of HELD) assert.ok(slug + '|vfx-ultimate' in hold, slug + ': bursts held');
  for (const [k, t] of Object.entries(hold)) {
    const [slug, key] = k.split('|'), clip = pack(slug).clips[key], n = clip.frames;
    for (const [from, to] of Object.entries(t)) assert.ok(Number(from) < n && to >= 0 && to < n && !(String(to) in t), `${k} ${from}->${to}`);
    const drawn = [];
    g.authoredSprite = (ctx, def, kk, frame) => { drawn.push(frame); return true; };
    const pages = (clip.pages || [clip]).map(page => ({...page, src: hero(slug).vfxBase + page.file}));
    const def = {slug, clips: {[key]: {...clip, frameMs: 90, pages, pageFrames: clip.pageFrames || clip.cols * clip.rows}}};
    for (let age = 0; age < n * 90; age += 15) g.drawAuthoredVfxClip({}, def, key, age, 0, 0, 200);
    for (const f of Object.keys(t)) assert.ok(!drawn.includes(Number(f)), `${k}: frame ${f} is never drawn`);
    assert.equal(new Set(drawn).size, n - Object.keys(t).length, `${k}: every other frame still plays`);
  }
  // a hero without an entry takes no new path
  assert.equal(g.authoredHoldFrame({slug: 'khaos'}, 'vfx-ultimate', 12), 12);
});

test('Lăng Nguyệt v10: spear atlas, release cue and contacts stay aligned in config and embed', () => {
  const h = hero('lang-nguyet'), u = h.battle.actions.ultimate;
  const clip = pack('lang-nguyet').clips['vfx-ultimate'];
  const g = sandbox(), key = h.sourceId;
  const line = readFileSync('battle.html', 'utf8').split('\n').find(l => l.startsWith('var AUTHORED_HEROES='));
  assert.ok(line, 'folded runtime must carry the authored hero table');
  const embedded = JSON.parse(line.slice('var AUTHORED_HEROES='.length, -1))[key];
  assert.ok(embedded, 'the shipped hero must be in the authored table');
  assert.deepEqual(embedded.battle.actions.ultimate, u);
  assert.deepEqual(embedded.sfxCues, Object.keys(h.sfx));
  assert.equal(u.cinematic, undefined, 'no old cinematic or full-screen flash');
  assert.deepEqual(u.sfx, [{cue: 'lang-nguyet-ultimate', at: 'release', lead: 0}]);
  assert.equal(h.sfx[u.sfx[0].cue], 'lang-nguyet/ultimate.wav');
  assert.deepEqual(h.kit.ultimate.fx, {kind: 'damage', target: 'aoe_enemy', power: 2.1});
  assert.equal(u.area.vfx, 'vfx-ultimate');
  assert.equal(u.area.single, true, 'one screen-scale atlas, not a copy per target');
  assert.equal(clip.sourceClip, 'spear-cylinder-v10');
  assert.deepEqual([clip.frames, clip.frameMs], [40, 200]);
  const contacts = clip.vfxSource.timings.hit_times_s;
  assert.equal(contacts.length, 12, 'visual contacts do not define the engine hit count');
  assert.deepEqual(u.hits, contacts.map(t => u.release + Math.round(t * 1000)));
  assert.equal(u.vfxEnd, u.release + clip.frames * clip.frameMs);
  assert.ok(u.hits.at(-1) < u.vfxEnd && u.recovery >= u.vfxEnd);
  const atlas = embedded.clips[u.area.vfx];
  assert.deepEqual([atlas.frames, atlas.frameMs], [clip.frames, clip.frameMs]);
  assert.equal(atlas.pages[0].src, h.vfxBase + clip.file);
  const reflect = vm.runInContext('AUTHORED_VFX_REFLECT', g)['lang-nguyet|vfx-ultimate'];
  assert.equal(reflect.depth, 50, 'keep edge continuation active');
  assert.match(reflect.bits, /^[0-9a-f]+$/);
  assert.ok(reflect.bits.length <= clip.frames && /[1-9a-f]/.test(reflect.bits));
});

test('reflected Lăng Nguyệt spear edges use the held atlas frame too', () => {
  const clip = pack('lang-nguyet').clips['vfx-ultimate'];
  const meta = {...clip, pages: [{...clip, src: hero('lang-nguyet').vfxBase + clip.file}], pageFrames: clip.cols * clip.rows};
  const g = sandbox();
  const key = 'vfx-ultimate', def = {slug: 'lang-nguyet', clips: {[key]: meta}};
  const frames = [], cells = [], reflections = [];
  const image = {complete: true, naturalWidth: clip.atlasWidth};
  const cell = {};
  g.authoredSprite = (_ctx, _def, _key, frame) => { frames.push(frame); return true; };
  g.authoredPage = (_def, _key, pageIndex, page) => {
    assert.equal(pageIndex, 0);
    assert.equal(page, meta.pages[0]);
    return image;
  };
  g.authoredCellCached = (im, sx, sy) => {
    assert.equal(im, image);
    cells.push(sy / clip.cellH * clip.cols + sx / clip.cellW);
    return cell;
  };
  const ctx = new Proxy({}, {get(_target, key) {
    return key === 'drawImage' ? bmp => reflections.push(bmp) : () => {};
  }});
  g.drawAuthoredVfxClip(ctx, def, key, 7 * clip.frameMs, 0, 0, 200);
  assert.deepEqual(frames, [8], 'base draw skips the held frame 7');
  assert.deepEqual(cells, [8], 'reflection also skips the held frame 7');
  assert.deepEqual(reflections, [cell, cell], 'left and top edges are drawn from frame 8');
});

const enemies = [[1065, 340], [1065, 520], [1065, 700], [1235, 340], [1235, 520], [1235, 700]].map(([x, y], i) => ({id: 'e' + i, x, y, h: 230}));
test('round-four cinematic strikes draw finite frames inside the ulti, under and over the heroes, and skipping hides them', () => {
  for (const slug of LEGACY_STRIKES) for (const reduced of [false, true]) for (const skip of [false, true]) {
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
  for (const slug of LEGACY_STRIKES) {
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

test("Khiet Dan's comet landings are drawn in the wash colour (held frames respected); without a wash the white burst stays", () => {
  const g = sandbox();
  const asked = [];
  g.authoredGhostSprite = (def, key, frame, tint) => { asked.push({key, frame, tint}); return {canvas: {}, clip: def.clips[key]}; };
  const calls = [];
  const ctx = new Proxy({}, {get(t, k) { if (k === 'drawImage') return (...a) => calls.push(a); return () => {}; }});
  const c = pack('khiet-dan').clips['vfx-ultimate-impact'];
  const def = {slug: 'khiet-dan', clips: {'vfx-ultimate-impact': c}};
  const tint = hero('khiet-dan').battle.actions.ultimate.cinematic.wash.color;
  for (let age = 0; age < c.frames * c.frameMs; age += 20) g.drawAuthoredTintedClip(ctx, def, 'vfx-ultimate-impact', age, 500, 500, 200, false, tint);
  assert.ok(asked.length && asked.every(a => a.tint === tint && a.frame >= 0 && a.frame < c.frames), 'tinted frames of the clip');
  assert.equal(calls.length, asked.length, 'each frame drawn once');
  assert.match(runtime, /const tint=spec\.cinematic\?\.wash\?\.color;\n(?:\s*\/\/[^\n]*\n)?\s*if\(tint\)drawAuthoredTintedClip\(ctx,def,r\.impactVfx,/);
  assert.match(runtime, /else drawAuthoredVfxClip\(ctx,def,r\.impactVfx,local-m\.fallMs,x,gy,h\*m\.scale\*0\.65,\{mirror:m\.mirror\}\);/);
  assert.match(tint, /^#[0-9a-f]{6}$/i);
});

test('owner 18/12/2026: Khiết Đan whirlpools lie flat under each foe, Thiết Thi ulti is layered', () => {
  const kd = strikes(hero('khiet-dan').battle.actions.ultimate.cinematic)[0];
  // one whirlpool per foe (not one over the enemy side), centred on the feet and squashed to the floor
  assert.equal(kd.pieces, undefined);
  assert.equal(kd.layer, 'under');
  assert.ok(Math.abs(kd.lift + kd.size / 2) < 1e-9, 'centre on the feet');
  assert.ok(kd.squash > 0 && kd.squash < 1, 'laid flat');
  assert.match(readFileSync('src/runtime/authored-hero.js', 'utf8'), /const sq=Number\(st\.squash\);if\(sq>0&&sq<1\)\{ctx\.translate\(x,yc\);ctx\.scale\(1,sq\);ctx\.translate\(-x,-yc\);\}/);
  const tt = strikes(hero('thiet-thi-ma-quan').battle.actions.ultimate.cinematic);
  assert.ok(tt.length >= 4, 'several beats');
  assert.ok(tt.some(s => s.layer === 'under' && s.pieces === 'one' && s.size >= 2), 'a large summoning circle under the target');
  assert.ok(tt.some(s => s.fill > 0), 'a ring of risen dead around the target');
});
