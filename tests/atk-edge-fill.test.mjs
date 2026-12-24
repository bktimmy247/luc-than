import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync, readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
// Owner 19/12/2026 ("xong thì làm lại toàn bộ atk tướng theo hướng này nhé ... chú ý ko để chiếu bị dính mép frame"):
// basic-attack VFX no longer show the straight cut of their own cell. The bottom-right square that key_vfx.py blanked
// (Gemini corner) and the right border are filled with the frame's own mirror image about its own axis, the way the
// owner approved on 14/12/2026 (scripts/hero/fill-vfx-edges.py), never by cutting or feathering; a basic impact whose
// art still travels in from the border starts on its first whole frame; a few single frames show their clean neighbour.
const heroes = readdirSync('assets/characters').filter(s => existsSync(`assets/characters/${s}/hero.json`));
const hero = s => JSON.parse(readFileSync(`assets/characters/${s}/hero.json`, 'utf8'));
const pack = s => JSON.parse(readFileSync(hero(s).vfxMeta, 'utf8'));
function sandbox(extra = {}) {
  const g = {Math, Number, Map, Set, Array, Object, String, JSON, console, performance: {now: () => 0}, state: {battleId: 1}, REDUCED_MOTION: false, TEAM_ENEMY: 1,
    document: {createElement: () => ({getContext: () => null})}, ...extra};
  g.window = g; vm.createContext(g);
  for (const f of ['src/runtime/numpy-rng.js', 'src/runtime/vfx-clock.js', 'src/runtime/authored-hero.js']) vm.runInContext(readFileSync(f, 'utf8'), g, {filename: f});
  return g;
}

test('filled basic atlases are the files their provenance names, with matching size and hash', () => {
  let filled = 0;
  for (const s of heroes) {
    const h = hero(s); if (!h.vfxMeta) continue;
    const c = pack(s).clips['vfx-basic']; if (!c || !/corner edges filled by mirror/.test(c.keying || '')) continue;
    filled++;
    const buf = readFileSync(h.vfxBase + c.file);
    assert.equal(buf.length, c.bytes, s); assert.equal(createHash('sha256').update(buf).digest('hex'), c.sha256, s);
    assert.equal(c.atlasWidth, c.cellW * c.cols, s + ': atlas width'); assert.equal(c.atlasHeight, c.cellH * c.rows, s + ': atlas height');
    if (c.padRight) { assert.match(c.keying, /right edge widened \d+px|still-cut borders filled by mirror/, s); assert.ok(c.padRight > 0 && c.padRight <= 96 && c.padRight % 8 === 0, s + ' pad'); }
  }
  assert.ok(filled >= 45, 'most heroes have their basic corner filled: ' + filled);
  assert.ok(!/corner edges filled/.test(pack('tho-a').clips['vfx-basic-javelin'].keying), 'Thổ A javelin is one-sided: left as it is');
});

test('ultimate flourishes crop the same pieces of a widened cell as before (padRight is outside the crop)', () => {
  const calls = [];
  const g = sandbox({document: {createElement: () => ({width: 0, height: 0, getContext: () => ({drawImage: (...a) => calls.push(a), fillRect() {}, createLinearGradient: () => ({addColorStop() {}})})})}});
  g.authoredPage = () => ({}); g.authoredReady = () => true;
  const def = {slug: 'x', clips: {k: {frames: 4, cellW: 396, padRight: 96, cellH: 166, pageFrames: 4, pages: [{cols: 4}]}}};
  const cell = g.authoredFlourishCell(def, 'k', 1, [0, .08, .42, .94], 0);
  assert.equal(cell.w, Math.round(.42 * 300)); assert.deepEqual(calls[0].slice(1, 5), [396 + 0, Math.round(.08 * 166), 126, Math.round(.86 * 166)]);
  assert.equal(g.authoredFlourishCell(def, 'k', 2, null, 0).w, 300, 'a whole-cell piece keeps the old width');
});

test('edge frames map to clean frames of the same clip and are never drawn as projectile or impact', () => {
  const g = sandbox(), t = vm.runInContext('AUTHORED_VFX_EDGE_FRAME', g);
  assert.ok(Object.keys(t).length >= 15);
  for (const [k, m] of Object.entries(t)) {
    const [slug, key] = k.split('|'), n = pack(slug).clips[key].frames;
    for (const [from, to] of Object.entries(m)) assert.ok(Number(from) < n && to >= 0 && to < n && !(String(to) in m), `${k} ${from}->${to}`);
    const drawn = []; g.authoredSprite = (ctx, def, kk, frame) => { drawn.push(frame); return true; };
    const def = {slug, clips: {[key]: {frames: n, frameMs: 60, cellH: 200}}};
    for (let age = 0; age < n * 60; age += 10) g.drawAuthoredVfxClip({}, def, key, age, 0, 0, 200);
    for (const f of Object.keys(m)) assert.ok(!drawn.includes(Number(f)), `${k}: frame ${f} not drawn`);
  }
});

test('a basic impact that opens on art entering from its border starts on its first whole frame; ultimates and hero.json startFrame are untouched', () => {
  const g = sandbox(), st = vm.runInContext('AUTHORED_BASIC_IMPACT_START', g);
  for (const [slug, f] of Object.entries(st)) {
    const b = hero(slug).battle.actions.basic; if (b.scene) continue; // painted basic (tests/atk-scene.test.mjs): the old impact clip is only the AFK farm's now
    assert.equal(b.impact.vfx, 'vfx-basic', slug); assert.equal(b.impact.startFrame, undefined, slug + ': data not edited');
    assert.ok(Number.isInteger(f) && f > 0 && f <= 7 && f < pack(slug).clips['vfx-basic'].frames, slug);
  }
  const src = readFileSync('src/runtime/authored-hero.js', 'utf8');
  assert.match(src, /spec\.impact\.startFrame==null&&info\.kind==='basic'&&AUTHORED_BASIC_IMPACT_START\[def\.slug\]/);
  assert.match(src, /local>\(c\.frames-edge\)\*\(c\.frameMs\|\|60\)/, 'the shortened impact ends on its last frame');
  assert.match(readFileSync('scripts/authored-hero-install.mjs', 'utf8'), /padRight: c\.padRight/);
  assert.match(readFileSync('battle.html', 'utf8'), /var AUTHORED_BASIC_IMPACT_START=\{/, 'battle.html resynced');
});
