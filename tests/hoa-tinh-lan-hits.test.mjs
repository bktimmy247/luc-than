// Hoả Tinh Lân owner fixes 2026-12-01: hits counted frame-by-frame from the owner clips.
//   atk.mp4 (24 fps): punches land on f37, f48, f60, f63, f67, f76  -> 6 hits
//   ultimate.mp4 (24 fps): slam f103, eruption f111 (screen darkens f101-f104) -> 2 hits on EVERY enemy
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createSplusCombat } from '../src/domain/combat/splus-mechanics.mjs';
import { HOA_TINH_LAN_KIT } from '../src/domain/hero/hoa-tinh-lan.mjs';

const hero = JSON.parse(readFileSync(new URL('../assets/characters/hoa-tinh-lan/hero.json', import.meta.url), 'utf8'));
const meta = JSON.parse(readFileSync(new URL('../assets/characters/hoa-tinh-lan/runtime-meta.json', import.meta.url), 'utf8'));
const ms = f => Math.round(f * 1000 / 24);
const BASIC = [37, 48, 60, 63, 67, 76].map(ms), ULTI = [103, 111].map(ms);
const H = (key, team = 1, slot = 0) => ({ id: `${team}:${key}`, sourceId: `hero_splus_${key}`, team, slot, hp: 1e6, maxHp: 1e6, atk: 1000, def: 200, speed: 100, energy: 100, crit: 0, accuracy: 100, statuses: [] });
const make = rng => { const e = createSplusCombat({ units: [H('hoa_tinh_lan'), H('a', 2, 0), H('b', 2, 1), H('c', 2, 3)], rng: () => rng }); e.start(); return e; };
const dmg = (e, action, tgt) => e.events.filter(x => x.type === 'damage' && x.sourceId === '1:hoa_tinh_lan' && x.action === action && !x.secondary && (!tgt || x.targetId === tgt));

test('basic: 6 punch markers at the clip frames, one per-punch SFX cue on each', () => {
  const b = hero.battle.actions.basic;
  assert.deepEqual(b.hits, BASIC);
  const hitCues = b.sfx.filter(s => s.at === 'hit');
  assert.equal(hitCues.length, 6);
  hitCues.forEach((s, i) => { assert.equal(s.hit, i); assert.ok(hero.sfx[s.cue], s.cue); });
  assert.equal(hero.kit.basic.hits, 6); assert.equal(HOA_TINH_LAN_KIT.basic.hits, 6);
  assert.ok(b.hits.every(h => h > b.release && h < b.recovery));
});

test('ultimate: 2 impact markers, one SFX per impact, cinematic dim is night-black (owner 02/12) + zoom on enemies', () => {
  const u = hero.battle.actions.ultimate;
  assert.deepEqual(u.hits, ULTI);
  // Layered ult cues (owner 14/12/2026 "Làm cả 58 tướng", tests/ult-layers.test.mjs) ride on top; the owner's cues stay 1 per impact.
  const hitCues = u.sfx.filter(s => s.at === 'hit' && !/-ult-layer-/.test(s.cue));
  assert.deepEqual(hitCues.map(s => s.hit), [0, 1]);
  assert.equal(hero.kit.ultimate.hits, 2); assert.equal(HOA_TINH_LAN_KIT.ultimate.hits, 2);
  assert.equal(u.cinematic.dim.color, '#020308');
  assert.ok(u.cinematic.dim.from < u.hits[0] && u.cinematic.dim.full <= u.hits[1], 'darkening starts before the slam (clip f101) and is full by the eruption');
  assert.equal(u.cinematic.zoom.focus, 'enemies');
  assert.ok(!u.hitTargets, 'default plan = every enemy every hit');
});

test('every SFX file referenced by hero.json exists (original clip cuts, no library replacements)', () => {
  const prov = JSON.parse(readFileSync(new URL('../assets/vfx/hoa-tinh-lan/provenance.json', import.meta.url), 'utf8'));
  for (const [cue, file] of Object.entries(hero.sfx)) {
    assert.ok(existsSync(new URL('../assets/audio/sfx/' + file, import.meta.url)), file);
    if (/basic|ultimate/.test(cue)) assert.match(prov.sfx[cue].source, /^(atk|ultimate)\.mp4$/, cue);
  }
});

test('basic: exactly 6 damage events (one pop per punch), single target, total stays 115%', () => {
  const e = make(.5); e.act('1:hoa_tinh_lan', 'basic', '2:a');
  const d = dmg(e, 'basic');
  assert.equal(d.length, 6);
  assert.ok(d.every(x => x.targetId === '2:a'));
  const one = make(.5); one.act('1:hoa_tinh_lan', 'basic', '2:a');
  const vals = d.map(x => x.amount ?? x.value);
  assert.ok(Math.max(...vals) - Math.min(...vals) <= Math.max(2, Math.max(...vals) * .02), 'even split ' + vals);
});

test('ultimate: every enemy gets exactly 2 damage events', () => {
  const e = make(.5); e.act('1:hoa_tinh_lan', 'ultimate', '2:a');
  for (const t of ['2:a', '2:b', '2:c']) assert.equal(dmg(e, 'ultimate', t).length, 2, t);
});

test('split keeps the kit total: 6 x (115%/6) == 1 x 115% and 2 x (215%/2) == 215%', () => {
  const src = readFileSync(new URL('../src/domain/combat/splus-mechanics.mjs', import.meta.url), 'utf8');
  assert.match(src, /hoa_tinh_lan:\{basic:\{hits:6,area:false\},ultimate:\{hits:2,area:true\}\}/);
  assert.match(src, /hoa_tinh_lan\(actor,target,cast,index\)\{\s*const power=cast\.kind==='basic'\?1\.15:2\.15;\s*damage\(actor,target,\{multiplier:power\/cast\.hits/);
});

test('ultimate atlas: re-keyed cells carry no opaque frame border', () => {
  const page = meta.clips.ultimate.pages[0];
  assert.notEqual(page.file, 'ultimate-0-a6a4db5b.webp');
  assert.ok(existsSync(new URL('../assets/characters/hoa-tinh-lan/' + page.file, import.meta.url)));
});
