import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
// Owner 20/12/2026 ("e mirro phần ko chạm mép để nhìn nó đầy đủ chứ sao phải vẽ lại"): the nine basic attacks whose art
// still ran into its cell border after the 19/12 fills are completed from the part that does not touch: mirrored about
// the effect's own axis, its diagonals or its disc, or (a trail running off the border) by its own mirror image about
// that border thinning out. The cell grows by margins padLeft/padTop/padBottom; the clip still draws as big as before,
// on the same spot, because sizes, pivot and foot are taken on the painted cell.
const NINE = ['lang-chan', 'lang-tieu', 'xich-nhat-dao-dong', 'tinh-mac', 'cot-luan-thiet-nu', 'thach-dien-phat-tu', 'toan-ban-thuong-nhan', 'tieu-linh', 'hau-tho-dia-mau'];
const hero = s => JSON.parse(readFileSync(`assets/characters/${s}/hero.json`, 'utf8'));
const clip = s => JSON.parse(readFileSync(hero(s).vfxMeta, 'utf8')).clips['vfx-basic'];
function sandbox(extra = {}) {
  const g = {Math, Number, Map, Set, Array, Object, String, JSON, console, performance: {now: () => 0}, state: {battleId: 1}, REDUCED_MOTION: false, TEAM_ENEMY: 1,
    document: {createElement: () => ({getContext: () => null})}, ...extra};
  g.window = g; vm.createContext(g);
  for (const f of ['src/runtime/numpy-rng.js', 'src/runtime/vfx-clock.js', 'src/runtime/authored-hero.js']) vm.runInContext(readFileSync(f, 'utf8'), g, {filename: f});
  return g;
}

test('the nine filled atlases match their provenance and carry their margins', () => {
  for (const s of NINE) {
    const c = clip(s), buf = readFileSync(hero(s).vfxBase + c.file);
    assert.equal(buf.length, c.bytes, s); assert.equal(createHash('sha256').update(buf).digest('hex'), c.sha256, s);
    assert.match(c.keying, /still-cut borders filled by mirror from the uncut part \(owner 20\/12\/2026/, s);
    assert.ok((c.padLeft || 0) + (c.padTop || 0) + (c.padBottom || 0) > 0, s + ': a new margin');
    for (const k of ['padLeft', 'padRight', 'padTop', 'padBottom']) if (c[k] != null) assert.ok(c[k] > 0 && c[k] <= 192 && c[k] % 8 === 0, `${s} ${k}`);
    assert.equal(c.atlasWidth, c.cellW * c.cols, s); assert.equal(c.atlasHeight, c.cellH * c.rows, s);
    assert.ok(c.pivot >= (c.padLeft || 0) && c.foot >= (c.padTop || 0), s + ': pivot and foot moved with the margins');
  }
  const html = readFileSync('battle.html', 'utf8');
  assert.match(html, /if\(c\.padTop\|\|c\.padBottom\)scale\*=c\.cellH\/\(c\.cellH-/, 'battle.html carries the painted-cell scale');
  for (const s of NINE) assert.ok(html.includes(clip(s).file), s + ': battle.html resynced');
  assert.match(readFileSync('scripts/authored-hero-install.mjs', 'utf8'), /padLeft: c\.padLeft.*padTop: c\.padTop.*padBottom: c\.padBottom/);
});

test('a padded clip draws at the same size and spot: scaled on the painted cell height', () => {
  const g = sandbox(), draws = [];
  g.authoredPage = () => ({}); g.authoredReady = () => true; g.authoredCellCached = () => ({});
  const ctx = {drawImage: (bmp, x, y, w, h) => draws.push([x, y, w, h])};
  const plain = {slug: 'a', clips: {k: {frames: 4, frameMs: 60, cellW: 300, cellH: 169, pivot: 150, foot: 84, pageFrames: 4, pages: [{cols: 4}]}}};
  const padded = {slug: 'b', clips: {k: {frames: 4, frameMs: 60, cellW: 420, cellH: 281, padLeft: 48, padRight: 72, padTop: 64, padBottom: 48, pivot: 198, foot: 148, pageFrames: 4, pages: [{cols: 4}]}}};
  g.drawAuthoredVfxClip(ctx, plain, 'k', 0, 500, 400, 169); g.drawAuthoredVfxClip(ctx, padded, 'k', 0, 500, 400, 169);
  const [p, q] = draws;
  assert.deepEqual(p, [350, 316, 300, 169]);
  assert.deepEqual(q, [500 - 198, 400 - 148, 420, 281], 'one painted pixel stays one screen pixel; the painted cell lands where it did');
  assert.equal(q[0] + 48, p[0]); assert.equal(q[1] + 64, p[1]);
});

test('ultimate flourishes still crop the painted cell, past the left and top margins', () => {
  const calls = [];
  const g = sandbox({document: {createElement: () => ({width: 0, height: 0, getContext: () => ({drawImage: (...a) => calls.push(a), fillRect() {}, createLinearGradient: () => ({addColorStop() {}})})})}});
  g.authoredPage = () => ({}); g.authoredReady = () => true;
  const def = {slug: 'x', clips: {k: {frames: 4, cellW: 420, padLeft: 48, padRight: 72, cellH: 281, padTop: 64, padBottom: 48, pageFrames: 4, pages: [{cols: 4}]}}};
  const cell = g.authoredFlourishCell(def, 'k', 1, [0, .08, .42, .94], 0);
  assert.equal(cell.w, Math.round(.42 * 300));
  assert.deepEqual(calls[0].slice(1, 5), [420 + 48, 64 + Math.round(.08 * 169), 126, Math.round(.86 * 169)]);
});

test('Cốt Luân ultimate hit burst keeps its anchor on the painted wheel', () => {
  const src = readFileSync('src/runtime/authored-hero.js', 'utf8');
  assert.match(src, /at=b\.at\?\[\(Number\(b\.at\[0\]\)\|\|0\)\+\(Number\(c\.padLeft\)\|\|0\),\(Number\(b\.at\[1\]\)\|\|0\)\+\(Number\(c\.padTop\)\|\|0\)\]/);
  assert.deepEqual(hero('cot-luan-thiet-nu').battle.actions.ultimate.volley.hitBurst.at, [225, 82], 'hero data untouched');
});

test('the AFK farm centres basic VFX on the painted cell', async () => {
  const src = readFileSync('scripts/build/campaign-farm-attack-specs.mjs', 'utf8');
  assert.match(src, /pivot: \(clip\.padLeft \|\| 0\) \+ Math\.round/);
  assert.match(src, /body: \(\(clip\.cellH \|\| 1\) - \(clip\.padTop \|\| 0\) - \(clip\.padBottom \|\| 0\)\) \|\| 1/);
});
