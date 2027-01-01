// Staged ultimates (owner 23/12/2026: one filmed concept picked per hero, Chu Tước approved as "bản thiêu đốt").
// hero.json battle.actions.ultimate.acting.scene=true, drawn by src/runtime/ult-acting.js. These tests hold the data to
// the packaged art, the owner's "no white flash" rule and the promise that the stage only draws.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync, readdirSync} from 'node:fs';
import vm from 'node:vm';
import sharp from 'sharp';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const json = p => JSON.parse(read(p));
const HEROES = ['anh-dang', 'bach-tu', 'bach-tuc', 'bien-sac', 'bu-nhin', 'chu-tuoc-hoa-than', 'cot-luan-thiet-nu', 'cu-luc', 'dao-ngau-tuong-quan', 'de-vuong', 'diem-nuong', 'dinh-ba-hai-tac-cam', 'dong-co', 'ho-lo-thon-thien-dong', 'hoa-co', 'hoa-tinh-lan', 'hoi-khac', 'hong-tuyen', 'huyen-cam', 'kim-tien', 'ky-nuong', 'lan-vu', 'lang-nguyet', 'lang-thach', 'lang-tieu', 'lao-cu', 'lim-nuong', 'luu-ly', 'mi-ma', 'mo-bia-kiem-khach', 'ne-phao', 'ngu-cot-kiem-co', 'nguyet-diep', 'ong-dia', 'phong-dien', 'phu-dong', 'phu-tram', 'quy-giap', 'song-dong', 'tan-nguyet', 'tao-quan', 'thanh-nguu', 'thiet-hac-dao-nhan', 'thiet-phien-ke-nu', 'thuy-luan', 'tinh-mac', 'truc-nhan-vo-cot', 'trung-co-dong-tu', 'tuyet-vo-ngan', 'van-tuong-son-nhan', 'vong-trieu', 'xich-nhat-dao-dong', 'xuyen-son'];
const hero = s => json(`assets/characters/${s}/hero.json`), ult = s => hero(s).battle.actions.ultimate;
const clipsOf = s => ({...json(`assets/characters/${s}/runtime-meta.json`).clips, ...json(`assets/vfx/${s}/provenance.json`).clips});
const pages = c => c.pages?.length ? c.pages.map(p => ({file: p.file || c.file, w: p.cols * c.cellW, h: p.rows * c.cellH})) : [{file: c.file, w: c.cols * c.cellW, h: c.rows * c.cellH}];

function sandbox(actor, foes, slug) {
  const units = [actor, ...foes];
  const g = {Math, Number, Map, Set, Array, Object, String, JSON, console, performance: {now: () => 0}, state: {battleId: 1}, REDUCED_MOTION: false, TEAM_ENEMY: 2, WORLD: {width: 1600, height: 900},
    document: {createElement: () => ({getContext: () => recorder().ctx})}, units, getUnit: id => units.find(u => u.id === id)};
  g.window = g; vm.createContext(g);
  for (const f of ['src/runtime/numpy-rng.js', 'src/runtime/vfx-clock.js', 'src/runtime/authored-hero.js', 'src/runtime/ult-acting.js', 'src/runtime/ult-painters.js']) vm.runInContext(read(f), g, {filename: f});
  g.authoredBodyHeight = () => 200; g.drawUnit = () => {}; g.drawUnitHud = () => {}; g.authoredPage = () => ({}); g.authoredReady = () => true;
  const spec = ult(slug), target = foes[0];
  const info = {actor, spec, def: {slug, clips: Object.fromEntries(Object.entries(clipsOf(slug)).map(([k, c]) => [k, {...c, pageFrames: c.pageFrames || c.frames, pages: (c.pages || [{cols: c.cols, rows: c.rows}]).map(p => ({...p}))}]))}, battleId: 1, start: 1, speed: 1, targets: foes.map(u => u.id), acting: g.authoredActingPlan(spec.acting, actor, target)};
  info.acting.targetId = target.id;
  return {g, info, spec};
}
function recorder() {
  const ops = [], bad = []; let depth = 0;
  const num = (n, a) => { for (const x of a) if (typeof x === 'number' && !Number.isFinite(x)) bad.push(n); };
  const grad = {addColorStop(o, c) { if (!(o >= 0 && o <= 1) || /NaN|undefined/.test(c)) bad.push('stop ' + o + ' ' + c); }};
  const t = {canvas: {width: 1600, height: 900}, globalAlpha: 1};
  const ctx = new Proxy(t, {
    get(_, k) { if (k in t) return t[k]; if (k === 'save') return () => { depth++; }; if (k === 'restore') return () => { depth--; };
      if (k === 'createRadialGradient' || k === 'createLinearGradient') return (...a) => { num(k, a); return grad; };
      if (k === 'getImageData' || k === 'createImageData') return () => ({data: new Uint8ClampedArray(16)});
      return (...a) => { num(k, a); ops.push(k); }; },
    set(_, k, v) { if (typeof v === 'number' && !Number.isFinite(v)) bad.push(k); t[k] = v; return true; }});
  return {ctx, ops, bad, depth: () => depth};
}
const six = (team, alive = [0, 1, 2, 3, 4, 5]) => alive.map(i => ({id: `${team}:${i}`, team, slot: i, hp: 100, x: team === 2 ? 1065 + 170 * (i > 2) : 535 - 170 * (i > 2), y: 340 + 180 * (i % 3)}));
const caster = team => ({id: 'me', team, slot: 0, hp: 100, x: team === 1 ? 535 : 1065, y: 340});

test('exactly the picked heroes are staged', () => {
  const staged = readdirSync(new URL('../assets/characters/', import.meta.url)).filter(s => existsSync(new URL(`../assets/characters/${s}/hero.json`, import.meta.url)) && ult(s)?.acting?.scene);
  assert.deepEqual(staged.sort(), HEROES);
});

test('every clip, frame and cue the stage names is packaged', () => {
  for (const s of HEROES) {
    const h = hero(s), u = ult(s), a = u.acting, clips = clipsOf(s);
    for (const x of [...(a.props || []).filter(p => !p.victims && !p.glow), ...(a.parts || []).filter(p => p.vfx)]) {
      const c = clips[x.vfx]; assert.ok(c, `${s} ${x.vfx}`);
      for (const f of [x.hold, x.frame, x.from, x.from != null && x.count ? x.from + x.count - 1 : null, ...(x.frames || []).map(q => q[1]), ...(x.heat?.t || []).map(q => q[1]), x.heat?.burn?.noise]) if (f != null && !(x.kind && x.from === f)) assert.ok(f >= 0 && f < c.frames, `${s} ${x.vfx} frame ${f}/${c.frames}`);
    }
    for (const k of [...Object.keys(a.bytes || {}), ...(a.sprites || [])]) assert.ok(clips[k], `${s} ${k}`);
    for (const p of Object.values(a.bytes || {})) assert.match(a.palettes[p], /^([0-9a-f]{8}){2,256}$/, `${s} palette ${p}`);
    let last = -1;
    for (const [at, f, clip] of a.frames) { const c = clips[clip || u.clip]; assert.ok(c && f >= 0 && f < c.frames, `${s} body ${clip || u.clip} ${f}`); assert.ok(at >= last, s + ': body frames in order'); last = at; }
    for (const c of u.sfx) assert.ok(h.sfx[c.cue] && existsSync(new URL('../assets/audio/sfx/' + h.sfx[c.cue], import.meta.url)), `${s} ${c.cue}`);
    for (const [k, c] of Object.entries(json(`assets/vfx/${s}/provenance.json`).clips)) for (const p of pages(c)) assert.ok(existsSync(new URL(`../assets/vfx/${s}/${p.file}`, import.meta.url)), `${s} ${k} ${p.file}`);
  }
});

test('owner 17/12/2026: no white flash, in any colour the stage names', () => {
  for (const s of HEROES) {
    const u = ult(s);
    assert.equal(u.cinematic.impact?.flash || 0, 0, s);
    for (const c of JSON.stringify(u).match(/#[0-9a-f]{6}/gi) || []) assert.ok(Math.min(...[1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))) <= 200, `${s} ${c}`);
    for (const g of u.acting.grades || []) assert.ok(Math.max(...[1, 3, 5].map(i => parseInt(g.color.slice(i, i + 2), 16))) <= 200 || (g.alpha ?? 1) <= .5, `${s} wash ${g.color}`);
  }
});

// What ult-acting.js keeps of a one-byte-per-pixel clip: the painted box of every cell (same floor as loadHeat).
async function kept(s, c, floor, channel = 0) {
  let sum = 0;
  for (const p of c.pages || [{file: c.file, cols: c.cols, rows: c.rows, frames: c.frames}]) {
    const {data, info} = await sharp(readFileSync(new URL(`../assets/vfx/${s}/${p.file}`, import.meta.url))).ensureAlpha().raw().toBuffer({resolveWithObject: true});
    for (let n = 0; n < p.frames; n++) {
      const X = n % p.cols * c.cellW, Y = Math.floor(n / p.cols) * c.cellH; let x0 = c.cellW, x1 = -1, y0 = c.cellH, y1 = -1;
      for (let y = 0; y < c.cellH; y++) for (let x = 0, o = ((Y + y) * info.width + X) * info.channels; x < c.cellW; x++, o += info.channels) if (data[o + channel] >= floor) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; }
      if (x1 >= 0) sum += (x1 - x0 + 1) * (y1 - y0 + 1);
    }
  }
  return sum / 2 ** 20;
}

test('the art of one staged ultimate stays in less than 44 MiB, no page above 12 MiB', async () => {
  for (const s of HEROES) {
    const own = Object.entries(json(`assets/vfx/${s}/provenance.json`).clips).filter(([k]) => k.startsWith('vfx-ult-'));
    // props[].heat clips are kept as one byte per pixel (ult-acting.js loadHeat): their pages are decoded once, one after the
    // other, and dropped; only the bytes inside the painted boxes stay
    const heat = new Map((ult(s).acting.props || []).filter(p => p.heat).map(p => [p.vfx, p.heat.palette ? 1 : 13]));
    for (const k of Object.keys(ult(s).acting.bytes || {})) heat.set(k, 8); // painted scenes: one palette index per pixel, by alpha
    let sum = 0; for (const [k, c] of own) { for (const p of pages(c)) { const b = p.w * p.h * 4 / 2 ** 20; assert.ok(b <= 12, `${s} ${k} ${b}`); if (!heat.has(k)) sum += b; } if (heat.has(k)) sum += await kept(s, c, heat.get(k), ult(s).acting.bytes?.[k] ? 3 : 0); }
    assert.ok(sum > 0 && sum < 44, `${s} ${sum.toFixed(1)} MiB`);
    // the cast waits until its whole set is decoded, next to twelve idle pages in one ~108 MiB cache: a 36 MiB set never
    // fitted and Lăng Tiêu stood still for the full 4 s timeout
    const u = ult(s), all = clipsOf(s), set = new Set([u.clip, ...u.acting.frames.map(f => f[2]), ...(u.acting.props || []).map(x => x.vfx), ...(u.acting.parts || []).map(x => x.vfx), ...(u.acting.sprites || []), ...(u.acting.flyers || []).flatMap(f => [f.head, f.body])].filter(k => k && !heat.has(k)));
    let cast = 0; for (const k of set) for (const p of pages(all[k])) cast += p.w * p.h * 4 / 2 ** 20;
    assert.ok(cast <= 28, `${s} needs ${cast.toFixed(1)} MiB at once to cast`);
  }
});

for (const team of [1, 2]) test(`the whole ultimate draws finite, balanced frames and the hero ends on his own square (team ${team})`, () => {
  for (const s of HEROES) {
    for (const alive of ult(s).acting.painter ? [[0, 1, 2, 3, 4, 5], [4], [0, 5]] : [[0, 1, 2, 3, 4, 5]]) {
    const me = caster(team), foes = six(3 - team, alive), {g, info, spec} = sandbox(me, foes, s), before = JSON.stringify([me, foes]);
    g.authoredSprite = (ctx, def, key, frame, x, y, k) => { assert.ok(def.clips[key] && Number.isFinite(k), `${s} ${key}`); ctx.drawImage(x, y, frame); return true; };
    g.authoredGhostSprite = (def, key, frame) => { assert.ok(def.clips[key] && frame >= 0, `${s} ghost ${key}`); return null; };
    const end = Math.max(spec.recovery, spec.vfxEnd); let drew = 0;
    for (let age = 0; age <= end; age += 40) {
      const r = recorder(); for (const z of ['floor', 'mid', 'over']) g.ultActing.draw(r.ctx, info, age, z);
      assert.deepEqual(r.bad, [], `${s} at ${age}`); assert.equal(r.depth(), 0, `${s} at ${age}: save/restore`); if (r.ops.length) drew++;
    }
    assert.ok(drew > 20, `${s} drew ${drew} steps`);
    const last = g.authoredActingPose(info.acting, spec.acting.keys, spec.recovery);
    assert.deepEqual([last.x, last.y, last.a, Math.abs(last.rot % 360), last.s], [me.x, me.y, 1, 0, 1], s + ': back home');
    for (const [k, v] of Object.entries(spec.acting)) if (['cam', 'shakes', 'props', 'parts'].includes(k)) for (const x of v) assert.ok((x.at ?? x.keys?.[0].at ?? 0) <= end, `${s} ${k} starts inside the ultimate`);
    assert.equal(JSON.stringify([me, foes]), before, s + ': drawing never moves or hurts a unit');
    }
  }
});

test('the two sides mirror each other', () => {
  for (const s of HEROES) {
    const L = sandbox(caster(1), six(2), s), R = sandbox(caster(2), six(1), s), keys = L.spec.acting.keys;
    for (let age = 0; age <= L.spec.recovery; age += 100) {
      const a = L.g.authoredActingPose(L.info.acting, keys, age), b = R.g.authoredActingPose(R.info.acting, keys, age);
      assert.ok(Math.abs(a.x + b.x - 1600) < 1e-6 && Math.abs(a.y - b.y) < 1e-6, `${s} at ${age}`);
    }
  }
});

test('an empty enemy slot gets no prop and no particle of its own', () => {
  const s = HEROES.find(x => ult(x).acting.props?.some(p => p.keys?.[0]?.ref === 'foe5'));
  assert.ok(s, 'one hero strikes every slot');
  const count = alive => { const {g, info, spec} = sandbox(caster(1), six(2, alive), s); let n = 0; g.authoredSprite = () => { n++; return true; };
    for (let age = 0; age <= spec.recovery; age += 40) for (const z of ['floor', 'mid', 'over']) g.ultActing.draw(recorder().ctx, info, age, z); return n; };
  assert.ok(count([1]) < count([0, 1, 2, 3, 4, 5]));
});

test('camera and struck-foe offsets exist only while a staged ultimate runs, and not when skipping', () => {
  const {g, info, spec} = sandbox(caster(1), six(2), 'ngu-cot-kiem-co'), foe = g.units[1], hit = spec.hits[0] + 60;
  assert.equal(g.ultActing.camera(hit), null); assert.equal(g.ultActing.victim(foe, hit, null), null);
  g.authoredActions.add(info);
  const cam = g.ultActing.camera(hit); assert.ok(cam.z >= 1 && Number.isFinite(cam.x + cam.y + cam.sx + cam.sy));
  assert.ok(g.ultActing.victim(foe, hit, null), 'the target is thrown'); assert.equal(g.ultActing.victim(g.units[3], hit, null), null, 'nobody else is');
  g.__hvIsSkipping = () => true; assert.equal(g.ultActing.camera(hit), null); assert.equal(g.ultActing.victim(foe, hit, null), null);
});

test('Cốt Luân: the wheel strikes each row as it crosses it and every foe takes each kit hit exactly once', () => {
  const spec = ult('cot-luan-thiet-nu');
  assert.equal(spec.lanes.length, spec.hits.length);
  for (const alive of [[0, 1, 2, 3, 4, 5], [4], [2, 3]]) {
    const {g} = sandbox(caster(1), six(2, alive), 'cot-luan-thiet-nu'), ids = alive.map(i => '2:' + i), plan = g.ultActing.lanes(spec, ids);
    for (const id of ids) assert.deepEqual(Array.from(plan).filter(p => p.targets.includes(id)).map(p => p.index), [0, 1, 2, 3, 4], id);
  }
});

test('battle.html carries the stage and its data, and the timing plays at the authored length', () => {
  const b = read('battle.html'), timing = json('src/runtime/vfx-timing.json').heroes;
  assert.ok(b.includes('var ultActing=(()=>{') && b.includes('ultActing.camera(time)'));
  for (const s of HEROES) { assert.equal(timing[s]?.ultimate, s === 'lang-nguyet' ? 2200 : s === 'nguyet-diep' ? 3900 : 'original', s); assert.ok(b.includes(JSON.stringify(ult(s).acting.keys)), s + ' is stale in battle.html: run scripts/hero/resync-authored-runtime.mjs'); }
});
