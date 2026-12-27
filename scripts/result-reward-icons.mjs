// Shared resource icon contract. The bag and Bách Bảo Rương define the
// resource artwork; live standalone/folded UI literals are checked against this
// map. Currencies, crafting resources, stamina and hero mastery are distinct.

export const RESOURCE_ICONS = Object.freeze({
  gold: 'assets/items/materials/gold.png',
  gems: 'assets/ui/festival/bbr/gems.png',
  tinh: 'assets/items/materials/tinh-luc.png',
  hoat: 'assets/items/materials/hoat-luc.png',
  so: 'assets/ui/festival/bbr/so.png',
  stamina: 'assets/ui/menu-v3233/icons/resource-energy-imagen.png',
});

export const REWARD_ICON_BASE = 'assets/result-v7/icons/';

export const REWARD_ICONS = Object.freeze({
  gold: RESOURCE_ICONS.gold,
  mastery: REWARD_ICON_BASE + 'icon-tinh-thong-d0d9461b.webp',
  playerXp: REWARD_ICON_BASE + 'icon-sach-exp-eae50b19.webp',
  exp: REWARD_ICON_BASE + 'icon-sach-exp-eae50b19.webp',
  shards: REWARD_ICON_BASE + 'icon-manh-806cb26a.webp',
  gems: RESOURCE_ICONS.gems,
  stamina: RESOURCE_ICONS.stamina,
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
