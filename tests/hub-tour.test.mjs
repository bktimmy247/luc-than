import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { patchHubTour } from '../scripts/hub-tour-v1.mjs';

const root = process.cwd();
const read = (p) => readFileSync(join(root, p), 'utf8');

test('hub-tour: module is a plain IIFE (no import/export)', () => {
  const source = read('src/runtime/hub-tour-v1.js');
  assert.equal(/^\s*(?:import|export)\s/m.test(source), false);
  assert.equal(source.includes('</script'), false);
  assert.match(source, /window\.__hvHubTour\s*=/);
});

test('hub-tour: bảy bước đúng thứ tự Khiêu chiến → quay lại → cường hoá', () => {
  const source = read('src/runtime/hub-tour-v1.js');
  const ids = [...source.matchAll(/id: "(campaign-enter|khieu-chien|back-hub|tro-tran|gear-tab|gear-enhance|gear-close)"/g)].map((m) => m[1]);
  assert.deepEqual(ids, ['campaign-enter', 'khieu-chien', 'back-hub', 'tro-tran', 'gear-tab', 'gear-enhance', 'gear-close']);
  // nút Khiêu chiến thật nằm trong cảnh 3D Chinh chiến
  assert.match(source, /#hvCampaignScene \.cs-challenge/);
  // bảng trang bị: tab + nút cường hoá + nút đóng
  assert.match(source, /\[data-gear-tab="enhance"\]/);
  assert.match(source, /\[data-gear-enhance\]/);
});

test('hub-tour: dist/index.html được chèn script và có mặt trên cùng', () => {
  const html = read('dist/index.html');
  assert.ok(html.includes('id="hv-hub-tour"'), 'script block missing');
  assert.ok(html.includes('__hvHubTour'), 'module symbols missing');
  // phải nằm trên cảnh Chinh chiến (z-index 100000)
  assert.ok(html.includes('z-index:2147483000'), 'overlay z-index must beat campaign scene');
  // bàn tay + vòng sáng + thẻ
  assert.ok(html.includes('ht-hand'), 'hand element missing');
  assert.ok(html.includes('ht-ring'), 'ring element missing');
});

test('hub-tour: cờ lưu trong save, save cũ được đánh dấu đã xem', () => {
  const src = read('index.html');
  assert.ok(src.includes('hubTour:{seen:false}'), 'fresh profile must opt in');
  assert.ok(src.includes('if(!p.hubTour) p.hubTour={seen:true};'), 'old saves must opt out');
  const dist = read('dist/index.html');
  assert.ok(dist.includes('P.hubTour'), 'module must read the save flag');
});

test('hub-tour: patch idempotent và từ chối file lạ', () => {
  const html = read('dist/index.html');
  assert.equal(patchHubTour(html), html, 'second run must be a no-op');
  assert.throws(() => patchHubTour('<html><body><p>x</p>'), /<\/body>|thiếu/);
});
