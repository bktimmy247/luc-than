// Bậc tướng chính thức (chủ dự án 18/12/2026): có 5 hệ, mỗi hệ 2 tướng S, 4 tướng SR, còn lại SSR.
// Bậc nội bộ giữ mã cũ: ssr = SSR, ss = SR, s = S. Bảng này là nguồn duy nhất cho bậc của đội hình
// chính thức; index.html chép nguyên khối này (HERO_TIERS_V1) và áp lên DATA.heroes trước khi đọc save.
// Cách chọn trong từng hệ: S và SR là tướng dùng bộ kỹ năng mẫu (nội tại "+5 nộ đầu hiệp"), chỉ số thấp;
// SSR là tướng có bộ kỹ năng riêng, 7 tướng Thần Ma và phần còn lại.
const HERO_TIER_RULE = Object.freeze({ s: 2, ss: 4 });
// Mã hệ trong dữ liệu -> 5 hệ người chơi thấy (theo HE và SPLUS_ELEMENTS).
const HERO_TIER_ELEMENT = Object.freeze({
  hoa: 'hoa', soul: 'hoa', than: 'hoa', fire: 'hoa',
  kim: 'kim', metal: 'kim', set: 'kim',
  moc: 'moc', phong: 'moc', rau: 'moc', wood: 'moc',
  thuy: 'thuy', suong: 'thuy', water: 'thuy',
  tho: 'tho', mong: 'tho', dream: 'tho'
});
const HERO_TIER_LABELS = Object.freeze({ ssr: 'SSR', ss: 'SR', sr: 'SR', s: 'S', a: 'A', b: 'B' });
// Bé An: SSR riêng, mọi tài khoản có sẵn từ đầu, không ra từ lượt gọi tướng của Chiêu Mộ.
const HERO_TIER_SPECIAL_IDS = Object.freeze(['be_an']);
const HERO_TIERS = Object.freeze({
  // Owner 21/12/2026 ("e phân chia hệ cho đều"): 14 tướng mỗi hệ, 2 S + 4 SR mỗi hệ; Hồ Nương, Dạ Diệp, Tịnh Mặc
  // sang Mộc, Nguyệt Diệp và Bé An sang Thủy. SSR mỗi hệ có đủ damage, tank, hỗ trợ/hồi máu; 3 tướng SSR mới chủ dự án tự thêm
  // (Long Kỳ Lệnh Chủ, #619; #620 chủ dự án xếp vào Thủy).
  // Hỏa: 15 SSR, 4 SR, 2 S
  ong_hang_pho: 'ssr', bach_dien: 'ssr', co_nuong: 'ssr', chu_tuoc_hoa_than: 'ssr', hoa_tinh_lan: 'ssr', kim_o_chien_than: 'ssr',
  nghiep_hoa_tu_la: 'ssr', nyx: 'ssr', hoa_co: 'ssr', song_dong: 'ssr', hong_tuyen: 'ssr', phu_tram: 'ssr', luu_ly: 'ssr', lao_cu: 'ssr', tao_quan: 'ssr', anh_dang: 'ssr',
  can_hon_phan_quan: 'ss', chi_dien_hon_su: 'ss', tam_lo_hong_nu: 'ss', xich_nhat_dao_dong: 'ss',
  chuc_long_hoa_dong: 's', huong_hoa_vo_dau_tang: 's',
  // Kim: 15 SSR, 4 SR, 2 S
  hong_thuong: 'ssr', ky_van: 'ssr', tieu_phong: 'ssr', lang_tieu: 'ssr', bach_ho_sat_than: 'ssr', thiet_thi_ma_quan: 'ssr',
  cot_luan_thiet_nu: 'ssr', toa_lien_tu_nu: 'ssr', tu_diep_tien: 'ssr', huyen_cam: 'ssr', tan_nguyet: 'ssr', hoi_khac: 'ssr', kim_tien: 'ssr', phu_dong: 'ssr', dong_co: 'ssr',
  bach_nhan_dong_nhan: 'ss', mo_bia_kiem_khach: 'ss', thiet_hac_dao_nhan: 'ss', toan_ban_thuong_nhan: 'ss',
  dinh_loi: 's', thiet_phien_ke_nu: 's',
  // Mộc: 15 SSR, 4 SR, 2 S
  van_phong: 'ssr', lang_nguyet: 'ssr', thanh_de_xuan_than: 'ssr', tieu_linh: 'ssr', tam_ti_lao_mau: 'ssr', tich_dao: 'ssr',
  da_diep: 'ssr', tinh_mac: 'ssr', mi_ma: 'ssr', de_vuong: 'ssr', bien_sac: 'ssr', bach_tuc: 'ssr', lim_nuong: 'ssr', bu_nhin: 'ssr',
  dang_phat_yeu_co: 'ss', hoa_nghiet_nu: 'ss', qua_nhan_khong_mat: 'ss', truc_nhan_vo_cot: 'ss',
  nam_doc_tieu_vu: 's', trung_co_dong_tu: 's',
  // Thủy: 16 SSR (gồm bé An), 4 SR, 2 S
  khaos: 'ssr', khiet_dan: 'ssr', lang_chan: 'ssr', lang_van: 'ssr', ngu_cot_kiem_co: 'ssr', nguyet_diep: 'ssr', be_an: 'ssr',
  long_ky_lenh_chu: 'ssr', ky_nuong: 'ssr', tuyet_vo_ngan: 'ssr', lang_thach: 'ssr', thuy_luan: 'ssr', diem_nuong: 'ssr', quy_giap: 'ssr', phong_dien: 'ssr', vong_trieu: 'ssr',
  bich_diep_thuyen_phu: 'ss', dang_lung_ngu_nu: 'ss', hai_nhan_dong_tu: 'ss', kinh_ho_yeu: 'ss',
  dinh_ba_hai_tac_cam: 's', trieu_cot_ba_bong: 's',
  // Thổ: 16 SSR, 4 SR, 2 S
  thay_mo: 'ssr', luc_anh: 'ssr', linh_dong: 'ssr', tho_a: 'ssr', hau_tho_dia_mau: 'ssr', ho_lo_thon_thien_dong: 'ssr',
  khac_an_lao_tuong: 'ssr', van_tuong_son_nhan: 'ssr', huyet_anh: 'ssr', cu_luc: 'ssr', thanh_nguu: 'ssr', ne_phao: 'ssr', lan_vu: 'ssr', xuyen_son: 'ssr', bach_tu: 'ssr', ong_dia: 'ssr',
  dao_ngau_tuong_quan: 'ss', kho_lau_cham_nu: 'ss', mong_diep_lang: 'ss', thach_dien_phat_tu: 'ss',
  sa_lau_lao_quy: 's', thach_thai_mau: 's'
});
function heroTierLabel(rarity) {
  const key = String(rarity || '').toLowerCase();
  return HERO_TIER_LABELS[key] || String(rarity || 'B').toUpperCase();
}
function heroTierElement(hero) {
  return HERO_TIER_ELEMENT[String(hero?.he || '').toLowerCase()] || null;
}
function applyHeroTiers(heroes) {
  if (!heroes || typeof heroes !== 'object') return heroes;
  for (const [id, tier] of Object.entries(HERO_TIERS)) {
    if (heroes[id] && typeof heroes[id] === 'object') heroes[id].rarity = tier;
  }
  return heroes;
}
export { HERO_TIER_RULE, HERO_TIER_ELEMENT, HERO_TIER_LABELS, HERO_TIER_SPECIAL_IDS, HERO_TIERS, heroTierLabel, heroTierElement, applyHeroTiers };
