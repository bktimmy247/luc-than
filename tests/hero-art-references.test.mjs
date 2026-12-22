import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { HERO_TIERS } from '../src/domain/hero/hero-tiers.mjs';

// Owner 22/12/2026: Long Kỳ Lệnh Chủ hiện dấu hỏi thay ảnh đại diện và chữ T, T, K thay icon chiêu.
// Nguyên nhân: index.html giữ tên ảnh cũ sau khi ảnh được đóng gói lại, và tướng chưa có dòng skillIcons.
// Bài này quét cả đội hình nên tướng mới thiếu ảnh hay icon sẽ báo lỗi ngay.
const at = path => new URL('../' + path, import.meta.url);
const read = path => readFileSync(at(path), 'utf8');
const SLOTS = ['basic', 'ultimate', 'passive'];
const DETAIL_COPIES = ['src/ui/hero-detail-tabs.js', 'src/ui/folded/hero-detail-tabs-body.html'];
const LANDMARK_COPIES = ['src/ui/folded/hero-roster-phase-a-v4-body.html', 'src/ui/folded/afk-chest-runtime-v1-body.html'];
const portraitsIn = text => new Set(text.match(/assets\/characters\/[a-z0-9-]+\/portrait-[0-9a-f]{8}\.webp/g) || []);

test('every roster hero ships three skill icons, so no skill falls back to a letter', () => {
  for (const file of DETAIL_COPIES) {
    const ui = read(file);
    const seals = new Set([...ui.match(/VC_SKILL_SEAL_HEROES = Object\.freeze\(\[([\s\S]*?)\]\)/)[1].matchAll(/'([a-z0-9_]+)'/g)].map(m => m[1]));
    const missing = [];
    for (const id of Object.keys(HERO_TIERS)) {
      const row = ui.match(new RegExp(`^    ${id}: \\{.*$`, 'm'))?.[0] || '';
      if (row.includes("skillIcons: 'reference-v3'")) continue;
      const icons = SLOTS.map(slot => row.match(new RegExp(`${slot}: '([^']+)'`))?.[1]
        || (seals.has(id) ? `assets/ui/skill-seals/${id}/${slot}.jpg` : null));
      icons.forEach((icon, i) => { if (!icon || !existsSync(at(icon))) missing.push(`${id}.${SLOTS[i]}: ${icon}`); });
    }
    assert.deepEqual(missing, [], file);
  }
});

test('every packed portrait named by the game pages exists', () => {
  const folded = readdirSync(at('src/ui/folded')).filter(f => f.endsWith('.html')).map(f => 'src/ui/folded/' + f);
  const missing = [];
  for (const file of ['index.html', 'battle.html', ...folded])
    for (const path of portraitsIn(read(file))) if (!existsSync(at(path))) missing.push(`${file}: ${path}`);
  assert.deepEqual(missing, []);
});

test('index.html shows the same portrait as each hero.json', () => {
  const used = portraitsIn(read('index.html'));
  const stale = [];
  for (const slug of readdirSync(at('assets/characters'))) {
    const file = `assets/characters/${slug}/hero.json`;
    if (!existsSync(at(file))) continue;
    const portrait = JSON.parse(read(file)).art?.portrait;
    for (const path of used) if (path.startsWith(`assets/characters/${slug}/`) && path !== portrait) stale.push(`${path} != ${portrait}`);
  }
  assert.deepEqual(stale, []);
});

test('the shipped roster cards carry every reviewed face landmark', () => {
  const rows = text => [...text.matchAll(/^  '(assets\/[^']+)':(\[[\d.,]+\])/gm)].map(m => m[1] + m[2]);
  const source = new Set(rows(read('src/domain/hero/roster-portrait.mjs')));
  for (const file of LANDMARK_COPIES) {
    const shipped = new Set(rows(read(file)));
    assert.deepEqual([...source].filter(row => !shipped.has(row)), [], file);
  }
});
