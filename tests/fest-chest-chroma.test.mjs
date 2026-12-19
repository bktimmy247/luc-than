import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = rel => readFileSync(join(root, rel), 'utf8');

test('L126-T1: đêm sâu, mô tả Hoa Đăng vẫn đọc rõ', () => {
  const css = read('src/ui/festival-3d.css');
  assert.match(css, /\.hv-fest-theme-info\{[^}]*background:#382219;color:#ffe9c4/);
  assert.match(css, /\.hv-fest-lamp-cost\{[^}]*color:#ffe0ab/);
});
test('L126-T2: hai trạng thái mở rương nối bằng CSS, halo không chớp trắng', () => {
  const ui = read('src/ui/festival-3d-runtime.js');
  const css = read('src/ui/festival-3d.css');
  assert.match(ui, /hv-chest-closed[\s\S]+hv-chest-opened/);
  assert.match(css, /hvChestLift/);
  assert.match(css, /filter:brightness\(\.64\)/);
  assert.match(css, /prefers-reduced-motion:reduce/);
  assert.doesNotMatch(ui, /drawImage|keyGreen/);
});
test('L126-T3: rương gọn, phần thưởng có khung rõ và giữ cược', () => {
  const css = read('src/ui/festival-3d.css');
  const ui = read('src/ui/festival-3d-runtime.js');
  assert.match(ui, /hv-chest-fx-frame/);
  assert.match(css, /\.hv-chest-fx-stage\{[^}]*width:min\(220px,/);
  assert.match(css, /\.hv-chest-fx-frame\{[^}]*width:104px/);
  assert.match(read('src/ui/bach-bao-ruong-runtime.js'), /const BETS = \[2, 10, 50\]/);
});

test('L126-T4: PNG alpha sạch, tải nhẹ, không document click', async () => {
  const ui = read('src/ui/festival-3d-runtime.js');
  assert.doesNotMatch(ui, /document\.addEventListener\(['"](?:click|pointerdown|pointerup)/);
  for (const f of ['chest-0001.png', 'chest-0120.png', 'supreme-0001.png', 'supreme-0120.png']) {
    const p = join(root, 'assets/ui/festival/fx/png', f);
    assert.ok(statSync(p).size < 60 * 1024, f);
    const { data, info } = await sharp(p).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const i = ((info.height - 6) * info.width + 6) * 4;
    const cornerA = data[3];
    const botA = data[i + 3];
    assert.ok(cornerA < 8, f + ' corner alpha ' + cornerA);
    assert.ok(botA < 40, f + ' bottom alpha ' + botA);
  }
});
