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
  for (const art of ['pavilion-gate.webp','pavilion-board.webp','pavilion-paper.webp','pavilion-action.webp']) {
    assert.ok(pavilion.includes(art));
    assert.ok(statSync(file('assets/ui/festival/bbr/' + art)).size < 65 * 1024);
  }
});

test('đình tối bao quanh, giấy ngà chỉ nằm trong khung điều khiển', () => {
  const css = read('src/ui/bach-bao-ruong.css');
  const p = css.slice(css.indexOf('/* Bách Bảo Rương: đình hội'));
  assert.match(p, /.hv-bbr-side{[^}]+pavilion-paper.webp/);
  assert.match(p, /.hv-bbr-ring{[^}]+pavilion-board.webp/);
  assert.ok(p.includes("background:#2f1e16!important;color:#fae8c5!important"));
  assert.doesNotMatch(p, /#hvShopPts|#hvShopRoot/);
});

test('ô thưởng và Sò vẫn rõ; chỉ ẩn tiêu đề Lễ Hội bên trong bàn quay', () => {
  const css = read('src/ui/bach-bao-ruong.css');
  const p = css.slice(css.indexOf('/* Bách Bảo Rương: đình hội'));
  assert.ok(p.includes('.hv-bbr-ring .hv-bbr-cell{\n  opacity:1!important'));
  assert.ok(p.includes('.hv-bbr-stack img{\n  opacity:1!important'));
  assert.ok(p.includes('[data-fcity="wheel"] .hv-fest-top > b{display:none!important}'));
  assert.ok(p.includes('[data-fcity="wheel"] .hv-fest-top > .hv-fest-chips{grid-column:3;justify-self:end;margin-inline-start:auto}'));
  assert.ok(p.includes('[data-fest-so],[data-fest-gold]'));
  assert.ok(p.includes('color:#ffeac5!important;opacity:1!important'));
});

test('biển Bách Bảo Rương dùng chữ đứng cùng Tụ Bảo Các', () => {
  const css = read('src/ui/bach-bao-ruong.css');
  const expected = 'font:800 clamp(20px,7.5cqw,33px)/1.05 Georgia,serif';
  for (const selector of ['#hvShopPts .hv-cabinet-title {', 'html body #hvBbrDesk.hv-bbr-pavilion .hv-bbr-kt-head h3{']) {
    const start = css.indexOf(selector);
    assert.ok(start >= 0 && css.slice(start, css.indexOf('}', start)).includes(expected));
  }
});
