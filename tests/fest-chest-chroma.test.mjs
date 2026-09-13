import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = rel => readFileSync(join(root, rel), 'utf8');

test('L126-T1: Hoa Đăng sáng hơn', () => {
  const css = read('src/ui/festival-3d.css');
  const m = css.match(/data-fcity="lamp"\] \.hv-fest-panel\{[^}]*filter:brightness\(([0-9.]+)\)/);
  assert.ok(m && Number(m[1]) >= 1.2, 'brightness ≥1.2');
});

test('L126-T2: chroma-key canvas, 60fps, rương rung', () => {
  const ui = read('src/ui/festival-3d-runtime.js');
  const css = read('src/ui/festival-3d.css');
  assert.match(ui, /hv-chest-fx-cv/);
  assert.match(ui, /chromakey|keyGreen/);
  assert.match(ui, /r_frame_rate|fps\s*=\s*60|requestAnimationFrame/);
  assert.match(css, /hvChestShake/);
  assert.match(css, /\.hv-chest-fx-stage\.is-shake/);
});

test('L126-T3: rương nhỏ, icon có khung to', () => {
  const css = read('src/ui/festival-3d.css');
  const ui = read('src/ui/festival-3d-runtime.js');
  assert.match(ui, /hv-chest-fx-frame/);
  const stage = css.match(/\.hv-chest-fx-stage\{[^}]*width:(\d+)px/);
  assert.ok(stage && Number(stage[1]) <= 220, 'rương ≤220px');
  const frame = css.match(/\.hv-chest-fx-frame\{[^}]*width:(\d+)px/);
  assert.ok(frame && Number(frame[1]) >= 104, 'khung icon ≥104px');
  const bbr = read('src/ui/bach-bao-ruong-runtime.js');
  assert.match(bbr, /const BETS = \[2, 10, 50\]/);
});

test('L126-T4: không document click; video 60fps tồn tại', () => {
  const ui = read('src/ui/festival-3d-runtime.js');
  assert.doesNotMatch(ui, /document\.addEventListener\(['"](?:click|pointerdown|pointerup)/);
  for (const f of ['chest-open.mp4', 'supreme-open.mp4']) {
    const p = join(root, 'assets/ui/festival/fx', f);
    assert.equal(existsSync(p), true, f);
    assert.ok(statSync(p).size > 80000, f);
  }
});
