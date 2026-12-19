// Owner rule 2026-10-27: SSR starts at five real stars. Six-star investments survive.
export function rarityBaseStars(definition) {
  return String(definition?.rarity || '').toLowerCase() === 'ssr' ? 5 : 1;
}
// Owner 18/12/2026: tướng đã sở hữu từ khi còn SSR giữ 5★ được tặng, nên mốc Tẩy Tủy và hoàn mảnh
// của tướng đó vẫn tính từ 5★, kể cả khi bậc mới là SR hoặc S.
export function heroStarFloor(hero, definition) {
  const base = rarityBaseStars(definition);
  return hero?.owned && hero?.rarityStarsVersion === 1 ? Math.max(base, 5) : base;
}
export function initialHeroStars(definition) {
  const base = rarityBaseStars(definition);
  return { stars: base, ...(base === 5 ? { rarityStarsVersion: 1, legacyStarRefund: 0 } : {}) };
}
export function normalizeRarityStars(player, definitions) {
  if (!player?.heroes) return player;
  for (const [id, hero] of Object.entries(player.heroes)) {
    if (!hero) continue;
    if (rarityBaseStars(definitions?.[id]) !== 5) {
      // Owner 18/12/2026: tướng xuống SR/S mà chưa sở hữu bỏ 5★ của bậc SSR cũ; tướng đã có giữ nguyên sao.
      if (!hero.owned && hero.rarityStarsVersion === 1) {
        hero.stars = rarityBaseStars(definitions?.[id]);
        hero.legacyStarRefund = 0;
        delete hero.rarityStarsVersion;
      }
      continue;
    }
    const oldStars = Math.max(1, Math.min(6, Math.floor(Number(hero.stars) || 1)));
    if (hero.rarityStarsVersion !== 1) {
      // Preserve previously paid shard investment for Tẩy Tủy, once only.
      const paidBase = Math.min(5, oldStars);
      hero.legacyStarRefund = hero.owned ? 10 * paidBase * (paidBase - 1) : 0;
      hero.rarityStarsVersion = 1;
    }
    hero.stars = Math.max(5, oldStars);
  }
  return player;
}
export function refundableHeroStarShards(hero, definition) {
  const base = heroStarFloor(hero, definition);
  const stars = Math.max(base, Math.min(6, Math.floor(Number(hero?.stars) || base)));
  const legacy = base === 5 ? Math.max(0, Number(hero?.legacyStarRefund) || 0) : 0;
  return 10 * (stars * (stars - 1) - base * (base - 1)) + legacy;
}
