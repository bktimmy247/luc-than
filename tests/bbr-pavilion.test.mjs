import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { BBR_BOARD, BBR_BETS } from '../src/domain/festival/bach-bao-ruong.mjs';
const file = path => new URL('../' + path, import.meta.url);
const read = path => readFileSync(file(path), 'utf8');

test('đình hội Bách Bảo Rương giữ bàn 22 ô và các thao tác thật', () => {
  const source = read('src/ui/bach-bao-ruong-runtime.js');
  const fold = read('src/ui/folded/bach-bao-ruong-v1-body.html');
  assert.ok(fold.includes(source.trim()));
  assert.equal(BBR_BOARD.length, 22);
  assert.deepEqual(BBR_BETS, [2,10,50]);
  const desk = source.slice(source.indexOf('function paintDesk()'), source.indexOf('function onDesk(ev)'));
  assert.match(desk, /hv-bbr-pavilion/);
  assert.match(desk, /BOARD\.map/);
  assert.match(desk, /pointsFmt\(P\.so\)/);
  assert.match(desk, /pointsFmt\(b\.pts\)/);
  assert.match(desk, /data-bbr-bet.+aria-pressed/);
  for (const hook of ['data-bbr-step','data-bbr-take','data-bbr-convert']) assert.ok(desk.includes(hook));
});
test('tranh đình và nút Quay riêng, ô đang chọn chỉ viền hổ phách', () => {
  const css = read('src/ui/bach-bao-ruong.css');
  assert.ok(read('src/ui/folded/bach-bao-ruong-v1-head.html').includes(css.trim()));
  const pavilion = css.slice(css.indexOf('/* Bách Bảo Rương: đình hội'));
  assert.match(pavilion, /hv-bbr-cell\.is-hot:after\{content:none!important;animation:none!important\}/);
  for (const art of ['pavilion-header.webp','pavilion-action.webp']) {
    assert.ok(pavilion.includes(art));
    assert.ok(statSync(file('assets/ui/festival/bbr/' + art)).size < 65 * 1024);
  }
});

test('gỗ tối chỉ áp cho bàn Bách Bảo Rương; giữ nút Quay vàng', () => {
  const css = read('src/ui/bach-bao-ruong.css');
  const p = css.slice(css.indexOf('/* Bách Bảo Rương: đình hội'));
  assert.match(p, /\.hv-bbr-side\{[^}]+#523125,#332219/);
  assert.match(p, /\.hv-fest-top\{\s*background:#2f1e16!important;color:#fae8c5!important/);
  assert.match(p, /pavilion-action\.webp/);
  assert.doesNotMatch(p, /#hvShopPts|#hvShopRoot/);
});
