import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const art = name => new URL('../assets/ui/festival/concept/' + name + '.webp', import.meta.url);

test('both approved rooms have scoped scenery and synchronized folded runtime', () => {
  const css = read('src/ui/festival-3d.css');
  const runtime = read('src/ui/festival-3d-runtime.js');
  assert.ok(read('src/ui/folded/festival-3d-v1-head.html').includes(css.trim()));
  assert.ok(read('src/ui/folded/festival-3d-v1-body.html').includes(runtime.trim()));
  let bytes = 0;
  for (const piece of ['hoa-dang-river','vault-upper','vault-lower','ankhang','duyenpho','khailo','wish-book','marks-box','vault-footer','vault-sides']) {
    assert.ok(css.includes('/concept/' + piece + '.webp'));
    bytes += statSync(art(piece)).size;
  }
  assert.ok(bytes < 220 * 1024);
  for (const room of ['lamp','chest']) assert.ok(css.includes('[data-fcity="' + room + '"]'));
  assert.match(css, /prefers-reduced-motion:reduce[\s\S]+is-lantern-released::after\{animation:none\}/);
});

test('lantern themes and release use verified state, not concept counts', () => {
  const runtime = read('src/ui/festival-runtime.js');
  assert.match(runtime,/aria-pressed=.*selected/);
  assert.match(runtime,/\$\{hd.count\}\/\$\{HOADANG_PER_DAY\}/);
  assert.match(runtime,/Sổ Nguyện[\s\S]+Mốc thưởng/);
  const release = runtime.slice(runtime.indexOf('function honVietRelease'),runtime.indexOf('function paintStep'));
  assert.match(release,/commitFest[\s\S]+renderFestival\(\)[\s\S]+is-lantern-released/);
});

test('treasury buttons retain actual limits, grants, and spelling', () => {
  const ui = read('src/ui/festival-3d-runtime.js');
  assert.match(ui,/const n = bb.chests \|\| 0/);
  assert.match(ui,/const s = bb.supreme \|\| 0/);
  assert.match(ui,/\.textContent = '×' \+ count/);
  assert.match(ui,/\.disabled = count < 1/);
  assert.match(ui,/openBachBaoChest\(kind\)/);
  assert.match(ui,/Rương Chí Bảo [\s\S]*Mảnh SSR · Đồ cực phẩm/);
  assert.doesNotMatch(ui,/Rương Chí Báo/);
});

test('Hoa Đăng và Rương Báu dùng biển chữ đứng cùng Tụ Bảo Các', () => {
  const css = read('src/ui/festival-3d.css');
  const start = css.indexOf('.hv-fest-plate-title{');
  assert.ok(start >= 0 && css.slice(start, css.indexOf('}', start)).includes('font:800 clamp(20px,7.5cqw,33px)/1.05 Georgia,serif'));
  const runtime = read('src/ui/festival-3d-runtime.js');
  assert.ok(runtime.includes('hv-lamp-heading hv-fest-plate-title'));
  assert.ok(runtime.includes('<h1 class="hv-fest-plate-title">Rương Báu</h1>'));
});
