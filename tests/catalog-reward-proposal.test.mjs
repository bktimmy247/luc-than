import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

import { extractCatalogFromRuntimeSource } from '../src/domain/catalog/extract-catalog.mjs';
import {
  validateRewardMappingProposal
} from '../src/domain/catalog/reward-mapping-proposal.mjs';

const source = fs.readFileSync('index.html', 'utf8');
const catalog = extractCatalogFromRuntimeSource(source);
const legacyHeroIds = Object.keys(catalog.heroes)
  .filter(id => !catalog.playableIds.includes(id));

test('chapter rewards point at the active roster, so the L02b legacy proposal is superseded', () => {
  // Owner 2026-12-17 ("sửa hết 18 lỗi"): quà chương nay trỏ thẳng vào tướng đang hoạt động.
  const retired = new Set(JSON.parse(source.match(/RETIRED_HERO_IDS=Object\.freeze\((\[[^\]]*\])/)[1]));
  const active = catalog.playableIds.filter(id => !retired.has(id));
  assert.equal(catalog.chapters.length, 6);
  for (const chapter of catalog.chapters) {
    assert.ok(active.includes(chapter.reward.shardHero), chapter.id + ' shardHero ' + chapter.reward.shardHero);
    assert.equal(chapter.reward.shards, 40);
    if (chapter.unlockHero) assert.equal(chapter.unlockHero, chapter.reward.shardHero, chapter.id);
  }
});

// Fixture dựng từ chương hiện tại (quà đã trỏ thẳng vào roster đang hoạt động), không phải
// bảng L02B cũ đã bị thay thế — để test vẫn canh đúng danh sách proposal đang có hiệu lực.
function proposalFromChapters(chapters) {
  return chapters.map(chapter => ({
    chapterId: chapter.id,
    chapterName: chapter.name,
    legacyRefs: [
      { field: 'reward.shardHero', id: chapter.reward.shardHero },
      ...(chapter.unlockHero ? [{ field: 'unlockHero', id: chapter.unlockHero }] : [])
    ],
    proposedReward: {
      gold: chapter.reward.gold,
      gems: chapter.reward.gems,
      shards: chapter.reward.shards,
      shardHero: chapter.reward.shardHero
    },
    removeFields: chapter.unlockHero ? ['unlockHero'] : []
  }));
}

test('L02b proposal rejects legacy or non-playable replacement targets', () => {
  const fixture = proposalFromChapters(catalog.chapters);
  const baseline = validateRewardMappingProposal({
    chapters: catalog.chapters,
    playableHeroIds: catalog.playableIds,
    legacyHeroIds,
    proposal: fixture
  });
  assert.equal(baseline.ok, true, JSON.stringify(baseline.errors, null, 2));
  assert.equal(baseline.summary.chapterCount, 6);
  assert.equal(baseline.summary.proposalCount, 6);
  assert.equal(baseline.summary.coveredLegacyRefCount, baseline.summary.legacyRewardRefCount);

  const invalidProposal = fixture.map(row =>
    row.chapterId === 'ch1'
      ? {
          ...row,
          proposedReward: {
            ...row.proposedReward,
            shardHero: 'ong_chu_wifi'
          }
        }
      : row
  );
  const result = validateRewardMappingProposal({
    chapters: catalog.chapters,
    playableHeroIds: catalog.playableIds,
    legacyHeroIds,
    proposal: invalidProposal
  });

  assert.equal(result.ok, false);
  assert.deepEqual(
    result.errors
      .filter(error => error.chapterId === 'ch1')
      .map(error => error.code),
    ['PROPOSED_HERO_NOT_PLAYABLE', 'PROPOSED_HERO_IS_LEGACY']
  );
});
