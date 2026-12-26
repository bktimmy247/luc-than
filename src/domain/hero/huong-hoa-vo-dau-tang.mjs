// Hương Hỏa Vô Đầu Tăng — Hộ vệ (khiêu khích) (scaffold 2026-11-20, scripts/hero/scaffold.mjs). Presentation lives in
// assets/characters/huong-hoa-vo-dau-tang/hero.json; rules live in splus-mechanics AUTHORED_HIT.huong_hoa_vo_dau_tang.
export const HUONG_HOA_VO_DAU_TANG_KIT = Object.freeze({
  id: 'hero_splus_huong_hoa_vo_dau_tang',
  key: 'huong_hoa_vo_dau_tang',
  passive: Object.freeze({ name: "Thiên Phú Hương" }),
  basic: Object.freeze({ name: "Đòn Hương", cost: 0, hits: 1, target: 'enemy', multiplier: 0.9 }),
  ultimate: Object.freeze({ name: "Tuyệt Kỹ Hương", cost: 60, hits: 1, target: 'aoe_enemy', multiplier: 2 })
});

export const HUONG_HOA_VO_DAU_TANG_HERO = Object.freeze({
  id: 'hero_splus_huong_hoa_vo_dau_tang', key: 'huong_hoa_vo_dau_tang', number: null, catalogKind: 'authored-extra',
  name: "Hương Hỏa Vô Đầu Tăng", fullName: "Hương Hỏa Vô Đầu Tăng — Hộ vệ (khiêu khích)", rarity: 'S+', element: 'fire', elementName: 'Hỏa', role: 'guardian',
  recommendedSlots: [0,1,2], weapon: "",
  profileVersion: 'huong-hoa-vo-dau-tang/2026-11-20-scaffold', gender: "", age: "",
  introduction: "Hương Hỏa Vô Đầu Tăng, tướng hệ Hỏa giữ vai trò hộ vệ (khiêu khích) trong đội hình An Bá Đạo.",
  voice: Object.freeze({ lobby: "Hương Hỏa Vô Đầu Tăng đã sẵn sàng.", ultimate: "Hương Hỏa Vô Đầu Tăng tung tuyệt kỹ!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/huong-hoa-vo-dau-tang/portrait-89af16f6.webp' }),
  iconId: 'splus.huong_hoa_vo_dau_tang.ultimate', passiveName: "Thiên Phú Hương",
  passive: Object.freeze({ id: 'huong_hoa_vo_dau_tang.passive', name: "Thiên Phú Hương", target: 'Bản thân',
    description: "Đầu mỗi hiệp; cộng 5 nộ của bản thân.",
    effects: [{"when":"roundStart","do":"energy","who":"self","value":5}], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'huong_hoa_vo_dau_tang.basic', name: "Hóa Khói Vỗ Lưng", description: "Tan thành khói nhang, hiện ra sau lưng một địch rồi vỗ một chưởng vàng đẩy ngược lại; tạo khiên 6% máu tối đa cho bản thân trong 2 lượt.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'huong_hoa_vo_dau_tang.skill', name: "Đòn Hương", description: "Alias hiển thị của đòn thường, Hương Hỏa Vô Đầu Tăng không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'huong_hoa_vo_dau_tang.ultimate', name: "Tuyệt Kỹ Hương", description: "Bộc phát tuyệt kỹ; tạo khiên 6% máu tối đa cho đồng đội trong 2 lượt, giảm công 10% cho mục tiêu trong 2 lượt.", target: 'Toàn bộ địch',
      effects: [{"do":"shield","who":"allies","pctMaxHp":0.06,"turns":2},{"do":"status","who":"target","status":"attackDown","value":0.1,"turns":2}], cost: 60, cooldown: 0 })
  })
});
