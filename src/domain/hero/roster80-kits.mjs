// Owner 2026-11-14: roster 80 tướng (50 SSR / 20 SR / 10 S, mỗi hệ 10/4/2).
// Bộ chiêu dạng dữ liệu cho 59 tướng mới + 4 tướng cũ chuyển sang engine S+ (Đình Lôi, Lục Ảnh, Ông Phở, Thầy Mo).
// Engine đọc qua ROSTER80_SPEC trong splus-mechanics (runSpec). Thiết kế: projects/luc-than-economy/roster-80-design.md.
//
// Ô "who": opp (đối diện) · ff (hàng trước địch) · fb (hàng sau địch) · all (toàn địch) · weakFoe (địch ít máu nhất)
//          strongFoe (địch công cao nhất) · backCarry (địch công cao nhất hàng sau) · tankFoe (địch nhiều máu nhất)
//          self · allies (toàn đội) · weakAlly (đồng đội ít máu nhất) · frontAllies · backAllies · target (mục tiêu đòn đánh)
// Op: dmg{m,hits,pierce,pctMax,bonusVs} · st{type,p,turns,stack,max} · heal{pct} · shield{pct} · nrg{v} · siphon{v}
//     cleanse{} · strip{} · taunt{turns} · detonate{type}
const R = (role) => ({ guardian: 'Hộ vệ', striker: 'Đột kích', ranger: 'Xạ thủ', healer: 'Hồi máu', support: 'Hỗ trợ', duelist: 'Đấu sĩ', mystic: 'Pháp sư' }[role]);
const D = (who, m, extra = {}) => ({ t: 'dmg', who, m, ...extra });
const S = (who, type, p = 0, turns = 2, extra = {}) => ({ t: 'st', who, type, p, turns, ...extra });

const rows = [
  // ===== KIM (metal) =====
  ['thiet_bich_hau', 'Thiết Bích Hầu', 'metal', 'guardian', 'SSR', {
    start: [S('self', 'armorUp', 0.25, 99)], hurtShare: 0.3, reflect: 0.2,
    skill: [D('opp', 1.0), { t: 'taunt', who: 'ff', turns: 1 }, { t: 'shield', who: 'self', pct: 0.15 }],
    ultimate: [{ t: 'shield', who: 'allies', pct: 0.14 }, S('allies', 'armorUp', 0.2, 2)] }],
  ['tuyet_ngan', 'Kiếm Nương Tuyết Ngân', 'metal', 'striker', 'SSR', {
    onBasic: [{ t: 'breakShield', who: 'target', pct: 0.4 }],
    skill: [{ t: 'breakShield', who: 'opp', pct: 1 }, D('opp', 1.6, { pierce: 0.3 })],
    ultimate: [D('ff', 1.5, { pierce: 0.5 })] }],
  ['ngan_cham_y_su', 'Ngân Châm Y Sư', 'metal', 'healer', 'SSR', {
    skill: [{ t: 'heal', who: 'weakAlly', pct: 0.18 }, { t: 'cleanse', who: 'weakAlly', only: 'bleed' }],
    ultimate: [{ t: 'heal', who: 'allies', pct: 0.16 }, S('allies', 'critUp', 0.1, 2)], rescueTurn: true }],
  ['thuong_lang', 'Thương Lang Tướng Quân', 'metal', 'duelist', 'SSR', {
    berserk: 0.06,
    skill: [D('backCarry', 1.5), { t: 'taunt', who: 'backCarry', turns: 1 }],
    ultimate: [D('backCarry', 2.6)] }],
  ['pha_quan_cung', 'Phá Quân Cung', 'metal', 'ranger', 'SSR', {
    onBasic: [S('target', 'armorDown', 0.08, 3, { stack: true, max: 5 })],
    skill: [D('tankFoe', 1.4), S('tankFoe', 'armorDown', 0.16, 3, { stack: true, max: 5 })],
    ultimate: [D('tankFoe', 2.4, { critIfStacks: 'armorDown' })] }],
  ['kim_linh_quan_su', 'Kim Linh Quân Sư', 'metal', 'support', 'SSR', {
    start: [S('allies', 'critUp', 0.12, 99)], critRage: 5,
    skill: [S('allies', 'attackUp', 0.12, 2), { t: 'nrg', who: 'allies', v: 8 }],
    ultimate: [S('allies', 'critUp', 0.2, 2), S('allies', 'attackUp', 0.15, 2), D('all', 0.6)] }],
  ['dao_khach_vo_danh', 'Đao Khách Vô Danh', 'metal', 'duelist', 'SR', {
    counter: 0.35,
    skill: [D('opp', 1.5)], ultimate: [D('opp', 2.3), S('self', 'armorUp', 0.2, 2)] }],
  ['song_kiem_hiep_nu', 'Song Kiếm Hiệp Nữ', 'metal', 'striker', 'SR', {
    skill: [D('weakFoe', 0.8, { hits: 2 })], ultimate: [D('weakFoe', 1.25, { hits: 2 })] }],
  ['ngan_thuan_ve', 'Ngân Thuẫn Vệ', 'metal', 'guardian', 'SR', {
    skill: [{ t: 'shield', who: 'weakAlly', pct: 0.18 }, S('weakAlly', 'ccImmune', 0, 1)],
    ultimate: [{ t: 'shield', who: 'allies', pct: 0.1 }, { t: 'taunt', who: 'ff', turns: 1 }] }],
  ['tieu_su_bao_ho', 'Tiêu Sư Bảo Hộ', 'metal', 'support', 'SR', {
    skill: [S('strongFoe', 'vulnerable', 0.15, 2)], ultimate: [S('all', 'vulnerable', 0.12, 2), D('all', 0.5)] }],
  ['thieu_nien_ren_kiem', 'Thiếu Niên Rèn Kiếm', 'metal', 'striker', 'S', {
    skill: [D('opp', 1.4)], ultimate: [D('opp', 2.2)] }],
  // Kim — tướng cũ chuyển engine
  ['dinh_loi', 'Đình Lôi — Vệ Binh Trống Đồng', 'metal', 'guardian', 'S', {
    reflect: 0.15,
    skill: [{ t: 'shield', who: 'self', pct: 0.2 }, { t: 'taunt', who: 'ff', turns: 1 }],
    ultimate: [D('ff', 0.9), S('ff', 'stun', 0, 1), { t: 'shield', who: 'frontAllies', pct: 0.1 }] }],

  // ===== MỘC (wood) =====
  ['thanh_moc_than_y', 'Thanh Mộc Thần Y', 'wood', 'healer', 'SSR', {
    skill: [S('weakAlly', 'specRegen', 0.12, 2)], ultimate: [{ t: 'heal', who: 'allies', pct: 0.12 }, S('allies', 'specRegen', 0.06, 2)] }],
  ['co_thu_lao_nhan', 'Cổ Thụ Lão Nhân', 'wood', 'guardian', 'SSR', {
    start: [S('self', 'specRegen', 0.05, 99)], ccThorns: 0.25,
    skill: [{ t: 'taunt', who: 'ff', turns: 1 }, S('frontAllies', 'specRegen', 0.05, 2)],
    ultimate: [S('allies', 'specRegen', 0.07, 2), S('ff', 'root', 0, 1)] }],
  ['doc_xa_nuong', 'Độc Xà Nương', 'wood', 'mystic', 'SSR', {
    onBasic: [S('target', 'poison', 0.03, 3, { stack: true, max: 6 })], poisonAntiHeal: 6,
    skill: [D('opp', 1.0), S('opp', 'poison', 0.03, 3, { stack: true, max: 6, add: 2 })],
    ultimate: [D('all', 0.7), S('all', 'poison', 0.03, 3, { stack: true, max: 6, add: 2 })] }],
  ['truc_lam_kiem_khach', 'Trúc Lâm Kiếm Khách', 'wood', 'striker', 'SSR', {
    start: [S('self', 'stealth', 0, 1)], stealthBonus: 0.6,
    skill: [D('weakFoe', 1.6)], ultimate: [D('backCarry', 2.5), S('self', 'stealth', 0, 1)] }],
  ['lieu_diep_phi_dao', 'Liễu Diệp Phi Đao', 'wood', 'ranger', 'SSR', {
    skill: [D('bounce3', 0.8), S('bounce3', 'poison', 0.03, 3, { stack: true, max: 6 })],
    ultimate: [D('all', 0.95), S('all', 'poison', 0.03, 3, { stack: true, max: 6 })] }],
  ['dang_la_tien_tu', 'Đằng La Tiên Tử', 'wood', 'support', 'SSR', {
    skill: [D('opp', 1.1), S('opp', 'root', 0, 1), S('opp', 'armorDown', 0.2, 2)],
    ultimate: [D('two', 1.2), S('two', 'stun', 0, 1), S('allies', 'lifesteal', 0.12, 2)] }],
  ['ho_moc_dau_si', 'Hổ Mộc Đấu Sĩ', 'wood', 'duelist', 'SSR', {
    growth: 0.05,
    skill: [D('opp', 1.5)], ultimate: [D('ff', 1.3), S('self', 'specRegen', 0.06, 2)] }],
  ['thao_duoc_dong_tu', 'Thảo Dược Đồng Tử', 'wood', 'healer', 'SR', {
    skill: [{ t: 'heal', who: 'allies', pct: 0.07 }], ultimate: [{ t: 'heal', who: 'allies', pct: 0.12 }] }],
  ['moc_nhan_tran', 'Mộc Nhân Trận', 'wood', 'guardian', 'SR', {
    start: [S('self', 'aoeReduce', 0.2, 99)],
    skill: [D('ff', 0.7), { t: 'taunt', who: 'ff', turns: 1 }, { t: 'shield', who: 'self', pct: 0.15 }], ultimate: [D('all', 0.55), { t: 'taunt', who: 'all', turns: 1 }, { t: 'shield', who: 'self', pct: 0.3 }, S('self', 'specRegen', 0.06, 2)] }],
  ['luc_bao_tho_san', 'Lục Bào Thợ Săn', 'wood', 'ranger', 'SR', {
    skill: [D('weakFoe', 1.3, { execute: 0.3 })], ultimate: [D('weakFoe', 2.2, { execute: 0.3 })] }],
  ['hoa_dao_vu_nu', 'Hoa Đào Vũ Nữ', 'wood', 'support', 'SR', {
    skill: [S('allies', 'speedUp', 0.12, 2), { t: 'nrg', who: 'allies', v: 8 }], ultimate: [S('allies', 'speedUp', 0.15, 2), S('allies', 'attackUp', 0.12, 2), { t: 'nrg', who: 'allies', v: 15 }] }],
  ['tieu_phu_rung_sau', 'Tiều Phu Rừng Sâu', 'wood', 'duelist', 'S', {
    skill: [D('opp', 1.4, { bonusVs: { guardian: 0.4 } })], ultimate: [D('opp', 2.2, { bonusVs: { guardian: 0.4 } })] }],
  ['be_hai_thuoc', 'Bé Hái Thuốc', 'wood', 'healer', 'S', {
    skill: [{ t: 'heal', who: 'weakAlly', pct: 0.14 }], ultimate: [{ t: 'heal', who: 'weakAlly', pct: 0.3 }] }],

  // ===== THỦY (water) =====
  ['han_bang_tien_nu', 'Hàn Băng Tiên Nữ', 'water', 'mystic', 'SSR', {
    skill: [D('opp', 1.2), S('opp', 'speedDown', 0.15, 2)],
    ultimate: [D('two', 1.3), S('two', 'freeze', 0, 1), S('two', 'vulnerableMetal', 0.25, 2)] }],
  ['ngu_phu_lao_ong', 'Ngư Phủ Lão Ông', 'water', 'support', 'SSR', {
    skill: [D('opp', 0.9), { t: 'siphon', who: 'opp', v: 10 }], ultimate: [D('all', 0.5), { t: 'siphon', who: 'all', v: 6 }] }],
  ['thuy_nguyet_y_nuong', 'Thủy Nguyệt Y Nương', 'water', 'healer', 'SSR', {
    skill: [{ t: 'heal', who: 'weakAlly', pct: 0.16 }, { t: 'cleanse', who: 'weakAlly' }],
    ultimate: [{ t: 'heal', who: 'allies', pct: 0.12 }, { t: 'cleanse', who: 'allies' }] }],
  ['song_du_dai_han', 'Sóng Dữ Đại Hán', 'water', 'guardian', 'SSR', {
    aoeAbsorb: true,
    skill: [{ t: 'taunt', who: 'ff', turns: 1 }, S('self', 'armorUp', 0.2, 2)],
    ultimate: [{ t: 'shield', who: 'allies', pct: 0.12 }, S('all', 'speedDown', 0.1, 2)] }],
  ['luu_thuy_kiem', 'Lưu Thủy Kiếm', 'water', 'striker', 'SSR', {
    start: [S('self', 'evasionUp', 0.25, 99)], dodgeCounter: 1.0,
    skill: [D('opp', 1.5)], ultimate: [D('fb', 1.6), S('self', 'evasionUp', 0.2, 2)] }],
  ['trieu_am_cam_su', 'Triều Âm Cầm Sư', 'water', 'mystic', 'SSR', {
    skill: [D('all', 0.6), S('all', 'speedDown', 0.15, 2)],
    ultimate: [D('all', 0.9), S('all', 'speedDown', 0.15, 2), { t: 'slowLock' }] }],
  ['thuy_tien_lang', 'Thủy Tiễn Lang', 'water', 'ranger', 'SSR', {
    onBasic: [S('target', 'actionSlow', 0.15, 1)],
    skill: [D('strongFoe', 1.4), S('strongFoe', 'actionSlow', 0.4, 1)],
    ultimate: [D('all', 1.0), S('all', 'actionSlow', 0.2, 1)] }],
  ['hoan_anh_nuong', 'Hoán Ảnh Nương', 'water', 'support', 'SSR', {
    skill: [{ t: 'shield', who: 'weakAlly', pct: 0.2 }, S('weakAlly', 'evasionUp', 0.3, 1)],
    ultimate: [{ t: 'shield', who: 'allies', pct: 0.12 }, { t: 'cleanse', who: 'allies' }] }],
  ['giang_ho_lang_tu', 'Giang Hồ Lãng Tử', 'water', 'duelist', 'SR', {
    onBasic: [{ t: 'siphon', who: 'target', v: 10 }], skill: [D('opp', 1.4), { t: 'siphon', who: 'opp', v: 15 }], ultimate: [D('opp', 2.2)] }],
  ['bang_thuan_ve', 'Băng Thuẫn Vệ', 'water', 'guardian', 'SR', {
    hitSlow: 0.1, skill: [{ t: 'taunt', who: 'ff', turns: 1 }], ultimate: [{ t: 'shield', who: 'frontAllies', pct: 0.15 }, S('ff', 'speedDown', 0.15, 2)] }],
  ['suoi_ngoc_y_nu', 'Suối Ngọc Y Nữ', 'water', 'healer', 'SR', {
    skill: [S('two_allies', 'specRegen', 0.08, 2)], ultimate: [S('allies', 'specRegen', 0.08, 2)] }],
  ['mua_bui_cung_thu', 'Mưa Bụi Cung Thủ', 'water', 'ranger', 'SR', {
    skill: [D('all', 0.5), { t: 'siphon', who: 'all', v: 3 }], ultimate: [D('all', 0.85), { t: 'siphon', who: 'all', v: 4 }] }],
  ['lai_do_ben_vang', 'Lái Đò Bến Vắng', 'water', 'support', 'S', {
    skill: [S('strongAlly', 'speedUp', 0.3, 1), S('strongAlly', 'attackUp', 0.2, 2), { t: 'nrg', who: 'strongAlly', v: 20 }], ultimate: [S('allies', 'speedUp', 0.12, 2), { t: 'nrg', who: 'allies', v: 12 }] }],
  ['co_gai_hai_sen', 'Cô Gái Hái Sen', 'water', 'healer', 'S', {
    skill: [{ t: 'heal', who: 'weakAlly', pct: 0.12 }, { t: 'cleanse', who: 'weakAlly', count: 1 }], ultimate: [{ t: 'heal', who: 'weakAlly', pct: 0.25 }] }],

  // ===== HỎA (fire) =====
  ['hoa_long_ho_phap', 'Hỏa Long Hộ Pháp', 'fire', 'guardian', 'SSR', {
    meleeBurn: 0.04, deathBlast: 0.3,
    skill: [{ t: 'taunt', who: 'ff', turns: 1 }, S('self', 'armorUp', 0.2, 2)],
    ultimate: [D('ff', 0.9), S('ff', 'burn', 0.04, 2, { stack: true, max: 5 })] }],
  ['diem_hoa_cung_co', 'Diệm Hỏa Cung Cơ', 'fire', 'ranger', 'SSR', {
    onBasic: [S('target', 'burn', 0.03, 2, { stack: true, max: 5 })],
    skill: [D('opp', 1.0), { t: 'detonate', who: 'opp', type: 'burn' }],
    ultimate: [D('all', 0.8), { t: 'detonate', who: 'all', type: 'burn' }] }],
  ['dan_su_luyen_hoa', 'Đan Sư Luyện Hỏa', 'fire', 'healer', 'SSR', {
    skill: [{ t: 'selfCost', pct: 0.1 }, { t: 'heal', who: 'weakAlly', pct: 0.24 }],
    ultimate: [{ t: 'heal', who: 'allies', pct: 0.14 }, S('all', 'antiHeal', 0.5, 2)] }],
  ['hong_diem_ve', 'Hồng Diệm Vệ', 'fire', 'guardian', 'SR', {
    rageOnHit: 0.05, skill: [{ t: 'taunt', who: 'ff', turns: 1 }], ultimate: [D('ff', 0.9), S('self', 'attackUp', 0.2, 2)] }],
  ['than_hong_dao_khach', 'Than Hồng Đao Khách', 'fire', 'striker', 'SR', {
    skill: [{ t: 'selfCost', pct: 0.15 }, D('opp', 2.0)], ultimate: [D('weakFoe', 2.4)] }],
  ['phao_hoa_nuong', 'Pháo Hoa Nương', 'fire', 'ranger', 'SR', {
    skill: [D('all', 0.55, { bonusIf: 'burn', bonus: 0.3 })], ultimate: [D('all', 0.9, { bonusIf: 'burn', bonus: 0.3 })] }],
  ['den_long_dong_tu', 'Đèn Lồng Đồng Tử', 'fire', 'support', 'SR', {
    skill: [S('allies', 'attackUp', 0.1, 2)], ultimate: [S('allies', 'attackUp', 0.15, 2), { t: 'nrg', who: 'allies', v: 10 }] }],
  ['tho_ren_lo_do', 'Thợ Rèn Lò Đỏ', 'fire', 'guardian', 'S', {
    reflect: 0.1, skill: [{ t: 'shield', who: 'self', pct: 0.15 }], ultimate: [{ t: 'shield', who: 'frontAllies', pct: 0.12 }] }],
  ['be_ban_than', 'Bé Bán Than', 'fire', 'healer', 'S', {
    meleeBurn: 0.02, skill: [{ t: 'heal', who: 'weakAlly', pct: 0.12 }], ultimate: [{ t: 'heal', who: 'allies', pct: 0.1 }] }],
  // Hỏa — tướng cũ chuyển engine
  ['ong_hang_pho', 'Ông Phở', 'fire', 'duelist', 'SSR', {
    onBasic: [S('target', 'nemVi', 0, 3, { stack: true, max: 3 })],
    skill: [D('opp', 1.85), S('opp', 'stun', 0, 1, { chance: 0.7 })],
    ultimate: [D('all', 1.35, { bonusPerStack: 'nemVi', bonus: 0.1 })] }],

  // ===== THỔ (dream / earth) =====
  ['thach_son_dai_tuong', 'Thạch Sơn Đại Tướng', 'dream', 'guardian', 'SSR', {
    skill: [D('ff', 0.8), { t: 'taunt', who: 'ff', turns: 1 }, S('self', 'mitigation', 0.3, 2)],
    ultimate: [D('all', 0.6), { t: 'taunt', who: 'all', turns: 1 }, S('self', 'mitigation', 0.45, 2)] }],
  ['dia_chan_quyen_su', 'Địa Chấn Quyền Sư', 'dream', 'duelist', 'SSR', {
    skill: [D('opp', 1.4), S('opp', 'stun', 0, 1, { stunCd: 2 })],
    ultimate: [D('ff', 1.2), S('ff', 'stun', 0, 1, { stunCd: 2 })] }],
  ['hoang_tho_y_ba', 'Hoàng Thổ Y Bà', 'dream', 'healer', 'SSR', {
    skill: [{ t: 'heal', who: 'weakAlly', pct: 0.16, shieldShare: 0.5 }],
    ultimate: [{ t: 'heal', who: 'allies', pct: 0.11, shieldShare: 0.5 }] }],
  ['sa_mac_cung_vuong', 'Sa Mạc Cung Vương', 'dream', 'ranger', 'SSR', {
    onBasic: [S('target', 'blind', 0.15, 2)],
    skill: [D('strongFoe', 1.4), S('strongFoe', 'blind', 0.3, 2)],
    ultimate: [D('all', 0.95), S('all', 'blind', 0.3, 2)] }],
  ['tho_dia_lao_gia', 'Thổ Địa Lão Gia', 'dream', 'support', 'SSR', {
    start: [S('frontAllies', 'armorUp', 0.15, 99)], ccSave: 1,
    skill: [{ t: 'cleanse', who: 'allies', only: 'control' }, S('frontAllies', 'armorUp', 0.15, 2)],
    ultimate: [{ t: 'shield', who: 'allies', pct: 0.1 }, S('allies', 'ccImmune', 0, 1)] }],
  ['thach_an_dao_nhan', 'Thạch Ấn Đạo Nhân', 'dream', 'striker', 'SSR', {
    skill: [D('tankFoe', 1.0, { pctMax: 0.08 })], ultimate: [D('tankFoe', 1.6, { pctMax: 0.14 })] }],
  ['da_tang_ve_binh', 'Đá Tảng Vệ Binh', 'dream', 'guardian', 'SR', {
    start: [S('self', 'ccImmune', 0, 99), S('self', 'mitigation', 0.15, 99)],
    skill: [{ t: 'taunt', who: 'ff', turns: 1 }], ultimate: [{ t: 'shield', who: 'self', pct: 0.25 }] }],
  ['hoang_sa_kiem_khach', 'Hoàng Sa Kiếm Khách', 'dream', 'duelist', 'SR', {
    onBasic: [S('target', 'speedDown', 0.1, 2)], skill: [D('opp', 1.4)], ultimate: [D('opp', 2.2), S('opp', 'speedDown', 0.2, 2)] }],
  ['gom_su_y_nuong', 'Gốm Sứ Y Nương', 'dream', 'healer', 'SR', {
    skill: [{ t: 'heal', who: 'weakAlly', pct: 0.14, overShield: true }], ultimate: [{ t: 'heal', who: 'allies', pct: 0.1, overShield: true }] }],
  ['dat_nung_cung_thu', 'Đất Nung Cung Thủ', 'dream', 'ranger', 'SR', {
    skill: [D('lane', 1.1), S('ff', 'armorDown', 0.1, 2)], ultimate: [D('lane', 1.8), S('ff', 'armorDown', 0.15, 2)] }],
  ['muc_dong_chan_trau', 'Mục Đồng Chăn Trâu', 'dream', 'guardian', 'S', {
    skill: [D('opp', 1.0), { t: 'taunt', who: 'opp', turns: 1 }, S('self', 'mitigation', 0.2, 2)], ultimate: [D('ff', 0.8), { t: 'taunt', who: 'ff', turns: 1 }, { t: 'shield', who: 'self', pct: 0.2 }] }],
  ['tho_gom_lang_ven', 'Thợ Gốm Làng Ven', 'dream', 'support', 'S', {
    skill: [{ t: 'shield', who: 'weakAlly', pct: 0.12 }], ultimate: [{ t: 'shield', who: 'allies', pct: 0.08 }] }],
  // Thổ — tướng cũ chuyển engine
  ['thay_mo', 'Thầy Mo', 'dream', 'mystic', 'SSR', {
    skill: [D('all', 0.65), S('all', 'speedDown', 0.12, 2)],
    ultimate: [D('all', 1.0), S('all', 'fear', 0, 1, { chance: 0.45 })] }],
  ['luc_anh', 'Lục Ảnh — Kép Đèn Kéo Quân', 'dream', 'mystic', 'SSR', {
    skill: [D('all', 0.55), S('all', 'speedDown', 0.2, 2)],
    ultimate: [D('all', 0.6), S('all', 'poison', 0.06, 3)] }]
];

export const ROSTER80_SPEC = Object.freeze(Object.fromEntries(rows.map(([key, , , , , spec]) => [key, spec])));

export const ROSTER80_HEROES = Object.freeze(rows.map(([key, name, element, role, rarity, spec]) => Object.freeze({
  id: 'hero_splus_' + key, key, name, element, role, roleName: R(role), rarity, catalogKind: 'roster80-spec',
  passive: { name: 'Nội tại', rules: {} },
  // Kỹ năng không tốn nộ (hồi chiêu 2 lượt) để nộ dồn được tới tuyệt kỹ.
  actions: { basic: { rules: {} }, skill: { rules: {}, cost: 0, cooldown: 2 }, ultimate: { rules: {}, cost: 60 } },
  specMarkers: Object.keys(spec).filter(k => !['skill', 'ultimate'].includes(k))
})));

// Owner 2026-11-14: 21 tướng hiện có + 59 tướng mới = 80. Ba (Người Gác Mộng) là NPC cốt truyện, không phải tướng.
export const ROSTER80_EXISTING_SSR = Object.freeze(['khaos', 'be_an', 'van_phong', 'nguyet_diep', 'tinh_mac', 'lang_van', 'lang_tieu', 'lang_nguyet', 'tieu_linh', 'lang_chan', 'bach_dien', 'co_nuong', 'hong_thuong', 'ky_van', 'linh_dong', 'tich_dao', 'tieu_phong', 'luc_anh', 'ong_hang_pho', 'thay_mo']);
export const ROSTER80_EXISTING_S = Object.freeze(['dinh_loi']);
export const ROSTER80_KEYS = Object.freeze([...ROSTER80_EXISTING_SSR, ...ROSTER80_EXISTING_S, ...rows.map(r => r[0]).filter(k => !['dinh_loi', 'ong_hang_pho', 'thay_mo', 'luc_anh'].includes(k))]);
