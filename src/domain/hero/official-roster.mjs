// Ordered playable roster. Identity/art/kit definitions remain in their owners.
// Preserve this order: starter QA teams and existing saves depend on it.
export const OFFICIAL_HEROES = Object.freeze([
  ['ong_hang_pho','manifest'], ['thay_mo','manifest'],
  ['lac_yen','role'], ['cung_thu_tre','role'], ['co_dao_ganh_hoi','role'],
  ['phong_tu','role'], ['thuy_nuong_roi_nuoc','role'],
  ['hong_lien_dao_nuong','role'], ['thach_quyen','role'], ['dinh_loi','role'],
  ['luc_anh','manifest'], ['to_diep','role'], ['linh_dong','manifest'],
  ['bach_dien','manifest'], ['ky_van','manifest'], ['tieu_phong','manifest']
].map(([id,identity])=>Object.freeze({id,identity})));
export const OFFICIAL_HERO_IDS = Object.freeze(OFFICIAL_HEROES.map(hero=>hero.id));
