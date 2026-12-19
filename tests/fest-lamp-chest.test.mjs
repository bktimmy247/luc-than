import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = rel => readFileSync(join(root, rel), 'utf8');

test('L125-T1: biển son chữ đứng và số dư sáng trong sảnh Lễ Hội', () => {
  const css = read('src/ui/festival-3d.css');
  const ui = read('src/ui/festival-3d-runtime.js');
  assert.match(css, /\.hv-city-heading\{[^}]*color:#fff0c9/);
  assert.match(css, /\[data-fest-so\],\[data-fest-gold\]/);
  assert.match(ui, /Lục Châu<\/span><h1>Lễ Hội<\/h1>/);
});
test('L125-T2: sông đêm và sóng lan từ chân đèn', () => {
  const css = read('src/ui/festival-3d.css');
  const ui = read('src/ui/festival-runtime.js');
  assert.match(css, /assets\/ui\/festival\/concept\/hoa-dang-river\.webp/);
  assert.match(css, /@keyframes hvLotusRipple/);
  assert.match(ui, /is-lantern-released/);
  const river = join(root, 'assets/ui/festival/concept/hoa-dang-river.webp');
  assert.ok(statSync(river).size > 40000, 'sông đêm');
});
test('L125-T3: hai rương có khung mở riêng và tỉ lệ cũ', () => {
  const ui = read('src/ui/festival-3d-runtime.js');
  const bbr = read('src/ui/bach-bao-ruong-runtime.js');
  const domain = read('src/domain/festival/festival-run.mjs');
  assert.match(ui, /supreme \? 'supreme' : 'chest'/);
  assert.match(ui, /hvChestFx/);
  assert.match(ui, /sh_ssr\.png/);
  assert.match(bbr, /const BETS = \[2, 10, 50\]/);
  assert.match(domain, /if \(r < 35\) return giveHeroShards\('ss', 30/);
  assert.match(domain, /if \(r < 45\) return giveHeroShards\('ssr', 40/);
  for (const f of ['chest-0120.png', 'supreme-0120.png']) {
    assert.ok(statSync(join(root, 'assets/ui/festival/fx/png', f)).size < 60 * 1024, f);
  }
});

test('L125-T4: không document click; giữ ô sự kiện khi render', () => {
  const ui = read('src/ui/festival-3d-runtime.js');
  assert.doesNotMatch(ui, /document\.addEventListener\(['"](?:click|pointerdown|pointerup)/);
  assert.match(ui, /dataset\.fcity/);
  assert.match(ui, /is-tile-open/);
});
