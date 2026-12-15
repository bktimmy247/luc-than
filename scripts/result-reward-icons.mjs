// Single source of truth for result-screen reward icons.
//
// One logical reward id -> one canonical asset, everywhere it is drawn:
//   * the battle result loot tiles (renderResultRewards, injected into battle.html)
//   * the in-battle reward cards (RESULT_REWARD_ART_ICONS in battle.html)
//   * the campaign reward chips (src/ui/campaign-scene.js sceneRewards)
//
// Owner 15/12/2026 ("Đồng bộ luôn"): every id resolves to the gold-framed
// item-icon family in assets/result-v7/icons/ (the frame of the bag's Tinh Thông
// and Sách EXP icons), baked by scripts/result-v7/bake_icons.py. Gems keep the
// game's resource gem art inside the frame, never the shop glyph with baked text.
//
// tests/result-reward-icons.test.mjs fails if any surface drifts from this map.

export const REWARD_ICON_BASE = 'assets/result-v7/icons/';

export const REWARD_ICONS = Object.freeze({
  gold: REWARD_ICON_BASE + 'icon-vang-e67534a1.webp',
  mastery: REWARD_ICON_BASE + 'icon-tinh-thong-d0d9461b.webp',
  playerXp: REWARD_ICON_BASE + 'icon-sach-exp-eae50b19.webp',
  exp: REWARD_ICON_BASE + 'icon-sach-exp-eae50b19.webp',
  shards: REWARD_ICON_BASE + 'icon-manh-806cb26a.webp',
  gems: REWARD_ICON_BASE + 'icon-ngoc-514e7ec5.webp',
  stamina: REWARD_ICON_BASE + 'icon-hoat-luc-91290edb.webp',
});

// Unknown ids must not borrow another reward's art (the old fallback showed a
// mastery orb for anything unrecognised). This is the neutral empty-slot frame.
export const REWARD_ICON_FALLBACK = 'assets/result-art/reward-empty-slot-imagen-v154.png';

export function rewardIcon(id) {
  const key = String(id ?? '').trim();
  return REWARD_ICONS[key] || REWARD_ICON_FALLBACK;
}

// Ready-to-embed literal for the generated scripts that run inside the page.
export function rewardIconMapLiteral() {
  return JSON.stringify(REWARD_ICONS);
}
