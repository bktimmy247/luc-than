import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = rel => readFileSync(join(root, rel), 'utf8');

// Save lưu chương đã mở dạng MẢNG chỉ số (index.html: unlockedChapters:[0], push(idx+1), .includes()).
function mapUnlocked(unlockedChapters) {
  const src = read('src/ui/campaign-map-runtime.js');
  const fn = src.match(/function unlocked\(\) \{[\s\S]*?\n  \}/);
  assert.ok(fn, 'campaign-map-runtime.js phải có hàm unlocked()');
  const ctx = { P: { unlockedChapters } };
  vm.runInNewContext(fn[0] + '; result = unlocked();', ctx);
  return ctx.result;
}

test('Giang Hồ Đồ: số chương mở đọc đúng từ mảng unlockedChapters', () => {
  assert.equal(mapUnlocked([0]), 1);
  assert.equal(mapUnlocked([0, 1]), 2);
  assert.equal(mapUnlocked([0, 1, 2]), 3);
  assert.equal(mapUnlocked([0, 1, 2, 3, 4, 5]), 6);
  assert.equal(mapUnlocked([2, 0, 1]), 3, 'không phụ thuộc thứ tự');
});

test('Giang Hồ Đồ: giữ an toàn với save thiếu hoặc kiểu số cũ', () => {
  assert.equal(mapUnlocked(undefined), 1);
  assert.equal(mapUnlocked([]), 1);
  assert.equal(mapUnlocked(3), 3);
  assert.equal(mapUnlocked([0, 1, 2, 3, 4, 5, 6, 7]), 6, 'tối đa 6 ấn trên bản đồ');
});

test('Chi tiết tướng: mũi tên trước/sau không đưa tướng đã loại trở lại', () => {
  const html = read('index.html');
  const official = JSON.parse(html.match(/const OFFICIAL_ROSTER_12_IDS=Object\.freeze\((\[[^;]+?\])\);/)[1]);
  const retired = JSON.parse(html.match(/const RETIRED_HERO_IDS=Object\.freeze\((\[[^;]+?\])\);/)[1]);
  const tabs = read('src/ui/hero-detail-tabs.js');
  const expr = tabs.match(/const owned = ([^;]+);/);
  assert.ok(expr, 'hero-detail-tabs.js phải có biểu thức danh sách mũi tên `const owned = ...;`');
  const retiredSet = new Set(retired);
  // Save cũ còn sở hữu cả tướng đã loại (giữ dữ liệu để save không vỡ).
  const ctx = {
    OFFICIAL_ROSTER_12_IDS: official,
    isRetiredHero: id => retiredSet.has(String(id || '')),
    activeRosterIds: () => official.filter(id => !retiredSet.has(id)),
    P: { heroes: Object.fromEntries(official.map(id => [id, { owned: true }])) }
  };
  const ids = Array.from(vm.runInNewContext(expr[1], ctx));
  assert.deepEqual(ids.filter(id => retiredSet.has(id)), [], 'không có tướng đã loại trong dãy mũi tên');
  assert.deepEqual(ids, official.filter(id => !retiredSet.has(id)), 'đúng danh sách tướng đang dùng, giữ thứ tự');
});
