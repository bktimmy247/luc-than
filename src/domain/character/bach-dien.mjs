// Bạch Diện Thần Quân — authored extra S+ (not one of the locked 42).
// Atlas pack arrives later. Runtime stays Canvas sprite; "spine 2D" is style only.

export const BACH_DIEN_SCHEMA = 'hon-viet-bach-dien-reference/v1';
export const BACH_DIEN_CANONICAL_ID = 'hero_splus_bach_dien';
export const BACH_DIEN_SOURCE_IDS = Object.freeze([
  'bach_dien',
  'hero_splus_bach_dien',
  'bach-dien'
]);
export const BACH_DIEN_ASSET_BASE = 'assets/characters/bach-dien/';

export function normalizeBachDienId(value) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  const lower = raw.toLowerCase().replace(/-/g, '_');
  if (lower === 'bach_dien' || lower === 'hero_splus_bach_dien') return BACH_DIEN_CANONICAL_ID;
  return raw;
}

export function isBachDienId(value) {
  const id = String(value || '').trim();
  if (BACH_DIEN_SOURCE_IDS.includes(id)) return true;
  return normalizeBachDienId(id) === BACH_DIEN_CANONICAL_ID;
}
