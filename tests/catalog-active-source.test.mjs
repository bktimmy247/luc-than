import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { extractCatalogFromRuntimeSource } from '../src/domain/catalog/extract-catalog.mjs';
import { validateCatalog } from '../src/domain/catalog/validate-catalog.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function walk(directory) {
  const result = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) result.push(...walk(absolute));
    else result.push(path.relative(root, absolute).replaceAll('\\', '/'));
  }
  return result;
}

test('active index catalog is classified without silently hiding known legacy issues', () => {
  // S6-k2-reg: be-an's DATA/CHARACTER_MANIFEST registration and authored-hero-install's generated
  // host block are both pre-applied in source index.html (owner-refresh line -> be-an -> authored).
  const source = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const catalog = extractCatalogFromRuntimeSource(source, {
    availableAssetPaths: walk(path.join(root, 'assets'))
  });
  const report = validateCatalog(catalog);
  const codes = new Set(report.issues.map((entry) => entry.code));

  assert.equal(report.summary.playableHeroCount, 107);
  assert.equal(report.summary.nonPlayableHeroCount, 11);
  assert.deepEqual(report.summary.npcIds, ['narrator', 'mob_sale', 'boss_chungcu']);
  assert.equal(report.summary.enemyCount, 11);
  assert.equal(report.summary.chapterCount, 6);
  assert.equal(report.summary.sceneCount, 21);
  assert.deepEqual(report.summary.missingAssetIds, []);
  assert.deepEqual(report.summary.negativePriceIds, []);
  assert.deepEqual(report.summary.invalidPriceIds, []);
  assert.equal(report.summary.issueCountByCode.MISSING_SCENE_REF, 5);
  // Chương truyện và lời thoại giờ trỏ về đội hình chính thức: không còn phần thưởng tướng cũ.
  assert.equal(report.summary.issueCountByCode.LEGACY_REWARD_HERO, undefined);
  // The 87 authored hero.json installs are shipped DATA heroes that the official catalog registry
  // does not list yet: main's dist reports them as UNKNOWN_PLAYABLE_ID (not hidden, not dropped).
  assert.equal(report.summary.issueCountByCode.UNKNOWN_PLAYABLE_ID, 87);
  // Chương 2–6 trỏ về tướng S+ cài từ hero.json. Bộ đọc tĩnh không thấy khối cài đó (giống 57
  // UNKNOWN_PLAYABLE_ID ở trên), nên báo UNKNOWN_REWARD_HERO_ID; mỗi id đó phải là tướng playable thật.
  const unknownRewards = report.issues.filter((entry) => entry.code === 'UNKNOWN_REWARD_HERO_ID');
  assert.equal(unknownRewards.length, 9);
  for (const entry of unknownRewards) {
    assert.ok(catalog.playableIds.includes(entry.id), entry.id + ' phải là tướng playable');
    assert.match(source, new RegExp('"' + entry.id + '":\\{"he"'), entry.id + ' phải có trong khối cài tướng');
  }
  assert.deepEqual([...codes].sort(), ['MISSING_SCENE_REF', 'UNKNOWN_PLAYABLE_ID', 'UNKNOWN_REWARD_HERO_ID']);
});
