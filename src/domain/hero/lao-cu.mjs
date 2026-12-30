// Lão Cừ (tạo hình chủ dự án duyệt 29/12/2026). Presentation lives in
// assets/characters/lao-cu/hero.json; rules live in splus-mechanics AUTHORED_HIT.lao_cu.
export const LAO_CU_KIT = Object.freeze({
  id: 'hero_splus_lao_cu',
  key: 'lao_cu',
  passive: Object.freeze({ name: "Đe Càng Nện Càng Sắc" }),
  basic: Object.freeze({ name: "Búa Chào Khách", cost: 0, hits: 1, target: 'enemy', multiplier: 0.8 }),
  ultimate: Object.freeze({ name: "Vạn Búa Tôi Thép", cost: 60, hits: 3, target: 'aoe_enemy', multiplier: 1 })
});

export const LAO_CU_HERO = Object.freeze({
  id: 'hero_splus_lao_cu', key: 'lao_cu', number: null, catalogKind: 'authored-extra',
  name: "Lão Cừ", fullName: "Lão Cừ", rarity: 'S+', element: 'fire', elementName: 'Hỏa', role: 'guardian',
  recommendedSlots: [0,1,2], weapon: "Búa rèn và đe sắt",
  profileVersion: 'lao-cu/2026-12-30', gender: "Nam", age: "Già",
  introduction: "Thợ rèn già vác cả cái đe ra trận. Ai nện vào đe là rèn hộ ông vũ khí cho đồng đội.",
  voice: Object.freeze({ lobby: "Cứ nện vào cái đe này đi! Các ngươi càng nện, thép nhà ta càng sắc!", ultimate: "Vạn búa tôi thép!" }),
  art: Object.freeze({ status: 'canvas-sprite-runtime-review', portrait: 'assets/characters/lao-cu/portrait-86335aa2.webp' }),
  iconId: 'splus.lao_cu.ultimate', passiveName: "Đe Càng Nện Càng Sắc",
  passive: Object.freeze({ id: 'lao_cu.passive', name: "Đe Càng Nện Càng Sắc", target: 'Bản thân',
    description: "Giảm 15% sát thương nhận vào. Mỗi lượt địch đánh trúng Lão Cừ, đồng đội có Công cao nhất được 1 tầng [Nước Thép]: tăng 4% Công trong 2 hiệp, tối đa 5 tầng.",
    effects: ["Đe Càng Nện Càng Sắc"], rules: {}, cost: 0, cooldown: 0 }),
  actions: Object.freeze({
    basic: Object.freeze({ id: 'lao_cu.basic', name: "Búa Chào Khách", description: "Đội đe lao tới bổ búa xuống kẻ đối diện, gây 80% Công và khiêu khích kẻ đó 1 lượt.", target: '1 địch', cost: 0, cooldown: 0 }),
    // Display-only alias required by the S+ hero contract; combat blocks the skill slot.
    skill: Object.freeze({ id: 'lao_cu.skill', name: "Búa Chào Khách", description: "Alias hiển thị của đòn thường, Lão Cừ không có Skill tiêu hao riêng.", target: '1 địch', cost: 0, cooldown: 0 }),
    ultimate: Object.freeze({ id: 'lao_cu.ultimate', name: "Vạn Búa Tôi Thép", description: "Nện đe ba nhịp: thép lỏng bắn sang quất địch, dựng lên thành con sóng vảy thép rồi đập xuống, tôi nước nổ tung. Tổng 100% Công lên mỗi địch, khiêu khích tất cả 1 lượt. Mảnh thép bay về vũ khí đồng đội, người giữ [Nước Thép] được đủ 5 tầng.", target: 'Toàn bộ địch',
      effects: ["100% sát thương"], cost: 60, cooldown: 0 })
  })
});
